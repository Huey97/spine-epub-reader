import type { ImageAsset } from "../model";
import type { Illustration } from "./illustrations";
import { translate, type Language } from "./strings";

export const scanStyles = `
:root[data-spine-scans] body {
  max-width: 960px !important;
  padding: 12px clamp(8px, 2vw, 24px) var(--spine-tail, 12px) !important;
  line-height: 0 !important;
}
:root[data-spine-scans] body :is(p, figure, div, span, section, article, main) {
  margin: 0;
  padding: 0;
  display: block;
  line-height: 0 !important;
}
:root[data-spine-scans] br { display: none; }
[data-spine-scan] {
  display: grid;
  place-items: center;
  position: relative;
  width: 100%;
  border: 0;
  padding: 0;
  margin: 0 auto 12px;
  background-color: color-mix(in srgb, var(--spine-ink) 5%, var(--spine-paper));
  box-shadow: 0 0 0 1px var(--spine-rule), 0 2px 6px #0001;
  font: 500 14px/1.5 system-ui, sans-serif;
  color: var(--spine-ink);
}
[data-spine-scan] img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
[data-spine-scan] img:not([src]), [data-spine-scan]:has(img[src]) span { display: none !important; }
[data-spine-scan]:has(img[src]) { cursor: zoom-in; background: white; }
[data-spine-scan][data-failed] { cursor: pointer; text-decoration: underline; }
[data-spine-scan]:focus-visible { outline: 2px solid var(--spine-link); outline-offset: 2px; }
`;

// Reserve a separate range from the parser's block and loose-text anchors.
const firstScanBlock = 120_001;
let sequence = 0;
export function nextImageRequest(): number { return ++sequence; }

export class ScanPages {
  readonly buttons: HTMLButtonElement[] = [];
  private readonly images: HTMLImageElement[];
  private readonly urls = new Map<number, string>();
  private pending?: { id: number; index: number };
  private wanted: number[] = [];
  private current = -1;

  constructor(doc: Document, private readonly language: Language,
    private readonly request: (id: number, index: number) => void,
    inspect: (image: Illustration, opener: HTMLButtonElement) => void) {
    this.images = Array.from(doc.images);
    this.images.forEach((image, index) => {
      const button = doc.createElement("button");
      const label = doc.createElement("span");
      const title = this.label(index);
      button.type = "button";
      button.dataset.spineScan = String(index + 1);
      button.dataset.spineBlock = String(firstScanBlock + index);
      button.style.aspectRatio = Number(image.getAttribute("width")) + " / " + Number(image.getAttribute("height"));
      button.setAttribute("aria-label", title + " · " + translate("enlargeImage", language));
      button.setAttribute("aria-haspopup", "dialog");
      label.textContent = title;
      image.replaceWith(button);
      button.append(label, image);
      this.buttons.push(button);
      image.addEventListener("error", () => {
        if (image.hasAttribute("src") && image.complete && !image.naturalWidth) this.fail(index);
      });
      button.addEventListener("click", () => {
        if (button.hasAttribute("data-failed")) {
          button.removeAttribute("data-failed");
          label.textContent = title;
          button.setAttribute("aria-label", title + " · " + translate("enlargeImage", language));
          this.pump();
          return;
        }
        const url = this.urls.get(index);
        if (url && image.complete && image.naturalWidth) {
          inspect({ url, width: image.naturalWidth, height: image.naturalHeight,
            alt: image.alt || title, caption: title, language, captionLanguage: language }, button);
        }
      });
    });
  }

  get index(): number { return this.current; }

  label(index: number): string {
    return translate("scanPage", this.language).replace("{page}", String(index + 1));
  }

  // The first page on screen comes first, then the following pages and the
  // previous page. Scrolling while a read is in flight replaces the work list.
  update(index: number): void {
    if (this.current === index) return;
    this.current = index;
    this.wanted = [index, index + 1, index - 1, index + 2, index + 3].filter((i) => this.images[i]);
    for (const i of this.urls.keys()) if (!this.wanted.includes(i)) this.release(i);
    this.pump();
  }

  private pump(): void {
    if (this.pending) return;
    const index = this.wanted.find((i) => !this.urls.has(i) && !this.buttons[i]!.hasAttribute("data-failed"));
    if (index === undefined) return;
    this.pending = { index, id: nextImageRequest() };
    this.request(this.pending.id, index);
  }

  receive(id: number, asset?: ImageAsset): void {
    if (this.pending?.id !== id) return;
    const { index } = this.pending;
    this.pending = undefined;
    if (this.wanted.includes(index)) {
      if (asset) {
        const url = URL.createObjectURL(new Blob([new Uint8Array(asset.bytes)], { type: asset.mime }));
        this.urls.set(index, url);
        this.images[index]!.src = url;
      } else this.fail(index);
    }
    this.pump();
  }

  private fail(index: number): void {
    this.release(index);
    const button = this.buttons[index]!;
    const retry = this.label(index) + " · " + translate("retryScan", this.language);
    button.dataset.failed = "";
    button.setAttribute("aria-label", retry);
    button.firstElementChild!.textContent = retry;
  }

  private release(index: number): void {
    const url = this.urls.get(index);
    if (url) URL.revokeObjectURL(url);
    this.urls.delete(index);
    this.images[index]!.removeAttribute("src");
  }

  dispose(): void {
    this.pending = undefined;
    this.wanted = [];
    for (const index of this.urls.keys()) this.release(index);
  }
}
