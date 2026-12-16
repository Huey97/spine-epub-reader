import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { compileFunction } from "node:vm";
import { marked } from "marked";
import { scanEntries, paths, repeatedSpineEntries, testEntries, writeFixture } from "./fixtures.mjs";

const bundle = new URL("../dist/extension.cjs", import.meta.url);
const source = await readFile(bundle, "utf8");
const require = createRequire(bundle);

test("The guide opens in the VS Code display language with an English fallback", async () => {
  const commands = new Map();
  const previews = [];
  const api = {
    Uri: { joinPath: (base, ...parts) => new URL(parts.join("/"), base) },
    env: { language: "en" },
    window: { registerCustomEditorProvider: () => ({ dispose() {} }) },
    workspace: { fs: { stat: async (uri) => {
      if (uri.pathname.endsWith("/README.md")) throw new Error("Packaged as readme.md");
    } } },
    commands: {
      registerCommand: (id, run) => { commands.set(id, run); },
      executeCommand: async (id, uri) => { previews.push([id, uri.pathname]); },
    },
  };
  const module = { exports: {} };
  compileFunction(source, ["require", "module", "exports"])(
    (id) => id === "vscode" ? api : require(id), module, module.exports,
  );
  module.exports.activate({
    extensionUri: new URL("file:///extension/"),
    subscriptions: [],
    globalState: { get: (_, fallback) => fallback },
  });
  for (const [locale, file] of [
    ["en", "readme.md"], ["es", "readme.md"], ["zh-cn", "README_zh.md"],
    ["ko-KR", "README_ko.md"], ["ja", "README_ja.md"],
    ["fr-CA", "README_fr.md"], ["de", "README_de.md"],
  ]) {
    api.env.language = locale;
    await commands.get("spine-epub.openGuide")();
    assert.deepEqual(previews.pop(), ["markdown.showPreview", "/extension/" + file]);
  }
});

test("Localized READMEs keep the complete guide and the same benchmark table", async () => {
  const files = new Map([
    ["en", "README.md"], ["zh-CN", "README_zh.md"], ["ja", "README_ja.md"],
    ["ko", "README_ko.md"], ["fr", "README_fr.md"], ["de", "README_de.md"],
  ]);
  const repository = "https://github.com/Huey97/spine-epub-reader/blob/main/";
  const readme = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const languageLink = /<(?:a href="([^"]+)"|strong) lang="([^"]+)">/g;
  const contents = (markdown) => {
    const blocks = markdown.trim().split(/\n[ \t]*\n/);
    const benchmark = blocks.find((block) => /^\| \*\*Spine \d/m.test(block));
    return {
      outline: blocks.map((block) => block.match(/^(?:#{1,6} |<\w+|```\w*|- |\d+\. |\|)/gm) ?? []),
      examples: markdown.match(/^```[^\n]*\n[\s\S]*?^```$/gm),
      linksAndImages: [...markdown.replace(languageLink, "").matchAll(/\]\(([^)]+)\)|\b(?:href|src|srcset)="([^"]+)"/g)]
        .map(([, link, attribute]) => link ?? attribute)
        .filter((target) => !target.startsWith("#")),
      daisyMedians: [...markdown.matchAll(/(\d+) *(?:–|à) *(\d+) ms/g)].map(([, low, high]) => [low, high]),
      engineTimes: [...markdown.matchAll(/(\d+[.,]\d) ms/g)].map(([, ms]) => ms.replace(",", ".")),
      contrast: markdown.match(/\d+(?:[.,]\d+)?∶1/g)?.map(value => value.replace(",", ".")),
      // This table uses whole milliseconds, with locale-specific thousands separators.
      benchmarkRows: benchmark?.split("\n").slice(2)
        .map((row) => row.replace(/(?<=\d)[,.\u00a0\u202f ](?=\d{3}\b)/g, "")),
    };
  };
  const english = contents(await readme(files.get("en")));
  const { version } = JSON.parse(await readme("package.json"));
  assert.equal(english.daisyMedians.length, 3);
  assert.equal(english.engineTimes.length, 4);
  assert.equal(english.contrast.length, 2);
  const spineRows = english.benchmarkRows.filter((row) => row.includes("**Spine "));
  assert.equal(spineRows.length, 1);
  assert.ok(spineRows[0].includes("**Spine " + version + "**"));
  for (const [locale, file] of files) {
    const markdown = await readme(file);
    assert.deepEqual(contents(markdown), english, file);
    const menu = [...markdown.matchAll(languageLink)].map(([, href, language]) => [language, href]);
    assert.deepEqual(menu, [...files].map(([language, target]) => [language,
      language === locale ? undefined : repository + target,
    ]), `${file} language links`);
    marked.walkTokens(marked.lexer(markdown), (token) => {
      if (token.type === "text" && !token.tokens) {
        assert.doesNotMatch(token.text, /\*\*/, `${file} has visible Markdown emphasis delimiters`);
      }
    });
  }
});

async function readerHost(t, storedBookmarks = [], entries, beforeWrite) {
  const directory = await mkdtemp(join(tmpdir(), "spine-host-"));
  const file = join(directory, "Fixture.epub");
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFixture(file, entries);
  const messages = [];
  const clipboard = [];
  const key = createHash("sha256").update(file).digest("hex");
  const values = new Map([["bookmarks", { [key]: storedBookmarks }]]);
  let provider;
  let receive;
  let disposePanel;
  class EventEmitter {
    listeners = new Set();
    event = (listener) => {
      this.listeners.add(listener);
      return { dispose: () => this.listeners.delete(listener) };
    };
    fire(value) {
      for (const listener of this.listeners) listener(value);
    }
    dispose() { this.listeners.clear(); }
  }
  const api = {
    Uri: { joinPath: (base, ...parts) => new URL(parts.join("/"), base) },
    EventEmitter,
    ProgressLocation: { Notification: 15 },
    workspace: { fs: {
      createDirectory: dir => mkdir(dir, { recursive: true }),
      readFile: async file => {
        try { return await readFile(file); }
        catch (error) { if (error.code === "ENOENT") error.code = "FileNotFound"; throw error; }
      },
      writeFile,
      rename: async (source, target) => { await beforeWrite?.("bookmarks"); await rename(source, target); },
      delete: file => rm(file),
    } },
    env: { language: "en", clipboard: { writeText: async (value) => clipboard.push(value) } },
    window: { registerCustomEditorProvider: (_, candidate) => { provider = candidate; } },
    commands: { registerCommand: () => ({ dispose() {} }) },
  };
  const module = { exports: {} };
  compileFunction(source, ["require", "module", "exports"])(
    (id) => id === "vscode" ? api : require(id), module, module.exports,
  );
  module.exports.activate({
    extensionUri: new URL("file:///extension/"),
    globalStorageUri: Object.assign(pathToFileURL(join(directory, "storage") + "/"), { fsPath: join(directory, "storage") }),
    extensionPath: fileURLToPath(new URL("..", import.meta.url)),
    subscriptions: [],
    globalState: {
      get: (key, fallback) => values.get(key) ?? fallback,
      update: async (key, value) => { await beforeWrite?.(key); values.set(key, value); },
    },
  });
  const document = provider.openCustomDocument({ scheme: "file", path: file, fsPath: file, toString: () => file });
  provider.resolveCustomEditor(document, {
    active: true,
    webview: {
      cspSource: "self",
      asWebviewUri: (uri) => uri,
      postMessage: async (message) => { messages.push(message); return true; },
      onDidReceiveMessage: (listener) => { receive = listener; return { dispose() {} }; },
    },
    onDidDispose: (listener) => { disposePanel = listener; },
  });
  t.after(() => { disposePanel(); document.dispose(); });
  const book = await document.load;
  assert.ok(typeof book !== "string");
  return { receive, messages, book, clipboard, document, api, directory };
}

test("A prepared first chapter can travel with the book exactly once", async t => {
  const { receive, messages, book } = await readerHost(t);
  const first = await book.chapter(paths.first);
  await receive({ type: "ready" });
  assert.equal(messages.at(-1).initial?.chapter, first);
  await receive({ type: "ready" });
  assert.equal(messages.at(-1).initial, undefined);
});

test("A recreated Webview cannot receive a footnote response from the previous session", async (t) => {
  const { receive, messages, book } = await readerHost(t);
  const old = Promise.withResolvers();
  const fresh = Promise.withResolvers();
  book.chapter = (path) => path === paths.first ? old.promise : fresh.promise;
  await receive({ type: "ready" });
  const previous = receive({ type: "footnote", path: paths.first, id: 1 });

  await receive({ type: "ready" });
  const current = receive({ type: "footnote", path: paths.notes, id: 1 });
  old.resolve({ path: paths.first });
  await previous;
  assert.deepEqual(messages.filter(({ type }) => type === "footnote"), []);

  fresh.resolve({ path: paths.notes });
  await current;
  assert.deepEqual(messages.filter(({ type }) => type === "footnote"), [
    { type: "footnote", id: 1, chapter: { path: paths.notes } },
  ]);
});

test("Chapter limits are reported on navigation only, separately from read errors", async (t) => {
  const entries = testEntries();
  entries[paths.first] = Buffer.alloc(3 * 1024 ** 2 + 1);
  entries[paths.second] = Buffer.from([0x00, 0xf8, 0xfb]);
  const { receive, messages } = await readerHost(t, [], entries);
  await receive({ type: "prefetchChapter", path: paths.first, id: 1 });
  assert.deepEqual(messages, []);
  await receive({ type: "chapter", path: paths.first, id: 2 });
  assert.deepEqual(messages.at(-1), { type: "error", code: "chapterLimit", id: 2 });
  await receive({ type: "chapter", path: paths.second, id: 3 });
  assert.deepEqual(messages.at(-1), { type: "error", code: "chapter", id: 3 });
  await receive({ type: "chapter", path: paths.fixed, id: 4 });
  assert.equal(messages.at(-1).chapter.path, paths.fixed);
});

test("Prefetch serializes both directions, keeps one waiting neighbor and bounds the payload", async (t) => {
  const { receive, messages, book } = await readerHost(t);
  const visited = [];
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const chapter = book.chapter.bind(book);
  book.chapter = async (path) => {
    visited.push(path);
    started.resolve();
    await finish.promise;
    const result = await chapter(path);
    return path === paths.fixed ? { ...result, markup: " ".repeat(2 * 1024 * 1024 + 1) } : result;
  };
  await receive({ type: "ready" });
  const prefetch = receive({ type: "prefetchChapter", path: paths.second, id: 1 });
  await started.promise;
  await receive({ type: "prefetchChapter", path: paths.notes, id: 1 });
  await receive({ type: "prefetchChapter", path: paths.first, id: 1 });
  assert.deepEqual(visited, [paths.second]);
  finish.resolve();
  await prefetch;
  assert.deepEqual(visited, [paths.second, paths.first]);
  assert.deepEqual(messages.filter(({ type }) => type === "prefetchedChapter").map(({ path, id }) => ({ path, id })),
    [{ path: paths.second, id: 1 }, { path: paths.first, id: 1 }]);
  await receive({ type: "prefetchChapter", path: paths.fixed, id: 1 });
  assert.equal(messages.filter(({ type }) => type === "prefetchedChapter").length, 2);
  await receive({ type: "chapter", path: paths.fixed, id: 2 });
  assert.equal(messages.at(-1).chapter.path, paths.fixed);
});

test("Search delivers an early passage while the next chapter is blocked and discards cancelled work", async (t) => {
  const { receive, messages, book } = await readerHost(t);
  const secondStarted = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const read = book.archive.read.bind(book.archive);
  t.mock.method(book.archive, "read", async (path, ...args) => {
    if (path === paths.second) {
      secondStarted.resolve();
      await resume.promise;
    }
    return read(path, ...args);
  });
  const pending = receive({ type: "search", query: "唯一定位词", id: 1 });
  try {
    await secondStarted.promise;
    assert.deepEqual(messages.map(({ type }) => type), ["searchHits"]);
    assert.equal(messages[0].id, 1);
    assert.equal(messages[0].hits[0].path, paths.first);
    await receive({ type: "cancelSearch" });
  } finally {
    resume.resolve();
    await pending;
  }
  assert.equal(messages.length, 1);
});

test("Bookmarks distinguish separate locations inside the same block and normalize stored positions", async (t) => {
  const stored = { id: "legacy", label: "Legacy", position: { path: paths.first, block: -1, offset: -2, fraction: 2 } };
  const { receive, messages } = await readerHost(t, [stored]);
  await receive({ type: "ready" });
  const save = async (offset) => {
    await receive({ type: "saveBookmark", label: "Passage", position: { path: paths.first, block: 30, offset, fraction: 0.2 } });
    return messages.at(-1).status;
  };
  assert.equal(await save(0.1), "saved");
  assert.equal(await save(0.8), "saved");
  assert.equal(await save(0.801), "existing");
  await receive({ type: "ready" });
  const bookmarks = messages.at(-1).bookmarks;
  assert.equal(bookmarks.length, 3);
  assert.deepEqual(bookmarks[2].position, { path: paths.first, block: undefined, offset: 0, fraction: 1 });
});

test("Copying bookmarks writes Markdown in reading order with literal excerpts", async (t) => {
  const { receive, messages, clipboard } = await readerHost(t, [
    { id: "other", label: "Second chapter", position: { path: paths.second, offset: 0, fraction: 0.25 } },
    { id: "later", label: "*literal*\n[link](url)", position: { path: paths.first, offset: 0, fraction: 0.8 } },
    { id: "early", label: "Start of section.", position: { path: paths.first, offset: 0, fraction: 0.1 } },
    { id: "stale", label: "Missing chapter", position: { path: "removed.xhtml", offset: 0, fraction: 0 } },
  ]);
  await receive({ type: "ready" });
  await receive({ type: "copyBookmarks" });
  assert.deepEqual(messages.at(-1), { type: "bookmarksCopied", success: true });
  assert.equal(clipboard.length, 1);
  assert.match(clipboard[0], /^# 数据库读本\n\n## .+\n\n- Start of section\. \(10%\)\n- \\\*literal\\\* \\\[link\\\]\(url\) \(80%\)\n\n## .+\n\n- Second chapter \(25%\)\n$/u);
});

test("Opening bookmarks creates an untitled Markdown editor only on request and reports failures", async (t) => {
  const { api, receive, messages, clipboard } = await readerHost(t, [
    { id: "mark", label: "中文 *excerpt*", excerpt: { kind: "text" }, position: { path: paths.first, offset: 0, fraction: 0.2 } },
  ]);
  const opened = [], shown = [];
  api.workspace.openTextDocument = async options => { opened.push(options); return { isUntitled: true }; };
  api.window.showTextDocument = async (document, options) => { shown.push({ document, options }); };
  await receive({ type: "ready" });
  await receive({ type: "copyBookmarks" });
  assert.deepEqual(opened, []);
  await receive({ type: "openBookmarks" });
  assert.equal(clipboard.length, 1);
  assert.deepEqual(opened, [{ content: clipboard[0], language: "markdown", encoding: "utf8" }]);
  assert.deepEqual(shown, [{ document: { isUntitled: true }, options: { preview: false } }]);
  assert.deepEqual(messages.at(-1), { type: "bookmarksOpened", success: true });

  api.window.showTextDocument = async () => { throw new Error("Editor unavailable"); };
  await receive({ type: "openBookmarks" });
  assert.deepEqual(messages.at(-1), { type: "bookmarksOpened", success: false });
  await receive({ type: "removeBookmark", id: "mark" });
  await receive({ type: "openBookmarks" });
  assert.equal(opened.length, 2);
});

test("Saved locations and copied bookmarks distinguish visits to a repeated spine resource", async (t) => {
  const first = { path: paths.first, block: 10, offset: 0.3, fraction: 0.2 };
  const repeat = { ...first, occurrence: 2 };
  const { receive, messages, clipboard } = await readerHost(t, [
    { id: "legacy", label: "First visit", position: first },
  ], repeatedSpineEntries());
  await receive({ type: "ready" });
  await receive({ type: "saveBookmark", label: "Second visit", position: repeat });
  assert.equal(messages.at(-1).status, "saved");
  await receive({ type: "position", value: repeat });
  await receive({ type: "ready" });
  assert.deepEqual(messages.at(-1).position, repeat);
  assert.deepEqual(messages.at(-1).bookmarks.map(({ position }) => position), [repeat, first]);
  await receive({ type: "copyBookmarks" });
  assert.match(clipboard[0], /## 事务日志\n\n- First visit \(20%\)\n\n## 事务日志 \(2\)\n\n- Second visit \(20%\)/);
});

test("The scan reader rejects foreign paths, serializes reads and drops stale Webview replies", async (t) => {
  const { receive, messages, book } = await readerHost(t, [], scanEntries(6));
  const request = (index, path = paths.first) => receive({ type: "image", path, index, id: index + 1 });
  await receive({ type: "ready" });
  await request(0, "OPS/Art/scan-6.png");
  await request(-1);
  await request(0.25);
  assert.ok(!messages.some(({ type }) => type === "image"));
  const read = book.image.bind(book);
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const indexes = [];
  book.image = async (path, index) => {
    indexes.push(index);
    started.resolve();
    await release.promise;
    return read(path, index);
  };
  const pending = request(1);
  await started.promise;
  await receive({ type: "ready" });
  await request(2);
  await request(5);
  assert.deepEqual(indexes, [1]);
  release.resolve();
  await pending;
  assert.deepEqual(indexes, [1, 5]);
  const replies = messages.filter(({ type }) => type === "image");
  assert.deepEqual(replies.map(({ id }) => id), [6]);
  assert.equal(replies[0].asset.mime, "image/png");
  assert.equal(replies[0].asset.bytes.constructor, Uint8Array);
});

test("Saved excerpts retain full text, coexist with positions, and export as literal Markdown", async (t) => {
  const { receive, messages, clipboard } = await readerHost(t);
  const position = { path: paths.first, block: 7, offset: 0, fraction: 0.3 };
  const save = { type: "saveBookmark", label: "regular", position };
  await receive(save);
  const label = "台灣語 · 한국어 · <b>tag</b> [link](x)\n# Heading\n" + "😀".repeat(230);
  const excerpt = { kind: "text", range: { start: 3, endBlock: 8, end: 2 } };
  await receive({ ...save, label, excerpt, id: 4 });
  assert.equal(messages.at(-1).status, "saved");
  assert.equal(messages.at(-1).id, 4);
  await receive({ ...save, label, excerpt });
  assert.equal(messages.at(-1).status, "existing");
  const code = "  SELECT 1;\n\t-- 中文\n\n```\n<img src=x>";
  await receive({ ...save, label: code, excerpt: { kind: "code" } });
  await receive({ type: "ready" });
  const entries = messages.at(-1).bookmarks;
  assert.equal(entries.length, 3);
  assert.equal(entries[1].label, label);
  assert.deepEqual(entries[1].excerpt, excerpt);
  await receive({ type: "copyBookmarks" });
  const html = marked.parse(clipboard[0]);
  assert.match(html, /<blockquote>/);
  assert.match(html, /<pre><code>  SELECT 1;\n\t-- 中文\n\n```/);
  assert.doesNotMatch(html, /<img |<b>|<a |<h1>Heading/);
  await receive({ type: "copyExcerpt", position, label, excerpt, id: 12 });
  assert.deepEqual(messages.at(-1), { type: "textCopied", success: true, id: 12 });
  assert.match(clipboard[1], /^# 数据库读本\n\n## 事务日志\n\n\*30%\*/);
  assert.doesNotMatch(clipboard[1], /regular|SELECT/);
  await receive({ type: "copyBlock", id: 13, text: code });
  assert.equal(clipboard[2], code);
});

test("Oversized and malformed text actions never overwrite the clipboard or stored bookmarks", async (t) => {
  const { receive, messages, clipboard } = await readerHost(t);
  const position = { path: paths.first, block: 7, offset: 0, fraction: 0.3 };
  for (const [label, excerpt] of [["x".repeat(2001), { kind: "text" }], [" ", { kind: "text" }], ["x", { kind: "unknown" }]]) {
    await receive({ type: "saveBookmark", position, label, excerpt, id: 7 });
    assert.equal(messages.at(-1).status, "failed");
    await receive({ type: "copyExcerpt", position, label, excerpt, id: 8 });
    assert.equal(messages.at(-1).success, false);
  }
  await receive({ type: "copyBlock", id: 9, text: "x".repeat(1024 * 1024 + 1) });
  assert.equal(messages.at(-1).success, false);
  await receive({ type: "ready" });
  assert.deepEqual(messages.at(-1).bookmarks, []);
  assert.deepEqual(clipboard, []);
});

test("A delayed position write cannot overwrite an excerpt or appearance change", async (t) => {
  const pending = Promise.withResolvers();
  const started = [];
  const { receive, messages } = await readerHost(t, [], undefined, async key => {
    started.push(key);
    if (key === "readingPositions") await pending.promise;
  });
  const position = { path: paths.first, block: 7, offset: 0, fraction: 0.3 };
  const writes = Promise.all([
    receive({ type: "position", value: position }),
    receive({ type: "saveBookmark", position, label: "Selection", excerpt: { kind: "text" } }),
    receive({ type: "preferences", value: { theme: "dark" } }),
  ]);
  try {
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(started, ["readingPositions"]);
  } finally {
    pending.resolve();
    await writes;
  }
  assert.deepEqual(started, ["readingPositions", "bookmarks", "appearance"]);
  await receive({ type: "ready" });
  assert.equal(messages.at(-1).bookmarks[0].label, "Selection");
  assert.equal(messages.at(-1).preferences.theme, "dark");
});

test("Book-local storage migrates legacy bookmarks and deleting the last one survives reload", async (t) => {
  const position = { path: paths.first, offset: 0, fraction: 0.1 };
  const legacy = { id: "legacy", label: "Legacy", position };
  const { receive, messages, document } = await readerHost(t, [legacy]);
  await receive({ type: "saveBookmark", position, excerpt: { kind: "text" }, label: "摘录" });
  await document.loadBookmarks();
  await receive({ type: "ready" });
  const saved = messages.at(-1).bookmarks;
  assert.deepEqual(saved.map(entry => entry.label), ["摘录", "Legacy"]);
  for (const { id } of saved) await receive({ type: "removeBookmark", id });
  await document.loadBookmarks();
  await receive({ type: "ready" });
  assert.deepEqual(messages.at(-1).bookmarks, []);
  assert.deepEqual(JSON.parse(await readFile(document.bookmarkFile, "utf8")), []);
});

test("Failed replacement and unreadable storage both leave the preceding file untouched", async (t) => {
  let fail = false;
  const { receive, messages, document } = await readerHost(t, [], undefined, async key => {
    if (key === "bookmarks" && fail) throw new Error("Could not rename");
  });
  const position = { path: paths.first, offset: 0, fraction: 0.1 };
  const save = { type: "saveBookmark", position, excerpt: { kind: "text" } };
  await receive({ ...save, label: "First" });
  const initial = await readFile(document.bookmarkFile, "utf8");
  fail = true;
  await receive({ ...save, label: "Second" });
  assert.equal(messages.at(-1).status, "failed");
  assert.equal(await readFile(document.bookmarkFile, "utf8"), initial);
  fail = false;
  await writeFile(document.bookmarkFile, "[");
  await receive({ ...save, label: "Third" });
  assert.equal(messages.at(-1).status, "failed");
  assert.equal(await readFile(document.bookmarkFile, "utf8"), "[");
});

test("Look back reads from the selection, stops at three passages and never leaks later text", async t => {
  const { book, messages, receive } = await readerHost(t, [], testEntries({
    extra: Array.from({ length: 126 }, (_, i) => '<p>context ' + i + ' C++</p>').join(""),
  }));
  const anchor = (await book.search("context 121 C++")).hits[0];
  const lookup = { type: "context", id: 42, query: "C++", path: paths.first, block: anchor.block, direction: -1 };
  await receive(lookup);
  assert.deepEqual(messages[0].hits.map(h => h.excerpt), ["context 120 C++", "context 119 C++", "context 118 C++"]);
  assert.deepEqual(messages.at(-1), { type: "contextDone", id: 42, skipped: 0 });
  await receive({ ...lookup, direction: 1, id: 43 });
  assert.deepEqual(messages.at(-2).hits.map(h => h.excerpt), ["context 122 C++", "context 123 C++", "context 124 C++"]);
  const total = messages.length;
  for (const invalid of [{ query: "a".repeat(121) }, { block: -1 }, { direction: 0 }, { occurrence: 746 }]) {
    await receive({ ...lookup, ...invalid });
  }
  assert.equal(messages.length, total);
});

test("Dismissing context leaves a simultaneous full book search active and rejects late results", async t => {
  const { receive, messages, book } = await readerHost(t);
  const started = Promise.withResolvers(), resume = Promise.withResolvers();
  const read = book.archive.read.bind(book.archive);
  let waiting = false;
  t.mock.method(book.archive, "read", async (path, ...args) => {
    if (path === paths.second && !waiting) {
      waiting = true;
      started.resolve();
      await resume.promise;
    }
    return read(path, ...args);
  });
  const pending = receive({ type: "context", query: "检查点", path: paths.second, direction: -1, block: 7, id: 1 });
  try {
    await started.promise;
    await receive({ type: "search", query: "唯一定位词", id: 1 });
    await receive({ type: "cancelContext", id: 1 });
  } finally {
    resume.resolve();
    await pending;
  }
  assert.deepEqual(messages.map(m => m.type), ["searchHits", "search"]);
});

test("Looking back in loose and nested markup respects document order, not block numbers", async t => {
  const entries = testEntries();
  entries[paths.first] = '<html><body><section>Beta came first</section><p>Beta is target</p><section>Beta spoiler!</section></body></html>';
  const { book, messages, receive } = await readerHost(t, [], entries);
  const [first, middle] = (await book.search("Beta")).hits;
  const request = { type: "context", id: 3, query: "Beta", direction: -1, path: paths.first };
  await receive({ ...request, block: first.block });
  assert.deepEqual(messages.map(m => m.type), ["contextDone"]);
  await receive({ ...request, id: 4, block: middle.block });
  assert.deepEqual(messages.at(-2).hits.map(h => h.excerpt), ["Beta came first"]);
  await receive({ ...request, id: 5, block: middle.block, direction: 1 });
  assert.deepEqual(messages.at(-2).hits.map(h => h.excerpt), ["Beta spoiler!"]);
});

function selectOfflineVoices(api, folder) {
  api.window.showInformationMessage = async (_, options, download, local) => {
    assert.equal(options.modal, true);
    return local;
  };
  api.window.showOpenDialog = async () => [{ scheme: "file", fsPath: folder }];
  api.window.withProgress = (_, run) => run({ report() {} }, { onCancellationRequested: () => ({ dispose() {} }) });
}

test("Narration rejects invalid requests and a modified offline archive before launching a worker", async t => {
  const { api, receive, messages, directory } = await readerHost(t);
  const speech = { type: "speak", id: 1, text: "hello", speed: 1, speaker: 0 };
  for (const invalid of [{ id: "2" }, { speaker: -1 }, { speed: NaN }, { text: "a".repeat(321) }, { text: "  " }]) {
    await receive({ ...speech, ...invalid });
  }
  assert.deepEqual(messages, []);
  if (!["win32", "linux", "darwin"].includes(process.platform) || !["arm64", "x64"].includes(process.arch)) return;
  api.window.showInformationMessage = async () => undefined;
  await receive(speech);
  assert.deepEqual(messages.pop(), { type: "speech", id: 1, error: "cancelled" });
  await writeFile(join(directory, "kokoro-multi-lang-v1_1.tar.bz2"), "incorrect digest");
  selectOfflineVoices(api, directory);
  await receive(speech);
  assert.deepEqual(messages.pop(), { type: "speech", id: 1, error: "failed" });
  const pending = Promise.withResolvers();
  api.window.showInformationMessage = () => pending.promise;
  const request = receive(speech);
  await receive({ type: "stopSpeech" });
  pending.resolve(undefined);
  await request;
  assert.deepEqual(messages, []);
});

test("A verified offline voice pack installs without network access and emits real PCM",
  { skip: !process.env.SPINE_VOICE_ARCHIVES, timeout: 150000 }, async t => {
    const { api, receive, messages } = await readerHost(t);
    selectOfflineVoices(api, process.env.SPINE_VOICE_ARCHIVES);
    await receive({ type: "speak", id: 7, text: "在 PostgreSQL 中，事务提交之前，需要先把日志写入磁盘。", speed: 1, speaker: 29 });
    const deadline = Date.now() + 55000;
    while (!messages.length && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(messages[0]?.id, 7);
    assert.ok(messages[0].pcm?.byteLength > 48000);
    assert.ok(messages[0].pcm.some(value => value !== 0));
    t.diagnostic("Seconds of real audio " + (messages[0].pcm.byteLength / 48000).toFixed(2));
    await receive({ type: "stopSpeech" });
  });
