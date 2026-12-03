const ideograph = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const latinOrDigit = /[\p{Script=Latin}0-9]/u;
const inlineBoundaries = /(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])(?=[\p{Script=Latin}0-9])|(?<=[\p{Script=Latin}0-9])(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])/gu;
const paragraph = "[data-spine-block], p, li, td, th, dt, dd, h1, h2, h3, h4, h5, h6, figcaption, blockquote";

function script(character: string): number {
  if (ideograph.test(character)) return 1;
  if (latinOrDigit.test(character)) return 2;
  return 0;
}

/** Older VS Code webviews need layout-only spacing between adjacent writing systems. */
export function spaceMixedText(content: DocumentFragment, source: string): void {
  if (CSS.supports("text-autospace", "normal") || !ideograph.test(source)) return;
  const doc = content.ownerDocument;
  const walker = doc.createTreeWalker(content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  const gaps = new Map<Text, number[]>();
  let previous = 0;
  let previousBlock: Element | null = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if ((node as Element).matches("br, img, hr, svg, math, pre, ruby")) previous = 0;
      continue;
    }
    const text = node as Text;
    const value = text.data;
    const parent = text.parentElement;
    if (!parent || !value || parent.closest("pre, math, svg, ruby")) continue;
    const block = parent.closest(paragraph);
    const first = script(String.fromCodePoint(value.codePointAt(0)!));
    const indexes: number[] = [];
    if (block === previousBlock && previous && first && previous !== first) indexes.push(0);
    for (const match of value.matchAll(inlineBoundaries)) indexes.push(match.index);
    if (indexes.length) gaps.set(text, indexes);
    previous = script(value.match(/.$/su)?.[0] ?? "");
    previousBlock = block;
  }
  for (const [text, indexes] of gaps) {
    for (const index of indexes.reverse()) {
      const gap = doc.createElement("span");
      gap.dataset.spineScriptGap = "";
      gap.setAttribute("aria-hidden", "true");
      (index === 0 ? text : text.splitText(index)).before(gap);
    }
  }
}
