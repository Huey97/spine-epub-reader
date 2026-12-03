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
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine in VS Code showing the chapter list and a SQL example from Database Field Notes">
  </picture>
</p>

<p align="center"><sub>Full-size VS Code captures · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Watch the demo</a></sub></p>

## Why Spine

- **A roughly 200 KiB download, with chapters prepared as you scroll.** Spine prepares adjacent chapters near the page edge and keeps a small buffer in the reader.
- **Built for technical books.** Select and copy the original text. Chinese and Japanese prose gets a small visual gap beside Latin letters and digits. Wide code and tables scroll within the page. Spine supports embedded fonts, searchable ruby readings, vertical Japanese text, and MathML 3 with brackets and separators intact.
- **Research across chapters.** Ctrl/Cmd+F shows matches as chapters finish. Open a result to highlight the matching words in the book. Jump by printed page label, preview a footnote, or return to your paragraph. Ctrl/Cmd+Shift+F remains VS Code workspace search.
- **Read offline with local state.** Reading position, bookmarks, and typography stay with the extension host. Spine has no telemetry.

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

## Reading languages

- **Chinese, Japanese and Korean.** Read Simplified and Traditional Chinese, Korean, and horizontal or vertical Japanese with ruby. Mixed Chinese and Japanese passages get a small visual gap next to Latin letters or digits.
- **Latin, Cyrillic and Greek scripts.** Tested with English, French, German, Spanish, Portuguese, Vietnamese, Turkish, Welsh, Māori, Swahili, Russian, Ukrainian, and Greek.
- **Right-to-left and other scripts.** Tested with Arabic, Hebrew, Persian, and Urdu, plus scripts used by Bangla, Hindi, Nepali, Tamil, Thai, Lao, Khmer, Burmese, Amharic, Georgian, Armenian, Cherokee, and Inuktitut.

Search and copy retain the original characters. Spine uses fonts embedded in the EPUB or available on your system. Reader controls are available in English and Simplified Chinese. [Language coverage and font tests](docs/testing.md#多语言正文)

## Benchmarks

VS Code 1.106.3 on one Linux x64 host, using a **74.3 MiB EPUB with 72 illustrated chapters**.

| Reader | Quick Open to first decoded illustration |
| --- | ---: |
| **Spine 0.5.2** | **329 ms** |
| Zovo EPUB Viewer | 559 ms |
| Office Viewer | 2,619 ms |

Across 10 chapter changes, Spine took **100 ms median and 133 ms P95** through image decoding. These single-run desktop measurements used separate VS Code profiles on the same host. [Test setup and results](docs/testing.md#052-性能对照)

Zovo led on the three small DAISY test books. Across five opens per book, median cover times ranged from **281–311 ms** for Zovo, **298–323 ms** for Spine, and **624–707 ms** for Office Viewer. [Public test books and measurements](docs/testing.md#daisy-公开样书对照)

In a separate Node.js benchmark on the illustrated EPUB, the first search batch arrived in **0.2 ms median** and the full scan finished in **11.8 ms median** over 12 runs. These timings measure the EPUB engine. [Benchmark script](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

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

Spine reads the book index first and loads chapters with their assets on demand. It supports **DRM-free EPUB 2 and 3** up to **160 MiB**, with scrolling chapters and zoom for basic single-page fixed layouts. Each chapter has a **20 MiB** embedded resource budget. Images beyond that budget show a placeholder. Pagination, spreads, audio, video, and media overlays are outside the current scope.

Spine prepares the adjacent chapter as you approach the edge. One trackpad gesture stays on the newly opened page, and scrolling back across the edge resumes at the end of the previous page. If a chapter cannot load, retry it from the reading pane or continue to the next page.

Books open read-only. Progress, bookmarks, and appearance preferences stay with the VS Code extension host. Book scripts and remote embeds are blocked. External HTTP and HTTPS links open in your browser when activated. The extension has no telemetry.

## Compared with other VS Code readers

**[Office Viewer 4.2.3](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)** opens many document formats and remembers EPUB reading progress. Spine loads chapters on demand and opened the illustrated EPUB sooner in the first-image test above.

**[Zovo EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)** supports paged, scrolling, and two-column layouts, footnote previews, and keyboard search navigation. Spine preserves publisher CSS, embedded fonts, and inline SVG, and fits single-page fixed layouts to the editor.

**[VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)** offers a bookshelf, pagination, and reading history. In Spine you can select the original text, scroll wide code and tables inside the page, and resume at the paragraph you last read.

**[renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader)** offers quick keyboard access, a bookshelf, and per-reader font controls. Spine opens EPUBs as VS Code editor tabs, keeps workspace search available, and uses the editor’s high-contrast themes.

**[Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)** supports highlights, notes, image tools, and read-aloud. Spine lets you look up technical references with progressive book search and links to printed page labels.

**[PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)** offers a workspace library and exports annotations and bookmarks to Markdown. Spine shows book-search matches as the scan runs and copies bookmarks to Markdown grouped by chapter.

### Compared with desktop readers

**[calibre](https://manual.calibre-ebook.com/viewer.html)** organizes a book library and offers paged and flowing layouts, highlights, and read-aloud. Spine lets you read a technical EPUB beside your code using your usual editor shortcuts.

**[Thorium Reader](https://www.edrlab.org/software/thorium-reader/)** supports accessible EPUB reading, media overlays, annotations, and library catalogs. Spine keeps a local EPUB open as an editor tab and remembers your paragraph while you switch to code or the terminal.

**[Foliate](https://github.com/johnfactotum/foliate/releases)** offers refined typography, gesture-based pagination, annotations, and read-aloud. Spine keeps wide tables and code inside the editor, previews footnotes in place, and copies bookmarks grouped by chapter.

[Comparison sources, issue reports, and implementation notes](docs/research.md)

In four selected W3C EPUB tests, Spine and Office Viewer rendered MathML, embedded SVG, WOFF2 fonts, and a data-URL image. Zovo rendered the MathML and data-URL tests. [Test cases and observations](docs/testing.md#w3c-epub-公开用例)

## Feedback and contributions

Help make Spine the best way to read EPUBs in VS Code. Share what works, report a rough edge, suggest a feature, or send a pull request. A screenshot, steps to reproduce, or a small EPUB you can share helps us turn feedback into a test. [Give feedback](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [Contribute](#development)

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

Small EPUBs built with `test/fixtures.mjs` help reproduce publisher-style issues.

[MIT License](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
