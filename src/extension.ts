import { createHash, randomUUID } from "node:crypto";
import * as vscode from "vscode";
import { Epub, externalReference, maxBufferedFileSize } from "./epub";
import { BookError, chapterWeight, excerpt, maxBlockCopy, maxBookmarks, position, preferences, sectionKey, validExcerpt, type Bookmark, type BookInfo, type ErrorCode, type FromReader, type Position, type SectionLocation, type ToReader, type TocEntry } from "./model";
import { Voice } from "./voice";
import { viewHtml } from "./webview/html";

const viewType = "spine-epub.reader";
const historyKey = "readingPositions";
const appearanceKey = "appearance";
const bookmarksKey = "bookmarks";
const maxSavedBooks = 256;
const maxPrefetchBytes = 4 * 1024 * 1024;
const guideFiles = new Map([
  ["de", "README_de.md"],
  ["fr", "README_fr.md"],
  ["ja", "README_ja.md"],
  ["ko", "README_ko.md"],
  ["zh", "README_zh.md"],
]);

function fileTitle(uri: vscode.Uri): string {
  return uri.path.split("/").at(-1)?.replace(/\.epub$/i, "") || "EPUB";
}

function samePassage(first: Position, second: Position): boolean {
  if (sectionKey(first) !== sectionKey(second) || first.block !== second.block) return false;
  const offset = first.block === undefined ? first.fraction - second.fraction : first.offset - second.offset;
  return Math.abs(offset) < 0.005;
}

function bookmarkMarkdown(book: BookInfo, entries: Omit<Bookmark, "id">[]): string {
  const literal = (text: string) => text.replace(/\s+/gu, " ").trim()
    .replace(/[\\`*_\[\]<>#&~]/g, "\\$&")
    .replace(/^([+-]|\d{1,9}[.)])(?=\s)/, (marker) => marker.slice(0, -1) + "\\" + marker.slice(-1));
  const labels = new Map<string, TocEntry>();
  const collectLabels = (sections: TocEntry[]) => {
    for (const section of sections) {
      const { target } = section;
      if (target) {
        const key = sectionKey(target);
        if (!labels.has(key) || (labels.get(key)?.target?.fragment && !target.fragment)) labels.set(key, section);
      }
      collectLabels(section.children);
    }
  };
  collectLabels(book.toc);
  const grouped = new Map<string, Omit<Bookmark, "id">[]>();
  for (const entry of entries) {
    const key = sectionKey(entry.position);
    const group = grouped.get(key) ?? [];
    group.push(entry);
    grouped.set(key, group);
  }
  const output = ["# " + literal(book.title)];
  for (const section of book.sections) {
    const { path, occurrence } = section;
    const key = sectionKey(section);
    const group = grouped.get(key);
    if (!group) continue;
    const label = labels.get(key)?.label || labels.get(sectionKey({ path }))?.label || path.split("/").at(-1) || path;
    output.push("", "## " + literal(label) + (occurrence === undefined ? "" : " (" + occurrence + ")"), "");
    group.sort((first, second) => first.position.fraction - second.position.fraction);
    for (const { position: saved, label, excerpt } of group) {
      const percent = Math.round(saved.fraction * 100) + "%";
      if (!excerpt) {
        output.push("- " + (label ? literal(label) + " (" + percent + ")" : percent));
        continue;
      }
      if (output.at(-1)) output.push("");
      output.push("*" + percent + "*", "");
      if (excerpt.kind === "code") {
        // No line from the book can close the fence and introduce active Markdown.
        let width = 3;
        for (const match of label.matchAll(/`+/g)) width = Math.max(width, match[0].length + 1);
        const fence = "`".repeat(width);
        output.push(fence, label, fence);
      } else {
        output.push(...label.split("\n").map(line => "> " + literal(line).replace(/^[=|:-]/, "\\$&")));
      }
      output.push("");
    }
  }
  return output.join("\n") + "\n";
}

async function openBook(uri: vscode.Uri): Promise<Epub> {
  const title = fileTitle(uri);
  if (uri.scheme === "file") return Epub.open(uri.fsPath, title);
  let bytes: Uint8Array;
  try {
    // Non-file URI providers return a complete buffer, unlike file-backed archives.
    if ((await vscode.workspace.fs.stat(uri)).size > maxBufferedFileSize) throw new BookError("archiveLimit");
    bytes = await vscode.workspace.fs.readFile(uri);
  } catch (cause) {
    throw cause instanceof BookError ? cause : new BookError("readFile", { cause });
  }
  return Epub.open(bytes, title);
}

class ReaderDocument implements vscode.CustomDocument {
  readonly key: string;
  readonly load: Promise<Epub | ErrorCode>;
  readonly bookmarksChanged = new vscode.EventEmitter<Bookmark[]>();

  readonly bookmarkFile: vscode.Uri;
  bookmarks: Bookmark[] = [];
  bookmarkReadFailed = false;

  constructor(readonly uri: vscode.Uri, private readonly context: vscode.ExtensionContext) {
    this.key = createHash("sha256").update(uri.toString()).digest("hex");
    this.bookmarkFile = vscode.Uri.joinPath(context.globalStorageUri, this.key + ".json");
    this.load = Promise.all([
      openBook(uri).catch((error: unknown) => error instanceof BookError ? error.code : "readFile" as const),
      this.loadBookmarks().catch(() => { this.bookmarkReadFailed = true; }),
    ]).then(([book]) => book);
  }

  async loadBookmarks(): Promise<void> {
    try {
      const bytes = await vscode.workspace.fs.readFile(this.bookmarkFile);
      const saved: unknown = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(saved)) throw new Error("Invalid bookmarks");
      this.bookmarks = saved;
    } catch (error) {
      if ((error as vscode.FileSystemError).code !== "FileNotFound") throw error;
      // Migrate 0.5.x lazily on the first edit. An empty file list takes precedence
      // over old state so deleting the last bookmark stays effective after restart.
      this.bookmarks = this.context.globalState.get<Record<string, Bookmark[]>>(bookmarksKey, {})?.[this.key] ?? [];
    }
    this.bookmarkReadFailed = false;
  }

  dispose(): void {
    this.bookmarksChanged.dispose();
    void this.load.then((book) => { if (book instanceof Epub) book.dispose(); });
  }
}

class ReaderProvider implements vscode.CustomReadonlyEditorProvider<ReaderDocument> {
  private readonly history: Map<string, Position>;
  private stateWrites: Promise<unknown> = Promise.resolve();

  constructor(private readonly context: vscode.ExtensionContext) {
    const entries = context.globalState.get<Record<string, Position>>(historyKey, {});
    this.history = new Map(Object.entries(entries).slice(-maxSavedBooks));
  }

  private readBookmarks(document: ReaderDocument, book: Epub): Bookmark[] {
    const entries = document.bookmarks;
    if (!Array.isArray(entries)) return [];
    const bookmarks: Bookmark[] = [];
    for (const entry of entries) {
      const saved = position(entry?.position);
      if (!saved || !book.has(saved.path) || typeof entry.id !== "string" || typeof entry.label !== "string") continue;
      if (!book.has(saved.path, saved.occurrence)) delete saved.occurrence;
      const quote = excerpt(entry.excerpt);
      if (quote && !validExcerpt(entry.label)) continue;
      bookmarks.push({ id: entry.id, position: saved, label: quote ? entry.label : entry.label.slice(0, 160),
        ...(quote ? { excerpt: quote } : {}) });
      if (bookmarks.length >= maxBookmarks) break;
    }
    return bookmarks;
  }

  // Serialize edits across panels. VS Code also persists position and appearance as one snapshot.
  private writeState<T>(write: () => PromiseLike<T>): Promise<T> {
    const task = this.stateWrites.then(write);
    this.stateWrites = task.catch(() => {});
    return task;
  }

  private updateBookmarks(document: ReaderDocument, book: Epub,
    update: (entries: Bookmark[]) => { entries: Bookmark[]; status: "saved" | "removed" | "existing" | "full" }): Promise<"saved" | "removed" | "existing" | "full"> {
    return this.writeState(async () => {
      // Read again in case another editor instance changed this book. A failed read
      // must never turn an unreadable library into a new, empty list.
      await document.loadBookmarks();
      const { entries, status } = update(this.readBookmarks(document, book));
      if (status === "existing" || status === "full") return status;
      // Keep extracts out of the frequently updated progress snapshot. Only confirm
      // a save after the complete replacement exists in extension storage.
      const fs = vscode.workspace.fs;
      const dir = this.context.globalStorageUri;
      await fs.createDirectory(dir);
      const temporary = vscode.Uri.joinPath(dir, document.key + "." + randomUUID() + ".tmp");
      try {
        await fs.writeFile(temporary, new TextEncoder().encode(JSON.stringify(entries)));
        await fs.rename(temporary, document.bookmarkFile, { overwrite: true });
      } catch (error) {
        await fs.delete(temporary).then(undefined, () => {});
        throw error;
      }
      document.bookmarks = entries;
      document.bookmarksChanged.fire(entries);
      return status;
    });
  }

  openCustomDocument(uri: vscode.Uri): ReaderDocument {
    return new ReaderDocument(uri, this.context);
  }

  resolveCustomEditor(document: ReaderDocument, panel: vscode.WebviewPanel): void {
    const { webview } = panel;
    const { extensionUri, globalState } = this.context;
    const local = (...parts: string[]) => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, ...parts)).toString();
    const voice = new Voice(this.context);
    let disposed = false;
    let generation = 0;
    let loadingChapter = false;
    let warmingChapter = false;
    let pendingWarm: (SectionLocation & { id: number; generation: number }) | undefined;
    let readingImage = false;
    let pendingImage: (Extract<FromReader, { type: "image" }> & { generation: number }) | undefined;
    let requestedChapter: (SectionLocation & { id: number; generation: number }) | undefined;
    let searchController: AbortController | undefined;
    let contextRequest: { id: number; controller: AbortController } | undefined;
    let latestFootnote = -1;
    // Use the webview's startup time. Only send a chapter with the book if it
    // was ready in time. A slow or failed read follows the normal request path.
    let initial: Extract<ToReader, { type: "book" }>["initial"];
    void document.load.then(async book => {
      if (disposed || generation || !(book instanceof Epub)) return;
      const resume = position(this.history.get(document.key));
      const start = resume && book.has(resume.path, resume.occurrence) ? resume : book.info.sections.find(s => s.linear);
      if (!start) return;
      const chapter = await book.chapter(start.path, start.occurrence);
      if (!disposed && !generation && chapterWeight(chapter) <= maxPrefetchBytes) {
        initial = { chapter, occurrence: start.occurrence };
      }
    }).catch(() => { /* Report errors only if the reader actually requests this chapter. */ });

    const post = (message: ToReader, requestGeneration = generation) => {
      if (!disposed && requestGeneration === generation) void webview.postMessage(message).then(undefined, () => {});
    };
    const bookmarkListener = document.bookmarksChanged.event((bookmarks) => post({ type: "bookmarks", bookmarks }));

    // A jump or Webview reload may arrive during a read. Keep only the newest
    // pending request and never allow parallel inflations for this panel.
    const pumpImages = async (book: Epub) => {
      if (readingImage) return;
      readingImage = true;
      try {
        while (pendingImage && !disposed) {
          const next = pendingImage;
          pendingImage = undefined;
          const asset = await book.image(next.path, next.index, next.occurrence).catch(() => undefined);
          post({ type: "image", id: next.id, asset }, next.generation);
        }
      } finally {
        readingImage = false;
      }
    };

    const pumpChapters = async (book: Epub) => {
      if (loadingChapter) return;
      loadingChapter = true;
      try {
        while (requestedChapter && !disposed) {
          const next = requestedChapter;
          requestedChapter = undefined;
          try {
            const chapter = await book.chapter(next.path, next.occurrence);
            if (!requestedChapter) post({ type: "chapter", chapter, id: next.id }, next.generation);
          } catch (error) {
            const code = error instanceof BookError && error.code === "chapterLimit" ? "chapterLimit" : "chapter";
            if (!requestedChapter) post({ type: "error", code, id: next.id }, next.generation);
          }
        }
      } finally {
        loadingChapter = false;
      }
    };

    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(extensionUri, "dist"), vscode.Uri.joinPath(extensionUri, "media")],
    };
    const receiver = webview.onDidReceiveMessage(async (message: FromReader | undefined) => {
      if (disposed || !message || typeof message !== "object") return;
      // The panel can outlive its script, whose request IDs restart on each ready message.
      if (message.type === "ready") {
        voice.stop();
        generation++;
        pendingImage = undefined;
        requestedChapter = undefined;
        pendingWarm = undefined;
        latestFootnote = -1;
        searchController?.abort();
        contextRequest?.controller.abort();
      }
      const requestGeneration = generation;
      const reply = (response: ToReader) => post(response, requestGeneration);
      try {
        const book = await document.load;
        if (disposed || generation !== requestGeneration) return;
        if (message.type === "ready") {
          if (typeof book === "string") reply({ type: "error", code: book });
          else reply({
            type: "book", book: book.info, initial,
            position: position(this.history.get(document.key)),
            preferences: preferences(globalState.get(appearanceKey)),
            bookmarks: this.readBookmarks(document, book), bookmarkReadFailed: document.bookmarkReadFailed,
          });
          initial = undefined;
          return;
        }
        if (!(book instanceof Epub)) return;
        switch (message.type) {
          case "speak":
            await voice.speak(message, reply);
            break;
          case "stopSpeech":
            voice.stop();
            break;
          case "image":
            if (!Number.isSafeInteger(message.id) || !Number.isSafeInteger(message.index) || message.index < 0 ||
                typeof message.path !== "string" || !book.has(message.path, message.occurrence)) return;
            pendingImage = { ...message, generation: requestGeneration };
            await pumpImages(book);
            break;
          case "chapter":
            if (typeof message.path !== "string" || !book.has(message.path, message.occurrence) || !Number.isSafeInteger(message.id)) return;
            pendingWarm = undefined;
            requestedChapter = { path: message.path, occurrence: message.occurrence, id: message.id, generation: requestGeneration };
            await pumpChapters(book);
            break;
          case "prefetchChapter":
            if (loadingChapter || typeof message.path !== "string" ||
                !Number.isSafeInteger(message.id) || !book.has(message.path, message.occurrence)) return;
            // A short chapter can be close to both edges. Serialize reads and
            // keep just the latest waiting neighbor, with priority for real jumps.
            pendingWarm = { path: message.path, occurrence: message.occurrence, id: message.id, generation: requestGeneration };
            if (warmingChapter) return;
            warmingChapter = true;
            try {
              while (pendingWarm && !disposed && !loadingChapter) {
                const { id, path, occurrence, generation: owner } = pendingWarm;
                pendingWarm = undefined;
                const chapter = await book.chapter(path, occurrence).catch(() => undefined);
                if (chapter && !loadingChapter && chapterWeight(chapter) <= maxPrefetchBytes) {
                  post({ type: "prefetchedChapter", id, path, occurrence, chapter }, owner);
                }
              }
            } finally {
              warmingChapter = false;
            }
            break;
          case "footnote": {
            if (typeof message.path !== "string" || !book.has(message.path) || !Number.isSafeInteger(message.id)) return;
            latestFootnote = message.id;
            const chapter = await book.chapter(message.path).catch(() => undefined);
            if (latestFootnote === message.id) reply({ type: "footnote", chapter, id: message.id });
            break;
          }
          case "copyBlock":
          case "copyExcerpt": {
            if (!Number.isSafeInteger(message.id)) return;
            let text: string | undefined;
            if (message.type === "copyBlock") {
              if (typeof message.text === "string" && message.text.length <= maxBlockCopy && message.text.trim()) text = message.text;
            } else {
              const saved = position(message.position);
              const quote = excerpt(message.excerpt);
              if (saved && book.has(saved.path, saved.occurrence) && quote && typeof message.label === "string" && validExcerpt(message.label)) {
                text = bookmarkMarkdown(book.info, [{ position: saved, label: message.label, excerpt: quote }]);
              }
            }
            const success = !!text && panel.active && await vscode.env.clipboard.writeText(text).then(() => true, () => false);
            reply({ type: "textCopied", id: message.id, success });
            break;
          }
          case "saveBookmark":
          case "removeBookmark": {
            if (message.type === "removeBookmark" && (typeof message.id !== "string" || message.id.length > 80)) return;
            const saved = message.type === "saveBookmark" ? position(message.position) : undefined;
            if (message.type === "saveBookmark" && (!saved || !book.has(saved.path, saved.occurrence) || typeof message.label !== "string")) return;
            const quote = message.type === "saveBookmark" ? excerpt(message.excerpt) : undefined;
            const request = message.type === "saveBookmark" && Number.isSafeInteger(message.id) ? { id: message.id } : {};
            if (message.type === "saveBookmark" && message.excerpt !== undefined && (!quote || !validExcerpt(message.label))) {
              reply({ type: "bookmarks", bookmarks: this.readBookmarks(document, book), status: "failed", ...request });
              return;
            }
            try {
              const status = await this.updateBookmarks(document, book, (entries) => {
                if (message.type === "removeBookmark") {
                  return { entries: entries.filter((entry) => entry.id !== message.id), status: "removed" };
                }
                const duplicate = entries.some(entry => {
                  if (!quote) return !entry.excerpt && samePassage(entry.position, saved!);
                  return entry.excerpt?.kind === quote.kind && entry.label === message.label &&
                    sectionKey(entry.position) === sectionKey(saved!) && entry.position.block === saved!.block &&
                    entry.excerpt.range?.start === quote.range?.start;
                });
                if (duplicate) return { entries, status: "existing" };
                if (entries.length >= maxBookmarks) return { entries, status: "full" };
                const mark = { id: randomUUID(), position: saved!, label: quote ? message.label : message.label.trim().slice(0, 160),
                  ...(quote ? { excerpt: quote } : {}) };
                return { entries: [mark, ...entries], status: "saved" };
              });
              reply({ type: "bookmarks", bookmarks: this.readBookmarks(document, book), status, ...request });
            } catch {
              reply({ type: "bookmarks", bookmarks: this.readBookmarks(document, book), status: "failed", ...request });
            }
            break;
          }
          case "openBookmarks":
          case "copyBookmarks": {
            const entries = this.readBookmarks(document, book);
            if (!entries.length || !panel.active) return;
            const content = bookmarkMarkdown(book.info, entries);
            if (message.type === "copyBookmarks") {
              const success = await vscode.env.clipboard.writeText(content).then(() => true, () => false);
              reply({ type: "bookmarksCopied", success });
              break;
            }
            try {
              const notes = await vscode.workspace.openTextDocument({ language: "markdown", encoding: "utf8", content });
              await vscode.window.showTextDocument(notes, { preview: false });
              reply({ type: "bookmarksOpened", success: true });
            } catch {
              reply({ type: "bookmarksOpened", success: false });
            }
            break;
          }
          case "position": {
            const saved = position(message.value);
            if (!saved || !book.has(saved.path, saved.occurrence)) return;
            this.history.delete(document.key);
            this.history.set(document.key, saved);
            if (this.history.size > maxSavedBooks) this.history.delete(this.history.keys().next().value!);
            await this.writeState(() => globalState.update(historyKey, Object.fromEntries(this.history)));
            break;
          }
          case "preferences":
            await this.writeState(() => globalState.update(appearanceKey, preferences(message.value)));
            break;
          case "external": {
            const url = typeof message.url === "string" && externalReference(message.url);
            if (url) await vscode.env.openExternal(vscode.Uri.parse(url));
            break;
          }
          case "cancelSearch":
            searchController?.abort();
            break;
          case "cancelContext":
            if (contextRequest?.id === message.id) contextRequest.controller.abort();
            break;
          case "context": {
            if (typeof message.query !== "string" || message.query.length > 120 || !message.query.trim() ||
                !Number.isSafeInteger(message.id) || !Number.isSafeInteger(message.block) || message.block < 0 ||
                (message.direction !== -1 && message.direction !== 1) ||
                typeof message.path !== "string" || !book.has(message.path, message.occurrence)) return;
            contextRequest?.controller.abort();
            const controller = new AbortController();
            contextRequest = { id: message.id, controller };
            const skipped = await book.context(message, controller.signal, hits => {
              if (!controller.signal.aborted) reply({ type: "contextHits", id: message.id, hits });
            }).catch(() => 1);
            if (!controller.signal.aborted) reply({ type: "contextDone", id: message.id, skipped });
            break;
          }
          case "workspaceSearch":
            if (panel.active) await vscode.commands.executeCommand("workbench.view.search");
            break;
          case "quickOpen":
          case "commandPalette":
            if (panel.active) await vscode.commands.executeCommand(
              message.type === "quickOpen" ? "workbench.action.quickOpen" : "workbench.action.showCommands");
            break;
          case "search": {
            if (typeof message.query !== "string" || message.query.length > 120 || !Number.isSafeInteger(message.id)) return;
            searchController?.abort();
            const controller = new AbortController();
            searchController = controller;
            try {
              const { truncated, skipped } = await book.search(message.query, controller.signal, (hits) => {
                if (!controller.signal.aborted) reply({ type: "searchHits", id: message.id, hits });
              });
              if (!controller.signal.aborted) reply({ type: "search", id: message.id, truncated, skipped });
            } catch {
              if (!controller.signal.aborted) reply({ type: "error", code: "search", id: message.id });
            }
            break;
          }
        }
      } catch (error) {
        console.warn("Spine EPUB Reader could not process a reader action", error);
      }
    });

    panel.onDidDispose(() => {
      voice.stop();
      disposed = true;
      receiver.dispose();
      bookmarkListener.dispose();
      searchController?.abort();
      contextRequest?.controller.abort();
    });
    webview.html = viewHtml({
      source: webview.cspSource,
      css: local("media", "reader.css"),
      js: local("dist", "reader.js"),
      language: vscode.env.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en",
    });
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const open = async (uri?: vscode.Uri) => {
    const file = typeof uri?.scheme === "string" && typeof uri.path === "string" ? vscode.Uri.from(uri) : (await vscode.window.showOpenDialog({
      canSelectFiles: true,
      canSelectMany: false,
      filters: { EPUB: ["epub"] },
    }))?.[0];
    if (file) await vscode.commands.executeCommand("vscode.openWith", file, viewType);
  };
  const openGuide = async () => {
    const [locale = "en"] = vscode.env.language.toLowerCase().split("-");
    const filename = guideFiles.get(locale) ?? "README.md";
    let uri = vscode.Uri.joinPath(context.extensionUri, filename);
    if (filename === "README.md") {
      // VSCE names the extension details asset readme.md in the installed package.
      try {
        await vscode.workspace.fs.stat(uri);
      } catch {
        uri = vscode.Uri.joinPath(context.extensionUri, "readme.md");
      }
    }
    await vscode.commands.executeCommand("markdown.showPreview", uri);
  };
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(viewType, new ReaderProvider(context), {
      supportsMultipleEditorsPerDocument: true,
      webviewOptions: { retainContextWhenHidden: false },
    }),
    vscode.commands.registerCommand("spine-epub.open", open),
    vscode.commands.registerCommand("spine-epub.openFile", open),
    vscode.commands.registerCommand("spine-epub.openGuide", openGuide),
  );
}
