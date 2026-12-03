import type { Chapter, Position, Preferences, Target } from "../model";
import { translate, type Language } from "./strings";

const serif = 'Charter, "Source Serif 4", Georgia, "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
const sans = 'system-ui, "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const missingPicture = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#spine-missing";
const contentStyles = `
:root {
  color-scheme: var(--spine-scheme, light);
  background-color: var(--spine-paper) !important;
  color: var(--spine-ink);
  scrollbar-color: var(--spine-rule) transparent;
  overflow-wrap: anywhere;
}
html, body { margin: 0; }
:root:not([data-spine-fixed]) body {
  box-sizing: border-box;
  margin: 0 auto !important;
  padding: clamp(22px, 4.6vw, 54px) clamp(16px, 4.8vw, 54px) clamp(38px, 7vh, 90px) !important;
  width: auto !important;
  max-width: 78ch !important;
  min-width: 0 !important;
  zoom: var(--spine-zoom, 1);
}
:where(:root:not([data-spine-fixed]) body) { font-family: ${serif}; font-size: 17px; line-height: 1.7; }
:where(:root:not([data-spine-fixed])) :where(p, ul, ol, dl, blockquote, pre, table, figure) { margin-block: 0 1.05em; }
:where(:root:not([data-spine-fixed])) :where(h1, h2, h3, h4, h5, h6) { line-height: 1.2; margin: 1.25em 0 .55em; text-wrap: balance; }
:root:not([data-spine-fixed]) body > :first-child { margin-block-start: 0; }
:where(:root:not([data-spine-fixed])) :where(img, svg) { max-width: 100% !important; height: auto; object-fit: contain; }
:where(:root:not([data-spine-fixed])) :where(figure) { margin-inline: 0; }
:where(:root:not([data-spine-fixed])) :where(figcaption) { font-size: .9em; }
:where(:root:not([data-spine-fixed])) :where(pre, table) { max-width: 100% !important; overflow: auto; }
:where(:root:not([data-spine-fixed])) :where(table) { display: block; border-collapse: collapse; }
:where(:root:not([data-spine-fixed])) :where(th, td) { border: 1px solid var(--spine-rule); padding: .3em .6em; }
:where(:root:not([data-spine-fixed])) :where(pre) { white-space: pre; border: 1px solid var(--spine-rule); border-radius: 4px; padding: .8em 1em; tab-size: 4; }
:where(code, kbd, samp, pre) { font-family: "Cascadia Code", "SFMono-Regular", Consolas, monospace; font-size: .91em; }
:where(pre code) { font-size: inherit; }
/* A normal glyph in an italic font also works on systems without Mathematical Alphanumeric Symbols. */
:where(math mi[data-spine-math-identifier]) { text-transform: none; font-style: italic; }
:where(blockquote) { border-inline-start: 2px solid var(--spine-rule); margin-inline: 0; padding-inline-start: 1em; }
:where(hr) { border: 0; border-block-start: 1px solid var(--spine-rule); }
:where(a[href]) { color: var(--spine-link); text-underline-offset: .16em; }
:where(a[href]:focus-visible, summary:focus-visible) { outline: 2px solid var(--spine-link); outline-offset: 3px; }
:root[data-spine-font]:not([data-spine-fixed]) :is(body, body :where(p, li, h1, h2, h3, h4, h5, h6, td, th, dd, dt, blockquote, figcaption, span)) {
  font-family: var(--spine-font) !important;
}
:root[data-spine-spacing]:not([data-spine-fixed]) :is(body, body :where(p, li, td, th, dd, dt, blockquote, figcaption)) {
  line-height: var(--spine-leading) !important;
}
:root[data-spine-contrast]:not([data-spine-fixed]) :is(body, body :where(:not(svg, svg *, math, math *))) {
  color: var(--spine-ink) !important;
  background-color: transparent !important;
  border-color: var(--spine-rule) !important;
}
:root[data-spine-contrast]:not([data-spine-fixed]) body a[href] { color: var(--spine-link) !important; }
:root[data-spine-contrast]:not([data-spine-fixed]) body :where(mark) { background-color: color-mix(in srgb, var(--spine-link) 23%, var(--spine-paper)) !important; }
[data-spine-highlight] { outline: 2px solid var(--spine-link); outline-offset: 4px; }
[data-spine-note][hidden] { display: none !important; }
.spine-image-placeholder {
  display: inline-block;
  padding: .35em .6em;
  border: 1px dashed var(--spine-rule);
  color: var(--spine-ink);
  font: italic .86em/1.5 system-ui, sans-serif;
}
.spine-image-placeholder[hidden], img[data-spine-picture-failed] { display: none !important; }
:root[data-spine-fixed] body {
  position: relative !important;
  box-sizing: border-box;
  margin: 0 auto !important;
  padding: 0;
  width: var(--spine-width) !important;
  height: var(--spine-height) !important;
  zoom: var(--spine-zoom, 1);
  overflow: hidden;
  background-color: white;
  color: black;
  color-scheme: light;
}
`;

const frameHtml = `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src blob: data:; font-src blob: data:; base-uri 'none'; form-action 'none'">
<style id="book-styles"></style><style>${contentStyles}</style></head><body></body></html>`;

interface Callbacks {
  scroll?: () => void;
  link: (value: Target | string, noteOpener?: Element) => void;
  key: (event: KeyboardEvent) => void;
  dismiss?: () => void;
}

interface Destination {
  fragment?: string;
  position?: Position;
  hit?: number;
}

function setContext(element: HTMLElement, values: Record<string, string>, language?: string): void {
  for (const key of ["id", "class", "lang", "xml:lang", "dir", "title", "role"]) {
    const value = values[key] ?? (key === "lang" ? values["xml:lang"] || language : undefined);
    if (value) element.setAttribute(key, value);
    else element.removeAttribute(key);
  }
}

function isNoteReference(anchor: Element): boolean {
  return (anchor.getAttribute("epub:type") ?? "").split(/\s+/).includes("noteref") ||
    (anchor.getAttribute("role") ?? "").split(/\s+/).includes("doc-noteref");
}

export class Surface {
  private readonly doc: Document;
  private readonly win: Window;
  private readonly sheets: HTMLStyleElement;
  private readonly assets = new Map<number, string>();
  private markers: HTMLElement[] = [];
  private blocks = new Map<number, HTMLElement>();
  private chapter?: Chapter;
  private prefs?: Preferences;
  private highlighted?: HTMLElement;
  private layoutVersion = 0;

  private constructor(private readonly frame: HTMLIFrameElement, private readonly language: Language, calls: Callbacks) {
    this.doc = frame.contentDocument!;
    this.win = frame.contentWindow!;
    this.sheets = this.doc.querySelector("#book-styles")!;
    if (calls.scroll) this.doc.addEventListener("scroll", calls.scroll, { passive: true });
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
    return url;
  }

  private releaseAssets(): void {
    for (const url of this.assets.values()) URL.revokeObjectURL(url);
    this.assets.clear();
  }

  chapterAt(path: string): Chapter | undefined {
    return this.chapter?.path === path ? this.chapter : undefined;
  }

  clear(): void {
    this.layoutVersion++;
    this.releaseAssets();
    this.blocks.clear();
    this.markers = [];
    this.chapter = undefined;
    this.highlighted = undefined;
    this.frame.hidden = true;
    this.doc.body.replaceChildren();
    this.sheets.textContent = "";
  }

  show(chapter: Chapter, prefs: Preferences, language: string | undefined, destination: Destination): void {
    const version = ++this.layoutVersion;
    this.chapter = chapter;
    this.releaseAssets();
    setContext(this.doc.documentElement, chapter.html, language);
    setContext(this.doc.body, chapter.body);
    const template = this.doc.createElement("template");
    template.innerHTML = chapter.markup;
    for (const element of template.content.querySelectorAll("[src], [srcset], image[href]")) {
      for (const name of ["src", "srcset", "href"]) {
        const value = element.getAttribute(name);
        if (value?.includes("spine-book-asset:")) element.setAttribute(name, this.assetUrls(value));
      }
    }
    this.doc.body.replaceChildren(template.content);
    this.markers = Array.from(this.doc.querySelectorAll<HTMLElement>("[data-spine-block]"));
    this.blocks = new Map(this.markers.map((element) => [Number(element.dataset.spineBlock), element]));
    this.highlighted = undefined;
    this.doc.querySelectorAll<HTMLImageElement>("img").forEach((image) => this.watchImage(image));

    this.frame.hidden = false;
    this.apply(prefs);
    this.jump(destination);
    if (destination.fragment || destination.position?.block || destination.hit !== undefined) {
      const initial = this.scrollTop;
      const visibleFonts = this.doc.fonts.ready.catch(() => undefined);
      const images = Array.from(this.doc.images, (image) => image.decode().catch(() => undefined));
      const settle = Promise.all([visibleFonts, ...images]);
      const timeout = new Promise((resolve) => setTimeout(resolve, 800));
      void Promise.race([settle, timeout]).then(() => {
        if (this.layoutVersion === version && Math.abs(this.scrollTop - initial) < 2) this.jump(destination);
      });
    }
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
    const label = translate("unavailableImage", this.language);
    const alt = image.getAttribute("alt")?.trim();
    badge.textContent = alt ? label + " · " + alt : label;
    return badge;
  }

  apply(prefs: Preferences): void {
    if (!this.chapter) return;
    this.prefs = prefs;
    const root = this.doc.documentElement;
    const outer = getComputedStyle(document.body);
    const fixed = this.chapter.viewport;
    const dark = prefs.theme === "dark" || (prefs.theme === "auto" &&
      (document.body.classList.contains("vscode-dark") || document.body.classList.contains("vscode-high-contrast")));
    const contrast = dark || (prefs.theme === "auto" && document.body.classList.contains("vscode-high-contrast-light"));
    const useBookStyles = Boolean(fixed || prefs.publisherStyles);
    root.removeAttribute("style");
    this.doc.body.removeAttribute("style");
    if (useBookStyles && this.chapter.html.style) root.style.cssText = this.styleUrls(this.chapter.html.style);
    if (useBookStyles && this.chapter.body.style) this.doc.body.style.cssText = this.styleUrls(this.chapter.body.style);
    this.sheets.textContent = useBookStyles ? this.styleUrls(this.chapter.styles) : "";
    root.toggleAttribute("data-spine-fixed", Boolean(fixed));
    root.toggleAttribute("data-spine-contrast", contrast);
    root.toggleAttribute("data-spine-font", prefs.font !== "book");
    root.toggleAttribute("data-spine-spacing", prefs.spacing !== 1.7);

    for (const element of [root, this.doc.body, ...this.doc.querySelectorAll<HTMLElement>("[data-spine-style], [data-spine-revealed]")]) {
      const style = element.getAttribute("data-spine-style");
      if (style !== null) {
        if (useBookStyles) element.setAttribute("style", this.styleUrls(style));
        else element.removeAttribute("style");
      }
      if (contrast && !fixed && (element.namespaceURI === "http://www.w3.org/1999/xhtml")) {
        element.style.removeProperty("color");
        element.style.removeProperty("background-color");
        if (element.style.background && !element.style.backgroundImage) element.style.removeProperty("background");
      }
      if (!fixed && prefs.font !== "book") element.style.removeProperty("font-family");
      if (!fixed && prefs.spacing !== 1.7) element.style.removeProperty("line-height");
      if (element.hasAttribute("data-spine-revealed")) element.style.setProperty("display", "block", "important");
    }

    for (const [name, value] of [
      ["paper", "--surface"], ["ink", "--ink"], ["link", "--accent"], ["rule", "--rule"],
    ] as const) {
      root.style.setProperty("--spine-" + name, outer.getPropertyValue(value).trim());
    }
    root.style.setProperty("--spine-scheme", dark ? "dark" : "light");
    root.style.setProperty("--spine-font", prefs.font === "sans" ? sans : serif);
    root.style.setProperty("--spine-leading", String(prefs.spacing));
    this.resize();
  }

  private refreshMarkers(): void {
    const visible: { element: HTMLElement; top: number }[] = [];
    for (const element of this.blocks.values()) {
      const rect = element.getBoundingClientRect();
      if (rect.height > 0) visible.push({ element, top: rect.top });
    }
    // Publisher styles can change visual order. Measure once and keep scroll capture logarithmic.
    this.markers = visible.sort((first, second) => first.top - second.top).map(({ element }) => element);
  }

  resize(): void {
    if (!this.chapter || !this.prefs || this.frame.hidden) return;
    const { viewport } = this.chapter;
    const root = this.doc.documentElement;
    let zoom = this.prefs.size / 100;
    if (viewport) {
      zoom *= Math.min(this.frame.clientWidth / viewport.width, this.frame.clientHeight / viewport.height);
      root.style.setProperty("--spine-width", viewport.width + "px");
      root.style.setProperty("--spine-height", viewport.height + "px");
    }
    root.style.setProperty("--spine-zoom", String(Math.max(.02, zoom)));
    this.refreshMarkers();
  }

  jump(destination: Destination): void {
    this.highlighted?.removeAttribute("data-spine-highlight");
    this.highlighted = undefined;
    if (destination.hit !== undefined) {
      this.highlighted = this.blocks.get(destination.hit);
      if (!this.highlighted) {
        this.win.scrollTo(0, 0);
        return;
      }
      this.reveal(this.highlighted);
      this.highlighted.setAttribute("data-spine-highlight", "");
      this.highlighted.scrollIntoView({ block: "center" });
    } else if (destination.fragment) {
      const target = this.doc.getElementById(destination.fragment);
      if (target) {
        this.reveal(target);
        target.scrollIntoView({ block: "start" });
      } else this.win.scrollTo(0, 0);
    } else if (destination.position) this.restore(destination.position);
    else this.win.scrollTo(0, 0);
  }

  private reveal(target: HTMLElement): void {
    const details = target.closest("details:not([open])");
    if (details) details.setAttribute("open", "");
    if (target.getClientRects().length) return;
    const note = target.closest<HTMLElement>("[data-spine-note]");
    if (note) {
      note.removeAttribute("hidden");
      note.removeAttribute("aria-hidden");
      note.setAttribute("data-spine-revealed", "");
      note.style.setProperty("display", "block", "important");
      this.refreshMarkers();
    }
  }

  bookmarkLabel(saved: Position): string {
    const text = saved.block === undefined ? this.markers[0] : this.blocks.get(saved.block);
    return (text?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  }

  get scrollTop(): number { return this.doc.scrollingElement?.scrollTop ?? 0; }

  private get maxScroll(): number {
    const scrolling = this.doc.scrollingElement;
    return scrolling ? Math.max(0, scrolling.scrollHeight - scrolling.clientHeight) : 0;
  }

  capture(): Position | undefined {
    if (!this.chapter || this.frame.hidden) return;
    const y = this.scrollTop;
    const fraction = this.maxScroll > 0 ? Math.min(1, Math.max(0, y / this.maxScroll)) : 1;
    let low = 0;
    let high = this.markers.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (this.markers[middle]!.getBoundingClientRect().top <= 12) low = middle + 1;
      else high = middle;
    }
    const marker = this.markers[Math.max(0, low - 1)];
    const rect = marker?.getBoundingClientRect();
    const offset = rect && rect.height > 0 ? Math.max(0, Math.min(1, (12 - rect.top) / rect.height)) : 0;
    return {
      path: this.chapter.path,
      block: rect?.height && (y > 1 || marker?.closest("[data-spine-revealed]")) ? Number(marker!.dataset.spineBlock) : undefined,
      offset,
      fraction: y <= 1 ? 0 : fraction,
    };
  }

  restore(saved: Position): void {
    if (saved.path !== this.chapter?.path) return;
    const marker = saved.block === undefined ? undefined : this.blocks.get(saved.block);
    if (marker) this.reveal(marker);
    const rect = marker?.getBoundingClientRect();
    const top = rect?.height
      ? this.scrollTop + rect.top + saved.offset * rect.height - 12
      : this.maxScroll * saved.fraction;
    this.win.scrollTo(0, Math.max(0, top));
  }

  progress(): number {
    return this.maxScroll > 0 ? Math.min(1, Math.max(0, this.scrollTop / this.maxScroll)) : 1;
  }

  hasSelection(): boolean {
    const selection = this.doc.getSelection();
    return !!selection && !selection.isCollapsed;
  }

  focus(): void {
    this.frame.focus();
    this.win.focus();
  }
}
