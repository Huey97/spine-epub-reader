import { setImmediate as yieldThread } from "node:timers/promises";
import { BookError, chapterWeight, sectionKey, searchPrefix, type BookInfo, type Chapter, type ContextHit, type ContextQuery, type SearchHit, type Section } from "../model";
import { Archive, decodeText, MiB } from "./archive";
import { chapterHits, maxChapterText, normalizeText, renderChapter, searchExpression, searchPassages, type SearchPassage } from "./chapter";
import { readPackage, type Publication } from "./package";
import { readImage } from "./assets";

export { BookError } from "../model";
export { externalReference, resolveReference } from "./paths";
export { maxBufferedFileSize, maxFileSize } from "./archive";

const maxSearchResults = 100;
const maxCacheEntries = 4;
const maxCacheBytes = 36 * MiB;
const maxSearchCacheBytes = 4 * MiB;
const maxSearchCacheEntries = 512;

export class Epub {
  readonly info: BookInfo;
  private readonly sections = new Map<string, Section>();
  private readonly occurrences = new Map<string, Section>();
  private readonly chapters = new Map<string, { chapter: Chapter; weight: number }>();
  private readonly inFlight = new Map<string, Promise<Chapter>>();
  private readonly searchCache = new Map<string, SearchPassage[]>();
  private searchCacheBytes = 0;
  private cacheBytes = 0;
  private closed = false;

  private constructor(private readonly archive: Archive, private readonly publication: Publication) {
    this.info = publication.info;
    for (const section of this.info.sections) {
      if (section.occurrence === undefined) this.sections.set(section.path, section);
      else this.occurrences.set(sectionKey(section), section);
    }
  }

  static async open(source: string | Uint8Array, title: string): Promise<Epub> {
    const archive = await Archive.open(source);
    try {
      return new Epub(archive, await readPackage(archive, title));
    } catch (cause) {
      archive.close();
      throw cause instanceof BookError ? cause : new BookError("invalidBook", { cause });
    }
  }

  private section(path: string, occurrence: number | undefined): Section | undefined {
    if (occurrence === undefined) return this.sections.get(path);
    if (Number.isSafeInteger(occurrence) && occurrence > 0) return this.occurrences.get(sectionKey({ path, occurrence }));
  }

  has(path: string, occurrence?: number): boolean {
    return this.section(path, occurrence) !== undefined;
  }

  async chapter(path: string, occurrence?: number): Promise<Chapter> {
    const section = this.section(path, occurrence);
    if (this.closed || !section) throw new BookError("chapter");
    const key = (section.fixed ? "fixed:" : "flow:") + path;
    const cached = this.chapters.get(key);
    if (cached) {
      this.chapters.delete(key);
      this.chapters.set(key, cached);
      return cached.chapter;
    }
    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const task = renderChapter(this.archive, this.publication, section, this.sections).catch((cause) => {
      if (this.closed) throw new BookError("chapter", { cause });
      throw cause;
    }).then((chapter) => {
      if (this.closed) throw new BookError("chapter");
      const weight = chapterWeight(chapter);
      if (weight <= maxCacheBytes) {
        while (this.chapters.size >= maxCacheEntries || this.cacheBytes + weight > maxCacheBytes) {
          const oldest = this.chapters.keys().next().value as string;
          this.cacheBytes -= this.chapters.get(oldest)!.weight;
          this.chapters.delete(oldest);
        }
        this.chapters.set(key, { chapter, weight });
        this.cacheBytes += weight;
      }
      return chapter;
    }).finally(() => this.inFlight.delete(key));
    this.inFlight.set(key, task);
    return task;
  }

  async image(path: string, index: number, occurrence?: number) {
    return readImage(this.archive, await this.chapter(path, occurrence), index);
  }

  private async passages(path: string, signal?: AbortSignal): Promise<SearchPassage[] | undefined> {
    const cached = this.searchCache.get(path);
    if (cached) return cached;
    const bytes = await this.archive.read(path, maxChapterText, signal);
    if (signal?.aborted || this.closed) return;
    const passages = searchPassages(decodeText(bytes), path, this.publication.xhtml.has(path));
    const weight = passages.reduce((sum, { text, rubyText }) =>
      sum + (text.length + (rubyText?.length ?? 0)) * 2 + 64, 0);
    if (this.searchCache.size < maxSearchCacheEntries && this.searchCacheBytes + weight <= maxSearchCacheBytes &&
        !this.searchCache.has(path)) {
      this.searchCache.set(path, passages);
      this.searchCacheBytes += weight;
    }
    return passages;
  }

  /** Read outwards from a selected paragraph, independently of the first 100 full-book results. */
  async context(origin: ContextQuery, signal: AbortSignal, onHits: (hits: ContextHit[]) => void): Promise<number> {
    const { direction } = origin;
    const query = normalizeText(origin.query);
    const start = this.info.sections.findIndex(section => sectionKey(section) === sectionKey(origin));
    if (start < 0 || !query || (direction !== -1 && direction !== 1)) return 0;
    const matcher = searchExpression(query);
    let remaining = 3;
    let skipped = 0;
    const seen = new Set<string>();
    for (let i = start; this.info.sections[i] && remaining > 0; i += direction) {
      if (signal.aborted || this.closed) break;
      const { path, occurrence, fixed, linear } = this.info.sections[i]!;
      // Repeated spine entries must never show the selected passage as its own context.
      if (fixed || (!linear && i !== start) || seen.has(path)) continue;
      seen.add(path);
      try {
        const passages = await this.passages(path, signal);
        if (!passages || signal.aborted || this.closed) break;
        const hits = chapterHits(passages, path, matcher, remaining, { direction, boundary: i === start ? origin.block : undefined });
        if (hits.length) {
          onHits(occurrence === undefined ? hits : hits.map(hit => ({ ...hit, occurrence })));
          remaining -= hits.length;
        }
      } catch {
        if (signal.aborted || this.closed) break;
        skipped++;
      }
      if (remaining) await yieldThread();
    }
    return skipped;
  }

  async search(input: string, signal?: AbortSignal, onHits?: (batch: SearchHit[]) => void):
      Promise<{ hits: SearchHit[]; truncated: boolean; skipped: number }> {
    const query = searchPrefix(normalizeText(input));
    const hits: SearchHit[] = [];
    let skipped = 0;
    if (!query) return { hits, truncated: false, skipped };
    const matcher = searchExpression(query);
    for (const path of this.sections.keys()) {
      if (signal?.aborted || this.closed) break;
      const first = hits.length;
      try {
        const passages = await this.passages(path, signal);
        if (!passages || signal?.aborted || this.closed) break;
        for (const hit of chapterHits(passages, path, matcher, maxSearchResults + 1 - hits.length)) hits.push(hit);
      } catch {
        if (signal?.aborted || this.closed) break;
        skipped++;
      }
      if (onHits && first < maxSearchResults && hits.length > first) onHits(hits.slice(first, maxSearchResults));
      if (hits.length > maxSearchResults) return { hits: hits.slice(0, maxSearchResults), truncated: true, skipped };
      await yieldThread();
    }
    return { hits, truncated: false, skipped };
  }

  dispose(): void {
    this.closed = true;
    this.archive.close();
    this.chapters.clear();
    this.inFlight.clear();
    this.searchCache.clear();
    this.cacheBytes = 0;
    this.searchCacheBytes = 0;
  }
}
