import { createHash } from "node:crypto";
import { DOMParser, XMLSerializer, type Element } from "@xmldom/xmldom";
import { ErrorCodes, html as htmlSyntax, parse, type DefaultTreeAdapterTypes as Html } from "parse5";
import { BookError, type BookInfo, type PageEntry, type Section, type Target, type TextDirection, type TocEntry } from "../model";
import { Archive, decodeText, MiB } from "./archive";
import { resolveReference } from "./paths";

const packageLimit = 3 * MiB;
const maxSections = 4_000;
const maxTocEntries = 4_000;
const dcNamespace = "http://purl.org/dc/elements/1.1/";
const contentTypes = new Set(["application/xhtml+xml", "text/html", "image/svg+xml"]);
export const fontMime = new Set([
  "font/woff", "font/woff2", "font/ttf", "font/otf", "application/font-woff",
  "application/font-sfnt", "application/vnd.ms-opentype", "application/x-font-ttf", "application/x-font-opentype",
]);
const embeddedLabelTags = new Set(["audio", "canvas", "embed", "iframe", "img", "math", "object", "picture", "svg", "video"]);
const possibleXmlShorthand = /<(?!(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)[\s/>])[a-z][^<]*\/>/i;
const imageMime = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "image/avif", "image/bmp"]);
const mediaFromExtension: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  svg: "image/svg+xml", avif: "image/avif", bmp: "image/bmp",
  woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf",
};

interface Item {
  path?: string;
  type: string;
  properties: Set<string>;
  fallback: string;
}

export interface Publication {
  info: BookInfo;
  images: Map<string, string>;
  fonts: Map<string, string>;
  encoding: Map<string, { key: Buffer; length: number }>;
  xhtml: Set<string>;
}

export function htmlAttribute(element: Html.Element | undefined, name: string): string {
  return element?.attrs.find((attribute) => attribute.name === name)?.value ?? "";
}

export function htmlElements(node: Html.ParentNode): Html.Element[] {
  return node.childNodes.filter((child): child is Html.Element => "tagName" in child);
}

export function parseContent(source: string, xhtml: boolean, scriptingEnabled: boolean): Html.Document {
  const options = { scriptingEnabled };
  if (!xhtml || !source.includes("/>") || !possibleXmlShorthand.test(source)) return parse(source, options);

  let shorthand = false;
  const original = parse(source, {
    ...options,
    onParseError: ({ code }) => { if (code === ErrorCodes.nonVoidHtmlElementStartTagWithTrailingSolidus) shorthand = true; },
  });
  if (!shorthand) return original;

  try {
    const xml = new DOMParser({
      onError: (level, message) => { if (level !== "warning") throw new Error(message); },
    }).parseFromString(source, "application/xhtml+xml");
    if (xml.documentElement?.localName === "html" && xml.documentElement.namespaceURI === htmlSyntax.NS.HTML) {
      // The XML serializer expands empty XHTML elements with a required HTML end tag.
      return parse(new XMLSerializer().serializeToString(xml), options);
    }
  } catch {
    // Keep the HTML tree when declared XHTML is malformed.
  }
  return original;
}

function child(node: Element, name: string): Element | undefined {
  return children(node, name)[0];
}

function children(node: Element, name: string): Element[] {
  return Array.from(node.childNodes).filter(
    (candidate): candidate is Element => candidate.nodeType === 1 && (candidate as Element).localName === name,
  );
}

function value(node: { textContent: string | null } | undefined): string {
  return (node?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 512);
}

function metadataDirection(node: Element | undefined, inherited: string | null): TextDirection {
  const direction = node?.hasAttribute("dir") ? node.getAttribute("dir") : inherited;
  return direction === "ltr" || direction === "rtl" ? direction : "auto";
}

function sectionLabel(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).replace(/\.(?:x?html?|svg)$/i, "");
}

function hasTocLinks(entries: TocEntry[]): boolean {
  return entries.some((entry) => entry.target !== undefined || hasTocLinks(entry.children));
}

async function readXml(archive: Archive, path: string): Promise<Element> {
  const text = decodeText(await archive.read(path, packageLimit));
  const xml = new DOMParser({
    onError: (level, message) => { if (level !== "warning") throw new Error(message); },
  }).parseFromString(text, "application/xml");
  if (!xml.documentElement) throw new BookError("invalidBook");
  return xml.documentElement;
}

function navigationEntries(source: string, base: string, paths: Set<string>, xhtml: boolean): { toc: TocEntry[]; pages: PageEntry[] } {
  const root = parseContent(source, xhtml, true);
  let remaining = maxTocEntries;
  function findList(type: string, role: string): Html.Element | undefined {
    const pending: Html.ParentNode[] = [root];
    while (pending.length) {
      const node = pending.pop()!;
      if ("tagName" in node && node.tagName === "nav" &&
          (htmlAttribute(node, "epub:type").split(/\s+/).includes(type) ||
           htmlAttribute(node, "role").split(/\s+/).includes(role))) {
        return htmlElements(node).find((child) => child.tagName === "ol" || child.tagName === "ul");
      }
      const descendants = htmlElements(node);
      for (let i = descendants.length - 1; i >= 0; i--) pending.push(descendants[i]!);
    }
  }
  function label(element: Html.Element): string {
    let text = "";
    const pending: Html.ChildNode[] = [...element.childNodes].reverse();
    while (pending.length && text.length < 512) {
      const node = pending.pop()!;
      if ("value" in node) text += node.value;
      else if ("tagName" in node) {
        const svg = node.namespaceURI === htmlSyntax.NS.SVG;
        if (svg && node.tagName === "desc") continue;
        const alternative = embeddedLabelTags.has(node.tagName) &&
          ["alt", "title", "aria-label"].map((name) => htmlAttribute(node, name)).find((label) => label.trim());
        if (alternative) {
          text += alternative;
          continue;
        }
        const title = svg && node.tagName === "svg" ? htmlElements(node)
          .find((child) => child.namespaceURI === htmlSyntax.NS.SVG && child.tagName === "title" &&
            child.childNodes.some((part) => "value" in part ? part.value.trim() : "tagName" in part)) : undefined;
        if (title) pending.push(title);
        else for (let i = node.childNodes.length - 1; i >= 0; i--) pending.push(node.childNodes[i]!);
      }
    }
    return value({ textContent: text }) || value({ textContent: htmlAttribute(element, "aria-label").trim() || htmlAttribute(element, "title") });
  }
  function destination(link: Html.Element | undefined): Target | undefined {
    const href = htmlAttribute(link, "href");
    const target = href ? resolveReference(base, href) : undefined;
    return target && paths.has(target.path) ? target : undefined;
  }
  function list(element: Html.Element, depth: number): TocEntry[] {
    if (depth > 24) return [];
    const rows: TocEntry[] = [];
    for (const item of htmlElements(element)) {
      if (item.tagName !== "li") continue;
      if (remaining-- <= 0) break;
      const descendants = htmlElements(item);
      const title = descendants.find((entry) => entry.tagName === "a" || entry.tagName === "span");
      const sublist = descendants.find((entry) => entry.tagName === "ol" || entry.tagName === "ul");
      const target = destination(title);
      const nested = sublist ? list(sublist, depth + 1) : [];
      const name = (title && label(title)) || (target && sectionLabel(target.path));
      if (name) rows.push({ label: name, target, children: nested });
      else rows.push(...nested);
    }
    return rows;
  }
  const contents = findList("toc", "doc-toc");
  const pageList = findList("page-list", "doc-pagelist");
  const pages: PageEntry[] = [];
  for (const item of pageList ? htmlElements(pageList).slice(0, maxTocEntries) : []) {
    if (item.tagName !== "li") continue;
    const link = htmlElements(item).find((node) => node.tagName === "a");
    const target = destination(link);
    const name = link && label(link);
    if (target && name) pages.push({ label: name, target });
  }
  return { toc: contents ? list(contents, 0) : [], pages };
}

function tocForNcx(root: Element, base: string, paths: Set<string>): TocEntry[] {
  let remaining = maxTocEntries;
  function list(parent: Element, depth: number): TocEntry[] {
    if (depth > 24) return [];
    const result: TocEntry[] = [];
    for (const point of children(parent, "navPoint")) {
      if (remaining-- <= 0) break;
      const labels = child(point, "navLabel");
      const candidate = resolveReference(base, child(point, "content")?.getAttribute("src") ?? "");
      const target = candidate && paths.has(candidate.path) ? candidate : undefined;
      const name = value(labels && child(labels, "text")) || (target && sectionLabel(target.path));
      const nested = list(point, depth + 1);
      if (name) result.push({ label: name, target, children: nested });
      else result.push(...nested);
    }
    return result;
  }
  const map = child(root, "navMap");
  return map ? list(map, 0) : [];
}

function pagesForNcx(root: Element, base: string, paths: Set<string>): PageEntry[] {
  const pageList = child(root, "pageList");
  const pages: PageEntry[] = [];
  for (const item of pageList ? children(pageList, "pageTarget").slice(0, maxTocEntries) : []) {
    const src = child(item, "content")?.getAttribute("src");
    const target = src ? resolveReference(base, src) : undefined;
    if (!target || !paths.has(target.path)) continue;
    const name = children(item, "navLabel").map((node) => value(child(node, "text"))).find(Boolean) ||
      value({ textContent: item.getAttribute("value") });
    if (name) pages.push({ label: name, target });
  }
  return pages;
}

async function fontEncoding(archive: Archive, fonts: Map<string, string>, identifier: string): Promise<Publication["encoding"]> {
  const encoding: Publication["encoding"] = new Map();
  if (archive.size("META-INF/encryption.xml") === undefined) return encoding;
  const xml = await readXml(archive, "META-INF/encryption.xml");
  const idpf = identifier.replace(/[\t\r\n ]/g, "");
  const adobe = identifier.trim().replace(/^urn:uuid:/i, "").replace(/-/g, "");
  for (const encrypted of children(xml, "EncryptedData")) {
    const uri = child(child(encrypted, "CipherData") ?? encrypted, "CipherReference")?.getAttribute("URI") ?? "";
    const path = resolveReference("", uri)?.path;
    const algorithm = child(encrypted, "EncryptionMethod")?.getAttribute("Algorithm");
    if (!path || !fonts.has(path)) throw new BookError("encrypted");
    if (algorithm === "http://www.idpf.org/2008/embedding" && idpf) {
      encoding.set(path, { key: createHash("sha1").update(idpf).digest(), length: 1040 });
    } else if (algorithm === "http://ns.adobe.com/pdf/enc#RC" && /^[a-f0-9]{32}$/i.test(adobe)) {
      encoding.set(path, { key: Buffer.from(adobe, "hex"), length: 1024 });
    } else {
      throw new BookError("encrypted");
    }
  }
  return encoding;
}

export async function readPackage(archive: Archive, fallbackTitle: string): Promise<Publication> {
  if (archive.size("META-INF/container.xml") === undefined) throw new BookError("missingPackage");
  const container = await readXml(archive, "META-INF/container.xml");
  const rootfiles = child(container, "rootfiles");
  let packagePath: string | undefined;
  for (const rootfile of rootfiles ? children(rootfiles, "rootfile") : []) {
    const path = resolveReference("", rootfile.getAttribute("full-path") ?? "")?.path;
    if (path && archive.size(path) !== undefined) {
      packagePath = path;
      break;
    }
  }
  if (!packagePath) throw new BookError("missingPackage");

  const opf = await readXml(archive, packagePath);
  const metadata = child(opf, "metadata");
  const manifest = child(opf, "manifest");
  const spine = child(opf, "spine");
  if (opf.localName !== "package" || !metadata || !manifest || !spine) throw new BookError("invalidBook");
  const dc = (name: string) => children(metadata, name).filter((node) => node.namespaceURI === dcNamespace);
  const identifierId = opf.getAttribute("unique-identifier");
  const identifierNode = dc("identifier").find((node) => node.getAttribute("id") === identifierId) ?? dc("identifier")[0];
  const identifier = identifierNode?.textContent ?? "";
  const titles = dc("title");
  const mainTitle = children(metadata, "meta").find((node) => node.getAttribute("property") === "title-type" && value(node) === "main");
  const titleId = mainTitle?.getAttribute("refines")?.replace(/^#/, "");
  const titleNode = (titleId ? titles.find((node) => node.getAttribute("id") === titleId) : undefined) ?? titles[0];
  const title = value(titleNode);
  const packageDirection = opf.getAttribute("dir");
  const creators = dc("creator").map((node) => ({ name: value(node), direction: metadataDirection(node, packageDirection) }))
    .filter(({ name }) => name).slice(0, 20);
  const language = value(dc("language")[0]) || undefined;
  const publisher = dc("publisher").map(value).find(Boolean);
  // EPUB 2 can also record creation and modification dates. Show only a publication or unqualified date.
  const dates = dc("date").map((node) => ({
    event: node.getAttributeNS("http://www.idpf.org/2007/opf", "event") || node.getAttribute("event"),
    text: value(node),
  })).filter(({ text }) => text);
  const publicationDate = (dates.find(({ event }) => event === "publication") ?? dates.find(({ event }) => !event))?.text;
  const fixed = children(metadata, "meta").some((node) => node.getAttribute("property") === "rendition:layout" && value(node) === "pre-paginated");

  const items = new Map<string, Item>();
  const images = new Map<string, string>();
  const fonts = new Map<string, string>();
  const xhtml = new Set<string>();
  let navigation: string | undefined;
  let ncx: string | undefined;

  for (const node of children(manifest, "item")) {
    const id = node.getAttribute("id") ?? "";
    const path = resolveReference(packagePath, node.getAttribute("href") ?? "")?.path;
    const type = (node.getAttribute("media-type") ?? "").trim().toLowerCase();
    const properties = new Set((node.getAttribute("properties") ?? "").split(/\s+/));
    if (id && !items.has(id)) items.set(id, { path, type, properties, fallback: node.getAttribute("fallback") ?? "" });
    if (!path) continue;
    if (properties.has("nav")) navigation ??= path;
    if (type === "application/x-dtbncx+xml") ncx ??= path;
    if (type === "application/xhtml+xml") xhtml.add(path);
    const extensionMime = mediaFromExtension[path.split(".").at(-1)?.toLowerCase() ?? ""];
    if (imageMime.has(type)) images.set(path, type);
    else if (fontMime.has(type)) fonts.set(path, type);
    else if (extensionMime && imageMime.has(extensionMime)) images.set(path, extensionMime);
    else if (extensionMime && fontMime.has(extensionMime)) fonts.set(path, extensionMime);
  }

  const sections: Section[] = [];
  const paths = new Set<string>();
  const occurrences = new Map<string, Section[]>();
  const add = (item: Item, linear: boolean, properties: string[]) => {
    const path = item.path;
    if (!path) return;
    if (sections.length >= maxSections) throw new BookError("archiveLimit");
    paths.add(path);
    const section = {
      path,
      linear,
      fixed: properties.includes("rendition:layout-pre-paginated") ||
        (fixed && !properties.includes("rendition:layout-reflowable")) || item.type === "image/svg+xml",
    };
    sections.push(section);
    const matches = occurrences.get(path);
    if (matches) matches.push(section);
    else occurrences.set(path, [section]);
  };
  for (const ref of children(spine, "itemref")) {
    let id = ref.getAttribute("idref") ?? "";
    const visited = new Set<string>();
    while (id && !visited.has(id)) {
      visited.add(id);
      const item = items.get(id);
      if (!item) break;
      if (item.path && contentTypes.has(item.type) && archive.size(item.path) !== undefined) {
        add(item, ref.getAttribute("linear") !== "no", (ref.getAttribute("properties") ?? "").split(/\s+/));
        break;
      }
      id = item.fallback;
    }
  }
  if (!sections.length) throw new BookError("noChapters");
  if (!sections.some((section) => section.linear)) sections[0]!.linear = true;
  for (const matches of occurrences.values()) {
    if (matches.length < 2) continue;
    // Path-only links and saved positions resolve to the first linear occurrence.
    const first = matches.find((section) => section.linear) ?? matches[0];
    for (const [index, section] of matches.entries()) {
      if (section !== first) section.occurrence = index + 1;
    }
  }
  for (const item of items.values()) {
    if (item.path && !paths.has(item.path) && item.path !== navigation &&
        (item.type === "application/xhtml+xml" || item.type === "text/html") &&
        archive.size(item.path) !== undefined) add(item, false, []);
  }

  let toc: TocEntry[] = [];
  let pages: PageEntry[] = [];
  if (navigation) {
    try {
      ({ toc, pages } = navigationEntries(decodeText(await archive.read(navigation, packageLimit)), navigation, paths, xhtml.has(navigation)));
    } catch {
      // Books with unusable navigation can still be read in spine order.
    }
  }
  const referencedNcx = items.get(spine.getAttribute("toc") ?? "")?.path;
  for (const path of new Set([referencedNcx, ncx])) {
    const needsToc = !hasTocLinks(toc);
    if (!needsToc && pages.length) break;
    if (!path) continue;
    try {
      const root = await readXml(archive, path);
      if (needsToc) toc = tocForNcx(root, path, paths);
      if (!pages.length) pages = pagesForNcx(root, path, paths);
    } catch {
      // The spine also provides a fallback for damaged EPUB 2 navigation.
    }
  }
  if (!hasTocLinks(toc)) {
    toc = sections.filter((section) => section.linear).map(({ path, occurrence }) => ({
      label: sectionLabel(path),
      target: occurrence === undefined ? { path } : { path, occurrence },
      children: [],
    }));
  }

  return {
    info: {
      title: title || fallbackTitle,
      titleDirection: title ? metadataDirection(titleNode, packageDirection) : "auto",
      authors: creators.map(({ name }) => name),
      authorDirections: creators.map(({ direction }) => direction),
      language, publisher, publicationDate,
      identifier: value(identifierNode) || undefined,
      epubVersion: opf.getAttribute("version")?.trim().slice(0, 32) || undefined,
      rtl: spine.getAttribute("page-progression-direction") === "rtl", sections, toc,
      pages: pages.length ? pages : undefined,
    },
    images,
    fonts,
    encoding: await fontEncoding(archive, fonts, identifier),
    xhtml,
  };
}
