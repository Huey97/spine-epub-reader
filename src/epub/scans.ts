import { serialize, type DefaultTreeAdapterTypes as Html } from "parse5";
import type { Chapter } from "../model";
import { imageSources, rasterSource } from "./assets";
import { htmlAttribute, type Publication } from "./package";

const wrappers = new Set(["article", "section", "main", "div", "p", "span", "figure", "br", "center", "a"]);

export function scanChapter(book: Publication, path: string, body: Html.Element,
  nodes: { node: Html.Element; base: string }[]): Chapter | undefined {
  // Preserve normal rendering for prose, interactive figures, and publisher layouts.
  const pages = nodes.filter(({ node }) => node.tagName === "img");
  if (pages.length < 3 || pages.length > 20_000) return;
  for (const element of [body, ...nodes.map(({ node }) => node)]) {
    if (element !== body && element.tagName !== "img" && !wrappers.has(element.tagName)) return;
    if (htmlAttribute(element, "data-book-href") || element.childNodes.some((child) => "value" in child && /\S/u.test(child.value))) return;
  }
  const assets = [];
  for (const { node, base } of pages) {
    const width = Number(htmlAttribute(node, "width"));
    const height = Number(htmlAttribute(node, "height"));
    if (!(width >= 300 && width <= 20_000 && height >= width * .8 && height <= 20_000) ||
        htmlAttribute(node, "data-book-srcset")) return;
    const source = rasterSource(book, base, htmlAttribute(node, "data-book-src"));
    if (!source) return;
    assets.push(source);
  }
  // Dimensions provide stable page slots even before the first byte is read.
  // Keep IDs and image descriptions so table-of-contents links still work.
  for (const { node } of nodes) node.attrs = node.attrs.filter(({ name }) => !name.startsWith("data-book-"));
  const chapter: Chapter = {
    path, markup: serialize(body), html: {}, body: {}, styles: "",
    assets: [], scanCount: pages.length, omittedImages: 0,
  };
  imageSources.set(chapter, assets);
  return chapter;
}
