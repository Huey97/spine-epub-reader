import { stat } from "node:fs/promises";
import type { Readable } from "node:stream";
import { crc32 } from "node:zlib";
import { fromBuffer, open, type Entry, type ZipFile } from "yauzl";
import { BookError } from "../model";

export const MiB = 1024 * 1024;
export const maxFileSize = 160 * MiB;
const maxExpandedSize = 1024 * MiB;
const maxEntries = 20_000;
const options = { lazyEntries: true, autoClose: false, strictFileNames: true, validateEntrySizes: true };

type ArchiveSource = string | Uint8Array;

export class Archive {
  private readonly entries = new Map<string, Entry>();
  private readonly streams = new Set<Readable>();
  private failure: unknown;
  private closed = false;

  private constructor(private readonly zip: ZipFile) {
    zip.on("error", (error) => { this.failure = error; });
  }

  static async open(source: ArchiveSource): Promise<Archive> {
    if (typeof source === "string") {
      let size: number;
      try {
        const info = await stat(source);
        if (!info.isFile()) throw new BookError("readFile");
        size = info.size;
      } catch (cause) {
        throw new BookError("readFile", { cause });
      }
      if (size > maxFileSize) throw new BookError("archiveLimit");
    } else if (source.byteLength > maxFileSize) {
      throw new BookError("archiveLimit");
    }

    const zip = await new Promise<ZipFile>((resolve, reject) => {
      const callback = (error: Error | null, value: ZipFile) => {
        if (error) {
          const code = (error as NodeJS.ErrnoException).code;
          reject(new BookError(code === "ENOENT" || code === "EACCES" ? "readFile" : "invalidBook", { cause: error }));
        } else {
          resolve(value);
        }
      };
      if (typeof source === "string") open(source, options, callback);
      else fromBuffer(Buffer.from(source.buffer, source.byteOffset, source.byteLength), options, callback);
    });

    const archive = new Archive(zip);
    try {
      if (zip.entryCount > maxEntries || (zip as ZipFile & { fileSize: number }).fileSize > maxFileSize) {
        throw new BookError("archiveLimit");
      }
      await archive.index();
      return archive;
    } catch (cause) {
      archive.close();
      throw cause instanceof BookError ? cause : new BookError("invalidBook", { cause });
    }
  }

  private index(): Promise<void> {
    return new Promise((resolve, reject) => {
      let expandedSize = 0;
      const fail = (error: unknown) => { cleanup(); reject(error); };
      const end = () => { cleanup(); resolve(); };
      const cleanup = () => {
        this.zip.off("entry", entry);
        this.zip.off("error", fail);
        this.zip.off("end", end);
      };
      const entry = (item: Entry) => {
        if (item.isEncrypted()) {
          fail(new BookError("encrypted"));
          return;
        }
        expandedSize += item.uncompressedSize;
        if (expandedSize > maxExpandedSize) {
          fail(new BookError("archiveLimit"));
          return;
        }
        const path = item.fileName;
        if (!path.endsWith("/")) {
          if (path.length > 4096 || /[\u0000-\u001f\u007f]/.test(path) ||
              path.split("/").some((part) => !part || part === "." || part === "..") || this.entries.has(path)) {
            fail(new BookError("invalidBook"));
            return;
          }
          this.entries.set(path, item);
        }
        this.zip.readEntry();
      };
      this.zip.on("error", fail);
      this.zip.on("entry", entry);
      this.zip.once("end", end);
      this.zip.readEntry();
    });
  }

  size(path: string): number | undefined {
    return this.entries.get(path)?.uncompressedSize;
  }

  async read(path: string, limit: number, signal?: AbortSignal): Promise<Buffer> {
    const entry = this.entries.get(path);
    if (!entry) throw new BookError("invalidBook");
    if (entry.uncompressedSize > limit) throw new BookError("archiveLimit");
    let stream: Readable | undefined;
    const cancel = () => stream?.destroy();
    try {
      signal?.throwIfAborted();
      if (this.failure) throw this.failure;
      const data = Buffer.allocUnsafeSlow(entry.uncompressedSize);
      stream = await new Promise<Readable>((resolve, reject) => {
        this.zip.openReadStream(entry, (error, opened) => {
          if (error) reject(error);
          else resolve(opened);
        });
      });
      if (this.closed) throw new BookError("invalidBook");
      signal?.throwIfAborted();
      this.streams.add(stream);
      signal?.addEventListener("abort", cancel, { once: true });
      let offset = 0;
      for await (const chunk of stream) {
        const buffer = chunk as Buffer;
        if (offset + buffer.length > data.length) throw new BookError("invalidBook");
        buffer.copy(data, offset);
        offset += buffer.length;
      }
      if (offset !== data.length || crc32(data) !== entry.crc32) throw new BookError("invalidBook");
      return data;
    } catch (cause) {
      throw cause instanceof BookError ? cause : new BookError("invalidBook", { cause });
    } finally {
      signal?.removeEventListener("abort", cancel);
      if (stream) {
        this.streams.delete(stream);
        stream.destroy();
      }
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    for (const stream of this.streams) stream.destroy();
    this.streams.clear();
    this.zip.close();
    this.entries.clear();
  }
}

export function decodeText(bytes: Uint8Array): string {
  const utf16be = bytes[0] === 0xfe && bytes[1] === 0xff || bytes[0] === 0 && bytes[1] === 60;
  const utf16le = bytes[0] === 0xff && bytes[1] === 0xfe || bytes[0] === 60 && bytes[1] === 0;
  try {
    return new TextDecoder(utf16be ? "utf-16be" : utf16le ? "utf-16le" : "utf-8", { fatal: true }).decode(bytes);
  } catch (cause) {
    throw new BookError("invalidBook", { cause });
  }
}
