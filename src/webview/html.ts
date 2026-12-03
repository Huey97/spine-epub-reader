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
  <header class="toolbar">
    <div class="toolbar-nav" aria-label="${t("contents")}">
      <button id="contents-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t("contents")}" title="${t("contents")}" disabled>
        <span class="contents-icon" aria-hidden="true"></span><span class="tool-label">${t("contents")}</span>
      </button>
      <button id="search-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t("searchBook")}" title="${t("searchBook")}" disabled>
        <span class="search-icon" aria-hidden="true"></span><span class="tool-label">${t("search")}</span>
      </button>
      <button id="bookmarks-button" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="${t("bookmarks")}" title="${t("bookmarks")}" disabled>
        <span class="bookmark-icon" aria-hidden="true"></span><span class="tool-label">${t("bookmarks")}</span>
      </button>
    </div>
    <div class="book-meta">
      <strong id="book-title"></strong>
      <span id="book-author"></span>
    </div>
    <div class="toolbar-settings">
      <button id="appearance-button" type="button" aria-controls="appearance" aria-expanded="false" aria-label="${t("appearance")}" title="${t("appearance")}" disabled>
        <span class="type-icon" aria-hidden="true">Aa</span><span class="tool-label">${t("appearance")}</span>
      </button>
    </div>
  </header>
  <section id="appearance" class="appearance" aria-label="${t("appearance")}" hidden>
    <label>${t("theme")}
      <select id="theme">
        <option value="auto">${t("auto")}</option><option value="light">${t("light")}</option>
        <option value="sepia">${t("sepia")}</option><option value="dark">${t("dark")}</option>
      </select>
    </label>
    <label>${t("font")}
      <select id="font">
        <option value="book">${t("bookFont")}</option><option value="serif">${t("serif")}</option>
        <option value="sans">${t("sans")}</option>
        <option value="custom">${t("customFont")}</option>
      </select>
    </label>
    <label id="font-family-label" hidden>${t("fontFamily")}
      <input id="font-family" type="text" maxlength="${maxFontFamilyLength}" placeholder="${t("installedFont")}" autocomplete="off" spellcheck="false">
    </label>
    <label><span id="size-label">${t("size")}</span>
      <input id="size" type="range" min="75" max="200" step="5">
      <output id="size-value" for="size"></output>
    </label>
    <label>${t("spacing")}
      <input id="spacing" type="range" min="1.35" max="2.15" step="0.05">
      <output id="spacing-value" for="spacing"></output>
    </label>
    <div class="appearance-bottom">
      <label for="publisher"><input id="publisher" type="checkbox"> ${t("publisher")}</label>
      <button id="reset" type="button">${t("reset")}</button>
    </div>
  </section>
  <div class="workspace">
    <aside id="sidebar" class="sidebar" aria-labelledby="sidebar-heading" hidden>
      <div class="sidebar-header">
        <h2 id="sidebar-heading">${t("contents")}</h2>
        <button id="close-sidebar" type="button" aria-label="${t("closeSidebar")}" title="${t("closeSidebar")}">×</button>
      </div>
      <div id="contents-area">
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
        <button id="copy-bookmarks" type="button" hidden>${t("copyBookmarks")}</button>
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
      <p id="match-status" role="status" aria-atomic="true"></p>
    </main>
  </div>
  <footer class="reading-footer">
    <button id="previous" type="button" aria-label="${t("previous")}" title="${t("previous")}" disabled>
      <span class="previous-arrow" aria-hidden="true">‹</span><span class="chapter-label">${t("previous")}</span>
    </button>
    <div class="reading-status">
      <button id="back" type="button" aria-label="${t("back")}" title="${t("back")}" hidden>↶</button>
      <span id="progress"></span>
      <span id="notice" hidden></span>
    </div>
    <button id="next" type="button" aria-label="${t("next")}" title="${t("next")}" disabled>
      <span class="chapter-label">${t("next")}</span><span class="next-arrow" aria-hidden="true">›</span>
    </button>
    <progress id="progress-bar" max="100" value="0" hidden aria-hidden="true"></progress>
  </footer>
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
