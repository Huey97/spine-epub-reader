import type { ContextHit, ContextQuery, FromReader, ToReader } from "../model";
import type { Label } from "./strings";
import type { Destination, Surface } from "./surface";

export type Origin = { position: NonNullable<Destination["position"]>; excerpt: NonNullable<Destination["excerpt"]> };

interface Options {
  send: (message: FromReader) => void;
  source: (hit: ContextHit) => string;
  follow: (hit: ContextHit, origin: Origin) => void;
  t: (key: Label) => string;
  size: () => number;
}

const byId = (id: string) => document.getElementById("context-" + id)!;
const button = (id: string) => byId(id) as HTMLButtonElement;

/** An explicit, cancellable lookup. Its lifetime never extends past the selection's chapter. */
export class ContextCard {
  private readonly card = byId("card");
  private readonly reading = byId("reading");
  private readonly paragraph = byId("passage");
  private readonly footer = this.card.querySelector("footer")!;
  private readonly prev = button("prev");
  private readonly next = button("next");
  private readonly before = button("before");
  private readonly after = button("after");
  private origin?: Origin;
  private id = 0;
  private direction: -1 | 1 = -1;
  private pending = false;
  private hits: ContextHit[] = [];
  private index = 0;
  private anchor?: Range;
  private events?: AbortController;

  constructor(private frame: HTMLIFrameElement, private surface: Surface, private readonly options: Options) {
    this.before.onclick = () => this.look(-1);
    this.after.onclick = () => this.look(1);
    this.prev.onclick = () => this.step(-1);
    this.next.onclick = () => this.step(1);
    button("close").onclick = () => this.close(true);
    button("open").onclick = () => {
      const hit = this.hits[this.index], origin = this.origin;
      if (!origin || !hit) return;
      this.close();
      options.follow(hit, origin);
    };
    const dismiss = (event: Event) => {
      if (this.origin && !this.card.contains(event.target as Node)) this.close();
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("focusin", dismiss, true);
    this.bind(frame, surface);
    this.card.addEventListener("keydown", event => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape" || (event.key === "Tab" && event.shiftKey && event.target === this.before)) this.close(true);
      else if (event.key === "ArrowLeft") this.step(-1);
      else if (event.key === "ArrowRight") this.step(1);
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
  }

  bind(frame: HTMLIFrameElement, surface: Surface): void {
    this.events?.abort();
    this.events = new AbortController();
    const { signal } = this.events;
    this.frame = frame;
    this.surface = surface;
    const doc = frame.contentDocument!;
    doc.addEventListener("pointerdown", () => this.close(), { capture: true, signal });
    doc.addEventListener("selectionchange", () => {
      if (this.origin && doc.getSelection()?.toString() !== this.origin.excerpt.label) this.close();
    }, { signal });
    doc.addEventListener("scroll", () => { if (this.origin) this.close(true); }, { capture: true, passive: true, signal });
    frame.contentWindow!.addEventListener("resize", () => { if (this.origin) this.place(); }, { signal });
  }

  show(origin: Origin, anchor: Range): void {
    this.origin = origin;
    this.anchor = anchor;
    this.card.hidden = false;
    const style = this.frame.contentWindow!.getComputedStyle(this.frame.contentDocument!.body);
    this.paragraph.style.fontFamily = style.fontFamily;
    this.paragraph.style.fontSize = Math.max(15, Math.min(24, parseFloat(style.fontSize) * this.options.size() / 100)) + "px";
    this.paragraph.lang = this.frame.contentDocument!.documentElement.lang;
    byId("query").textContent = origin.excerpt.label.trim();
    this.look(-1);
    this.before.focus({ preventScroll: true });
  }

  close(restore = false): void {
    if (!this.origin) return;
    if (this.pending) this.options.send({ type: "cancelContext", id: this.id });
    this.pending = false;
    this.origin = this.anchor = undefined;
    this.card.hidden = true;
    this.hits = [];
    if (restore) this.frame.focus({ preventScroll: true });
  }

  private look(direction: -1 | 1): void {
    if (!this.origin || (this.direction === direction && (this.pending || this.hits.length))) return;
    const { position: { path, occurrence, block }, excerpt: { label } } = this.origin;
    if (block === undefined) return this.close();
    this.direction = direction;
    this.index = 0;
    this.hits = [];
    this.pending = true;
    this.before.setAttribute("aria-pressed", String(direction === -1));
    this.after.setAttribute("aria-pressed", String(direction === 1));
    this.footer.hidden = true;
    this.paragraph.replaceChildren();
    byId("source").textContent = "";
    byId("info").textContent = this.options.t("searching");
    this.place();
    const query: ContextQuery = { path, occurrence, block, direction, query: label.trim() };
    this.options.send({ type: "context", id: ++this.id, ...query });
  }

  receive(message: Extract<ToReader, { type: "contextHits" | "contextDone" }>): void {
    if (!this.origin || !this.pending || message.id !== this.id) return;
    if (message.type === "contextHits") {
      const first = !this.hits.length;
      this.hits.push(...message.hits);
      if (first) this.step(0);
      else this.count();
    } else {
      this.pending = false;
      const t = this.options.t;
      byId("info").textContent = message.skipped ? t("skipped") :
        this.hits.length ? "" : t(this.direction === -1 ? "noEarlier" : "noLater");
      this.place();
    }
  }

  private count(): void {
    byId("count").textContent = (this.index + 1) + " / " + this.hits.length;
    this.prev.disabled = !this.index;
    this.next.disabled = this.index + 1 >= this.hits.length;
  }

  private step(delta: number): void {
    const hit = this.hits[this.index + delta];
    if (!hit) return;
    this.index += delta;
    this.footer.hidden = false;
    byId("info").textContent = "";
    byId("source").textContent = this.options.source(hit);
    const mark = document.createElement("mark");
    const end = hit.matchStart + hit.matchLength;
    mark.textContent = hit.excerpt.slice(hit.matchStart, end);
    this.paragraph.replaceChildren(hit.excerpt.slice(0, hit.matchStart), mark, hit.excerpt.slice(end));
    const arrow = document.activeElement;
    this.count();
    if ((arrow === this.next || arrow === this.prev) && arrow.matches(":disabled")) {
      (arrow === this.next ? this.prev : this.next).focus({ preventScroll: true });
    }
    this.place();
    this.reading.scrollTop = 0;
    if (mark.getBoundingClientRect().bottom > this.reading.getBoundingClientRect().bottom) {
      this.reading.scrollTop = mark.getBoundingClientRect().top - this.reading.getBoundingClientRect().top - this.reading.clientHeight / 3;
    }
  }

  private place(): void {
    if (!this.anchor) return;
    const box = this.surface.selectionBounds(this.anchor);
    const scale = this.surface.textScale;
    const offset = this.frame.getBoundingClientRect().top - this.frame.parentElement!.getBoundingClientRect().top;
    const top = offset + box.top * scale, bottom = offset + box.bottom * scale;
    const width = this.frame.clientWidth, height = this.frame.clientHeight;
    const above = top > height - bottom;
    const room = (above ? top : height - bottom) - 16;
    this.card.style.maxHeight = Math.min(height - 8, Math.max(138, room), 356) + "px";
    const y = above ? top - this.card.offsetHeight - 8 : bottom + 8;
    const x = (box.left + box.right) * scale / 2 - this.card.offsetWidth / 2;
    this.card.style.left = Math.max(4, Math.min(width - this.card.offsetWidth - 4, x)) + "px";
    this.card.style.top = Math.max(4, Math.min(height - this.card.offsetHeight - 4, y)) + "px";
  }
}
