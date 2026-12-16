<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  Read technical EPUBs beside your code. See how the author introduced a term, then pick up at the very word you selected.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader">Install in VS Code</a> · <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">Download VSIX</a> · <a href="#why-spine">Why Spine</a> · <a href="#reading">Reading</a> ·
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="Spine in VS Code showing an earlier passage about the journal beside the current paragraph">
  </picture>
</p>

<p align="center"><sub>Full-size VS Code captures · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">Watch the demo</a></sub></p>

## Why Spine

You’re three chapters in. What did the author mean by *journal*?

1. Select `journal` and choose **Look back**. Read the sentence from chapter one without leaving your page.
2. Choose **Open passage** for the full explanation. **Back to selection** takes you to the same occurrence, even if the word appears twice in one paragraph.
3. If the sentence was enough, press **Esc** and keep reading. Your search and bookmarks are untouched.

- **Start with the page.** Open an EPUB and scroll. The contents stay out of the way until you need them. Spine prepares adjacent chapters as you read. The extension is about 253 KiB.
- **Read comfortably in a split.** Reading pairs Latin serif type with regional CJK fonts and adjusts line spacing to the language. Open the sliders to see changes on your page. Code and wide tables scroll horizontally within the text.
- **Take an example with you.** Copy a whole code block, save a passage or paste a Markdown excerpt with the book title and chapter into your notes.
- **Keep it local.** Spine reads on the VS Code extension host. It sends no reading telemetry and makes no external lookup requests.
- **What we checked.** We opened 18 local books with 1,134 chapters, decoded a 541-page scan with at most five page images attached at once, and checked text contrast and line breaks in eight VS Code themes. On the sample paragraph, line breaks stayed the same and contrast ranged from 4.75∶1 to 21∶1.

## Install

You’ll need **VS Code 1.106 or later** with a Node.js extension host. Install Spine from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader). To install a VSIX manually, follow the steps below.

1. Download `spine-epub-reader-*.vsix` from [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest).
2. Run **Extensions: Install from VSIX…** in the Command Palette and select the file.
3. Open an `.epub` from the Explorer or run **Spine EPUB Reader: Open EPUB…**.

Run **Spine EPUB Reader: Open Guide** to read this guide in your VS Code display language. It’s available in English, Simplified Chinese, Japanese, Korean, French, and German.

If VS Code uses another extension for EPUBs, choose **Open with Spine EPUB Reader** in the Explorer or **Reopen Editor With… → Spine EPUB Reader** in the tab. Add the following to your VS Code settings to open EPUBs with Spine by default.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## Reading

### Find a passage without losing your place

**Look back** works on a short selection in one paragraph of reflowable text. It shows up to three nearby matches in earlier paragraphs. Select **Later** to look ahead. The card quotes the book, so you may see a definition or an example.

Use **Ctrl/Cmd+F** to search across the book, including passages farther away. Results appear chapter by chapter. **Ctrl/Cmd+Shift+F** still searches the workspace.

- **Return after a search.** Visit as many results as you like for one query. Click the curved arrow once to return to the passage where you started.
- **Pick up a search after a reload.** When VS Code reloads the EPUB tab, the search field keeps your query. Searches you’ve already submitted resume when the Search panel is visible.
- **Look up a footnote and keep reading.** Preview marked footnotes and follow links to nested notes in place. Save up to 100 bookmarks per book and copy them as Markdown grouped by chapter. Spine remembers your last paragraph across sessions.

### Make the page yours

- **Choose a reading style.** New readers start in Reading. Spine keeps your saved settings on upgrade. Use the sliders button to compare Reading and Book default, or pick a serif, sans serif or installed font. Choose a theme and adjust the text size from 75% to 200%.
- **Set the rhythm.** Under Spacing & layout, keep automatic spacing or choose a line height and one of three widths for horizontal text. Fixed pages and scans offer zoom and theme controls.
- **Read a spread.** Scrolling is the default. Under Spacing & layout, choose **Pages** for horizontal text. The wheel, arrow buttons and Page Up/Down turn a spread. A wide editor fits two pages. Split the editor or increase text size and the view switches to one page when space runs short. Complex layouts can fall back to scrolling.
- **Stay in focus.** The four-corner button hides navigation. Text settings and the route back stay within reach. Esc closes settings first, then leaves focus mode.
- **Keep your place when resizing.** When the editor gets taller, you may hit the end of the chapter before your current paragraph can reach the top. Spine remembers that paragraph for the next resize or tab reload.
- **Keep captions legible in Light and Sepia.** These themes apply their text and link colors to faint publisher captions while keeping the book’s typography.
- **Read shaded passages in Dark.** Dark and high-contrast themes keep text and links readable over publisher gradients. Image-only gradients, embedded images, and fixed-layout pages retain their styling.

### Work with examples and references

- **Copy a complete example.** Hover over a `pre` block in reflowable text and click the copy icon. Or focus the block and press Ctrl/Cmd+C with no text selected. This copies the whole block, including lines outside the visible area.
- **Keep the source with your notes.** Select up to 2,000 characters in reflowable text. Choose **Save excerpt** to use one of the 100 bookmarks per book, or **Copy Markdown** to copy without saving. Text selected inside a preformatted block gets a code fence. Open an excerpt to highlight the original text. If Spine cannot verify the match, it returns to the saved position.
- **Work with your notes.** In Bookmarks, choose **Open in editor** to open bookmarks and excerpts grouped by chapter in a new Markdown tab. You decide when and where to save it.
- **Jump and return.** Click the progress indicator at the bottom. Enter a chapter number and a percentage within that chapter, or enter the scan number in a scanned chapter. Use the curved arrow to return. Click a scan to zoom in.
- **Move around the book.** If Contents starts closed, Spine builds the chapter list and printed page menu when you first open it. Filter a long table of contents to see matches with their parent headings. Spine labels duplicate printed page numbers separately and expands a collapsed example when you follow a link to it.
- **Check the edition.** Expand **Book details** in Contents to see the language, chapter count and, when supplied, publisher, date, EPUB version and identifier.
- **Make room in a narrow split.** Close the sidebar with its close button or click back into the page.
- **Inspect illustrations in a split editor.** Choose **Enlarge** beside an embedded raster image to see its caption and zoom in. Use **Background** to switch between light and dark for transparent diagrams. Tab to the image view to pan with the arrow keys, then press Esc to return to the page.

| Action | Shortcut |
| --- | --- |
| Find text in the book | **Ctrl+F** or **Cmd+F**. Selected text from the page or a footnote fills the search field. |
| Step through results from the search field | **Enter** or **Shift+Enter** after matches appear |
| Open VS Code Quick Open or the Command Palette from the book | **Ctrl/Cmd+P** or **Ctrl/Cmd+Shift+P** |
| Previous or next page | Scroll past the top or bottom, or press **Left** or **Right** with the text focused |
| Read with the keyboard | **Page Down** or **Space** scrolls down. **Page Up** or **Shift+Space** scrolls up. Press again at a page edge to continue. |
| Close the current illustration, footnote, appearance panel, or sidebar | **Esc** |

If an EPUB lists the same chapter more than once, Spine tracks progress and bookmarks for each occurrence. Links in the book open the first occurrence in the main reading order.

Spine reads the book index up front, then loads chapters and their assets as needed. It opens **DRM-free EPUB 2 and 3** files up to **1,024 MiB (1 GiB)** from disk. Virtual file systems that send the whole file to the extension host have a **160 MiB** limit. Read by scrolling through chapters or zoom in on basic single-page fixed layouts. Regular chapters can embed up to **20 MiB** of resources. Use **View illustration** to open additional local raster images individually. Simple image-only chapters with at least three large, portrait-like images and explicit dimensions can stream scans as you scroll. Scan numbers count images within the chapter and may differ from printed page numbers. The limit per image is **12 MiB**. Spine does not perform OCR. Two-page reading is for reflowable text. Publisher-defined fixed spreads, audio, video and media overlays are unsupported.

**Scroll across chapters.** In reflowable horizontal text, the last lines of one chapter and the next heading can share the screen. Scroll back a little to reread the previous paragraph. Spine lays out nearby chapters ahead of time and keeps at most three open in the reading area. A large chapter or a slow connection can still take a moment. Pages, vertical text, scans, fixed layouts and chapters with their own scroll area keep their separate navigation. If a chapter fails to load, retry it or skip ahead.

**Listen offline.** Select text or start at the current paragraph with the headphones button. Choose a Mandarin or English voice, pause or change speed. Spine highlights each paragraph and stops at the end of the selection or chapter. It skips code blocks during chapter playback. The first time, choose a folder with both voice archives or approve a download of about 360 MiB (Kokoro from GitHub and sherpa-onnx from npm). With Remote SSH, the model runs on the remote host and VS Code plays the sound on your computer. No text goes to a speech service. Names and technical terms can be mispronounced.

Spine opens books in read-only mode and stores progress, bookmarks, and appearance settings on the VS Code extension host. It blocks book scripts and remote embeds. Select an external HTTP or HTTPS link to open it in your browser. Spine collects no telemetry.

## Reading languages

- **Chinese, Japanese and Korean.** Read Simplified and Traditional Chinese, Korean, and horizontal or vertical Japanese with ruby. Mixed Chinese and Japanese passages get a small visual gap next to Latin letters or digits.
- **Latin, Cyrillic and Greek scripts.** Tested with English, French, German, Spanish, Portuguese, Vietnamese, Turkish, Welsh, Māori, Swahili, Russian, Ukrainian, and Greek.
- **Right-to-left and other scripts.** Tested with Arabic, Hebrew, Persian, and Urdu, plus scripts used by Bangla, Hindi, Nepali, Tamil, Thai, Lao, Khmer, Burmese, Amharic, Georgian, Armenian, Cherokee, and Inuktitut.

Spine keeps the original characters when you search or copy text. It uses fonts from the EPUB and your system. The reader interface is available in English and Simplified Chinese. [Language coverage and font tests](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#多语言正文)

## Benchmarks

We tested a **74.3 MiB EPUB with 72 illustrated chapters** on one Linux x64 machine running VS Code 1.106.3.

| Reader | Quick Open to first decoded illustration |
| --- | ---: |
| **Spine 0.7.1** | **400 ms** |
| Zovo EPUB Viewer | 666 ms |
| Office Viewer | 2,841 ms |

Across 10 chapter changes in Spine, the time from switching chapters to image decode was **142 ms at the median and 165 ms at the 95th percentile (P95)**. We ran the first-image test once per reader, using separate VS Code profiles on the same machine. [Test setup and results](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

Zovo decoded the cover fastest on all three small DAISY test books. We opened each book five times per reader. Median times across the three books were **278–299 ms** for Zovo, **332–386 ms** for Spine, and **668–679 ms** for Office Viewer. [Public test books and measurements](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

We ran a separate Node.js benchmark on the illustrated EPUB. Across 12 runs, the EPUB engine returned the first batch of search results in **0.2 ms at the median** and finished the full scan in **16.4 ms at the median**. [Benchmark script](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

In 12 runs starting in chapter 72 with an empty passage cache, Look back returned the first earlier passage in 0.5 ms and all three in 0.9 ms at the median. These engine timings exclude VS Code messaging and rendering.

## Compared with other VS Code readers

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) opens several document formats and saves your place in EPUBs. Spine loads chapters on demand and reached the first decoded image sooner in the illustrated-book test above.

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) offers chapter export to Markdown with images. Both readers support scrolling, two-page spreads, footnote previews and keyboard navigation through search results. Spine lets you check earlier mentions without losing your place and keeps embedded fonts and inline SVG in the book’s layout.

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) includes a bookshelf, page-by-page reading, and reading history. Spine lets you select the original text, scroll wide code and tables within the page, and reopen the book at your last paragraph.

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) has a keyboard shortcut to open the reader, a bookshelf, and its own font controls. With Spine, EPUBs open in editor tabs alongside your files. Workspace search remains available and the reader works with VS Code’s high-contrast themes.

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) provides highlights, notes, image tools, and read-aloud. In Spine, you can follow a printed page reference or start using book-search results as they come in.

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) has a workspace library and exports annotations and bookmarks as Markdown. Spine lets you copy bookmarks to Markdown by chapter and open search matches while the book scan is still running.

### Compared with desktop readers

[**calibre**](https://manual.calibre-ebook.com/viewer.html) manages your library and offers paged and flowing layouts, highlights, and read-aloud. In Spine, a technical EPUB can sit beside your code and use your familiar editor shortcuts.

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) offers accessible EPUB reading, media overlays, annotations, and library catalogs. Spine keeps a local EPUB open in an editor tab, so you can switch to code or the terminal and return to the same paragraph.

[**Foliate**](https://github.com/johnfactotum/foliate/releases) offers refined typography, gesture-based page turns, annotations, and read-aloud. In Spine you can scroll wide tables and code within the editor, preview footnotes as you read, and copy bookmarks grouped by chapter.

[Comparison sources, issue reports, and implementation notes](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)

In four selected W3C EPUB tests, Spine and Office Viewer rendered MathML, embedded SVG, WOFF2 fonts, and a data-URL image. Zovo rendered the MathML and data-URL tests. [Test cases and observations](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#w3c-epub-公开用例)

## Feedback and contributions

Help us make Spine the best way to read EPUBs in VS Code. Tell us what works and what gets in your way, suggest a feature, or open a pull request. A screenshot, steps to reproduce the issue, or a small EPUB you can share helps us turn your experience into a test. [Give feedback](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [Contribute](#development) · [Product roadmap](https://github.com/Huey97/spine-epub-reader/blob/main/docs/roadmap.md)

## Development

To build or package the extension, use Node.js **22.2 or later**.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

Run `npm run package` to build a VSIX under `release/`.

Run `npm test` for the parser and extension host. For the Webview suite, run `npx playwright-core install chromium` followed by `npm run test:ui`.

- [Testing and benchmarks](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)
- [EPUB reader comparison](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)
- [Marketplace publishing](https://github.com/Huey97/spine-epub-reader/blob/main/docs/publishing.md)

Use `test/fixtures.mjs` to build small EPUBs that reproduce problems with a book’s layout or styles.

[MIT License](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
