import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { mkdtemp, open as openFile, rm, truncate } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Epub, externalReference, maxBufferedFileSize, resolveReference } from "../dist/test/epub/index.mjs";
import { defaults, preferences, searchPrefix } from "../dist/test/model.mjs";
import { scanEntries, fixtureBytes, illustration, paths, repeatedSpineEntries, testEntries, writeFixture, xhtml } from "./fixtures.mjs";

async function open(t, options) {
  const epub = await Epub.open(await fixtureBytes(testEntries(options)), "fixture");
  t.after(() => epub.dispose());
  return epub;
}

test("Reading defaults retain previous font choices, publisher styles and explicit leading", () => {
  assert.deepEqual(preferences(undefined), {
    theme: "auto", font: "reading", size: 100, spacing: 1.6, spacingAuto: true, measure: "balanced", pagination: "scroll", publisherStyles: true,
  });
  assert.deepEqual(preferences({ font: "invalid", measure: "invalid", pagination: "invalid", spacing: NaN, spacingAuto: "no" }), defaults);
  for (const font of ["book", "sans", "serif", "custom"]) {
    const saved = { font, theme: "sepia", size: 115, spacing: 1.6, customFont: "Georgia", publisherStyles: false };
    assert.deepEqual(preferences(saved), { ...saved, spacingAuto: true, measure: "balanced", pagination: "scroll" });
  }
  assert.equal(preferences({ pagination: "pages" }).pagination, "pages");
  assert.equal(preferences({ font: "book" }).spacingAuto, true);
  assert.equal(preferences({ spacing: 1.85 }).spacingAuto, false);
  for (const [spacing, spacingAuto, measure] of [[1.6, false, "wide"], [1.85, true, "narrow"]]) {
    const saved = { ...defaults, spacing, spacingAuto, measure };
    assert.deepEqual(preferences(saved), saved);
  }
});

test("EPUB 3 loads metadata, spine order, auxiliary chapters and nested TOC", async (t) => {
  const book = await open(t);
  assert.equal(book.info.title, "数据库读本");
  assert.equal(book.info.language, "zh-CN");
  assert.equal(book.info.epubVersion, "3.0");
  assert.equal(book.info.publisher, undefined);
  assert.equal(book.info.publicationDate, undefined);
  assert.deepEqual(book.info.authors, ["Spine Test Library"]);
  assert.deepEqual(book.info.sections.map((section) => section.path), Object.values(paths));
  assert.equal(book.info.sections.at(-1).linear, false);
  assert.deepEqual(book.info.toc[0].children[0].target, { path: paths.first, fragment: "para-18" });
  assert.equal(book.info.toc[1].target.path, paths.second);
});

test("Book details use the package identifier and publication date, omitting empty or unrelated metadata", async (t) => {
  const entries = testEntries({ epub2: true });
  entries["OPS/book.opf"] = entries["OPS/book.opf"]
    .replace("<metadata ", '<metadata xmlns:opf="http://www.idpf.org/2007/opf" ')
    .replace("<dc:title>", '<dc:identifier id="other">Other ID</dc:identifier><dc:title>')
    .replace("</metadata>", '<dc:publisher>  </dc:publisher><dc:publisher>  دار  النشر &amp; Co. </dc:publisher>' +
      '<dc:date opf:event="creation">1998</dc:date><dc:date opf:event="publication">2001-06</dc:date></metadata>');
  const book = await Epub.open(await fixtureBytes(entries), "details");
  t.after(() => book.dispose());
  assert.equal(book.info.identifier, "urn:uuid:cadb1772-2467-48c3-924d-ad712887116c");
  assert.equal(book.info.publisher, "دار النشر & Co.");
  assert.equal(book.info.publicationDate, "2001-06");
  assert.equal(book.info.epubVersion, "2.0");

  entries["OPS/book.opf"] = entries["OPS/book.opf"].replace('opf:event="publication"', 'opf:event="modification"');
  const undated = await Epub.open(await fixtureBytes(entries), "undated");
  t.after(() => undated.dispose());
  assert.equal(undated.info.publicationDate, undefined);
});

test("EPUB 2 reads nested NCX and RTL progression", async (t) => {
  const book = await open(t, { epub2: true, rtl: true });
  assert.equal(book.info.rtl, true);
  assert.deepEqual(book.info.toc[0].children[0].target, { path: paths.first, fragment: "para-18" });
});

test("Repeated spine paths keep their reading order, distinct destinations and render layouts", async (t) => {
  const entries = repeatedSpineEntries({ noToc: true });
  entries["OPS/book.opf"] = entries["OPS/book.opf"].replace('<itemref idref="first"/>',
    '<itemref idref="first" linear="no" properties="rendition:layout-pre-paginated"/><itemref idref="first"/>');
  entries[paths.first] = entries[paths.first].replace("</head>", '<meta name="viewport" content="width=640,height=480"/></head>');
  const epub = await Epub.open(await fixtureBytes(entries), "repeated chapters");
  t.after(() => epub.dispose());

  assert.deepEqual(epub.info.sections.slice(0, 4), [
    { path: paths.first, occurrence: 1, fixed: true, linear: false },
    { path: paths.first, fixed: false, linear: true },
    { path: paths.second, fixed: false, linear: true },
    { path: paths.first, occurrence: 3, fixed: false, linear: true },
  ]);
  assert.deepEqual(epub.info.toc.slice(0, 3).map(({ target }) => target), [
    { path: paths.first }, { path: paths.second }, { path: paths.first, occurrence: 3 },
  ]);
  const first = await epub.chapter(paths.first);
  assert.equal(first.viewport, undefined);
  assert.equal(await epub.chapter(paths.first, 3), first);
  assert.deepEqual((await epub.chapter(paths.first, 1)).viewport, { width: 640, height: 480 });
  assert.equal((await epub.search("定位词")).hits.length, 1);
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

test("Graphic TOC entries use the publisher's label and preserve nested targets", async (t) => {
  const entries = testEntries();
  entries["OPS/nav.xhtml"] = xhtml(`<nav epub:type="toc"><ol>
    <li><span title="Part One"><svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg></span>
      <ol><li><a href="Text/第一章.xhtml#start">Chapter <img src="Art/事务日志.png" alt="One" title="Ignored tooltip"/></a></li></ol>
    </li>
    <li><a href="Text/chapter%202.xhtml#examples"><img src="Art/事务日志.png" title="Chapter Two"/></a></li>
    <li><a href="Art/page.svg"><svg xmlns="http://www.w3.org/2000/svg"><title>Illustrated page</title><desc>Long description</desc><rect width="12" height="8"><title>Legend</title></rect></svg></a></li>
    <li><a href="Text/fixed.xhtml" title="Fixed page"><svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg></a></li>
    </ol></nav>`);
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  assert.deepEqual(book.info.toc, [
    { label: "Part One", target: undefined, children: [
      { label: "Chapter One", target: { path: paths.first, fragment: "start" }, children: [] },
    ] },
    { label: "Chapter Two", target: { path: paths.second, fragment: "examples" }, children: [] },
    { label: "Illustrated page", target: { path: paths.svg, fragment: undefined }, children: [] },
    { label: "Fixed page", target: { path: paths.fixed, fragment: undefined }, children: [] },
  ]);
});

test("EPUB 3 page navigation preserves publisher labels and order and caps the list", async (t) => {
  const entries = testEntries();
  entries["OPS/nav.xhtml"] = xhtml(`<nav epub:type="toc"><ol><li><a href="Text/第一章.xhtml">Contents title</a></li></ol></nav>
    <nav epub:type="page-list" hidden="hidden"><ol>
    <li><a href="missing.xhtml#section">Missing page</a></li>
    <li><a href="https://example.org/print">External page</a></li>
    <li><a href="Text/第一章.xhtml#start">iv</a></li>
    <li><a href="Text/chapter%202.xhtml#examples">iv</a></li>
    ${'<li><a href="Art/page.svg">Plate A</a></li>'.repeat(4_010)}
    </ol></nav>`);
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  assert.equal(book.info.toc[0].label, "Contents title");
  assert.deepEqual(book.info.pages.slice(0, 3), [
    { label: "iv", target: { path: paths.first, fragment: "start" } },
    { label: "iv", target: { path: paths.second, fragment: "examples" } },
    { label: "Plate A", target: { path: paths.svg, fragment: undefined } },
  ]);
  assert.equal(book.info.pages.length, 3_998);
});

test("NCX page navigation is available with either a legacy or EPUB 3 TOC", async (t) => {
  const pageList = `<pageList>
    <pageTarget id="front" type="front"><navLabel><text>i</text></navLabel><content src="Text/第一章.xhtml#start"/></pageTarget>
    <pageTarget id="plate" type="special"><navLabel><text>Plate II</text></navLabel><content src="Art/page.svg"/></pageTarget>
    <pageTarget id="broken" type="normal" value="2"><navLabel><text>2</text></navLabel><content src="missing.xhtml"/></pageTarget>
    </pageList>`;
  for (const epub2 of [true, false]) {
    const entries = testEntries({ epub2 });
    if (!epub2) {
      entries["OPS/book.opf"] = entries["OPS/book.opf"].replace("</manifest>",
        '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/></manifest>');
      entries["OPS/nav.xhtml"] = entries["OPS/nav.xhtml"].replace("事务日志", "EPUB 3 Title");
    }
    entries["OPS/toc.ncx"] = entries["OPS/toc.ncx"].replace("</ncx>", `${pageList}</ncx>`);
    const book = await Epub.open(await fixtureBytes(entries), "fixture");
    t.after(() => book.dispose());
    assert.equal(book.info.toc[0].label, epub2 ? "事务日志" : "EPUB 3 Title");
    assert.deepEqual(book.info.pages, [
      { label: "i", target: { path: paths.first, fragment: "start" } },
      { label: "Plate II", target: { path: paths.svg, fragment: undefined } },
    ]);
  }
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

test("Closing a file-backed book safely settles queued chapter reads and a cancelled search", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "spine-core-close-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "pending.epub");
  const body = "<p>Recovery checkpoint.</p>".repeat(30_000);
  const entries = testEntries({ extra: body });
  entries[paths.second] = entries[paths.second].replace("</body>", body + "</body>");
  await writeFixture(file, entries, { stored: true });
  const book = await Epub.open(file, "pending");
  t.after(() => book.dispose());

  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const read = fs.read;
  let held = false;
  t.mock.method(fs, "read", function (...args) {
    if (!held && args[3] > 4096) {
      held = true;
      started.resolve();
      void release.promise.then(() => read.apply(this, args));
      return;
    }
    return read.apply(this, args);
  });
  const controller = new AbortController();
  const settled = Promise.allSettled([
    book.chapter(paths.first),
    book.chapter(paths.second),
    book.search("Recovery", controller.signal),
  ]);
  try {
    await started.promise;
    controller.abort();
    book.dispose();
  } finally {
    release.resolve();
  }
  const [first, second, search] = await settled;
  for (const chapter of [first, second]) {
    assert.equal(chapter.status, "rejected");
    assert.equal(chapter.reason.code, "chapter");
  }
  assert.deepEqual(search, { status: "fulfilled", value: { hits: [], truncated: false, skipped: 0 } });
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

test("MathML fences preserve grouping, separators and searchable notation", async (t) => {
  const book = await open(t, { extra: `<math xmlns="http://www.w3.org/1998/Math/MathML">
    <mfenced id="interval" open="[" separators=" ; 🞄 ">
      <mn>1</mn><mn>2</mn><mn>3</mn><mfenced><mn>4</mn><mn>5</mn></mfenced>
    </mfenced></math>
    <math xmlns="http://www.w3.org/1998/Math/MathML"><mfenced open="" close="" separators=""><mn>67</mn><mn>89</mn></mfenced></math>
    <math xmlns="http://www.w3.org/1998/Math/MathML"><mfenced/></math>` });
  const { markup } = await book.chapter(paths.first);
  assert.ok(markup.includes('<mrow id="interval"><mo fence="true">[</mo><mrow><mn>1</mn><mo separator="true">;</mo>'));
  assert.ok(markup.includes('<mrow><mo fence="true">(</mo><mo fence="true">)</mo></mrow>'));
  assert.equal((await book.search("[1;2🞄3🞄(4,5))")).hits.length, 1);
  assert.equal((await book.search("6789")).hits.length, 1);
});

test("XML shorthand in declared XHTML preserves chapter contents, search anchors and navigation", async (t) => {
  const entries = testEntries();
  const path = "OPS/Text/chapter-data";
  entries["OPS/book.opf"] = entries["OPS/book.opf"].replace("Text/%E7%AC%AC%E4%B8%80%E7%AB%A0.xhtml", "Text/chapter-data");
  delete entries[paths.first];
  entries[path] = xhtml('<p id="before">First paragraph</p><div id="empty" title="x > y"/>' +
    '<p id="visible"><span id="point"/>Visible after shorthand</p>', "<style/>");
  entries["OPS/nav.xhtml"] = xhtml('<nav epub:type="toc"><ol><li><a href="Text/chapter-data#visible">Chapter label</a></li></ol></nav>', "<style/>");
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  assert.deepEqual(book.info.toc[0], { label: "Chapter label", target: { path, fragment: "visible" }, children: [] });
  const chapter = await book.chapter(path);
  assert.match(chapter.markup, /id="before" data-spine-block="1">First paragraph/);
  assert.match(chapter.markup, /<div id="empty" title="x &gt; y" data-spine-block="2"><\/div>/);
  assert.match(chapter.markup, /id="visible" data-spine-block="3"><span id="point"><\/span>Visible after shorthand/);
  assert.deepEqual((await book.search("Visible after shorthand")).hits, [{
    path, block: 3, excerpt: "Visible after shorthand", matchStart: 0, matchLength: "Visible after shorthand".length,
  }]);
});

test("HTML and malformed XHTML retain the forgiving chapter parser", async (t) => {
  const html = testEntries();
  html["OPS/book.opf"] = html["OPS/book.opf"].replace('id="first" href="Text/%E7%AC%AC%E4%B8%80%E7%AB%A0.xhtml" media-type="application/xhtml+xml"',
    'id="first" href="Text/%E7%AC%AC%E4%B8%80%E7%AB%A0.xhtml" media-type="text/html"');
  html[paths.first] = xhtml('<p><span id="open"/>HTML text</p>');
  const htmlBook = await Epub.open(await fixtureBytes(html), "fixture");
  t.after(() => htmlBook.dispose());
  assert.match((await htmlBook.chapter(paths.first)).markup, /<span id="open">HTML text<\/span>/);

  const malformed = testEntries();
  malformed[paths.first] = xhtml('<p><span id="open"/><b>Recovered text</p>');
  const malformedBook = await Epub.open(await fixtureBytes(malformed), "fixture");
  t.after(() => malformedBook.dispose());
  assert.match((await malformedBook.chapter(paths.first)).markup, /<span id="open"><b>Recovered text<\/b><\/span>/);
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

test("SVG keeps accessible descriptions and rewrites local and external links", async (t) => {
  const entries = testEntries({ extra: '<svg xmlns="http://www.w3.org/2000/svg" aria-labelledby="chart-title"><title id="chart-title">Inline chart</title><text>Visible label</text></svg>' });
  entries[paths.svg] = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 420 300">
    <title>Map overview</title><desc>Map description</desc>
    <a id="local" xlink:href="../Text/chapter%202.xhtml#examples"><title>Read examples</title><rect width="1" height="1"/></a>
    <a id="external" href="https://example.org/map" xlink:href="../Text/fixed.xhtml" aria-label="External map"><circle r="1"/></a>
    <a id="legacy" xlink:href="#local" xlink:title="Back to examples"><circle r="1"/></a>
    <a id="unsafe" href="javascript:invalid()" xlink:href="#local"><title>Inactive</title><text>Blocked link</text></a>
    </svg>`;
  const book = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => book.dispose());
  const svg = await book.chapter(paths.svg);
  assert.match(svg.markup, /<title>Map overview<\/title><desc>Map description<\/desc>/);
  assert.match(svg.markup, /<a id="local" href="#" data-spine-path="OPS\/Text\/chapter 2.xhtml" data-spine-fragment="examples"><title>Read examples<\/title><rect/);
  assert.match(svg.markup, /<a id="external" aria-label="External map" href="#" data-spine-external="https:\/\/example\.org\/map"><circle/);
  assert.match(svg.markup, /<a id="legacy" xlink:title="Back to examples" href="#" data-spine-path="OPS\/Art\/page.svg" data-spine-fragment="local">/);
  assert.match(svg.markup, /<a id="unsafe"><title>Inactive<\/title><text>Blocked link<\/text><\/a>/);
  assert.doesNotMatch(svg.markup, /xlink:href|javascript:/);
  const chapter = await book.chapter(paths.first);
  assert.match(chapter.markup, /aria-labelledby="chart-title"[^>]*><title id="chart-title">Inline chart<\/title>/);
  assert.doesNotMatch(chapter.markup, /Book chapter/);
  assert.equal((await book.search("Visible label")).hits.length, 1);
  assert.equal((await book.search("Inline chart")).hits.length, 0);
  assert.equal((await book.search("Map description")).hits.length, 0);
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
  const cancelled = new AbortController();
  const pending = capped.search("重复", cancelled.signal);
  cancelled.abort();
  assert.deepEqual(await pending, { hits: [], truncated: false, skipped: 0 });
  const streamed = [];
  const limited = await capped.search("重复", undefined, (batch) => streamed.push(...batch));
  assert.equal(limited.hits.length, 100);
  assert.equal(limited.truncated, true);
  assert.deepEqual(streamed, limited.hits);
});

test("Search separates nested blocks and resolves loose text to a rendered anchor", async (t) => {
  const book = await open(t, { extra: "<div>Alpha<p>Spine separates passages</p>Omega</div>Loose <em>ending after a line<br/>break</em>" });
  assert.equal((await book.search("AlphaOmega")).hits.length, 0);
  const { hits } = await book.search("Loose ending after a line break");
  assert.equal(hits.length, 1);
  assert.match((await book.chapter(paths.first)).markup, new RegExp('<span data-spine-block="' + hits[0].block + '">Loose '));
});

test("Search ignores discretionary soft hyphens and matches literal hard hyphens", async (t) => {
  const book = await open(t, { extra: '<p id="hyphens">Inter&shy;<em>operability</em> and re-entry.</p>' });
  const { hits } = await book.search("interoperability");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].excerpt, "Interoperability and re-entry.");
  assert.match((await book.chapter(paths.first)).markup, new RegExp(`id="hyphens" data-spine-block="${hits[0].block}">Inter\u00ad<em>operability`));
  assert.deepEqual((await book.search("inter\u00adoperability")).hits, hits);
  assert.equal((await book.search("re-entry")).hits.length, 1);
  assert.equal((await book.search("reentry")).hits.length, 0);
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

test("IDPF obfuscation accepts an extensionless SFNT font declared in the manifest", async (t) => {
  const entries = testEntries({ encryption: "http://www.idpf.org/2008/embedding" });
  entries["OPS/book.opf"] = entries["OPS/book.opf"].replace('Fonts/fixture.woff2" media-type="font/woff2"', 'Fonts/custom" media-type="application/font-sfnt"');
  entries["META-INF/encryption.xml"] = entries["META-INF/encryption.xml"].replace("Fonts/fixture.woff2", "Fonts/custom");
  entries["OPS/Styles/colors.css"] = entries["OPS/Styles/colors.css"].replace("Fonts/fixture.woff2", "Fonts/custom").replace('format("woff2")', 'format("opentype")');
  delete entries["OPS/Fonts/fixture.woff2"];
  const font = Buffer.from("OTTOtest-font-payload");
  const scrambled = Buffer.from(font);
  const key = createHash("sha1").update("urn:uuid:cadb1772-2467-48c3-924d-ad712887116c").digest();
  for (let i = 0; i < scrambled.length; i++) scrambled[i] ^= key[i % key.length];
  entries["OPS/Fonts/custom"] = scrambled;
  const readable = await Epub.open(await fixtureBytes(entries), "fixture");
  t.after(() => readable.dispose());
  const chapter = await readable.chapter(paths.first);
  const index = chapter.assets.findIndex(({ mime }) => mime === "application/font-sfnt");
  assert.ok(index >= 0);
  assert.ok(chapter.styles.includes(`url(spine-book-asset:${index};)`));
  assert.deepEqual(Buffer.from(chapter.assets[index].bytes), font);
});

test("Corrupt ZIP and missing OPF have actionable errors", async () => {
  await assert.rejects(Epub.open(Buffer.from("not a zip"), "book"), { code: "invalidBook" });
  const entries = testEntries();
  delete entries["OPS/book.opf"];
  await assert.rejects(Epub.open(await fixtureBytes(entries), "book"), { code: "missingPackage" });
  entries["OPS/book.opf"] = "<package><unclosed></package>";
  await assert.rejects(Epub.open(await fixtureBytes(entries), "book"), { code: "invalidBook" });
});

test("File-backed EPUBs open at the 1024 MiB archive limit and reject a larger file", async (t) => {
  const archiveSizeLimit = 1024 ** 3;
  const directory = await mkdtemp(join(tmpdir(), "spine-limit-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "large.epub");
  const fixture = await fixtureBytes(testEntries());
  const endRecordOffset = fixture.length - 22;
  assert.equal(fixture.readUInt32LE(endRecordOffset), 0x06054b50);
  const directoryOffsetField = endRecordOffset + 16;
  const originalDirectoryOffset = fixture.readUInt32LE(directoryOffsetField);
  const directoryLength = fixture.length - originalDirectoryOffset;
  const sparseDirectoryOffset = archiveSizeLimit - directoryLength;
  fixture.writeUInt32LE(sparseDirectoryOffset, directoryOffsetField);

  // Move the central directory to the end of a sparse file without padding the ZIP entries.
  const handle = await openFile(file, "w");
  try {
    await handle.write(fixture, 0, originalDirectoryOffset, 0);
    await handle.write(fixture, originalDirectoryOffset, directoryLength, sparseDirectoryOffset);
  } finally {
    await handle.close();
  }
  const readable = await Epub.open(file, "book");
  try {
    assert.equal(readable.info.title, "数据库读本");
    assert.match((await readable.chapter(paths.second)).markup, /从 WAL 到恢复/);
  } finally {
    readable.dispose();
  }

  await truncate(file, archiveSizeLimit + 1);
  await assert.rejects(Epub.open(file, "book"), { code: "archiveLimit" });
});

test("Buffered EPUBs reject files above their 160 MiB memory limit", async () => {
  assert.equal(maxBufferedFileSize, 160 * 1024 ** 2);
  const oversized = new Uint8Array(maxBufferedFileSize + 1);
  await assert.rejects(Epub.open(oversized, "book"), { code: "archiveLimit" });
});

test("Search limits do not split a supplementary character at the end of a selection", () => {
  assert.equal(searchPrefix("文".repeat(119) + "𠮷"), "文".repeat(119));
  assert.equal(searchPrefix("文".repeat(118) + "𠮷"), "文".repeat(118) + "𠮷");
});

test("Chapter byte, nesting and node limits leave other chapters readable", async (t) => {
  const entries = testEntries();
  entries[paths.first] = Buffer.alloc(3 * 1024 ** 2 + 1, 32);
  entries[paths.second] = xhtml("<br/>".repeat(60_001));
  entries[paths.notes] = xhtml("<div>".repeat(105) + "Hidden at depth" + "</div>".repeat(105));
  const book = await Epub.open(await fixtureBytes(entries), "large chapters");
  t.after(() => book.dispose());
  await assert.rejects(book.chapter(paths.first), { code: "chapterLimit" });
  await assert.rejects(book.chapter(paths.second), { code: "chapterLimit" });
  await assert.rejects(book.chapter(paths.notes), { code: "chapterLimit" });
  assert.match((await book.chapter(paths.fixed)).markup, /固定版式/);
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

test("An image-only chapter indexes 541 scans without spending its inline asset budget", async (t) => {
  const entries = scanEntries();
  const book = await Epub.open(await fixtureBytes(entries), "Scans");
  t.after(() => book.dispose());
  const chapter = await book.chapter(paths.first);
  assert.equal(chapter.scanCount, 541);
  assert.equal(chapter.assets.length, 0);
  assert.equal(chapter.omittedImages, 0);
  assert.doesNotMatch(chapter.markup, /scan-1.png|data-book-|\ssrc=/);
  assert.match(chapter.markup, /id="page-541"/);
  for (const index of [0, 42, 43, 511, 512, 540]) {
    const asset = await book.image(paths.first, index);
    assert.equal(asset.mime, "image/png");
    assert.deepEqual(Buffer.from(asset.bytes), entries["OPS/Art/scan-" + (index + 1) + ".png"]);
  }
  for (const index of [-1, 541, 1.2, "1"]) assert.equal(await book.image(paths.first, index), undefined);
  assert.equal(await book.image(paths.second, 0), undefined);
  await assert.rejects(book.image("OPS/book.opf", 0), { code: "chapter" });
});

test("Mixed text, remote artwork, and images with no stable layout stay in the regular renderer", async (t) => {
  for (const [from, to] of [['id="start">', 'id="start">Caption'], ['../Art/scan-2.png', 'https://example.invalid/a.png'],
    ['height="3040"', 'height="auto"'], ['src="../Art/scan-1.png"', 'srcset="../Art/scan-1.png 2x"']]) {
    const entries = scanEntries(3);
    entries[paths.first] = entries[paths.first].replace(from, to);
    const book = await Epub.open(await fixtureBytes(entries), "Images");
    t.after(() => book.dispose());
    const chapter = await book.chapter(paths.first);
    assert.equal(chapter.scanCount, undefined);
    assert.ok(chapter.assets.length >= 2);
    assert.doesNotMatch(chapter.markup, /https:\/\/example.invalid/);
  }
});

test("A failed page read keeps the remaining scans available and the per-image limit intact", async (t) => {
  const entries = scanEntries(3);
  entries["OPS/Art/scan-1.png"] = Buffer.alloc(12 * 1024 * 1024 + 1);
  delete entries["OPS/Art/scan-2.png"];
  const book = await Epub.open(await fixtureBytes(entries), "Bad scan");
  t.after(() => book.dispose());
  await assert.rejects(book.image(paths.first, 0), { code: "archiveLimit" });
  await assert.rejects(book.image(paths.first, 1), { code: "invalidBook" });
  assert.ok((await book.image(paths.first, 2)).bytes.length);
});
