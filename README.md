<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Read technical EPUBs in VS Code. Search the whole book, preview footnotes in place, and return to the last paragraph.
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">Download VSIX</a> · <a href="#why-spine">Why Spine</a> · <a href="#reading">Reading</a> ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <strong lang="en">English</strong> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_zh.md" lang="zh-CN">简体中文</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ja.md" lang="ja">日本語</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ko.md" lang="ko">한국어</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_fr.md" lang="fr">Français</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_de.md" lang="de">Deutsch</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp" width="896" alt="A VS Code recording of Spine opening a footnote, finding a passage, and saving a bookmark">
  </picture>
</p>

<p align="center"><sub>Full-size VS Code captures · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a></sub></p>

## Why Spine

- **Under 200 KiB, with chapters prepared as you scroll.** Spine prepares adjacent chapters near the page edge and keeps a small buffer in the reader.
- **Built for technical books.** Select and copy the original text. Chinese and Japanese prose gets a small visual gap beside Latin letters and digits. Wide code and tables scroll within the page. Spine supports embedded fonts, searchable ruby readings, vertical Japanese text, and MathML 3 with brackets and separators intact.
- **Research across chapters.** Ctrl/Cmd+F shows matches as chapters finish. Open a result to highlight the matching words in the book. Jump by printed page label, preview a footnote, or return to your paragraph. Ctrl/Cmd+Shift+F remains VS Code workspace search.
- **Read offline with local state.** Reading position, bookmarks, and typography stay with the extension host. Spine has no telemetry.

### Performance on an illustrated book

VS Code 1.106.3 on one Linux x64 host, using the same 74.3 MiB EPUB with 72 illustrated chapters.

| Measured time | Spine 0.5.1 | Spine 0.5.0 | Office Viewer 4.2.3 |
| --- | ---: | ---: | ---: |
| Quick Open to first decoded illustration | 347 ms | 354 ms | 2,643 ms |
| Chapter change to decoded illustration, median of 10 | 100 ms | 117 ms | — |
| Chapter change to decoded illustration, P95 of 10 | 134 ms | 151 ms | — |

These are single-run measurements for each build, with separate VS Code profiles on the same host. A dash indicates a timing we did not measure. [Test setup and additional results](docs/testing.md#051-性能对照)

## Install

Use **VS Code 1.106+** with a Node.js extension host.

1. Download `spine-epub-reader-*.vsix` from [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest).
2. Run **Extensions: Install from VSIX…** in the Command Palette and select the file.
3. Open an `.epub` from the Explorer or run **Spine EPUB Reader: Open EPUB…**.

After installation, **Spine EPUB Reader: Open Guide** opens this guide in your VS Code display language. English, 简体中文, 日本語, 한국어, Français, and Deutsch are available.

If another extension is your EPUB default, use **Open with Spine EPUB Reader** from the Explorer or **Reopen Editor With… → Spine EPUB Reader** from an open tab. To make Spine your default, add this to VS Code settings.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Reading

- **Find your way through the book.** When Contents starts closed, the chapter list and printed page menu are built the first time you open it. Filter long contents lists with their parent headings intact. Repeated printed page numbers get distinct labels. Following a reference into a collapsed example opens it at the target.
- **Make room in a split editor.** On a narrow split, dismiss the sidebar with its close button or click back into the page.
- **Check a detail and keep reading.** Open marked footnotes and follow nested notes in place. Save up to 100 bookmarks per book, copy them as Markdown grouped by chapter, and resume at the last paragraph across sessions.
- **Keep your place when resizing.** A taller editor can reach the end of a chapter before the current paragraph reaches the top. Spine keeps that paragraph for the next resize or tab reload.
- **Return to your search.** When VS Code reloads the open EPUB tab, the search field keeps your query. A submitted search resumes when the Search panel is visible.
- **Inspect illustrations in a split editor.** Choose **Enlarge** beside an embedded raster image to see its caption and zoom in. Use **Background** to switch between light and dark for transparent diagrams. Tab to the image view to pan with the arrow keys, then press Esc to return to the page.
- **Set your reading type.** Keep the book’s typography or choose a serif, sans-serif, or installed font under **Appearance → Text font**. Theme, type size, and line spacing can be adjusted independently.
- **Use a readable paper color.** Light and Sepia apply their own text and link colors to faint publisher captions while keeping the book’s typography.
- **Read shaded passages in Dark.** Dark and high-contrast themes keep text and links readable over publisher gradients. Image-only gradients, embedded images, and fixed-layout pages retain their styling.

| Action | Shortcut |
| --- | --- |
| Find text in the book | **Ctrl+F** or **Cmd+F**. Selected text from the page or a footnote fills the search field. |
| Step through results from the search field | **Enter** or **Shift+Enter** after matches appear |
| Previous or next page | Scroll past the top or bottom, or press **Left** or **Right** with the text focused |
| Read with the keyboard | **Page Down** or **Space** scrolls down. **Page Up** or **Shift+Space** scrolls up. Press again at a page edge to continue. |
| Close the current illustration, footnote, appearance panel, or sidebar | **Esc** |

If the EPUB repeats a chapter in its reading order, each occurrence has its own progress and bookmarks. Book links open the first occurrence in the main reading order.

Spine reads the book index first and loads chapters with their assets on demand. It supports **DRM-free EPUB 2 and 3** up to **160 MiB**, with scrolling chapters and zoom for basic single-page fixed layouts. Pagination, spreads, audio, video, and media overlays are outside the current scope.

Spine prepares the adjacent chapter as you approach the edge. One trackpad gesture stays on the newly opened page, and scrolling back across the edge resumes at the end of the previous page. If a chapter cannot load, retry it from the reading pane or continue to the next page.

Books open read-only. Progress, bookmarks, and appearance preferences stay with the VS Code extension host. Book scripts and remote embeds are blocked. External HTTP and HTTPS links open in your browser when activated. The extension has no telemetry.

## Compared with other VS Code readers

| Reader | What it does well | Where Spine helps |
| --- | --- | --- |
| Office Viewer 4.2.3 | Opens many document formats and remembers EPUB reading progress. | A dedicated EPUB editor loads chapters on demand. The controlled 74.3 MiB test above measured an earlier first image with Spine. [Office Viewer](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) |
| Zovo EPUB Viewer | Paged and scrolled reading, two columns, footnote previews, and keyboard search navigation. | Spine preserves publisher CSS, embedded fonts, and inline SVG, and fits single-page fixed layouts. [Zovo's supported features and limits](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) |
| VSRead | A bookshelf, pagination, and a reading history. | Select text directly, scroll wide code and tables within the page, and resume at a reading paragraph. [VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) |
| renkun EPUB Reader | Quick keyboard access, a bookshelf, and per-reader font controls. | Open EPUBs directly as VS Code editor tabs, keep workspace search available, and use VS Code's high-contrast themes. [renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader) |
| Book Reader | Highlights, notes, image tools, and read-aloud. | Spine focuses on technical layout and fast in-editor reference work, with progressive search and links to publisher page labels. [Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) |
| PDF & EPUB Book Reader | A workspace library and Markdown export for annotations and bookmarks. | Spine searches across the EPUB and surfaces matches during the scan. It also copies chapter-grouped bookmarks into Markdown. [PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) |

### Compared with desktop readers

| Reader | What it does well | When Spine fits |
| --- | --- | --- |
| calibre | Organizes a book library, offers paged and flowing layouts, highlights, and read-aloud. | Read a technical EPUB side by side with your code, with the same editor workflow and shortcuts. [calibre viewer manual](https://manual.calibre-ebook.com/viewer.html) |
| Thorium Reader | EPUB accessibility, media overlays, annotations, and library catalogs. | Open a local EPUB as a VS Code tab and keep its place while switching to the terminal or code. [Thorium features](https://www.edrlab.org/software/thorium-reader/) |
| Foliate | Refined typography, paginated gestures, annotations, and read-aloud. | Stay in the editor and preserve wide tables and code blocks, preview footnotes, and copy chapter-grouped bookmarks. [Foliate](https://github.com/johnfactotum/foliate/releases) |

[Comparison sources, issue reports, and implementation notes](docs/research.md)

## Development

Install Node.js **22.2+** to build or package the extension.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Run `npm run package` to build a VSIX under `release/`.

Run `npm test` for the parser and extension host. For the Webview suite, run `npx playwright-core install chromium` followed by `npm run test:ui`.

- [Testing and benchmarks](docs/testing.md)
- [EPUB reader comparison](docs/research.md)
- [Marketplace publishing](docs/publishing.md)

When reporting a rendering issue, include your OS, VS Code version, steps to reproduce, and an EPUB you can share. Generated test books live in `test/fixtures.mjs`. [Open an issue](https://github.com/Huey97/spine-epub-reader/issues)

[MIT License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
