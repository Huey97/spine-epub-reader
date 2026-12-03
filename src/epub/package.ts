import { createHash } from "node:crypto";
import { DOMParser, type Element } from "@xmldom/xmldom";
import { parse, type DefaultTreeAdapterTypes as Html } from "parse5";
import { BookError, type BookInfo, type Section, type TocEntry } from "../model";
import { Archive, decodeText, MiB } from "./archive";
import { resolveReference } from "./paths";

const packageLimit = 3 * MiB;
const maxSections = 4_000;
const maxTocEntries = 4_000;
const dcNamespace = "http://purl.org/dc/elements/1.1/";
const contentTypes = new Set(["application/xhtml+xml", "text/html", "image/svg+xml"]);
export const fontMime = new Set([
  "font/woff", "font/woff2", "font/ttf", "font/otf", "application/font-woff",
  "application/vnd.ms-opentype", "application/x-font-ttf", "application/x-font-opentype",
]);
const imageMime = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "image/avif", "image/bmp"]);
const mediaFromExtension: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  svg: "image/svg+xml", avif: "image/avif", bmp: "image/bmp",
  woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf",
};

interface Item {
  path?: string;
  type: string;
  properties: Set<string>;
  fallback: string;
}

export interface Publication {
  info: BookInfo;
  images: Map<string, string>;
  fonts: Map<string, string>;
  encoding: Map<string, { key: Buffer; length: number }>;
  svg: Set<string>;
}

export function htmlAttribute(element: Html.Element | undefined, name: string): string {
  return element?.attrs.find((attribute) => attribute.name === name)?.value ?? "";
}

export function htmlElements(node: Html.ParentNode): Html.Element[] {
  return node.childNodes.filter((child): child is Html.Element => "tagName" in child);
}

function child(node: Element, name: string): Element | undefined {
  return children(node, name)[0];
}

function children(node: Element, name: string): Element[] {
  return Array.from(node.childNodes).filter(
    (candidate): candidate is Element => candidate.nodeType === 1 && (candidate as Element).localName === name,
  );
}

function value(node: { textContent: string | null } | undefined): string {
  return (node?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 512);
}

function sectionLabel(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).replace(/\.(?:x?html?|svg)$/i, "");
}

function hasTocLinks(entries: TocEntry[]): boolean {
  return entries.some((entry) => entry.target !== undefined || hasTocLinks(entry.children));
}

async function readXml(archive: Archive, path: string): Promise<Element> {
  const text = decodeText(await archive.read(path, packageLimit));
  const xml = new DOMParser({
    onError: (level, message) => { if (level !== "warning") throw new Error(message); },
  }).parseFromString(text, "application/xml");
  if (!xml.documentElement) throw new BookError("invalidBook");
  return xml.documentElement;
}

function tocForNavigation(source: string, base: string, paths: Set<string>): TocEntry[] {
  const root = parse(source);
  let remaining = maxTocEntries;
  function walk(element: Html.ParentNode): Html.Element | undefined {
    const pending = [element];
    while (pending.length) {
      const node = pending.pop()!;
      if ("tagName" in node && node.tagName === "nav" &&
          (htmlAttribute(node, "epub:type").split(/\s+/).includes("toc") ||
           htmlAttribute(node, "role").split(/\s+/).includes("doc-toc"))) return node;
      const descendants = htmlElements(node);
      for (let i = descendants.length - 1; i >= 0; i--) pending.push(descendants[i]!);
    }
  }
  function label(element: Html.Element): string {
    let text = "";
    const pending: Html.ChildNode[] = [...element.childNodes].reverse();
    while (pending.length && text.length < 512) {
      const node = pending.pop()!;
      if ("value" in node) text += node.value;
      else if ("tagName" in node && node.tagName === "img") text += htmlAttribute(node, "alt");
      else if ("childNodes" in node) {
        for (let i = node.childNodes.length - 1; i >= 0; i--) pending.push(node.childNodes[i]!);
      }
    }
    return value({ textContent: text });
  }
  function list(element: Html.Element, depth: number): TocEntry[] {
    if (depth > 24) return [];
    const rows: TocEntry[] = [];
    for (const item of htmlElements(element)) {
      if (item.tagName !== "li") continue;
      if (remaining-- <= 0) break;
      const descendants = htmlElements(item);
      const title = descendants.find((entry) => entry.tagName === "a" || entry.tagName === "span");
      const sublist = descendants.find((entry) => entry.tagName === "ol" || entry.tagName === "ul");
      const href = htmlAttribute(title, "href");
      const candidate = href ? resolveReference(base, href) : undefined;
      const target = candidate && paths.has(candidate.path) ? candidate : undefined;
      const nested = sublist ? list(sublist, depth + 1) : [];
      const name = (title && label(title)) || (target && sectionLabel(target.path));
      if (name) rows.push({ label: name, target, children: nested });
      else rows.push(...nested);
    }
    return rows;
  }
  const nav = walk(root);
  const ordered = nav && htmlElements(nav).find((node) => node.tagName === "ol" || node.tagName === "ul");
  return ordered ? list(ordered, 0) : [];
}

function tocForNcx(root: Element, base: string, paths: Set<string>): TocEntry[] {
  let remaining = maxTocEntries;
  function list(parent: Element, depth: number): TocEntry[] {
    if (depth > 24) return [];
    const result: TocEntry[] = [];
    for (const point of children(parent, "navPoint")) {
      if (remaining-- <= 0) break;
      const labels = child(point, "navLabel");
      const candidate = resolveReference(base, child(point, "content")?.getAttribute("src") ?? "");
      const target = candidate && paths.has(candidate.path) ? candidate : undefined;
      const name = value(labels && child(labels, "text")) || (target && sectionLabel(target.path));
      const nested = list(point, depth + 1);
      if (name) result.push({ label: name, target, children: nested });
      else result.push(...nested);
    }
    return result;
  }
  const map = child(root, "navMap");
  return map ? list(map, 0) : [];
}

async function fontEncoding(archive: Archive, fonts: Map<string, string>, identifier: string): Promise<Publication["encoding"]> {
  const encoding: Publication["encoding"] = new Map();
  if (archive.size("META-INF/encryption.xml") === undefined) return encoding;
  const xml = await readXml(archive, "META-INF/encryption.xml");
  const idpf = identifier.replace(/[\t\r\n ]/g, "");
  const adobe = identifier.trim().replace(/^urn:uuid:/i, "").replace(/-/g, "");
  for (const encrypted of children(xml, "EncryptedData")) {
    const uri = child(child(encrypted, "CipherData") ?? encrypted, "CipherReference")?.getAttribute("URI") ?? "";
    const path = resolveReference("", uri)?.path;
    const algorithm = child(encrypted, "EncryptionMethod")?.getAttribute("Algorithm");
    if (!path || !fonts.has(path)) throw new BookError("encrypted");
    if (algorithm === "http://www.idpf.org/2008/embedding" && idpf) {
      encoding.set(path, { key: createHash("sha1").update(idpf).digest(), length: 1040 });
    } else if (algorithm === "http://ns.adobe.com/pdf/enc#RC" && /^[a-f0-9]{32}$/i.test(adobe)) {
      encoding.set(path, { key: Buffer.from(adobe, "hex"), length: 1024 });
    } else {
      throw new BookError("encrypted");
    }
  }
  return encoding;
}

export async function readPackage(archive: Archive, fallbackTitle: string): Promise<Publication> {
  if (archive.size("META-INF/container.xml") === undefined) throw new BookError("missingPackage");
  const container = await readXml(archive, "META-INF/container.xml");
  const rootfiles = child(container, "rootfiles");
  let packagePath: string | undefined;
  for (const rootfile of rootfiles ? children(rootfiles, "rootfile") : []) {
    const path = resolveReference("", rootfile.getAttribute("full-path") ?? "")?.path;
    if (path && archive.size(path) !== undefined) {
      packagePath = path;
      break;
    }
  }
  if (!packagePath) throw new BookError("missingPackage");

  const opf = await readXml(archive, packagePath);
  const metadata = child(opf, "metadata");
  const manifest = child(opf, "manifest");
  const spine = child(opf, "spine");
  if (opf.localName !== "package" || !metadata || !manifest || !spine) throw new BookError("invalidBook");
  const dc = (name: string) => children(metadata, name).filter((node) => node.namespaceURI === dcNamespace);
  const identifierId = opf.getAttribute("unique-identifier");
  const identifierNode = dc("identifier").find((node) => node.getAttribute("id") === identifierId) ?? dc("identifier")[0];
  const identifier = identifierNode?.textContent ?? "";
  const titles = dc("title");
  const mainTitle = children(metadata, "meta").find((node) => node.getAttribute("property") === "title-type" && value(node) === "main");
  const titleId = mainTitle?.getAttribute("refines")?.replace(/^#/, "");
  const title = value((titleId ? titles.find((node) => node.getAttribute("id") === titleId) : undefined) ?? titles[0]);
  const authors = dc("creator").map(value).filter(Boolean).slice(0, 20);
  const language = value(dc("language")[0]) || undefined;
  const fixed = children(metadata, "meta").some((node) => node.getAttribute("property") === "rendition:layout" && value(node) === "pre-paginated");

  const items = new Map<string, Item>();
  const images = new Map<string, string>();
  const fonts = new Map<string, string>();
  const svg = new Set<string>();
  let navigation: string | undefined;
  let ncx: string | undefined;

  for (const node of children(manifest, "item")) {
    const id = node.getAttribute("id") ?? "";
    const path = resolveReference(packagePath, node.getAttribute("href") ?? "")?.path;
    const type = (node.getAttribute("media-type") ?? "").trim().toLowerCase();
    const properties = new Set((node.getAttribute("properties") ?? "").split(/\s+/));
    if (id && !items.has(id)) items.set(id, { path, type, properties, fallback: node.getAttribute("fallback") ?? "" });
    if (!path) continue;
    if (properties.has("nav")) navigation ??= path;
    if (type === "application/x-dtbncx+xml") ncx ??= path;
    if (type === "image/svg+xml") svg.add(path);
    const extensionMime = mediaFromExtension[path.split(".").at(-1)?.toLowerCase() ?? ""];
    if (imageMime.has(type)) images.set(path, type);
    else if (fontMime.has(type)) fonts.set(path, type);
    else if (extensionMime && imageMime.has(extensionMime)) images.set(path, extensionMime);
    else if (extensionMime && fontMime.has(extensionMime)) fonts.set(path, extensionMime);
  }

  const sections: Section[] = [];
  const paths = new Set<string>();
  const add = (item: Item, linear: boolean, properties: string[]) => {
    const path = item.path;
    if (!path || paths.has(path)) return;
    if (sections.length >= maxSections) throw new BookError("archiveLimit");
    paths.add(path);
    sections.push({
      path,
      linear,
      fixed: properties.includes("rendition:layout-pre-paginated") ||
        (fixed && !properties.includes("rendition:layout-reflowable")) || item.type === "image/svg+xml",
    });
  };
  for (const ref of children(spine, "itemref")) {
    let id = ref.getAttribute("idref") ?? "";
    const visited = new Set<string>();
    while (id && !visited.has(id)) {
      visited.add(id);
      const item = items.get(id);
      if (!item) break;
      if (item.path && contentTypes.has(item.type) && archive.size(item.path) !== undefined) {
        add(item, ref.getAttribute("linear") !== "no", (ref.getAttribute("properties") ?? "").split(/\s+/));
        break;
      }
      id = item.fallback;
    }
  }
  if (!sections.length) throw new BookError("noChapters");
  if (!sections.some((section) => section.linear)) sections[0]!.linear = true;
  for (const item of items.values()) {
    if (item.path && item.path !== navigation &&
        (item.type === "application/xhtml+xml" || item.type === "text/html") &&
        archive.size(item.path) !== undefined) add(item, false, []);
  }

  let toc: TocEntry[] = [];
  if (navigation) {
    try {
      toc = tocForNavigation(decodeText(await archive.read(navigation, packageLimit)), navigation, paths);
    } catch {
      // Books with unusable navigation can still be read in spine order.
    }
  }
  const referencedNcx = items.get(spine.getAttribute("toc") ?? "")?.path;
  for (const path of new Set([referencedNcx, ncx])) {
    if (hasTocLinks(toc)) break;
    if (!path) continue;
    try {
      toc = tocForNcx(await readXml(archive, path), path, paths);
    } catch {
      // The spine also provides a fallback for damaged EPUB 2 navigation.
    }
  }
  if (!hasTocLinks(toc)) {
    toc = sections.filter((section) => section.linear).map(({ path }) => ({
      label: sectionLabel(path),
      target: { path },
      children: [],
    }));
  }

  return {
    info: { title: title || fallbackTitle, authors, language, rtl: spine.getAttribute("page-progression-direction") === "rtl", sections, toc },
    images,
    fonts,
    encoding: await fontEncoding(archive, fonts, identifier),
    svg,
  };
}
