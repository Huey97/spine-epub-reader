<p align="center">
  <img src="media/icon.png" width="80" height="80" alt="Spine book icon">
</p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Read EPUB books in Visual Studio Code with fast chapter loading, readable technical typography, and local progress.
</p>

<p align="center">
  <a href="#quick-start"><img src="https://img.shields.io/badge/VS%20Code-1.106%2B-286e63" alt="VS Code 1.106 or later"></a>
  <a href="#compatibility"><img src="https://img.shields.io/badge/EPUB-2%20%26%203-286e63" alt="EPUB 2 and EPUB 3"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-286e63" alt="MIT License"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#development">Development</a> ·
  <a href="README_zh.md" lang="zh-CN">简体中文</a>
</p>

<p align="center">
  <a href="docs/reader.png">
    <img src="docs/reader.png" width="740" alt="Spine in VS Code showing a chapter, nested contents, an illustration, a code block, and a table">
  </a>
</p>

## Quick start

Spine runs in **VS Code 1.106 or later** with a Node.js extension host. To build an installable package, use Node.js 22.2 or later.

```sh
git clone https://github.com/Huey97/spine-epub-reader.git
cd spine-epub-reader
npm ci
npm run package
```

1. Run **Extensions: Install from VSIX…** from the Command Palette and select the `.vsix` from `release/`.
2. Open an `.epub` in the Explorer or run **Spine EPUB Reader: Open EPUB…**.
3. If another extension handles EPUB files, right-click the file and select **Open with Spine EPUB Reader**. For an open tab, use **Reopen Editor With… → Spine EPUB Reader**.

To make Spine the default EPUB editor, add this entry to your VS Code settings.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Features

| When you want to | Use |
| --- | --- |
| Keep opening and switching chapters responsive | Spine reads the book index first, then loads chapter text and bundled assets as you navigate. |
| Read technical material comfortably | Selectable text, horizontally scrollable code and tables, inline SVG and MathML, and embedded images and fonts. |
| Find a passage quickly | Nested EPUB 3 or EPUB 2 NCX contents, whole-book search, and a back button that returns to the previous reading position. |
| Check a reference without losing your place | Preview marked footnotes in a popup using the current theme and typography. Choose **Read in chapter** for the surrounding context. |
| Pick up where you left off | Resume at the last paragraph across sessions. Use **Bookmark this position** to save up to 100 reference points per book. |
| Adjust the page to your screen | Change themes, fonts, size, and spacing. Toggle **Use book styles** for reflowable chapters and zoom single-page fixed layouts. |

### Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Previous or next chapter | **Left** or **Right** when the chapter has focus, following the book’s reading direction |
| Search the whole book | **Ctrl+F** or **Cmd+F** |
| Close a footnote, appearance panel, or sidebar | **Esc** |

## Compatibility

Spine opens DRM-free EPUB 2 and EPUB 3 archives up to **160 MiB**. It supports scrolling chapters and basic single-page fixed layouts. Pagination, fixed-layout spreads, audio, video, and media overlays are outside the current scope.

Books open read-only. The VS Code extension host stores progress, bookmarks, and appearance preferences locally. Spine has no telemetry and blocks book scripts and remote embedded resources. Activating an external HTTP or HTTPS link opens it in your browser.

## Development

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

| Task | Command |
| --- | --- |
| Type check, build, and run parser and extension-host tests | `npm test` |
| Set up Chromium for Webview tests | `npx playwright-core install chromium` |
| Run Webview tests | `npm run test:ui` |
| Build the installable VSIX | `npm run package` |

- [Testing and performance](docs/testing.md)
- [EPUB reader comparison](docs/research.md)
- [Marketplace publishing](docs/publishing.md)

## Contributing

For rendering and navigation issues, include your OS, VS Code version, steps to reproduce, and a small EPUB you can share. The project’s generated test books live in `test/fixtures.mjs`. [Open an issue](https://github.com/Huey97/spine-epub-reader/issues)

## License

Spine is available under the [MIT License](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for bundled libraries.
