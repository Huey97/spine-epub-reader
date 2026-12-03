import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Epub, externalReference, maxFileSize, resolveReference } from "../dist/test/epub/index.mjs";
import { fixtureBytes, illustration, paths, testEntries, writeFixture } from "./fixtures.mjs";

async function open(t, options) {
  const epub = await Epub.open(await fixtureBytes(testEntries(options)), "fixture");
  t.after(() => epub.dispose());
  return epub;
}

test("EPUB 3 loads metadata, spine order, auxiliary chapters and nested TOC", async (t) => {
  const book = await open(t);
  assert.equal(book.info.title, "数据库读本");
  assert.equal(book.info.language, "zh-CN");
  assert.deepEqual(book.info.authors, ["Spine Test Library"]);
  assert.deepEqual(book.info.sections.map((section) => section.path), Object.values(paths));
  assert.equal(book.info.sections.at(-1).linear, false);
  assert.deepEqual(book.info.toc[0].children[0].target, { path: paths.first, fragment: "para-18" });
  assert.equal(book.info.toc[1].target.path, paths.second);
});

test("EPUB 2 reads nested NCX and RTL progression", async (t) => {
  const book = await open(t, { epub2: true, rtl: true });
  assert.equal(book.info.rtl, true);
  assert.deepEqual(book.info.toc[0].children[0].target, { path: paths.first, fragment: "para-18" });
});

test("An available package can be opened when an earlier rendition is missing", async (t) => {
  const entries = testEntries();
  entries["META-INF/container.xml"] = entries["META-INF/container.xml"].replace("<rootfiles>",
    '<rootfiles><rootfile full-path="OPS/missing.opf" media-type="application/oebps-package+xml"/>');
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  assert.equal(book.info.title, "数据库读本");
});

test("Missing and broken navigation fall back to usable spine entries", async (t) => {
  const withoutToc = await open(t, { noToc: true });
  assert.equal(withoutToc.info.toc[0].label, "第一章");
  const entries = testEntries();
  entries["OPS/nav.xhtml"] = "<p>damaged navigation";
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  assert.equal(book.info.toc[0].target.path, paths.first);
});

test("Navigation with no reachable targets falls back, and unlabeled NCX links remain usable", async (t) => {
  const entries = testEntries();
  entries["OPS/nav.xhtml"] = '<nav epub:type="toc"><ol><li><a href="missing.xhtml">Missing</a></li></ol></nav>';
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  assert.equal(book.info.toc[0].target.path, paths.first);

  const legacy = testEntries({ epub2: true });
  legacy["OPS/toc.ncx"] = legacy["OPS/toc.ncx"].replace("<text>日志细节</text>", "<text>  </text>");
  const epub2 = await Epub.open(await fixtureBytes(legacy), "fixture");
  t.after(() => epub2.dispose());
  assert.deepEqual(epub2.info.toc[0].children[0], {
    label: "第一章", target: { path: paths.first, fragment: "para-18" }, children: [],
  });
});

test("File-backed ZIP supports Unicode paths and independent concurrent chapter requests", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "spine-core-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "中文 文件.EPUB");
  await writeFixture(file);
  const epub = await Epub.open(file, "ignored");
  try {
    const [first, same, second] = await Promise.all([epub.chapter(paths.first), epub.chapter(paths.first), epub.chapter(paths.second)]);
    assert.equal(first, same);
    assert.match(first.markup, /事务日志与恢复/);
    assert.match(second.markup, /恢复示例/);
    const pending = epub.chapter(paths.svg);
    epub.dispose();
    await assert.rejects(pending, { code: "chapter" });
  } finally {
    epub.dispose();
  }
  await assert.rejects(epub.chapter(paths.first), { code: "chapter" });
});

test("Chapter keeps code, table, ruby and math, and resolves relative CSS and Unicode image paths", async (t) => {
  const book = await open(t);
  const chapter = await book.chapter(paths.first);
  assert.match(chapter.markup, /<pre[^>]*><code>CREATE INDEX/);
  assert.match(chapter.markup, /<table/);
  assert.match(chapter.markup, /<ruby>/);
  assert.match(chapter.markup, /<msup>/);
  assert.match(chapter.markup, /src="spine-book-asset:0;"/);
  assert.match(chapter.markup, /data-spine-path="OPS\/Text\/notes.xhtml"/);
  assert.match(chapter.styles, /@media screen\{\.caption\{color:#322724\}/);
  assert.match(chapter.styles, /background-image:url\(spine-book-asset:0;\)/);
  assert.equal(chapter.omittedImages, 0);
  assert.equal(chapter.assets.length, 1);
  assert.equal(chapter.assets[0].mime, "image/png");
  assert.equal(chapter.assets[0].bytes.constructor, Uint8Array);
});

test("Chapter styles preserve conditional, layered imports and ignore misplaced imports", async (t) => {
  const entries = testEntries();
  entries["OPS/Styles/main.css"] = '@import "colors.css" layer(base) supports(display: grid) screen;' +
    'p{margin:1em}@import "unused.css";';
  entries["OPS/Styles/unused.css"] = 'p{margin:9em}';
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  const { styles } = await book.chapter(paths.first);
  assert.match(styles, /@layer base\{@supports \(display:grid\)\{@media screen\{\.caption\{color:#322724\}\}\}\}p\{margin:1em\}/);
  assert.doesNotMatch(styles, /margin:9em/);
});

test("Missing images are annotated and unsafe content is excluded from book markup", async (t) => {
  const book = await open(t, { extra: '<p>可读正文</p><img alt="Missing" src="../Art/missing.png"/>' +
    '<img alt="Remote" src="https://example.invalid/remote.png"/><script>var bookScript = true;</script>' +
    '<figure><iframe src="https://example.invalid/frame"></iframe></figure><form><input name="book-form"/></form>' +
    '<a href="https://example.org/reference">Reference link</a><style>.ref{background:url("https://example.invalid/pic")}</style>' });
  const chapter = await book.chapter(paths.first);
  assert.match(chapter.markup, /可读正文/);
  assert.match(chapter.markup, /data-spine-image-omitted/);
  assert.match(chapter.markup, /data-spine-external="https:\/\/example\.org\/reference"/);
  assert.doesNotMatch(chapter.markup, /bookScript|<iframe|<form|example\.invalid/);
  assert.doesNotMatch(chapter.styles, /example\.invalid/);
  assert.equal(chapter.omittedImages, 2);
});

test("Image references accept case-insensitive data schemes and recognized image extensions", async (t) => {
  const png = illustration();
  const entries = testEntries({ extra: `<img id="embedded" src=" DATA:image/png;base64,${png.toString("base64")} "/><img alt="Unknown type" src="../Art/picture.constructor"/>` });
  entries["OPS/Art/picture.constructor"] = png;
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  const chapter = await book.chapter(paths.first);
  assert.match(chapter.markup, /id="embedded"[^>]*src="spine-book-asset:1;"/);
  assert.equal(chapter.omittedImages, 1);
  assert.deepEqual(chapter.assets.map(({ mime }) => mime), ["image/png", "image/png"]);
});

test("Semantic footnotes remain available when hidden, without keeping unrelated hidden content", async (t) => {
  const book = await open(t, { extra: '<p hidden>Skip this text</p><p id="endnote" role="doc-endnote" hidden>Endnote text</p>' });
  const chapter = await book.chapter(paths.first);
  const notes = await book.chapter(paths.notes);
  assert.doesNotMatch(chapter.markup, /Skip this text/);
  assert.match(chapter.markup, /id="endnote"[^>]+data-spine-note="" hidden=""/);
  assert.match(notes.markup, /id="wal-note"[^>]+data-spine-note="" hidden=""/);
  assert.match(notes.markup, /id="second-note"[^>]+data-spine-note=""/);
});

test("Fixed layout respects XHTML viewport and SVG viewBox", async (t) => {
  const book = await open(t);
  assert.deepEqual((await book.chapter(paths.fixed)).viewport, { width: 640, height: 480 });
  const svg = await book.chapter(paths.svg);
  assert.deepEqual(svg.viewport, { width: 420, height: 300 });
  assert.match(svg.markup, /<svg[^>]*viewBox="0 0 420 300"/);
  assert.match(svg.markup, /<svg[^>]*width="420" height="300"/);
  const entries = testEntries();
  entries[paths.svg] = entries[paths.svg].replace("<svg ", '<svg width="100%" height="100%" ');
  const percentageBook = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => percentageBook.dispose());
  assert.deepEqual((await percentageBook.chapter(paths.svg)).viewport, { width: 420, height: 300 });
});

test("Focus search supports Chinese and cross-inline matches, limits output and can stop", async (t) => {
  const book = await open(t);
  const result = await book.search(" 唯一定位词 ");
  assert.equal(result.hits.length, 1);
  const hit = result.hits[0];
  assert.match(hit.excerpt, /唯一定位词/);
  assert.match((await book.chapter(hit.path)).markup, new RegExp('id="para-29" data-spine-block="' + hit.block + '"'));
  assert.equal((await book.search("段落 29。 事务")).hits.length, 1);
  assert.equal((await book.search("不存在")).hits.length, 0);
  assert.equal((await book.search("wal")).hits.length > 0, true);
  const controller = new AbortController();
  controller.abort();
  assert.equal((await book.search("事务", controller.signal)).hits.length, 0);
  const capped = await open(t, { extra: "<p>重复</p>".repeat(155) });
  assert.equal((await capped.search("重复")).hits.length, 100);
  assert.equal((await capped.search("重复")).truncated, true);
});

test("Search separates nested blocks and resolves loose text to a rendered anchor", async (t) => {
  const book = await open(t, { extra: "<div>Alpha<p>Spine separates passages</p>Omega</div>Loose <em>ending after a line<br/>break</em>" });
  assert.equal((await book.search("AlphaOmega")).hits.length, 0);
  const { hits } = await book.search("Loose ending after a line break");
  assert.equal(hits.length, 1);
  assert.match((await book.chapter(paths.first)).markup, new RegExp('<span data-spine-block="' + hits[0].block + '">Loose '));
});

test("IDPF font obfuscation is decoded and encrypted EPUB reports its format", async (t) => {
  const readable = await open(t, { encryption: "http://www.idpf.org/2008/embedding" });
  const asset = (await readable.chapter(paths.first)).assets.find(({ mime }) => mime === "font/woff2");
  assert.equal(Buffer.from(asset.bytes).toString(), "wOF2test-font-payload");
  const encrypted = await fixtureBytes(testEntries({ encryption: "urn:unknown-encryption" }));
  await assert.rejects(Epub.open(encrypted, "encrypted"), { code: "encrypted" });
});

test("IDPF font obfuscation decodes exactly the specified 1040-byte prefix", async (t) => {
  const entries = testEntries({ encryption: "http://www.idpf.org/2008/embedding" });
  const identifier = "urn:example:example\u00a0book";
  entries["OPS/book.opf"] = entries["OPS/book.opf"].replace("urn:uuid:cadb1772-2467-48c3-924d-ad712887116c", identifier);
  const font = Buffer.alloc(1100, 0x6f);
  const scrambled = Buffer.from(font);
  const key = createHash("sha1").update(identifier).digest();
  for (let i = 0; i < 1040; i++) scrambled[i] ^= key[i % key.length];
  entries["OPS/Fonts/fixture.woff2"] = scrambled;
  const readable = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => readable.dispose());
  const asset = (await readable.chapter(paths.first)).assets.find(({ mime }) => mime === "font/woff2");
  assert.deepEqual(Buffer.from(asset.bytes), font);
});

test("Corrupt ZIP, missing OPF and oversized files have actionable errors", async (t) => {
  await assert.rejects(Epub.open(Buffer.from("not a zip"), "book"), { code: "invalidBook" });
  const entries = testEntries();
  delete entries["OPS/book.opf"];
  await assert.rejects(Epub.open(await fixtureBytes(entries), "book"), { code: "missingPackage" });
  entries["OPS/book.opf"] = "<package><unclosed></package>";
  await assert.rejects(Epub.open(await fixtureBytes(entries), "book"), { code: "invalidBook" });
  const directory = await mkdtemp(join(tmpdir(), "spine-limit-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "large.epub");
  await writeFile(file, "");
  await truncate(file, maxFileSize + 1);
  await assert.rejects(Epub.open(file, "book"), { code: "archiveLimit" });
});

test("A damaged chapter can be skipped and search reports it", async (t) => {
  const entries = testEntries();
  entries[paths.first] = Buffer.from([0x00, 0xf8, 0xfb]);
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  await assert.rejects(book.chapter(paths.first), { code: "invalidBook" });
  assert.match((await book.chapter(paths.second)).markup, /从 WAL 到恢复/);
  assert.equal((await book.search("WAL")).skipped, 1);
});

test("Path references handle escaped Unicode and root boundaries", () => {
  assert.deepEqual(resolveReference("OPS/Text/start.xhtml", "../章%201.xhtml?type=x#%E5%9B%BE"), {
    path: "OPS/章 1.xhtml", fragment: "图",
  });
  assert.deepEqual(resolveReference("OPS/Text/start.xhtml", "#section"), { path: "OPS/Text/start.xhtml", fragment: "section" });
  assert.deepEqual(resolveReference("OPS/a%2Fb/start.xhtml", "images/art.svg#a%20b"), {
    path: "OPS/a%2Fb/images/art.svg", fragment: "a b",
  });
  for (const bad of ["../../../../outside", "file:///etc/passwd", "//example.org", "external%2Ffile", "%5cfile", "file%00", "bad%"]) {
    assert.equal(resolveReference("OPS/Text/start.xhtml", bad), undefined, bad);
  }
  assert.equal(externalReference("https://example.org/reference"), "https://example.org/reference");
  assert.equal(externalReference("https://user@example.org"), undefined);
  assert.equal(externalReference("file:///tmp/demo.xhtml"), undefined);
});
