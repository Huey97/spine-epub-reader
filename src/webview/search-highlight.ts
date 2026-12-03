import { collapseSearchSpacing, passageSpacingElements } from "../search-text";

type Piece = Text | " ";

function* piecesInside(element: Element, includeRuby: boolean): Generator<Piece | null> {
  for (const child of element.childNodes) yield* piecesOf(child, includeRuby);
}

function* piecesOf(node: Node, includeRuby: boolean): Generator<Piece | null> {
  if (node.nodeType === Node.TEXT_NODE) {
    yield node as Text;
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as Element;
    if (element.hasAttribute("data-spine-block")) {
      yield null;
      return;
    }
    if (element.hasAttribute("data-spine-image-placeholder") ||
        element.localName === "rp" || (!includeRuby && element.localName === "rt") ||
        (element.namespaceURI === "http://www.w3.org/2000/svg" && ["title", "desc"].includes(element.localName))) return;
    const spacing = passageSpacingElements.has(element.localName);
    if (spacing) yield " ";
    yield* piecesInside(element, includeRuby);
    if (spacing) yield " ";
  }
}

function* afterLooseText(anchor: Element, includeRuby: boolean): Generator<Piece> {
  // The synthetic span anchors the first text node; subsequent inline text stays in place.
  for (let element: Element | null = anchor; element && element !== anchor.ownerDocument.body; element = element.parentElement) {
    for (let next = element.nextSibling; next; next = next.nextSibling) {
      for (const piece of piecesOf(next, includeRuby)) {
        if (piece === null) return;
        yield piece;
      }
    }
    if (element.parentElement && passageSpacingElements.has(element.parentElement.localName)) yield " ";
  }
}

function compositionOffsets(text: string, start: number, end: number): [number, number] {
  let normalizedIndex = 0;
  let sourceStart = 0;
  const segments = new Intl.Segmenter("und", { granularity: "grapheme" }).segment(text);
  for (const { segment, index } of segments) {
    const normalized = segment.normalize("NFC");
    const next = normalizedIndex + normalized.length;
    if (normalizedIndex <= start && start < next) {
      sourceStart = index + (normalized === segment ? start - normalizedIndex : 0);
    }
    if (normalizedIndex < end && end <= next) {
      return [sourceStart, index + (normalized === segment ? end - normalizedIndex : segment.length)];
    }
    normalizedIndex = next;
  }
  return [sourceStart, text.length];
}

function spacingOffsets(text: string, start: number, end: number): [number, number] {
  let removed = 0;
  let sourceStart = start;
  for (const match of text.matchAll(/[\s\u00ad]+/gu)) {
    const position = match.index - removed;
    if (position >= end) break;
    const kept = Number(/\s/u.test(match[0]));
    removed += match[0].length - kept;
    if (position < start || (position === start && !kept)) sourceStart = start + removed;
  }
  return [sourceStart, end + removed];
}

function matchRanges(element: Element, pieces: readonly Piece[], match: string): Range[] {
  const raw = pieces.map((piece) => typeof piece === "string" ? piece : piece.data).join("");
  const spaced = collapseSearchSpacing(raw);
  const normalized = spaced.normalize("NFC");
  let start = normalized.indexOf(match);
  if (start < 0) return [];
  let end = start + match.length;
  if (normalized !== spaced) [start, end] = compositionOffsets(spaced, start, end);
  if (spaced !== raw) [start, end] = spacingOffsets(raw, start, end);

  let offset = 0;
  const ranges: Range[] = [];
  for (const piece of pieces) {
    const next = offset + (typeof piece === "string" ? piece.length : piece.data.length);
    if (typeof piece !== "string" && next > offset && start < next && end > offset) {
      const range = element.ownerDocument.createRange();
      range.setStart(piece, Math.max(0, start - offset));
      range.setEnd(piece, Math.min(piece.length, end - offset));
      ranges.push(range);
    }
    if (next >= end) break;
    offset = next;
  }
  return ranges;
}

function rangesInPassage(element: Element, match: string, includeRuby: boolean): Range[] {
  const pieces: Piece[] = [];
  for (const piece of piecesInside(element, includeRuby)) {
    if (piece !== null) {
      pieces.push(piece);
    } else {
      const ranges = matchRanges(element, pieces, match);
      if (ranges.length) return ranges;
      pieces.length = 0;
    }
  }
  if (element.localName === "span") {
    for (const piece of afterLooseText(element, includeRuby)) pieces.push(piece);
  }
  return matchRanges(element, pieces, match);
}

export function findSearchRanges(element: Element, match: string): Range[] {
  const base = rangesInPassage(element, match, false);
  return base.length ? base : rangesInPassage(element, match, true);
}
