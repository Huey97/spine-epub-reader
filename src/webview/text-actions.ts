import { maxBlockCopy, validExcerpt, type FromReader } from "../model";
import type { Label } from "./strings";
import type { Surface } from "./surface";
import type { Origin } from "./context";

/** A single reader-owned palette, outside publisher markup, search text and tab order. */
export class TextActions {
  private readonly tray = document.getElementById("text-actions")!;
  private readonly save = document.getElementById("save-excerpt")!;
  private readonly lookup = document.getElementById("look-back")!;
  private readonly markdown = document.getElementById("copy-markdown")!;
  private readonly copy = document.getElementById("copy-block")!;
  private readonly status = document.getElementById("text-status")!;
  private doc!: Document;
  private events?: AbortController;
  private block?: HTMLElement;
  private range?: Range;
  private request = 0;
  private timer?: number;
  private selecting?: number;
  private paint = 0;

  constructor(private frame: HTMLIFrameElement, private surface: Surface,
    private readonly t: (label: Label) => string, private readonly send: (message: FromReader) => void,
    lookBack: (origin: Origin, anchor: Range) => void) {
    this.bind(frame, surface);
    document.addEventListener("pointerdown", event => {
      if (!this.tray.contains(event.target as Node)) this.close();
    });
    this.tray.addEventListener("mousedown", event => event.preventDefault());
    this.tray.addEventListener("pointerenter", () => {
      if (!this.status.textContent) clearTimeout(this.timer);
    });
    this.tray.addEventListener("pointerleave", () => this.leave());
    this.tray.addEventListener("focusout", () => this.leave());
    this.tray.addEventListener("keydown", event => {
      if (event.key !== "Escape" && !(event.key === "Tab" && event.shiftKey && event.target === this.save)) return;
      event.preventDefault();
      event.stopPropagation();
      this.frame.focus({ preventScroll: true });
      this.close();
    });
    this.copy.addEventListener("click", event => { if (event.isTrusted) this.copyBlock(); });
    this.markdown.addEventListener("click", event => { if (event.isTrusted) this.act("copyExcerpt"); });
    this.save.addEventListener("click", event => { if (event.isTrusted) this.act("saveBookmark"); });
    this.lookup.addEventListener("click", event => {
      if (!event.isTrusted || !this.range || !this.enabled() || this.lookup.hidden) return;
      const label = this.doc.getSelection()?.toString();
      if (!label?.trim() || label.length > 120) return this.close();
      const anchor = this.range;
      const passage = this.surface.selectedPassage(anchor, label);
      this.close();
      const range = passage?.excerpt.range;
      if (passage && range && range.endBlock === passage.position.block) {
        lookBack({ position: passage.position, excerpt: { range, label } }, anchor);
      }
    });
  }

  bind(frame: HTMLIFrameElement, surface: Surface): void {
    this.events?.abort();
    this.events = new AbortController();
    const { signal } = this.events;
    this.frame = frame;
    this.surface = surface;
    const doc = this.doc = frame.contentDocument!;
    doc.addEventListener("selectionchange", () => {
      if (this.block && !surface.hasSelection()) return;
      this.close();
      if (this.enabled() && surface.hasSelection()) {
        this.selecting = window.setTimeout(() => {
          const selection = doc.getSelection();
          if (!selection?.rangeCount || selection.isCollapsed) return;
          this.range = selection.getRangeAt(0).cloneRange();
          this.show();
        }, 90);
      }
    }, { signal });
    const enter = (event: Event) => {
      if (this.range || !this.enabled() || surface.hasSelection()) return;
      const block = (event.target as Element).closest<HTMLElement>("pre");
      if (!block || block.tabIndex !== 0) return;
      if (!this.status.textContent) clearTimeout(this.timer);
      if (block === this.block) return;
      this.close();
      this.block = block;
      this.show();
    };
    doc.addEventListener("pointerover", enter, { signal });
    doc.addEventListener("focusin", enter, { signal });
    doc.addEventListener("pointerout", () => this.leave(), { signal });
    doc.addEventListener("focusout", () => this.leave(), { signal });
    const reposition = () => {
      if (this.tray.hidden || this.paint) return;
      this.paint = requestAnimationFrame(() => {
        this.paint = 0;
        this.place();
      });
    };
    doc.addEventListener("scroll", reposition, { capture: true, passive: true, signal });
    frame.contentWindow!.addEventListener("resize", reposition, { signal });
    doc.addEventListener("keydown", event => {
      if (event.isComposing || event.altKey || event.shiftKey) return;
      // The transient confirmation can disappear while a pre still has keyboard focus.
      if (event.isTrusted && event.ctrlKey !== event.metaKey && event.key.toLowerCase() === "c" &&
          (event.target as Element).localName === "pre" && !surface.hasSelection()) {
        enter(event);
        if (this.block === event.target) {
          event.preventDefault();
          this.copyBlock();
        }
        return;
      }
      if (this.tray.hidden) return;
      if (event.key === "Escape" && this.range) {
        this.close();
        event.preventDefault();
      } else if (event.key === "Tab" && this.range && !event.ctrlKey && !event.metaKey && !this.save.hidden) {
        event.preventDefault();
        this.save.focus({ preventScroll: true });
      }
    }, { capture: true, signal });
  }

  private enabled(): boolean {
    return !this.frame.hidden && !this.surface.scans && !this.doc.documentElement.hasAttribute("data-spine-fixed");
  }

  private leave(): void {
    if (!this.block || this.status.textContent) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      if (!this.tray.matches(":focus-within, :hover") && !this.block?.matches(":hover, :focus-visible")) this.close();
    }, 180);
  }

  close(): void {
    this.request++;
    clearTimeout(this.timer);
    clearTimeout(this.selecting);
    this.block = undefined;
    this.range = undefined;
    this.tray.hidden = true;
    this.status.textContent = "";
  }

  private show(): void {
    this.tray.hidden = false;
    this.copy.hidden = !this.block;
    this.save.hidden = this.markdown.hidden = !this.range;
    const block = (node: Node) => (node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement)
      ?.closest("[data-spine-block]");
    const start = this.range && block(this.range.startContainer);
    const label = start && this.doc.getSelection()?.toString();
    this.lookup.hidden = !this.range || !label?.trim() || label.length > 120 || start !== block(this.range.endContainer);
    this.place();
  }

  place(): void {
    if (this.tray.hidden) return;
    const rect = this.range ? this.surface.selectionBounds(this.range) : this.block?.getBoundingClientRect();
    if (!rect) return;
    const scale = this.surface.textScale;
    const width = Math.min(this.frame.clientWidth, this.doc.documentElement.clientWidth);
    const height = this.frame.clientHeight;
    const offset = this.frame.getBoundingClientRect().top - this.frame.parentElement!.getBoundingClientRect().top;
    const top = offset + rect.top * scale, bottom = offset + rect.bottom * scale;
    if (!rect.width || bottom <= 0 || top >= height || rect.right * scale <= 0 || rect.left * scale >= width) {
      this.close();
      return;
    }
    const w = this.tray.offsetWidth, h = this.tray.offsetHeight;
    const right = rect.right * scale;
    const x = this.block ? right + (width - right >= w + 8 ? 4 : -w - 6) : (rect.left + rect.right) * scale / 2 - w / 2;
    const y = this.block ? Math.max(4, top + 6) : top > h + 12 ? top - h - 4 : bottom + 6;
    this.tray.style.left = Math.max(4, Math.min(width - w - 4, x)) + "px";
    this.tray.style.top = Math.max(4, Math.min(height - h - 4, y)) + "px";
  }

  private copyBlock(): void {
    if (!this.block?.isConnected || !this.enabled()) return;
    const text = this.block.innerText;
    if (!text.trim()) return this.close();
    if (text.length > maxBlockCopy) return this.finish(this.request, "blockLimit");
    this.send({ type: "copyBlock", text, id: ++this.request });
  }

  private act(type: "saveBookmark" | "copyExcerpt"): void {
    if (!this.range || !this.enabled()) return;
    const selection = this.doc.getSelection();
    if (!selection || selection.isCollapsed) return this.close();
    const label = selection.toString();
    if (!validExcerpt(label)) return this.finish(this.request, "excerptLimit");
    const passage = this.surface.selectedPassage(this.range, label);
    if (passage) this.send({ type, ...passage, id: ++this.request });
    else this.finish(this.request, type === "copyExcerpt" ? "copyFailed" : "bookmarkFailed");
  }

  finish(id: number, result: Label): void {
    if (this.request !== id || this.tray.hidden) return;
    clearTimeout(this.timer);
    this.lookup.hidden = this.copy.hidden = this.markdown.hidden = this.save.hidden = true;
    this.status.textContent = this.t(result);
    this.place();
    this.timer = window.setTimeout(() => this.close(), 1700);
  }
}
