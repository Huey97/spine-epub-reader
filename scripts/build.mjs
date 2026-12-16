import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
const common = { bundle: true, minify: true, legalComments: "none", metafile: true };
const [extension, reader] = await Promise.all([
  build({
    ...common,
    entryPoints: ["src/extension.ts"],
    outfile: "dist/extension.cjs",
    platform: "node",
    target: "node22",
    external: ["vscode"],
  }),
  build({
    ...common,
    entryPoints: ["src/webview/reader.ts"],
    outfile: "dist/reader.js",
    platform: "browser",
    target: "chrome132",
  }),
  build({
    ...common,
    entryPoints: ["src/voice-worker.ts"],
    outfile: "dist/voice-worker.cjs",
    platform: "node",
    target: "node22",
  }),
  build({
    ...common,
    entryPoints: ["src/epub/index.ts", "src/webview/html.ts", "src/model.ts"],
    outdir: "dist/test",
    platform: "node",
    format: "esm",
    target: "node22",
    minify: false,
    outExtension: { ".js": ".mjs" },
    banner: { js: 'import { createRequire as spineCreateRequire } from "node:module"; const require = spineCreateRequire(import.meta.url);' },
  }),
]);

const runtimeInputs = [extension, reader].flatMap(({ metafile }) => Object.keys(metafile.inputs));
const packages = new Set(
  runtimeInputs.flatMap((input) => {
    const match = /^node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(input);
    return match ? [match[1]] : [];
  }),
);
const notices = ["# Third-party notices", "", "The extension bundles the following packages.", ""];
for (const name of [...packages].sort()) {
  const root = join("node_modules", name);
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  let license;
  for (const filename of ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENCE"]) {
    license = await readFile(join(root, filename), "utf8").catch(() => undefined);
    if (license) break;
  }
  if (!license) throw new Error(`Cannot locate license for ${name}`);
  notices.push(`## ${name} ${manifest.version}`, "", '~~~text', license.trim(), '~~~', "");
}
await mkdir("dist", { recursive: true });
await writeFile("THIRD_PARTY_NOTICES.md", notices.join("\n"));
