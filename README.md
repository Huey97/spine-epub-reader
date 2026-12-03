<p align="center"><img src="media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  EPUB reading in VS Code with whole-book search, footnote previews, and bookmarks.
</p>

<p align="center">
  <a href="#install">Install</a> · <a href="#reading">Reading</a> ·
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

Build the package with Node.js **22.2+**, then install it in **VS Code 1.106+** with a Node.js extension host.

```sh
git clone https://github.com/Huey97/spine-epub-reader.git
cd spine-epub-reader
npm ci
npm run package
```

Run **Extensions: Install from VSIX…** in the Command Palette and choose the package in `release/`. Open an `.epub` from the Explorer or use **Spine EPUB Reader: Open EPUB…**.

If another extension is your EPUB default, use **Open with Spine EPUB Reader** from the Explorer or **Reopen Editor With… → Spine EPUB Reader** from an open tab. To make Spine your default, add this to VS Code settings.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Reading

- **Find your way through the book.** Filter long contents lists, search passages across the book, or jump to a publisher-supplied page label. The back button returns to your reading position after a jump.
- **Check a detail and keep reading.** Open marked footnotes in place. Save up to 100 bookmarks per book and resume at the last paragraph across sessions.
- **Read code and figures comfortably.** Scroll wide code blocks and tables, select text, and view embedded images, fonts, SVG, and MathML. Adjust the theme, font, size, and spacing, or retain the book’s styles.

| Action | Shortcut |
| --- | --- |
| Find text in the book | **Ctrl+F** or **Cmd+F** |
| Previous or next chapter | **Left** or **Right** with the page focused, following the book’s reading direction |
| Close the current footnote, appearance panel, or sidebar | **Esc** |

Spine reads the book index first and loads chapters with their assets on demand. It supports **DRM-free EPUB 2 and 3** up to **160 MiB**, with scrolling chapters and zoom for basic single-page fixed layouts. Pagination, spreads, audio, video, and media overlays are outside the current scope.

Books open read-only. Progress, bookmarks, and appearance preferences stay with the VS Code extension host. Book scripts and remote embeds are blocked. External HTTP and HTTPS links open in your browser when activated. The extension has no telemetry.

## Development

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Run `npm test` for the parser and extension host. For the Webview suite, run `npx playwright-core install chromium` followed by `npm run test:ui`.

- [Testing and benchmarks](docs/testing.md)
- [EPUB reader comparison](docs/research.md)
- [Marketplace publishing](docs/publishing.md)

When reporting a rendering issue, include your OS, VS Code version, steps to reproduce, and an EPUB you can share. Generated test books live in `test/fixtures.mjs`. [Open an issue](https://github.com/Huey97/spine-epub-reader/issues)

[MIT License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
