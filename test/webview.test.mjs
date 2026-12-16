import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { Epub } from "../dist/test/epub/index.mjs";
import { viewHtml } from "../dist/test/webview/html.mjs";
import { scanEntries, fixtureBytes, illustration, paths, repeatedSpineEntries, testEntries, xhtml } from "./fixtures.mjs";

let browser, server, origin, book, contrastBook;
const css = await readFile(new URL("../media/reader.css", import.meta.url));
const reader = await readFile(new URL("../dist/reader.js", import.meta.url));

before(async () => {
  const fixture = testEntries({
    extra: '<p id="broken-figure"><img src="../Art/unknown.png" alt="Missing chart"/></p>' +
      '<p id="literal-asset-token" title="spine-book-asset:0;">spine-book-asset:0;</p>' +
      '<picture id="responsive"><source srcset="../Art/事务日志.png 1x, data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7 2x" media="(min-width: 620px)"/><img src="../Art/unknown.png" alt="Responsive chart"/></picture>' +
      '<p><img src="https://example.invalid/illustration.png" alt="Remote chart"/></p>' +
      '<script>document.body.setAttribute("data-script-ran", "true");</script>' +
      '<p><a href="#inline-note">行内脚注</a> <a epub:type="noteref" href="notes.xhtml#missing">缺失脚注</a></p>' +
      '<p><a epub:type="noteref" href="notes.xhtml#image-note">图像脚注</a></p>' +
      '<p><a href="#para-18">返回日志细节</a></p>' +
      '<p><a href="#nested-answer">Open derivation</a></p>' +
      '<details id="derivation"><summary>Derivation</summary><details id="steps"><summary>Steps</summary>' +
      '<p id="nested-answer">The nested derivation uses a checkpoint.</p></details></details>' +
      '<aside id="inline-note" role="doc-footnote" aria-hidden="true" style="display:none!important"><p>本章脚注内容。</p></aside>' +
      '<p id="inline-match">Before <em>Cafe</em><b>\u0301</b>&#xa0;  transac\u00ad<a href="#intro">tion</a>. <mark>Publisher mark</mark>. CAFÉ TRANSACTION again.</p>' +
      '<section id="loose-match">Unwrapped <em>signal</em> tail.</section>' +
      '<div id="nested-match">Before the section.<p>Nested paragraph.</p>Afterward<br/><i>nested phrase</i>.</div>' +
      '<pre id="code-match">' + 'previous output\n'.repeat(60) + 'x'.repeat(200) + ' <span id="exact-code-word">exact code match</span>' + '\nlater output'.repeat(10) + '</pre>' +
      '<div id="closed-match"><details><summary>Expandable example </summary>unseen ranged words</details></div>' +
      '<div style="display:none">' + '<p>Publisher-hidden material.</p>'.repeat(96) + '</div>',
  });
  fixture[paths.notes] = fixture[paths.notes].replace("</body>",
    '<img id="image-note" src="../Art/事务日志.png" alt="図の注釈"/></body>');
  book = await Epub.open(await fixtureBytes(fixture), "fixture");
  const contrast = testEntries();
  contrast[paths.first] = contrast[paths.first].replace('<p class="caption"',
    '<div id="dim-book-section" style="opacity:.4!important"><section id="dim-summary">' +
    '<p id="dim-copy" style="color:#333!important">重要：读取事务日志并检查恢复点。</p>' +
    '<svg id="dim-svg" xmlns="http://www.w3.org/2000/svg" width="60" height="30" viewBox="0 0 60 30" style="opacity:.75">' +
    '<rect width="60" height="30" fill="#126958"/></svg></section></div>' +
    '<div id="dim-image-wrapper" style="opacity:.35"><img id="dim-image" src="../Art/事务日志.png" width="64"/></div>' +
    '<p id="transparent-decoration" style="opacity:0">Transparent publisher decoration</p>' +
    '<p><span id="sample-sc">恢复</span> <span id="sample-tc" lang="zh-Hant-TW">復原</span> ' +
    '<span id="sample-hk" lang="zh-HK">復原</span> <span id="sample-ja" lang="ja">復旧</span> ' +
    '<span id="sample-ko" lang="ko">복구</span> <span id="sample-en" lang="en">Recovery</span></p>' +
    '<pre><code><span id="sample-code">git diff --stat</span></code></pre>' +
    '<p class="caption"');
  contrast["OPS/Styles/main.css"] += '#dim-summary {opacity:.5!important}';
  contrast[paths.fixed] = contrast[paths.fixed]
    .replace("top:80px", "top:80px;opacity:.3;color:#263331")
    .replace("</head>", "<style>body {background-color:#245b56;color:#e8e4cc}</style></head>");
  contrastBook = await Epub.open(await fixtureBytes(contrast), "contrast-fixture");
  server = createServer((req, res) => {
    if (req.url === "/reader.js") {
      res.setHeader("Content-Type", "text/javascript; charset=utf-8");
      res.end(reader);
    } else if (req.url === "/reader.css") {
      res.setHeader("Content-Type", "text/css; charset=utf-8");
      res.end(css);
    } else {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(viewHtml({ source: origin, css: "/reader.css", js: "/reader.js", language: req.url === "/zh" ? "zh-CN" : "en" }));
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
});

after(async () => {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
  book?.dispose();
  contrastBook?.dispose();
});

async function browserReader(t, options = {}) {
  const currentBook = options.book ?? book;
  const page = await (options.browser ?? browser).newPage({ viewport: options.viewport ?? { width: 1160, height: 800 } });
  page.setDefaultTimeout(7000);
  t.after(() => page.close());
  const state = { messages: [], errors: [], requests: [], position: options.position, preferences: options.preferences, bookmarks: [] };
  page.on("pageerror", (error) => state.errors.push(error.message));
  page.on("request", (request) => state.requests.push(request.url()));
  await page.exposeBinding("spineHostAction", async (_, message) => {
    state.messages.push(message);
    let response;
    if (message.type === "ready") {
      response = options.error ? { type: "error", code: options.error } : {
        type: "book", book: options.bookInfo ?? currentBook.info, position: state.position, preferences: state.preferences, bookmarks: state.bookmarks, initial: options.initial,
      };
    } else if (message.type === "prefetchChapter" && options.prefetch) {
      const chapter = await currentBook.chapter(message.path, message.occurrence);
      response = {
        ...message, type: "prefetchedChapter",
        chapter: { ...chapter, assets: chapter.assets.map(({ mime, bytes }) => ({ mime, bytes: [...bytes] })) },
      };
    } else if (message.type === "chapter" && options.chapterFailures?.delete(message.path)) {
      response = { type: "error", code: options.chapterError ?? "chapter", id: message.id };
    } else if (message.type === "chapter" || message.type === "footnote") {
      const delay = message.type === "footnote" ? options.noteDelay : message.path === paths.second && options.delay;
      if (delay) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      const chapter = await currentBook.chapter(message.path, message.occurrence);
      response = { type: message.type, id: message.id, chapter: { ...chapter, assets: chapter.assets.map(({ mime, bytes }) => ({ mime, bytes: [...bytes] })) } };
    } else if (message.type === "image") {
      if (options.holdScan?.index === message.index) await options.holdScan.release;
      const asset = !options.scanFailures?.delete(message.index) &&
        await currentBook.image(message.path, message.index, message.occurrence);
      response = { type: "image", id: message.id, asset: asset && { mime: asset.mime, bytes: [...asset.bytes] } };
    } else if (message.type === "copyBlock" || message.type === "copyExcerpt") {
      if (options.holdCopy) await options.holdCopy;
      response = { type: "textCopied", success: !options.failCopy, id: message.id };
    } else if (message.type === "saveBookmark") {
      const existing = state.bookmarks.some((entry) => entry.position.path === message.position.path &&
        entry.position.block === message.position.block && entry.position.occurrence === message.position.occurrence &&
        (!message.excerpt ? !entry.excerpt : entry.label === message.label && entry.excerpt?.range?.start === message.excerpt.range?.start));
      if (!existing) state.bookmarks.unshift({ id: crypto.randomUUID(), position: message.position, label: message.label, ...(message.excerpt ? { excerpt: message.excerpt } : {}) });
      response = { type: "bookmarks", bookmarks: state.bookmarks, id: message.id, status: existing ? "existing" : "saved" };
    } else if (message.type === "removeBookmark") {
      state.bookmarks = state.bookmarks.filter((entry) => entry.id !== message.id);
      response = { type: "bookmarks", bookmarks: state.bookmarks, status: "removed" };
    } else if (message.type === "position") {
      state.position = message.value;
    } else if (message.type === "preferences") {
      state.preferences = message.value;
    } else if (message.type === "context") {
      if (options.contextDelay) await options.contextDelay;
      const batches = [];
      const skipped = await currentBook.context(message, new AbortController().signal, hits => {
        batches.push(page.evaluate(data => window.postMessage(data, "*"), { type: "contextHits", id: message.id, hits }));
      });
      await Promise.all(batches);
      response = { type: "contextDone", id: message.id, skipped };
    } else if (message.type === "search") {
      const batches = [];
      const { truncated, skipped } = await currentBook.search(message.query, undefined, (hits) => {
        batches.push(page.evaluate((data) => window.postMessage(data, "*"), { type: "searchHits", id: message.id, hits }));
      });
      await Promise.all(batches);
      if (options.searchCompletion) await options.searchCompletion;
      response = { type: "search", id: message.id, truncated, skipped };
    }
    if (response && !page.isClosed()) await page.evaluate((data) => window.postMessage(data, "*"), response);
  });
  await page.addInitScript(({ savedSidebar, prefetch }) => {
    if (prefetch) window.addEventListener("message", ({ data }) => {
      if (data.type === "prefetchedChapter") document.documentElement.dataset.prefetched = data.path;
    });
    window.acquireVsCodeApi = () => {
      return {
        getState: () => JSON.parse(sessionStorage.getItem("spine-test-state")) ??
          (savedSidebar ? { sidebar: savedSidebar } : undefined),
        setState: (value) => sessionStorage.setItem("spine-test-state", JSON.stringify(value)),
        postMessage: (message) => { void window.spineHostAction(message).catch(() => {}); },
      };
    };
  }, { savedSidebar: options.savedSidebar, prefetch: options.prefetch });
  await page.goto(origin + (options.chinese ? "/zh" : "/en"));
  const text = page.frameLocator("#chapter");
  if (!options.error) {
    await text.locator("#start").waitFor({ state: "visible" });
  }
  return { page, text, state };
}

test("Renders Chinese text, inline math, embedded image and publisher CSS", async (t) => {
  const { page, text, state } = await browserReader(t, { chinese: true, preferences: { font: "book" } });
  assert.equal(await page.locator("#book-title").innerText(), "数据库读本");
  assert.equal(await page.locator("#contents-button").innerText(), "目录");
  await text.locator("#local-image").evaluate((image) => image.decode());
  assert.equal(await text.locator("#local-image").evaluate((image) => image.naturalWidth), 480);
  assert.equal(await text.locator("#literal-asset-token").innerText(), "spine-book-asset:0;");
  assert.equal(await text.locator("#literal-asset-token").getAttribute("title"), "spine-book-asset:0;");
  assert.equal(await text.locator("math").count(), 1);
  const variable = await text.locator("math mi").evaluate((element) => ({
    text: element.textContent, transform: getComputedStyle(element).textTransform, style: getComputedStyle(element).fontStyle,
  }));
  assert.deepEqual(variable, { text: "n", transform: "none", style: "italic" });
  assert.equal(await text.locator("ruby rt").innerText(), "yí zhì xìng");
  assert.equal(await text.locator("#intro").evaluate((node) => getComputedStyle(node).fontStyle), "italic");
  assert.match(await text.locator("body").evaluate((node) => getComputedStyle(node).fontFamily), /^Georgia/);
  const authoredSpacing = await text.locator("body").evaluate((node) => {
    const style = getComputedStyle(node);
    return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
  });
  assert.ok(Math.abs(authoredSpacing - 1.8) < 0.001);
  assert.equal(await text.locator("#broken-figure").innerText(), "插图无法加载 · Missing chart");
  assert.equal(await text.locator("body").getAttribute("data-script-ran"), null);
  assert.equal(state.requests.some((url) => url.startsWith("https://example.invalid")), false);
  assert.deepEqual(state.errors, []);
  if (process.env.SPINE_UI_CAPTURE) await page.screenshot({ path: process.env.SPINE_UI_CAPTURE });
});

test("EPUB title and author directions follow their metadata without changing page order", async (t) => {
  const entries = testEntries();
  entries["OPS/book.opf"] = entries["OPS/book.opf"]
    .replace("<package ", '<package dir="rtl" ')
    .replace(/<dc:title>[^<]+<\/dc:title>/, "<dc:title>CSS: مغامرة جديدة!</dc:title>")
    .replace("<dc:creator>Spine Test Library</dc:creator>",
      '<dc:creator dir="ltr">Spine Test Library</dc:creator><dc:creator>CSS: مؤلف!</dc:creator>');
  const metadata = await Epub.open(await fixtureBytes(entries), "bidi metadata");
  t.after(() => metadata.dispose());
  const { page } = await browserReader(t, { book: metadata });
  const title = page.locator("#book-title");
  assert.equal(await title.innerText(), "CSS: مغامرة جديدة!");
  assert.equal(await title.evaluate((element) => getComputedStyle(element).direction), "rtl");
  assert.deepEqual(await page.locator("#book-author bdi").evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).direction)), ["ltr", "rtl"]);
  assert.equal(metadata.info.rtl, false);
});

test("Reading themes restore publisher text fills and remove gradients behind prose", async (t) => {
  const entries = testEntries({
    extra: '<section id="paper"><p><span id="ink" style="-webkit-text-fill-color:#171717!important">Recovery</span> ' +
      '<a id="paper-link" href="#start"><strong>Read again</strong></a></p></section>' +
      '<figure id="plate" style="background:linear-gradient(red,blue)"><img src="../Art/事务日志.png" alt="Diagram"/></figure>' +
      '<div id="badge" role="img" aria-label="Stop" style="background:radial-gradient(red,maroon)">' +
      '<span id="badge-label" style="-webkit-text-fill-color:white">STOP</span></div>' +
      '<div id="layered"><p>Illustrated chapter</p></div>',
  });
  entries["OPS/Styles/main.css"] +=
    '@layer book { #paper { background: -webkit-linear-gradient(white,white) !important }' +
    '#paper-link { -webkit-text-fill-color:transparent !important } }' +
    '#layered { background-image:linear-gradient(white,white),url("../Art/事务日志.png") }';
  entries[paths.fixed] = entries[paths.fixed].replace("top:80px",
    "top:80px;-webkit-text-fill-color:#171717;background:linear-gradient(white,white)");
  const publication = await Epub.open(await fixtureBytes(entries), "publisher-ink");
  t.after(() => publication.dispose());
  const { page, text } = await browserReader(t, { preferences: { font: "book" }, book: publication });
  const styles = () => text.locator("#paper").evaluate((paper) => {
    const style = (id) => getComputedStyle(document.getElementById(id));
    return {
      paper: getComputedStyle(paper).backgroundImage,
      text: style("ink").webkitTextFillColor, ink: style("ink").color,
      linkText: getComputedStyle(document.querySelector("#paper-link strong")).webkitTextFillColor, link: style("paper-link").color,
      plate: style("plate").backgroundImage, layers: style("layered").backgroundImage,
      badge: style("badge").backgroundImage, badgeText: style("badge-label").webkitTextFillColor,
    };
  });
  await page.locator("#appearance-button").click();
  const original = await styles();
  assert.match(original.paper, /gradient/);
  assert.equal(original.text, "rgb(23, 23, 23)");
  assert.equal(original.linkText, "rgba(0, 0, 0, 0)");
  assert.match(original.plate, /gradient/);
  assert.match(original.layers, /gradient.*url\("blob:/);
  for (const theme of ["light", "sepia", "dark", "auto"]) {
    if (theme === "auto") await page.evaluate(() => {
      document.documentElement.style.setProperty("--vscode-editor-foreground", "#ddd");
      document.documentElement.style.setProperty("--vscode-editor-background", "#222");
      document.body.classList.add("vscode-dark");
    });
    await page.locator(`#theme [data-theme="${theme}"]`).click();
    await text.locator("html[data-spine-contrast]").waitFor({ state: "attached" });
    const actual = await styles();
    assert.equal(actual.text, actual.ink);
    assert.equal(actual.linkText, actual.link);
    assert.equal(actual.paper, "none");
    assert.equal(actual.layers, "none, " + original.layers.slice(original.layers.indexOf('url("blob:')));
    assert.equal(actual.plate, original.plate);
    assert.equal(actual.badge, original.badge);
    assert.equal(actual.badgeText, original.badgeText);
  }
  await page.evaluate(() => {
    document.documentElement.style.removeProperty("--vscode-editor-foreground");
    document.documentElement.style.removeProperty("--vscode-editor-background");
    document.body.classList.remove("vscode-dark");
  });
  await text.locator("html:not([data-spine-contrast])").waitFor({ state: "attached" });
  assert.deepEqual(await styles(), original);
  await page.locator('#theme [data-theme="dark"]').click();
  await page.locator("#appearance-button").click();
  await page.locator("#next").click();
  await text.locator("#examples").waitFor({ state: "visible" });
  await page.locator("#next").click();
  const fixed = await text.locator("#fixed-heading").evaluate((node) => {
    const style = getComputedStyle(node);
    return [style.webkitTextFillColor, style.backgroundImage];
  });
  assert.equal(fixed[0], original.text);
  assert.match(fixed[1], /gradient/);
});

test("VS Code high contrast restores dimmed text and preserves book artwork and fixed pages", async (t) => {
  const { page, text } = await browserReader(t, { preferences: { font: "book" }, book: contrastBook });
  const appearance = () => text.locator("#dim-copy").evaluate((node) => {
    const style = (id) => getComputedStyle(node.ownerDocument.getElementById(id));
    const outer = style("dim-book-section").opacity;
    const inner = style("dim-summary").opacity;
    return {
      color: getComputedStyle(node).color,
      textOpacity: Number(outer) * Number(inner),
      svgOpacity: Number(outer) * Number(inner) * Number(style("dim-svg").opacity),
      svgFill: getComputedStyle(node.ownerDocument.querySelector("#dim-svg rect")).fill,
      imageOpacity: Number(style("dim-image-wrapper").opacity) * Number(style("dim-image").opacity),
      transparent: style("transparent-decoration").opacity,
    };
  });
  const selectVSCodeTheme = (theme) => page.evaluate(({ name, dark }) => {
    document.documentElement.style.setProperty("--vscode-editor-foreground", dark ? "#fff" : "#000");
    document.documentElement.style.setProperty("--vscode-editor-background", dark ? "#000" : "#fff");
    document.body.classList.remove("vscode-high-contrast", "vscode-high-contrast-light", "vscode-light");
    document.body.classList.add(name);
    if (name === "vscode-high-contrast-light") document.body.classList.add("vscode-high-contrast");
    document.documentElement.style.setProperty("--vscode-contrastBorder", dark ? "#6fc3df" : "#0f4a85");
  }, { name: theme, dark: theme === "vscode-high-contrast" });

  const original = await appearance();
  assert.equal(original.textOpacity, .2);
  assert.equal(original.color, "rgb(51, 51, 51)");

  for (const [hostTheme, color] of [["vscode-high-contrast", "rgb(255, 255, 255)"], ["vscode-high-contrast-light", "rgb(0, 0, 0)"]]) {
    await selectVSCodeTheme(hostTheme);
    await text.locator("html[data-spine-contrast]").waitFor({ state: "attached" });
    const actual = await appearance();
    assert.equal(actual.textOpacity, 1);
    assert.equal(actual.color, color);
    const dark = hostTheme === "vscode-high-contrast";
    const rule = dark ? "rgb(111, 195, 223)" : "rgb(15, 74, 133)";
    assert.equal(await text.locator("html").evaluate((node) => getComputedStyle(node).colorScheme), dark ? "dark" : "light");
    assert.equal(await text.locator("#wide-code").evaluate((node) => getComputedStyle(node).borderLeftColor), rule);
    assert.equal(await page.locator("#theme").evaluate((node) => getComputedStyle(node).borderLeftColor), rule);
    assert.ok(Math.abs(actual.svgOpacity - original.svgOpacity) < .001);
    assert.equal(actual.svgFill, original.svgFill);
    assert.equal(actual.imageOpacity, original.imageOpacity);
    assert.equal(actual.transparent, "0");
  }

  await selectVSCodeTheme("vscode-light");
  await text.locator("html[data-spine-contrast]").waitFor({ state: "detached" });
  assert.deepEqual(await appearance(), original);

  await selectVSCodeTheme("vscode-high-contrast");
  await page.locator("#next").click();
  await text.locator("#examples").waitFor({ state: "visible" });
  await page.locator("#next").click();
  assert.deepEqual(await text.locator("#fixed-heading").evaluate((node) => {
    const { color, opacity } = getComputedStyle(node);
    return { color, opacity };
  }), { color: "rgb(38, 51, 49)", opacity: "0.3" });
  for (const hostTheme of ["vscode-high-contrast", "vscode-high-contrast-light"]) {
    await selectVSCodeTheme(hostTheme);
    assert.deepEqual(await text.locator("body").evaluate((node) => {
      const { backgroundColor, color } = getComputedStyle(node);
      return [backgroundColor, color];
    }), ["rgb(36, 91, 86)", "rgb(232, 228, 204)"]);
  }
});

test("Fixed pages keep the publisher's root canvas and ink inside the page bounds", async (t) => {
  const entries = testEntries();
  entries[paths.fixed] = entries[paths.fixed]
    .replace("</head>", "<style>html { background-color:#132d48; color:white }</style></head>");
  const book = await Epub.open(await fixtureBytes(entries), "fixed-root-palette");
  t.after(() => book.dispose());
  const viewport = { width: 600, height: 350 };
  async function openDarkPage(reader) {
    const { page, text } = reader;
    await page.locator("#appearance-button").click();
    await page.locator('#theme [data-theme="dark"]').click();
    await page.locator("#appearance-button").click();
    await page.locator("#next").click();
    await text.locator("#examples").waitFor();
    await page.locator("#next").click();
    await text.locator("#fixed-heading").waitFor();
    return reader;
  }
  const { page, text } = await openDarkPage(await browserReader(t, { book, viewport }));
  const canvas = () => text.locator("#fixed-heading").evaluate((node) => ({
    paper: getComputedStyle(node.ownerDocument.documentElement).backgroundColor,
    ink: getComputedStyle(node).color,
    body: getComputedStyle(node.ownerDocument.body).backgroundColor,
  }));
  assert.deepEqual(await canvas(), { paper: "rgb(19, 45, 72)", ink: "rgb(255, 255, 255)", body: "rgba(0, 0, 0, 0)" });
  const stage = await page.locator("#stage").boundingBox();
  const frame = await page.locator("#chapter").boundingBox();
  assert.ok(frame.x > stage.x + 60 && Math.abs((frame.x - stage.x) * 2 + frame.width - stage.width) < 2);
  assert.ok(Math.abs(frame.width / frame.height - 640 / 480) < .01);
  await page.locator("#previous").click();
  await text.locator("#examples").waitFor();
  assert.equal((await page.locator("#chapter").boundingBox()).width, stage.width);

  const plain = await openDarkPage(await browserReader(t, { viewport }));
  assert.deepEqual(await plain.text.locator("#fixed-heading").evaluate((node) =>
    [getComputedStyle(node.ownerDocument.documentElement).backgroundColor, getComputedStyle(node).color]),
    ["rgb(255, 255, 255)", "rgb(0, 0, 0)"]);
});

test("Reading fonts follow passage language and keep highlighted technical text monospaced", async (t) => {
  const { page, text } = await browserReader(t, { book: contrastBook });
  const families = () => text.locator("#sample-sc").evaluate((node) => {
    const ids = ["sc", "tc", "hk", "ja", "ko", "en", "code"];
    return ids.map((id) => getComputedStyle(node.ownerDocument.getElementById(`sample-${id}`)).fontFamily);
  });
  const initial = await families();
  assert.match(initial[0], /Noto Sans CJK SC/);
  await page.locator("#appearance-button").click();
  await page.locator('#font [data-font="book"]').click();
  const original = await families();
  assert.match(original[0], /^Georgia/);
  assert.match(original[6], /monospace$/);
  for (const [choice, face] of [["sans", "Sans"], ["serif", "Serif"]]) {
    await page.locator(`#font [data-font="${choice}"]`).click();
    const actual = await families();
    for (const [index, region] of ["SC", "TC", "HK", "JP", "KR"].entries()) {
      assert.match(actual[index], new RegExp(`Noto ${face} CJK ${region}`));
    }
    assert.doesNotMatch(actual[5], /CJK/);
    assert.equal(actual[6], original[6]);
  }
  await page.locator('#font [data-font="book"]').click();
  assert.deepEqual(await families(), original);
});

test("Chinese prose spaces inline identifiers and digits without changing copied or searchable text", async (t) => {
  const entries = testEntries({ extra: '<p id="mixed-technical" lang="zh-CN">读取<code>ZONE_MOVABLE</code>' +
    '和64页。已有 <code>movablecore</code> 空格。</p><pre id="literal-technical">中文ZONE_MOVABLE 64页</pre>' });
  const mixedBook = await Epub.open(await fixtureBytes(entries), "mixed typography");
  t.after(() => mixedBook.dispose());
  const { page, text } = await browserReader(t, { book: mixedBook });
  const mixed = text.locator("#mixed-technical");
  const layout = await mixed.evaluate((element) => {
    element.style.cssText = "font-size:24px;white-space:nowrap;width:max-content";
    const doc = element.ownerDocument;
    const selection = doc.getSelection();
    const selected = doc.createRange();
    selected.selectNodeContents(element);
    selection.addRange(selected);
    const copied = selection.toString();
    selection.removeAllRanges();
    const styles = doc.createElement("style");
    styles.textContent = "html body {text-autospace:no-autospace!important} [data-spine-script-gap]{display:none!important}";
    const first = element.querySelector("code");
    const character = doc.createRange();
    character.setStart(first.lastChild, 0);
    character.setEnd(first.lastChild, 1);
    const before = { width: element.getBoundingClientRect().width, identifier: character.getBoundingClientRect().left };
    doc.head.append(styles);
    const after = { width: element.getBoundingClientRect().width, identifier: character.getBoundingClientRect().left };
    styles.remove();
    return { copied, width: before.width - after.width, identifier: before.identifier - after.identifier };
  });
  assert.equal(layout.copied, "读取ZONE_MOVABLE和64页。已有 movablecore 空格。");
  assert.ok(layout.identifier >= 1.5 && layout.width >= 6 && layout.width < 18, JSON.stringify(layout));
  assert.equal(await text.locator("#literal-technical [data-spine-script-gap]").count(), 0);
  await page.getByRole("button", { name: "Search book" }).click();
  await page.locator("#search-input").fill("读取ZONE_MOVABLE和64页");
  await page.locator("#search-input").press("Enter");
  await page.locator("#search-results button").click();
  assert.equal(await mixed.evaluate(() => Array.from(CSS.highlights.get("spine-search-match") ?? [],
    (range) => range.toString()).join("")), "读取ZONE_MOVABLE和64页");
});

test("An installed font can be chosen without losing book styles or the current paragraph", async (t) => {
  const { page, text, state } = await browserReader(t, { book: contrastBook });
  const paragraph = text.locator("#para-18");
  const originalCodeFont = await text.locator("#sample-code").evaluate((node) => getComputedStyle(node).fontFamily);
  await paragraph.evaluate((node) => node.scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => {
    const chapter = document.querySelector("#chapter")?.contentDocument;
    return Math.abs(chapter?.querySelector("#para-18")?.getBoundingClientRect().top ?? 999) < 55;
  });
  await page.locator("#appearance-button").click();
  await page.locator('#font [data-font="custom"]').click();
  const family = page.getByRole("textbox", { name: "Font family" });
  await family.fill("DejaVu Serif");
  await family.press("Enter");
  assert.match(await paragraph.evaluate((node) => getComputedStyle(node).fontFamily), /^"DejaVu Serif", system-ui/);
  assert.equal(await text.locator("#sample-code").evaluate((node) => getComputedStyle(node).fontFamily), originalCodeFont);
  assert.ok(Math.abs(await paragraph.evaluate((node) => node.getBoundingClientRect().top)) < 55);
  assert.equal(await text.locator("#intro").evaluate((node) => getComputedStyle(node).fontStyle), "italic");
  assert.equal(state.preferences.customFont, "DejaVu Serif");

  await page.reload();
  await paragraph.waitFor({ state: "visible" });
  assert.match(await paragraph.evaluate((node) => getComputedStyle(node).fontFamily), /^"DejaVu Serif"/);
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator("#publisher").uncheck();
  await page.locator('#font [data-font="book"]').click();
  assert.match(await paragraph.evaluate((node) => getComputedStyle(node).fontFamily), /^system-ui/);
  const defaultSpacing = await text.locator("body").evaluate((node) => {
    const style = getComputedStyle(node);
    return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
  });
  assert.ok(Math.abs(defaultSpacing - 1.6) < 0.001);
});

test("Reading fonts override inline prose and keep technical and illustrated type", async (t) => {
  const entries = testEntries({
    extra: '<p><q id="quote">Quoted passage</q> <em id="emphasis">Emphasis</em> ' +
      '<a id="font-link" href="#start" style="font-family:serif!important">Link</a> ' +
      '<code id="font-code" style="font-family:monospace!important"><em id="font-code-em">code</em></code> ' +
      '<kbd id="font-kbd">Enter</kbd> <samp id="font-samp">Output</samp></p>' +
      '<div role="img"><span id="font-plate" style="font-family:serif!important">Illustrated text</span></div>' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40">' +
      '<text id="font-svg" y="20" font-family="serif">Diagram</text></svg>' +
      '<math xmlns="http://www.w3.org/1998/Math/MathML"><mi id="font-math">x</mi></math>',
  });
  entries["OPS/Styles/main.css"] += '@layer book { #quote { font-family:serif!important } }' +
    '#emphasis { font-family:serif!important }';
  const publication = await Epub.open(await fixtureBytes(entries), "inline typography");
  t.after(() => publication.dispose());
  const { page, text } = await browserReader(t, { book: publication });
  const styles = (ids) => text.locator("#quote").evaluate((quote, ids) =>
    ids.map((id) => getComputedStyle(quote.ownerDocument.getElementById(id)).fontFamily), ids);
  const prose = ["quote", "emphasis", "font-link"];
  const retained = ["font-code-em", "font-kbd", "font-samp", "font-plate", "font-svg", "font-math"];
  assert.deepEqual(await styles(prose), ["serif", "serif", "serif"]);
  const original = await styles(retained);

  await page.locator("#appearance-button").click();
  for (const [value, family] of [["serif", /^Charter/], ["sans", /^system-ui/], ["custom", /^"DejaVu Sans Mono"/]]) {
    await page.locator(`#font [data-font="${value}"]`).click();
    if (value === "custom") {
      await page.locator("#font-family").fill("DejaVu Sans Mono");
      await page.locator("#font-family").press("Enter");
    }
    for (const actual of await styles(prose)) assert.match(actual, family);
    assert.deepEqual(await styles(retained), original);
  }
  await page.locator('#font [data-font="book"]').click();
  assert.deepEqual(await styles(prose), ["serif", "serif", "serif"]);
});

test("Responsive images recover when a resize makes a local source available again", async (t) => {
  const { page, text } = await browserReader(t);
  const image = text.locator("#responsive img");
  const badge = text.getByText(/unavailable.*Responsive chart/i);
  const { naturalWidth } = await image.evaluate(async (node) => {
    await node.decode();
    return { naturalWidth: node.naturalWidth };
  });
  assert.equal(naturalWidth, 480);
  await page.setViewportSize({ width: 450, height: 800 });
  await badge.waitFor({ state: "visible" });
  assert.equal(await image.isVisible(), false);
  await page.setViewportSize({ width: 1160, height: 800 });
  await image.waitFor({ state: "visible" });
  assert.equal(await badge.isVisible(), false);
  assert.equal(await image.evaluate((node) => node.naturalWidth), 480);
});

test("A narrow split can inspect a linked raster figure without moving its reading position", async (t) => {
  const fixture = testEntries({ extra: '<p><img src="https://example.invalid/figure" alt="Remote image"/></p>' +
    '<p><img src="../Art/page.svg" alt="Vector figure"/></p>' });
  fixture[paths.first] = fixture[paths.first]
    .replace('<figure><img id="local-image"', '<figure><a href="chapter%202.xhtml#examples">' +
      '<picture><source srcset="../Art/事务日志.png 2x"/><img id="local-image"')
    .replace('alt="写入与检查点的示意图"/><figcaption>', 'alt="写入与检查点的示意图"/></picture></a><figcaption>');
  fixture["OPS/Art/事务日志.png"] = illustration(480, 96, 6, true);
  const sample = await Epub.open(await fixtureBytes(fixture), "illustration-fixture");
  t.after(() => sample.dispose());
  const { page, text, state } = await browserReader(t, { book: sample, viewport: { width: 320, height: 182 } });
  const opener = text.getByRole("button", { name: "Enlarge image · 写入与检查点的示意图" });
  const inline = text.locator("#local-image");
  const chapterScroll = () => inline.evaluate((image) => image.ownerDocument.scrollingElement.scrollTop);
  await opener.focus();
  const before = await chapterScroll();
  assert.ok(before > 0);
  assert.equal(await opener.evaluate((button) => button.closest("a")), null);
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Illustration" });
  const background = dialog.getByRole("combobox", { name: "Background" });
  const viewport = dialog.getByRole("region", { name: "Image view" });
  const canvas = viewport.locator(":scope > div");
  const canvasColor = () => canvas.evaluate((node) => getComputedStyle(node).backgroundColor);
  const image = dialog.getByRole("img", { name: "写入与检查点的示意图" });
  await dialog.waitFor();
  assert.equal(await background.inputValue(), "theme");
  assert.equal(await canvasColor(), "rgba(0, 0, 0, 0)");
  assert.equal(await dialog.locator("figcaption").innerText(), "图 1　日志写入与检查点");
  assert.equal(await image.evaluate(async (node) => { await node.decode(); return node.currentSrc; }),
    await inline.evaluate((node) => node.currentSrc));
  assert.equal(await inline.evaluate((node) => node.naturalWidth), 240);
  assert.equal(await dialog.getByRole("button", { name: "Fit" }).getAttribute("aria-pressed"), "true");
  assert.ok(await viewport.evaluate((node) => node.scrollWidth === node.clientWidth && node.scrollHeight === node.clientHeight));
  const bounds = await dialog.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 320 && bounds.y + bounds.height <= 182);
  assert.equal(await dialog.getByRole("button", { name: "Close" }).evaluate((node) => node === document.activeElement), true);
  await page.keyboard.press("Tab");
  assert.equal(await viewport.evaluate((node) => node === document.activeElement), true);
  await dialog.getByRole("button", { name: /Actual size/ }).press("Enter");
  assert.equal(await image.evaluate((node) => node.width), 480);
  await dialog.getByRole("button", { name: "Zoom in" }).press("Enter");
  assert.equal(await dialog.locator("output").innerText(), "150%");
  const pan = () => viewport.evaluate((node) => [node.scrollLeft, node.scrollTop]);
  await viewport.evaluate((node) => node.scrollTo(64, 16));
  const panned = await pan();
  await background.press("End");
  assert.equal(await background.inputValue(), "dark");
  assert.equal(await canvasColor(), "rgb(23, 24, 25)");
  await background.press("ArrowUp");
  assert.equal(await background.inputValue(), "light");
  assert.equal(await canvasColor(), "rgb(255, 255, 255)");
  assert.deepEqual(await pan(), panned);
  assert.equal(await dialog.locator("output").innerText(), "150%");
  assert.equal(await image.evaluate((node) => getComputedStyle(node).filter), "none");
  assert.equal(await image.evaluate((node) => node.currentSrc), await inline.evaluate((node) => node.currentSrc));
  assert.equal(await dialog.locator("figcaption").innerText(), "图 1　日志写入与检查点");
  assert.equal(await background.evaluate((node) => node === document.activeElement), true);
  await viewport.evaluate((node) => node.scrollTo(0, 0));
  await viewport.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(() => {
    const node = document.getElementById("illustration-viewport");
    return node.scrollLeft > 0 && node.scrollTop > 0;
  });
  await dialog.getByRole("button", { name: "Zoom out" }).press("Enter");
  assert.equal(await dialog.locator("output").innerText(), "100%");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await opener.evaluate((node) => node === node.ownerDocument.activeElement), true);
  assert.equal(await chapterScroll(), before);
  assert.equal(await text.getByRole("button", { name: /Remote image|Vector figure/ }).count(), 0);
  assert.deepEqual(state.messages.filter(({ type }) => type === "chapter").map(({ path }) => path), [paths.first]);
  assert.equal(state.requests.some((url) => url.startsWith("https://example.invalid")), false);
  assert.equal(state.messages.some(({ type }) => type === "preferences"), false);
  assert.deepEqual(state.errors, []);

  await page.keyboard.press("Enter");
  await dialog.waitFor();
  assert.equal(await background.inputValue(), "theme");
  assert.equal(await canvasColor(), "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await inline.click();
  await text.locator("#examples").waitFor({ state: "visible" });
});

test("Narrow split editor keeps long code and tables scrollable and the selected chapter visible", async (t) => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 402, height: 650 } });
  assert.equal(await page.locator("#sidebar").isVisible(), false);
  await page.locator("#appearance-button").click();
  await page.locator("#size").fill("150");
  await page.locator("#appearance-button").click();
  const geometry = await text.locator("#wide-code").evaluate((code) => {
    const table = code.ownerDocument.getElementById("wide-table");
    return {
      codeWidth: code.clientWidth,
      codeContent: code.scrollWidth,
      tableWidth: table.clientWidth,
      tableContent: table.scrollWidth,
      headingLines: [...table.querySelectorAll("th")].map((heading) => {
        const range = heading.ownerDocument.createRange();
        range.selectNodeContents(heading);
        return range.getClientRects().length;
      }),
      frameWidth: code.ownerDocument.documentElement.clientWidth,
      frameContent: code.ownerDocument.documentElement.scrollWidth,
    };
  });
  assert.ok(geometry.codeContent > geometry.codeWidth);
  assert.deepEqual(geometry.headingLines, [1, 1, 1]);
  assert.ok(geometry.tableContent > geometry.tableWidth);
  assert.ok(geometry.tableWidth <= geometry.frameWidth);
  assert.ok(geometry.frameContent <= geometry.frameWidth + 1);
  await page.locator("#contents-button").click();
  await page.getByRole("button", { name: "日志细节" }).click();
  assert.equal(await page.locator("#sidebar").isVisible(), false);
  const top = await text.locator("#para-18").evaluate((node) => node.getBoundingClientRect().top);
  assert.ok(Math.abs(top) < 5, "the nested TOC target is at the top");
  assert.deepEqual(state.errors, []);
});

test("Publisher tables reflow technical column headings without widening a zoomed chapter", async (t) => {
  const entries = testEntries({
    extra: '<table id="parameters" style="display:table"><thead><tr>' +
      '<th>Parameter</th><th><code>snapshot_record_identifier</code></th><th><code>transaction_visibility_boundary</code></th>' +
      '</tr></thead><tbody><tr><td>1</td><td>17</td><td>24</td></tr></tbody></table>',
  });
  const input = await Epub.open(await fixtureBytes(entries), "publisher-table-headings");
  t.after(() => input.dispose());
  const { page, text } = await browserReader(t, { book: input, viewport: { width: 478, height: 660 } });
  await page.locator("#appearance-button").click();
  await page.locator("#size").fill("160");
  await page.locator("#appearance-button").click();
  const table = text.locator("#parameters");
  const geometry = await table.evaluate((node) => {
    const root = node.ownerDocument.documentElement;
    return {
      display: getComputedStyle(node).display,
      pan: node.parentElement.scrollWidth - node.parentElement.clientWidth,
      parts: [...node.querySelectorAll("th code")].map((code) =>
        [...code.childNodes].filter((child) => child.nodeType === Node.TEXT_NODE).map((child) => {
          const range = node.ownerDocument.createRange();
          range.selectNodeContents(child);
          return [child.textContent, range.getClientRects().length];
        })),

      frameWidth: root.clientWidth,
      frameContent: root.scrollWidth,
      tableWidth: node.clientWidth,
      tableContent: node.scrollWidth,
      headingLines: [...node.querySelectorAll("th code")].map((code) => code.getClientRects().length),
    };
  });
  assert.equal(geometry.display, "table");
  assert.ok(geometry.pan > 0);
  assert.deepEqual(geometry.parts, [
    [["snapshot_", 1], ["record_", 1], ["identifier", 1]],
    [["transaction_", 1], ["visibility_", 1], ["boundary", 1]],
  ]);
  assert.ok(geometry.frameContent <= geometry.frameWidth + 1);
  assert.ok(geometry.tableContent <= geometry.tableWidth + 1);
  assert.ok(geometry.headingLines.every((count) => count > 1));
  assert.deepEqual(await table.getByRole("columnheader").allTextContents(),
    ["Parameter", "snapshot_record_identifier", "transaction_visibility_boundary"]);
  assert.deepEqual(await table.getByRole("cell").allTextContents(), ["1", "17", "24"]);
  const copied = await table.locator("th code").first().evaluate((code) => {
    const range = code.ownerDocument.createRange();
    range.selectNodeContents(code);
    const selection = code.ownerDocument.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return selection.toString();
  });
  assert.equal(copied, "snapshot_record_identifier");
  await page.locator("#search-button").click();
  const lastHeader = "transaction_visibility_boundary";
  await page.locator("#search-input").fill(lastHeader);
  await page.locator("#search-input").press("Enter");
  await page.locator("#search-results button").first().click();
  await page.waitForFunction((term) => {
    const frame = document.querySelector("#chapter");
    const match = frame.contentWindow.CSS.highlights.get("spine-search-match");
    return [...(match ?? [])].map((range) => range.toString()).join("") === term;
  }, lastHeader);
  const visible = await table.evaluate((node) => {
    const scroller = node.parentElement;
    const bounds = scroller.getBoundingClientRect();
    const ranges = node.ownerDocument.defaultView.CSS.highlights.get("spine-search-match");
    const rects = [...ranges].flatMap((range) => [...range.getClientRects()]).filter((rect) => rect.width);
    return scroller.scrollLeft > 0 && rects.every((rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1);
  });
  assert.ok(visible, "search reveals the complete rightmost header inside the local scroller");
});

test("A narrow sidebar closes from its header or a click on the page", async (t) => {
  const { page } = await browserReader(t, { viewport: { width: 468, height: 720 } });
  const contents = page.getByRole("button", { name: "Contents", exact: true });
  const sidebar = page.getByRole("complementary", { name: "Contents", exact: true });
  await contents.click();
  await sidebar.getByRole("button", { name: "Close sidebar" }).click();
  assert.equal(await contents.evaluate((element) => document.activeElement === element), true);
  assert.equal(await sidebar.isVisible(), false);

  await contents.click();
  const frame = await page.locator("#chapter").boundingBox();
  await page.mouse.click(frame.x + frame.width - 20, frame.y + 36);
  assert.equal(await sidebar.isVisible(), false);

  await page.setViewportSize({ width: 1100, height: 720 });
  await contents.click();
  assert.equal(await sidebar.isVisible(), true);
  assert.equal(await page.locator("#close-sidebar").isVisible(), false);
});

test("A manual reading theme updates the chrome palette in a dark VS Code window", async (t) => {
  const { page } = await browserReader(t);
  await page.evaluate(() => {
    document.body.classList.add("vscode-dark");
    document.documentElement.style.setProperty("--vscode-editor-background", "#202020");
    document.documentElement.style.setProperty("--vscode-editor-foreground", "#cccccc");
  });
  await page.locator("#appearance-button").click();
  await page.locator('#theme [data-theme="sepia"]').click();
  const accents = () => page.locator("#size, #spacing, #publisher").evaluateAll((controls) =>
    controls.map((control) => getComputedStyle(control).accentColor));
  assert.deepEqual(await accents(), Array(3).fill("rgb(103, 73, 42)"));
  const palette = await page.locator(".toolbar").evaluate((toolbar) => {
    const canvas = document.createElement("canvas");
    const canvasContext = canvas.getContext("2d");
    canvasContext.fillStyle = getComputedStyle(toolbar).backgroundColor;
    canvasContext.fillRect(0, 0, 1, 1);
    return { red: canvasContext.getImageData(0, 0, 1, 1).data[0], scheme: getComputedStyle(document.body).colorScheme };
  });
  assert.ok(palette.red >= 230, "the sepia surface should also tint the toolbar");
  assert.equal(palette.scheme, "light");
  await page.emulateMedia({ forcedColors: "active" });
  assert.deepEqual(await accents(), Array(3).fill("auto"));
  await page.emulateMedia({ forcedColors: "none" });
  await page.locator('#theme [data-theme="auto"]').click();
  assert.deepEqual(await accents(), Array(3).fill("auto"));
});

test("Light and Sepia apply their page, caption and link colors with book styles enabled", async (t) => {
  const entries = testEntries();
  entries["OPS/Styles/main.css"] += 'figcaption { color: #eee; font-style: italic } pre { background-color: #181818 }';
  entries[paths.first] = entries[paths.first].replace("<figcaption>", '<figcaption><a href="#start" style="color:#ddd!important">Diagram</a> ');
  const sample = await Epub.open(await fixtureBytes(entries), "pale-caption");
  t.after(() => sample.dispose());
  const { page, text } = await browserReader(t, { preferences: { font: "book" }, book: sample });
  const colors = () => text.locator("figcaption").evaluate((caption) => ({
    paper: getComputedStyle(document.documentElement).backgroundColor,
    caption: getComputedStyle(caption).color,
    link: getComputedStyle(caption.querySelector("a")).color,
    codeBackground: getComputedStyle(document.querySelector("pre")).backgroundColor,
    fontStyle: getComputedStyle(caption).fontStyle,
  }));

  const original = await colors();
  assert.equal(original.caption, "rgb(238, 238, 238)");
  assert.equal(original.link, "rgb(221, 221, 221)");
  assert.equal(original.codeBackground, "rgb(24, 24, 24)");
  await page.locator("#appearance-button").click();
  assert.equal(await page.locator("#publisher").isChecked(), true);
  for (const [theme, paper, caption, link] of [
    ["light", "rgb(251, 250, 247)", "rgb(37, 35, 31)", "rgb(39, 94, 87)"],
    ["sepia", "rgb(245, 235, 215)", "rgb(60, 48, 36)", "rgb(103, 73, 42)"],
  ]) {
    await page.locator(`#theme [data-theme="${theme}"]`).click();
    assert.deepEqual(await colors(), { paper, caption, link, codeBackground: "rgba(0, 0, 0, 0)", fontStyle: "italic" });
  }
  await page.locator('#theme [data-theme="auto"]').click();
  assert.deepEqual(await colors(), original);
});

test("Appearance controls remain reachable in a short split editor", async (t) => {
  const { page } = await browserReader(t, { viewport: { width: 450, height: 182 } });
  await page.locator("#appearance-button").click();
  const panel = await page.locator("#appearance").evaluate((node) => ({
    bottom: node.getBoundingClientRect().bottom, viewport: window.innerHeight,
    tall: node.scrollHeight > node.clientHeight,
  }));
  assert.ok(panel.bottom <= panel.viewport, JSON.stringify(panel));
  assert.ok(panel.tall);
  await page.locator("#layout-button").click();
  await page.locator("#publisher").uncheck();
  await page.locator("#reset").click();
  assert.equal(await page.locator("#publisher").isChecked(), true);
});

test("Footnotes, return location, whole-book search and chapter keyboard navigation", async (t) => {
  const { page, text, state } = await browserReader(t);
  await text.getByRole("link", { name: "术语脚注" }).click();
  await page.frameLocator("#footnote-content").locator("#wal-note").waitFor();
  await page.getByRole("button", { name: "Read in chapter" }).click();
  await text.locator("#wal-note").waitFor();
  assert.match(await page.locator("#progress").innerText(), /Supplemental section/);
  await page.locator("#back").click();
  await text.locator("#start").waitFor();

  await page.locator("#search-button").click();
  await page.locator("#search-input").fill("定位词");
  await page.locator("#search-input").press("Enter");
  await page.locator("#search-results button").click();
  assert.equal(await text.locator("#para-29").evaluate(() => CSS.highlights.get("spine-search-match")?.values().next().value?.toString()), "定位词");
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await text.locator("#examples").click();
  await page.keyboard.press("ArrowLeft");
  await text.locator("#start").waitFor();
  assert.deepEqual(state.errors, []);
});

test("Search highlights only the selected words across inline markup and normalized text", async (t) => {
  const { page, text, state } = await browserReader(t);
  const input = page.locator("#search-input");
  const result = page.locator("#search-results button");
  const paragraph = text.locator("#inline-match");
  const original = await paragraph.innerHTML();
  const highlight = (element) => element.evaluate(() =>
    Array.from(CSS.highlights.get("spine-search-match") ?? [], (range) => range.toString()).join(""));
  await page.locator("#search-button").click();

  await input.fill("café transaction");
  await input.press("Enter");
  await result.click();
  assert.equal(await result.count(), 1);
  assert.equal(await result.locator("mark").innerText(), "Café transaction");
  assert.equal(await highlight(paragraph), "Cafe\u0301\xa0  transac\u00adtion");
  assert.equal(await paragraph.innerHTML(), original);
  assert.equal(await paragraph.evaluate((node) =>
    getComputedStyle(node, "::highlight(spine-search-match)").backgroundColor), "rgb(246, 214, 111)");
  assert.equal(await paragraph.evaluate(() => getSelection().isCollapsed), true);

  await input.fill("unwrapped signal");
  assert.equal(await highlight(paragraph), "");
  await input.press("Enter");
  await result.click();
  assert.equal(await highlight(text.locator("#loose-match")), "Unwrapped signal");

  await input.fill("afterward nested phrase");
  await input.press("Enter");
  await result.click();
  assert.equal(await highlight(text.locator("#nested-match")), "Afterwardnested phrase");

  await input.fill("exact code match");
  await input.press("Enter");
  await result.click();
  assert.equal(await text.locator("#code-match").evaluate((node) => {
    const range = CSS.highlights.get("spine-search-match").values().next().value;
    const match = range.getBoundingClientRect();
    const container = node.getBoundingClientRect();
    return range.toString() === "exact code match" && node.scrollLeft > 0 &&
      match.top >= 0 && match.bottom <= innerHeight && match.left >= container.left && match.right <= container.right;
  }), true);

  await input.fill("unseen ranged words");
  await input.press("Enter");
  await result.click();
  assert.equal(await highlight(text.locator("#closed-match details[open]")), "unseen ranged words");

  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  assert.equal(await highlight(text.locator("#examples")), "");
  assert.deepEqual(state.errors, []);
});

test("Zoomed code search centers the painted match in both Chromium zoom modes", async (t) => {
  // VS Code desktop disables this Blink feature, while browser-hosted VS Code uses the standard behavior.
  const desktopZoom = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-blink-features=StandardizedBrowserZoom"],
  });
  t.after(() => desktopZoom.close());
  for (const engine of [browser, desktopZoom]) {
    const { page, text } = await browserReader(t, { browser: engine, viewport: { width: 820, height: 610 } });
    await page.locator("#appearance-button").click();
    await page.locator("#size").fill("150");
    await page.locator("#appearance-button").click();
    await page.locator("#search-button").click();
    const query = page.locator("#search-input");
    await query.fill("exact code match");
    await query.press("Enter");
    const result = page.locator("#search-results button");
    await result.click();
    const visible = () => text.locator("#exact-code-word").evaluate((word, scale) => {
      const box = word.getBoundingClientRect();
      const root = word.ownerDocument.documentElement;
      const code = word.closest("pre").getBoundingClientRect();
      const x = (box.left + box.width / 2) * scale;
      const y = (box.top + box.height / 2) * scale;
      return box.top * scale >= 0 && box.bottom * scale <= root.clientHeight &&
        box.left >= code.left && box.right <= code.right && word.ownerDocument.elementFromPoint(x, y) === word;
    }, engine === desktopZoom ? 1.5 : 1);
    assert.ok(await visible(), "the exact words should be visible inside the scrolled code block");
    await page.setViewportSize({ width: 510, height: 395 });
    await page.waitForFunction(() => innerWidth === 510);
    assert.ok(await visible(), "resizing should keep the selected code visible");
    if (!await page.locator("#sidebar").isVisible()) await page.locator("#search-button").click();
    await result.click();
    await page.locator("#sidebar").waitFor({ state: "hidden" });
    assert.ok(await visible(), "reselecting the result should reveal the whole match on a narrow page");
    await text.locator("body").evaluate((body) => body.ownerDocument.defaultView.scrollTo(0, 0));
    await page.waitForFunction(() => document.querySelector("#progress").textContent.includes("0%"));
    await page.setViewportSize({ width: 690, height: 500 });
    assert.ok(!await visible(), "resizing after reading elsewhere should keep that passage");
  }
});

test("Search follows ruby base text across annotations and can find the reading itself", async (t) => {
  const entries = testEntries({
    extra: '<p id="ruby-search">The <ruby>東京<rp>（</rp><rt>とうきょう</rt><rp>）</rp></ruby> Tower closes at six.</p>',
  });
  const rubyBook = await Epub.open(await fixtureBytes(entries), "ruby-search");
  t.after(() => rubyBook.dispose());
  const { page, text } = await browserReader(t, { book: rubyBook });
  const input = page.locator("#search-input");
  const result = page.locator("#search-results button");
  const passage = text.locator("#ruby-search");
  await page.locator("#search-button").click();
  for (const [query, expected] of [
    ["東京 Tower", [["東京", "ruby"], [" Tower", "p"]]],
    ["とうきょう", [["とうきょう", "rt"]]],
  ]) {
    await input.fill(query);
    await input.press("Enter");
    assert.equal(await result.locator("mark").innerText(), query);
    await result.click();
    const ranges = await passage.evaluate((node) =>
      Array.from(CSS.highlights.get("spine-search-match") ?? [], (range) =>
        [range.toString(), range.startContainer.parentElement.localName, node.contains(range.startContainer)]));
    assert.deepEqual(ranges, expected.map(([value, element]) => [value, element, true]));
  }
  await input.fill("（");
  await input.press("Enter");
  await page.getByText("No matching passages.", { exact: true }).waitFor();
});

test("Search reports hidden matches and still steps to the next visible result", async (t) => {
  const entries = testEntries();
  entries[paths.second] = entries[paths.second].replace("</body>",
    '<p style="display:none">Calibration threshold</p>' +
    '<p>See the <span style="visibility:hidden">calibration threshold</span>.</p>' +
    '<p id="visible-match">The calibration threshold is 20.</p></body>');
  const hiddenBook = await Epub.open(await fixtureBytes(entries), "hidden-search");
  t.after(() => hiddenBook.dispose());
  const { page, text } = await browserReader(t, { book: hiddenBook });
  await page.locator("#search-button").click();
  const input = page.locator("#search-input");
  const status = page.locator("#match-status");
  await input.fill("calibration threshold");
  await input.press("Enter");
  await page.getByText("3 matching passages.", { exact: true }).waitFor();
  assert.equal(await status.getAttribute("role"), "status");
  assert.equal(await status.getAttribute("aria-atomic"), "true");
  for (const index of [0, 1]) {
    await input.press("Enter");
    await page.getByText("This match can’t be shown in the current layout.", { exact: true }).waitFor();
    assert.equal(await page.locator("#search-results button").nth(index).getAttribute("aria-current"), "true");
  }
  await input.press("Enter");
  assert.equal(await status.textContent(), "");
  assert.equal(await text.locator("#visible-match").evaluate(() =>
    CSS.highlights.get("spine-search-match")?.values().next().value?.toString()), "calibration threshold");
});

test("A hidden match notice remains readable with Search open on a narrow split", async (t) => {
  const entries = testEntries({ extra: '<p style="display:none">Hidden calibration note</p>' });
  const hiddenBook = await Epub.open(await fixtureBytes(entries), "hidden-search-split");
  t.after(() => hiddenBook.dispose());
  const { page } = await browserReader(t, { book: hiddenBook, viewport: { width: 468, height: 610 } });
  await page.locator("#search-button").press("Enter");
  const input = page.locator("#search-input");
  await input.fill("Hidden calibration note");
  await page.keyboard.press("Enter");
  await page.getByText("1 matching passage.", { exact: true }).waitFor();
  await page.keyboard.press("Enter");
  const notice = page.getByText("This match can’t be shown in the current layout.", { exact: true });
  await notice.waitFor();
  assert.equal(await notice.evaluate((node) => {
    // The notice passes pointer input through, so enable hit testing to check its paint order.
    node.style.pointerEvents = "auto";
    const range = document.createRange();
    range.selectNodeContents(node);
    const uncovered = Array.from(range.getClientRects()).every(({ left, right, top, height }) =>
      [left + 2, right - 2].every((x) => document.elementFromPoint(x, top + height / 2) === node));
    node.style.removeProperty("pointer-events");
    return uncovered;
  }), true);
  assert.equal(await input.evaluate((node) => document.activeElement === node), true);
});

test("Search shortcuts distinguish the book and workspace, and book matches have a live status", async (t) => {
  const { page, text, state } = await browserReader(t);
  const contents = page.locator("#contents-button");
  const input = page.locator("#search-input");
  const chapterLink = text.getByRole("link", { name: "术语脚注" });
  await contents.press("Control+Shift+f");
  assert.equal(await input.isVisible(), false);
  assert.equal(state.messages.some((message) => message.type === "workspaceSearch"), false);
  await chapterLink.press("Control+Shift+f");
  assert.equal(await input.isVisible(), false);
  assert.equal(state.messages.filter((message) => message.type === "workspaceSearch").length, 1);
  await chapterLink.press("Control+f");
  await page.locator("#search-input:focus").waitFor();
  assert.equal(await page.locator("#search-status").getAttribute("aria-atomic"), "true");
  await input.fill("定位词");
  await input.press("Enter");
  await page.getByRole("status").filter({ hasText: /^1 matching passage\.$/ }).waitFor();
  assert.equal(await page.locator("#search-results mark").innerText(), "定位词");
  assert.equal(await input.evaluate((node) => node === document.activeElement), true);
  await input.fill("事务日志经过检查点");
  await input.press("Enter");
  await page.getByRole("status").filter({ hasText: /^46 matching passages\.$/ }).waitFor();
  await input.press("Escape");
  await chapterLink.press("Enter");
  const note = page.frameLocator("#footnote-content").locator("#wal-note p");
  await note.click();
  await page.keyboard.press("Meta+Shift+f");
  assert.equal(state.messages.filter((message) => message.type === "workspaceSearch").length, 2);
  await page.keyboard.press("Meta+f");
  await page.locator("#search-input:focus").waitFor();
  assert.equal(await page.locator("#footnote-dialog").isVisible(), false);
  assert.deepEqual(state.errors, []);

  const chinese = await browserReader(t, { chinese: true });
  await chinese.page.locator("#contents-button").press("Meta+f");
  const chineseInput = chinese.page.locator("#search-input:focus");
  await chineseInput.fill("定位词");
  await chineseInput.press("Enter");
  await chinese.page.getByRole("status").filter({ hasText: /^找到 1 个匹配段落。$/ }).waitFor();
});

test("A search result opens while the search is running and keeps keyboard focus when it finishes", async (t) => {
  const completion = Promise.withResolvers();
  t.after(completion.resolve);
  const { page, text } = await browserReader(t, { searchCompletion: completion.promise });
  await page.locator("#search-button").click();
  const input = page.locator("#search-input");
  await input.fill("唯一定位词");
  await input.press("Enter");
  const result = page.locator("#search-results button");
  await result.focus();
  assert.equal(await page.locator("#search-status").innerText(), "Searching…");
  await result.press("Enter");
  assert.equal(await text.locator("#para-29").evaluate(() =>
    Array.from(CSS.highlights.get("spine-search-match") ?? [], (range) => range.toString()).join("")), "唯一定位词");
  completion.resolve();
  await page.getByText("1 matching passage.", { exact: true }).waitFor();
  assert.equal(await result.evaluate((button) => button === document.activeElement), true);
});

test("Find starts with the text selected in a chapter or its footnote", async (t) => {
  const { page, text } = await browserReader(t);
  const input = page.locator("#search-input");
  const selectText = (paragraph, phrase) => paragraph.evaluate((node, value) => {
    node.tabIndex = -1;
    node.focus();
    const textNode = Array.from(node.childNodes).find((child) => child.nodeType === 3 && child.textContent.includes(value));
    const offset = textNode.textContent.indexOf(value);
    const range = node.ownerDocument.createRange();
    range.setStart(textNode, offset);
    range.setEnd(textNode, offset + value.length);
    const selection = node.ownerDocument.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }, phrase);

  await selectText(text.locator("#para-29"), "唯一定位词");
  await page.keyboard.press("Control+f");
  assert.equal(await input.inputValue(), "唯一定位词");
  await input.press("Enter");
  await page.getByText("1 matching passage.", { exact: true }).waitFor();

  await text.getByRole("link", { name: "术语脚注" }).click();
  const note = page.frameLocator("#footnote-content").locator("#wal-note p");
  await selectText(note, "Write-ahead logging");
  await page.keyboard.press("Meta+f");
  assert.equal(await input.inputValue(), "Write-ahead logging");
  assert.equal(await page.locator("#footnote-dialog").isVisible(), false);
  assert.equal(await page.locator("#search-results li").count(), 0);
});

test("A rebuilt reader tab restores its search and keeps drafts unsubmitted", async (t) => {
  const { page, text, state } = await browserReader(t);
  const input = page.locator("#search-input");
  const result = page.getByText("1 matching passage.", { exact: true });
  const queries = () => state.messages.filter(({ type }) => type === "search").map(({ query }) => query);
  await page.locator("#search-button").click();
  await input.fill("定位词");
  await input.press("Enter");
  await result.waitFor();

  await page.reload();
  await result.waitFor();
  assert.equal(await input.inputValue(), "定位词");
  assert.deepEqual(queries(), ["定位词", "定位词"]);

  await page.locator("#contents-button").click();
  await page.reload();
  await text.locator("#start").waitFor();
  assert.deepEqual(queries(), ["定位词", "定位词"]);
  await page.locator("#search-button").click();
  await result.waitFor();
  assert.deepEqual(queries(), ["定位词", "定位词", "定位词"]);

  await input.fill("Unsubmitted phrase");
  await page.reload();
  await text.locator("#start").waitFor();
  assert.equal(await input.inputValue(), "Unsubmitted phrase");
  assert.deepEqual(queries(), ["定位词", "定位词", "定位词"]);
});

test("Enter and Shift+Enter step through the same search without starting another scan", async (t) => {
  const { page, state, text } = await browserReader(t);
  await page.locator("#search-button").click();
  const input = page.locator("#search-input");
  const buttons = page.locator("#search-results button");
  await input.fill("事务日志经过检查点");
  await input.press("Enter");
  await page.getByText("46 matching passages.", { exact: true }).waitFor();
  await input.press("Enter");
  assert.equal(await buttons.nth(0).getAttribute("aria-current"), "true");
  await input.press("Enter");
  assert.equal(await buttons.nth(1).getAttribute("aria-current"), "true");
  await input.press("Shift+Enter");
  assert.equal(await buttons.nth(0).getAttribute("aria-current"), "true");
  await input.press("Shift+Enter");
  assert.equal(await buttons.last().getAttribute("aria-current"), "true");
  for (let index = 0; index < 35; index++) await input.press("Enter");
  assert.equal(await buttons.nth(34).getAttribute("aria-current"), "true");
  assert.equal(await input.evaluate((node) => document.activeElement === node), true);
  assert.equal(state.messages.filter((message) => message.type === "search").length, 1);
  await page.locator("#back").click();
  assert.equal(await text.locator("body").evaluate(() => window.scrollY), 0);
  assert.equal(await page.locator("#back").isVisible(), false);
  assert.equal(await page.locator("#search-results [aria-current]").count(), 0);
});

test("A narrow split keeps keyboard search stepping available until the sidebar closes", async (t) => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 468, height: 610 } });
  const toggle = page.locator("#search-button");
  const input = page.locator("#search-input");
  const results = page.locator("#search-results button");
  await toggle.press("Enter");
  await input.fill("事务日志经过检查点");
  await page.keyboard.press("Enter");
  await page.getByText("46 matching passages.", { exact: true }).waitFor();
  for (let index = 0; index < 9; index++) {
    await page.keyboard.press("Enter");
    assert.equal(await results.nth(index).getAttribute("aria-current"), "true");
  }
  await page.keyboard.press("Shift+Enter");
  assert.equal(await results.nth(7).getAttribute("aria-current"), "true");
  assert.equal(await input.evaluate((element) =>
    document.activeElement === element &&
    document.elementFromPoint(element.getBoundingClientRect().left + 12, element.getBoundingClientRect().top + 12) === element), true);
  assert.equal(await text.locator("#para-8").evaluate(() =>
    CSS.highlights.get("spine-search-match")?.values().next().value?.startContainer.parentElement.closest("p")?.id), "para-8");
  assert.equal(state.messages.filter(({ type }) => type === "search").length, 1);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#sidebar").isVisible(), false);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await results.nth(8).click();
  assert.equal(await page.locator("#sidebar").isVisible(), false);
  await text.locator("#para-9:focus").waitFor();
});

test("The current nested contents entry follows scrolled and restored reading positions", async (t) => {
  const { page, text } = await browserReader(t, { savedSidebar: "contents" });
  const current = page.locator('#toc button[aria-current="location"]');
  assert.equal(await current.innerText(), "事务日志");
  await text.locator("#para-24").evaluate((node) => node.scrollIntoView({ block: "start" }));
  await current.filter({ hasText: "日志细节" }).waitFor();
  await text.locator("#para-8").evaluate((node) => node.scrollIntoView({ block: "start" }));
  await current.filter({ hasText: "事务日志" }).waitFor();
  const block = Number(await text.locator("#para-24").getAttribute("data-spine-block"));
  const restored = await browserReader(t, { savedSidebar: "contents", position: { path: paths.first, block, offset: 0, fraction: .5 } });
  await restored.page.locator('#toc button[aria-current="location"]').filter({ hasText: "日志细节" }).waitFor();
});

test("Resizing the editor near the end of a chapter keeps the original reading position", async (t) => {
  const shortChapter = await Epub.open(await fixtureBytes(testEntries()), "short chapter");
  t.after(() => shortChapter.dispose());
  const viewport = { width: 700, height: 360 };
  const { page, text } = await browserReader(t, { book: shortChapter, viewport });
  const paragraph = text.locator("#para-41");
  const block = Number(await paragraph.getAttribute("data-spine-block"));
  const position = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("spine-test-state")).position);
  const top = () => paragraph.evaluate((node) => node.getBoundingClientRect().top);
  const waitForPosition = (expected) => page.waitForFunction((expected) => {
    return JSON.parse(sessionStorage.getItem("spine-test-state")).position?.block === expected;
  }, expected);
  const waitForLayout = () => page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }));
  await paragraph.evaluate((node) => node.scrollIntoView({ block: "start" }));
  await waitForPosition(block);
  assert.ok(Math.abs(await top()) < 2);

  await page.setViewportSize({ ...viewport, height: 1100 });
  await waitForLayout();
  assert.ok(await top() > 100, "the taller editor reaches the chapter bottom before the original passage reaches the top");
  assert.equal((await position()).block, block);

  await page.setViewportSize(viewport);
  await waitForLayout();
  assert.ok(Math.abs(await top()) < 2, "returning to the shorter editor restores the original passage");

  await page.setViewportSize({ ...viewport, height: 1100 });
  await waitForLayout();
  assert.equal((await position()).block, block);
  await page.reload();
  await paragraph.waitFor();
  await waitForLayout();
  assert.equal((await position()).block, block);

  const earlier = text.locator("#para-12");
  const earlierBlock = Number(await earlier.getAttribute("data-spine-block"));
  await earlier.evaluate((node) => node.scrollIntoView({ block: "start" }));
  await waitForPosition(earlierBlock);
  await page.setViewportSize(viewport);
  await waitForLayout();
  assert.ok(Math.abs(await earlier.evaluate((node) => node.getBoundingClientRect().top)) < 2);
});

test("Repeated spine entries can be bookmarked and resumed, and links open the first occurrence", async (t) => {
  const repeated = await Epub.open(await fixtureBytes(repeatedSpineEntries()), "repeated chapters");
  t.after(() => repeated.dispose());
  const { page, text, state } = await browserReader(t, { book: repeated });
  const progress = page.locator("#progress");
  const atFirst = progress.filter({ hasText: "Chapter 1 of 5" });
  const atRepeat = progress.filter({ hasText: "Chapter 3 of 5" });
  await atFirst.waitFor();
  await page.locator("#bookmarks-button").click();
  await page.locator("#add-bookmark").click();
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await page.locator("#next").click();
  await atRepeat.waitFor();
  await page.locator("#add-bookmark").click();
  const marks = page.locator("#bookmarks-list small");
  await marks.filter({ hasText: "Chapter 3 of 5" }).waitFor();
  assert.deepEqual(await marks.allInnerTexts(), ["Chapter 3 of 5", "Chapter 1 of 5"]);

  await text.getByRole("link", { name: "Jump to first occurrence" }).click();
  await text.locator("#para-18:focus").waitFor();
  await atFirst.waitFor();
  await page.locator("#back").click();
  await atRepeat.waitFor();
  await marks.filter({ hasText: "Chapter 1 of 5" }).click();
  await atFirst.waitFor();
  await marks.filter({ hasText: "Chapter 3 of 5" }).click();
  await atRepeat.waitFor();

  await page.exposeFunction("spineTestPosition", () => state.position);
  const paragraph = text.locator("#para-24");
  const block = Number(await paragraph.getAttribute("data-spine-block"));
  await paragraph.evaluate((node) => node.scrollIntoView({ block: "start" }));
  await page.waitForFunction(async (block) => {
    const saved = await window.spineTestPosition();
    return saved?.occurrence === 2 && saved.block === block;
  }, block);
  await page.reload();
  await atRepeat.waitFor();
  assert.equal(state.position.occurrence, 2);
  assert.ok(await paragraph.evaluate((node) => Math.abs(node.getBoundingClientRect().top) < 90));
});

test("A sticky publisher heading does not displace the saved reading paragraph", async (t) => {
  const entries = testEntries();
  const paragraphs = Array.from({ length: 50 }, (_, index) => {
    const number = index + 1;
    if (number === 25) return '<div id="sticky" style="position:sticky;top:60px"><h2>Diagnostics</h2></div>';
    return `<p id="command-${number}" style="margin-bottom:28px">Command ${number}: Report the precise state of the current transaction. Use the supplied checkpoint for reliable recovery.</p>`;
  });
  entries[paths.first] = xhtml('<h1 id="start">Command reference</h1>' + paragraphs.join(""));
  const input = await Epub.open(await fixtureBytes(entries), "sticky-heading-fixture");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input, viewport: { width: 690, height: 620 } });
  const paragraph = text.locator("#command-40");
  const block = Number(await paragraph.getAttribute("data-spine-block"));
  const paragraphTop = () => paragraph.evaluate((node) => node.getBoundingClientRect().top);
  const { x, y, width, height } = await page.locator("#chapter").boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.wheel(0, Math.floor(await paragraphTop()));
  await page.waitForFunction((block) => JSON.parse(sessionStorage.getItem("spine-test-state")).position?.block === block, block);
  assert.equal(await text.locator("#sticky").evaluate((node) => node.getBoundingClientRect().top), 60);
  assert.ok(Math.abs(await paragraphTop()) < 2);
  await page.reload();
  await paragraph.waitFor();
  assert.ok(Math.abs(await paragraphTop()) < 2);
  assert.deepEqual(state.errors, []);
});

test("A hidden Contents sidebar builds its links and page options on first use", async (t) => {
  const references = Array.from({ length: 3996 }, (_, index) => ({
    label: "Reference " + index, target: { path: paths.fixed }, children: [],
  }));
  const pages = references.map(({ label, target }) => ({ label, target }));
  const bookInfo = { ...book.info, toc: [...book.info.toc, ...references], pages };
  for (const options of [{ viewport: { width: 468, height: 780 } }, { savedSidebar: "search" }]) {
    const { page, text } = await browserReader(t, { ...options, bookInfo });
    const links = page.locator("#toc button");
    const printedPages = page.locator("#publisher-page option");
    assert.equal(await links.count(), 0);
    assert.equal(await printedPages.count(), 0);
    await text.locator("#para-24").evaluate((node) => node.scrollIntoView({ block: "start" }));
    const toggle = page.locator("#contents-button");
    await toggle.press("Enter");
    await page.locator('#toc button[aria-current="location"]').filter({ hasText: "日志细节" }).waitFor();
    assert.equal(await links.count(), 4000);
    assert.equal(await printedPages.count(), pages.length);
    await toggle.press("Enter");
    await toggle.press("Enter");
    assert.equal(await links.count(), 4000);
    assert.equal(await toggle.evaluate((button) => button === document.activeElement), true);
  }
});

test("Contents filtering keeps matching groups and does not load chapters until selected", async (t) => {
  const bookInfo = {
    ...book.info,
    toc: [...book.info.toc, {
      label: "附录", children: Array.from({ length: 8 }, (_, index) => ({
        label: index === 4 ? "图表索引" : `Reference ${index + 1}`,
        target: { path: paths.second, fragment: "examples" }, children: [],
      })),
    }],
  };
  const { page, text, state } = await browserReader(t, { savedSidebar: "contents", bookInfo });
  const filter = page.getByRole("searchbox", { name: "Filter contents" });
  const chapterCount = state.messages.filter(({ type }) => type === "chapter").length;
  await filter.fill("图表");
  assert.equal(await page.locator("#toc").getByText("附录", { exact: true }).isVisible(), true);
  assert.equal(await page.getByRole("button", { name: "Reference 1" }).isVisible(), false);
  assert.equal(state.messages.filter(({ type }) => type === "chapter").length, chapterCount);
  await filter.fill("missing contents title");
  await page.getByText("No matching contents entries.").waitFor();
  await filter.fill("图表");
  await page.getByRole("button", { name: "图表索引" }).click();
  await text.locator("#examples").waitFor();
});

test("Publisher page labels open their fragment and support returning to the reading position", async (t) => {
  const bookInfo = { ...book.info, pages: [
    { label: "iv", target: { path: paths.first, fragment: "para-18" } },
    { label: "A-3", target: { path: paths.second, fragment: "examples" } },
  ] };
  const { page, text, state } = await browserReader(t, { savedSidebar: "contents", bookInfo });
  await text.locator("#para-23").evaluate((element) => element.scrollIntoView());
  await page.getByRole("combobox", { name: "Book page" }).selectOption({ label: "A-3" });
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await text.locator("#examples").waitFor();
  assert.equal(state.messages.filter(({ type, path }) => type === "chapter" && path === paths.second).length, 1);
  await page.locator("#back").click();
  await text.locator("#para-23").waitFor();
  const isNear = await text.locator("#para-23").evaluate((element) => Math.abs(element.getBoundingClientRect().top) < 90);
  assert.equal(isNear, true);
});

test("Duplicate page labels gain ordinals only when the chapter leaves them ambiguous", async (t) => {
  const entries = testEntries();
  entries["OPS/nav.xhtml"] = entries["OPS/nav.xhtml"].replace("</body>", '<nav epub:type="page-list"><ol>' +
    '<li><a href="Text/第一章.xhtml#para-18">iv</a></li>' +
    '<li><a href="Text/第一章.xhtml#para-34">iv</a></li>' +
    '<li><a href="Text/chapter%202.xhtml#examples">iv</a></li>' +
    '<li><a href="Text/第一章.xhtml#para-40">v</a></li></ol></nav></body>');
  const pagesBook = await Epub.open(await fixtureBytes(entries), "page-labels");
  t.after(() => pagesBook.dispose());
  const { page, text } = await browserReader(t, { savedSidebar: "contents", book: pagesBook });
  const select = page.getByRole("combobox", { name: "Book page" });
  const expected = ["iv · Chapter 1 of 4 (1)", "iv · Chapter 1 of 4 (2)", "iv · Chapter 2 of 4", "v"];
  assert.deepEqual(await select.locator("option").allTextContents(), expected);
  await select.selectOption({ label: expected[1] });
  await page.getByRole("button", { name: "Go", exact: true }).click();
  assert.ok(await text.locator("#para-34").evaluate((element) => Math.abs(element.getBoundingClientRect().top) < 20));
});

test("Keyboard cross-reference jumps focus the same-chapter and cross-chapter targets", async (t) => {
  const { page, text } = await browserReader(t, { savedSidebar: "contents" });
  await text.getByRole("link", { name: "返回日志细节" }).press("Enter");
  await text.locator("#para-18:focus").waitFor();
  assert.equal(await text.locator("#para-18").getAttribute("tabindex"), "-1");
  await text.getByRole("link", { name: "继续阅读第二章" }).press("Enter");
  await text.locator("#examples:focus").waitFor();
  assert.equal(await page.locator('#toc button[aria-current="location"]').innerText(), "恢复示例");
});

test("A short reading pane can scroll its final text above the footer", async (t) => {
  const input = await Epub.open(await fixtureBytes(testEntries({
    extra: '<p id="last-line" style="margin:0">The final line of this chapter.</p>',
  })), "short-reading-pane");
  t.after(() => input.dispose());
  const { page, text } = await browserReader(t, { book: input, viewport: { width: 340, height: 185 } });
  const last = await text.locator("#last-line").evaluate((paragraph) => {
    const doc = paragraph.ownerDocument;
    doc.scrollingElement.scrollTo(0, doc.scrollingElement.scrollHeight);
    const range = doc.createRange();
    range.selectNodeContents(paragraph);
    const rect = range.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom };
  });
  const frame = await page.locator("#chapter").boundingBox();
  const footer = await page.locator(".reading-footer").boundingBox();
  assert.ok(frame.y + frame.height <= footer.y + 1);
  assert.ok(last.top >= 0 && frame.y + last.bottom <= footer.y + 1);
});

test("A short footnote preview shows the first line and both actions at up to 200% text size", async (t) => {
  for (const [height, size] of [[225, "100"], [225, "200"], [185, "200"]]) {
    const { page, text } = await browserReader(t, { viewport: { width: 340, height } });
    await page.locator("#appearance-button").click();
    await page.locator("#size").fill(size);
    await page.locator("#appearance-button").click();
    const source = text.getByRole("link", { name: "术语脚注" });
    await source.press("Enter");
    const preview = page.frameLocator("#footnote-content");
    const paragraph = preview.locator("#wal-note p");
    await paragraph.waitFor();
    const showsFirstLine = () => paragraph.evaluate((node) => {
      const range = new Range();
      range.selectNodeContents(node);
      return range.getClientRects()[0].bottom <= innerHeight;
    });
    assert.ok(await showsFirstLine(), `the first line should be in view at ${size}% in a ${height}px editor`);
    assert.equal(await preview.locator("body").evaluate((node) => getComputedStyle(node).zoom), String(Number(size) / 100));
    const dialog = page.getByRole("dialog", { name: "Footnote" });
    assert.ok(await dialog.evaluate((node) => node.scrollHeight === node.clientHeight));
    assert.equal(await dialog.getByRole("button", { name: "Close" }).evaluate((node) => node === document.activeElement), true);
    if (size === "200") {
      await page.setViewportSize({ width: 340, height: 400 });
      assert.ok(await showsFirstLine(), "the zoomed text should stay in view after resizing");
    }
    await dialog.getByRole("button", { name: "Close" }).press("Escape");
    assert.equal(await source.evaluate((node) => node === node.ownerDocument.activeElement), true);
  }
});

test("Footnote previews show the referenced passage, use reader typography and restore keyboard focus", async (t) => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 468, height: 650 } });
  await page.locator("#appearance-button").click();
  await page.locator('#theme [data-theme="dark"]').click();
  await page.locator('#font [data-font="sans"]').click();
  await page.locator("#size").fill("145");
  await page.locator("#appearance-button").click();
  const source = text.getByRole("link", { name: "术语脚注" });
  await source.focus();
  const origin = await source.evaluate((node) => node.ownerDocument.scrollingElement.scrollTop);
  await source.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Footnote" });
  await dialog.waitFor();
  const preview = page.frameLocator("#footnote-content");
  await preview.locator("#wal-note").waitFor();
  assert.match(await preview.locator("body").innerText(), /Write-ahead logging/);
  assert.equal(await preview.locator("#second-note").count(), 0);
  const appearance = await preview.locator("#wal-note p").evaluate((node) => ({
    font: getComputedStyle(node).fontFamily,
    color: getComputedStyle(node).color,
    zoom: getComputedStyle(node.ownerDocument.body).zoom,
  }));
  assert.match(appearance.font, /system-ui/);
  assert.equal(appearance.color, "rgb(224, 229, 226)");
  assert.equal(appearance.zoom, "1.45");
  await preview.locator("p").click();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await source.evaluate((node) => node.ownerDocument.activeElement === node));
  assert.equal(await source.evaluate((node) => node.ownerDocument.scrollingElement.scrollTop), origin);

  await text.getByRole("link", { name: "行内脚注" }).click();
  await preview.getByText("本章脚注内容。").waitFor();
  assert.equal(await preview.locator("#inline-note").getAttribute("aria-hidden"), null);
  assert.equal(state.messages.filter((message) => message.type === "footnote").length, 1);
  await dialog.getByRole("button", { name: "Close" }).click();
  await text.getByRole("link", { name: "缺失脚注" }).click();
  await dialog.getByText("No preview is available for this note.").waitFor();
  assert.deepEqual(state.errors, []);
});

test("An opened hidden note stays visible across appearance changes and bookmark jumps", async (t) => {
  const { page, text, state } = await browserReader(t);
  await text.getByRole("link", { name: "术语脚注" }).click();
  await page.frameLocator("#footnote-content").locator("#wal-note").waitFor();
  await page.getByRole("button", { name: "Read in chapter" }).click();
  await text.locator("#wal-note").waitFor();
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.locator('#theme [data-theme="sepia"]').click();
  await page.getByRole("button", { name: "Appearance" }).click();
  assert.ok(await text.locator("#wal-note").isVisible());
  await page.getByRole("button", { name: "Bookmarks", exact: true }).click();
  await page.getByRole("button", { name: "Bookmark this position" }).click();
  await page.getByText("Bookmark saved.", { exact: true }).waitFor();
  await page.locator("#back").click();
  await text.locator("#start").waitFor();
  const mark = page.locator("#bookmarks-list").getByRole("button", { name: /Supplemental section.*术语/ });
  await mark.click();
  await text.locator("#wal-note").waitFor();
  assert.deepEqual(state.errors, []);
});

test("Nested note links reuse the preview and Escape returns to the original reading reference", async (t) => {
  const entries = testEntries();
  entries[paths.notes] = entries[paths.notes]
    .replace("Write-ahead logging 的缩写是 WAL。</p>",
      'Write-ahead logging 的缩写是 WAL。<a epub:type="noteref" href="#second-note">Nested note</a></p>')
    .replace("Another footnote.</p>", 'Another footnote. ' +
      '<a role="doc-noteref" href="chapter%202.xhtml#remote-note">Remote note</a> ' +
      '<a href="chapter%202.xhtml#examples">Related heading</a></p>');
  entries[paths.second] = entries[paths.second].replace("</body>",
    '<aside id="remote-note" role="doc-footnote" hidden><p>Footnote from another chapter.</p></aside></body>');
  const nestedBook = await Epub.open(await fixtureBytes(entries), "nested-footnotes");
  t.after(() => nestedBook.dispose());
  const { page, text, state } = await browserReader(t, { book: nestedBook });
  const opener = text.getByRole("link", { name: "术语脚注" });
  const dialog = page.getByRole("dialog", { name: "Footnote" });
  const preview = page.frameLocator("#footnote-content");

  await opener.press("Enter");
  await preview.getByRole("link", { name: "Nested note" }).press("Enter");
  await preview.locator("#second-note").waitFor();
  assert.equal(state.messages.filter(({ type }) => type === "footnote").length, 1);
  await preview.getByText("Remote note", { exact: true }).press("Enter");
  await preview.getByText("Footnote from another chapter.", { exact: true }).waitFor();
  assert.equal(await dialog.isVisible(), true);
  assert.equal(state.messages.filter(({ type }) => type === "chapter").length, 1);
  assert.deepEqual(state.messages.filter(({ type }) => type === "footnote").map(({ path }) => path), [paths.notes, paths.second]);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await opener.evaluate((node) => node.ownerDocument.activeElement === node));

  await page.keyboard.press("Enter");
  await preview.getByRole("link", { name: "Nested note" }).press("Enter");
  await preview.getByRole("link", { name: "Related heading" }).press("Enter");
  await dialog.waitFor({ state: "hidden" });
  await text.locator("#examples:focus").waitFor();
  assert.deepEqual(state.errors, []);
});

test("A footnote can reference an image directly", async (t) => {
  const { page, text } = await browserReader(t);
  await text.getByRole("link", { name: "图像脚注" }).click();
  const note = page.frameLocator("#footnote-content").getByRole("img", { name: "図の注釈" });
  await note.waitFor({ timeout: 2000 });
  assert.equal(await note.evaluate(async (image) => { await image.decode(); return image.naturalWidth; }), 480);
});

test("A cross-reference opens every collapsed disclosure above its target", async (t) => {
  const { page, text, state } = await browserReader(t);
  const target = text.locator("#nested-answer");
  assert.equal(await target.isVisible(), false);
  await text.getByRole("link", { name: "Open derivation" }).press("Enter");
  await target.waitFor();
  assert.equal(await text.locator("details[open]").count(), 2);
  assert.equal(await target.evaluate((node) => node === node.ownerDocument.activeElement), true);
  await page.locator("#back").click();
  assert.equal(await page.locator("#back").isVisible(), false);
  assert.deepEqual(state.errors, []);
});

test("Closing a footnote ignores its late response", async (t) => {
  const { page, text, state } = await browserReader(t, { noteDelay: 300 });
  await text.getByRole("link", { name: "术语脚注" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await new Promise((resolve) => setTimeout(resolve, 360));
  assert.equal(await page.getByRole("dialog").isVisible(), false);
  assert.equal(await page.locator("#footnote-content").isVisible(), false);
  assert.deepEqual(state.errors, []);
});

test("Bookmarks keep separate passages, survive a Webview reload, and can be removed", async (t) => {
  const { page, text, state } = await browserReader(t, { savedSidebar: "contents" });
  await page.getByRole("button", { name: "日志细节" }).click();
  await page.getByRole("button", { name: "Bookmarks", exact: true }).click();
  const add = page.getByRole("button", { name: "Bookmark this position" });
  await add.click();
  await page.getByText("Bookmark saved.", { exact: true }).waitFor();
  await add.click();
  await page.getByText("This passage is already bookmarked.").waitFor();
  await text.locator("#para-28").evaluate((node) => node.scrollIntoView({ block: "start" }));
  await add.click();
  await page.locator("#bookmarks-list li:nth-child(2)").waitFor();
  assert.equal(state.bookmarks.length, 2);

  await page.reload();
  await text.locator("#start").waitFor();
  assert.equal(await page.getByRole("button", { name: "Bookmarks", exact: true }).getAttribute("aria-expanded"), "true");
  const list = page.locator("#bookmarks-list");
  await list.getByRole("button", { name: /Chapter 1.*段落 18/ }).click();
  const top = await text.locator("#para-18").evaluate((node) => node.getBoundingClientRect().top);
  assert.ok(Math.abs(top) < 65, "bookmark returns to the same paragraph");
  await list.getByRole("button", { name: /Remove bookmark.*段落 18/ }).click();
  await page.getByText("Bookmark removed.", { exact: true }).waitFor();
  assert.equal(await list.locator("li").count(), 1);
  assert.deepEqual(state.errors, []);
});

test("Typography and re-open preserve the paragraph in view, dark mode respects contrast", async (t) => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 1040, height: 690 } });
  await text.locator("#para-21").evaluate((node) => node.scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => document.querySelector("#progress").textContent !== "Chapter 1 of 4  ·  0%");
  await page.locator("#bookmarks-button").click();
  await page.locator("#add-bookmark").click();
  await page.getByText("Bookmark saved.", { exact: true }).waitFor();
  assert.equal(state.bookmarks[0].position.block, Number(await text.locator("#para-21").getAttribute("data-spine-block")));
  await page.locator("#appearance-button").click();
  await page.locator('#theme [data-theme="dark"]').click();
  await page.locator('#font [data-font="sans"]').click();
  await page.locator("#size").fill("145");
  await page.locator("#layout-button").click();
  await page.locator("#spacing").fill("1.95");

  const typography = await text.locator("#para-21").evaluate((node) => ({
    top: node.getBoundingClientRect().top,
    color: getComputedStyle(node).color,
    font: getComputedStyle(node).fontFamily,
    lineHeight: parseFloat(getComputedStyle(node).lineHeight),
    zoom: getComputedStyle(node.ownerDocument.body).zoom,
  }));
  assert.ok(Math.abs(typography.top) < 65, JSON.stringify(typography));
  assert.equal(typography.color, "rgb(224, 229, 226)");
  assert.match(typography.font, /system-ui/);
  assert.ok(typography.lineHeight > 31);
  assert.equal(typography.zoom, "1.45");
  await page.locator("#publisher").uncheck();
  assert.equal(await text.locator("#intro").evaluate((node) => getComputedStyle(node).fontStyle), "normal");

  await page.reload();
  await text.locator("#para-21").waitFor();
  const top = await text.locator("#para-21").evaluate((node) => node.getBoundingClientRect().top);
  assert.ok(Math.abs(top) < 65, "paragraph restored, top = " + top);
  assert.deepEqual(state.errors, []);
});

test("Chapter arrow shortcuts preserve sidebar focus and work in the reading area", async (t) => {
  const { page, text, state } = await browserReader(t, { savedSidebar: "contents", delay: 280 });
  const toc = page.getByRole("button", { name: "恢复示例", exact: true });
  await toc.press("ArrowRight");
  assert.equal(await page.locator("#stage").getAttribute("aria-busy"), "false");
  assert.equal(await toc.evaluate((node) => node === document.activeElement), true);
  await text.locator("#start").click();
  await page.keyboard.press("ArrowRight");
  await text.locator("#examples").waitFor();
  assert.equal(state.messages.filter((entry) => entry.type === "chapter" && entry.path === paths.second).length, 1);
});

async function atChapterEnd(page, text, remaining = 0) {
  await text.locator("#start").evaluate((_, left) => {
    scrollTo(0, document.documentElement.scrollHeight - innerHeight - left);
  }, remaining);
  const box = await page.locator("#stage").boundingBox();
  await page.mouse.move(box.x + box.width * .65, box.y + box.height / 2);
  return box.height;
}

// Measure the actual documents in stage coordinates. An instant whole-frame
// replacement or a blank loading page cannot satisfy this assertion.
async function checkJoin(page, amount) {
  await page.waitForFunction(pixels => {
    const stage = document.querySelector("#stage");
    const visible = [...stage.querySelectorAll("iframe:not([inert])")];
    const first = visible.find(f => f.contentDocument.getElementById("start"));
    const second = visible.find(f => f.contentDocument.getElementById("examples"));
    if (!first || !second) return false;
    const a = first.getBoundingClientRect(), b = second.getBoundingClientRect();
    return Math.abs(stage.getBoundingClientRect().top - a.top - pixels) <= 1 &&
      Math.abs(a.bottom - b.top) <= 1 && first.contentWindow.scrollY > 0 && second.contentWindow.scrollY === 0;
  }, amount, { timeout: 2200 });
}

test("A single wheel event carries its unused pixels into pre-rendered text and reverses in place", async t => {
  const input = await Epub.open(await fixtureBytes(), "boundary");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input, prefetch: true, delay: 1500 });
  const height = await atChapterEnd(page, text, 37);
  await page.waitForFunction(() => {
    const cached = document.querySelector("#stage iframe[inert]");
    return cached?.contentDocument.getElementById("examples");
  });
  await page.evaluate(() => {
    window.lastLine = document.querySelector("#chapter").contentDocument.body.lastElementChild;
    window.nextTitle = document.querySelector("#stage iframe[inert]").contentDocument.querySelector("h1");
  });
  await page.mouse.wheel(0, 197);
  await checkJoin(page, 160);
  const visibleText = await page.evaluate(() => [window.lastLine, window.nextTitle].map(node => {
    const inner = node.getBoundingClientRect();
    const frame = node.ownerDocument.defaultView.frameElement;
    const y = frame.getBoundingClientRect().top + inner.top;
    return node.isConnected && document.elementFromPoint(frame.getBoundingClientRect().left + 100, y + 1) === frame;
  }));
  assert.deepEqual(visibleText, [true, true]);
  await page.mouse.wheel(0, 95);
  await checkJoin(page, 255);
  await page.mouse.wheel(0, -60);
  await checkJoin(page, 195);
  await page.mouse.wheel(0, Math.round(height * .6) - 195);
  await text.locator("#examples").waitFor();
  await page.mouse.wheel(0, -Math.round(height * .6));
  await text.locator("#start").waitFor();
  await page.waitForFunction(() => document.querySelector("#stage iframe[inert]")?.contentDocument.contains(window.nextTitle));
  assert.equal(await page.evaluate(() => document.querySelector("#chapter").contentDocument.contains(window.lastLine)), true);
  assert.deepEqual(state.messages.filter(({ type }) => type === "chapter").map(({ path }) => path), [paths.first]);
  assert.deepEqual(state.errors, []);
});

test("A late chapter keeps the current page, accumulates wheel deltas and reuses it on return", async t => {
  const { page, text, state } = await browserReader(t, { delay: 250 });
  const height = await atChapterEnd(page, text);
  await page.waitForFunction(() => document.querySelector("#progress-bar").value >= 24);
  assert.ok(state.messages.some(({ type, path }) => type === "prefetchChapter" && path === paths.second));
  await page.mouse.wheel(0, 120);
  await page.mouse.wheel(0, 120);
  assert.ok(await text.locator("#start").count());
  await checkJoin(page, 240);
  await page.mouse.wheel(0, height - 240);
  await text.locator("#examples").waitFor();
  assert.equal(await page.getByRole("button", { name: "Previous page" }).isEnabled(), true);
  assert.equal(await page.getByRole("button", { name: "Next page" }).isEnabled(), true);
  await page.mouse.wheel(0, -180);
  await checkJoin(page, height - 180);
  await page.mouse.wheel(0, -(height - 180));
  await text.locator("#start").waitFor();
  assert.ok(await text.locator("html").evaluate((root) => root.scrollHeight - root.clientHeight - scrollY <= 2));
  assert.deepEqual(state.messages.filter(({ type }) => type === "chapter").map(({ path }) => path), [paths.first, paths.second]);
  assert.deepEqual(state.errors, []);
});

test("Turning around while waiting for a remote chapter cancels the crossing", async t => {
  const { page, text, state } = await browserReader(t, { delay: 280 });
  await atChapterEnd(page, text);
  await page.mouse.wheel(0, 100);
  await page.mouse.wheel(0, -120);
  await page.waitForFunction(() => {
    const root = document.querySelector("#chapter").contentDocument.scrollingElement;
    return root.scrollHeight - root.clientHeight - root.scrollTop > 100;
  });
  await page.waitForTimeout(330);
  assert.equal(await page.locator("#stage").getAttribute("aria-busy"), "false");
  assert.equal(await text.locator("#start").count(), 1);
  assert.equal(state.position.path, paths.first);
  assert.deepEqual(state.errors, []);
});

test("One continuous gesture can cross a short chapter into a repeated spine entry without replacing the screen", async t => {
  const input = await Epub.open(await fixtureBytes(repeatedSpineEntries()), "continuous-repeat");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input, prefetch: true });
  const height = await atChapterEnd(page, text);
  await page.waitForFunction(() => document.querySelector("#stage iframe[inert]")?.contentDocument.getElementById("examples"));
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 90);
  await text.locator("#examples").waitFor();
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 90);
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("spine-test-state")).position?.occurrence === 2);
  await text.locator("#start").waitFor();
  assert.ok(await page.locator("#stage iframe").count() <= 3);
  await page.locator("#bookmarks-button").click();
  await page.locator("#add-bookmark").click();
  assert.equal(state.bookmarks[0].position.occurrence, 2);
  await page.locator("#bookmarks-button").click();
  await page.locator("#chapter").hover();
  await page.mouse.wheel(0, -Math.ceil(height * .85));
  await text.locator("#examples").waitFor();
  assert.deepEqual(state.errors, []);
});

test("Clicking text in the lower half of a chapter join saves the excerpt in that chapter", async t => {
  const input = await Epub.open(await fixtureBytes(), "flow-selection");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input, prefetch: true });
  await atChapterEnd(page, text);
  await page.mouse.wheel(0, 250);
  await checkJoin(page, 250);
  const point = await page.evaluate(() => {
    const frame = [...document.querySelectorAll("#stage iframe")].find(f => f.contentDocument.getElementById("examples"));
    const line = frame.contentDocument.querySelector("h1");
    const r = line.getBoundingClientRect(), box = frame.getBoundingClientRect();
    return { x: box.left + r.left + 32, y: box.top + r.top + r.height / 2 };
  });
  await page.mouse.click(point.x, point.y);
  await text.locator("#examples").waitFor();
  await text.locator("h1").evaluate(node => getSelection().selectAllChildren(node));
  const action = page.locator("#save-excerpt");
  await action.waitFor();
  const box = await action.boundingBox();
  assert.ok(Math.abs(box.y - point.y) < 115, JSON.stringify({ point, box }));
  await action.click();
  await page.waitForFunction(() => document.querySelector("#text-status").textContent);
  assert.equal(state.bookmarks.length, 1);
  assert.equal(state.bookmarks[0].position.path, paths.second);
  assert.match(state.bookmarks[0].label, /WAL/);
  assert.deepEqual(state.errors, []);
});

test("Flowing chapters retain a nested scrollport, respond to small trackpad deltas and switch to Pages", async t => {
  const entries = testEntries({ extra: '<pre id="inner" style="max-height:80px;overflow:auto">' + 'abc\n'.repeat(50) + '</pre>' });
  entries[paths.second] = entries[paths.second].replace("</body>", "<p>日志与恢复</p>".repeat(60) + "</body>");
  const input = await Epub.open(await fixtureBytes(entries), "flow-keys");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input, prefetch: true });
  const height = await atChapterEnd(page, text);
  await page.waitForFunction(() => document.querySelector("#stage iframe[inert]")?.contentDocument.getElementById("examples"));
  await text.locator("#inner").hover();
  await page.mouse.wheel(0, 100);
  await page.waitForFunction(() => document.querySelector("#chapter").contentDocument.getElementById("inner").scrollTop > 0);
  assert.equal(await page.locator("#stage iframe:not([inert])").count(), 1);
  const stage = await page.locator("#stage").boundingBox();
  await page.mouse.click(stage.x + 20, stage.y + 100);
  await text.locator("body").evaluate(body => {
    for (let i = 0; i < 100; i++) body.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: .5 }));
  });
  await checkJoin(page, 50);
  await page.keyboard.press("ArrowDown");
  await checkJoin(page, 90);
  await page.keyboard.press("PageDown");
  await text.locator("#examples").waitFor();
  assert.ok(Math.abs(await text.locator("html").evaluate(() => scrollY) - (90 - height * .1)) <= 1);
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator('#pagination [data-pagination="pages"]').click();
  await page.waitForFunction(() => document.querySelector("#chapter").contentDocument.documentElement.hasAttribute("data-spine-pages"));
  assert.equal(await page.locator("#stage iframe").count(), 1);
  assert.deepEqual(state.errors, []);
});

test("A publisher-constrained body scrolls, saves its passage, and turns at its own edge", async (t) => {
  const entries = testEntries();
  entries["OPS/Styles/main.css"] += "html { overflow:hidden } body { max-height:360px; overflow-y:auto }";
  const input = await Epub.open(await fixtureBytes(entries), "body-scroll-fixture");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input });
  const start = text.locator("#start");
  const body = text.locator("body");
  await start.click();
  await page.mouse.wheel(0, 250);
  await page.waitForFunction(() => document.querySelector("#chapter").contentDocument.body.scrollTop > 0);
  await page.waitForFunction(() => document.querySelector("#progress-bar").value > 0 &&
    document.querySelector("#progress-bar").value < 25);
  assert.equal(await text.locator("html").evaluate((node) => node.scrollTop), 0);
  const beforePageDown = await body.evaluate((node) => node.scrollTop);
  await page.keyboard.press("PageDown");
  await page.waitForFunction((previous) => document.querySelector("#chapter").contentDocument.body.scrollTop > previous,
    beforePageDown);
  await new Promise((resolve) => setTimeout(resolve, 350));

  const paragraph = text.locator("#para-21");
  const block = Number(await paragraph.getAttribute("data-spine-block"));
  await paragraph.evaluate((node) => node.scrollIntoView({ block: "start" }));
  await page.waitForFunction((block) => JSON.parse(sessionStorage.getItem("spine-test-state")).position?.block === block, block);
  await page.locator("#appearance-button").click();
  await page.locator("#size").fill("145");
  const passageTop = () => paragraph.evaluate((node) => node.getBoundingClientRect().top - node.ownerDocument.body.getBoundingClientRect().top);
  assert.ok(Math.abs(await passageTop()) < 20);
  await page.reload();
  await paragraph.waitFor();
  assert.ok(Math.abs(await passageTop()) < 20);

  const atEnd = () => body.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop <= 2);
  await body.evaluate((node) => { node.scrollTop = node.scrollHeight; });
  assert.ok(await atEnd());
  const { x, y, width, height } = await body.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.wheel(0, 120);
  await text.locator("#examples").waitFor();
  await page.mouse.wheel(0, -120);
  await start.waitFor();
  assert.ok(await atEnd());
  assert.deepEqual(state.errors, []);
});

test("Reading progress prefers a scrollable root over an inner body", async (t) => {
  for (const overflow of ["auto", "hidden"]) {
    const entries = testEntries();
    entries["OPS/Styles/main.css"] += `html { min-height:1500px;overflow:${overflow} } body { max-height:340px;overflow-y:auto }`;
    const input = await Epub.open(await fixtureBytes(entries), "root-scroll-fixture");
    t.after(() => input.dispose());
    const { page, text, state } = await browserReader(t, { book: input });
    const root = text.locator("html");
    assert.ok(await root.evaluate((node) => node.scrollHeight - node.clientHeight > 500));
    await text.locator("#start").hover();
    await page.mouse.wheel(0, 240);
    await page.waitForFunction(() => document.querySelector("#chapter").contentDocument.body.scrollTop > 0);
    assert.equal(await root.evaluate((node) => node.scrollTop), 0);
    if (overflow === "auto") {
      assert.equal(await page.locator("#progress-bar").evaluate((node) => node.value), 0);
      const { x, y, width, height } = await page.locator("#chapter").boundingBox();
      await page.mouse.move(x + width / 2, y + height - 30);
      await page.mouse.wheel(0, 260);
      await page.waitForFunction(() => document.querySelector("#chapter").contentWindow.scrollY > 0);
    }
    await page.waitForFunction(() => document.querySelector("#progress-bar").value > 0);
    assert.deepEqual(state.errors, []);
  }
});

test("Links to the start of the current chapter reset the publisher scrollport", async (t) => {
  const entries = testEntries({ extra: '<p><a href="第一章.xhtml">Chapter start</a> ' +
    '<a href="#missing-fragment">Missing anchor</a></p>' });
  entries["OPS/Styles/main.css"] += "html { overflow:hidden } body { max-height:360px; overflow-y:auto }";
  const input = await Epub.open(await fixtureBytes(entries), "body-scroll-anchor-fixture");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input });
  const scrollTop = () => text.locator("body").evaluate((node) => node.scrollTop);
  for (const name of ["Chapter start", "Missing anchor"]) {
    const link = text.getByRole("link", { name, exact: true });
    await link.scrollIntoViewIfNeeded();
    assert.ok(await scrollTop() > 500);
    await link.click();
    assert.equal(await scrollTop(), 0);
    await page.locator("#back").click();
    assert.ok(await scrollTop() > 500);
  }
  assert.deepEqual(state.messages.filter(({ type }) => type === "chapter").map(({ path }) => path), [paths.first]);
});

test("Page and Space keys scroll within chapters and cross edges once per press in RTL books", async (t) => {
  const { page, text, state } = await browserReader(t, { bookInfo: { ...book.info, rtl: true }, delay: 250 });
  const root = text.locator("html");
  const atBottom = () => page.waitForFunction(() => {
    const scrolling = document.querySelector("#chapter").contentDocument.scrollingElement;
    return scrolling.scrollHeight - scrolling.clientHeight - scrolling.scrollTop <= 2;
  });
  const chapterRequests = () => state.messages.filter(({ type }) => type === "chapter").map(({ path }) => path);
  await text.locator("#start").click();

  for (const [forward, backward] of [["PageDown", "PageUp"], ["Space", "Shift+Space"]]) {
    await page.keyboard.press(forward);
    await page.waitForFunction(() => document.querySelector("#chapter").contentWindow.scrollY > 0);
    assert.ok(await root.evaluate((node) => node.scrollHeight - node.clientHeight - scrollY > 2));
    await page.keyboard.press(backward);
    await page.waitForFunction(() => document.querySelector("#chapter").contentWindow.scrollY === 0);
  }
  await page.keyboard.press("PageUp");
  assert.deepEqual(chapterRequests(), [paths.first]);

  await page.keyboard.press("End");
  await atBottom();
  await page.keyboard.down("PageDown");
  await text.locator("#examples").waitFor();
  await page.keyboard.down("PageDown");
  await page.keyboard.up("PageDown");
  assert.equal(await page.locator("#stage").getAttribute("aria-busy"), "false");
  assert.equal(await page.locator("#chapter").evaluate((node) => node === document.activeElement), true);
  assert.deepEqual(chapterRequests(), [paths.first, paths.second]);

  await page.keyboard.press("PageUp");
  await text.locator("#start").waitFor();
  await atBottom();
  await page.keyboard.press("Space");
  await text.locator("#examples").waitFor();
  await page.keyboard.press("Shift+Space");
  await text.locator("#start").waitFor();
  await atBottom();
  assert.deepEqual(chapterRequests(), [paths.first, paths.second, paths.first, paths.second, paths.first]);
  assert.deepEqual(state.errors, []);
});

for (const [selector, flow, sign] of [["html", "vertical-rl", -1], ["body", "vertical-lr", 1]]) {
  test(`Vertical text follows the ${selector} ${flow} reading direction and restores its paragraph`, async (t) => {
    const entries = testEntries({ rtl: sign < 0 });
    entries["OPS/book.opf"] = entries["OPS/book.opf"].replace("zh-CN", "ja");
    const paragraphs = Array.from({ length: 36 }, (_, index) =>
      `<p>第${index + 1}段。これは縦書きの電子書籍の本文です。順番に最後の段落まで読みます。</p>`).join("");
    entries[paths.first] = xhtml('<h1 id="start">はじめに</h1>' + paragraphs,
      `<style>${selector} { writing-mode: ${flow} } body { height: 75vh }</style>`).replace("zh-CN", "ja");
    const verticalBook = await Epub.open(await fixtureBytes(entries), "vertical-text");
    t.after(() => verticalBook.dispose());
    const { page, text, state } = await browserReader(t, { book: verticalBook, viewport: { width: 630, height: 710 } });
    await page.locator("#appearance-button").click();
    await page.locator("#layout-button").click();
    assert.ok(await page.locator("#measure").isHidden());
    await page.locator("#spacing").fill("2.05");
    assert.ok(await text.locator("p").first().evaluate(p => Math.abs(parseFloat(getComputedStyle(p).lineHeight) / parseFloat(getComputedStyle(p).fontSize) - 2.05) < .01));
    await page.locator("#reset").click();
    await page.keyboard.press("Escape");
    const chapterRequests = () => state.messages.filter(({ type }) => type === "chapter").map(({ path }) => path);
    const readOffset = (value) => value.locator("html").evaluate((node, axis) => axis * node.ownerDocument.defaultView.scrollX, sign);
    const waitAtEnd = () => page.waitForFunction((axis) => {
      const doc = document.querySelector("#chapter").contentDocument;
      return doc.scrollingElement.scrollWidth - doc.scrollingElement.clientWidth - axis * doc.defaultView.scrollX <= 2;
    }, sign);

    await text.locator("#start").click();
    const bounds = await page.locator("#chapter").boundingBox();
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.wheel(0, 440);
    await page.waitForFunction((axis) => axis * document.querySelector("#chapter").contentWindow.scrollX > 0, sign);
    assert.deepEqual(chapterRequests(), [paths.first]);

    const afterWheel = await readOffset(text);
    await page.keyboard.press("Space");
    assert.ok(await readOffset(text) > afterWheel);
    await page.waitForFunction(() => {
      const position = JSON.parse(sessionStorage.getItem("spine-test-state"))?.position;
      return position?.block !== undefined && position.fraction > .2;
    });
    assert.ok(Number(await page.locator("#progress-bar").getAttribute("value")) > 0);
    const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("spine-test-state")).position);
    const restored = await browserReader(t, { book: verticalBook, position: saved, viewport: { width: 570, height: 620 } });
    const passage = restored.text.locator(`[data-spine-block="${saved.block}"]`);
    const distance = await passage.evaluate((node, { axis, offset }) => {
      const rect = node.getBoundingClientRect();
      const start = axis < 0 ? node.ownerDocument.documentElement.clientWidth - rect.right : rect.left;
      return Math.abs(start + rect.width * offset - 12);
    }, { axis: sign, offset: saved.offset });
    assert.ok(distance < 3, "saved passage remained aligned to the reading edge");

    await page.keyboard.press("End");
    await waitAtEnd();
    await page.mouse.wheel(0, 120);
    await text.locator("#examples").waitFor();
    await page.keyboard.press("PageUp");
    await text.locator("#start").waitFor();
    await waitAtEnd();
    assert.deepEqual(chapterRequests(), [paths.first, paths.second, paths.first]);
    assert.deepEqual(state.errors, []);
  });
}

test("Keyboard chapter turns respect focused controls, nested scroll areas, and selected text", async (t) => {
  const entries = testEntries({ extra: '<p id="edge-text">Select this text</p>' +
    '<details id="edge-details"><summary>Keyboard details</summary><p>Summary content</p></details>' +
    '<pre id="edge-scroll" style="max-height:120px;overflow:auto;overscroll-behavior:contain">' +
    'Scrollable example\n'.repeat(40) + '</pre>' });
  const input = await Epub.open(await fixtureBytes(entries), "keyboard-fixture");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input });
  const chapter = page.locator("#chapter");
  const atBottom = () => page.waitForFunction(() => {
    const scrolling = document.querySelector("#chapter").contentDocument.scrollingElement;
    return scrolling.scrollHeight - scrolling.clientHeight - scrolling.scrollTop <= 2;
  });
  await text.locator("#start").click();
  await page.keyboard.press("End");
  await atBottom();

  await page.locator("#contents-button").click();
  const contents = page.locator("#contents-button");
  await contents.press("PageDown");
  await contents.press("Space");
  assert.equal(await contents.getAttribute("aria-expanded"), "false");
  assert.equal(await contents.evaluate((node) => node === document.activeElement), true);
  await atBottom();

  // A rapid toggle may force the narrower layout before ResizeObserver sees it.
  await contents.evaluate(button => {
    button.click();
    void document.querySelector("#chapter").contentDocument.scrollingElement.scrollHeight;
    button.click();
  });
  await atBottom();

  const details = text.locator("#edge-details");
  const summary = details.locator("summary");
  await summary.press("PageDown");
  await summary.press("Space");
  assert.equal(await details.evaluate((node) => node.open), true);
  assert.equal(await summary.evaluate((node) => node === node.ownerDocument.activeElement), true);
  await summary.press("Space");
  await atBottom();

  const selected = text.locator("#edge-text");
  await selected.evaluate((node) => {
    const doc = node.ownerDocument;
    doc.activeElement.blur();
    doc.getSelection().selectAllChildren(node);
  });
  await page.keyboard.press("Space");
  assert.equal(await selected.evaluate((node) => node.ownerDocument.getSelection().toString()), "Select this text");
  await selected.evaluate((node) => node.ownerDocument.getSelection().removeAllRanges());

  const scroller = text.locator("#edge-scroll");
  await scroller.press("PageDown");
  await page.waitForFunction(() => document.querySelector("#chapter").contentDocument.querySelector("#edge-scroll").scrollTop > 0);
  await scroller.evaluate((node) => { node.scrollTop = node.scrollHeight; });
  await scroller.press("PageDown");
  await atBottom();
  assert.equal(await chapter.evaluate((node) => node.contentDocument.activeElement.id), "edge-scroll");
  assert.equal(state.messages.filter(({ type }) => type === "chapter").length, 1);
  assert.deepEqual(state.errors, []);
});

test("Rapid navigation discards stale chapter responses and fits fixed pages", async (t) => {
  const { page, text, state } = await browserReader(t, { delay: 450 });
  await page.locator("#next").click();
  await page.locator("#next").click();
  const box = await text.locator("#fixed-heading").evaluate((node) => {
    const body = node.ownerDocument.body;
    return { width: body.getBoundingClientRect().width, frame: body.ownerDocument.documentElement.clientWidth };
  });
  assert.ok(box.width <= box.frame + 1);
  await page.locator("#appearance-button").click();
  assert.equal(await page.locator("#size-label").innerText(), "Page zoom");
  assert.equal(await page.locator("#font").isHidden(), true);
  assert.equal(await page.locator("#layout-button").isHidden(), true);
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.ok(await text.locator("#fixed-heading").isVisible());
  assert.deepEqual(state.errors, []);
});

test("A zoomed fixed-layout page pans to the far edge with the wheel", async (t) => {
  const entries = testEntries();
  entries[paths.fixed] = entries[paths.fixed].replace("</body>",
    '<p id="page-corner" style="position:absolute;right:12px;bottom:12px">Artwork detail</p></body>');
  const book = await Epub.open(await fixtureBytes(entries), "fixed-zoom");
  t.after(() => book.dispose());
  const { page, text, state } = await browserReader(t, { book, viewport: { width: 470, height: 620 } });
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await page.locator("#next").click();
  await text.locator("#fixed-heading").waitFor();
  await page.locator("#appearance-button").click();
  await page.locator("#size").fill("180");
  await page.locator("#appearance-button").click();

  const bounds = await page.locator("#chapter").boundingBox();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.wheel(800, 0);
  await page.waitForFunction(() => document.querySelector("#chapter").contentWindow.scrollX > 5);
  await page.mouse.wheel(0, 800);
  await page.waitForFunction(() => document.querySelector("#chapter").contentWindow.scrollY > 5);
  assert.ok(await text.locator("#page-corner").evaluate((node) => {
    const rect = node.getBoundingClientRect();
    const viewport = node.ownerDocument.documentElement;
    return rect.left >= 0 && rect.top >= 0 && rect.right <= viewport.clientWidth && rect.bottom <= viewport.clientHeight;
  }));
  assert.deepEqual(state.errors, []);
});

test("A failed chapter can be retried from the reading pane", async (t) => {
  const { page, text, state } = await browserReader(t, { chapterFailures: new Set([paths.second]) });
  await page.locator("#next").click();
  const retry = page.getByRole("button", { name: "Retry chapter" });
  await retry.waitFor();
  assert.equal(await page.locator("#stage").getAttribute("aria-busy"), "false");
  assert.equal(await page.locator("#previous").isEnabled(), true);
  await retry.press("Enter");
  await text.locator("#examples").waitFor();
  assert.equal(await retry.isVisible(), false);
  assert.equal(state.messages.filter(({ type, path }) => type === "chapter" && path === paths.second).length, 2);
  assert.deepEqual(state.errors, []);
});

test("Damaged files show a clear error and end the loading state", async (t) => {
  const { page, state } = await browserReader(t, { error: "invalidBook", chinese: true });
  await page.getByText("文件已损坏，或无法识别为 EPUB。").waitFor();
  assert.equal(await page.locator("#stage").getAttribute("aria-busy"), "false");
  assert.equal(await page.locator("#chapter").isVisible(), false);
  assert.equal(await page.locator("#retry-chapter").isVisible(), false);
  assert.deepEqual(state.errors, []);
});

async function scanReader(t, options = {}) {
  const scanned = await Epub.open(await fixtureBytes(scanEntries()), "Scanned book");
  t.after(() => scanned.dispose());
  const reader = await browserReader(t, { ...options, book: scanned });
  const { page, text } = reader;
  const show = async (number) => {
    await page.locator("#jump-button").click();
    await page.locator("#jump-number").fill(String(number));
    await page.locator("#jump-number").press("Enter");
    await page.locator("#progress").filter({ hasText: "Scan " + number + " / 541" }).waitFor();
  };
  const decode = async (number) => text.locator(`[data-spine-scan="${number}"] img[src]`).evaluate(async (img) => {
    await img.decode();
    return img.naturalWidth;
  });
  return { ...reader, show, decode };
}

test("Uninterrupted scans jump to the last page, release old blobs and reopen bookmarked pages", async (t) => {
  const { page, text, state, decode, show } = await scanReader(t, { prefetch: true });
  assert.equal(await decode(1), 48);
  assert.ok(await page.locator("#previous").isDisabled());
  await show(440);
  await decode(440);
  await page.locator("#next").click();
  await decode(441);
  assert.equal(await page.locator("#progress").innerText(), "Scan 441 / 541");
  await page.locator("#bookmarks-button").click();
  await page.locator("#add-bookmark").click();
  await page.locator("#bookmarks-list").getByText("Scan 441").first().waitFor();
  await show(541);
  assert.equal(await decode(541), 60);
  assert.ok(await text.locator("img[src]").count() <= 5);
  assert.equal(await text.locator("#page-1 img").getAttribute("src"), null);
  await text.locator("#page-541 button").click();
  await page.locator("#illustration-dialog").waitFor();
  assert.equal(await page.locator("#illustration-dialog figcaption").innerText(), "Scan 541");
  await page.keyboard.press("Escape");
  await page.locator("#back").click();
  await page.locator("#progress").filter({ hasText: "Scan 441 / 541" }).waitFor();
  await page.locator("#previous").click();
  await page.locator("#progress").filter({ hasText: "Scan 440 / 541" }).waitFor();
  await page.reload();
  await decode(440);
  await page.locator("#progress").filter({ hasText: "Scan 440 / 541" }).waitFor();
  await page.locator("#bookmarks-list li button").first().click();
  await page.locator("#progress").filter({ hasText: "Scan 441 / 541" }).waitFor();
  await page.setViewportSize({ width: 390, height: 840 });
  await page.locator("#close-sidebar").click();
  await show(541);
  await decode(541);
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await page.locator("#previous").click();
  await decode(541);
  await page.locator("#progress").filter({ hasText: "Scan 541 / 541" }).waitFor();
  assert.ok(state.messages.filter(({ type }) => type === "image").length < 35);
  assert.deepEqual(state.errors, []);
});

test("A delayed scan does not appear after a distant jump, and a failed page can retry", async (t) => {
  const first = Promise.withResolvers();
  const { page, text, state, show, decode } = await scanReader(t, {
    holdScan: { index: 0, release: first.promise }, scanFailures: new Set([540]),
  });
  await show(541);
  first.resolve();
  const retry = text.locator("#page-541 button[data-failed]");
  await retry.waitFor();
  assert.match(await retry.innerText(), /Retry/);
  await retry.click();
  assert.equal(await decode(541), 60);
  assert.equal(await text.locator("#page-1 img").getAttribute("src"), null);
  await text.locator("#page-290").evaluate((p) => p.scrollIntoView());
  await decode(290);
  await page.locator("#progress").filter({ hasText: "Scan 290 / 541" }).waitFor();
  assert.deepEqual(state.errors, []);
});

test("Focus mode keeps the same paragraph, restores the sidebar and reveals book search", async (t) => {
  const { page, text } = await browserReader(t, { savedSidebar: "contents" });
  await text.locator("#para-18").evaluate((node) => node.scrollIntoView());
  await page.waitForFunction(() => document.querySelector("#progress-bar").value > 0);
  const top = () => text.locator("#para-18").evaluate((node) => node.getBoundingClientRect().top);
  await page.locator("#focus-button").click();
  assert.equal(await page.locator(".toolbar, .sidebar, .reading-footer").first().isVisible(), false);
  assert.ok(await page.locator("#chapter").evaluate((el) => el.clientHeight >= 760));
  await page.waitForFunction(() => Math.abs(document.querySelector("#chapter").contentDocument.querySelector("#para-18").getBoundingClientRect().top) < 20);
  await page.keyboard.press("Escape");
  await page.locator("#sidebar").waitFor();
  assert.ok(Math.abs(await top()) < 28);
  await page.locator("#focus-button").click();
  await page.keyboard.press("Control+f");
  await page.locator("#search-input").waitFor();
  assert.equal(await page.locator("#leave-focus").isVisible(), false);
});

test("Jump dialog validates chapter numbers and keeps a return path from a percentage or chapter", async (t) => {
  const { page, text } = await browserReader(t, { chinese: true, viewport: { width: 350, height: 430 } });
  const jump = page.locator("#jump-button");
  await jump.click();
  const number = page.locator("#jump-number");
  await number.fill("5");
  await number.press("Enter");
  assert.equal(await page.locator("#jump-dialog").isVisible(), true);
  await page.keyboard.press("Escape");
  await page.locator("#jump-dialog").waitFor({ state: "hidden" });
  await jump.click();
  await page.locator("#jump-percent").fill("50");
  await page.locator("#jump-percent").press("Enter");
  const fraction = () => text.locator("html").evaluate((root) => scrollY / (root.scrollHeight - root.clientHeight));
  assert.ok(Math.abs(await fraction() - .5) < .005);
  await jump.click();
  await number.fill("2");
  assert.equal(await page.locator("#jump-percent").inputValue(), "0");
  await number.press("Enter");
  await text.locator("#examples").waitFor();
  await page.locator("#back").click();
  await text.locator("#start").waitFor();
  assert.ok(Math.abs(await fraction() - .5) < .005);
  await page.locator("#back").click();
  assert.equal(await fraction(), 0);
});

test("Mixed chapters open overflow artwork on demand without disturbing the paragraph", async (t) => {
  const pixels = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const entries = testEntries({ extra: '<p>' + ('<img src="' + pixels + '" alt=""/>').repeat(511) +
    '</p><figure id="overflow-figure"><img src="../Art/overflow.png" alt="Deferred diagram"/>' +
    '<figcaption lang="fr">Écriture du journal</figcaption></figure>' });
  entries["OPS/Art/overflow.png"] = illustration(68, 90);
  const sample = await Epub.open(await fixtureBytes(entries), "Overflow");
  t.after(() => sample.dispose());
  const { page, text, state } = await browserReader(t, { book: sample, scanFailures: new Set([0]) });
  const button = text.locator("#overflow-figure button");
  assert.equal(await button.innerText(), "View illustration · Deferred diagram");
  assert.equal(state.messages.some(({ type }) => type === "image"), false);
  await button.click();
  await button.filter({ hasText: /Retry/ }).waitFor();
  const position = await text.locator("body").evaluate(() => scrollY);
  await button.click();
  await page.locator("#illustration-dialog").waitFor();
  assert.equal(await page.locator("#illustration-dialog figcaption").innerText(), "Écriture du journal");
  assert.equal(await page.locator("#illustration-dialog figcaption").getAttribute("lang"), "fr");
  assert.equal(await page.locator("#illustration-dialog img").evaluate(async (img) => {
    await img.decode();
    return img.naturalWidth;
  }), 68);
  await page.keyboard.press("Escape");
  assert.equal(await text.locator("body").evaluate(() => scrollY), position);
  assert.deepEqual(state.errors, []);
});

test("Save an excerpt in a split, reload and locate the selected occurrence across inline markup", async (t) => {
  const entries = testEntries({ extra: '<p id="repeat">same words and <b>same</b> <i>words</i> in context.</p>' });
  const sample = await Epub.open(await fixtureBytes(entries), "repeated phrase");
  t.after(() => sample.dispose());
  const { page, text, state } = await browserReader(t, { book: sample, viewport: { width: 392, height: 515 } });
  await text.locator("#repeat").evaluate(p => {
    p.scrollIntoView({ block: "center" });
    getSelection().setBaseAndExtent(p.querySelector("i").firstChild, 5, p.querySelector("b").firstChild, 0);
  });
  const save = page.getByRole("button", { name: "Save excerpt" });
  await save.waitFor();
  const box = await page.locator("#text-actions").boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 392 && box.y > 0 && box.y + box.height < 515);
  await save.click();
  await page.getByText("Saved to bookmarks", { exact: true }).waitFor();
  assert.equal(state.bookmarks[0].label, "same words");
  assert.equal(state.bookmarks[0].excerpt.range.start, 15);
  await page.reload();
  await text.locator("#start").waitFor();
  await page.locator("#bookmarks-button").click();
  await page.locator("#bookmarks-list .excerpt").click();
  assert.equal(await text.locator("#repeat").evaluate(p => {
    const range = CSS.highlights.get("spine-excerpt").values().next().value;
    return range.toString() === "same words" && range.startContainer === p.querySelector("b").firstChild;
  }), true);
  assert.deepEqual(state.errors, []);
});

test("Cross-paragraph selections retain line breaks, support Tab and copy Markdown without saving", async (t) => {
  const { page, text, state } = await browserReader(t);
  await text.locator("#para-7").evaluate(p => {
    p.scrollIntoView({ block: "center" });
    window.focus();
    getSelection().setBaseAndExtent(p.lastChild, 2, document.querySelector("#para-8").lastChild, 5);
  });
  await page.locator("#save-excerpt").waitFor();
  await page.keyboard.press("Tab");
  await page.locator("#save-excerpt:focus").waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.getByText("Copied", { exact: true }).waitFor();
  const copy = state.messages.find(m => m.type === "copyExcerpt");
  assert.ok(copy.excerpt.range.endBlock > copy.position.block);
  assert.match(copy.label, /\n/);
  assert.equal(state.bookmarks.length, 0);
  assert.deepEqual(state.errors, []);
});

test("Copying a pre preserves indentation, blank lines, br, mixed scripts and horizontal scroll", async (t) => {
  const entries = testEntries({ extra: '<pre id="sample">  <span>SELECT</span> 中文Linux,\tمرحبا<br/>\n' +
    ' '.repeat(100) + '日本語  </pre>' });
  const sample = await Epub.open(await fixtureBytes(entries), "mixed code");
  t.after(() => sample.dispose());
  const { page, text, state } = await browserReader(t, { book: sample, viewport: { width: 468, height: 520 } });
  const pre = text.locator("#sample");
  await pre.evaluate(node => { node.scrollIntoView({ block: "center" }); node.scrollLeft = 120; });
  await pre.hover();
  const copy = page.getByRole("button", { name: "Copy entire block" });
  await copy.waitFor();
  await copy.click();
  await page.getByText("Copied", { exact: true }).waitFor();
  const message = state.messages.find(m => m.type === "copyBlock");
  assert.equal(message.text, '  SELECT 中文Linux,\tمرحبا\n\n' + ' '.repeat(100) + '日本語  ');
  assert.equal(await pre.evaluate(node => node.scrollLeft), 120);
  assert.equal(await text.locator("body").getByText("Copied", { exact: true }).count(), 0);
  assert.deepEqual(state.errors, []);
});

test("A delayed block copy cannot replace the next chapter or a newer selection", async (t) => {
  const copy = Promise.withResolvers();
  const { page, text, state } = await browserReader(t, { holdCopy: copy.promise });
  await text.locator("#wide-code").hover();
  await page.locator("#copy-block").click();
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await text.locator("#examples").evaluate(p => getSelection().selectAllChildren(p));
  await page.locator("#save-excerpt").waitFor();
  copy.resolve();
  await page.waitForTimeout(50);
  assert.equal(await page.locator("#save-excerpt").isVisible(), true);
  assert.equal(state.messages.filter(m => m.type === "copyBlock").length, 1);
  assert.deepEqual(state.errors, []);
});

test("An overlong selection is never silently truncated or copied", async (t) => {
  const { page, text, state } = await browserReader(t, { chinese: true });
  await text.locator("body").evaluate(body => getSelection().selectAllChildren(body));
  await page.locator("#save-excerpt").click();
  await page.getByText("请选取不超过 2,000 个字符。", { exact: true }).waitFor();
  assert.equal(state.messages.some(m => ["saveBookmark", "copyBlock", "copyExcerpt"].includes(m.type)), false);
});

test("Keyboard copy respects selected code and keeps feedback readable in all reader themes", async (t) => {
  const { page, text, state } = await browserReader(t, { failCopy: true });
  const code = text.locator("#wide-code");
  for (const theme of ["light", "dark", "sepia", "auto"]) {
    if (theme === "auto") await page.locator("body").evaluate(body => body.classList.add("vscode-high-contrast"));
    await page.locator("#appearance-button").click();
    await page.locator(`#theme [data-theme="${theme}"]`).click();
    await page.locator("#appearance-button").click();
    await code.evaluate(node => { node.scrollIntoView({ block: "center" }); node.focus(); });
    await page.locator("#copy-block").waitFor();
    await page.keyboard.press("Control+c");
    await page.getByText("Couldn’t copy. Try again.", { exact: true }).waitFor();
    assert.ok(await page.locator("#text-actions").evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.left > 0 && rect.right < innerWidth && rect.top > 0 && rect.bottom < innerHeight &&
        getComputedStyle(el).color !== getComputedStyle(el).backgroundColor;
    }));
  }
  assert.equal(state.messages.filter(m => m.type === "copyBlock").length, 4);
  await code.evaluate(el => getSelection().setBaseAndExtent(el.firstChild.firstChild, 0, el.firstChild.firstChild, 6));
  await page.locator("#save-excerpt").waitFor();
  await page.keyboard.press("Control+c");
  assert.equal(state.messages.filter(m => m.type === "copyBlock").length, 4);
  await page.locator("#save-excerpt").click();
  await page.getByText("Saved to bookmarks", { exact: true }).waitFor();
  assert.equal(state.bookmarks[0].excerpt.kind, "code");
  assert.equal(state.bookmarks[0].label, "CREATE");
  assert.deepEqual(state.errors, []);
});

test("Changed text restores the saved paragraph without highlighting a different sentence", async (t) => {
  const { page, text, state } = await browserReader(t);
  const p = text.locator("#para-15");
  await p.evaluate(p => {
    p.scrollIntoView({ block: "center" });
    getSelection().setBaseAndExtent(p.lastChild, 1, p.lastChild, 5);
  });
  await page.locator("#save-excerpt").click();
  await page.getByText("Saved to bookmarks", { exact: true }).waitFor();
  await p.evaluate(p => {
    p.lastChild.textContent = " Updated paragraph.";
    window.scrollTo(0, 0);
  });
  await page.locator("#bookmarks-button").click();
  await page.locator(".excerpt").click();
  assert.ok(await p.evaluate(p => {
    const rect = p.getBoundingClientRect();
    return rect.top >= 0 && rect.top < innerHeight && !CSS.highlights.has("spine-excerpt") && getSelection().isCollapsed;
  }));
  assert.deepEqual(state.errors, []);
});

async function selectTerm(locator, term) {
  await locator.evaluate((p, term) => {
    p.scrollIntoView({ block: "center" });
    const node = p.lastChild, start = node.data.lastIndexOf(term);
    getSelection().setBaseAndExtent(node, start, node, start + term.length);
  }, term);
}

test("Look back leaves the current line and sidebar alone, then returns to the exact occurrence", async t => {
  const entries = testEntries({ extra: '<p>The journal records a pending write.</p>' });
  entries[paths.second] = xhtml('<h1 id="examples">Recovery</h1><p id="twice">journal or journal?</p>' +
    '<p>Do not reveal this journal yet</p>' + '<p>Afterwards</p>'.repeat(30));
  const source = await Epub.open(await fixtureBytes(entries), "Journal");
  t.after(() => source.dispose());
  const { page, text, state } = await browserReader(t, { book: source });
  assert.equal(await page.locator("#sidebar").isVisible(), false);
  await page.locator("#next").click();
  await page.locator("#search-button").click();
  await page.locator("#search-input").fill("Recovery");
  await page.locator("#search-input").press("Enter");
  await page.locator("#search-results mark").waitFor();
  const twice = text.locator("#twice");
  await selectTerm(twice, "journal");
  await page.locator("#look-back").waitFor();
  assert.equal(state.messages.some(m => m.type === "context"), false);
  const progress = await page.locator("#progress").textContent();
  const top = await twice.evaluate(p => p.getBoundingClientRect().top);
  await page.locator("#look-back").click();
  await page.locator("#context-passage mark").waitFor();
  assert.equal(await page.locator("#context-passage").innerText(), "The journal records a pending write.");
  assert.equal(await page.locator("#progress").textContent(), progress);
  assert.equal(await twice.evaluate(p => p.getBoundingClientRect().top), top);
  assert.equal(await page.locator("#search-results mark").innerText(), "Recovery");
  assert.equal(await page.locator("#back").isHidden(), true);
  await page.locator("#context-after").click();
  await page.locator("#context-passage").filter({ hasText: "Do not reveal" }).waitFor();
  await page.locator("#context-before").click();
  await page.locator("#context-passage").filter({ hasText: "pending write" }).waitFor();
  await page.locator("#context-open").click();
  await text.locator("#start").waitFor();
  await page.locator("#appearance-button").click();
  await page.locator("#size-up").click();
  await page.keyboard.press("Escape");
  await page.locator("#return-to-text").click();
  assert.deepEqual(await twice.evaluate(() => {
    const range = CSS.highlights.get("spine-excerpt")?.values().next().value;
    return [range?.toString(), range?.startOffset];
  }), ["journal", 11]);
  assert.equal(await page.locator("#return-to-text").isHidden(), true);
  await page.locator("#search-input").fill("a different query");
  assert.equal(await twice.evaluate(() => CSS.highlights.has("spine-excerpt")), true);
  assert.deepEqual(state.bookmarks, []);
  assert.deepEqual(state.errors, []);
});

test("A dismissed lookup ignores stale hits in a narrow focused editor", async t => {
  const delay = Promise.withResolvers();
  const { page, text, state } = await browserReader(t, { viewport: { width: 320, height: 540 }, contextDelay: delay.promise });
  await page.locator("#focus-button").click();
  await selectTerm(text.locator("#para-21"), "事务日志");
  await page.locator("#look-back").waitFor();
  await page.locator("#look-back").press("Enter");
  await page.locator("#context-before:focus").waitFor();
  await page.keyboard.press("Escape");
  delay.resolve();
  await page.waitForFunction(() => document.activeElement.id === "chapter");
  assert.equal(state.messages.filter(m => m.type === "cancelContext").length, 1);
  await page.locator("#appearance-button").press("Enter");
  await page.locator("#size:focus").waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#appearance-button:focus").count(), 1);
  assert.equal(await page.locator("#leave-focus").isVisible(), true);
  assert.equal(await page.locator("#context-card").isHidden(), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#leave-focus").isHidden(), true);
  assert.deepEqual(state.errors, []);
});

test("Reading starts with comfortable type and manual 1.60 stays distinct from automatic spacing", async t => {
  const { page, text, state } = await browserReader(t);
  const metrics = () => text.locator("#para-18").evaluate(p => {
    const { lineHeight, fontSize } = getComputedStyle(p);
    return [parseFloat(fontSize), Number((parseFloat(lineHeight) / parseFloat(fontSize)).toFixed(2)), p.clientWidth];
  });
  const [size, spacing, width] = await metrics();
  assert.deepEqual([size, spacing], [18, 1.8]);
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator("#spacing").fill("1.65");
  await page.locator("#spacing").fill("1.60");
  assert.deepEqual(await metrics(), [18, 1.6, width]);
  assert.equal(state.preferences.spacingAuto, false);
  await page.locator('#measure [data-measure="narrow"]').click();
  assert.ok((await metrics())[2] < width);
  await page.reload();
  assert.equal((await metrics())[1], 1.6);
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator("#spacing-auto").click();
  assert.equal((await metrics())[1], 1.8);
  await page.locator("#reset").click();
  assert.deepEqual(await metrics(), [18, 1.8, width]);
  assert.deepEqual(state.errors, []);
});

test("Keyboard traversal never moves the chapter out from under a selection or its context", async t => {
  const { page, text } = await browserReader(t, { viewport: { width: 320, height: 540 } });
  const target = text.locator("#para-21");
  const top = () => target.evaluate(p => p.getBoundingClientRect().top);
  for (const id of ["#save-excerpt", "#context-before", "#return-to-text"]) {
    await target.evaluate(p => {
      p.ownerDocument.defaultView.focus();
      getSelection().removeAllRanges();
    });
    await selectTerm(target, "事务日志");
    await page.locator("#look-back").waitFor();
    const original = await top();
    if (id !== "#save-excerpt") {
      await page.locator("#look-back").click();
      await page.locator("#context-passage mark").waitFor();
    }
    if (id === "#return-to-text") {
      await page.locator("#context-open").click();
      await page.locator("#search-button").click();
      await page.locator("#return-to-text").click();
      assert.ok(await page.locator("#sidebar").isHidden());
      assert.ok(await target.evaluate(p => p.getBoundingClientRect().top < innerHeight));
    } else {
      await page.locator(id).press("Shift+Tab");
      assert.ok(Math.abs(original - await top()) < 2);
      assert.ok(await page.locator("#context-card").isHidden());
    }
  }
});

test("Reading covers pale ink, keeps compact listings on style round trips, and fits narrow pages", async t => {
  const entries = testEntries({ extra: '<p id="tiny">example code</p><p id="faint">Important</p>' });
  entries["OPS/Styles/main.css"] += '#tiny{font-size:12px;line-height:1} #faint{color:#fafafa!important}';
  const sample = await Epub.open(await fixtureBytes(entries), "compact");
  t.after(() => sample.dispose());
  const { page, text } = await browserReader(t, { book: sample, viewport: { width: 320, height: 540 } });
  const height = () => text.locator("#tiny").evaluate(p => getComputedStyle(p).lineHeight);
  assert.equal(await height(), "12px");
  assert.equal(await text.locator("#faint").evaluate(p => getComputedStyle(p).color), "rgb(41, 40, 36)");
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator("#publisher").uncheck();
  await page.locator("#publisher").check();
  assert.equal(await height(), "12px");
  await page.locator("#size").fill("195");
  await page.locator("#size-up").press("Enter");
  assert.equal(await page.locator("#size:focus").count(), 1);
  assert.ok(await text.locator("html").evaluate(root => root.scrollWidth <= root.clientWidth + 1));
});

test("A selected term stays readable in a focused card and a 200% split across reader themes", async t => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 390, height: 700 } });
  await page.locator("#appearance-button").click();
  await page.locator("#size").fill("200");
  await page.keyboard.press("Escape");
  const paragraph = text.locator("#para-21");
  for (const theme of ["light", "dark", "sepia", "auto"]) {
    await page.locator("#appearance-button").click();
    await page.locator(`#theme [data-theme="${theme}"]`).click();
    await page.keyboard.press("Escape");
    await paragraph.evaluate(p => getSelection().removeAllRanges());
    await selectTerm(paragraph, "事务日志");
    await page.locator("#look-back").click();
    await page.locator("#context-passage mark").waitFor();
    const colors = await paragraph.evaluate(p => {
      const selected = getComputedStyle(p, "::selection");
      return [selected.backgroundColor, selected.color, getComputedStyle(p.ownerDocument.documentElement).backgroundColor];
    });
    assert.equal(colors[1], colors[2]);
    assert.notEqual(colors[0], colors[1]);
    const geometry = await page.locator("#context-card").evaluate(card => {
      const box = card.getBoundingClientRect();
      const frame = document.querySelector("#chapter");
      const selection = frame.contentDocument.getSelection().getRangeAt(0).getBoundingClientRect();
      const y = frame.getBoundingClientRect().top;
      return { fits: box.left >= 0 && box.right <= innerWidth && card.scrollWidth <= card.clientWidth,
        clear: box.top >= selection.bottom + y || box.bottom <= selection.top + y };
    });
    assert.deepEqual(geometry, { fits: true, clear: true });
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(state.errors, []);
});

test("A centered match survives closing the search sidebar and reopening in a wider column", async t => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 850, height: 660 } });
  await page.locator("#search-button").click();
  await page.locator("#search-input").fill("唯一定位词");
  await page.locator("#search-input").press("Enter");
  await page.locator("#search-results button").click();
  const paragraph = text.locator("#para-29");
  const before = await paragraph.evaluate(p => p.getBoundingClientRect().top);
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("spine-test-state")).position?.centered);
  await page.locator("#search-button").click();
  await page.reload();
  const after = await paragraph.evaluate(p => p.getBoundingClientRect().top);
  assert.ok(Math.abs(after - before) < 60, JSON.stringify({ before, after }));
  assert.deepEqual(state.errors, []);
});

test("Book details show local metadata without replacing the current paragraph", async t => {
  const { page, state } = await browserReader(t, { chinese: true, bookInfo: {
    ...book.info, publisher: "Spine & Co.", publicationDate: "2026-12-01", identifier: "ID 12345", epubVersion: "3.0",
  } });
  await page.locator("#contents-button").click();
  assert.equal(await page.locator("#book-info").evaluate(details => details.open), false);
  await page.locator("#book-info summary").click();
  const fields = await page.locator("#book-info-fields dd").allTextContents();
  assert.deepEqual(fields.slice(1), ["4", "Spine & Co.", "2026-12-01", "3.0", "ID 12345"]);
  assert.equal(state.messages.filter(message => message.type === "chapter").length, 1);
  assert.deepEqual(state.errors, []);
});

test("Removing a bookmark with the keyboard keeps focus at the same list position", async t => {
  const { page, text, state } = await browserReader(t, { savedSidebar: "bookmarks" });
  const rows = page.locator("#bookmarks-list li");
  assert.equal(await page.locator("#open-bookmarks").isVisible(), false);
  for (const [i, id] of [10, 20, 30].entries()) {
    await text.locator("#para-" + id).evaluate(p => p.scrollIntoView());
    await page.locator("#add-bookmark").click();
    await rows.nth(i).waitFor();
  }
  await page.locator("#open-bookmarks").press("Enter");
  await rows.nth(1).locator("button").last().press("Enter");
  await rows.nth(2).waitFor({ state: "detached" });
  assert.equal(await rows.nth(1).evaluate(row => row.contains(document.activeElement)), true);
  assert.equal(state.messages.filter(({ type }) => type === "openBookmarks").length, 1);
  assert.deepEqual(state.errors, []);
});

test("A chapter beyond the parser limit offers navigation instead of an ineffective retry", async t => {
  const { page, text, state } = await browserReader(t, {
    chapterFailures: new Set([paths.second]), chapterError: "chapterLimit",
  });
  await page.locator("#next").click();
  await page.getByText(/too large or complex/).waitFor();
  assert.equal(await page.getByRole("button", { name: "Retry chapter" }).isVisible(), false);
  await page.locator("#previous").click();
  await text.locator("#start").waitFor();
  assert.deepEqual(state.errors, []);
});

for (const rtl of [false, true]) test("A paginated chapter turns full spreads, respects nested scrolling, and fits a split " + (rtl ? "RTL" : "LTR"), async t => {
  const input = await Epub.open(await fixtureBytes(testEntries({ rtl })), "pages");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input });
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator('#pagination [data-pagination="pages"]').click();
  await page.locator("#close-appearance").click();
  await text.locator('html[data-spine-pages="2"]').waitFor();
  const spread = index => page.waitForFunction(index => {
    const body = document.querySelector("#chapter").contentDocument.body;
    return Math.abs(Math.abs(body.scrollLeft) - body.clientWidth * index) < 2;
  }, index);
  await text.locator("#start").click();
  await page.keyboard.press("PageDown");
  await spread(1);
  await page.keyboard.press(rtl ? "ArrowRight" : "ArrowLeft");
  await spread(0);
  await text.locator("#wide-code").hover();
  await page.mouse.wheel(2000, 0);
  await page.waitForFunction(() => document.querySelector("#chapter").contentDocument.querySelector("#wide-code").scrollLeft !== 0);
  await page.mouse.wheel(2000, 0);
  await spread(0);
  await page.mouse.move(400, 320);
  await page.mouse.wheel(0, 200);
  await spread(1);
  await page.locator("#next").click();
  await spread(2);
  await page.locator("#previous").click();
  await spread(1);
  assert.equal(state.messages.filter(({ type }) => type === "chapter").length, 1);
  await page.setViewportSize({ width: 580, height: 720 });
  await text.locator('html[data-spine-pages="1"]').waitFor();
  assert.equal(await text.locator("body").evaluate(b => Math.abs(b.scrollLeft) > 0), true);
  assert.equal(state.preferences.pagination, "pages");
  assert.deepEqual(state.errors, []);
});

test("A paginated search stays on the match through reflow, reload and switching back to scrolling", async t => {
  const input = await Epub.open(await fixtureBytes(testEntries()), "search-pages");
  t.after(() => input.dispose());
  const { page, text, state } = await browserReader(t, { book: input, preferences: { pagination: "pages" } });
  await text.locator('html[data-spine-pages="2"]').waitFor();
  await page.locator("#search-button").click();
  await page.locator("#search-input").fill("唯一定位词");
  await page.locator("#search-input").press("Enter");
  await page.locator("#search-results button").click();
  const visible = () => page.waitForFunction(() => {
    const doc = document.querySelector("#chapter").contentDocument;
    const p = doc.querySelector("#para-29");
    return p && [...p.getClientRects()].some(rect => rect.left >= -1 &&
      rect.right <= doc.documentElement.clientWidth + 1 && rect.top >= 0 && rect.top < doc.documentElement.clientHeight);
  });
  await visible();
  await page.locator("#search-button").click();
  await text.locator('html[data-spine-pages="2"]').waitFor();
  await visible();
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("spine-test-state")).position?.centered);
  await page.reload();
  await text.locator('html[data-spine-pages="2"]').waitFor();
  await visible();
  await page.locator("#appearance-button").click();
  await page.locator("#layout-button").click();
  await page.locator('#pagination [data-pagination="scroll"]').click();
  await page.locator("#close-appearance").click();
  await visible();
  assert.equal(await text.locator("html").getAttribute("data-spine-pages"), null);
  assert.deepEqual(state.errors, []);
});

test("Returning from a link can recover after an interrupted chapter load", async t => {
  const chapterFailures = new Set();
  const { page, text, state } = await browserReader(t, { chapterFailures });
  await text.getByRole("link", { name: "继续阅读第二章" }).click();
  await text.locator("#examples").waitFor();
  chapterFailures.add(paths.first);
  await page.locator("#back").click();
  await page.getByRole("button", { name: "Retry chapter" }).waitFor();
  await page.locator("#back").click();
  await text.locator("#start").waitFor();
  assert.equal(await page.locator("#back").isVisible(), false);
  assert.deepEqual(state.errors, []);
});

test("A prepared opening chapter avoids a round trip and Previous returns to the end", async t => {
  const chapter = await book.chapter(paths.first);
  const initial = { chapter: { ...chapter, assets: chapter.assets.map(({ mime, bytes }) => ({ mime, bytes: [...bytes] })) } };
  const { page, text, state } = await browserReader(t, { initial });
  await text.locator("#local-image").evaluate(image => image.decode());
  assert.equal(state.messages.filter(({ type }) => type === "chapter").length, 0);
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await page.locator("#previous").click();
  await text.locator("#start").waitFor();
  await page.waitForFunction(() => {
    const root = document.querySelector("#chapter").contentDocument.scrollingElement;
    return root.scrollTop > 0 && root.scrollHeight - root.clientHeight - root.scrollTop < 2;
  });
  assert.deepEqual(state.errors, []);
});

test("Narration starts on demand, buffers once, pauses and discards audio on chapter changes", async t => {
  const { page, text, state } = await browserReader(t, { viewport: { width: 320, height: 530 }, chinese: true });
  const requests = () => state.messages.filter(m => m.type === "speak");
  const audio = id => page.evaluate(id => window.postMessage({ type: "speech", id, pcm: new Uint8Array(192000) }, "*"), id);
  assert.equal(requests().length, 0);
  await page.locator("#listen-button").click();
  assert.equal(requests()[0].text, "事务日志与恢复");
  await audio(requests()[0].id);
  await text.locator("#start[data-spine-speaking]").waitFor();
  await page.locator("#listen-pause").click();
  assert.equal(await page.locator("#listen-status").innerText(), "已暂停");
  assert.equal(requests().length, 2);
  await audio(requests()[1].id);
  await page.locator("#listen-pause").click();
  assert.equal(await page.locator("#listen-status").innerText(), "正在朗读");
  assert.equal(requests().length, 2);
  await page.locator("#listen-speed").selectOption("1.15");
  await page.locator("#listen-voice").selectOption("67");
  assert.equal(requests().at(-1).speed, 1.15);
  assert.equal(requests().at(-1).speaker, 67);
  assert.equal(requests().at(-1).text, requests()[0].text);
  assert.ok(await page.locator("#listening").evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.locator("#next").click();
  await text.locator("#examples").waitFor();
  await audio(requests().at(-1).id);
  assert.equal(await page.locator("#listening").isVisible(), false);
  assert.equal(await text.locator("[data-spine-speaking]").count(), 0);
  assert.deepEqual(state.errors, []);
});

test("Narration reads just the selection, handles cancellation and leaves book markup intact", async t => {
  const { page, text, state } = await browserReader(t);
  const requests = () => state.messages.filter(m => m.type === "speak");
  const button = page.locator("#listen-button");
  const panel = page.locator("#listening");
  await text.locator("#intro").evaluate(p => {
    const range = document.createRange();
    range.setStart(p.firstChild, 0);
    range.setEnd(p.firstChild, 4);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await button.click();
  assert.equal(requests()[0].text, "这组笔记");
  await page.evaluate(id => window.postMessage({ type: "speech", id, pcm: new Uint8Array(9600) }, "*"), requests()[0].id);
  await panel.waitFor({ state: "hidden" });
  assert.equal(requests().length, 1);
  await button.click();
  await page.evaluate(id => window.postMessage({ type: "speech", id, error: "cancelled" }, "*"), requests().at(-1).id);
  await panel.waitFor({ state: "hidden" });
  await button.click();
  await page.evaluate(id => window.postMessage({ type: "speech", id, error: "failed" }, "*"), requests().at(-1).id);
  await page.locator("#listen-pause").waitFor({ state: "hidden" });
  assert.match(await panel.innerText(), /offline audio/);
  await page.keyboard.press("Escape");
  assert.equal(await panel.isVisible(), false);
  assert.match(await text.locator("#intro").innerText(), /^这组笔记记录/);
  assert.deepEqual(state.errors, []);
});

test("Narration keeps prose around math and nested paragraphs, and skips hidden text and code", async t => {
  const entries = testEntries();
  entries[paths.first] = xhtml('<div id="start">One<p>Two <math><mi>x</mi></math> three</p>Four</div>' +
    '<pre>do not say this</pre><p hidden>hidden words</p><p>Five</p>');
  const sample = await Epub.open(await fixtureBytes(entries), "spoken");
  t.after(() => sample.dispose());
  const { page, state } = await browserReader(t, { book: sample });
  await page.locator("#listen-button").click();
  const phrases = [];
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline && await page.locator("#listening").isVisible()) {
    const item = state.messages.filter(m => m.type === "speak")[phrases.length];
    if (item) {
      phrases.push(item.text);
      await page.evaluate(id => window.postMessage({ type: "speech", id, pcm: new Uint8Array(4800) }, "*"), item.id);
    }
    await page.waitForTimeout(35);
  }
  assert.deepEqual(phrases, ["One", "Two three", "Four", "Five"]);
  assert.equal(await page.locator("#listening").isVisible(), false);
  assert.deepEqual(state.errors, []);
});
