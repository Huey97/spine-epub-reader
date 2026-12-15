import type { Excerpt } from "../model";

function blockAt(node: Node): HTMLElement | null {
  const element = node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement;
  return element?.closest<HTMLElement>("[data-spine-block]") ?? null;
}

function offsetIn(block: HTMLElement, node: Node, offset: number): number {
  const before = block.ownerDocument.createRange();
  before.selectNodeContents(block);
  before.setEnd(node, offset);
  return before.toString().length;
}

export function anchorSelection(selection: Range): { first: HTMLElement | null; excerpt: Excerpt } {
  const first = blockAt(selection.startContainer);
  const last = blockAt(selection.endContainer);
  const code = first?.closest("pre");
  const excerpt: Excerpt = { kind: code && code.contains(selection.endContainer) ? "code" : "text" };
  if (first && last) {
    excerpt.range = {
      start: offsetIn(first, selection.startContainer, selection.startOffset),
      endBlock: Number(last.dataset.spineBlock),
      end: offsetIn(last, selection.endContainer, selection.endOffset),
    };
  }
  return { first, excerpt };
}

// A font change or a different Chromium version can split inline text into different nodes.
// Resolve offsets within the two boundary blocks, ignoring purely visual spacing spans.
function boundary(block: HTMLElement, offset: number, end: boolean): [Node, number] | undefined {
  const walker = block.ownerDocument.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode() as Text | null; text; text = walker.nextNode() as Text | null) {
    if (offset < text.length || (end && offset === text.length)) return [text, offset];
    offset -= text.length;
  }
}

export function resolveExcerpt(blocks: Map<number, HTMLElement>, first: HTMLElement, anchor: NonNullable<Excerpt["range"]>,
  label: string): Range | undefined {
  const last = blocks.get(anchor.endBlock);
  if (!last) return;
  const start = boundary(first, anchor.start, false);
  const end = boundary(last, anchor.end, true);
  if (!start || !end) return;
  const range = first.ownerDocument.createRange();
  range.setStart(...start);
  range.setEnd(...end);
  // Selection.toString() includes rendered paragraph breaks, Range.toString() does not.
  const key = (text: string) => text.replace(/\s/gu, "");
  if (!range.collapsed && key(range.toString()) === key(label)) return range;
}
