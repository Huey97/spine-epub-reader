import { randomBytes } from "node:crypto";
import { maxFontFamilyLength } from "../model";
import { translate, type Label, type Language } from "./strings";

interface ViewOptions {
  source: string;
  css: string;
  js: string;
  language: Language;
}

function attr(value: string): string {
  return value.replace(/[&"<>]/g, (character) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[character]!);
}

const icons = {
  listen: "M3 16v-4a9 9 0 0 1 18 0v4M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zM21 14a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2z",
  pause: "M8 5v14M16 5v14",
  play: "M6 4l13 8-13 8z",
  contents: "M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h9",
  appearance: "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
  reading: "M3 19 9.5 4h1L17 19M5.5 14h9M2 19h4m8 0h5M19 5v5m-2.5-2.5h5",
  book: "M12 6Q8 3 2 4v14q6-1 10 2 4-3 10-2V4q-6-1-10 2v14",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M5 5l14 14M5 19 19 5",
  reset: "M4 5v6h6M4 11a8 8 0 1 1 2 6",
  check: "M5 12l4.5 4.5L19 7",
  document: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Zm0 0v5h5M9 12h6M9 16h4",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0 M15.2 15.2 21 21",
  bookmark: "M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z",
  copy: "M9 8h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z M15 5V4a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1",
  focus: "M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5",
  exit: "M4 9h5V4 M15 4v5h5 M4 15h5v5 M15 20v-5h5",
  back: "m9 5-6 6 6 6 M3 11h12a5 5 0 0 1 0 10",
  up: "m6 15 6-6 6 6",
};

function icon(name: keyof typeof icons): string {
  return `<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}

export function viewHtml({ source, css, js, language }: ViewOptions): string {
  const nonce = randomBytes(18).toString("base64");
  const t = (key: Label) => attr(translate(key, language));
  const csp = "default-src 'none'; base-uri 'none'; form-action 'none'; " +
    "frame-src 'self'; style-src " + source + " 'unsafe-inline'; " +
    "img-src blob: data:; font-src blob: data:; script-src 'nonce-" + nonce + "';";
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${attr(csp)}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Spine EPUB Reader</title>
  <link href="${attr(css)}" rel="stylesheet">
  <script src="${attr(js)}" nonce="${nonce}" defer></script>
</head>
<body>
  <header class="reader-header">
    <div class="toolbar">
      <div class="toolbar-nav" aria-label="${t("contents")}">
        <button id="contents-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t("contents")}" title="${t("contents")}" disabled>
          ${icon("contents")}<span class="tool-label">${t("contents")}</span>
        </button>
        <button id="search-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t("searchBook")}" title="${t("searchBook")}" disabled>
          ${icon("search")}<span class="tool-label">${t("search")}</span>
        </button>
        <button id="bookmarks-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t("bookmarks")}" title="${t("bookmarks")}" disabled>
          ${icon("bookmark")}<span class="tool-label">${t("bookmarks")}</span>
        </button>
      </div>
      <div class="book-meta">
        <strong id="book-title"></strong>
        <span id="book-author"></span>
      </div>
    </div>
      <button type="button" id="return-to-text" hidden>${icon("back")}${t("returnToText")}</button>
    <div class="toolbar-settings">
      <button type="button" id="listen-button" aria-label="${t("listen")}" title="${t("listen")}" aria-controls="listening" aria-expanded="false" disabled>${icon("listen")}</button>
      <button id="appearance-button" type="button" aria-controls="appearance" aria-expanded="false" aria-label="${t("appearance")}" title="${t("appearance")}" disabled>
        ${icon("appearance")}<span class="tool-label">${t("appearance")}</span>
      </button>
      <button id="focus-button" type="button" aria-label="${t("focusReading")}" title="${t("focusReading")}" disabled>${icon("focus")}</button>
      <button id="leave-focus" type="button" aria-label="${t("exitFocus")}" title="${t("exitFocus")}" hidden>${icon("exit")}</button>
    </div>
  </header>
  <section id="appearance" class="appearance" aria-label="${t("appearance")}" hidden>
    <div class="size-block">
      <div class="size-row">
        <label for="size" id="size-label">${t("size")}</label>
        <output id="size-value" for="size"></output>
      </div>
      <div class="size-controls">
        <button id="size-down" type="button" aria-label="${t("smaller")}" title="${t("smaller")}">${icon("minus")}</button>
        <input id="size" type="range" min="75" max="200" step="5">
        <button id="size-up" type="button" aria-label="${t("larger")}" title="${t("larger")}">${icon("plus")}</button>
      </div>
    </div>
    <div id="font" role="group" aria-label="${t("font")}">
      <button type="button" data-font="reading">${icon("reading")}${t("readingFont")}</button>
      <button type="button" data-font="book">${icon("book")}${t("bookFont")}</button>
      <button type="button" data-font="serif">${t("serif")}</button>
      <button type="button" data-font="sans">${t("sans")}</button>
      <button type="button" data-font="custom">${t("customFont")}</button>
      <label id="font-family-label" hidden>${t("fontFamily")}
        <input id="font-family" type="text" maxlength="${maxFontFamilyLength}" placeholder="${t("installedFont")}" autocomplete="off" spellcheck="false">
      </label>
    </div>
    <div id="theme" role="group" aria-label="${t("theme")}">
      ${(["auto", "light", "sepia", "dark"] as const).map((theme) =>
        `<button type="button" data-theme="${theme}" title="${t(theme)}" aria-label="${t(theme)}">
          <span class="swatch">${icon("check")}</span>${t(theme === "auto" ? "followEditor" : theme)}
        </button>`).join("")}
    </div>
    <div class="layout-row">
      <button type="button" id="layout-button" aria-expanded="false" aria-controls="layout-options">${t("layout")}${icon("up")}</button>
      <button type="button" id="reset">${icon("reset")}${t("reset")}</button>
      <button type="button" id="close-appearance" title="${t("close")}" aria-label="${t("close")}">${icon("close")}</button>
    </div>
    <div id="layout-options" hidden>
      <div class="spacing-controls">
        <div class="spacing-row">
          <label for="spacing">${t("spacing")}</label>
          <output id="spacing-value" for="spacing"></output>
          <button type="button" id="spacing-auto">${icon("check")}${t("autoSpacing")}</button>
        </div>
        <input id="spacing" type="range" min="1.35" max="2.15" step="0.05">
      </div>
      <div id="measure" role="group" aria-label="${t("measure")}">
        ${t("measure")}
        <button type="button" data-measure="narrow">${t("narrow")}</button>
        <button type="button" data-measure="balanced">${t("balanced")}</button>
        <button type="button" data-measure="wide">${t("wide")}</button>
      </div>
      <div id="pagination" role="group" aria-label="${t("pagination")}">
        <button type="button" data-pagination="scroll" title="${t("scrollHint")}">${t("scroll")}</button>
        <button type="button" data-pagination="pages" title="${t("pagesHint")}">${t("pages")}</button>
      </div>
      <label for="publisher">${t("publisher")}<input id="publisher" type="checkbox"></label>
    </div>
  </section>
  <div class="workspace">
    <aside id="sidebar" class="sidebar" aria-labelledby="sidebar-heading" hidden>
      <div class="sidebar-header">
        <h2 id="sidebar-heading">${t("contents")}</h2>
        <button id="close-sidebar" type="button" aria-label="${t("closeSidebar")}" title="${t("closeSidebar")}">×</button>
      </div>
      <div id="contents-area">
        <details id="book-info">
          <summary>${icon("book")}${t("bookInfo")}${icon("up")}</summary>
          <h3 id="book-info-title"></h3>
          <p id="book-info-authors"></p>
          <dl id="book-info-fields"></dl>
        </details>
        <form id="publisher-pages" hidden>
          <label for="publisher-page">${t("bookPage")}</label>
          <select id="publisher-page"></select>
          <button type="submit">${t("goToPage")}</button>
        </form>
        <input id="toc-filter" type="search" placeholder="${t("filterContents")}" aria-label="${t("filterContents")}" maxlength="120" hidden>
        <p id="toc-filter-status" role="status" hidden>${t("noMatchingSections")}</p>
        <nav id="toc" aria-label="${t("contents")}"></nav>
      </div>
      <div id="search-area" hidden>
        <form id="search-form" role="search">
          <input id="search-input" type="search" placeholder="${t("searchPlaceholder")}" aria-label="${t("searchBook")}" maxlength="120" required>
          <button type="submit">${t("search")}</button>
        </form>
        <p id="search-status" role="status" aria-atomic="true"></p>
        <ol id="search-results"></ol>
      </div>
      <div id="bookmarks-area" hidden>
        <button id="add-bookmark" type="button" disabled>${t("addBookmark")}</button>
        <div class="bookmark-actions">
          <button id="copy-bookmarks" type="button" hidden>${t("copyBookmarks")}</button>
          <button id="open-bookmarks" type="button" hidden aria-label="${t("openBookmarks")}" title="${t("openBookmarksHint")}">${icon("document")}</button>
        </div>
        <p id="bookmarks-status" role="status" hidden></p>
        <p id="bookmarks-empty">${t("noBookmarks")}</p>
        <ol id="bookmarks-list"></ol>
      </div>
    </aside>
    <main id="stage" class="stage" aria-label="${t("readingArea")}" aria-busy="true">
      <div id="message">
        <div id="message-text" role="status">${t("loading")}</div>
        <button id="retry-chapter" type="button" hidden>${t("retryChapter")}</button>
      </div>
      <iframe id="chapter" title="${t("readingArea")}" sandbox="allow-same-origin" hidden></iframe>
      <div id="text-actions" hidden>
        <button type="button" id="copy-block" aria-label="${t("copyBlock")}" title="${t("copyBlock")}">${icon("copy")}</button>
        <button type="button" id="save-excerpt">${icon("bookmark")}${t("saveExcerpt")}</button>
        <button type="button" id="copy-markdown">${icon("copy")}${t("copyMarkdown")}</button>
        <button type="button" id="look-back" aria-controls="context-card">${t("lookBack")}</button>
        <span id="text-status" role="status"></span>
      </div>
      <section id="context-card" role="dialog" aria-label="${t("lookup")}" hidden>
        <header>
          <strong dir="auto" id="context-query"></strong>
          <div>
            <button type="button" id="context-before">${t("earlier")}</button>
            <button type="button" id="context-after">${t("later")}</button>
          </div>
          <button type="button" id="context-close" aria-label="${t("close")}">×</button>
        </header>
        <div id="context-reading" tabindex="0" role="status" aria-atomic="true">
          <div id="context-source" dir="auto"></div>
          <p id="context-passage" dir="auto"></p>
          <small id="context-info"></small>
        </div>
        <footer hidden>
          <button type="button" id="context-prev" aria-label="${t("previousPassage")}">‹</button>
          <span id="context-count"></span>
          <button type="button" id="context-next" aria-label="${t("nextPassage")}">›</button>
          <button type="button" id="context-open">${t("openPassage")} <span aria-hidden="true">↗</span></button>
        </footer>
      </section>
      <p id="match-status" role="status" aria-atomic="true"></p>
    </main>
  </div>
  <section id="listening" aria-label="${t("listen")}" hidden>
    <button type="button" id="listen-pause" aria-label="${t("pause")}" title="${t("pause")}">${icon("pause")}${icon("play")}</button>
    <span id="listen-status" role="status"></span>
    <select id="listen-voice" aria-label="${t("voice")}" title="${t("voice")}">
      <option value="29">${t("narrator")}</option>
      <option value="67">${t("storyteller")}</option>
      <option value="0" lang="en">English · US</option>
      <option value="2" lang="en">English · UK</option>
    </select>
    <select id="listen-speed" aria-label="${t("speed")}" title="${t("speed")}">
      <option value="0.85">0.85×</option><option value="1" selected>1×</option>
      <option value="1.15">1.15×</option><option value="1.3">1.3×</option>
    </select>
    <button type="button" id="listen-stop" aria-label="${t("stop")}" title="${t("stop")}">${icon("close")}</button>
  </section>
  <footer class="reading-footer">
    <button id="previous" type="button" aria-label="${t("previous")}" title="${t("previous")}" disabled>
      <span class="previous-arrow" aria-hidden="true">‹</span><span class="chapter-label">${t("previous")}</span>
    </button>
    <div class="reading-status">
      <button id="back" type="button" aria-label="${t("back")}" title="${t("back")}" hidden>${icon("back")}</button>
      <button id="jump-button" type="button" aria-haspopup="dialog" title="${t("goTo")}" disabled>
        <span id="progress"></span>${icon("up")}
      </button>
      <span id="notice" hidden></span>
    </div>
    <button id="next" type="button" aria-label="${t("next")}" title="${t("next")}" disabled>
      <span class="chapter-label">${t("next")}</span><span class="next-arrow" aria-hidden="true">›</span>
    </button>
    <progress id="progress-bar" max="100" value="0" hidden aria-hidden="true"></progress>
  </footer>
  <dialog id="jump-dialog" aria-labelledby="jump-heading">
    <form id="jump-form">
      <h2 id="jump-heading">${t("goTo")}</h2>
      <label><span id="jump-label"></span>
        <input type="number" id="jump-number" min="1" required autofocus>
        <span id="jump-total"></span>
      </label>
      <label id="jump-percent-label">${t("chapterPercent")}
        <input type="number" id="jump-percent" min="0" max="100" required>%
      </label>
      <div>
        <button id="jump-cancel" type="button">${t("cancel")}</button>
        <button type="submit">${t("goToPage")}</button>
      </div>
    </form>
  </dialog>
  <dialog id="footnote-dialog" class="footnote-dialog" aria-labelledby="footnote-title">
    <header><h2 id="footnote-title">${t("footnote")}</h2><button id="footnote-close" type="button" autofocus>${t("close")}</button></header>
    <p id="footnote-status" role="status"></p>
    <iframe id="footnote-content" title="${t("footnote")}" sandbox="allow-same-origin" hidden></iframe>
    <footer><button id="footnote-open" type="button">${t("readInChapter")}</button></footer>
  </dialog>
  <dialog id="illustration-dialog" class="illustration-dialog" aria-labelledby="illustration-title">
    <header>
      <h2 id="illustration-title">${t("illustration")}</h2>
      <label for="illustration-background">${t("imageBackground")}
        <select id="illustration-background">
          <option value="theme">${t("imageBackgroundTheme")}</option>
          <option value="light">${t("light")}</option>
          <option value="dark">${t("dark")}</option>
        </select>
      </label>
      <button id="illustration-close" type="button" autofocus>${t("close")}</button>
    </header>
    <figure>
      <div id="illustration-viewport" role="region" aria-label="${t("imageViewport")}" tabindex="0">
        <div><img alt=""></div>
      </div>
      <figcaption dir="auto" hidden></figcaption>
    </figure>
    <footer>
      <button id="illustration-fit" type="button" aria-pressed="true">${t("fitImage")}</button>
      <button id="illustration-actual" type="button" aria-pressed="false" aria-label="100% · ${t("actualImageSize")}" title="${t("actualImageSize")}">100%</button>
      <button id="illustration-smaller" type="button" aria-label="${t("zoomOutImage")}" title="${t("zoomOutImage")}">−</button>
      <output></output>
      <button id="illustration-larger" type="button" aria-label="${t("zoomInImage")}" title="${t("zoomInImage")}">+</button>
    </footer>
  </dialog>
</body></html>`;
}
