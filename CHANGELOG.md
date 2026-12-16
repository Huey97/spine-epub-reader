# Changelog

## 0.7.1

- Read a selection or follow the current chapter with optional offline Mandarin and English voices. Adjust the speed, pause, or change voices from the headphones button. On Remote SSH the extension host synthesizes the text and the editor plays the audio.
- Verify both voice archives before installation. Choose a download or an existing folder. Opening a book alone never starts a model or downloads a voice.
- Scroll through chapter boundaries in reflowable horizontal text. The final paragraph and the next heading can share the viewport. Reverse direction without losing your place.
- Lay out nearby chapters in isolated documents during idle time. Keep at most three chapter views and carry unused wheel motion across the boundary, including when loading over a remote connection.
- Keep dedicated navigation for paginated text, vertical writing, scans, fixed pages and publisher scroll areas.

## 0.7.0

- Select a term and choose **Look back** to read up to three earlier passages in place. Choose **Later** to look ahead. Open a passage and use **Back to selection** to return to the word you selected, even when it appears twice in one paragraph.
- Open straight to the book. New readers get language-aware type and automatic line spacing. Upgrading keeps your existing typography settings.
- Tune the current page with the sliders button, including in focus mode. Compare Reading and Book default, pick a theme, adjust text size, and choose from three line widths for horizontal text.
- Improve text contrast in editor themes and keep technical listings, vertical text and fixed pages intact. Keep a centered search result in view after reopening at a different width.
- Switch from scrolling to Pages under Spacing & layout. Read two pages side by side when there is room, or one page in a split. Keep the current passage when you change modes.
- Check the edition in Contents and open your bookmarks and excerpts in an unsaved Markdown editor.
- Prepare the opening chapter while VS Code gets the reader ready. Keep captions on deferred illustrations, preserve the return path after a failed load and explain how to skip chapters that exceed the rendering limits.
- Refresh all six guides and the light and dark VS Code demonstrations. Feedback and small EPUBs that reproduce layout problems are welcome.

## 0.6.0

- Copy an entire preformatted example, including the parts scrolled out of view. Hover over the block or focus it and press Ctrl/Cmd+C.
- Select a passage in reflowable text and choose Save excerpt or Copy Markdown. Markdown includes the book title and chapter, and keeps preformatted examples in code fences.
- Reopen an excerpt from Bookmarks to highlight the selected words. If the text has changed, Spine falls back to the saved position.
- Browse multiple results of the same search and return to your starting paragraph with one click.
- Store each book’s bookmarks and excerpts separately from frequent reading progress updates. Keep existing bookmarks and migrate them on the first edit.
- Refresh the light and dark VS Code recordings, performance measurements and all six guides.

## 0.5.5

- Enter focus mode from the top-right corner. Press Esc to restore the toolbar, sidebar and reading progress at the same passage.
- Click the footer to jump by chapter and percentage or go straight to a scan. Use the back arrow to return.
- Scroll through supported image-only chapters with a small window of nearby scans. Zoom in, retry a failed page, and bookmark the page you are reading.
- Open extra illustrations on demand when a regular chapter reaches its inline resource budget.
- Keep Quick Open and the Command Palette available when focus is inside a chapter or footnote.
- Refresh the light and dark VS Code demos, all six guides and the performance comparison.

## 0.5.3

- Open disk-backed EPUBs up to 1 GiB. Virtual files that must be read entirely into memory are limited to 160 MiB.
- Document the 20 MiB per-chapter resource budget, including how it affects scans stored as one chapter.
- Rewrite all six guides with the same features, shortcuts, benchmark methodology, and limitations in each language.
- Fix bold reader comparison links and verify their rendering in VS Code’s guide preview.

## 0.5.2

- Introduce a black turning-page icon on a warm white field.
- Keep reading position as the chapter resizes and jump to the start when following a chapter-start link.
- Apply the selected reading font to inline prose styled by the publisher, and display right-to-left book titles and author names in their own direction.
- Keep zoomed footnote previews readable and scrollable in short editor splits.
- Preserve publisher colors on fixed pages and wrap technical column headings within the chapter in narrow editors.
- Keep search controls visible on narrow splits and mark truncated bookmark excerpts with an ellipsis.
- Let ongoing reads finish safely when a book closes.

## 0.5.1

- Prepare nearby chapters ahead of the scroll edge and reuse the smaller ones directly from the reader. Keep a single trackpad gesture on the newly opened page.
- Add visual separation between East Asian text and Latin letters or digits. Copying and searching retain the book’s exact text.
- Read and resume vertical Japanese EPUBs, pan zoomed fixed pages, and preserve the paragraph inside publisher scroll areas and below sticky headings.
- Search ruby readings and base text, distinguish repeated printed page labels, and keep keyboard search active in narrow editors.
- Follow nested footnotes in place. Open the project guide in English, Simplified Chinese, Japanese, Korean, French, or German based on VS Code’s display language.

## 0.3.0

- Filter long contents lists, follow the active subsection while scrolling, and jump to publisher page labels in EPUB 2 and 3.
- Keep book and workspace search shortcuts separate. Mark matching phrases in excerpts and announce the result count.
- Make repeat searches faster with a bounded, on-demand text cache and cancel archive reads when a search is interrupted.
- Move keyboard focus to cross-reference destinations. Improve book theme contrast, installed CJK font selection, and monospace preservation.
- Read well-formed XHTML shorthand, extensionless SFNT fonts, and SVG accessible labels and links. Match words across discretionary hyphens.

## 0.2.1

- Open a selected EPUB directly from the Explorer context menu, including when another editor is the default.
- Recover usable navigation from damaged EPUB metadata and preserve unlabeled chapter links.
- Preserve conditional CSS imports, responsive images, and the declared viewport of fixed-layout SVG pages.
- Anchor search results in loose text, keep bookmarks at distinct positions within a long paragraph, and preview image-only notes.
- Preserve reading position when book styles hide or reorder elements and keep appearance controls reachable in short editors.
- Cancel pending archive reads when a book closes and discard responses from previous Webview sessions.

## 0.2.0

- Preview marked footnotes in a keyboard-accessible popup, including hidden notes and notes in another chapter.
- Save, revisit, and remove per-book bookmarks across VS Code sessions.
- Keep the publisher’s default body font and line height when book styles are enabled.
- Provide full English and Simplified Chinese project READMEs.

## 0.1.0

- Open EPUB 2 and 3 books in dedicated read-only editor tabs.
- Navigate nested contents, chapters, and footnotes. Search across the book and return to a saved reading position.
- Use VS Code colors, light, sepia, or dark themes with adjustable typography and a book-style toggle.
- Display local book imagery, publisher styles, inline SVG and MathML, and basic fixed-layout pages.
