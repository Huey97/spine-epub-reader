import { defaults, errorText, maxBookmarks, position, preferences, sectionKey, searchPrefix, type Bookmark, type BookInfo, type Chapter, type FromReader, type Position, type Preferences, type SearchHit, type Section, type SectionLocation, type Target, type ToReader, type TocEntry } from "../model";
import { syncPalette } from "./palette";
import { renderBookInfo } from "./book-info";
import { Appearance } from "./appearance";
import { Narration } from "./narration";
import { ChapterFlow, type Pane } from "./flow";
import { Footnotes } from "./footnotes";
import { Illustrations } from "./illustrations";
import { TextActions } from "./text-actions";
import { ContextCard, type Origin } from "./context";
import { Surface, type Destination as SurfaceDestination } from "./surface";
import { translate, type Label, type Language } from "./strings";

declare function acquireVsCodeApi(): {
  postMessage(message: FromReader): void;
  getState(): ViewState | undefined;
  setState(state: ViewState): void;
};

type Sidebar = "contents" | "search" | "bookmarks" | "closed";
interface ViewState {
  position?: Position;
  sidebar: Sidebar;
  search?: { query: string; submitted: boolean };
}
type Destination = Target & SurfaceDestination & { focus?: boolean; wheelDirection?: -1 | 1; pixels?: number; lastScan?: boolean; returning?: boolean };
const vscode = acquireVsCodeApi();
const saved = vscode.getState();
const language = document.documentElement.lang === "zh-CN" ? "zh-CN" : "en";
const t = (key: Label) => translate(key, language as Language);
const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let frame = byId<HTMLIFrameElement>("chapter");
const stage = byId("stage");
const message = byId("message");
const messageText = byId("message-text");
const retryChapter = byId<HTMLButtonElement>("retry-chapter");
const sidebar = byId("sidebar");
const toc = byId("toc");
const tocFilter = byId<HTMLInputElement>("toc-filter");
const publisherPages = byId<HTMLFormElement>("publisher-pages");
const publisherPage = byId<HTMLSelectElement>("publisher-page");
const contentsButton = byId<HTMLButtonElement>("contents-button");
const searchButton = byId<HTMLButtonElement>("search-button");
const bookmarksButton = byId<HTMLButtonElement>("bookmarks-button");
const addBookmark = byId<HTMLButtonElement>("add-bookmark");
const copyBookmarks = byId<HTMLButtonElement>("copy-bookmarks");
const openBookmarks = byId<HTMLButtonElement>("open-bookmarks");
const bookmarkStatus = byId("bookmarks-status");
const bookmarkList = byId("bookmarks-list");
const focusButton = byId<HTMLButtonElement>("focus-button");
const leaveFocus = byId<HTMLButtonElement>("leave-focus");
const jumpButton = byId<HTMLButtonElement>("jump-button");
const jumpDialog = byId<HTMLDialogElement>("jump-dialog");
const jumpNumber = byId<HTMLInputElement>("jump-number");
const jumpPercent = byId<HTMLInputElement>("jump-percent");
const appearance = new Appearance(t, updateAppearance);
const searchInput = byId<HTMLInputElement>("search-input");
if (typeof saved?.search?.query === "string") searchInput.value = searchPrefix(saved.search.query, searchInput.maxLength);
const searchStatus = byId("search-status");
const matchStatus = byId("match-status");
const searchResults = byId("search-results");
const prev = byId<HTMLButtonElement>("previous");
const next = byId<HTMLButtonElement>("next");
const back = byId<HTMLButtonElement>("back");
const returnToText = byId<HTMLButtonElement>("return-to-text");
const progress = byId<HTMLProgressElement>("progress-bar");
const notice = byId("notice");
const narrow = matchMedia("(max-width: 750px)");

let surface: Surface;
const narration = new Narration(t, message => vscode.postMessage(message), () => surface, () => frame);
let textActions: TextActions;
let context: ContextCard;
let book: BookInfo;
let prefs = defaults;
let sidebarMode: Sidebar = saved?.sidebar === "contents" || saved?.sidebar === "search" || saved?.sidebar === "bookmarks" || saved?.sidebar === "closed"
  ? saved.sidebar
  : "closed";
let display: Destination | undefined;
let requested: Destination | undefined;
let requestId = 0;
let searchId = 0;
let browsingSearch: number | undefined;
let activeSearch = "";
let restoreSearch = saved?.search?.submitted === true && Boolean(searchInput.value.trim());
let searching = false;
let lastPosition = position(saved?.position);
const backStack: { position: Position; excerpt?: Origin["excerpt"] }[] = [];
let delayedSave: ReturnType<typeof setTimeout> | undefined;
let scrollFrame = 0;
let previousScrollPosition = 0;
let lastWheelTurn: { direction: -1 | 1; time: number } | undefined;
let lastPost = 0;
let resyncLayout = false;
let bookmarks: Bookmark[] = [];
let currentToc: HTMLButtonElement | undefined;

const indices = new Map<string, number>();
const mainOrdinals = new Map<string, number>();
const tocButtons = new Map<string, { fragment?: string; button: HTMLButtonElement }[]>();
const warmedNeighbors = new Map<string, Chapter | undefined>();
const flow = new ChapterFlow(direction => adjacent(direction, display), activatePane);
const preparing = new Map<string, Promise<boolean>>();
const scheduled = new Set<string>();
let layoutId = 0;
let lastMotion = 0;
let warmTimer = 0;
const sidebarButtons = { contents: contentsButton, search: searchButton, bookmarks: bookmarksButton };
const illustrations = new Illustrations();
const footnotes = new Footnotes({
  language,
  preferences: () => prefs,
  bookLanguage: () => book?.language,
  post: (message) => vscode.postMessage(message),
  follow: followLink,
  key,
});

function state(): void {
  const query = searchInput.value;
  vscode.setState({
    position: lastPosition,
    sidebar: sidebarMode,
    search: query ? { query, submitted: restoreSearch || Boolean(activeSearch && query.trim() === activeSearch) } : undefined,
  });
}

function capturePosition(resuming = false): Position | undefined {
  const current = surface.capture(resuming);
  if (!current) return;
  if (display?.occurrence !== undefined) current.occurrence = display.occurrence;
  return current;
}

function savePosition(immediate = false): void {
  if (requested) return;
  const current = capturePosition(true);
  if (!current) return;
  lastPosition = current;
  state();
  const write = () => {
    clearTimeout(delayedSave);
    delayedSave = undefined;
    if (!lastPosition) return;
    lastPost = performance.now();
    vscode.postMessage({ type: "position", value: lastPosition });
  };
  const delay = 120 - (performance.now() - lastPost);
  if (immediate || delay <= 0) write();
  else if (delayedSave === undefined) delayedSave = setTimeout(write, delay);
}

function status(location: SectionLocation): string {
  const index = mainOrdinals.get(sectionKey(location));
  if (index === undefined) return t("supplemental");
  return language === "zh-CN" ? "第 " + (index + 1) + " / " + mainOrdinals.size + " 章" :
    "Chapter " + (index + 1) + " of " + mainOrdinals.size;
}

function updateProgress(): void {
  if (!display) return;
  const ordinal = mainOrdinals.get(sectionKey(display));
  const percent = ordinal === undefined ? undefined : 100 * (ordinal + surface.progress()) / mainOrdinals.size;
  const scans = surface.scans;
  const index = scans && !frame.hidden ? surface.scanIndex() : undefined;
  if (scans && index !== undefined && scans.index !== index) {
    scans.update(index);
    updateNavigation();
  }
  const pages = surface.pages;
  const fallback = prefs.pagination === "pages" && !pages.active && !scans && !surface.vertical &&
    !surface.chapterAt(display.path)?.viewport;
  const label = scans ? scans.label(scans.index) + " / " + scans.buttons.length :
    pages.active ? status(display) + "  ·  " + (pages.index + 1) + " / " + pages.count :
    status(display) + (fallback ? "  ·  " + t("scroll") : "") + (percent === undefined ? "" : "  ·  " + Math.floor(percent) + "%");
  const current = byId("progress");
  if (current.textContent !== label) {
    current.textContent = label;
    jumpButton.title = fallback ? t("goTo") + " · " + t("scrollFallback") : t("goTo");
    jumpButton.setAttribute("aria-label", jumpButton.title + " · " + label);
  }
  progress.hidden = percent === undefined;
  progress.value = percent ?? 0;
}

function scroll(): void {
  if (requested || scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    // The iframe may clamp its scroll position before the stage resize observer runs.
    if (requested || surface.layoutPending) return;
    const current = surface.scrollPosition;
    if (!resyncLayout && current !== previousScrollPosition) {
      lastMotion = performance.now();
      prefetchNeighbor(current < previousScrollPosition ? -1 : 1);
    }
    previousScrollPosition = current;
    if (display && sidebarMode === "contents") updateToc(display);
    updateProgress();
    if (prefs.pagination === "pages") updateNavigation();
    if (!resyncLayout) savePosition();
  });
}

function assignToc(entries: TocEntry[], parent: HTMLElement): void {
  const list = document.createElement("ol");
  for (const entry of entries) {
    const item = document.createElement("li");
    if (entry.target) {
      const target = entry.target;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = entry.label;
      button.addEventListener("click", () => navigateFromSidebar(target));
      const key = sectionKey(target);
      const chapter = tocButtons.get(key) ?? [];
      chapter.push({ fragment: target.fragment, button });
      tocButtons.set(key, chapter);
      item.append(button);
    } else {
      const heading = document.createElement("span");
      heading.className = "toc-group";
      heading.textContent = entry.label;
      item.append(heading);
    }
    if (entry.children.length) assignToc(entry.children, item);
    list.append(item);
  }
  parent.append(list);
}

function matchesContents(list: Element, query: string): boolean {
  let found = false;
  for (const item of Array.from(list.children) as HTMLElement[]) {
    const label = item.firstElementChild!;
    const matches = !query || label.textContent!.normalize("NFKC").toLowerCase().includes(query);
    const nested = label.nextElementSibling;
    const hasMatchingChildren = nested && matchesContents(nested, matches ? "" : query);
    item.hidden = !matches && !hasMatchingChildren;
    found ||= !item.hidden;
  }
  return found;
}

function installContents(): void {
  assignToc(book.toc, toc);
  tocFilter.hidden = toc.querySelectorAll("li").length < 8;
  const pages = book.pages ?? [];
  if (!pages.length) return;
  const counts = new Map<string, number>();
  for (const { label } of pages) counts.set(label, (counts.get(label) ?? 0) + 1);
  const labels = pages.map(({ label, target }) => counts.get(label) === 1 ? label : label + " · " + status(target));
  counts.clear();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  const ordinals = new Map<string, number>();
  const options = document.createDocumentFragment();
  for (const [index, label] of labels.entries()) {
    let text = label;
    if (counts.get(label)! > 1) {
      const ordinal = (ordinals.get(label) ?? 0) + 1;
      ordinals.set(label, ordinal);
      text += " (" + ordinal + ")";
    }
    options.append(new Option(text, String(index)));
  }
  publisherPage.replaceChildren(options);
  publisherPages.hidden = false;
}

function updateToc(location: SectionLocation): void {
  if (sidebarMode !== "contents") return;
  const chapter = tocButtons.get(sectionKey(location));
  const index = chapter && !frame.hidden ? surface.currentSection(chapter.map((row) => row.fragment)) : 0;
  const current = chapter?.[index]?.button;
  if (current === currentToc) return;
  currentToc?.removeAttribute("aria-current");
  currentToc = current;
  currentToc?.setAttribute("aria-current", "location");
  currentToc?.scrollIntoView({ block: "nearest" });
}

function setSidebar(mode: Sidebar): void {
  sidebarMode = mode;
  const hidden = mode === "closed";
  if (sidebar.hidden !== hidden && display && !requested && !frame.hidden && !narrow.matches) {
    // Two toggles can fit in a single frame. The browser may clamp the scroll
    // offset even when ResizeObserver sees no net change to the frame width.
    preserveLayout(() => { sidebar.hidden = hidden; });
  } else sidebar.hidden = hidden;
  byId("contents-area").hidden = mode !== "contents";
  byId("search-area").hidden = mode !== "search";
  byId("bookmarks-area").hidden = mode !== "bookmarks";
  byId("sidebar-heading").textContent = t(mode === "search" ? "searchBook" : mode === "bookmarks" ? "bookmarks" : "contents");
  for (const [key, button] of Object.entries(sidebarButtons)) button.setAttribute("aria-expanded", String(mode === key));
  if (mode === "contents") {
    if (!toc.firstElementChild) installContents();
    if (display) updateToc(display);
    currentToc?.scrollIntoView({ block: "nearest" });
  }
  state();
  restoreVisibleSearch();
}

function closeSidebar(): void {
  if (sidebarMode === "closed") return;
  const button = sidebarButtons[sidebarMode];
  setSidebar("closed");
  button.focus();
}

function preserveLayout(change: () => void): void {
  const savedPosition = requested ? undefined : lastPosition ?? surface.capture();
  resetFlow();
  resyncLayout = true;
  surface.preserveLayout(change, savedPosition);
  requestAnimationFrame(() => {
    resyncLayout = false;
    if (display && !requested) startFlow();
    updateNavigation();
    scroll();
  });
}

function updateAppearance(value: Preferences, zoomOnly = false): void {
  prefs = preferences(value);
  matchStatus.textContent = "";
  preserveLayout(() => {
    appearance.render(prefs);
    if (!zoomOnly) syncPalette();
    if (zoomOnly) surface.zoomTo(prefs.size);
    else surface.apply(prefs);
    appearance.setVertical(surface.vertical);
  });
  vscode.postMessage({ type: "preferences", value: prefs });
}

function adjacent(direction: number, current = requested ?? display): Section | undefined {
  const origin = current ? indices.get(sectionKey(current)) : undefined;
  if (origin === undefined) return;
  for (let index = origin + direction; index >= 0 && index < book.sections.length; index += direction) {
    const item = book.sections[index]!;
    if (item.linear) return item;
  }
}

function resetFlow(): void {
  ++layoutId;
  clearTimeout(warmTimer);
  preparing.clear();
  scheduled.clear();
  flow.reset();
}

function startFlow(): void {
  if (!display || frame.hidden || requested) return;
  if (surface.canFlow) flow.reset({ frame, surface, location: display });
  const epoch = layoutId;
  requestAnimationFrame(() => {
    if (epoch !== layoutId) return;
    prefetchNeighbor(1);
    if (surface.canFlow) prefetchNeighbor(-1);
  });
  // Long chapters often take longer to lay out than a fast fling takes to
  // reach the edge. Use quiet reading time even far from the next chapter.
  clearTimeout(warmTimer);
  warmTimer = window.setTimeout(() => {
    if (epoch === layoutId && surface.canFlow) {
      prefetchNeighbor(1, true);
      prefetchNeighbor(-1, true);
    }
  }, 350);
}

function prefetchNeighbor(direction: -1 | 1, idle = false): void {
  if (document.hidden || frame.hidden || requested || (!idle && !surface.nearEdge(direction))) return;
  const neighbor = adjacent(direction);
  if (!neighbor || flow.has(neighbor)) return;
  const key = sectionKey(neighbor);
  const chapter = warmedNeighbors.get(key);
  if (chapter) scheduleLayout(neighbor, chapter);
  if (warmedNeighbors.has(key)) return;
  warmedNeighbors.set(key, undefined);
  vscode.postMessage({ type: "prefetchChapter", id: requestId, path: neighbor.path, occurrence: neighbor.occurrence });
}

function scheduleLayout(location: SectionLocation, chapter: Chapter): void {
  const epoch = layoutId;
  const key = sectionKey(location);
  if (!surface.canFlow || chapter.viewport || chapter.scanCount || preparing.has(key) || scheduled.has(key) || flow.has(location)) return;
  scheduled.add(key);
  const run = () => {
    if (epoch !== layoutId) return;
    if (requested || document.hidden || warmedNeighbors.get(key) !== chapter) {
      scheduled.delete(key);
      return;
    }
    // Do not move an expensive reflow into the middle of a wheel gesture.
    if (chapter.markup.length > 16_384 && performance.now() - lastMotion < 100) {
      setTimeout(run, 110);
      return;
    }
    scheduled.delete(key);
    void preparePane(location, chapter);
  };
  requestIdleCallback(run, { timeout: 150 });
}

function preparePane(location: SectionLocation, chapter: Chapter): Promise<boolean> {
  if (flow.has(location)) return Promise.resolve(true);
  const key = sectionKey(location);
  const existing = preparing.get(key);
  if (existing) return existing;
  const epoch = layoutId;
  const nextFrame = document.createElement("iframe");
  nextFrame.setAttribute("sandbox", "allow-same-origin");
  nextFrame.title = frame.title;
  nextFrame.inert = true;
  frame.after(nextFrame);
  const task = createSurface(nextFrame).then(nextSurface => {
    if (epoch !== layoutId || warmedNeighbors.get(key) !== chapter) return false;
    try {
      nextSurface.show(chapter, prefs, book.language, {}, book.rtl);
      if (nextSurface.canFlow) {
        flow.add({ frame: nextFrame, surface: nextSurface, location });
        return true;
      }
    } catch {
      // Release any partial render. Explicit navigation can still retry it.
    }
    nextSurface.clear();
    return false;
  }).then(ready => {
    if (!ready) nextFrame.remove();
    return ready;
  });
  preparing.set(key, task);
  return task;
}

function activatePane(pane: Pane): void {
  narration.stop();
  const focused = document.activeElement === frame;
  textActions.close();
  context.close();
  footnotes.close(false);
  illustrations.close(false);
  frame = pane.frame;
  surface = pane.surface;
  display = pane.location;
  textActions.bind(frame, surface);
  context.bind(frame, surface);
  if (focused) frame.focus({ preventScroll: true });
  previousScrollPosition = surface.scrollPosition;
  lastWheelTurn = undefined;
  browsingSearch = undefined;
  searchResults.querySelector('[aria-current="true"]')?.removeAttribute("aria-current");
  matchStatus.textContent = "";
  notice.hidden = !surface.chapterAt(display.path)?.omittedImages;
  const keep = [adjacent(-1), adjacent(1)].flatMap(section => section ? [sectionKey(section)] : []);
  flow.retain(keep);
  for (const key of warmedNeighbors.keys()) if (!keep.includes(key)) {
    warmedNeighbors.delete(key);
    preparing.delete(key);
  }
  updateToc(display);
  updateProgress();
  updateNavigation();
  savePosition(true);
  prefetchNeighbor(-1);
  prefetchNeighbor(1);
}

function turnAtEdge(direction: -1 | 1, fromWheel = false, pixels?: number): boolean {
  if (requested) return true;
  const neighbor = adjacent(direction);
  if (!neighbor) return false;
  const { path, occurrence } = neighbor;
  const position = direction < 0 ? { path, occurrence, offset: 0, fraction: 1 } : undefined;
  loadChapter({ path, occurrence, position, focus: !fromWheel && document.activeElement === frame,
    wheelDirection: fromWheel ? direction : undefined, pixels });
  return true;
}

function wheel(source: HTMLIFrameElement, direction: -1 | 1, atEdge: boolean, pixels?: number): boolean {
  const now = performance.now();
  if (pixels !== undefined && surface.canFlow) {
    if (requested?.pixels !== undefined) {
      if (requested.wheelDirection === direction) {
        requested.pixels += pixels;
        return true;
      }
      // Turning back before a remote chapter arrives cancels just that turn.
      ++requestId;
      requested = undefined;
      stage.setAttribute("aria-busy", "false");
      message.hidden = true;
      updateNavigation();
    }
    if (requested) return true;
    lastMotion = now;
    if (flow.move(pixels)) {
      context.close();
      textActions.place();
      return true;
    }
    const distance = surface.distanceToEdge(direction);
    if (Math.abs(pixels) > distance && adjacent(direction)) {
      if (distance > 0) surface.scrollToOffset(direction > 0 ? surface.flowExtent : 0);
      return turnAtEdge(direction, true, pixels - direction * distance);
    }
    // Chromium can keep dispatching the rest of a gesture to the old frame.
    if (source !== frame) {
      surface.scrollToOffset(surface.scrollPosition + pixels);
      return true;
    }
    return false;
  }
  // Only discrete pages, scans and special layouts need a gesture lock.
  if (lastWheelTurn?.direction === direction && now - lastWheelTurn.time < 180) {
    lastWheelTurn.time = now;
    return atEdge;
  }
  lastWheelTurn = undefined;
  if (atEdge && !requested && surface.pages.turn(direction)) {
    lastWheelTurn = { direction, time: now };
    return true;
  }
  return atEdge && turnAtEdge(direction, true);
}

function updateNavigation(): void {
  const scans = !requested && !frame.hidden ? surface.scans : undefined;
  const pages = !requested && !frame.hidden && surface.pages.active ? surface.pages : undefined;
  prev.disabled = !adjacent(-1) && !(scans && scans.index > 0) && !(pages && pages.index > 0);
  next.disabled = !adjacent(1) && !(scans && scans.index < scans.buttons.length - 1) && !(pages && pages.index < pages.count - 1);
  const selection = !!backStack.at(-1)?.excerpt;
  back.hidden = !backStack.length || selection;
  returnToText.hidden = !selection && (leaveFocus.hidden || !backStack.length);
  const label = t(selection ? "returnToText" : "back");
  returnToText.lastChild!.textContent = label;
  returnToText.title = label;
  jumpButton.disabled = !display || !!requested || frame.hidden;
  focusButton.disabled = jumpButton.disabled;
  narration.button.disabled = jumpButton.disabled || !!scans;
  addBookmark.disabled = !display || !!requested || frame.hidden || bookmarks.length >= maxBookmarks;
}

function loadChapter(destination: Destination, replace = false): void {
  const key = sectionKey(destination);
  if (!indices.has(key)) return;
  narration.stop();
  if (!destination.pixels) flow.align();
  textActions.close();
  context.close();
  frame.contentDocument?.getSelection()?.removeAllRanges();
  if (!destination.hit) {
    browsingSearch = undefined;
    searchResults.querySelector('[aria-current="true"]')?.removeAttribute("aria-current");
  }
  matchStatus.textContent = "";
  illustrations.close(false);
  footnotes.close(false);
  if (!requested && display && sectionKey(display) === key && !replace && !frame.hidden) {
    if (destination.returning) backStack.pop();
    display = destination;
    if (!surface.jump(destination)) matchStatus.textContent = t("matchUnavailable");
    updateToc(destination);
    updateProgress();
    updateNavigation();
    savePosition(true);
    if (destination.focus) surface.focus(destination);
    return;
  }
  if (!requested) savePosition(true);
  const id = ++requestId;
  const warm = replace ? undefined : warmedNeighbors.get(key);
  if (warm) {
    showChapter(warm, destination);
    return;
  }
  requested = destination;
  stage.setAttribute("aria-busy", "true");
  messageText.textContent = t("chapterLoading");
  retryChapter.hidden = true;
  message.hidden = !frame.hidden;
  updateNavigation();
  setTimeout(() => {
    if (requestId === id && requested && !destination.pixels) message.hidden = false;
  }, 160);
  const { path, occurrence } = destination;
  vscode.postMessage(occurrence === undefined ? { type: "chapter", path, id } : { type: "chapter", path, occurrence, id });
}

function showChapter(chapter: Chapter, destination: Destination): void {
  if (destination.pixels && surface.canFlow && !chapter.viewport && !chapter.scanCount && display) {
    // A fast scroll can outrun prefetch. Keep the old text visible and apply
    // the outstanding motion only once the matching document is ready.
    requested = destination;
    const key = sectionKey(destination);
    warmedNeighbors.set(key, chapter);
    void preparePane(destination, chapter).then(ready => {
      if (requested !== destination) return;
      requested = undefined;
      stage.setAttribute("aria-busy", "false");
      message.hidden = true;
      updateNavigation();
      if (!ready || !flow.move(destination.pixels!)) {
        showChapter(chapter, { ...destination, pixels: undefined });
      }
    });
    return;
  }
  resetFlow();
  if (destination.returning) backStack.pop();
  display = destination;
  requested = undefined;
  const shown = surface.show(chapter, prefs, book.language, destination, book.rtl);
  if (destination.lastScan && surface.scans) {
    surface.jump({ position: surface.scanPosition(surface.scans.buttons.length - 1) });
  }
  previousScrollPosition = surface.scrollPosition;
  lastWheelTurn = destination.wheelDirection === undefined ? undefined :
    { direction: destination.wheelDirection, time: performance.now() };
  warmedNeighbors.clear();
  startFlow();
  appearance.setFixed(Boolean(chapter.viewport || chapter.scanCount));
  appearance.setVertical(surface.vertical);
  stage.setAttribute("aria-busy", "false");
  if (!shown) matchStatus.textContent = t("matchUnavailable");
  message.hidden = true;
  notice.hidden = chapter.omittedImages === 0;
  notice.title = t("omitted");
  notice.setAttribute("aria-label", t("omitted"));
  updateToc(destination);
  updateProgress();
  updateNavigation();
  savePosition(true);
  restoreVisibleSearch();
  if (destination.focus) surface.focus(destination);
}

retryChapter.addEventListener("click", () => {
  if (!requested && display) loadChapter({ ...display, focus: true }, true);
});

function rememberPosition(origin?: Origin): void {
  const previous = !requested && (origin?.position ?? capturePosition(true));
  if (previous) {
    backStack.push({ position: previous, excerpt: origin?.excerpt });
    if (backStack.length > 32) backStack.shift();
    updateNavigation();
  }
}

function followLink(link: Target | string): void {
  if (typeof link === "string") vscode.postMessage({ type: "external", url: link });
  else {
    rememberPosition();
    loadChapter({ ...link, focus: true });
  }
}

function navigateFromSidebar(destination: Destination, keepSidebar = false): void {
  // Visiting more results of the same query is a single trip away from the book.
  if (!destination.hit || browsingSearch !== searchId) rememberPosition();
  if (destination.hit) browsingSearch = searchId;
  const dismiss = narrow.matches && !keepSidebar;
  if (dismiss) setSidebar("closed");
  loadChapter({ ...destination, focus: dismiss });
}

function navigate(direction: -1 | 1): boolean {
  if (!requested && !frame.hidden && surface.pages.active) {
    return surface.pages.turn(direction) || turnAtEdge(direction);
  }
  if (!requested && !frame.hidden && surface.scans) {
    const index = surface.scanIndex() + direction;
    if (surface.scans.buttons[index]) {
      jumpToScan(index);
      return true;
    }
  }
  const destination = adjacent(direction);
  if (!destination) return false;
  const focus = document.activeElement === frame;
  const { path, occurrence } = destination;
  const position = direction < 0 && !destination.fixed ? { path, occurrence, offset: 0, fraction: 1 } : undefined;
  loadChapter({ path, occurrence, position, focus, lastScan: direction < 0 });
  return true;
}

function jumpToScan(index: number): void {
  const position = surface.scanPosition(index);
  loadChapter({ path: position.path, occurrence: display?.occurrence, position, focus: document.activeElement === frame });
}

function setFocusReading(active: boolean): void {
  appearance.close();
  document.body.toggleAttribute("data-focus", active);
  leaveFocus.hidden = !active;
  updateNavigation();
  if (active) frame.focus({ preventScroll: true });
  else focusButton.focus({ preventScroll: true });
}

focusButton.addEventListener("click", () => setFocusReading(true));
leaveFocus.addEventListener("click", () => setFocusReading(false));
jumpButton.addEventListener("click", () => {
  if (!display || requested || frame.hidden) return;
  const scans = surface.scans;
  const ordinal = mainOrdinals.get(sectionKey(display));
  byId("jump-label").textContent = t(scans ? "scanNumber" : "chapterNumber");
  jumpNumber.max = String(scans?.buttons.length ?? mainOrdinals.size);
  jumpNumber.value = String((scans?.index ?? ordinal ?? 0) + 1);
  byId("jump-total").textContent = "/ " + jumpNumber.max;
  byId("jump-percent-label").hidden = jumpPercent.disabled = !!scans;
  jumpPercent.value = String(ordinal === undefined ? 0 : Math.floor(surface.progress() * 100));
  jumpDialog.showModal();
  jumpNumber.select();
});
jumpNumber.addEventListener("input", () => { jumpPercent.value = "0"; });
byId("jump-cancel").addEventListener("click", () => jumpDialog.close());
byId("jump-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const index = jumpNumber.valueAsNumber - 1;
  jumpDialog.close();
  if (narrow.matches) setSidebar("closed");
  rememberPosition();
  if (surface.scans) {
    jumpToScan(index);
    frame.focus({ preventScroll: true });
  } else {
    const { path, occurrence } = book.sections.filter((section) => section.linear)[index]!;
    const position = { path, occurrence, fraction: jumpPercent.valueAsNumber / 100, offset: 0 };
    loadChapter({ path, occurrence, position, focus: true });
  }
});

function findKey(event: KeyboardEvent): boolean {
  return event.ctrlKey !== event.metaKey && !event.altKey && event.key.toLowerCase() === "f";
}

function workbenchKey(event: KeyboardEvent): void {
  if (event.currentTarget === document || !event.isTrusted || event.altKey || event.ctrlKey === event.metaKey) return;
  const key = event.key.toLowerCase();
  const type = key === "f" && event.shiftKey ? "workspaceSearch" :
    key === "p" ? (event.shiftKey ? "commandPalette" : "quickOpen") : undefined;
  if (!type) return;
  // VS Code forwards keyboard events from the webview, and events in its nested frames stay there.
  event.preventDefault();
  if (!event.repeat) vscode.postMessage({ type });
}

function pageKeyDirection(event: KeyboardEvent): -1 | 1 | undefined {
  if (event.key === " ") return event.shiftKey ? -1 : 1;
  if (event.shiftKey) return;
  if (event.key === "PageDown") return 1;
  if (event.key === "PageUp") return -1;
}

function key(event: KeyboardEvent): void {
  if (!book || illustrations.open || jumpDialog.open || event.defaultPrevented || event.isComposing) return;
  workbenchKey(event);
  if (!event.shiftKey && findKey(event)) {
    event.preventDefault();
    event.stopPropagation();
    const source = event.currentTarget as Document;
    const selection = source === document ? "" : source.getSelection()?.toString() ?? "";
    const query = searchPrefix(selection.replace(/\s+/gu, " ").trim(), searchInput.maxLength);
    if (query) {
      searchInput.value = query;
      clearSearchIfChanged();
    }
    textActions.close();
    footnotes.close(false);
    if (!leaveFocus.hidden) setFocusReading(false);
    setSidebar("search");
    searchInput.focus();
    searchInput.select();
    return;
  }
  if (footnotes.open) return;
  if (event.key === "Escape") {
    if (appearance.open) appearance.close(true);
    else if (!leaveFocus.hidden) setFocusReading(false);
    else closeSidebar();
    return;
  }
  if (event.currentTarget === document || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target as Element;
  const direction = pageKeyDirection(event);
  if (flow.crossing && !requested && !target.closest?.("a[href], button, summary, input, select, textarea")) {
    const step = direction ?? (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : undefined);
    if (step && surface.canScrollText(target, step) && flow.move(step * (direction ? frame.clientHeight * .9 : 40))) {
      event.preventDefault();
      return;
    }
    if (event.key === "Home" || event.key === "End") flow.align();
  }
  if (direction !== undefined) {
    if (target.closest?.("a[href], button:not([data-spine-scan]), summary") ||
        event.key === " " && target.closest?.("[data-spine-scan]")) return;
    if ((!event.repeat && surface.canTurnAtEdge(target, direction) && turnAtEdge(direction)) ||
        surface.scrollVerticalText(target, direction)) event.preventDefault();
    return;
  }
  if (event.shiftKey || surface.hasSelection()) return;
  if ((event.key === "Home" || event.key === "End") &&
      !target.closest?.("a[href], button, summary") &&
      surface.scrollVerticalText(target, event.key === "Home" ? -1 : 1, true)) event.preventDefault();
  if (target.closest?.("input, select, textarea") || target.closest?.("pre, table")) return;
  if ((event.key === "ArrowLeft" || event.key === "ArrowRight") &&
      navigate((event.key === "ArrowRight") !== book.rtl ? 1 : -1)) event.preventDefault();
}

function finishSearch(truncated: boolean, skipped: number): void {
  searching = false;
  const count = searchResults.childElementCount;
  const countLabel = !count ? "noMatches" : truncated ? "firstMatches" : count === 1 ? "oneMatch" : "matchCount";
  const notes = [t(countLabel).replace("{count}", String(count))];
  if (skipped) notes.push(t("skipped"));
  searchStatus.textContent = notes.join(" ");
}

function appendHits(hits: SearchHit[]): void {
  const list = document.createDocumentFragment();
  for (const hit of hits) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    const chapter = document.createElement("small");
    chapter.textContent = status(hit);
    const match = document.createElement("mark");
    const end = hit.matchStart + hit.matchLength;
    const matchedText = hit.excerpt.slice(hit.matchStart, end);
    match.textContent = matchedText;
    button.append(chapter, hit.excerpt.slice(0, hit.matchStart), match, hit.excerpt.slice(end));
    button.addEventListener("click", (event) => {
      searchResults.querySelector('[aria-current="true"]')?.removeAttribute("aria-current");
      button.setAttribute("aria-current", "true");
      button.scrollIntoView({ block: "nearest" });
      const stepping = event.detail === 0 && document.activeElement === searchInput;
      navigateFromSidebar({ path: hit.path, hit: { block: hit.block, text: matchedText } }, stepping);
    });
    item.append(button);
    list.append(item);
  }
  searchResults.append(list);
}

function showBookmarks(entries: Bookmark[], result?: Extract<ToReader, { type: "bookmarks" }>["status"]): void {
  bookmarks = entries;
  copyBookmarks.hidden = openBookmarks.hidden = entries.length === 0;
  const focusedRow = document.activeElement?.closest("li");
  const focusIndex = focusedRow ? Array.from(bookmarkList.children).indexOf(focusedRow) : -1;
  const list = document.createDocumentFragment();
  for (const bookmark of bookmarks) {
    const item = document.createElement("li");
    const jump = document.createElement("button");
    const remove = document.createElement("button");
    const chapter = document.createElement("small");
    chapter.textContent = status(bookmark.position);
    jump.type = remove.type = "button";
    jump.append(chapter);
    if (bookmark.excerpt) {
      chapter.append(" · " + t(bookmark.excerpt.kind === "code" ? "codeBlock" : "excerpt"));
      const body = document.createElement("span");
      body.className = "excerpt " + bookmark.excerpt.kind;
      body.dir = "auto";
      body.textContent = body.title = bookmark.label;
      jump.append(body);
    } else jump.append(bookmark.label);
    jump.addEventListener("click", () => {
      const { path, occurrence } = bookmark.position;
      const range = bookmark.excerpt?.range;
      navigateFromSidebar({ path, occurrence, position: bookmark.position,
        excerpt: range ? { range, label: bookmark.label } : undefined });
    });
    remove.textContent = "×";
    remove.title = t("removeBookmark");
    remove.setAttribute("aria-label", t("removeBookmark") + " · " + (bookmark.label || chapter.textContent));
    remove.addEventListener("click", () => vscode.postMessage({ type: "removeBookmark", id: bookmark.id }));
    item.append(jump, remove);
    list.append(item);
  }
  bookmarkList.replaceChildren(list);
  byId("bookmarks-empty").hidden = bookmarks.length > 0;
  const label = result === "saved" ? "bookmarkSaved" : result === "removed" ? "bookmarkRemoved" :
    result === "failed" ? "bookmarkFailed" : bookmarks.length >= maxBookmarks ? "bookmarkLimit" :
    result === "existing" ? "bookmarkExisting" : undefined;
  bookmarkStatus.hidden = !label;
  bookmarkStatus.textContent = label ? t(label) : "";
  updateNavigation();
  if (focusIndex >= 0) {
    const row = bookmarkList.children[focusIndex] ?? bookmarkList.lastElementChild;
    (row?.querySelector("button") ?? addBookmark).focus();
  }
}

contentsButton.addEventListener("click", () => setSidebar(sidebarMode === "contents" ? "closed" : "contents"));
searchButton.addEventListener("click", () => {
  setSidebar(sidebarMode === "search" ? "closed" : "search");
  if (sidebarMode === "search") searchInput.focus();
});
bookmarksButton.addEventListener("click", () => setSidebar(sidebarMode === "bookmarks" ? "closed" : "bookmarks"));
copyBookmarks.addEventListener("click", () => vscode.postMessage({ type: "copyBookmarks" }));
openBookmarks.addEventListener("click", event => {
  if (event.isTrusted) vscode.postMessage({ type: "openBookmarks" });
});
addBookmark.addEventListener("click", () => {
  const saved = !requested && capturePosition();
  if (saved) vscode.postMessage({ type: "saveBookmark", position: saved, label: surface.bookmarkLabel(saved) });
});
document.addEventListener("keydown", key);

prev.addEventListener("click", () => navigate(-1));
next.addEventListener("click", () => navigate(1));
function goBack(): void {
  // Consume the history entry only once its chapter actually opens.
  if (requested?.returning) return;
  const target = backStack.at(-1);
  if (target && narrow.matches && leaveFocus.hidden && sidebarMode !== "closed") setSidebar("closed");
  if (target) loadChapter({ path: target.position.path, occurrence: target.position.occurrence, ...target, focus: true, returning: true });
  updateNavigation();
}
back.addEventListener("click", goBack);
returnToText.addEventListener("click", goBack);
tocFilter.addEventListener("input", () => {
  const list = toc.firstElementChild;
  if (list) byId("toc-filter-status").hidden = matchesContents(list, tocFilter.value.trim().normalize("NFKC").toLowerCase());
});
publisherPages.addEventListener("submit", (event) => {
  event.preventDefault();
  const page = book?.pages?.[Number(publisherPage.value)];
  if (page) navigateFromSidebar(page.target);
});
function startSearch(): void {
  const query = searchInput.value.trim();
  if (!query || (searching && query === activeSearch)) return;
  restoreSearch = false;
  activeSearch = query;
  searching = true;
  matchStatus.textContent = "";
  searchStatus.textContent = t("searching");
  searchResults.replaceChildren();
  state();
  vscode.postMessage({ type: "search", query, id: ++searchId });
}

function restoreVisibleSearch(): void {
  if (restoreSearch && book && !requested && sidebarMode === "search") startSearch();
}

byId<HTMLFormElement>("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  startSearch();
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
    searchInput.value.trim() !== activeSearch) return;
  const buttons = Array.from(searchResults.querySelectorAll("button"));
  if (!buttons.length) return;
  event.preventDefault();
  if (event.repeat) return;
  const current = buttons.findIndex((button) => button.hasAttribute("aria-current"));
  const next = current < 0 ? (event.shiftKey ? buttons.length - 1 : 0) :
    (current + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
  buttons[next]?.click();
});
function clearSearchIfChanged(): void {
  if (!restoreSearch && searchInput.value.trim() === activeSearch) {
    state();
    return;
  }
  restoreSearch = false;
  activeSearch = "";
  matchStatus.textContent = "";
  surface.clearSearchHighlight();
  if (requested?.hit) {
    requested.position = { path: requested.path, block: requested.hit.block, offset: 0, fraction: 0 };
    requested.hit = undefined;
  }
  if (searching) vscode.postMessage({ type: "cancelSearch" });
  searchId++;
  searching = false;
  searchStatus.textContent = "";
  searchResults.replaceChildren();
  state();
}
searchInput.addEventListener("input", clearSearchIfChanged);

window.addEventListener("message", (event: MessageEvent<ToReader>) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;
  switch (data.type) {
    case "speech":
      narration.receive(data);
      break;
    case "book": {
      book = data.book;
      for (const [index, section] of book.sections.entries()) {
        const key = sectionKey(section);
        indices.set(key, index);
        if (section.linear) mainOrdinals.set(key, mainOrdinals.size);
      }
      const title = byId("book-title");
      title.textContent = title.title = book.title;
      title.dir = book.titleDirection ?? "auto";
      const author = byId("book-author");
      author.title = book.authors.join(", ");
      author.replaceChildren();
      for (const [index, name] of book.authors.entries()) {
        const item = document.createElement("bdi");
        item.textContent = name;
        item.dir = book.authorDirections?.[index] ?? "auto";
        if (index > 0) author.append(", ");
        author.append(item);
      }
      renderBookInfo(book, t);
      for (const button of [...Object.values(sidebarButtons), appearance.button]) button.disabled = false;
      if (book.rtl) {
        document.querySelector(".previous-arrow")!.textContent = "›";
        document.querySelector(".next-arrow")!.textContent = "‹";
      }
      showBookmarks(data.bookmarks ?? []);
      if (data.bookmarkReadFailed) {
        byId("bookmarks-empty").hidden = true;
        bookmarkStatus.hidden = false;
        bookmarkStatus.textContent = t("bookmarkReadFailed");
      }
      prefs = preferences(data.preferences);
      appearance.render(prefs);
      syncPalette();
      let resume = lastPosition;
      if (!resume || !indices.has(sectionKey({ path: resume.path }))) resume = position(data.position);
      if (resume && !indices.has(sectionKey({ path: resume.path }))) resume = undefined;
      if (resume && !indices.has(sectionKey(resume))) delete resume.occurrence;
      const start = resume ?? book.sections.find((section) => section.linear);
      setSidebar(sidebarMode);
      if (start) {
        const first = data.initial;
        if (first?.chapter.path === start.path && first.occurrence === start.occurrence) {
          warmedNeighbors.set(sectionKey(start), first.chapter);
        }
        loadChapter({ path: start.path, occurrence: start.occurrence, position: resume });
      }
      break;
    }
    case "chapter": {
      if (data.id !== requestId || data.chapter.path !== requested?.path) break;
      showChapter(data.chapter, requested);
      break;
    }
    case "image":
      void surface.receiveImage(data.id, data.asset);
      break;
    case "prefetchedChapter": {
      const key = sectionKey(data);
      if (!requested && data.id === requestId && data.path === data.chapter.path && warmedNeighbors.has(key)) {
        warmedNeighbors.set(key, data.chapter);
        scheduleLayout({ path: data.path, occurrence: data.occurrence }, data.chapter);
      }
      break;
    }
    case "contextHits":
    case "contextDone":
      context.receive(data);
      break;
    case "searchHits":
      if (data.id === searchId && searching) appendHits(data.hits);
      break;
    case "search":
      if (data.id === searchId && searching) finishSearch(data.truncated, data.skipped);
      break;
    case "footnote":
      void footnotes.receive(data.id, data.chapter);
      break;
    case "bookmarks":
      showBookmarks(data.bookmarks, data.status);
      if (data.id !== undefined) textActions.finish(data.id,
        data.status === "saved" ? "excerptSaved" : data.status === "existing" ? "bookmarkExisting" :
        data.status === "full" ? "bookmarkLimit" : "bookmarkFailed");
      break;
    case "textCopied":
      textActions.finish(data.id, data.success ? "copied" : "copyFailed");
      break;
    case "bookmarksOpened":
      bookmarkStatus.hidden = false;
      bookmarkStatus.textContent = t(data.success ? "bookmarksOpened" : "openBookmarksFailed");
      break;
    case "bookmarksCopied":
      bookmarkStatus.hidden = false;
      bookmarkStatus.textContent = t(data.success ? "bookmarksCopied" : "copyBookmarksFailed");
      break;
    case "error": {
      const detail = errorText[data.code][language === "zh-CN" ? 1 : 0];
      if (data.code === "search" && data.id === searchId) {
        searching = false;
        searchStatus.textContent = detail;
      } else if (data.id === undefined || ((data.code === "chapter" || data.code === "chapterLimit") && data.id === requestId)) {
        const canRetry = data.code === "chapter" && requested !== undefined;
        if (requested) display = requested;
        requested = undefined;
        if (!leaveFocus.hidden) setFocusReading(false);
        resetFlow();
        surface.clear();
        frame.hidden = true;
        byId("progress").textContent = "";
        progress.hidden = true;
        notice.hidden = true;
        messageText.textContent = detail;
        message.hidden = false;
        retryChapter.hidden = !canRetry;
        if (canRetry && display?.focus) retryChapter.focus();
        stage.setAttribute("aria-busy", "false");
        if (display) updateToc(display);
        if (book) {
          updateNavigation();
          if (data.code === "chapterLimit" && display?.focus) (next.disabled ? contentsButton : next).focus();
          restoreVisibleSearch();
        }
      }
      break;
    }
  }
});

byId("close-sidebar").addEventListener("click", closeSidebar);

function createSurface(target: HTMLIFrameElement): Promise<Surface> {
  return Surface.create(target, language, {
    scroll: () => { if (frame === target) scroll(); },
    wheel: (direction, atEdge, pixels) => wheel(target, direction, atEdge, pixels),
    key,
    image: (id, index) => {
      if (display) vscode.postMessage({ type: "image", id, index, path: display.path, occurrence: display.occurrence });
    },
    inspect: (image, opener) => {
      if (requested || illustrations.open || jumpDialog.open || footnotes.open) image.release?.();
      else illustrations.show(image, opener);
    },
    dismiss: () => {
      appearance.close();
      if (leaveFocus.hidden && narrow.matches && sidebarMode !== "closed") setSidebar("closed");
    },
    link: (link, noteOpener) => {
      if (noteOpener && typeof link !== "string") footnotes.show(link, noteOpener, surface.chapterAt(link.path));
      else followLink(link);
    },
  }).then(created => {
    flow.listen(target);
    return created;
  });
}

void createSurface(frame).then((created) => {
  surface = created;
  context = new ContextCard(frame, surface, {
    t, size: () => prefs.size,
    send: message => vscode.postMessage(message),
    source: hit => {
      const find = (entries: TocEntry[]): string | undefined => {
        for (const entry of entries) {
          if (entry.target && !entry.target.fragment && sectionKey(entry.target) === sectionKey(hit)) return entry.label;
          const child = find(entry.children);
          if (child) return child;
        }
      };
      const label = find(book.toc);
      return label ? status(hit) + "  ·  " + label : status(hit);
    },
    follow: (hit, origin) => {
      rememberPosition(origin);
      browsingSearch = undefined;
      const text = hit.excerpt.slice(hit.matchStart, hit.matchStart + hit.matchLength);
      loadChapter({ path: hit.path, occurrence: hit.occurrence, hit: { block: hit.block, text }, focus: true });
    },
  });
  textActions = new TextActions(frame, surface, t, (message) => {
    if (!display || requested || frame.hidden) return;
    if ("position" in message && display.occurrence !== undefined) message.position.occurrence = display.occurrence;
    vscode.postMessage(message);
  }, (origin, anchor) => {
    if (!display || requested || frame.hidden) return;
    if (display.occurrence !== undefined) origin.position.occurrence = display.occurrence;
    context.show(origin, anchor);
  });
  const resize = new ResizeObserver(() => {
    if (book && !frame.hidden) preserveLayout(() => surface.resize());
  });
  resize.observe(stage);
  new MutationObserver(() => {
    if (book && prefs.theme === "auto") {
      syncPalette();
      preserveLayout(() => surface.apply(prefs));
      footnotes.refreshAppearance();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["class", "data-vscode-theme-id"] });
  vscode.postMessage({ type: "ready" });
});
window.addEventListener("pagehide", () => { narration.stop(); if (surface && book) savePosition(true); });
document.addEventListener("visibilitychange", () => {
  if (!surface || !book) return;
  if (document.hidden) savePosition(true);
  else {
    prefetchNeighbor(1);
    prefetchNeighbor(-1);
  }
});
