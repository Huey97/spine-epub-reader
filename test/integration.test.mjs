import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { promisify } from "node:util";
import { chromium } from "playwright-core";
import { illustration, scanEntries, largeEntries, paths, testEntries, writeFixture } from "./fixtures.mjs";

const run = promisify(execFile);
const desktop = process.env.VSCODE_EXECUTABLE;
const server = process.env.VSCODE_SERVER_CLI;
const cli = process.env.VSCODE_CLI ?? (desktop ? join(dirname(desktop), "bin", "code") : server);
const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const vsix = resolve(process.env.SPINE_VSIX ?? `release/${manifest.name}-${manifest.version}.vsix`);

// Electron in VS Code 1.106 can abort in the Node loader while its CLI worker shuts down.
// Only retry that specific native crash. Installation errors and reader assertions fail immediately.
async function runCli(executable, args, options) {
  for (let attempt = 0; ; ++attempt) {
    try {
      return await run(executable, args, options);
    } catch (error) {
      if (attempt === 2 || error.code !== 134 ||
          !error.stderr?.includes("FATAL ERROR: v8::ToLocalChecked Empty MaybeLocal")) throw error;
      console.warn("Retrying the VS Code CLI after its V8 worker aborted");
      await delay((attempt + 1) * 300);
    }
  }
}

async function profile(t, settings = {}) {
  const root = await mkdtemp(join(tmpdir(), "spine-integration-"));
  const cleanup = [];
  t.after(async () => {
    for (const stop of cleanup.reverse()) await stop();
    await rm(root, { recursive: true, force: true });
  });
  const user = join(root, "user");
  const extensions = join(root, "extensions");
  const workspace = join(root, "books");
  await mkdir(join(user, "User"), { recursive: true });
  await mkdir(workspace, { recursive: true });
  await writeFile(join(user, "User", "settings.json"), JSON.stringify({
    "telemetry.telemetryLevel": "off",
    "vscode-office.enableTelemetry": false,
    "security.workspace.trust.enabled": false,
    "workbench.startupEditor": "none",
    "workbench.colorTheme": "Default Light Modern",
    "workbench.tree.enableStickyScroll": false,
    "extensions.autoUpdate": false,
    "extensions.autoCheckUpdates": false,
    "update.mode": "none",
    ...settings,
  }));
  const args = [...(desktop ? ["--user-data-dir", user] : ["--server-data-dir", user]),
    "--extensions-dir", extensions, "--disable-telemetry"];
  await runCli(cli, [...args, "--install-extension", vsix, "--force"], { timeout: 25_000 });
  const { stdout } = await runCli(cli, [...args, "--list-extensions", "--show-versions"], { timeout: 15_000 });
  assert.ok(stdout.trim().split(/\r?\n/).includes(`${manifest.publisher}.${manifest.name}@${manifest.version}`));
  return { user, extensions, workspace, args, cleanup };
}

async function waitFor(check, reason, timeout = 20_000) {
  const deadline = performance.now() + timeout;
  while (performance.now() < deadline) {
    const result = await check();
    if (result) return result;
    await delay(35);
  }
  throw new Error(reason);
}

async function launch(isolate, extraArgs = [], locale = "en") {
  let log = "";
  let endpoint;
  const process = spawn(desktop, [
    ...isolate.args, "--remote-debugging-port=0", "--disable-gpu", "--no-sandbox",
    "--disable-dev-shm-usage", "--new-window", `--locale=${locale}`, ...extraArgs, isolate.workspace,
  ], { stdio: ["ignore", "pipe", "pipe"] });
  for (const stream of [process.stdout, process.stderr]) stream.on("data", (data) => {
    log = (log + data).slice(-12_000);
    endpoint ??= /DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[^\s]+)\s/.exec(log)?.[1];
  });
  let stopped = false;
  let launchError;
  process.on("exit", () => { stopped = true; });
  process.on("error", (error) => { launchError = error; stopped = true; });
  let browser;
  const stop = async () => {
    if (stopped) return;
    try {
      await browser?.close();
    } finally {
      if (!stopped) {
        const exit = new Promise((done) => process.once("exit", done));
        process.kill("SIGTERM");
        await Promise.race([exit, delay(2000)]);
        if (!stopped) {
          process.kill("SIGKILL");
          await Promise.race([exit, delay(2000)]);
        }
      }
    }
  };
  isolate.cleanup.push(stop);
  try {
    const debuggerUrl = await waitFor(() => {
      if (stopped) throw new Error("VS Code exited before CDP became available\n" + (launchError ?? log));
      return endpoint;
    }, "VS Code did not report a local CDP endpoint");
    browser = await chromium.connectOverCDP(debuggerUrl);
    const page = await waitFor(async () => {
      for (const context of browser.contexts()) {
        for (const target of context.pages()) {
          if (await target.locator(".monaco-workbench").count()) return target;
        }
      }
    }, "VS Code's workbench did not open\n" + log);
    page.setDefaultTimeout(10_000);
    return { page, stop, waitForExit: () => waitFor(() => stopped, "VS Code did not exit") };
  } catch (error) {
    await stop().catch(() => {});
    throw error;
  }
}

function readerFrame(page, title, timeout) {
  return waitFor(async () => {
    for (const frame of page.frames()) {
      if (frame.isDetached()) continue;
      const heading = frame.locator("#book-title");
      if (await heading.count().catch(() => 0) && (!title || await heading.textContent().catch(() => undefined) === title)) return frame;
    }
  }, "The Spine webview was not found", timeout);
}

async function reopenFixture(page, file) {
  // Wait for extension contributions before choosing an editor in a restored window.
  await page.keyboard.press("Control+Shift+p");
  const picker = page.locator(".quick-input-widget");
  await picker.locator("input").fill(">Spine EPUB Reader: Open EPUB");
  await picker.getByText("Open EPUB", { exact: false }).first().waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".explorer-folders-view").getByText(file, { exact: true }).first().click();
  try {
    return await readerFrame(page, "数据库读本", 2500);
  } catch {
    // VS Code can retain a previous editor choice across sessions.
    await command(page, "Reopen Editor With");
    await picker.getByText("Spine EPUB Reader", { exact: false }).first().click();
    return readerFrame(page, "数据库读本");
  }
}

async function fileInQuickOpen(page, file) {
  await page.keyboard.press("Control+p");
  const widget = page.locator(".quick-input-widget");
  await widget.locator("input").fill(file);
  const choice = widget.getByText(file, { exact: true }).first();
  await choice.waitFor();
  const start = performance.now();
  await choice.click();
  return start;
}

async function command(page, label) {
  await page.keyboard.press("Control+Shift+p");
  const widget = page.locator(".quick-input-widget");
  await widget.locator("input").fill(">" + label);
  const selection = widget.locator("a").filter({
    hasText: new RegExp("^(?:[a-z ]+: )?" + label + "(?:\\.\\.\\.|…)?$", "i"),
  }).first();
  await selection.click();
}

function summary(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = (sorted.length - 1) / 2;
  return {
    n: values.length,
    medianMs: Math.round((sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2),
    p95Ms: Math.round(sorted[Math.ceil(sorted.length * .95) - 1]),
  };
}

test("VS Code CLI installs the release VSIX in a clean profile", { skip: !cli, timeout: 45_000 }, async (t) => {
  await profile(t);
});

test("Open Guide previews the packaged manual in each VS Code display language",
  { skip: !desktop, timeout: 120_000 }, async (t) => {
    const isolate = await profile(t);
    const settings = await readFile(join(isolate.user, "User", "settings.json"));
    const cases = [
      ["en", "Open Guide", "Why Spine"],
      ["zh-cn", "打开使用指南", "为什么选 Spine"],
      ["ja", "使い方ガイドを開く", "Spine の特長"],
      ["ko", "사용 안내서 열기", "Spine의 장점"],
      ["fr", "Ouvrir le guide", "Pourquoi Spine"],
      ["de", "Leitfaden öffnen", "Warum Spine"],
    ];
    const comparedReaders = [
      "Office Viewer 4.2.3", "Zovo EPUB Viewer", "VSRead", "renkun EPUB Reader", "Book Reader",
      "PDF & EPUB Book Reader", "calibre", "Thorium Reader", "Foliate",
    ];
    for (const [locale, title, section] of cases) {
      const user = join(isolate.user, "guide-" + locale);
      await mkdir(join(user, "User"), { recursive: true });
      await writeFile(join(user, "User", "settings.json"), settings);
      if (locale !== "en") {
        // A blank core translation keeps workbench labels stable while VS Code
        // resolves the actual extension display language.
        const translation = join(user, "core-translation.json");
        await writeFile(translation, JSON.stringify({ contents: {} }));
        await writeFile(join(user, "argv.json"), JSON.stringify({ locale }));
        await writeFile(join(user, "languagepacks.json"), JSON.stringify({
          [locale]: {
            hash: "spine-guide-test",
            extensions: [{ extensionIdentifier: { id: "spine-test.localization" }, version: "1.0.0" }],
            translations: { vscode: translation },
          },
        }));
      }
      const { page, stop } = await launch({
        ...isolate,
        args: ["--user-data-dir", user, ...isolate.args.slice(2)],
      }, [], locale);
      try {
        // A freshly created profile may show the palette before extension commands are registered.
        try {
          await command(page, title);
        } catch (error) {
          if (error.name !== "TimeoutError") throw error;
          await page.keyboard.press("Escape");
          await command(page, title);
        }
        try {
          const preview = await waitFor(async () => {
            for (const frame of page.frames()) {
              if (await frame.getByRole("heading", { name: section, exact: true }).count().catch(() => 0)) return frame;
            }
          }, `The ${locale} guide did not open in the Markdown preview`, 10_000);
          assert.deepEqual(await preview.locator("p a > strong").allTextContents(), comparedReaders, locale);
          const prose = await preview.locator("body").evaluate((body) => {
            const copy = body.cloneNode(true);
            for (const code of copy.querySelectorAll("code")) code.remove();
            return copy.textContent;
          });
          assert.doesNotMatch(prose, /\*\*/, `Raw emphasis delimiters in the ${locale} guide`);
          t.diagnostic(`Verified ${locale} guide`);
        } catch (error) {
          t.diagnostic(JSON.stringify({
            locale,
            workbenchLocale: await page.evaluate(() => [document.documentElement.lang, globalThis._VSCODE_NLS_LANGUAGE]),
            languagePacks: await readFile(join(user, "languagepacks.json"), "utf8").catch(() => ""),
            headings: await Promise.all(page.frames().map((frame) => frame.locator("h2").allTextContents().catch(() => []))),
            notifications: await page.locator(".notification-toast").allTextContents(),
            tabs: await page.locator(".tabs-container .tab").allTextContents(),
          }));
          throw error;
        }
      } finally {
        await stop();
      }
    }
  },
);

test("The installed extension details decode the README icon and still image",
  { skip: !desktop, timeout: 60_000 }, async (t) => {
    const isolate = await profile(t);
    const { page } = await launch(isolate);
    await page.keyboard.press("Control+Shift+x");
    await page.locator(".extensions-viewlet .extension-list-item").filter({ hasText: "Spine EPUB Reader" }).click();

    const screenshot = /^Spine in VS Code showing an earlier passage about the journal/;
    const readme = await waitFor(async () => {
      for (const frame of page.frames()) {
        if (await frame.getByAltText(screenshot).count().catch(() => 0)) return frame;
      }
    }, "The installed extension README did not open");

    for (const [artwork, filename, dimensions] of [
      [readme.locator('img[alt=""]').first(), "icon.png", [128, 128]],
      [readme.getByAltText(screenshot), "reader.png", [1792, 1280]],
    ]) {
      const source = await artwork.getAttribute("src");
      assert.ok(source?.startsWith("https://") && new URL(source).pathname.endsWith("/" + filename),
        `Extension details could not load ${filename} from a public HTTPS URL`);
      const decodedDimensions = await artwork.evaluate(async (image) => {
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      });
      assert.deepEqual(decodedDimensions, dimensions);
    }
    for (const [label, path] of [
      ["Light Modern", "/docs/reader.png"],
      ["Dark Modern", "/docs/reader-dark.png"],
      ["Watch the demo", "/docs/reader-demo.webp"],
      ["简体中文", "/README_zh.md"],
    ]) {
      const url = new URL(await readme.getByRole("link", { name: label, exact: true }).getAttribute("href"));
      assert.equal(url.protocol, "https:");
      assert.ok(url.pathname.endsWith(path));
    }
  },
);

test("VS Code mouse scrolling crosses a page edge in both directions",
  { skip: !desktop, timeout: 60_000 }, async (t) => {
    const isolate = await profile(t);
    const filename = "Continuous reading.epub";
    await writeFixture(join(isolate.workspace, filename));
    const { page } = await launch(isolate);
    await fileInQuickOpen(page, filename);
    const reader = await readerFrame(page);
    const text = reader.frameLocator("#chapter");
    await text.locator("#start").evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const box = await reader.locator("#stage").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 160);
    await reader.waitForFunction(() => {
      const stage = document.querySelector("#stage");
      const frames = [...stage.querySelectorAll("iframe:not([inert])")];
      const first = frames.find(frame => frame.contentDocument.getElementById("start"));
      const second = frames.find(frame => frame.contentDocument.getElementById("examples"));
      if (!first || !second) return false;
      const a = first.getBoundingClientRect(), b = second.getBoundingClientRect();
      return Math.abs(a.bottom - b.top) < 2 && Math.abs(stage.getBoundingClientRect().top - a.top - 160) < 2;
    });
    await page.mouse.wheel(0, Math.round(box.height) - 160);
    await text.locator("#examples").waitFor();
    await reader.getByRole("button", { name: "Previous page", exact: true }).waitFor();
    await page.mouse.wheel(0, -Math.round(box.height));
    await text.locator("#start").waitFor();
    assert.ok(await text.locator("html").evaluate((root) => root.scrollHeight - root.clientHeight - scrollY <= 2));
  },
);

test("Installed reader turns spreads within a chapter and switches to a single page at larger type",
  { skip: !desktop, timeout: 60_000 }, async t => {
    const isolate = await profile(t, { "workbench.secondarySideBar.defaultVisibility": "hidden" });
    const filename = "Database journal.epub";
    await writeFixture(join(isolate.workspace, filename), testEntries());
    const { page } = await launch(isolate);
    await page.setViewportSize({ width: 1400, height: 860 });
    await fileInQuickOpen(page, filename);
    const reader = await readerFrame(page, "数据库读本");
    const text = reader.frameLocator("#chapter");
    await text.locator("#start").waitFor();
    await reader.locator("#contents-button").click();
    await reader.locator("#book-info summary").click();
    assert.equal(await reader.locator("#book-info-title").innerText(), "数据库读本");
    assert.equal(await reader.locator("#book-info-authors").innerText(), "Spine Test Library");
    await reader.locator("#contents-button").click();

    await reader.locator("#appearance-button").click();
    await reader.locator("#layout-button").click();
    await reader.getByRole("button", { name: "Pages", exact: true }).click();
    await reader.locator("#close-appearance").click();
    const columns = n => waitFor(async () =>
      await text.locator("body").evaluate(body => getComputedStyle(body).columnCount) === String(n),
    `Expected ${n} reading columns`);
    await columns(2);
    const progress = reader.locator("#progress");
    await progress.filter({ hasText: /Chapter 1 of 4\s+·\s+1 \/ \d+/ }).waitFor();
    const first = await progress.innerText();
    if (process.env.SPINE_SPREAD_CAPTURE) {
      await page.mouse.move(140, 350);
      await page.locator(".monaco-hover").first().waitFor({ state: "hidden" });
      await page.screenshot({ path: process.env.SPINE_SPREAD_CAPTURE });
    }
    await reader.locator("#next").click();
    await progress.filter({ hasText: /Chapter 1 of 4\s+·\s+2 \/ \d+/ }).waitFor();
    assert.ok(await text.locator("#start").evaluate(title => title.getBoundingClientRect().right < 0));
    await reader.locator("#previous").click();
    await progress.filter({ hasText: first }).waitFor();
    assert.ok(await text.locator("#start").evaluate(title => title.getBoundingClientRect().left >= 0));

    await reader.locator("#appearance-button").click();
    await reader.locator("#size").fill("175");
    await columns(1);
    await reader.locator("#close-appearance").click();
    await progress.filter({ hasText: /Chapter 1 of 4\s+·\s+1 \/ \d+/ }).waitFor();
    assert.ok(await text.locator("#start").evaluate(title => title.getBoundingClientRect().left >= 0));
  }
);

test("The installed reader keeps type and position across eight VS Code themes",
  { skip: !desktop, timeout: 60_000 }, async (t) => {
    const isolate = await profile(t);
    const filename = "Theme sample.epub";
    await writeFixture(join(isolate.workspace, filename));
    const { page } = await launch(isolate);
    await fileInQuickOpen(page, filename);
    const reader = await readerFrame(page);
    const text = reader.frameLocator("#chapter");
    const paragraph = text.locator("#para-18");
    await paragraph.evaluate((node) => node.scrollIntoView({ block: "start" }));
    const originalTop = await paragraph.evaluate((node) => node.getBoundingClientRect().top);
    const type = () => paragraph.evaluate(p => {
      const css = getComputedStyle(p);
      return [css.fontFamily, css.fontSize, css.lineHeight, p.clientWidth, p.clientHeight];
    });
    const original = await type();
    for (const [theme, paper] of [
      ["Light Modern", "rgb(255, 255, 255)"], ["Dark Modern", "rgb(31, 31, 31)"],
      ["Light High Contrast", "rgb(255, 255, 255)"], ["Dark High Contrast", "rgb(0, 0, 0)"],
      ["Quiet Light", "rgb(245, 245, 245)"], ["Monokai", "rgb(39, 40, 34)"],
      ["Solarized Light", "rgb(253, 246, 227)"], ["Solarized Dark", "rgb(0, 43, 54)"],
    ]) {
      // Theme preview can repaint the book before VS Code closes its picker
      // and restores focus. Send the palette shortcut from the workbench tab.
      await page.locator(".part.editor .tab.active").first().focus();
      await command(page, "Color Theme");
      const themePicker = page.locator(".quick-input-widget");
      await themePicker.locator("input").fill(theme);
      await themePicker.locator(".monaco-list-row").filter({ hasText: theme }).first().click();
      await themePicker.waitFor({ state: "hidden" });
      await waitFor(async () =>
        await text.locator("html").evaluate((node) => getComputedStyle(node).backgroundColor) === paper,
      `Changing to ${theme} did not update the reading paper`);
      const top = await paragraph.evaluate((node) => node.getBoundingClientRect().top);
      assert.deepEqual(await type(), original, theme);
      const ink = await paragraph.evaluate(p => getComputedStyle(p).color);
      const luminance = color => color.match(/\d+/g).slice(0, 3).map((n, i) => {
        const c = n / 255;
        return [0.2126, 0.7152, 0.0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      }).reduce((a,b) => a + b);
      const [dark, light] = [ink, paper].map(luminance).sort((a,b) => a-b);
      const ratio = (light + .05) / (dark + .05);
      t.diagnostic(JSON.stringify({ theme, ink, paper, ratio: ratio.toFixed(2), typography: original.slice(1) }));
      assert.ok(ratio >= 4.5, theme + " " + ratio);
      assert.ok(Math.abs(top - originalTop) < 20, `Changing to ${theme} moved the paragraph from ${originalTop} to ${top}`);
    }
  },
);

test("VS Code desktop keeps workspace search available from the EPUB text and toolbar",
  { skip: !desktop, timeout: 45_000 }, async (t) => {
    const isolate = await profile(t);
    const filename = "Keyboard sample.epub";
    await Promise.all([
      writeFixture(join(isolate.workspace, filename)),
      writeFile(join(isolate.workspace, "searchable.txt"), "workspace-marker\n"),
    ]);
    const { page } = await launch(isolate);
    await fileInQuickOpen(page, filename);
    const reader = await readerFrame(page, "数据库读本");
    const chapter = reader.frameLocator("#chapter");
    const chapterLink = chapter.getByRole("link", { name: "术语脚注" });
    const workspaceInput = page.locator(".search-view textarea:focus");
    for (const [key, prefix] of [["Control+p", ""], ["Control+Shift+p", ">"]]) {
      await chapterLink.focus();
      await page.keyboard.press(key);
      const input = page.locator(".quick-input-widget input:focus");
      await input.waitFor();
      assert.equal(await input.inputValue(), prefix);
      await page.keyboard.press("Escape");
      await input.waitFor({ state: "hidden" });
    }
    await chapterLink.focus();
    await page.keyboard.press("Control+Shift+f");
    await workspaceInput.waitFor();
    assert.equal(await reader.locator("#search-input").isVisible(), false);
    await workspaceInput.fill("workspace-marker");
    await workspaceInput.press("Enter");
    await page.locator(".search-view").getByText("searchable.txt", { exact: true }).waitFor();

    const contents = reader.locator("#contents-button");
    await contents.focus();
    await page.keyboard.press("Control+Shift+f");
    await workspaceInput.waitFor();
    assert.equal(await reader.locator("#search-input").isVisible(), false);

    await chapterLink.focus();
    await page.keyboard.press("Control+f");
    const bookInput = reader.locator("#search-input:focus");
    await bookInput.fill("定位词");
    await bookInput.press("Enter");
    await reader.getByText("1 matching passage.", { exact: true }).waitFor();
  },
);

test("VS Code desktop opens the installed custom editor, renders, persists, and measures transitions",
  { skip: !desktop, timeout: 120_000 }, async (t) => {
    const isolate = await profile(t);
    const first = "数据库读本.EPUB";
    const largeName = "Illustrated reference.epub";
    const invalid = "Damaged.epub";
    const damaged = join(isolate.workspace, invalid);
    await Promise.all([
      writeFixture(join(isolate.workspace, first), testEntries()),
      writeFixture(join(isolate.workspace, largeName), largeEntries(), { stored: true }),
      writeFile(damaged, "Invalid EPUB"),
    ]);
    const publicBook = process.env.SPINE_PUBLIC_EPUB;
    if (publicBook) await copyFile(publicBook, join(isolate.workspace, "Public sample.epub"));

    const session = await launch(isolate);
    const { page } = session;
    const browserErrors = [];
    page.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
    page.on("pageerror", (error) => browserErrors.push(error.message));
    const started = await fileInQuickOpen(page, first);
    let reader = await readerFrame(page);
    let text = reader.frameLocator("#chapter");
    await text.locator("#start").waitFor();
    const firstText = performance.now() - started;
    await text.locator("#local-image").evaluate((image) => image.decode()).catch(async (error) => {
      t.diagnostic(JSON.stringify({ figure: await text.locator("figure").innerText(), browserErrors }));
      throw error;
    });
    const firstWithImage = performance.now() - started;
    assert.equal(await text.locator("#local-image").evaluate((image) => image.naturalWidth), 480);
    assert.equal(await reader.locator("#book-title").innerText(), "数据库读本");
    assert.equal(await text.locator("#intro").evaluate((node) => getComputedStyle(node).fontStyle), "italic");

    if (process.env.SPINE_CAPTURE) {
      const box = await reader.locator("body").boundingBox();
      await page.screenshot({ path: process.env.SPINE_CAPTURE, clip: box });
    }
    await text.getByRole("link", { name: "术语脚注" }).click();
    const note = reader.getByRole("dialog", { name: "Footnote" });
    await reader.frameLocator("#footnote-content").locator("#wal-note").waitFor();
    assert.equal(await reader.frameLocator("#footnote-content").locator("#second-note").count(), 0);
    await note.getByRole("button", { name: "Read in chapter" }).click();
    await text.locator("#wal-note").waitFor();
    await reader.locator("#back").click();
    await text.locator("#start").waitFor();
    await reader.locator("#contents-button").click();
    await reader.getByRole("button", { name: "日志细节" }).click();
    await reader.getByRole("button", { name: "Bookmarks", exact: true }).click();
    await reader.getByRole("button", { name: "Bookmark this position" }).click();
    await reader.getByText("Bookmark saved.", { exact: true }).waitFor();
    await reader.locator("#bookmarks-list").getByRole("button", { name: /Chapter 1.*段落 18/ }).waitFor();
    await reader.locator("#search-button").click();
    await reader.locator("#search-input").fill("唯一定位词");
    await reader.locator("#search-input").press("Enter");
    await reader.locator("#search-results button").click();
    assert.equal(await text.locator("#para-29").evaluate(() =>
      Array.from(CSS.highlights.get("spine-search-match") ?? [], (range) => range.toString()).join("")), "唯一定位词");
    await waitFor(async () => {
      const progress = await reader.locator("#progress").innerText();
      return /·\s+[1-9]\d*%/.test(progress);
    }, "The saved chapter did not report reading progress");
    const scrollAnchor = await text.locator("#para-29").evaluate((node) => node.getBoundingClientRect().top);
    await command(page, "Close Editor");

    await fileInQuickOpen(page, first);
    reader = await readerFrame(page);
    text = reader.frameLocator("#chapter");
    const restoredAnchor = await text.locator("#para-29").evaluate((node) => node.getBoundingClientRect().top);
    assert.ok(Math.abs(restoredAnchor - scrollAnchor) < 70, JSON.stringify({ scrollAnchor, restoredAnchor }));
    await command(page, "Close Editor");

    const largeStart = await fileInQuickOpen(page, largeName);
    reader = await readerFrame(page);
    text = reader.frameLocator("#chapter");
    await text.locator("#chapter").waitFor();
    await text.locator("img").evaluate((image) => image.decode());
    const largeFirst = performance.now() - largeStart;
    const switches = [];
    for (let chapter = 2; chapter <= 11; chapter++) {
      const transition = performance.now();
      await reader.locator("#next").click();
      await text.getByRole("heading", { name: "Chapter " + chapter, exact: true }).waitFor();
      await text.locator("img").evaluate((image) => image.decode());
      switches.push(performance.now() - transition);
    }
    t.diagnostic(JSON.stringify({
      firstReadMs: Math.round(firstText),
      firstWithImageMs: Math.round(firstWithImage),
      largeMiB: (await stat(join(isolate.workspace, largeName))).size / 1024 ** 2,
      largeFirstWithImageMs: Math.round(largeFirst),
      chapterWithImage: summary(switches),
    }));
    await command(page, "Close Editor");

    if (publicBook) {
      await fileInQuickOpen(page, "Public sample.epub");
      reader = await readerFrame(page);
      await reader.frameLocator("#chapter").locator("body").waitFor();
      assert.ok((await reader.locator("#book-title").innerText()).trim());
      await command(page, "Close Editor");
    }
    await fileInQuickOpen(page, invalid);
    reader = await readerFrame(page);
    await reader.getByText("This file is damaged or is not a readable EPUB.").waitFor();
    await command(page, "Close Editor");
    await page.keyboard.press("Control+q").catch(() => {});
    await waitFor(() => page.isClosed(), "The original window is still open", 4000).catch(() => {});
    await session.stop();

    const restarted = await launch(isolate);
    const reopenedReader = await reopenFixture(restarted.page, first);
    const reopened = reopenedReader.frameLocator("#chapter");
    const restartAnchor = await reopened.locator("#para-29").evaluate((node) => node.getBoundingClientRect().top);
    assert.ok(Math.abs(restartAnchor - scrollAnchor) < 70, JSON.stringify({ scrollAnchor, restartAnchor }));
    const reopenBookmarks = reopenedReader.getByRole("button", { name: "Bookmarks", exact: true });
    if (await reopenBookmarks.getAttribute("aria-expanded") !== "true") await reopenBookmarks.click();
    const marks = reopenedReader.locator("#bookmarks-list");
    await marks.getByRole("button", { name: /Chapter 1.*段落 18/ }).click();
    assert.ok(Math.abs(await reopened.locator("#para-18").evaluate((node) => node.getBoundingClientRect().top)) < 65);
    await marks.getByRole("button", { name: /Remove bookmark.*段落 18/ }).click();
    await reopenedReader.getByText("Bookmark removed.", { exact: true }).waitFor();
    assert.equal(await marks.locator("li").count(), 0);
  },
);

test("VS Code lets the reader reopen EPUBs registered by a second default editor",
  { skip: !desktop, timeout: 50_000 }, async (t) => {
    const isolate = await profile(t);
    const competitor = join(dirname(isolate.user), "competing-extension");
    await mkdir(competitor);
    const filename = "Shared EPUB.epub";
    await writeFixture(join(isolate.workspace, filename));
    await writeFile(join(competitor, "package.json"), JSON.stringify({
      name: "competing-epub",
      version: "0.0.1",
      publisher: "spine-fixture",
      engines: { vscode: "^1.106.0" },
      main: "./extension.cjs",
      contributes: { customEditors: [{
        viewType: "spineFixture.competingEditor",
        displayName: "Competing EPUB Test Editor",
        selector: [{ filenamePattern: "*.epub" }],
        priority: "default",
      }] },
    }));
    await writeFile(join(competitor, "extension.cjs"), `
const vscode = require("vscode");
exports.activate = (context) => {
  context.subscriptions.push(vscode.window.registerCustomEditorProvider("spineFixture.competingEditor", {
    openCustomDocument: (uri) => ({ uri, dispose() {} }),
    resolveCustomEditor: (_, panel) => { panel.webview.html = "<h1>Competing EPUB Test Editor</h1>"; }
  }));
};
`);
    const settingsPath = join(isolate.user, "User", "settings.json");
    const originalSettings = JSON.parse(await readFile(settingsPath, "utf8"));
    await writeFile(settingsPath, JSON.stringify({
      ...originalSettings,
      "workbench.editorAssociations": { "*.epub": "spineFixture.competingEditor" },
    }));
    const { page } = await launch(isolate, ["--extensionDevelopmentPath=" + competitor]);
    await fileInQuickOpen(page, filename);
    const heading = "Competing EPUB Test Editor";
    await waitFor(async () => {
      for (const frame of page.frames()) {
        if (await frame.getByRole("heading", { name: heading }).count().catch(() => 0)) return true;
      }
    }, "VS Code did not select the configured competing editor");
    await command(page, "Reopen Editor With");
    const widget = page.locator(".quick-input-widget");
    await widget.getByText("Spine EPUB Reader", { exact: false }).first().click().catch(async (error) => {
      t.diagnostic(JSON.stringify({ picker: await widget.locator(".quick-input-list .monaco-list-row").allTextContents() }));
      throw error;
    });
    const reader = await readerFrame(page);
    assert.equal(await reader.frameLocator("#chapter").locator("#start").innerText(), "事务日志与恢复");

    await page.keyboard.press("Control+w");
    await page.locator(".explorer-folders-view").getByText(filename, { exact: true }).click({ button: "right" });
    // VS Code briefly suppresses mouse-up actions after showing a context menu.
    await page.getByRole("menuitem", { name: "Open with Spine EPUB Reader", exact: true }).click({ delay: 160 });
    const reopened = await readerFrame(page, "数据库读本");
    assert.equal(await reopened.frameLocator("#chapter").locator("#start").innerText(), "事务日志与恢复");
  },
);

const officePackage = process.env.OFFICE_VIEWER_VSIX;
const zovoPackage = process.env.ZOVO_VSIX;

test("Office Viewer and Spine coexist and read the same illustrated EPUB",
  { skip: !desktop || !officePackage, timeout: 80_000 }, async (t) => {
    const isolate = await profile(t);
    const installer = server ?? cli;
    const installerArgs = server ? ["--server-data-dir", join(dirname(isolate.user), "office-installer"),
      "--extensions-dir", isolate.extensions, "--telemetry-level", "off"] : isolate.args;
    await runCli(installer, [...installerArgs, "--install-extension", resolve(officePackage), "--force"], { timeout: 30_000 });

    const { stdout } = await runCli(cli, [...isolate.args, "--list-extensions", "--show-versions"]);
    const office = /cweijan\.vscode-office@([\d.]+)/.exec(stdout)?.[1];
    assert.ok(office);
    const settingsPath = join(isolate.user, "User", "settings.json");
    const original = JSON.parse(await readFile(settingsPath, "utf8"));
    await writeFile(settingsPath, JSON.stringify({
      ...original,
      "workbench.editorAssociations": { "*.epub": "cweijan.officeViewer" },
    }));
    const small = "Technical sample.epub";
    const large = "Illustrated reference.epub";
    await Promise.all([
      writeFixture(join(isolate.workspace, small), testEntries()),
      writeFixture(join(isolate.workspace, large), largeEntries(), { stored: true }),
    ]);
    const { page } = await launch(isolate);
    const officeViewer = () => waitFor(async () => {
      for (const frame of page.frames()) {
        if (await frame.locator(".epub-viewer").count().catch(() => 0)) return frame;
      }
    }, "Office Viewer's EPUB webview was not found");
    const officeContent = (reader, selector) => waitFor(async () => {
      for (const frame of reader.childFrames()) {
        if (await frame.locator(selector).count().catch(() => 0)) return frame;
      }
    }, "Office Viewer did not show " + selector);

    const smallStart = await fileInQuickOpen(page, small);
    let officeReader = await officeViewer();
    let officeText = await officeContent(officeReader, "#start");
    await officeText.locator("#local-image").evaluate((image) => image.decode());
    await officeReader.locator(".epub-loading").waitFor({ state: "hidden", timeout: 30_000 });
    const officeSmall = performance.now() - smallStart;
    assert.equal(await officeText.locator("#local-image").evaluate((image) => image.naturalWidth), 480);
    assert.equal(await officeText.locator("#wide-code").count(), 1);
    assert.equal(await officeText.locator("#wide-table").count(), 1);
    const officeStyle = await officeText.locator("#intro").evaluate((node) => getComputedStyle(node).fontStyle);

    await command(page, "Reopen Editor With");
    const widget = page.locator(".quick-input-widget");
    await widget.getByText("Spine EPUB Reader", { exact: false }).first().click();
    const spineReader = await readerFrame(page, "数据库读本");
    const spineText = spineReader.frameLocator("#chapter");
    await spineText.locator("#local-image").evaluate((image) => image.decode());
    const spineStyle = await spineText.locator("#intro").evaluate((node) => getComputedStyle(node).fontStyle);
    assert.equal(spineStyle, "italic");
    await command(page, "Close Editor");

    const largeStart = await fileInQuickOpen(page, large);
    officeReader = await officeViewer();
    officeText = await officeContent(officeReader, "h1#chapter");
    await officeText.locator("img").first().evaluate((image) => image.decode());
    const firstImageMs = performance.now() - largeStart;
    await officeReader.locator(".epub-loading").waitFor({ state: "hidden", timeout: 30_000 });
    t.diagnostic(JSON.stringify({
      officeViewer: office,
      smallFirstWithControlsMs: Math.round(officeSmall),
      largeFirstImageMs: Math.round(firstImageMs),
      largeFirstWithControlsMs: Math.round(performance.now() - largeStart),
      officeCaptionStyle: officeStyle,
      spineCaptionStyle: spineStyle,
    }));
  },
);

test("Zovo renders the first illustration in the benchmark EPUB",
  { skip: !desktop || !zovoPackage, timeout: 70_000 }, async (t) => {
    const isolate = await profile(t);
    await runCli(cli, [...isolate.args, "--install-extension", resolve(zovoPackage), "--force"], { timeout: 25_000 });
    const { stdout } = await runCli(cli, [...isolate.args, "--list-extensions", "--show-versions"]);
    const version = /zovo\.zovo-epub-reader@([\d.]+)/.exec(stdout)?.[1];
    assert.ok(version);
    const settings = join(isolate.user, "User", "settings.json");
    await writeFile(settings, JSON.stringify({
      ...JSON.parse(await readFile(settings, "utf8")),
      "workbench.editorAssociations": { "*.epub": "epubReader.book" },
    }));
    const filename = "Illustrated reference.epub";
    const file = join(isolate.workspace, filename);
    await writeFixture(file, largeEntries(), { stored: true });
    const { page } = await launch(isolate);
    const start = await fileInQuickOpen(page, filename);
    const chapter = await waitFor(async () => {
      for (const frame of page.frames()) {
        if (await frame.getByRole("heading", { name: "Chapter 1", exact: true }).count().catch(() => 0)) return frame;
      }
    }, "Zovo did not render the first EPUB chapter");
    const dimensions = await chapter.locator("img").first().evaluate(async (image) => {
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    });
    const firstWithImageMs = Math.round(performance.now() - start);
    assert.deepEqual(dimensions, [600, 600]);
    t.diagnostic(JSON.stringify({ zovo: version, bytes: (await stat(file)).size, firstWithImageMs }));
  },
);

const daisyDirectory = process.env.DAISY_BENCHMARK_BOOKS;
const daisyBooks = [
  ["DAISY Basic.epub", "Fundamental-Accessibility-Tests-Basic-Functionality-v2.0.0.epub"],
  ["DAISY Visual.epub", "Fundamental-Accessibility-Tests-Visual-Adjustments-v2.0.0.epub"],
  ["DAISY Mathematics.epub", "Accessibility-Tests-Mathematics-v1.1.1.epub"],
];

for (const reader of [
  { name: "Spine", viewType: "spine-epub.reader", available: true },
  { name: "Office Viewer", viewType: "cweijan.officeViewer", vsix: officePackage, available: Boolean(officePackage) },
  { name: "Zovo", viewType: "epubReader.book", vsix: zovoPackage, available: Boolean(zovoPackage) },
]) {
  test(`${reader.name} benchmarks the DAISY test book covers`,
    { skip: !desktop || !daisyDirectory || !reader.available, timeout: 120_000 }, async (t) => {
      const isolate = await profile(t);
      if (reader.vsix) {
        await runCli(cli, [...isolate.args, "--install-extension", resolve(reader.vsix), "--force"], { timeout: 25_000 });
      }
      const settings = join(isolate.user, "User", "settings.json");
      await writeFile(settings, JSON.stringify({
        ...JSON.parse(await readFile(settings, "utf8")),
        "workbench.editorAssociations": { "*.epub": reader.viewType },
      }));
      await Promise.all(daisyBooks.map(([name, source]) =>
        copyFile(join(daisyDirectory, source), join(isolate.workspace, name))));
      const { page } = await launch(isolate);
      const records = new Map(daisyBooks.map(([name]) => [name, []]));
      for (let repeat = 0; repeat < 5; repeat++) {
        for (let offset = 0; offset < daisyBooks.length; offset++) {
          const [name] = daisyBooks[(offset + repeat) % daisyBooks.length];
          const start = await fileInQuickOpen(page, name);
          const cover = await waitFor(async () => {
            for (const frame of page.frames()) {
              const image = frame.locator('img[alt^="Cover:"]').first();
              if (await image.count().catch(() => 0)) return image;
            }
          }, `${reader.name} did not display the cover of ${name}`, 10_000);
          const dimensions = await cover.evaluate(async (image) => {
            await image.decode();
            return [image.naturalWidth, image.naturalHeight];
          });
          const elapsed = performance.now() - start;
          assert.ok(dimensions[0] > 300 && dimensions[1] > 300, JSON.stringify(dimensions));
          records.get(name).push(elapsed);
          await command(page, "Close Editor");
          await waitFor(async () => !await page.locator(".tabs-container .tab").count(), "The EPUB editor stayed open");
        }
      }
      for (const [book, readings] of records) {
        t.diagnostic(JSON.stringify({ reader: reader.name, book, ...summary(readings), samplesMs: readings.map(Math.round) }));
      }
    },
  );
}

test("Installed VSIX reads a single 541-page scan chapter in a bounded window",
  { skip: !desktop, timeout: 120_000 }, async (t) => {
    const isolate = await profile(t);
    const name = "Scanned pages.epub";
    const file = join(isolate.workspace, name);
    const stress = process.env.SPINE_SCAN_STRESS === "1";
    await writeFixture(file, scanEntries(541, stress ? illustration(370, 496, 0) : undefined), { stored: stress });
    const { page } = await launch(isolate);
    const started = await fileInQuickOpen(page, name);
    const reader = await readerFrame(page);
    const text = reader.frameLocator("#chapter");
    await text.locator("#page-1 img[src]").evaluate((img) => img.decode());
    const firstMs = Math.round(performance.now() - started);
    await reader.locator("#jump-button").click();
    await reader.locator("#jump-number").fill("541");
    await reader.locator("#jump-number").press("Enter");
    const last = text.locator("#page-541 img[src]");
    await last.evaluate((img) => img.decode());
    assert.equal(await last.evaluate((img) => img.naturalWidth), 60);
    await reader.locator("#focus-button").click();
    await reader.locator("#leave-focus").waitFor();
    await page.keyboard.press("Escape");
    await reader.locator("#jump-button").waitFor();
    await reader.locator("#previous").click();
    await reader.locator("#progress").filter({ hasText: "Scan 540 / 541" }).waitFor();
    await reader.locator("#back").click();
    await reader.locator("#progress").filter({ hasText: "Scan 1 / 541" }).waitFor();
    assert.ok(await text.locator("img[src]").count() <= 5);
    if (stress) {
      const results = { decoded: 0, peak: 0 };
      for (let start = 0; start < 541; start += 20) {
        const chunk = await reader.evaluate(async (start) => {
          const body = document.getElementById("chapter").contentDocument.body;
          let decoded = 0, peak = 0;
          for (const button of Array.from(body.querySelectorAll("[data-spine-scan]")).slice(start, start + 20)) {
            button.scrollIntoView({ block: "start" });
            const img = button.querySelector("img");
            const began = performance.now();
            do {
              await new Promise((done) => setTimeout(done, 20));
              if (performance.now() - began > 4000) throw new Error("Slow scan " + button.dataset.spineScan);
            } while (!img.hasAttribute("src"));
            await img.decode();
            decoded++;
            peak = Math.max(peak, body.querySelectorAll("img[src]").length);
          }
          return { decoded, peak };
        }, start);
        results.decoded += chunk.decoded;
        results.peak = Math.max(results.peak, chunk.peak);
        if (results.decoded % 100 === 0) console.log("Scans decoded", results.decoded);
      }
      assert.equal(results.decoded, 541);
      assert.ok(results.peak <= 5);
      t.diagnostic(JSON.stringify({ bytes: (await stat(file)).size, firstMs, ...results }));
    }
  },
);

test("Installed reader copies a whole example and reopens an excerpt at the selected text",
  { skip: !desktop, timeout: 75_000 }, async (t) => {
    const isolate = await profile(t);
    const filename = "Examples.epub";
    const sample = "SELECT '章节', 42;";
    await writeFixture(join(isolate.workspace, filename), testEntries({
      extra: '<pre id="example"><code><span>SELECT</span> \'章节\', 42;</code></pre>',
    }));
    const session = await launch(isolate);
    await fileInQuickOpen(session.page, filename);
    const reader = await readerFrame(session.page);
    const text = reader.frameLocator("#chapter");
    await text.locator("#example").hover();
    await reader.getByRole("button", { name: "Copy entire block" }).click();
    await reader.getByText("Copied", { exact: true }).waitFor();
    await reader.locator("#search-button").click();
    const input = reader.locator("#search-input");
    await input.press("Control+v");
    await waitFor(async () => await input.inputValue() === sample, "Clipboard lost part of the example");
    await text.locator("#para-23").evaluate(p => {
      p.scrollIntoView({ block: "center" });
      const node = p.lastChild;
      getSelection().setBaseAndExtent(node, 1, node, 5);
    });
    await reader.getByRole("button", { name: "Save excerpt" }).click();
    await reader.getByText("Saved to bookmarks", { exact: true }).waitFor();
    await reader.locator("#next").click();
    await text.locator("#examples").waitFor();
    await reader.locator("#bookmarks-button").click();
    assert.equal(await reader.locator("#bookmarks-list .excerpt").innerText(), "事务日志");
    // Let VS Code flush its state database on a normal exit before starting the same profile.
    await command(session.page, "Close Editor");
    await Promise.all([session.page.waitForEvent("close"), session.page.keyboard.press("Control+q")]);
    await session.waitForExit();
    const { page } = await launch(isolate);
    const reopened = await reopenFixture(page, filename);
    const toggle = reopened.locator("#bookmarks-button");
    if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
    const excerpt = reopened.locator("#bookmarks-list .excerpt");
    assert.equal(await excerpt.innerText(), "事务日志");
    await excerpt.click();
    const selected = reopened.frameLocator("#chapter").locator("#para-23");
    assert.equal(await selected.evaluate(p => {
      const range = CSS.highlights.get("spine-excerpt")?.values().next().value;
      return p.contains(range?.startContainer) && range.toString() === "事务日志";
    }), true);
  },
);

test("Installed reader looks back across chapters, adjusts type in focus mode and returns to the selected word",
  { skip: !desktop, timeout: 60_000 }, async t => {
    const isolate = await profile(t);
    const filename = "Context.epub";
    const entries = testEntries({ extra: '<p>A journal can record a transaction before a page is written.</p>' });
    entries[paths.second] = entries[paths.second].replace("</body>", '<p id="origin">journal or journal?</p></body>');
    await writeFixture(join(isolate.workspace, filename), entries);
    const { page } = await launch(isolate);
    await fileInQuickOpen(page, filename);
    const reader = await readerFrame(page);
    const text = reader.frameLocator("#chapter");
    await text.locator("#start").waitFor();
    assert.ok(await reader.locator("#sidebar").isHidden());
    await reader.locator("#next").click();
    await text.locator("#origin").waitFor();
    await reader.locator("#focus-button").click();
    await reader.locator("#appearance-button").click();
    await reader.locator("#size-up").click();
    await reader.locator("#size-value").filter({ hasText: "105%" }).waitFor();
    await page.keyboard.press("Escape");
    await reader.locator("#appearance").waitFor({ state: "hidden" });
    await reader.locator("#leave-focus").waitFor();
    await text.locator("#origin").evaluate(p => getSelection().setBaseAndExtent(p.firstChild, 11, p.firstChild, 18));
    await reader.locator("#look-back").click();
    await reader.locator("#context-passage mark").waitFor();
    assert.match(await reader.locator("#context-passage").innerText(), /journal can record/);
    assert.ok(await text.locator("#origin").isVisible());
    await reader.locator("#context-open").click();
    await text.locator("#start").waitFor();
    await reader.locator("#return-to-text").click();
    assert.equal(await text.locator("#origin").evaluate(() =>
      CSS.highlights.get("spine-excerpt")?.values().next().value.startOffset), 11);
    await reader.locator("#leave-focus").waitFor();
  }
);

const w3cDirectory = process.env.W3C_EPUB_CASES;
const w3cReaders = [
  ["Spine " + manifest.version, "spine-epub.reader"],
  ["Office Viewer 4.2.3", "cweijan.officeViewer", process.env.OFFICE_VIEWER_VSIX],
  ["Zovo 0.2.7", "epubReader.book", process.env.ZOVO_VSIX],
];
const w3cChecks = [
  ["cnt-mathml-support", "math msup"],
  ["cnt-svg-embedded", "svg path"],
  ["cnt-css-fonts_woff2", "li.font-woff2"],
  ["pub-data-urls_browsing-context", "img"],
];
for (const [name, viewType, packagePath] of w3cReaders) {
  test(name + " renders selected W3C EPUB tests", {
    skip: !desktop || !w3cDirectory || (viewType !== "spine-epub.reader" && !packagePath), timeout: 100_000,
  }, async (t) => {
    const isolate = await profile(t);
    if (packagePath) {
      await runCli(cli, [...isolate.args, "--install-extension", resolve(packagePath), "--force"], { timeout: 25_000 });
    }
    const settings = join(isolate.user, "User", "settings.json");
    await writeFile(settings, JSON.stringify({
      ...JSON.parse(await readFile(settings, "utf8")),
      "workbench.editorAssociations": { "*.epub": viewType },
    }));
    for (const [caseId] of w3cChecks) {
      const filename = caseId + ".epub";
      await copyFile(resolve(w3cDirectory, filename), join(isolate.workspace, filename));
    }
    const { page } = await launch(isolate);
    for (const [caseId, selector] of w3cChecks) {
      await fileInQuickOpen(page, caseId + ".epub");
      const frame = await waitFor(async () => {
        for (const frame of page.frames()) {
          if (await frame.getByText(/test passes if/i).count().catch(() => 0)) return frame;
        }
      }, name + " did not open W3C case " + caseId, 7000).catch(() => null);
      let value = null;
      if (frame) {
        const element = frame.locator(selector).first();
        if (await element.count()) {
          value = await element.evaluate(async (node, id) => {
            if (id.includes("woff2")) {
              await document.fonts.ready;
              const loaded = [...document.fonts].some((font) => /Macondo/i.test(font.family) && font.status === "loaded");
              return loaded && /Macondo/i.test(getComputedStyle(node).fontFamily);
            }
            if (node.tagName === "IMG") {
              await node.decode().catch(() => {});
              return node.naturalWidth > 0 && node.naturalHeight > 0;
            }
            const r = node.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          }, caseId);
        } else value = false;
      }
      t.diagnostic(JSON.stringify({ reader: name, case: caseId, opened: Boolean(frame), observed: value }));
      assert.ok(frame, name + " failed to open " + caseId);
      if (viewType === "spine-epub.reader") assert.equal(value, true, caseId);
      await command(page, "Close Editor");
    }
  });
}

test("Installed offline narration synthesizes on the extension host and follows paragraphs",
  { skip: !desktop || !process.env.SPINE_VOICE_PACK, timeout: 90_000 }, async t => {
    const isolate = await profile(t);
    const platform = (process.platform === "win32" ? "win" : process.platform) + "-" + process.arch;
    const storage = join(isolate.user, "User", "globalStorage", manifest.publisher + "." + manifest.name);
    await mkdir(storage, { recursive: true });
    await symlink(resolve(process.env.SPINE_VOICE_PACK), join(storage, "kokoro-multi-lang-v1_1-2.0.4-" + platform), "dir");
    const filename = "Narration.epub";
    await writeFixture(join(isolate.workspace, filename));
    const { page } = await launch(isolate);
    await fileInQuickOpen(page, filename);
    const reader = await readerFrame(page);
    const text = reader.frameLocator("#chapter");
    await text.locator("#start").waitFor();
    const started = performance.now();
    await reader.locator("#listen-button").click();
    await reader.waitForFunction(() => document.querySelector("#listen-status").textContent !== "Preparing audio…");
    assert.equal(await reader.locator("#listen-status").textContent(), "Reading");
    t.diagnostic("First audio after click " + Math.round(performance.now() - started) + " ms");
    await text.locator("[data-spine-speaking]").waitFor();
    await reader.locator("#listen-pause").click();
    assert.equal(await reader.locator("#listen-status").textContent(), "Paused");
    const initial = await text.locator("[data-spine-speaking]").innerText();
    await reader.locator("#listen-pause").click();
    await waitFor(async () => {
      const current = await text.locator("[data-spine-speaking]").allInnerTexts();
      return current.length && current[0] !== initial;
    }, "The next paragraph was never spoken");
    await reader.locator("#listen-stop").click();
    assert.equal(await text.locator("[data-spine-speaking]").count(), 0);
    assert.equal(await reader.locator("#listening").isVisible(), false);
  });
