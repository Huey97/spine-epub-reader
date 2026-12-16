import * as vscode from "vscode";
import { fork, execFile, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { promisify } from "node:util";
import type { FromReader, ToReader } from "./model";

const version = "2.0.4";
const model = "kokoro-multi-lang-v1_1";
const modelDigest = "b78e1ac42b852e839cceaafbe88f66806bf5860992d1d7b9a3f2ad1198427aed";
const platform = (process.platform === "win32" ? "win" : process.platform) + "-" + process.arch;
const runtimes: Record<string, string> = {
  "darwin-arm64": "s4NckU2HXB+cdWVELMnSGcTEzPUXB4lHGipESIuCWnUdsLWE68YmGuxczykgaWqci5uHFp2Szd19YRcjsSAv4Q==",
  "darwin-x64": "5xy7EAeHETMxumpvH9XVNCu6ObK9SuSdqgYUoU73Ov3POAh7VM0axUGjPrfenRrdfkoomcs2jaTg48NvHama1Q==",
  "linux-arm64": "iou2bxfwlEhQ+mx5D44dBL3RtpkZGdPmpFUrNEy2wORZRVJHZKSI4o+GyafWw/IkCpRF9eCGGZtFM0K1Nx6eMA==",
  "linux-x64": "jN2ZD8zg7WNLJtE9+qBytyQ6okyppEEfnjOZYE2dRQL1fLlfCwpA94y2W1RoF99dI6KxYHanvWILIqs0jsRSBQ==",
  "win-arm64": "kYLuNMj2Gl+smZhqwrxeVa1t+TyM4Q/flcQ05aAWgt9xZp82augzRZCOozrROZ+Ez/z4teI1d92KmNp5tB/lww==",
  "win-x64": "Lf1A2KpglbuiGpGDZYmZmsCmo52VzpKJD/3UU2ZGbva1vx2SdrOy6regSTJEJ5+qLS+eyJTYZ6O78gwWNFPR3g==",
};

type Speech = Extract<FromReader, { type: "speak" }>;
type Response = Extract<ToReader, { type: "speech" }>;
let installation: Promise<boolean> | undefined;

// Only fixed, versioned, digest-pinned assets. No URL, path or executable
// can be supplied by a workspace, a book or a webview message.
async function stageArchive(folder: string | undefined, url: string, destination: string, digest: string,
  limit: number, signal: AbortSignal, progress: (bytes: number) => void): Promise<void> {
  const source = async () => {
    if (folder) return createReadStream(join(folder, url.split("/").at(-1)!), { signal });
    const response = await fetch(url, { signal });
    if (!response.ok || !response.body || !response.url.startsWith("https:")) throw new Error("Voice download failed");
    return Readable.fromWeb(response.body as import("node:stream/web").ReadableStream<Uint8Array>);
  };
  const hash = createHash(digest === modelDigest ? "sha256" : "sha512");
  async function* chunks() {
    let size = 0;
    for await (const value of await source()) {
      size += value.length;
      if (size > limit) throw new Error("Unexpected voice pack size");
      hash.update(value);
      progress(value.length);
      yield value;
    }
  }
  // Always verify the private copy that tar will extract, including offline installs.
  await pipeline(chunks(), createWriteStream(destination, { flags: "wx" }), { signal });
  if (hash.digest(digest === modelDigest ? "hex" : "base64") !== digest) throw new Error("Voice pack verification failed");
}

async function install(parent: string, destination: string): Promise<boolean> {
  const zh = vscode.env.language.toLowerCase().startsWith("zh");
  const action = zh ? "下载并安装" : "Download and install";
  const local = zh ? "从文件夹安装…" : "Install from folder…";
  const answer = await vscode.window.showInformationMessage(zh ?
    "安装中英文离线语音包？" : "Install offline Chinese and English voices?", {
    modal: true,
    detail: zh ? "从 GitHub 下载 Kokoro 模型，从 npm 下载 sherpa-onnx 原生运行库（共约 360 MiB），或选择包含这两个压缩包的文件夹。安装在当前扩展宿主，使用 SSH 时位于远程主机。朗读内容不会发送到语音服务。" :
      "Download Kokoro from GitHub and the native sherpa-onnx runtime from npm (about 360 MiB), or choose a folder with both archives. They run on the extension host (the remote computer over SSH). No text goes to a speech service.",
  }, action, local);
  let folder: string | undefined;
  if (answer === local) {
    const selected = await vscode.window.showOpenDialog({
      canSelectFiles: false, canSelectFolders: true, canSelectMany: false,
      title: zh ? "选择包含两个语音压缩包的文件夹" : "Choose the folder with both voice archives",
    });
    if (!selected?.length || selected[0]!.scheme !== "file") return false;
    folder = selected[0]!.fsPath;
  } else if (answer !== action) return false;
  return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification,
    title: zh ? "安装离线语音" : "Installing offline voices", cancellable: true },
    async (progress, token) => {
      const controller = new AbortController();
      await mkdir(parent, { recursive: true });
      const temp = await mkdtemp(join(parent, "voice-install-"));
      const cancel = token.onCancellationRequested(() => controller.abort());
      const data = join(temp, model);
      const runtime = "sherpa-onnx-" + platform;
      const tar = process.platform === "win32" ? join(process.env.SystemRoot!, "System32", "tar.exe") : "/usr/bin/tar";
      let received = 0, reported = 0;
      const report = (bytes: number) => {
        received += bytes;
        const mib = Math.floor(received / 1048576);
        if (mib > reported) {
          reported = mib;
          progress.report({ message: mib + " MiB" });
        }
      };
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30 * 60_000)]);
        const pack = join(temp, "voice.tar.bz2");
        const binary = join(temp, "runtime.tgz");
        await stageArchive(folder, "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/" + model + ".tar.bz2",
          pack, modelDigest, 364855331, signal, report);
        await stageArchive(folder, "https://registry.npmjs.org/" + runtime + "/-/" + runtime + "-" + version + ".tgz",
          binary, runtimes[platform]!, 32 * 1048576, signal, report);
        progress.report({ message: zh ? "正在解压…" : "Unpacking…" });
        await promisify(execFile)(tar, ["-xf", pack, "-C", temp], { signal });
        await mkdir(join(data, "runtime"));
        await promisify(execFile)(tar, ["-xf", binary, "-C", join(data, "runtime"), "--strip-components=1"], { signal });
        signal.throwIfAborted();
        await rename(data, destination);
        return true;
      } catch (error) {
        if (controller.signal.aborted) return false;
        throw error;
      } finally {
        cancel.dispose();
        await rm(temp, { force: true, recursive: true });
      }
    });
}

/** An isolated process per listening editor. It holds one model, one request
 * and no audio history. Ordinary reading never starts the process. */
export class Voice {
  private worker?: ChildProcess;
  private timer?: ReturnType<typeof setTimeout>;
  private generation = 0;
  private pending = false;

  constructor(private readonly context: vscode.ExtensionContext) {}

  stop(): void {
    ++this.generation;
    this.pending = false;
    clearTimeout(this.timer);
    this.worker?.kill();
    this.worker = undefined;
  }

  async speak(message: Speech, reply: (response: Response) => void): Promise<void> {
    const { id, text, speaker, speed } = message;
    if (!Number.isSafeInteger(id) || typeof text !== "string" || !text.trim() || text.length > 320 ||
        ![0, 2, 29, 67].includes(speaker) ||
        !Number.isFinite(speed) || speed < .75 || speed > 1.5) return;
    if (this.pending) this.stop();
    this.pending = true;
    const generation = ++this.generation;
    const respond = (result: Omit<Response, "id" | "type">) => {
      if (generation !== this.generation) return;
      this.pending = false;
      reply({ type: "speech", id, ...result });
    };
    if (!runtimes[platform]) return respond({ error: "unavailable" });
    try {
      const parent = this.context.globalStorageUri.fsPath;
      const dir = join(parent, model + "-" + version + "-" + platform);
      if (!this.worker) {
        const present = await access(join(dir, "runtime", "sherpa-onnx.node")).then(() => true, () => false);
        if (generation !== this.generation) return;
        if (!present) {
          installation ??= install(parent, dir).finally(() => { installation = undefined; });
          if (!await installation) return respond({ error: "cancelled" });
          if (generation !== this.generation) return;
        }
      }
      const runtime = join(dir, "runtime");
      const pathKey = process.platform === "darwin" ? "DYLD_LIBRARY_PATH" : process.platform === "win32" ? "PATH" : "LD_LIBRARY_PATH";
      if (!this.worker?.connected) this.worker = fork(join(this.context.extensionPath, "dist", "voice-worker.cjs"), [], {
        cwd: dir, serialization: "advanced", stdio: "ignore", execArgv: [],
        env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", [pathKey]: [runtime, process.env[pathKey]].filter(Boolean).join(delimiter) },
      });
      const child = this.worker;
      clearTimeout(this.timer);
      const failed = () => {
        if (child !== this.worker) return;
        this.worker = undefined;
        child.kill();
        clearTimeout(this.timer);
        respond({ error: "failed" });
      };
      child.once("exit", failed);
      child.once("error", failed);
      child.once("message", data => {
        child.off("exit", failed);
        child.off("error", failed);
        if (generation !== this.generation) return;
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.stop(), 45_000);
        if (data instanceof Uint8Array && data.byteLength && data.byteLength <= 3600000) respond({ pcm: data });
        else respond({ error: "failed" });
      });
      this.timer = setTimeout(failed, 60000);
      child.send({ text, speaker, speed });
    } catch {
      if (generation !== this.generation) return;
      respond({ error: "failed" });
      this.stop();
    }
  }
}
