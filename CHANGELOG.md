# Changelog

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
