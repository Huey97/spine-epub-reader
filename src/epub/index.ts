import { setImmediate as yieldThread } from "node:timers/promises";
import { BookError, type BookInfo, type Chapter, type SearchHit } from "../model";
import { Archive, decodeText, MiB } from "./archive";
import { chapterHits, maxChapterText, normalizeText, renderChapter, searchExpression } from "./chapter";
import { readPackage, type Publication } from "./package";

export { BookError } from "../model";
export { externalReference, resolveReference } from "./paths";
export { maxFileSize } from "./archive";

const maxSearchResults = 100;
const maxCacheEntries = 4;
const maxCacheBytes = 36 * MiB;

export class Epub {
  readonly info: BookInfo;
  private readonly sections: Map<string, BookInfo["sections"][number]>;
  private readonly chapters = new Map<string, { chapter: Chapter; weight: number }>();
  private readonly inFlight = new Map<string, Promise<Chapter>>();
  private cacheBytes = 0;
  private closed = false;

  private constructor(private readonly archive: Archive, private readonly publication: Publication) {
    this.info = publication.info;
    this.sections = new Map(this.info.sections.map((section) => [section.path, section]));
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

  has(path: string): boolean {
    return this.sections.has(path);
  }

  async chapter(path: string): Promise<Chapter> {
    const section = this.sections.get(path);
    if (this.closed || !section) throw new BookError("chapter");
    const cached = this.chapters.get(path);
    if (cached) {
      this.chapters.delete(path);
      this.chapters.set(path, cached);
      return cached.chapter;
    }
    const pending = this.inFlight.get(path);
    if (pending) return pending;

    const task = renderChapter(this.archive, this.publication, section, this.sections).catch((cause) => {
      if (this.closed) throw new BookError("chapter", { cause });
      throw cause;
    }).then((chapter) => {
      if (this.closed) throw new BookError("chapter");
      const weight = (chapter.markup.length + chapter.styles.length) * 2 +
        chapter.assets.reduce((sum, asset) => sum + asset.bytes.byteLength, 0);
      if (weight <= maxCacheBytes) {
        while (this.chapters.size >= maxCacheEntries || this.cacheBytes + weight > maxCacheBytes) {
          const key = this.chapters.keys().next().value as string;
          this.cacheBytes -= this.chapters.get(key)!.weight;
          this.chapters.delete(key);
        }
        this.chapters.set(path, { chapter, weight });
        this.cacheBytes += weight;
      }
      return chapter;
    }).finally(() => this.inFlight.delete(path));
    this.inFlight.set(path, task);
    return task;
  }

  async search(input: string, signal?: AbortSignal): Promise<{ hits: SearchHit[]; truncated: boolean; skipped: number }> {
    const query = normalizeText(input).slice(0, 120);
    const hits: SearchHit[] = [];
    let skipped = 0;
    if (!query) return { hits, truncated: false, skipped };
    const matcher = searchExpression(query);
    for (const { path } of this.info.sections) {
      if (signal?.aborted || this.closed) break;
      try {
        const source = decodeText(await this.archive.read(path, maxChapterText));
        if (signal?.aborted || this.closed) break;
        for (const hit of chapterHits(source, path, matcher, maxSearchResults + 1 - hits.length)) hits.push(hit);
      } catch {
        skipped++;
      }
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
    this.cacheBytes = 0;
  }
}
