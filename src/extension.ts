import { createHash, randomUUID } from "node:crypto";
import * as vscode from "vscode";
import { Epub, externalReference, maxBufferedFileSize } from "./epub";
import { BookError, chapterWeight, maxBookmarks, position, preferences, sectionKey, type Bookmark, type BookInfo, type ErrorCode, type FromReader, type Position, type SectionLocation, type ToReader, type TocEntry } from "./model";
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

function bookmarkMarkdown(book: BookInfo, entries: Bookmark[]): string {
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
  const grouped = new Map<string, Bookmark[]>();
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
    for (const { position: saved, label: excerpt } of group) {
      const percent = Math.round(saved.fraction * 100) + "%";
      output.push("- " + (excerpt ? literal(excerpt) + " (" + percent + ")" : percent));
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

  constructor(readonly uri: vscode.Uri) {
    this.key = createHash("sha256").update(uri.toString()).digest("hex");
    this.load = openBook(uri).catch((error: unknown) => error instanceof BookError ? error.code : "readFile");
  }

  dispose(): void {
    this.bookmarksChanged.dispose();
    void this.load.then((book) => { if (book instanceof Epub) book.dispose(); });
  }
}

class ReaderProvider implements vscode.CustomReadonlyEditorProvider<ReaderDocument> {
  private readonly history: Map<string, Position>;
  private bookmarks: Map<string, Bookmark[]>;
  private bookmarkWrites: Promise<unknown> = Promise.resolve();

  constructor(private readonly context: vscode.ExtensionContext) {
    const entries = context.globalState.get<Record<string, Position>>(historyKey, {});
    this.history = new Map(Object.entries(entries).slice(-maxSavedBooks));
    this.bookmarks = new Map(Object.entries(context.globalState.get<Record<string, Bookmark[]>>(bookmarksKey, {})));
  }

  private readBookmarks(document: ReaderDocument, book: Epub): Bookmark[] {
    const entries = this.bookmarks.get(document.key);
    if (!Array.isArray(entries)) return [];
    const bookmarks: Bookmark[] = [];
    for (const entry of entries) {
      const saved = position(entry?.position);
      if (!saved || !book.has(saved.path) || typeof entry.id !== "string" || typeof entry.label !== "string") continue;
      if (!book.has(saved.path, saved.occurrence)) delete saved.occurrence;
      bookmarks.push({ id: entry.id, label: entry.label.slice(0, 160), position: saved });
      if (bookmarks.length >= maxBookmarks) break;
    }
    return bookmarks;
  }

  private updateBookmarks(document: ReaderDocument, book: Epub,
    update: (entries: Bookmark[]) => { entries: Bookmark[]; status: "saved" | "removed" | "existing" }): Promise<"saved" | "removed" | "existing"> {
    const task = this.bookmarkWrites.then(async () => {
      const { entries, status } = update(this.readBookmarks(document, book));
      if (status === "existing") return status;
      const next = new Map(this.bookmarks);
      next.delete(document.key);
      if (entries.length) next.set(document.key, entries);
      await this.context.globalState.update(bookmarksKey, Object.fromEntries(next));
      this.bookmarks = next;
      document.bookmarksChanged.fire(entries);
      return status;
    });
    this.bookmarkWrites = task.catch(() => {});
    return task;
  }

  openCustomDocument(uri: vscode.Uri): ReaderDocument {
    return new ReaderDocument(uri);
  }

  resolveCustomEditor(document: ReaderDocument, panel: vscode.WebviewPanel): void {
    const { webview } = panel;
    const { extensionUri, globalState } = this.context;
    const local = (...parts: string[]) => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, ...parts)).toString();
    let disposed = false;
    let generation = 0;
    let loadingChapter = false;
    let warmingChapter = false;
    let readingImage = false;
    let pendingImage: (Extract<FromReader, { type: "image" }> & { generation: number }) | undefined;
    let requestedChapter: (SectionLocation & { id: number; generation: number }) | undefined;
    let searchController: AbortController | undefined;
    let latestFootnote = -1;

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
          } catch {
            if (!requestedChapter) post({ type: "error", code: "chapter", id: next.id }, next.generation);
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
        generation++;
        pendingImage = undefined;
        requestedChapter = undefined;
        latestFootnote = -1;
        searchController?.abort();
      }
      const requestGeneration = generation;
      const reply = (response: ToReader) => post(response, requestGeneration);
      try {
        const book = await document.load;
        if (disposed || generation !== requestGeneration) return;
        if (message.type === "ready") {
          if (typeof book === "string") reply({ type: "error", code: book });
          else reply({
            type: "book", book: book.info,
            position: position(this.history.get(document.key)),
            preferences: preferences(globalState.get(appearanceKey)),
            bookmarks: this.readBookmarks(document, book),
          });
          return;
        }
        if (!(book instanceof Epub)) return;
        switch (message.type) {
          case "image":
            if (!Number.isSafeInteger(message.id) || !Number.isSafeInteger(message.index) || message.index < 0 ||
                typeof message.path !== "string" || !book.has(message.path, message.occurrence)) return;
            pendingImage = { ...message, generation: requestGeneration };
            await pumpImages(book);
            break;
          case "chapter":
            if (typeof message.path !== "string" || !book.has(message.path, message.occurrence) || !Number.isSafeInteger(message.id)) return;
            requestedChapter = { path: message.path, occurrence: message.occurrence, id: message.id, generation: requestGeneration };
            await pumpChapters(book);
            break;
          case "prefetchChapter":
            if (warmingChapter || loadingChapter || typeof message.path !== "string" ||
                !Number.isSafeInteger(message.id) || !book.has(message.path, message.occurrence)) return;
            warmingChapter = true;
            try {
              const { id, path, occurrence } = message;
              const chapter = await book.chapter(path, occurrence);
              // Let readers turn immediately when the upcoming chapter fits in a
              // small Webview buffer. Large chapters stay cached in the host.
              if (!loadingChapter && chapterWeight(chapter) <= maxPrefetchBytes) {
                reply({ type: "prefetchedChapter", id, path, occurrence, chapter });
              }
            } catch {
              // The normal chapter request will report unavailable content.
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
          case "saveBookmark":
          case "removeBookmark": {
            if (message.type === "removeBookmark" && (typeof message.id !== "string" || message.id.length > 80)) return;
            const saved = message.type === "saveBookmark" ? position(message.position) : undefined;
            if (message.type === "saveBookmark" && (!saved || !book.has(saved.path, saved.occurrence) || typeof message.label !== "string")) return;
            try {
              const status = await this.updateBookmarks(document, book, (entries) => {
                if (message.type === "removeBookmark") {
                  return { entries: entries.filter((entry) => entry.id !== message.id), status: "removed" };
                }
                if (entries.length >= maxBookmarks || entries.some((entry) => samePassage(entry.position, saved!))) {
                  return { entries, status: "existing" };
                }
                const mark = { id: randomUUID(), position: saved!, label: message.label.trim().slice(0, 160) };
                return { entries: [mark, ...entries], status: "saved" };
              });
              reply({ type: "bookmarks", bookmarks: this.readBookmarks(document, book), status });
            } catch {
              reply({ type: "bookmarks", bookmarks: this.readBookmarks(document, book), status: "failed" });
            }
            break;
          }
          case "copyBookmarks": {
            const entries = this.readBookmarks(document, book);
            if (!entries.length || !panel.active) return;
            const success = await vscode.env.clipboard.writeText(bookmarkMarkdown(book.info, entries)).then(() => true, () => false);
            reply({ type: "bookmarksCopied", success });
            break;
          }
          case "position": {
            const saved = position(message.value);
            if (!saved || !book.has(saved.path, saved.occurrence)) return;
            this.history.delete(document.key);
            this.history.set(document.key, saved);
            if (this.history.size > maxSavedBooks) this.history.delete(this.history.keys().next().value!);
            await globalState.update(historyKey, Object.fromEntries(this.history));
            break;
          }
          case "preferences":
            await globalState.update(appearanceKey, preferences(message.value));
            break;
          case "external": {
            const url = typeof message.url === "string" && externalReference(message.url);
            if (url) await vscode.env.openExternal(vscode.Uri.parse(url));
            break;
          }
          case "cancelSearch":
            searchController?.abort();
            break;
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
      disposed = true;
      receiver.dispose();
      bookmarkListener.dispose();
      searchController?.abort();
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
