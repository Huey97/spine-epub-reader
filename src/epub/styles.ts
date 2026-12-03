import type { Atrule, CssNode, Url } from "css-tree";
import generate from "css-tree/generator";
import parse from "css-tree/parser";
import walk from "css-tree/walker";
import { proseGradientProperty } from "../model";
import { Archive, decodeText } from "./archive";
import type { ChapterAssets } from "./assets";
import { resolveReference } from "./paths";

const cssLimit = 512 * 1024;
const allowedAtRules = new Set(["font-face", "media", "supports", "layer"]);
const ignoredProperties = /^(?:-moz-binding|behavior|animation(?:-.+)?|transition(?:-.+)?)$/i;
const gradientFunction = /^(?:-webkit-gradient|(?:-webkit-)?(?:repeating-)?(?:linear|radial)-gradient|(?:repeating-)?conic-gradient)$/i;

function importWrappers(conditions: CssNode[]): string[] | undefined {
  const wrappers: string[] = [];
  const layer = conditions[0];
  if (layer?.type === "Identifier" && layer.name.toLowerCase() === "layer") {
    conditions.shift();
    wrappers.push("@layer");
  } else if (layer?.type === "Function" && layer.name.toLowerCase() === "layer") {
    conditions.shift();
    const name = layer.children.first;
    wrappers.push(name ? "@layer " + generate(name) : "@layer");
  }
  const supports = conditions[0];
  if (supports?.type === "Function" && supports.name.toLowerCase() === "supports") {
    conditions.shift();
    const condition = generate(supports).slice(supports.name.length);
    wrappers.push("@supports " + condition);
  }
  const [media] = conditions;
  if (conditions.length > 1 || (media && media.type !== "MediaQueryList")) return;
  if (media) wrappers.push("@media " + generate(media));
  return wrappers;
}

export class ChapterStyles {
  private sheets = 0;
  private remainingBytes = 1_500_000;

  constructor(private readonly archive: Archive, private readonly assets: ChapterAssets) {}

  async sheet(base: string, href: string, parents: string[] = []): Promise<string> {
    const path = resolveReference(base, href)?.path;
    if (!href.trim() || !path || parents.includes(path) || parents.length >= 6 || this.sheets >= 24) return "";
    this.sheets++;
    try {
      const source = decodeText(await this.archive.read(path, cssLimit));
      return await this.rewrite(source, path, false, [...parents, path]);
    } catch {
      return "";
    }
  }

  async rewrite(source: string, base: string, inline = false, parents: string[] = []): Promise<string> {
    if (source.length > cssLimit || source.length > this.remainingBytes) return "";
    this.remainingBytes -= source.length;
    const imports: { node: Atrule; href: string; wrappers: string[] }[] = [];
    const urls: Url[] = [];
    let tree: CssNode;
    try {
      tree = parse(source, { context: inline ? "declarationList" : "stylesheet", parseCustomProperty: true });
      const topLevel = tree.type === "StyleSheet" ? tree.children : undefined;
      let importsAllowed = true;
      walk(tree, (node, item, list) => {
        const name = node.type === "Atrule" ? node.name.toLowerCase() : "";
        if (topLevel && list === topLevel && !(node.type === "Atrule" &&
            (name === "import" || name === "charset" || (name === "layer" && !node.block)))) {
          importsAllowed = false;
        }
        if (node.type === "Atrule") {
          if (name === "import" && importsAllowed && topLevel && list === topLevel && node.prelude?.type === "AtrulePrelude") {
            const [key, ...tail] = node.prelude.children.toArray();
            if (key?.type === "Url" || key?.type === "String") {
              const wrappers = importWrappers(tail);
              if (wrappers) {
                imports.push({ node, href: key.value, wrappers });
                return walk.skip;
              }
            }
          }
          if (!allowedAtRules.has(name) && item && list) {
            list.remove(item);
            return walk.skip;
          }
        }
        if (node.type === "Declaration" && item && list &&
            (ignoredProperties.test(node.property) || node.value.type === "Raw")) {
          list.remove(item);
          return walk.skip;
        }
        if (node.type === "Url" && !node.value.startsWith("#") && !/^spine-book-asset:\d+;$/.test(node.value)) urls.push(node);
      });
      for (const url of urls) url.value = await this.assets.url(base, url.value) ?? "";
      // Keep each gradient in its original layer so artwork and responsive backgrounds still cascade.
      if (/gradient\(/i.test(source)) {
        walk(tree, {
          visit: "Declaration",
          enter(declaration) {
            if (!/^background(?:-image)?$/i.test(declaration.property) || declaration.value.type !== "Value") return;
            declaration.value.children.forEach((layer, item) => {
              if (layer.type === "Function" && gradientFunction.test(layer.name)) {
                item.data = { type: "Raw", value: `var(${proseGradientProperty},${generate(layer)})` };
              }
            });
          },
        });
      }
      for (const entry of imports) {
        const css = await this.sheet(base, entry.href, parents);
        const value = css && entry.wrappers.reduceRight((rules, wrapper) => wrapper + "{" + rules + "}", css);
        Object.assign(entry.node, { type: "Raw", value });
      }
      return generate(tree);
    } catch {
      return "";
    }
  }
}
