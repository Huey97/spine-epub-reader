import { defaults, proseGradientProperty, type Bookmark, type Chapter, type Excerpt, type ImageAsset, type Position, type Preferences, type Target } from "../model";
import { anchorSelection, resolveExcerpt } from "./excerpt";
import type { Illustration } from "./illustrations";
import { nextImageRequest, ScanPages, scanStyles } from "./scans";
import { findSearchRanges } from "./search-highlight";
import { translate, type Language } from "./strings";
import { spaceMixedText } from "./text-spacing";

const serif = 'Charter, "Bitstream Charter", "Source Serif 4", Georgia, var(--spine-cjk-serif, serif)';
const sans = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, var(--spine-cjk-sans, sans-serif)';
const monospace = '"Cascadia Code", "SFMono-Regular", Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace';
const htmlNamespace = "http://www.w3.org/1999/xhtml";
const adjustedOpacity = "data-spine-adjusted-opacity";
const searchHighlight = "spine-search-match";
const excerptHighlight = "spine-excerpt";
const missingPicture = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#spine-missing";
const rasterMime = /^image\/(?:png|jpe?g|gif|webp|avif|bmp)$/;
const artwork = 'svg, svg *, math, math *, [role="img"], [role="img"] *';
const prose = ':is(body, body :where(p, li, h1, h2, h3, h4, h5, h6, td, th, dd, dt, blockquote, figcaption, ' +
  'a, abbr, b, bdi, bdo, cite, del, dfn, em, i, ins, mark, q, rp, rt, ruby, s, small, span, strong, sub, sup, time, u, var, [lang]))' +
  ':not(:where(pre, code, kbd, samp, pre *, code *, kbd *, samp *, ' + artwork + '))';
const readerOverrides = `
/* Earlier layers take precedence for important declarations, including publisher ID selectors. */
@layer spine-contrast {
  :root[data-spine-contrast]:not([data-spine-fixed]) {
    background-color: var(--spine-paper) !important;
    &[data-spine-text-background], & [data-spine-text-background] { ${proseGradientProperty}: none !important; }
  }
  :root[data-spine-contrast]:not([data-spine-fixed]) :is(body, body :where(:not(${artwork}))) {
    color: var(--spine-ink) !important;
    -webkit-text-fill-color: currentColor !important;
    background-color: transparent !important;
    border-color: var(--spine-rule) !important;
  }
  :root[data-spine-contrast]:not([data-spine-fixed]) body a[href]:not(:where(${artwork})) {
    &, & :where(:not(${artwork})) { color: var(--spine-link) !important; }
  }
  :root[data-spine-contrast]:not([data-spine-fixed]) body :where(mark) { background-color: color-mix(in srgb, var(--spine-link) 23%, var(--spine-paper)) !important; }
}
@layer spine-font {
  :root[data-spine-font="serif"]:not([data-spine-fixed]) ${prose} { font-family: ${serif} !important; }
  :root[data-spine-font="sans"]:not([data-spine-fixed]) ${prose} { font-family: ${sans} !important; }
  :root[data-spine-font="custom"]:not([data-spine-fixed]) ${prose} {
    font-family: var(--spine-custom-font), ${sans} !important;
  }
}
`;
function wrapTableIdentifiers(content: DocumentFragment): void {
  const doc = content.ownerDocument;
  const tables = new Set<HTMLTableElement>();
  for (const code of content.querySelectorAll("th :is(code, kbd, samp)")) {
    const words = doc.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    for (let node = words.nextNode() as Text | null; node; node = words.nextNode() as Text | null) {
      // Insert opportunities in the markup so copied and searchable text stays identical.
      const breaks = Array.from(node.data.matchAll(/[\p{L}\p{N}][_.\/-]+(?=[\p{L}\p{N}])/gu));
      for (const match of breaks.reverse()) {
        node.splitText(match.index + match[0].length).before(doc.createElement("wbr"));
      }
    }
    const table = code.closest("table");
    if (table && code.querySelector("wbr")) tables.add(table);
  }
  for (const table of tables) {
    const scroller = doc.createElement("div");
    scroller.dataset.spineTableScroll = "";
    table.before(scroller);
    scroller.append(table);
  }
}

const contentStyles = `
@property ${proseGradientProperty} { syntax: "*"; inherits: false; }
:root:where(:not([data-spine-fixed])) {
  color-scheme: var(--spine-scheme, light);
  background-color: var(--spine-paper) !important;
  color: var(--spine-ink);
}
:root {
  scrollbar-color: var(--spine-rule) transparent;
  overflow-wrap: anywhere;
}
html, body { margin: 0; }
:where([lang], [xml\\:lang]) {
  --spine-cjk-serif: initial;
  --spine-cjk-sans: initial;
}
:where(:lang(zh)) {
  --spine-cjk-serif: "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", SimSun, serif;
  --spine-cjk-sans: "Noto Sans CJK SC", "Source Han Sans SC", "Source Han Sans CN", "PingFang SC", "Microsoft YaHei", sans-serif;
}
:where(:lang(zh-Hant), :lang(zh-TW), :lang(zh-HK), :lang(zh-MO)) {
  --spine-cjk-serif: "Noto Serif CJK TC", "Source Han Serif TC", "Songti TC", PMingLiU, serif;
  --spine-cjk-sans: "Noto Sans CJK TC", "Source Han Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
}
:where(:lang(zh-HK), :lang(zh-MO), :lang(zh-Hant-HK), :lang(zh-Hant-MO)) {
  --spine-cjk-serif: "Noto Serif CJK HK", "Source Han Serif HC", "Songti TC", PMingLiU, serif;
  --spine-cjk-sans: "Noto Sans CJK HK", "Source Han Sans HC", "PingFang HK", "Microsoft JhengHei", sans-serif;
}
:where(:lang(ja)) {
  --spine-cjk-serif: "Noto Serif CJK JP", "Source Han Serif", "Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", serif;
  --spine-cjk-sans: "Noto Sans CJK JP", "Source Han Sans", "Hiragino Sans", "Yu Gothic", Meiryo, sans-serif;
}
:where(:lang(ko)) {
  --spine-cjk-serif: "Noto Serif CJK KR", "Source Han Serif K", Batang, "AppleMyungjo", serif;
  --spine-cjk-sans: "Noto Sans CJK KR", "Source Han Sans K", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
}
:root:not([data-spine-fixed]) body {
  box-sizing: border-box;
  margin: 0 auto !important;
  padding: clamp(22px, 4.6vw, 54px) clamp(16px, 4.8vw, 54px) clamp(38px, 7vh, 90px) !important;
  width: auto !important;
  max-width: 78ch !important;
  min-width: 0 !important;
  zoom: var(--spine-zoom, 1);
}
:root:not([data-spine-fixed]) body:where(:lang(zh), :lang(ja), :lang(ko)) { max-width: 42ic !important; }
:where(:root:not([data-spine-fixed]) body) { font-family: ${sans}; font-size: 13pt; line-height: ${defaults.spacing}; }
:where(:root:not([data-spine-fixed]) body) { text-autospace: normal; }
:where(pre, math, ruby, svg) { text-autospace: no-autospace; }
[data-spine-script-gap] { display: inline !important; padding-inline-start: .125em !important; }
:where(:root:not([data-spine-fixed])) :where(p, ul, ol, dl, blockquote, pre, table, figure) { margin-block: 0 1.05em; }
:where(:root:not([data-spine-fixed])) :where(h1, h2, h3, h4, h5, h6) { line-height: 1.2; margin: 1.25em 0 .55em; text-wrap: balance; }
:root:not([data-spine-fixed]) body > :first-child { margin-block-start: 0; }
@media (max-height: 250px) {
  :root[data-spine-note-preview] body { padding-block: 3px !important; }
  :root[data-spine-note-preview] body > :first-child :is(h1, h2, h3, h4, h5, h6):first-child {
    margin-block: 0 .15em;
  }
}
@media (max-height: 160px) {
  :root[data-spine-note-preview] body > :first-child :is(h1, h2, h3, h4, h5, h6):first-child {
    font-size: 1.05em;
    line-height: 1.1;
  }
}
:where(:root:not([data-spine-fixed])) :where(img, svg) { max-width: 100% !important; height: auto; object-fit: contain; }
:where(:root:not([data-spine-fixed])) :where(figure) { margin-inline: 0; }
:where(:root:not([data-spine-fixed])) :where(figcaption) { font-size: .9em; }
:where(:root:not([data-spine-fixed])) :where(pre, table) { max-width: 100% !important; overflow: auto; }
:where(:root:not([data-spine-fixed])) :where(table) { display: block; border-collapse: collapse; }
:where(:root:not([data-spine-fixed])) :where(th) { overflow-wrap: normal; }
:where(:root:not([data-spine-fixed])) :where(th code, th kbd, th samp) { overflow-wrap: anywhere; }
:where(:root:not([data-spine-fixed])) :where(th, td) { border: 1px solid var(--spine-rule); padding: .3em .6em; }
:where(:root:not([data-spine-fixed])) :where(table:has(th :is(code, kbd, samp)) :is(th, td)) { padding-inline: .35em; }
:where(:root:not([data-spine-fixed])) :where(th:has(:is(code, kbd, samp))) { line-height: 1.32; text-wrap: balance; }
:where([data-spine-table-scroll]) { max-width: 100%; overflow-x: auto; }
:where([data-spine-table-scroll] > table) { display: table; }
:where([data-spine-table-scroll] th:has(wbr)) { text-wrap: wrap; }
:where([data-spine-table-scroll] th :is(code, kbd, samp):has(wbr)) { overflow-wrap: break-word; }
:where(:root:not([data-spine-fixed])) :where(pre) {
  white-space: pre;
  border: 1px solid var(--spine-rule);
  border-radius: 6px;
  padding: .8em 1em;
  tab-size: 4;
  background-color: color-mix(in srgb, var(--spine-ink) 3%, var(--spine-paper));
}
:where(:root:not([data-spine-fixed])) :where(code, kbd, samp, pre) { font-family: ${monospace}; font-size: .91em; }
:where(:root:not([data-spine-fixed])) :where(pre code) { font-size: inherit; }
/* A normal glyph in an italic font also works on systems without Mathematical Alphanumeric Symbols. */
:where(math mi[data-spine-math-identifier]) { text-transform: none; font-style: italic; }
:where(blockquote) { border-inline-start: 2px solid var(--spine-rule); margin-inline: 0; padding-inline-start: 1em; }
:where(hr) { border: 0; border-block-start: 1px solid var(--spine-rule); }
:where(a[href]) { color: var(--spine-link); text-underline-offset: .16em; }
:where(a[href]:focus-visible, pre:focus-visible, summary:focus-visible) { outline: 2px solid var(--spine-link); outline-offset: 3px; }
:root[data-spine-spacing]:not([data-spine-fixed]) :is(body, body :where(p, li, td, th, dd, dt, blockquote, figcaption)) {
  line-height: var(--spine-leading) !important;
}
[data-spine-highlight] { outline: 2px solid var(--spine-link); outline-offset: 4px; }
::highlight(${searchHighlight}) { background-color: #f6d66f; color: #241c04; }
::highlight(${excerptHighlight}) {
  background-color: color-mix(in srgb, var(--spine-link) 24%, var(--spine-paper));
  color: var(--spine-ink);
}
@media (forced-colors: active) {
  ::highlight(${searchHighlight}), ::highlight(${excerptHighlight}) { background-color: Highlight; color: HighlightText; }
}
[data-spine-note][hidden] { display: none !important; }
.spine-image-placeholder {
  display: inline-block;
  padding: .35em .6em;
  border: 1px dashed var(--spine-rule);
  color: var(--spine-ink);
  font: italic .86em/1.5 system-ui, sans-serif;
}
.spine-image-placeholder[hidden], img[data-spine-picture-failed] { display: none !important; }
[data-spine-inspect] {
  appearance: none;
  max-width: 100%;
  margin-inline-start: .4em;
  border: 1px solid var(--spine-rule);
  border-radius: 4px;
  padding: 4px 7px;
  vertical-align: middle;
  background: var(--spine-paper);
  color: var(--spine-ink);
  font: 600 12px/1.3 system-ui, sans-serif;
  cursor: pointer;
}
[data-spine-inspect]:hover { border-color: var(--spine-link); }
[data-spine-inspect]:focus-visible { outline: 2px solid var(--spine-link); outline-offset: 2px; }
[data-spine-inspect][hidden] { display: none !important; }
${scanStyles}
:root[data-spine-fixed] { overflow: auto !important; }
:root[data-spine-fixed] body {
  position: relative !important;
  box-sizing: border-box;
  margin: 0 auto !important;
  padding: 0;
  width: var(--spine-width) !important;
  height: var(--spine-height) !important;
  zoom: var(--spine-zoom, 1);
  overflow: hidden;
}
:where(:root[data-spine-fixed]) {
  background-color: white;
  color: black;
  color-scheme: light;
}
`;

const frameHtml = `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src blob: data:; font-src blob: data:; base-uri 'none'; form-action 'none'">
<style>${readerOverrides}</style><style id="book-styles"></style><style>${contentStyles}</style></head><body></body></html>`;

interface Callbacks {
  scroll?: () => void;
  wheel?: (direction: -1 | 1, atEdge: boolean) => boolean;
  link: (value: Target | string, noteOpener?: Element) => void;
  key: (event: KeyboardEvent) => void;
  dismiss?: () => void;
  inspect?: (image: Illustration, opener: HTMLButtonElement) => void;
  image?: (id: number, index: number) => void;
}

export interface Destination {
  fragment?: string;
  position?: Position;
  excerpt?: { range: NonNullable<Excerpt["range"]>; label: string };
  hit?: { block: number; text: string };
}

function setContext(element: HTMLElement, values: Record<string, string>, language?: string): void {
  for (const key of ["id", "class", "lang", "xml:lang", "dir", "title", "role"]) {
    const value = values[key] ?? (key === "lang" ? values["xml:lang"] || language : undefined);
    if (value) element.setAttribute(key, value);
    else element.removeAttribute(key);
  }
}

export function isNoteReference(anchor: Element): boolean {
  return (anchor.getAttribute("epub:type") ?? "").split(/\s+/).includes("noteref") ||
    (anchor.getAttribute("role") ?? "").split(/\s+/).includes("doc-noteref");
}

export class Surface {
  private readonly doc: Document;
  private readonly win: Window & typeof globalThis;
  private readonly sheets: HTMLStyleElement;
  private readonly assets = new Map<number, string>();
  private readonly rasterAssets = new Set<string>();
  private readonly inspect?: Callbacks["inspect"];
  private readonly requestImage?: Callbacks["image"];
  private deferred?: { id: number; button: HTMLButtonElement; label: string; alt: string };
  scans?: ScanPages;
  private markers: HTMLElement[] = [];
  private blocks = new Map<number, HTMLElement>();
  private chapter?: Chapter;
  private prefs?: Preferences;
  private highlightFallback?: HTMLElement;
  private searchAnchor?: { range: Range; center: number; width: number; height: number };
  private rectScale = 1;
  private frameWidth = 0;
  private frameHeight = 0;
  private jumpAnchor?: { fragment: string; position: number };
  private horizontalFlow: -1 | 0 | 1 = 0;
  private clampedPosition?: Position;
  private layoutVersion = 0;

  private constructor(private readonly frame: HTMLIFrameElement, private readonly language: Language, calls: Callbacks) {
    this.doc = frame.contentDocument!;
    this.win = frame.contentWindow as Window & typeof globalThis;
    this.sheets = this.doc.querySelector("#book-styles")!;
    this.inspect = calls.inspect;
    this.requestImage = calls.image;
    if (calls.scroll) this.doc.addEventListener("scroll", (event) => {
      if (event.target === this.doc || event.target === this.readingScroller) {
        const anchor = this.searchAnchor;
        if (anchor && anchor.width === this.frame.clientWidth && anchor.height === this.frame.clientHeight) {
          const rect = this.matchRect(anchor.range);
          // Loading artwork above a result can change the scroll offset without moving the highlighted words.
          if (!rect || Math.abs(this.blockStart(rect) + this.blockSize(rect) / 2 - anchor.center) >= 2) {
            this.searchAnchor = undefined;
          }
        }
        calls.scroll?.();
      }
    }, { capture: true, passive: true });
    const wheel = calls.wheel;
    if (wheel) this.doc.addEventListener("wheel", (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const horizontalWheel = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
      if (horizontalWheel && !this.horizontalFlow) return;
      const delta = horizontalWheel ? event.deltaX * this.horizontalFlow : event.deltaY;
      if (!delta) return;
      const direction = delta < 0 ? -1 : 1;
      const nested = this.horizontalFlow && !horizontalWheel && this.canScrollInside(event.target, direction, false);
      if (wheel(direction, !nested && this.canTurnAtEdge(event.target, direction))) {
        event.preventDefault();
      } else if (!nested && !horizontalWheel && this.horizontalFlow && !this.hasSelection() && !this.canScrollInside(event.target, direction)) {
        const step = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? this.readingViewport :
          event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
        this.scrollAlongFlow(this.scrollPosition + delta * step);
        event.preventDefault();
      }
    }, { passive: false });
    this.doc.addEventListener("toggle", (event) => {
      if ((event.target as Element).localName === "details" && this.chapter) {
        this.refreshMarkers();
        calls.scroll?.();
      }
    }, true);
    this.doc.addEventListener("keydown", calls.key);
    if (calls.dismiss) this.doc.addEventListener("pointerdown", calls.dismiss, { passive: true });
    const onLink = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest("a[href]");
      if (!anchor) return;
      event.preventDefault();
      if (event.type === "auxclick" && event.button !== 1) return;
      const path = anchor.getAttribute("data-spine-path");
      const external = anchor.getAttribute("data-spine-external");
      if (path) {
        const fragment = anchor.getAttribute("data-spine-fragment") ?? undefined;
        const markedTarget = fragment && path === this.chapter?.path &&
          this.doc.getElementById(fragment)?.closest("[data-spine-note]");
        const preview = event.button === 0 && fragment && (isNoteReference(anchor) || markedTarget);
        calls.link({ path, fragment }, preview ? anchor : undefined);
      }
      else if (external && event.isTrusted) calls.link(external);
    };
    this.doc.addEventListener("click", onLink);
    this.doc.addEventListener("auxclick", onLink);
  }

  static create(frame: HTMLIFrameElement, language: Language, calls: Callbacks): Promise<Surface> {
    return new Promise((resolve) => {
      const loaded = () => {
        if (!frame.contentDocument?.getElementById("book-styles")) return;
        frame.removeEventListener("load", loaded);
        resolve(new Surface(frame, language, calls));
      };
      frame.addEventListener("load", loaded);
      frame.srcdoc = frameHtml;
    });
  }

  private assetUrls(value: string): string {
    return value.replace(/spine-book-asset:(\d+);/g, (_, index: string) => this.assetUrl(Number(index)));
  }

  private styleUrls(value: string): string {
    return value.replace(/(\burl\(["']?)spine-book-asset:(\d+);/gi,
      (_, prefix: string, index: string) => prefix + this.assetUrl(Number(index)));
  }

  private assetUrl(index: number): string {
    const existing = this.assets.get(index);
    if (existing) return existing;
    const asset = this.chapter?.assets[index];
    if (!asset) return "";
    const buffer = new Uint8Array(asset.bytes);
    const url = URL.createObjectURL(new Blob([buffer], { type: asset.mime }));
    this.assets.set(index, url);
    if (this.inspect && rasterMime.test(asset.mime)) this.rasterAssets.add(url);
    return url;
  }

  private releaseAssets(): void {
    this.cancelDeferred();
    this.scans?.dispose();
    this.scans = undefined;
    for (const url of this.assets.values()) URL.revokeObjectURL(url);
    this.assets.clear();
    this.rasterAssets.clear();
  }

  chapterAt(path: string): Chapter | undefined {
    return this.chapter?.path === path ? this.chapter : undefined;
  }

  clear(): void {
    this.layoutVersion++;
    this.clearSearchHighlight();
    this.releaseAssets();
    this.blocks.clear();
    this.markers = [];
    this.chapter = undefined;
    this.clampedPosition = undefined;
    this.frame.hidden = true;
    this.doc.body.replaceChildren();
    this.sheets.textContent = "";
  }

  show(chapter: Chapter, prefs: Preferences, language: string | undefined, destination: Destination): boolean {
    this.chapter = chapter;
    this.releaseAssets();
    setContext(this.doc.documentElement, chapter.html, language);
    setContext(this.doc.body, chapter.body);
    const template = this.doc.createElement("template");
    template.innerHTML = chapter.markup;
    if (!chapter.viewport) {
      spaceMixedText(template.content, chapter.markup);
      wrapTableIdentifiers(template.content);
      if (this.inspect) for (const block of template.content.querySelectorAll("pre")) {
        if (!block.closest("a[href]") && block.textContent?.trim()) {
          block.tabIndex = 0;
          block.setAttribute("aria-keyshortcuts", "Control+C Meta+C");
        }
      }
    }
    for (const element of template.content.querySelectorAll("[src], [srcset], image[href]")) {
      for (const name of ["src", "srcset", "href"]) {
        const value = element.getAttribute(name);
        if (value?.includes("spine-book-asset:")) element.setAttribute(name, this.assetUrls(value));
      }
    }
    this.doc.body.replaceChildren(template.content);
    if (chapter.scanCount && this.requestImage && this.inspect) {
      this.scans = new ScanPages(this.doc, this.language, this.requestImage, this.inspect);
    }
    this.doc.documentElement.toggleAttribute("data-spine-scans", !!this.scans);
    this.doc.documentElement.removeAttribute("data-spine-text-background");
    this.doc.body.removeAttribute("data-spine-text-background");
    if (!chapter.viewport && [chapter.styles, chapter.body.style, chapter.html.style, chapter.markup]
      .some((source) => source?.includes(proseGradientProperty))) {
      const text = this.doc.createTreeWalker(this.doc.body, NodeFilter.SHOW_TEXT);
      for (let node = text.nextNode(); node; node = text.nextNode()) {
        const parent = node.parentElement;
        if (!node.nodeValue?.trim() || parent?.namespaceURI !== htmlNamespace || parent.closest('[role="img"]')) continue;
        for (let ancestor: HTMLElement | null = parent; ancestor && !ancestor.hasAttribute("data-spine-text-background"); ancestor = ancestor.parentElement) {
          ancestor.setAttribute("data-spine-text-background", "");
        }
      }
    }
    this.markers = Array.from(this.doc.querySelectorAll<HTMLElement>("[data-spine-block]"));
    this.blocks = new Map(this.markers.map((element) => [Number(element.dataset.spineBlock), element]));
    if (!this.scans) this.doc.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
      if (image.dataset.spineDeferred !== undefined) {
        this.installDeferred(image);
        return;
      }
      this.watchImage(image);
      if (this.inspect && !chapter.viewport && image.isConnected) this.watchIllustration(image, this.inspect);
    });

    this.frame.hidden = false;
    this.apply(prefs);
    const shown = this.jump(destination);
    if (!this.scans && shown && (destination.fragment || destination.position?.block !== undefined || destination.position?.fraction || destination.hit !== undefined)) {
      const version = this.layoutVersion;
      const initial = this.scrollPosition;
      const visibleFonts = this.doc.fonts.ready.catch(() => undefined);
      const images = Array.from(this.doc.images, (image) => image.decode().catch(() => undefined));
      const settle = Promise.all([visibleFonts, ...images]);
      const timeout = new Promise((resolve) => setTimeout(resolve, 800));
      void Promise.race([settle, timeout]).then(() => {
        if (this.layoutVersion === version && (Math.abs(this.scrollPosition - initial) < 2 ||
            (this.clampedPosition && this.maxScroll - this.scrollPosition <= 1))) this.jump(destination);
      });
    }
    return shown;
  }

  private watchImage(image: HTMLImageElement): void {
    const picture = image.parentElement;
    if (picture?.tagName === "PICTURE" && picture.querySelector("source[srcset]")) {
      const badge = this.imagePlaceholder(image);
      badge.hidden = true;
      picture.after(badge);
      const showFallback = (missing: boolean) => {
        image.toggleAttribute("data-spine-picture-failed", missing);
        badge.hidden = !missing;
      };
      image.addEventListener("error", () => showFallback(true));
      image.addEventListener("load", () => showFallback(image.currentSrc === missingPicture));
      // Resizing can select a different candidate without dispatching a failed load.
      if (!image.hasAttribute("src")) image.src = missingPicture;
      return;
    }

    const omit = () => image.replaceWith(this.imagePlaceholder(image));
    if (image.hasAttribute("data-spine-image-omitted")) omit();
    else image.addEventListener("error", omit, { once: true });
  }

  private imagePlaceholder(image: HTMLImageElement): HTMLSpanElement {
    const badge = this.doc.createElement("span");
    badge.className = "spine-image-placeholder";
    badge.setAttribute("data-spine-image-placeholder", "");
    const label = translate("unavailableImage", this.language);
    const alt = image.getAttribute("alt")?.trim();
    badge.textContent = alt ? label + " · " + alt : label;
    return badge;
  }

  private installDeferred(image: HTMLImageElement): void {
    const request = this.requestImage;
    if (!request) {
      image.replaceWith(this.imagePlaceholder(image));
      return;
    }
    const index = Number(image.dataset.spineDeferred);
    const alt = image.alt.trim();
    const label = translate("viewImage", this.language) + (alt ? " · " + alt.slice(0, 100) : "");
    const button = this.doc.createElement("button");
    button.type = "button";
    button.id = image.id;
    button.dataset.spineInspect = "";
    button.setAttribute("aria-haspopup", "dialog");
    button.textContent = label;
    button.addEventListener("click", () => {
      if (this.deferred?.button === button) return;
      this.cancelDeferred();
      button.textContent = translate("loadingImage", this.language);
      const id = nextImageRequest();
      this.deferred = { id, button, label, alt };
      request(id, index);
    });
    const link = image.closest("a[href]");
    if (link) {
      image.replaceWith(this.doc.createTextNode(alt || translate("illustration", this.language)));
      link.after(button);
    } else image.replaceWith(button);
  }

  private cancelDeferred(): void {
    if (this.deferred) this.deferred.button.textContent = this.deferred.label;
    this.deferred = undefined;
  }

  async receiveImage(id: number, asset?: ImageAsset): Promise<void> {
    if (this.scans) return this.scans.receive(id, asset);
    const request = this.deferred;
    if (!request || request.id !== id || !this.inspect) return;
    const { button, alt } = request;
    const image = new Image();
    if (asset) {
      image.src = URL.createObjectURL(new Blob([new Uint8Array(asset.bytes)], { type: asset.mime }));
      await image.decode().catch(() => {});
    }
    const release = () => { if (asset) URL.revokeObjectURL(image.src); };
    if (this.deferred !== request) return release();
    this.cancelDeferred();
    if (!image.naturalWidth) {
      button.textContent = translate("retryImage", this.language);
      return release();
    }
    const language = button.closest("[lang]")?.getAttribute("lang") ?? "";
    this.inspect({ url: image.src, width: image.naturalWidth, height: image.naturalHeight, alt,
      caption: alt, language, captionLanguage: language, release }, button);
  }

  private watchIllustration(image: HTMLImageElement, inspect: NonNullable<Callbacks["inspect"]>): void {
    const media = image.parentElement?.tagName === "PICTURE" ? image.parentElement : image;
    const placement = media.closest("a") ?? media;
    const figure = image.closest("figure");
    const captionNode = figure?.querySelector(":scope > figcaption");
    const caption = captionNode?.textContent?.trim() ?? "";
    const alt = image.alt.trim();
    if (image.matches('[aria-hidden="true"], [role="presentation"], [role="none"]')) return;
    if (image.getAttribute("alt") === "" && !caption) return;
    const container = placement.closest("p, div, li, dd, dt, td, th, blockquote");
    if (!figure && placement.parentElement !== this.doc.body && container?.textContent?.trim()) return;

    const button = this.doc.createElement("button");
    const label = translate("enlargeImage", this.language);
    const description = alt || caption;
    button.type = "button";
    button.setAttribute("data-spine-inspect", "");
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", description ? label + " · " + description.slice(0, 160) : label);
    button.title = label;
    button.textContent = translate("enlarge", this.language);
    const source = () => image.complete && image.naturalWidth && image.naturalHeight &&
      this.rasterAssets.has(image.currentSrc.split("#", 1)[0]!) ? image.currentSrc : "";
    const update = () => {
      const url = source();
      if (url && !button.isConnected) placement.after(button);
      button.hidden = !url;
    };
    image.addEventListener("load", update);
    image.addEventListener("error", () => { button.hidden = true; });
    button.addEventListener("click", () => {
      const url = source();
      if (!url) return;
      inspect({
        url, width: image.naturalWidth, height: image.naturalHeight, alt, caption,
        language: image.closest("[lang]")?.getAttribute("lang") ?? "",
        captionLanguage: captionNode?.closest("[lang]")?.getAttribute("lang") ?? "",
      }, button);
    });
    update();
  }

  apply(prefs: Preferences): void {
    if (!this.chapter) return;
    this.prefs = prefs;
    const root = this.doc.documentElement;
    const outer = getComputedStyle(document.body);
    const fixed = this.chapter.viewport;
    const hostTheme = document.body.classList;
    const highContrastLight = hostTheme.contains("vscode-high-contrast-light");
    const highContrastDark = hostTheme.contains("vscode-high-contrast") && !highContrastLight;
    const highContrast = prefs.theme === "auto" && (highContrastDark || highContrastLight);
    const dark = prefs.theme === "dark" || (prefs.theme === "auto" && (hostTheme.contains("vscode-dark") || highContrastDark));
    const contrast = prefs.theme !== "auto" || dark || highContrast;
    const useBookStyles = Boolean(fixed || prefs.publisherStyles);
    root.removeAttribute("style");
    this.doc.body.removeAttribute("style");
    if (useBookStyles && this.chapter.html.style) root.style.cssText = this.styleUrls(this.chapter.html.style);
    if (useBookStyles && this.chapter.body.style) this.doc.body.style.cssText = this.styleUrls(this.chapter.body.style);
    this.sheets.textContent = useBookStyles ? this.styleUrls(this.chapter.styles) : "";
    root.toggleAttribute("data-spine-fixed", Boolean(fixed));
    root.toggleAttribute("data-spine-contrast", contrast);
    if (prefs.font === "book") root.removeAttribute("data-spine-font");
    else root.setAttribute("data-spine-font", prefs.font === "custom" && !prefs.customFont ? "sans" : prefs.font);
    if (prefs.font === "custom" && prefs.customFont && !fixed) {
      root.style.setProperty("--spine-custom-font", `"${prefs.customFont.replace(/["\\]/g, "\\$&")}"`);
    }
    const customSpacing = prefs.spacing !== defaults.spacing;
    root.toggleAttribute("data-spine-spacing", customSpacing);

    for (const element of [root, this.doc.body, ...this.doc.querySelectorAll<HTMLElement>(`[data-spine-style], [data-spine-revealed], [${adjustedOpacity}]`)]) {
      const style = element.getAttribute("data-spine-style");
      if (style !== null) {
        if (useBookStyles) element.setAttribute("style", this.styleUrls(style));
        else element.removeAttribute("style");
      } else if (element !== root && element !== this.doc.body && element.hasAttribute(adjustedOpacity)) {
        element.removeAttribute("style");
      }
      element.removeAttribute(adjustedOpacity);
      if (contrast && !fixed && element.namespaceURI === htmlNamespace && !element.closest('[role="img"]')) {
        element.style.removeProperty("color");
        element.style.removeProperty("-webkit-text-fill-color");
        element.style.removeProperty("background-color");
        if (element.style.background && !element.style.backgroundImage) element.style.removeProperty("background");
      }
      if (!fixed && element.namespaceURI === htmlNamespace) {
        if (prefs.font !== "book" && element.matches(prose)) element.style.removeProperty("font-family");
        if (customSpacing) element.style.removeProperty("line-height");
      }
      if (element.hasAttribute("data-spine-revealed")) element.style.setProperty("display", "block", "important");
    }

    for (const [name, value] of [
      ["paper", "--surface"], ["ink", "--ink"], ["link", "--accent"], ["rule", "--rule"],
    ] as const) {
      root.style.setProperty("--spine-" + name, outer.getPropertyValue(value).trim());
    }
    root.style.setProperty("--spine-scheme", dark ? "dark" : "light");
    root.style.setProperty("--spine-leading", String(prefs.spacing));
    if (highContrast && prefs.publisherStyles && !fixed) this.restoreTextOpacity();
    this.resize();
  }

  private restoreTextOpacity(): void {
    const visited = new Set<Element>();
    const dimmed = new Map<HTMLElement, number>();
    const text = this.doc.createTreeWalker(this.doc.body, NodeFilter.SHOW_TEXT);
    for (let node = text.nextNode(); node; node = text.nextNode()) {
      if (!node.nodeValue?.trim() || node.parentElement?.namespaceURI !== htmlNamespace) continue;
      for (let element: HTMLElement | null = node.parentElement; element && !visited.has(element); element = element.parentElement) {
        visited.add(element);
        const opacity = Number(this.win.getComputedStyle(element).opacity);
        if (opacity > 0 && opacity < 1) dimmed.set(element, opacity);
      }
    }
    if (!dimmed.size) return;

    // Opacity composites the whole wrapper. Keep its attenuation on artwork in mixed text and image blocks.
    const overrides = new Map<HTMLElement | SVGElement | MathMLElement, number>();
    for (const element of dimmed.keys()) overrides.set(element, 1);
    for (const element of this.doc.querySelectorAll<HTMLElement | SVGElement | MathMLElement>(
      ":is(picture, img, svg, math):not(:is(picture, svg, math) *)",
    )) {
      let opacity = 1;
      for (let parent = element.parentElement; parent; parent = parent.parentElement) opacity *= dimmed.get(parent) ?? 1;
      if (opacity < 1) overrides.set(element, opacity * Number(this.win.getComputedStyle(element).opacity));
    }
    for (const [element, opacity] of overrides) {
      element.style.setProperty("opacity", String(opacity), "important");
      element.setAttribute(adjustedOpacity, "");
    }
  }

  private refreshMarkers(): void {
    const visible: { element: HTMLElement; start: number }[] = [];
    const scroller = this.readingScroller;
    const followsScroll = new Map<Element, boolean>();
    const movesWithReading = (element: Element): boolean => {
      if (element === scroller) return true;
      const cached = followsScroll.get(element);
      if (cached !== undefined) return cached;
      const { position } = this.win.getComputedStyle(element);
      const moves = position !== "fixed" && position !== "sticky" &&
        (!element.parentElement || movesWithReading(element.parentElement));
      followsScroll.set(element, moves);
      return moves;
    };
    for (const element of this.scans?.buttons ?? this.blocks.values()) {
      // Sticky and fixed passages need not stay in scroll order as the reader moves.
      if (!movesWithReading(element)) continue;
      const rect = element.getBoundingClientRect();
      if (this.blockSize(rect) > 0) visible.push({ element, start: this.blockStart(rect) });
    }
    // Publisher styles can change visual order. Measure once and keep scroll capture logarithmic.
    this.markers = visible.sort((first, second) => first.start - second.start).map(({ element }) => element);
  }

  get layoutPending(): boolean {
    return this.frame.clientWidth !== this.frameWidth || this.frame.clientHeight !== this.frameHeight;
  }

  resize(): void {
    if (!this.chapter || !this.prefs || this.frame.hidden) return;
    const { viewport } = this.chapter;
    const root = this.doc.documentElement;
    let zoom = this.prefs.size / 100;
    if (viewport) {
      const stage = this.frame.parentElement!;
      zoom *= Math.min(stage.clientWidth / viewport.width, stage.clientHeight / viewport.height);
      root.style.setProperty("--spine-width", viewport.width + "px");
      root.style.setProperty("--spine-height", viewport.height + "px");
    }
    zoom = Math.max(.02, zoom);
    // A fixed page owns its document canvas. Keep the reader gutter outside the iframe.
    this.frame.style.maxWidth = viewport ? Math.ceil(viewport.width * zoom) + "px" : "";
    this.frame.style.maxHeight = viewport ? Math.ceil(viewport.height * zoom) + "px" : "";
    this.frameWidth = this.frame.clientWidth;
    this.frameHeight = this.frame.clientHeight;
    root.style.setProperty("--spine-zoom", String(zoom));
    // VS Code desktop disables Chromium's standardized zoom. Its CSSOM rectangles omit the reader zoom.
    this.rectScale = typeof root.currentCSSZoom === "number" ? 1 : zoom;
    // The body can supply the viewport's writing mode even when html computes to horizontal-tb.
    const rootMode = this.win.getComputedStyle(root).writingMode;
    const mode = rootMode === "horizontal-tb" ? this.win.getComputedStyle(this.doc.body).writingMode : rootMode;
    this.horizontalFlow = viewport || mode === "horizontal-tb" ? 0 : mode.endsWith("-rl") ? -1 : 1;
    const last = this.scans?.buttons.at(-1);
    if (last) {
      // Even a short page at the end of a tall split can be aligned to the top.
      const tail = (this.readingViewport - this.blockSize(last.getBoundingClientRect())) / zoom;
      root.style.setProperty("--spine-tail", Math.max(0, tail) + "px");
    }
    this.refreshMarkers();
  }

  clearSearchHighlight(): void {
    this.searchAnchor = undefined;
    const cleared = this.win.CSS.highlights?.delete(searchHighlight);
    const excerptCleared = this.win.CSS.highlights?.delete(excerptHighlight);
    if (cleared || excerptCleared || this.highlightFallback) this.layoutVersion++;
    this.highlightFallback?.removeAttribute("data-spine-highlight");
    this.highlightFallback = undefined;
  }

  jump(destination: Destination): boolean {
    this.cancelDeferred();
    this.layoutVersion++;
    this.jumpAnchor = undefined;
    this.clampedPosition = undefined;
    this.clearSearchHighlight();
    if (destination.hit) {
      const target = this.blocks.get(destination.hit.block);
      if (!target) return false;
      this.reveal(target);
      const ranges = findSearchRanges(target, destination.hit.text);
      const highlights = this.win.CSS.highlights;
      if (highlights && ranges.length) {
        for (const range of ranges) {
          const parent = range.startContainer.parentElement;
          if (parent && parent !== target) this.reveal(parent);
          if (parent && this.win.getComputedStyle(parent).visibility !== "visible") continue;
          if (!this.centerMatch(range)) continue;
          highlights.set(searchHighlight, new this.win.Highlight(...ranges));
          return true;
        }
        return false;
      }
      if (!target.getClientRects().length || this.win.getComputedStyle(target).visibility !== "visible") return false;
      this.highlightFallback = target;
      target.setAttribute("data-spine-highlight", "");
      target.scrollIntoView({ block: "center" });
    } else if (destination.fragment) {
      const target = this.doc.getElementById(destination.fragment);
      if (target) {
        this.reveal(target);
        target.scrollIntoView({ block: "start" });
        if (target.getClientRects().length) this.jumpAnchor = { fragment: destination.fragment, position: this.scrollPosition };
      } else this.scrollAlongFlow(0, true);
    } else if (destination.position) {
      const saved = destination.position;
      const first = saved.block === undefined ? undefined : this.blocks.get(saved.block);
      if (destination.excerpt && first) {
        this.reveal(first);
        const range = resolveExcerpt(this.blocks, first, destination.excerpt.range, destination.excerpt.label);
        if (range && this.win.CSS.highlights && this.centerMatch(range)) {
          this.win.CSS.highlights.set(excerptHighlight, new this.win.Highlight(range));
          return true;
        }
      }
      this.restore(saved);
    }
    else this.scrollAlongFlow(0, true);
    return true;
  }

  private matchRect(range: Range): DOMRect | undefined {
    return Array.from(range.getClientRects()).find((box) => box.width > 0 && box.height > 0);
  }

  private centerMatch(range: Range): boolean {
    let rect = this.matchRect(range);
    if (!rect) return false;
    const scrollContainers = "pre, table, [data-spine-table-scroll]";
    for (let overflow = range.startContainer.parentElement?.closest<HTMLElement>(scrollContainers); overflow;
      overflow = overflow.parentElement?.closest<HTMLElement>(scrollContainers)) {
      if (overflow.scrollWidth <= overflow.clientWidth) continue;
      const bounds = overflow.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) {
        const offset = rect.left - bounds.left + (rect.width - bounds.width) / 2;
        overflow.scrollBy({ left: offset / (overflow.currentCSSZoom ?? 1), behavior: "instant" });
        rect = this.matchRect(range) ?? rect;
      }
    }
    const center = this.scrollPosition + this.blockStart(rect) + this.blockSize(rect) / 2;
    this.scrollAlongFlow(center - this.readingViewport / 2);
    this.searchAnchor = { range, center: center - this.scrollPosition, width: this.frame.clientWidth, height: this.frame.clientHeight };
    return true;
  }

  preserveLayout(change: () => void, position?: Position): void {
    change();
    if (!position) return;
    if (this.searchAnchor && this.centerMatch(this.searchAnchor.range)) return;
    this.searchAnchor = undefined;
    this.restore(position);
  }

  currentSection(fragments: (string | undefined)[]): number {
    const current = this.scrollPosition;
    if (this.jumpAnchor && Math.abs(current - this.jumpAnchor.position) > 1) this.jumpAnchor = undefined;
    if (this.jumpAnchor) {
      const explicit = fragments.indexOf(this.jumpAnchor.fragment);
      if (explicit !== -1) return explicit;
    }
    const atEnd = current > 0 && this.maxScroll - current <= 1;
    const boundary = atEnd ? this.readingViewport : 12;
    let closest = fragments.indexOf(undefined);
    let closestStart = -Infinity;
    for (const [index, fragment] of fragments.entries()) {
      if (!fragment) continue;
      const anchor = this.doc.getElementById(fragment);
      if (!anchor?.getClientRects().length) continue;
      const start = this.blockStart(anchor.getBoundingClientRect());
      if (start <= boundary && start > closestStart) {
        closest = index;
        closestStart = start;
      }
    }
    return Math.max(0, closest);
  }

  private reveal(target: HTMLElement): void {
    let changed = false;
    for (let ancestor = target.closest("details:not([open])"); ancestor;
      ancestor = ancestor.parentElement?.closest("details:not([open])") ?? null) {
      ancestor.setAttribute("open", "");
      changed = true;
    }
    if (!target.getClientRects().length) {
      const note = target.closest<HTMLElement>("[data-spine-note]");
      if (note) {
        note.removeAttribute("hidden");
        note.removeAttribute("aria-hidden");
        note.setAttribute("data-spine-revealed", "");
        note.style.setProperty("display", "block", "important");
        changed = true;
      }
    }
    if (changed) this.refreshMarkers();
  }

  get textScale(): number { return this.rectScale; }

  selectedPassage(range: Range, label: string): Required<Omit<Bookmark, "id">> | undefined {
    const position = this.capture();
    if (!position) return;
    const { first, excerpt } = anchorSelection(range);
    const rect = this.matchRect(range);
    if (first && rect) {
      const bounds = first.getBoundingClientRect();
      const start = this.blockStart(rect);
      const size = this.blockSize(bounds);
      position.block = Number(first.dataset.spineBlock);
      position.offset = size ? Math.max(0, Math.min(1, (start - this.blockStart(bounds)) / size)) : 0;
      position.fraction = this.maxScroll ? Math.max(0, Math.min(1, (this.scrollPosition + start - 12) / this.maxScroll)) : 0;
    }
    return { position, label, excerpt };
  }

  bookmarkLabel(saved: Position): string {
    if (this.scans) return this.scans.label(this.scanIndex());
    const text = saved.block === undefined ? this.markers[0] : this.blocks.get(saved.block);
    const label = (text?.textContent ?? "").replace(/\s+/g, " ").trim();
    if (label.length <= 120) return label;
    const limit = 119; // Reserve one character for the ellipsis.
    const words = new Intl.Segmenter(undefined, { granularity: "word" }).segment(label);
    const boundary = words.containing(limit)!.index;
    const end = boundary || new Intl.Segmenter().segment(label).containing(limit)!.index;
    return label.slice(0, end).trimEnd() + "…";
  }

  private get readingScroller(): HTMLElement {
    const root = this.doc.documentElement;
    if (this.chapter?.viewport) return root;
    const body = this.doc.body;
    const horizontal = Boolean(this.horizontalFlow);
    if (this.scrollExtent(body, horizontal) <= 2) return root;
    // A visible root can use the body's overflow for the viewport. Only a separate body scrollport scrolls itself.
    const rootStyle = this.win.getComputedStyle(root);
    const rootOverflow = horizontal ? rootStyle.overflowX : rootStyle.overflowY;
    if (rootOverflow === "visible" || (rootOverflow !== "hidden" && rootOverflow !== "clip" &&
        this.scrollExtent(root, horizontal) > 2)) return root;
    const bodyStyle = this.win.getComputedStyle(body);
    const bodyOverflow = horizontal ? bodyStyle.overflowX : bodyStyle.overflowY;
    return /^(auto|scroll|overlay)$/.test(bodyOverflow) ? body : root;
  }

  private scrollExtent(element: Element, horizontal: boolean): number {
    return horizontal ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight;
  }

  private scrollScale(scrolling: HTMLElement): number {
    return scrolling === this.doc.body ? scrolling.currentCSSZoom ?? this.rectScale : 1;
  }

  get scrollPosition(): number {
    const scrolling = this.readingScroller;
    const offset = this.horizontalFlow ? this.horizontalFlow * scrolling.scrollLeft : scrolling.scrollTop;
    return offset * this.scrollScale(scrolling);
  }

  private get readingViewport(): number {
    const scrolling = this.readingScroller;
    const extent = this.horizontalFlow ? scrolling.clientWidth : scrolling.clientHeight;
    return extent * this.scrollScale(scrolling);
  }

  private get maxScroll(): number {
    const scrolling = this.readingScroller;
    return Math.max(0, this.scrollExtent(scrolling, Boolean(this.horizontalFlow))) * this.scrollScale(scrolling);
  }

  private blockStart(rect: DOMRect): number {
    const scrolling = this.readingScroller;
    if (scrolling === this.doc.body) {
      const port = scrolling.getBoundingClientRect();
      const scale = this.scrollScale(scrolling);
      const start = this.horizontalFlow ? port.left * this.rectScale + scrolling.clientLeft * scale :
        port.top * this.rectScale + scrolling.clientTop * scale;
      return this.horizontalFlow === -1 ? start + this.readingViewport - rect.right * this.rectScale :
        (this.horizontalFlow ? rect.left : rect.top) * this.rectScale - start;
    }
    if (this.horizontalFlow === -1) return this.readingViewport - rect.right * this.rectScale;
    return (this.horizontalFlow ? rect.left : rect.top) * this.rectScale;
  }

  private blockSize(rect: DOMRect): number {
    return (this.horizontalFlow ? rect.width : rect.height) * this.rectScale;
  }

  private scrollAlongFlow(position: number, resetInline = false): void {
    const scrolling = this.readingScroller;
    const offset = Math.max(0, position) / this.scrollScale(scrolling);
    scrolling.scrollTo(this.horizontalFlow
      ? { left: offset * this.horizontalFlow, top: resetInline ? 0 : undefined, behavior: "instant" }
      : { top: offset, left: resetInline ? 0 : undefined, behavior: "instant" });
  }

  private distanceToEdge(direction: -1 | 1): number {
    return direction < 0 ? this.scrollPosition : this.maxScroll - this.scrollPosition;
  }

  nearEdge(direction: -1 | 1): boolean {
    return this.distanceToEdge(direction) <= this.readingViewport * 2;
  }

  canTurnAtEdge(target: EventTarget | null, direction: -1 | 1): boolean {
    return this.distanceToEdge(direction) <= 2 && !this.hasSelection() &&
      !this.canScrollInside(target, direction) && (!this.horizontalFlow || !this.canScrollInside(target, direction, false));
  }

  scrollVerticalText(target: EventTarget | null, direction: -1 | 1, toEdge = false): boolean {
    if (!this.horizontalFlow || this.hasSelection() ||
        this.canScrollInside(target, direction) || this.canScrollInside(target, direction, false)) return false;
    const position = toEdge ? (direction < 0 ? 0 : this.maxScroll) :
      this.scrollPosition + direction * this.readingViewport * .9;
    this.scrollAlongFlow(position);
    return true;
  }

  private canScrollInside(target: EventTarget | null, direction: -1 | 1, horizontal = Boolean(this.horizontalFlow)): boolean {
    if (!(target instanceof this.win.Element)) return false;
    if (target.closest("input, select, textarea, [contenteditable]")) return true;
    const scroller = this.readingScroller;
    const root = this.doc.documentElement;
    for (let element: Element | null = target; element && element !== root && element !== scroller; element = element.parentElement) {
      const extent = this.scrollExtent(element, horizontal);
      if (extent <= 2) continue;
      const style = this.win.getComputedStyle(element);
      if (!/^(auto|scroll|overlay)$/.test(horizontal ? style.overflowX : style.overflowY)) continue;
      if (element === this.doc.body) {
        const rootStyle = this.win.getComputedStyle(root);
        if ((horizontal ? rootStyle.overflowX : rootStyle.overflowY) === "visible") continue;
      }
      const reversed = horizontal && (style.writingMode.endsWith("-rl") ||
        (style.writingMode === "horizontal-tb" && style.direction === "rtl"));
      const offset = horizontal ? Math.abs(element.scrollLeft) : element.scrollTop;
      const forward = direction * (horizontal ? this.horizontalFlow : 1) * (reversed ? -1 : 1) > 0;
      const distance = forward ? extent - offset : offset;
      if (distance > 2 || (horizontal ? style.overscrollBehaviorX : style.overscrollBehaviorY) !== "auto") return true;
    }
    return false;
  }

  private markerIndex(boundary: number): number {
    let low = 0;
    let high = this.markers.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (this.blockStart(this.markers[middle]!.getBoundingClientRect()) <= boundary) low = middle + 1;
      else high = middle;
    }
    return Math.max(0, low - 1);
  }

  scanIndex(): number {
    return this.markerIndex(13);
  }

  scanPosition(index: number): Position {
    const page = this.scans!.buttons[index]!;
    return { path: this.chapter!.path, block: Number(page.dataset.spineBlock), offset: 0, fraction: 0 };
  }

  capture(): Position | undefined {
    if (!this.chapter || this.frame.hidden) return;
    const current = this.scrollPosition;
    const max = this.maxScroll;
    if (this.clampedPosition && max - current <= 1) return { ...this.clampedPosition };
    this.clampedPosition = undefined;
    const fraction = max > 0 ? Math.min(1, Math.max(0, current / max)) : 1;
    const marker = this.markers[this.markerIndex(this.scans ? 13 : 12)];
    const rect = marker?.getBoundingClientRect();
    const size = rect ? this.blockSize(rect) : 0;
    const offset = rect && size > 0 ? Math.max(0, Math.min(1, (12 - this.blockStart(rect)) / size)) : 0;
    return {
      path: this.chapter.path,
      block: size && (current > 1 || marker?.closest("[data-spine-revealed]")) ? Number(marker!.dataset.spineBlock) : undefined,
      offset,
      fraction: current <= 1 ? 0 : fraction,
    };
  }

  restore(saved: Position): void {
    if (saved.path !== this.chapter?.path) return;
    const marker = saved.block === undefined ? undefined : this.blocks.get(saved.block);
    if (marker) this.reveal(marker);
    const rect = marker?.getBoundingClientRect();
    const size = rect ? this.blockSize(rect) : 0;
    const target = rect && size > 0
      ? this.scrollPosition + this.blockStart(rect) + saved.offset * size - 12
      : this.maxScroll * saved.fraction;
    this.scrollAlongFlow(target, true);
    // Keep the passage when the viewport reaches the chapter end before the anchor reaches the start.
    this.clampedPosition = size && target - this.scrollPosition > 1 ? saved : undefined;
  }

  progress(): number {
    return this.maxScroll > 0 ? Math.min(1, Math.max(0, this.scrollPosition / this.maxScroll)) : 1;
  }

  hasSelection(): boolean {
    const selection = this.doc.getSelection();
    return !!selection && !selection.isCollapsed;
  }

  focus(destination: Destination): void {
    this.frame.focus({ preventScroll: true });
    this.win.focus();
    const block = destination.hit?.block ?? destination.position?.block;
    const target = block !== undefined ? this.blocks.get(block) :
      destination.fragment ? this.doc.getElementById(destination.fragment) : undefined;
    if (!target?.getClientRects().length) return;
    target.focus({ preventScroll: true });
    if (this.doc.activeElement !== target && !target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  }
}
