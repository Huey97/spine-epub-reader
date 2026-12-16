import { mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { Epub } from "../dist/test/epub/index.mjs";
import { largeEntries, writeFixture } from "../test/fixtures.mjs";

const directory = resolve(".test-data");
await mkdir(directory, { recursive: true });
const large = join(directory, "illustrated-reference.epub");
await writeFixture(large, largeEntries(), { stored: true });

function report(label, result) {
  const ordered = [...result].sort((a, b) => a - b);
  const median = (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.ceil((ordered.length - 1) / 2)]) / 2;
  console.log(JSON.stringify({ label, n: ordered.length, medianMs: Number(median.toFixed(1)),
    p95Ms: Number(ordered[Math.ceil(ordered.length * .95) - 1].toFixed(1)) }));
}

const openTimes = [];
const chapterTimes = [];
const firstSearchHits = [];
const completeSearches = [];
for (let run = 0; run < 12; run++) {
  const start = performance.now();
  const book = await Epub.open(large, "Illustrated reference");
  await book.chapter(book.info.sections[0].path);
  openTimes.push(performance.now() - start);
  for (const { path } of book.info.sections.slice(1, 6)) {
    const started = performance.now();
    const chapter = await book.chapter(path);
    if (chapter.assets[0]?.mime !== "image/png") throw new Error("Benchmark did not read an illustration");
    chapterTimes.push(performance.now() - started);
  }
  const searchStart = performance.now();
  let firstHit;
  const { hits } = await book.search("Chapter 1", undefined, () => {
    firstHit ??= performance.now() - searchStart;
  });
  if (firstHit === undefined || hits.length !== 11) throw new Error("Benchmark missed expected search results");
  firstSearchHits.push(firstHit);
  completeSearches.push(performance.now() - searchStart);
  book.dispose();
}
console.log(JSON.stringify({ node: process.versions.node, source: (await stat(large)).size, chapters: 72 }));
report("archive through prepared first chapter", openTimes);
report("next uncached chapter with one image", chapterTimes);
report("cold search through first result batch", firstSearchHits);
report("cold search through final result count", completeSearches);

// Give Look back its own fresh book so the preceding full-text search cannot prime its cache.
const firstContext = [], threePassages = [];
for (let run = 0; run < 12; run++) {
  const book = await Epub.open(large, "Illustrated reference");
  const { path } = book.info.sections.at(-1);
  const chapter = await book.chapter(path);
  const block = Number(chapter.markup.match(/<p[^>]*data-spine-block="(\d+)"/)?.[1]);
  if (!Number.isInteger(block)) throw new Error("Missing context anchor");
  const matches = [];
  const start = performance.now();
  await book.context({ path, block, query: "检查点", direction: -1 }, new AbortController().signal, hits => {
    if (!matches.length) firstContext.push(performance.now() - start);
    matches.push(...hits);
  });
  threePassages.push(performance.now() - start);
  if (matches.length !== 3 || matches.some((hit, i) => hit.path !== book.info.sections.at(-2 - i).path)) {
    throw new Error("Look back returned the wrong chapters");
  }
  book.dispose();
}
report("look back from chapter 72 through first earlier passage", firstContext);
report("look back from chapter 72 through three earlier passages", threePassages);
