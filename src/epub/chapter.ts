import { defaultTreeAdapter, html as htmlSyntax, serialize, type DefaultTreeAdapterTypes as Html } from "parse5";
import { BookError, type Chapter, type SearchHit, type Section, type Target } from "../model";
import { collapseSearchSpacing, passageSpacingElements } from "../search-text";
import { Archive, decodeText, MiB } from "./archive";
import { ChapterAssets, imageSources } from "./assets";
import { htmlAttribute, htmlElements, parseContent, type Publication } from "./package";
import { externalReference, resolveReference } from "./paths";
import { scanChapter } from "./scans";
import { ChapterStyles } from "./styles";

export const maxChapterText = 3 * MiB;
const maxNodes = 60_000;
const maxDepth = 100;
const reflowTags = words(`
  a abbr address article aside b bdi bdo blockquote br caption cite code col colgroup
  dd del details dfn div dl dt em figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup
  hr i img ins kbd li main mark nav ol p picture pre q rp rt ruby s samp section small
  source span strong sub summary sup table tbody td th thead tfoot time tr u ul var wbr
`);
const svgTags = words(`
  svg a g path circle ellipse rect line polyline polygon text tspan textpath title desc
  defs symbol use image lineargradient radialgradient stop pattern mask clippath marker
`);
const mathTags = words(`
  math mrow mi mn mo mtext mspace ms mfrac msqrt mroot msub msup msubsup munder mover
  munderover mmultiscripts mprescripts none mtable mtr mtd mpadded mphantom mstyle semantics
`);
const suppressed = words(`
  script style link meta base title head template iframe frame frameset object embed applet
  noscript foreignobject forms form button input textarea select option datalist audio video
  canvas portal fencedframe track annotation annotation-xml
`);
const sharedAttributes = words("id name class title lang dir role xml:lang epub:type");
const htmlAttributes = words("alt width height colspan rowspan headers abbr scope span start reversed type value open datetime cite");
const svgAttributes = words(`
  viewbox preserveaspectratio x y x1 y1 x2 y2 dx dy cx cy r rx ry width height pathlength
  d points transform fill fill-rule fill-opacity stroke stroke-width stroke-linecap
  stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity
  opacity vector-effect clip-path clip-rule mask marker-start marker-mid marker-end
  gradientunits gradienttransform spreadmethod fx fy fr offset stop-color stop-opacity
  patternunits patterncontentunits patterntransform maskunits maskcontentunits
  clippathunits markerwidth markerheight markerunits orient refx refy
  font-family font-size font-style font-weight text-anchor dominant-baseline textlength
  lengthadjust writing-mode text-decoration
`);
const mathAttributes = words(`
  display displaystyle mathvariant mathsize mathcolor mathbackground scriptlevel
  stretchy fence separator symmetric largeop movablelimits accent accentunder
  lspace rspace maxsize minsize linethickness bevelled width height depth notation
  columnalign columnspacing rowalign rowspacing columnspan rowspan align
`);
const blockTags = words("h1 h2 h3 h4 h5 h6 p pre li dd dt blockquote figcaption td th figure address div svg math");
const bodyAttributes = words("id class lang xml:lang dir title role");
const svgNamespace = "http://www.w3.org/2000/svg";
const mathNamespace = "http://www.w3.org/1998/Math/MathML";
const noteTypes = words("footnote endnote rearnote");
const noteRoles = words("doc-footnote doc-endnote");

function words(value: string): Set<string> {
  return new Set(value.trim().split(/\s+/));
}

export function normalizeText(value: string): string {
  return collapseSearchSpacing(value).trim().normalize("NFC");
}

export function searchExpression(query: string): RegExp {
  return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu");
}

function qualified(attribute: Html.Element["attrs"][number]): string {
  return attribute.prefix ? attribute.prefix + ":" + attribute.name : attribute.name;
}

// MathML 3 defines mfenced in terms of the mrow and mo elements supported by Chromium.
function expandMathFences(node: Html.Element): void {
  const attribute = (name: string, fallback: string) => node.attrs.find((attr) => attr.name === name)?.value ?? fallback;
  const separators = Array.from(attribute("separators", ",").replace(/[\t\n\r ]/g, ""));
  const children = htmlElements(node);
  function operator(text: string, role: "fence" | "separator"): Html.Element {
    const element = defaultTreeAdapter.createElement("mo", node.namespaceURI, [{ name: role, value: "true" }]);
    defaultTreeAdapter.insertText(element, text);
    return element;
  }

  node.nodeName = node.tagName = "mrow";
  node.childNodes = [];
  const open = attribute("open", "(").trim();
  const close = attribute("close", ")").trim();
  if (open) defaultTreeAdapter.appendChild(node, operator(open, "fence"));
  if (children.length) {
    const group = defaultTreeAdapter.createElement("mrow", node.namespaceURI, []);
    defaultTreeAdapter.appendChild(node, group);
    for (const [index, child] of children.entries()) {
      if (index > 0 && separators.length) {
        const separator = separators[Math.min(index - 1, separators.length - 1)]!;
        defaultTreeAdapter.appendChild(group, operator(separator, "separator"));
      }
      defaultTreeAdapter.appendChild(group, child);
    }
  }
  if (close) defaultTreeAdapter.appendChild(node, operator(close, "fence"));
}

function hasSemantic(node: Html.Element, attribute: string, tokens: Set<string>): boolean {
  return node.attrs.some((attr) => qualified(attr) === attribute && attr.value.split(/\s+/).some((token) => tokens.has(token)));
}

function contextAttributes(element: Html.Element): Record<string, string> {
  return Object.fromEntries(element.attrs
    .map((attr) => [qualified(attr), attr.value] as const)
    .filter(([key]) => bodyAttributes.has(key) || key === "style"));
}

function baseFor(base: string, node: Html.Element): string {
  const relative = node.attrs.find((attr) => qualified(attr) === "xml:base")?.value;
  if (!relative) return base;
  const path = resolveReference(base, relative.endsWith("/") ? relative + "_" : relative)?.path;
  // An external base must not reinterpret relative resources as archive paths.
  return path ?? "https://invalid.invalid/_";
}

interface ParsedChapter {
  html: Html.Element;
  body: Html.Element;
  head: Html.Element;
  nodes: { node: Html.Element; base: string }[];
  sheets: { base: string; href?: string; source?: string; media: string }[];
  passages: SearchPassage[];
}

export interface SearchPassage {
  block: number;
  text: string;
  rubyText?: string;
}

type SearchText = "base" | "ruby" | "none";

function parseChapter(source: string, path: string, xhtml: boolean, search = false): ParsedChapter {
  const root = parseContent(source, xhtml, false);
  const html = htmlElements(root).find((node) => node.tagName === "html")!;
  const head = htmlElements(html).find((node) => node.tagName === "head")!;
  const body = htmlElements(html).find((node) => node.tagName === "body")!;
  const documentBase = baseFor(path, html);
  const nodes: ParsedChapter["nodes"] = [];
  const sheets: ParsedChapter["sheets"] = [];
  const passages: ParsedChapter["passages"] = [];
  let nodeCount = 0;
  let blockCount = 0;
  // Keep existing reading positions stable by reserving separate IDs for unwrapped text.
  let looseCount = maxNodes;
  let looseBlock: number | undefined;
  let currentPassage: ParsedChapter["passages"][number] | undefined;

  function appendText(block: number, text: string, kind: SearchText): void {
    const anchor = block || looseBlock;
    if (!search || anchor === undefined || kind === "none") return;
    if (currentPassage?.block !== anchor) {
      currentPassage = { block: anchor, text: "" };
      passages.push(currentPassage);
    }
    if (kind === "ruby") {
      currentPassage.rubyText ??= currentPassage.text;
    } else {
      currentPassage.text += text;
    }
    if (currentPassage.rubyText !== undefined) currentPassage.rubyText += text;
  }

  function closePassage(): void {
    currentPassage = undefined;
    looseBlock = undefined;
  }

  function stylesheet(node: Html.Element, base: string): void {
    if (sheets.length >= 64) return;
    const media = htmlAttribute(node, "media");
    if (node.tagName === "style") {
      const content = node.childNodes.map((child) => "value" in child ? child.value : "").join("");
      sheets.push({ base, source: content, media });
    } else if (node.tagName === "link" && htmlAttribute(node, "rel").toLowerCase().split(/\s+/).includes("stylesheet") &&
               !htmlAttribute(node, "rel").toLowerCase().split(/\s+/).includes("alternate")) {
      sheets.push({ base, href: htmlAttribute(node, "href"), media });
    }
  }

  function filter(parent: Html.Element, base: string, depth: number, block: number, kind: SearchText = "base"): Html.ChildNode[] {
    if (depth >= maxDepth && parent.childNodes.length) throw new BookError("chapterLimit");
    const kept: Html.ChildNode[] = [];
    for (const node of parent.childNodes) {
      if (++nodeCount > maxNodes) throw new BookError("chapterLimit");
      if ("value" in node) {
        if (!block && looseBlock === undefined && /\S/u.test(node.value)) {
          looseBlock = ++looseCount;
          const anchor = defaultTreeAdapter.createElement("span", htmlSyntax.NS.HTML, [
            { name: "data-spine-block", value: String(looseBlock) },
          ]);
          defaultTreeAdapter.appendChild(anchor, node);
          kept.push(anchor);
        } else {
          kept.push(node);
        }
        appendText(block, node.value, kind);
      } else if ("tagName" in node) {
        if (node.namespaceURI === mathNamespace && node.tagName === "mfenced") {
          if (node.childNodes.length > maxNodes - nodeCount) throw new BookError("chapterLimit");
          expandMathFences(node);
        }
        const tag = node.tagName.toLowerCase();
        const itemBase = baseFor(base, node);
        const isSvg = node.namespaceURI === svgNamespace;
        const description = isSvg && (tag === "title" || tag === "desc");
        if (suppressed.has(tag) && !description) {
          stylesheet(node, itemBase);
          continue;
        }
        const note = hasSemantic(node, "epub:type", noteTypes) || hasSemantic(node, "role", noteRoles);
        const hidden = node.attrs.some((attr) => attr.name === "hidden");
        if (hidden && !note) continue;
        const attributes = isSvg ? svgAttributes : node.namespaceURI === mathNamespace ? mathAttributes : htmlAttributes;
        const tags = isSvg ? svgTags : node.namespaceURI === mathNamespace ? mathTags : reflowTags;
        if (!tags.has(tag)) {
          kept.push(...filter(node, itemBase, depth + 1, block, kind));
          continue;
        }

        const oldStyle = htmlAttribute(node, "style");
        const href = node.attrs.find((attr) => qualified(attr) === "href")?.value ??
          (isSvg ? node.attrs.find((attr) => qualified(attr) === "xlink:href")?.value : undefined);
        const src = htmlAttribute(node, "src");
        const srcset = htmlAttribute(node, "srcset");
        const media = htmlAttribute(node, "media");
        const sizes = htmlAttribute(node, "sizes");
        node.attrs = node.attrs.filter((attr) => {
          const name = qualified(attr).toLowerCase();
          if (sharedAttributes.has(name) || name.startsWith("aria-")) return true;
          if (isSvg && tag === "a" && name === "xlink:title") return true;
          if (!attributes.has(name) || attr.value.length > 20_000) return false;
          return !isSvg || !/url\s*\(/i.test(attr.value) || /^url\(\s*#[^()]*\s*\)$/i.test(attr.value);
        });
        if (note) {
          node.attrs.push({ name: "data-spine-note", value: "" });
          if (hidden) node.attrs.push({ name: "hidden", value: "" });
        }
        if (!htmlAttribute(node, "id") && tag === "a" && htmlAttribute(node, "name")) {
          node.attrs.push({ name: "id", value: htmlAttribute(node, "name") });
        }
        if (href) node.attrs.push({ name: "data-book-href", value: href });
        if (src) node.attrs.push({ name: "data-book-src", value: src });
        if (srcset) node.attrs.push({ name: "data-book-srcset", value: srcset });
        if (media && tag === "source") node.attrs.push({ name: "media", value: media });
        if (sizes && (tag === "source" || tag === "img")) node.attrs.push({ name: "sizes", value: sizes });
        if (oldStyle) node.attrs.push({ name: "data-book-style", value: oldStyle });
        const identifier = tag === "mi" && node.namespaceURI === mathNamespace && !htmlAttribute(node, "mathvariant")
          ? node.childNodes[0]
          : undefined;
        if (node.childNodes.length === 1 && identifier && "value" in identifier && /^\p{L}$/u.test(identifier.value.trim())) {
          node.attrs.push({ name: "data-spine-math-identifier", value: "" });
        }

        const marker = blockTags.has(tag) ? ++blockCount : block;
        if (marker !== block) {
          closePassage();
          node.attrs.push({ name: "data-spine-block", value: String(marker) });
        } else if (passageSpacingElements.has(tag)) appendText(block, " ", kind);
        // Readings can be searched without interrupting phrases through the ruby base.
        const childKind = kind === "none" || description || tag === "rp" ? "none" : tag === "rt" ? "ruby" : kind;
        nodes.push({ node, base: itemBase });
        node.childNodes = filter(node, itemBase, depth + 1, marker, childKind);
        for (const child of node.childNodes) child.parentNode = node;
        if (marker !== block) closePassage();
        else if (passageSpacingElements.has(tag)) appendText(block, " ", kind);
        kept.push(node);
      }
    }
    return kept;
  }

  for (const element of htmlElements(head)) stylesheet(element, baseFor(documentBase, element));
  body.childNodes = filter(body, baseFor(documentBase, body), 0, 0);
  for (const child of body.childNodes) child.parentNode = body;
  return { html, head, body, nodes, sheets, passages };
}

export function searchPassages(source: string, path: string, xhtml: boolean): SearchPassage[] {
  const { passages } = parseChapter(source, path, xhtml, true);
  for (const passage of passages) {
    passage.text = normalizeText(passage.text);
    if (passage.rubyText !== undefined) passage.rubyText = normalizeText(passage.rubyText);
  }
  return passages.filter((passage) => passage.text.length > 0 || passage.rubyText);
}

// Segment a bounded window. A paragraph in a technical book can be many pages long.
function contextSentence(match: RegExpExecArray): Pick<SearchHit, "excerpt" | "matchStart"> {
  const source = match.input;
  const start = Math.max(0, match.index - 92);
  const end = Math.min(source.length, match.index + match[0].length + 112);
  const window = source.slice(start, end);
  const index = match.index - start;
  const segments = new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(window);
  const first = segments.containing(index)!;
  const last = segments.containing(index + match[0].length - 1)!;
  let left = first.index, right = last.index + last.segment.length;
  const prefix = start > 0 && !left;
  const suffix = end < source.length && right === window.length;
  if (prefix) left = window.slice(0, Math.min(index, 24)).match(/^\S*?\s+/u)?.[0].length ??
    Number(index > 0 && /^[\uDC00-\uDFFF]/.test(window));
  if (suffix) right -= window.slice(Math.max(index + match[0].length, right - 24)).match(/\s+\S*$/u)?.[0].length ??
    Number(/[\uD800-\uDBFF]$/.test(window));
  const excerpt = (prefix ? "…" : "") + window.slice(left, right).trimEnd() + (suffix ? "…" : "");
  return { excerpt, matchStart: index - left + Number(prefix) };
}

export function chapterHits(passages: readonly SearchPassage[], path: string, query: RegExp, limit: number,
    context?: { direction: -1 | 1; boundary?: number }): SearchHit[] {
  const { direction = 1, boundary } = context ?? {};
  const hits: SearchHit[] = [];
  const matched = new Set<number>();
  // Loose text and nested elements can have unrelated block numbers. Follow document order.
  let start = direction === 1 ? 0 : passages.length - 1;
  if (boundary !== undefined) {
    let edge = -1;
    for (let i = 0; i < passages.length; i++) {
      if (passages[i]!.block !== boundary) continue;
      edge = i;
      if (direction < 0) break;
    }
    if (edge < 0) return hits;
    start = edge + direction;
  }
  for (let i = start; i >= 0 && i < passages.length; i += direction) {
    const { block, text, rubyText } = passages[i]!;
    if (matched.has(block)) continue;
    const match = query.exec(text) ?? (rubyText ? query.exec(rubyText) : null);
    if (!match) continue;
    if (context) {
      hits.push({ path, block, ...contextSentence(match), matchLength: match[0].length });
    } else {
      const source = match.input;
      const start = Math.max(0, match.index - 48);
      const end = Math.min(source.length, match.index + match[0].length + 78);
      const excerpt = (start ? "…" : "") + source.slice(start, end) + (end < source.length ? "…" : "");
      hits.push({ path, block, excerpt, matchStart: match.index - start + Number(start > 0), matchLength: match[0].length });
    }
    matched.add(block);
    if (hits.length >= limit) break;
  }
  return hits;
}

function viewport(chapter: ParsedChapter, section: Section): Chapter["viewport"] {
  if (!section.fixed) return;
  const metadata = htmlElements(chapter.head).find((element) => element.tagName === "meta" && htmlAttribute(element, "name").toLowerCase() === "viewport");
  const content = htmlAttribute(metadata, "content");
  let width = Number(/\bwidth\s*=\s*(\d+(?:\.\d+)?)/i.exec(content)?.[1]);
  let height = Number(/\bheight\s*=\s*(\d+(?:\.\d+)?)/i.exec(content)?.[1]);
  let svg: Html.Element | undefined;
  if (!width || !height) {
    svg = htmlElements(chapter.body).find((element) => element.tagName === "svg");
    if (!svg) return;
    const viewBox = htmlAttribute(svg, "viewBox").trim().split(/[\s,]+/).map(Number);
    if (viewBox.length === 4 && viewBox.every(Number.isFinite) && viewBox[2]! > 0 && viewBox[3]! > 0) {
      width = viewBox[2]!;
      height = viewBox[3]!;
    } else {
      const pixels = /^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/i;
      width = Number(pixels.exec(htmlAttribute(svg, "width"))?.[1]);
      height = Number(pixels.exec(htmlAttribute(svg, "height"))?.[1]);
    }
  }
  if (!(width > 0 && height > 0 && width <= 20_000 && height <= 20_000)) return;
  if (svg) {
    if (!htmlAttribute(svg, "width")) svg.attrs.push({ name: "width", value: String(width) });
    if (!htmlAttribute(svg, "height")) svg.attrs.push({ name: "height", value: String(height) });
  }
  return { width, height };
}

async function rewriteSrcset(assets: ChapterAssets, base: string, value: string): Promise<string> {
  const candidates: string[] = [];
  for (let i = 0; i < 24; i++) {
    value = value.replace(/^[,\s]+/, "");
    // A data URL uses a comma within the URL, before its base64 content.
    const reference = /^(?:data:\S+|[^,\s]+)/i.exec(value)?.[0];
    if (!reference) break;
    value = value.slice(reference.length);
    let descriptor = "";
    if (!reference.endsWith(",")) {
      const separator = value.indexOf(",");
      descriptor = (separator < 0 ? value : value.slice(0, separator)).trim();
      value = separator < 0 ? "" : value.slice(separator + 1);
    }
    if (descriptor && !/^(?:[0-9]+w|(?:[0-9]+|[0-9]*\.[0-9]+)x)$/.test(descriptor)) continue;
    const url = await assets.url(base, reference.replace(/,+$/, ""), true);
    if (url) candidates.push(descriptor ? url + " " + descriptor : url);
  }
  return candidates.join(", ");
}

function setLink(node: Html.Element, target: Target | undefined, external: string | undefined): void {
  if (!target && !external) return;
  node.attrs.push({ name: "href", value: "#" });
  if (target) {
    node.attrs.push({ name: "data-spine-path", value: target.path });
    if (target.fragment) node.attrs.push({ name: "data-spine-fragment", value: target.fragment });
  } else if (external) {
    node.attrs.push({ name: "data-spine-external", value: external });
  }
}

export async function renderChapter(archive: Archive, book: Publication, section: Section,
  sections: ReadonlyMap<string, Section>): Promise<Chapter> {
  if ((archive.size(section.path) ?? 0) > maxChapterText) throw new BookError("chapterLimit");
  const chapter = parseChapter(decodeText(await archive.read(section.path, maxChapterText)), section.path, book.xhtml.has(section.path));
  if (!section.fixed) {
    const scans = scanChapter(book, section.path, chapter.body, chapter.nodes);
    if (scans) return scans;
  }
  const assets = new ChapterAssets(archive, book);
  const css = new ChapterStyles(archive, assets);
  const styles: string[] = [];
  for (const sheet of chapter.sheets) {
    const result = sheet.href ? await css.sheet(sheet.base, sheet.href) : await css.rewrite(sheet.source ?? "", sheet.base);
    if (result) {
      // A media condition is parsed as CSS before it can wrap otherwise valid rules.
      styles.push(sheet.media ? await css.rewrite("@media " + sheet.media + "{" + result + "}", sheet.base) : result);
    }
  }

  const html = contextAttributes(chapter.html);
  const body = contextAttributes(chapter.body);
  for (const [context, base] of [[html, baseFor(section.path, chapter.html)], [body, baseFor(baseFor(section.path, chapter.html), chapter.body)]] as const) {
    if (context.style) context.style = await css.rewrite(context.style, base, true);
  }

  let omittedImages = 0;
  for (const { node, base } of chapter.nodes) {
    const tag = node.tagName.toLowerCase();
    const href = htmlAttribute(node, "data-book-href");
    const src = htmlAttribute(node, "data-book-src");
    const srcset = htmlAttribute(node, "data-book-srcset");
    const style = htmlAttribute(node, "data-book-style");
    node.attrs = node.attrs.filter((attribute) => !attribute.name.startsWith("data-book-"));
    if (style) {
      const rewritten = await css.rewrite(style, base, true);
      if (rewritten) node.attrs.push({ name: "data-spine-style", value: rewritten });
    }
    if (tag === "a" && href) {
      const target = resolveReference(href.startsWith("#") ? section.path : base, href);
      const local = target && sections.has(target.path) ? target : undefined;
      setLink(node, local, local ? undefined : externalReference(href));
    }
    if (tag === "use" && href.startsWith("#")) node.attrs.push({ name: "href", value: href });
    if (tag === "img" || tag === "source" || tag === "image") {
      const url = (src || tag === "image" && href) ? await assets.url(base, src || href, true) : undefined;
      const candidates = srcset ? await rewriteSrcset(assets, base, srcset) : "";
      if (url) node.attrs.push({ name: tag === "image" ? "href" : "src", value: url });
      if (candidates && tag !== "image") node.attrs.push({ name: "srcset", value: candidates });
      if ((src || href || srcset) && !url && !candidates && tag !== "source") {
        const picture = node.parentNode;
        if (tag === "img" && !section.fixed && !srcset && picture?.nodeName !== "picture") {
          const index = assets.defer(base, src);
          if (index !== undefined) {
            node.attrs.push({ name: "data-spine-deferred", value: String(index) });
            continue;
          }
        }
        const hasSource = picture?.nodeName === "picture" && htmlElements(picture)
          .some((sibling) => sibling.tagName === "source" && htmlAttribute(sibling, "srcset"));
        if (!hasSource) omittedImages++;
        node.attrs.push({ name: "data-spine-image-omitted", value: "" });
      }
    }
  }

  const dimensions = viewport(chapter, section);
  const rendered: Chapter = {
    path: section.path,
    markup: serialize(chapter.body),
    styles: styles.join("\n"),
    viewport: dimensions,
    body,
    html,
    assets: assets.assets,
    omittedImages,
  };
  if (assets.deferred.length) imageSources.set(rendered, assets.deferred);
  return rendered;
}
