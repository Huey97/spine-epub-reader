// The body remains the publisher's body, including its direct children and all selection anchors.
// Two half-gutters between columns make one physical scroll step exactly the width of a spread.
export const pageStyles = `
:root[data-spine-pages] {
  overflow: hidden !important;
  --spine-page-side: calc(clamp(12px, 3vw, 36px) / var(--spine-zoom));
  --spine-page-top: calc(clamp(12px, 4vh, 40px) / var(--spine-zoom));
  --spine-page-height: calc(100vh / var(--spine-zoom));
  --spine-page-columns: 1;
}
:root[data-spine-pages="2"] { --spine-page-columns: 2; }
:root[data-spine-pages] body {
  box-sizing: border-box !important;
  width: 100% !important;
  max-width: calc(var(--spine-page-columns) * var(--spine-measure, 78ch)) !important;
  height: var(--spine-page-height) !important;
  padding: var(--spine-page-top) var(--spine-page-side) !important;
  column-count: var(--spine-page-columns) !important;
  column-gap: calc(2 * var(--spine-page-side)) !important;
  column-fill: auto !important;
  overflow: hidden !important;
  overflow-anchor: none;
  scroll-behavior: auto !important;
}
:root[data-spine-pages] body:where(:lang(zh), :lang(ja), :lang(ko)) {
  max-width: calc(var(--spine-page-columns) * var(--spine-cjk-measure, 42ic)) !important;
}
:root[data-spine-pages-rtl] body { direction: rtl !important; }
:root[data-spine-pages] :is(pre, table, [data-spine-table-scroll]) { overscroll-behavior-x: contain; }
/* A book can turn right to left while its paragraphs and source listings run left to right. */
:where(:root[data-spine-pages-rtl] body > :not([dir])) { direction: ltr; }
:root[data-spine-pages] body :is(img, svg) {
  max-height: calc(var(--spine-page-height) - 2 * var(--spine-page-top)) !important;
  object-fit: contain;
}
/* Reserve the unused half of an odd last spread without inserting nodes into the book. */
:root[data-spine-page-tail] body::after {
  content: "" !important;
  display: block !important;
  height: 1px;
  break-before: column !important;
}
`;

export class Pages {
  active = false;
  columns = 1;
  private rtl = false;
  private zoom = 1;
  private scale = 1;
  private edge = 0;
  private top = 0;
  private height = 1;
  private width = 1;

  constructor(private readonly doc: Document) {
    // Native Tab navigation can scroll a hidden overflow box by a fraction of a spread.
    doc.addEventListener("scroll", event => {
      if (!this.active || event.target !== doc.body) return;
      const shift = Math.abs(doc.body.scrollLeft) * this.zoom;
      if (Math.abs(shift - this.index * this.width) <= 1) return;
      const focus = doc.activeElement;
      const rect = focus && focus !== doc.body && focus.getClientRects()[0];
      this.go(rect ? this.absoluteColumn(rect) * this.height : this.position);
    }, { capture: true, passive: true });
  }

  reset(): void {
    if (!this.active) return;
    this.active = false;
    this.columns = 1;
    this.doc.body.scrollLeft = 0;
    const root = this.doc.documentElement;
    root.removeAttribute("data-spine-pages");
    root.removeAttribute("data-spine-pages-rtl");
    root.removeAttribute("data-spine-page-tail");
  }

  configure(enabled: boolean, zoom: number, rectScale: number, rtl = false): void {
    const index = this.active ? this.index : 0;
    this.reset();
    if (!enabled) return;
    const { body, documentElement: root } = this.doc;
    const win = this.doc.defaultView!;
    if (win.innerWidth / zoom < 140 || win.innerHeight / zoom < 168) return;
    const style = win.getComputedStyle(body);
    if (style.display !== "block" || style.writingMode !== "horizontal-tb" || style.transform !== "none" ||
        style.whiteSpace === "nowrap" || style.whiteSpace === "pre" ||
        style.columnCount !== "auto" || style.columnWidth !== "auto" || style.overflowY !== "visible") return;
    this.columns = win.innerWidth / zoom >= 920 && win.getComputedStyle(body, "::after").content === "none" ? 2 : 1;
    this.zoom = zoom;
    this.scale = rectScale;
    this.active = true;
    root.setAttribute("data-spine-pages", String(this.columns));
    root.toggleAttribute("data-spine-pages-rtl", rtl && style.direction !== "rtl");
    this.rtl = style.direction === "rtl";
    const rect = body.getBoundingClientRect();
    this.width = rect.width * rectScale;
    this.edge = (this.rtl ? rect.right : rect.left) * rectScale;
    const inset = parseFloat(style.paddingTop) * zoom;
    this.top = rect.top * rectScale + inset;
    this.height = rect.height * rectScale - 2 * inset;
    // Do not crop tall unbreakable boxes or fight an existing publisher layout.
    if (this.width < 1 || this.height < 1 || Math.abs(rect.height * rectScale - win.innerHeight) > 1 ||
        Math.abs(rect.top * rectScale) > 1 || rect.left * rectScale < -1 || rect.right * rectScale > win.innerWidth + 1 ||
        root.scrollHeight > win.innerHeight + 1 || root.scrollWidth > win.innerWidth + 1 ||
        body.scrollHeight > body.clientHeight + 1 || style.columnCount !== String(this.columns) ||
        Math.abs(this.extent - Math.round(this.extent)) > .01 || this.overlapsColumns()) return this.reset();
    if (this.columns === 2 && Math.round(this.extent) % 2) root.setAttribute("data-spine-page-tail", "");
    if (index) this.go(index * this.viewport);
  }

  private overlapsColumns(): boolean {
    // A wide element halfway through a chapter can paint over the next column without
    // changing the body's scrollWidth. Keep intentional horizontal scrollports intact.
    const limit = this.width / this.columns / this.zoom + 1;
    for (const block of this.doc.querySelectorAll("[data-spine-block], p, div, section, article, pre, table, img, svg, math")) {
      if (block.scrollWidth <= limit && block.clientWidth <= limit) continue;
      const port = block.closest("[data-spine-table-scroll]") ?? block.closest("table, pre");
      if (!port || port.clientWidth > limit || !/^(auto|scroll)$/.test(this.doc.defaultView!.getComputedStyle(port).overflowX)) return true;
    }
    return false;
  }

  private get extent(): number {
    return this.doc.body.scrollWidth * this.zoom * this.columns / this.width;
  }

  get index(): number { return Math.round(Math.abs(this.doc.body.scrollLeft) * this.zoom / this.width); }
  get count(): number { return this.active ? Math.max(1, Math.ceil(Math.round(this.extent) / this.columns)) : 1; }
  get viewport(): number { return this.height * this.columns; }
  get position(): number { return this.index * this.viewport; }
  get max(): number { return (this.count - 1) * this.viewport; }

  private absoluteColumn(box: DOMRect): number {
    const x = this.rtl ? this.edge - box.right * this.scale : box.left * this.scale - this.edge;
    return Math.floor((x + Math.abs(this.doc.body.scrollLeft) * this.zoom) * this.columns / this.width);
  }

  /** Treat column fragments as a continuous vertical strip for progress, bookmarks and search. */
  start(rect: DOMRect, container?: Element): number {
    // A long line can be wider than its scroller, but a split table may span several columns.
    const clip = container?.getClientRects();
    const box = clip?.length === 1 ? clip[0]! : rect;
    const column = this.absoluteColumn(box) - this.index * this.columns;
    return column * this.height + Math.max(0, Math.min(this.height - .01, rect.top * this.scale - this.top));
  }

  size(element: Element): number {
    const boxes = element.getClientRects();
    const first = boxes[0], last = boxes[boxes.length - 1];
    return first && last ? this.start(last) + last.height * this.scale - this.start(first) : 0;
  }

  go(offset: number): void {
    if (!this.active) return;
    const index = Math.max(0, Math.min(this.count - 1, Math.floor((offset + .001) / this.viewport)));
    this.doc.body.scrollTo({ left: (this.rtl ? -1 : 1) * index * this.width / this.zoom, top: 0, behavior: "instant" });
  }

  turn(direction: -1 | 1): boolean {
    if (!this.active || (direction < 0 ? !this.index : this.index >= this.count - 1)) return false;
    this.go((this.index + direction) * this.viewport);
    return true;
  }
}
