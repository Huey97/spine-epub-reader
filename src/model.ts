/** The search input counts UTF-16 units. Keep a surrogate pair intact at the boundary. */
export function searchPrefix(text: string, limit = 120): string {
  return text.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
}

export interface SectionLocation {
  path: string;
  /** One-based occurrence of a repeated path. Omit it to select the first linear entry. */
  occurrence?: number;
}

export function sectionKey({ path, occurrence }: SectionLocation): string {
  return (occurrence ?? 0) + ":" + path;
}

export interface Target extends SectionLocation {
  fragment?: string;
}

export interface Position extends SectionLocation {
  block?: number;
  /** A search result was centered in the viewport when the reader left. */
  centered?: boolean;
  offset: number;
  fraction: number;
}

export interface Bookmark {
  id: string;
  position: Position;
  label: string;
  excerpt?: Excerpt;
}

export interface Excerpt {
  kind: "text" | "code";
  range?: { start: number; endBlock: number; end: number };
}

export const maxExcerpt = 2000;
export const maxBlockCopy = 1024 * 1024;
export function validExcerpt(text: string): boolean {
  return text.length <= maxExcerpt * 2 && !!text.trim() && Array.from(text).length <= maxExcerpt;
}

export function excerpt(value: unknown): Excerpt | undefined {
  const item = value as Partial<Excerpt> | null;
  if (item?.kind !== "text" && item?.kind !== "code") return;
  const range = item.range;
  const valid = range && [range.start, range.endBlock, range.end].every(n => Number.isSafeInteger(n) && n >= 0);
  return valid ? { kind: item.kind, range: { start: range.start, endBlock: range.endBlock, end: range.end } } :
    { kind: item.kind };
}

export const maxBookmarks = 100;

export interface Section extends SectionLocation {
  fixed: boolean;
  linear: boolean;
}

export interface TocEntry {
  label: string;
  target?: Target;
  children: TocEntry[];
}

export interface PageEntry {
  label: string;
  target: Target;
}

export type TextDirection = "ltr" | "rtl" | "auto";

export interface BookInfo {
  title: string;
  titleDirection?: TextDirection;
  authors: string[];
  authorDirections?: TextDirection[];
  language?: string;
  publisher?: string;
  publicationDate?: string;
  identifier?: string;
  epubVersion?: string;
  rtl: boolean;
  toc: TocEntry[];
  sections: Section[];
  pages?: PageEntry[];
}

export const proseGradientProperty = "--spine-prose-gradient";

export interface ImageAsset {
  mime: string;
  bytes: Uint8Array;
}

export interface Chapter {
  path: string;
  markup: string;
  styles: string;
  body: Record<string, string>;
  html: Record<string, string>;
  viewport?: { width: number; height: number };
  assets: ImageAsset[];
  scanCount?: number;
  omittedImages: number;
}

export function chapterWeight(chapter: Chapter): number {
  return (chapter.markup.length + chapter.styles.length) * 2 +
    chapter.assets.reduce((sum, asset) => sum + asset.bytes.byteLength, 0);
}

export interface SearchHit {
  path: string;
  block: number;
  excerpt: string;
  matchStart: number;
  matchLength: number;
}

export type ContextHit = SearchHit & SectionLocation;
export type ContextQuery = SectionLocation & { block: number; query: string; direction: -1 | 1 };

export interface Preferences {
  theme: "auto" | "light" | "sepia" | "dark";
  font: "reading" | "book" | "serif" | "sans" | "custom";
  customFont?: string;
  size: number;
  spacing: number;
  spacingAuto: boolean;
  measure: "narrow" | "balanced" | "wide";
  pagination: "scroll" | "pages";
  publisherStyles: boolean;
}

export const maxFontFamilyLength = 100;

export const defaults: Preferences = {
  theme: "auto",
  font: "reading",
  size: 100,
  spacing: 1.6,
  spacingAuto: true,
  measure: "balanced",
  pagination: "scroll",
  publisherStyles: true,
};

export function preferences(value: unknown): Preferences {
  const item = value as Partial<Preferences> | null | undefined;
  const customFont = typeof item?.customFont === "string"
    ? item.customFont.slice(0, maxFontFamilyLength).replace(/[\x00-\x1f\x7f]/g, " ").trim()
    : "";
  const spacing = bounded(item?.spacing, 1.35, 2.15, defaults.spacing);
  return {
    theme: item?.theme === "light" || item?.theme === "sepia" || item?.theme === "dark" ? item.theme : "auto",
    font: item?.font === "book" || item?.font === "sans" || item?.font === "serif" || item?.font === "custom"
      ? item.font : defaults.font,
    ...(customFont ? { customFont } : {}),
    size: bounded(item?.size, 75, 200, defaults.size),
    spacing,
    // Older records used 1.60 to let the publisher set leading. New ones can explicitly request 1.60.
    spacingAuto: typeof item?.spacingAuto === "boolean" ? item.spacingAuto : spacing === defaults.spacing,
    measure: item?.measure === "narrow" || item?.measure === "wide" ? item.measure : defaults.measure,
    pagination: item?.pagination === "pages" ? "pages" : defaults.pagination,
    publisherStyles: typeof item?.publisherStyles === "boolean" ? item.publisherStyles : defaults.publisherStyles,
  };
}

export function bounded(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

export function position(value: unknown): Position | undefined {
  const item = value as Partial<Position> | null | undefined;
  if (typeof item?.path !== "string" || item.path.length > 4096) return;
  return {
    path: item.path,
    ...(item.occurrence !== undefined && Number.isSafeInteger(item.occurrence) && item.occurrence > 0
      ? { occurrence: item.occurrence } : {}),
    block: Number.isSafeInteger(item.block) && Number(item.block) >= 0 ? item.block : undefined,
    ...(item.centered === true ? { centered: true } : {}),
    offset: bounded(item.offset, 0, 1, 0),
    fraction: bounded(item.fraction, 0, 1, 0),
  };
}

export const errorText = {
  missingPackage: ["The EPUB is missing its package or container document.", "这本 EPUB 缺少容器或书籍索引文件。"],
  invalidBook: ["This file is damaged or is not a readable EPUB.", "文件已损坏，或无法识别为 EPUB。"],
  archiveLimit: ["This EPUB exceeds the reader’s archive size limit.", "这本 EPUB 超出了阅读器的体积上限。"],
  encrypted: ["This EPUB contains encrypted content. Open a DRM-free copy.", "这本 EPUB 含有加密内容。请打开无 DRM 的版本。"],
  noChapters: ["The EPUB has no readable chapters in its reading order.", "这本 EPUB 的阅读顺序中没有可显示的章节。"],
  readFile: ["The EPUB file could not be read. Check that it still exists and is accessible.", "无法读取 EPUB 文件。请确认文件仍然存在，且拥有读取权限。"],
  chapter: ["This chapter could not be displayed.", "无法显示这一章。"],
  chapterLimit: [
    "This chapter is too large or complex to display. Use Next page to skip it or choose another chapter in Contents.",
    "本章内容过大或结构过于复杂，无法显示。可点“下一页”跳过本章，或从目录选择其他章节。",
  ],
  search: ["Search could not finish. Try searching again.", "搜索未能完成，请重试。"],
} as const;

export type ErrorCode = keyof typeof errorText;

export class BookError extends Error {
  constructor(readonly code: ErrorCode, options?: ErrorOptions) {
    super(errorText[code][0], options);
  }
}

export type FromReader =
  | { type: "speak"; id: number; text: string; speaker: number; speed: number }
  | { type: "stopSpeech" }
  | { type: "ready" }
  | ({ type: "chapter"; id: number } & SectionLocation)
  | ({ type: "prefetchChapter"; id: number } & SectionLocation)
  | ({ type: "image"; id: number; index: number } & SectionLocation)
  | { type: "footnote"; path: string; id: number }
  | { type: "saveBookmark"; position: Position; label: string; excerpt?: Excerpt; id?: number }
  | { type: "copyExcerpt"; position: Position; label: string; excerpt: Excerpt; id: number }
  | { type: "copyBlock"; text: string; id: number }
  | { type: "removeBookmark"; id: string }
  | { type: "copyBookmarks" }
  | { type: "openBookmarks" }
  | { type: "position"; value: Position }
  | { type: "preferences"; value: Preferences }
  | { type: "search"; query: string; id: number }
  | { type: "cancelSearch" }
  | ({ type: "context"; id: number } & ContextQuery)
  | { type: "cancelContext"; id: number }
  | { type: "workspaceSearch" }
  | { type: "quickOpen" | "commandPalette" }
  | { type: "external"; url: string };

export type ToReader =
  | { type: "speech"; id: number; pcm?: Uint8Array; error?: "unavailable" | "cancelled" | "failed" }
  | { type: "book"; book: BookInfo; preferences: Preferences; position?: Position; bookmarks: Bookmark[]; bookmarkReadFailed?: boolean;
      initial?: { chapter: Chapter; occurrence?: number } }
  | { type: "chapter"; chapter: Chapter; id: number }
  | { type: "image"; id: number; asset?: ImageAsset }
  | ({ type: "prefetchedChapter"; chapter: Chapter; id: number } & SectionLocation)
  | { type: "footnote"; chapter?: Chapter; id: number }
  | { type: "bookmarks"; bookmarks: Bookmark[]; status?: "saved" | "removed" | "existing" | "failed" | "full"; id?: number }
  | { type: "textCopied"; id: number; success: boolean }
  | { type: "bookmarksCopied"; success: boolean }
  | { type: "bookmarksOpened"; success: boolean }
  | { type: "searchHits"; hits: SearchHit[]; id: number }
  | { type: "contextHits"; hits: ContextHit[]; id: number }
  | { type: "contextDone"; skipped: number; id: number }
  | { type: "search"; truncated: boolean; skipped: number; id: number }
  | { type: "error"; code: ErrorCode; id?: number };
