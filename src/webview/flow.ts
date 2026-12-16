import { sectionKey, type SectionLocation } from "../model";
import type { Surface } from "./surface";

export interface Pane {
  location: SectionLocation;
  frame: HTMLIFrameElement;
  surface: Surface;
  top?: number;
}

type Direction = -1 | 1;

/**
 * Keep publisher CSS, fragment IDs and viewport units local to each document.
 * Chromium scrolls normally inside a chapter. At a join, pin the two scrollports
 * to their respective edges and move their frames by the remaining wheel delta.
 */
export class ChapterFlow {
  private readonly neighbors = new Map<string, Pane>();
  private active?: Pane;

  constructor(private readonly adjacent: (direction: Direction) => SectionLocation | undefined,
    private readonly activate: (pane: Pane) => void) {}

  reset(pane?: Pane): void {
    this.align();
    this.retain([]);
    this.active = pane;
  }

  align(): void {
    if (this.active) this.place(this.active, 0);
    for (const pane of this.neighbors.values()) this.hide(pane);
  }

  retain(keys: string[]): void {
    for (const [key, pane] of this.neighbors) {
      if (keys.includes(key)) continue;
      this.neighbors.delete(key);
      pane.surface.clear();
      pane.frame.remove();
    }
  }

  add(pane: Pane): void {
    this.neighbors.set(sectionKey(pane.location), pane);
    // A short title page can already leave room for the following chapter.
    if (this.active && !this.active.surface.flowExtent && !this.active.top) this.layout(this.active, 0);
  }

  listen(frame: HTMLIFrameElement): void {
    const select = () => {
      for (const pane of this.neighbors.values()) {
        if (pane.frame === frame && !frame.inert) return this.select(pane);
      }
    };
    frame.contentDocument!.addEventListener("pointerdown", select, true);
    frame.contentDocument!.addEventListener("focusin", select, true);
  }

  has(location: SectionLocation): boolean {
    return this.neighbors.has(sectionKey(location));
  }

  private neighbor(direction: Direction): Pane | undefined {
    const location = this.adjacent(direction);
    return location && this.neighbors.get(sectionKey(location));
  }

  get crossing(): boolean {
    return !!this.active?.top || !!this.active?.frame.style.clipPath;
  }

  private select(pane: Pane): void {
    const old = this.active;
    if (!old || pane === old) return;
    this.neighbors.delete(sectionKey(pane.location));
    this.neighbors.set(sectionKey(old.location), old);
    this.active = pane;
    pane.frame.inert = false;
    old.frame.removeAttribute("id");
    pane.frame.id = "chapter";
    this.activate(pane);
  }

  private hide(pane: Pane): void {
    if (pane.frame.inert) return;
    pane.frame.inert = true;
    pane.frame.style.transform = pane.frame.style.clipPath = "";
    pane.top = undefined;
  }

  private place(pane: Pane, top: number, clip = 0): void {
    pane.top = top;
    pane.frame.inert = false;
    pane.frame.style.transform = top ? "translateY(" + Math.round(top) + "px)" : "";
    pane.frame.style.clipPath = clip ? "inset(0 0 " + clip + "px)" : "";
  }

  /** Position is the viewport start in chapter coordinates. It can be negative. */
  private layout(main: Pane, position: number): void {
    const height = main.frame.clientHeight;
    const extent = main.surface.flowExtent;
    const scroll = Math.max(0, Math.min(extent, position));
    const top = scroll - position;
    const before = this.neighbor(-1);
    const after = this.neighbor(1);
    const size = main.surface.flowHeight;
    const end = extent + size - position;
    if (main.surface.scrollPosition !== scroll) main.surface.scrollToOffset(scroll);
    this.place(main, top, after && end < height ? height - size : 0);
    if (before) {
      if (top > 0) {
        const size = before.surface.flowHeight;
        if (before.frame.inert) before.surface.scrollToOffset(before.surface.flowExtent);
        this.place(before, top - size, height - size);
      } else this.hide(before);
    }
    if (after) {
      if (end < height) {
        if (after.frame.inert) after.surface.scrollToOffset(0);
        this.place(after, end);
      } else this.hide(after);
    }
  }

  move(pixels: number): boolean {
    let main = this.active;
    if (!main) return false;
    const height = main.frame.clientHeight;
    if (!height) return false;
    let position = main.surface.scrollPosition - (main.top ?? 0) + pixels;
    const extent = main.surface.flowExtent;
    if (!this.crossing && position >= 0 && position <= extent) return false;

    const direction = position < 0 ? -1 : 1;
    const next = this.neighbor(direction);
    if (!next || next.surface.layoutPending) {
      if (!this.crossing) return false;
      if (!extent && !main.top) return false;
      position = Math.max(0, Math.min(extent, position));
    } else {
      // Keep progress, bookmarks and keyboard focus on the chapter at the
      // middle of the viewport. Changing the active document never rebuilds it.
      const length = extent + main.surface.flowHeight;
      if (direction < 0 ? position < -height / 2 : position + height / 2 > length) {
        position += direction < 0 ? next.surface.flowExtent + next.surface.flowHeight : -length;
        main = next;
        this.select(main);
        position = Math.max(-height / 2, Math.min(main.surface.flowExtent + main.surface.flowHeight - height / 2, position));
        if (!this.neighbor(1)) position = Math.min(main.surface.flowExtent, position);
        if (!this.neighbor(-1)) position = Math.max(0, position);
      }
    }
    this.layout(main, position);
    return true;
  }
}
