import { type Chapter } from "../model";
import { Archive, MiB } from "./archive";
import type { Publication } from "./package";
import { resolveReference } from "./paths";

const maxAssets = 512;
const maxAssetBytes = 20 * MiB;
const maxAsset = 12 * MiB;
const imageExtension = new Map([
  ["png", "image/png"], ["jpg", "image/jpeg"], ["jpeg", "image/jpeg"], ["gif", "image/gif"], ["webp", "image/webp"],
  ["svg", "image/svg+xml"], ["avif", "image/avif"], ["bmp", "image/bmp"],
]);

export class ChapterAssets {
  readonly assets: Chapter["assets"] = [];
  private readonly paths = new Map<string, string | undefined>();
  private total = 0;

  constructor(private readonly archive: Archive, private readonly book: Publication) {}

  async url(base: string, reference: string, imageOnly = false): Promise<string | undefined> {
    const href = reference.trim();
    if (/^data:/i.test(href)) {
      const data = /^data:(image\/(?:png|jpe?g|gif|webp|svg\+xml|avif|bmp));base64,([a-z0-9+/=\s]+)$/i.exec(href);
      if (!data || data[2]!.length > maxAsset * 1.4) return;
      return this.store(data[1]!.toLowerCase(), Buffer.from(data[2]!, "base64"));
    }

    const target = href ? resolveReference(base, href) : undefined;
    if (!target) return;
    const extension = target.path.split(".").at(-1)?.toLowerCase() ?? "";
    const image = this.book.images.get(target.path) ?? imageExtension.get(extension);
    const mime = image ?? (imageOnly ? undefined : this.book.fonts.get(target.path));
    if (!mime) return;

    if (!this.paths.has(target.path)) {
      const size = this.archive.size(target.path);
      let url: string | undefined;
      if (size !== undefined && size <= maxAsset && this.total + size <= maxAssetBytes && this.assets.length < maxAssets) {
        try {
          const bytes = await this.archive.read(target.path, maxAsset);
          const obfuscation = this.book.encoding.get(target.path);
          if (obfuscation) {
            for (let i = 0; i < Math.min(bytes.length, obfuscation.length); i++) {
              bytes[i] = bytes[i]! ^ obfuscation.key[i % obfuscation.key.length]!;
            }
          }
          url = this.store(mime, bytes);
        } catch {
          // A missing or corrupt illustration should not hide the chapter text.
        }
      }
      this.paths.set(target.path, url);
    }

    const url = this.paths.get(target.path);
    return url && target.fragment ? url + "#" + encodeURIComponent(target.fragment) : url;
  }

  private store(mime: string, bytes: Uint8Array): string | undefined {
    if (bytes.byteLength > maxAsset || this.assets.length >= maxAssets || this.total + bytes.byteLength > maxAssetBytes) return;
    const index = this.assets.length;
    // Node Buffers have a JSON representation that VS Code does not transfer as a typed array.
    const transferable = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.assets.push({ mime, bytes: transferable });
    this.total += bytes.byteLength;
    return "spine-book-asset:" + index + ";";
  }
}
