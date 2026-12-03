<p align="center"><img src="media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Read technical EPUBs in VS Code. Search the whole book, preview footnotes in place, and return to the last paragraph.
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/download/v0.3.0/spine-epub-reader-0.3.0.vsix">Download VSIX</a> · <a href="#why-spine">Why Spine</a> · <a href="#reading">Reading</a> ·
  <a href="#development">Development</a> · <a href="README_zh.md" lang="zh-CN">简体中文</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/reader.png">
    <img src="docs/reader-demo.webp" width="960" alt="A VS Code recording of Spine opening a footnote, finding a passage, and saving a bookmark">
  </picture>
</p>

<p align="center"><sub>Recorded in VS Code. Open a footnote, find a passage, and bookmark it. <a href="docs/reader.png">Still image</a></sub></p>

## Install

Use **VS Code 1.106+** with a Node.js extension host.

1. Download `spine-epub-reader-0.3.0.vsix` from [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/tag/v0.3.0).
2. Run **Extensions: Install from VSIX…** in the Command Palette and select the file.
3. Open an `.epub` from the Explorer or run **Spine EPUB Reader: Open EPUB…**.

If another extension is your EPUB default, use **Open with Spine EPUB Reader** from the Explorer or **Reopen Editor With… → Spine EPUB Reader** from an open tab. To make Spine your default, add this to VS Code settings.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Why Spine

- **A 363 KiB EPUB editor with on-demand chapter loading.** In one Linux VS Code run with the same 74.3 MiB illustrated book, the first image loaded in 325 ms with Spine 0.3.0 and 2,624 ms with Office Viewer 4.2.3. [Test setup and timings](docs/testing.md#030-发布验证)
- **Built for technical books.** Select text normally. Wide code blocks and tables scroll within the page. Spine supports embedded fonts, ruby annotations, and MathML 3 with brackets and separators intact.
- **Research across chapters.** Ctrl/Cmd+F shows matches as chapters finish. Open a result to highlight the matching words in the book. Jump by printed page label, preview a footnote, or return to your paragraph. Ctrl/Cmd+Shift+F remains VS Code workspace search.
- **Read offline with local state.** Reading position, bookmarks, and typography stay with the extension host. Spine has no telemetry.

Office Viewer handles many document formats, VSRead offers a bookshelf and pagination, and Zovo has pagination and footnote previews. Spine combines on-demand chapter loading, technical layout, and paragraph-level reading state in a dedicated VS Code editor. [Feature and issue comparison](docs/research.md)

## Reading

- **Find your way through the book.** Filter long contents lists with their parent headings intact. Following a reference into a collapsed example opens it at the target.
- **Check a detail and keep reading.** Open marked footnotes in place. Save up to 100 bookmarks per book, copy them as Markdown grouped by chapter, and resume at the last paragraph across sessions.
- **Inspect illustrations in a split editor.** Choose **Enlarge** beside an embedded raster image to see its caption and zoom in. Tab to the image view and use the arrow keys to pan, then press Esc to return to the page.
- **Set your reading type.** Adjust the theme, font, size, and spacing, or keep the book’s styles.

| Action | Shortcut |
| --- | --- |
| Find text in the book | **Ctrl+F** or **Cmd+F** |
| Step through results from the search field | **Enter** or **Shift+Enter** after matches appear |
| Previous or next chapter | **Left** or **Right** with the page focused, following the book’s reading direction |
| Close the current illustration, footnote, appearance panel, or sidebar | **Esc** |

If the EPUB repeats a chapter in its reading order, each occurrence has its own progress and bookmarks. Book links open the first occurrence in the main reading order.

Spine reads the book index first and loads chapters with their assets on demand. It supports **DRM-free EPUB 2 and 3** up to **160 MiB**, with scrolling chapters and zoom for basic single-page fixed layouts. Pagination, spreads, audio, video, and media overlays are outside the current scope.

If a chapter cannot load, retry it from the reading pane or continue to the next chapter.

Books open read-only. Progress, bookmarks, and appearance preferences stay with the VS Code extension host. Book scripts and remote embeds are blocked. External HTTP and HTTPS links open in your browser when activated. The extension has no telemetry.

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
