import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { crc32, deflateSync } from "node:zlib";
import { ZipFile } from "yazl";

export const paths = {
  first: "OPS/Text/第一章.xhtml",
  second: "OPS/Text/chapter 2.xhtml",
  fixed: "OPS/Text/fixed.xhtml",
  svg: "OPS/Art/page.svg",
  notes: "OPS/Text/notes.xhtml",
};

export const pg = "事务日志经过检查点以后，数据文件具备可重复验证的一致性。";

const container = '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';

export function xhtml(body, head = "") {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="zh-CN">
<head><title>Book chapter</title>${head}</head><body>${body}</body></html>`;
}

function pngPart(name, bytes) {
  const type = Buffer.from(name);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(bytes.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([type, bytes])));
  return Buffer.concat([length, type, bytes, checksum]);
}

export function illustration(width = 480, height = 96, level = 6, transparent = false) {
  const channels = transparent ? 4 : 3;
  const stride = width * channels + 1;
  const rows = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const position = y * stride + 1 + x * channels;
      const line = y > 46 && y < 51;
      const marker = [42, 160, 278, 396].some((v) => (v - x) ** 2 + (49 - y) ** 2 < 12 ** 2);
      if (transparent) {
        const shade = marker ? 0 : 255;
        rows.set([shade, shade, shade, marker || line ? 255 : 0], position);
      } else {
        const colors = marker ? [44, 112, 100] : line ? [118, 158, 147] : [218, 234, 226];
        rows.set(colors, position);
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = transparent ? 6 : 2;
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    pngPart("IHDR", header),
    pngPart("IDAT", deflateSync(rows, { level })),
    pngPart("IEND", Buffer.alloc(0)),
  ]);
}

export function testEntries(options = {}) {
  const version = options.epub2 ? "2.0" : "3.0";
  const bookTitle = options.title ?? "数据库读本";
  const rtl = options.rtl ? 'page-progression-direction="rtl"' : "";
  const includeToc = !options.noToc;
  const book = `<package xmlns="http://www.idpf.org/2007/opf" version="${version}" unique-identifier="isbn">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${bookTitle}</dc:title><dc:creator>Spine Test Library</dc:creator>
    <dc:language>zh-CN</dc:language><dc:identifier id="isbn">urn:uuid:cadb1772-2467-48c3-924d-ad712887116c</dc:identifier>
  </metadata>
  <manifest>
    <item id="first" href="Text/%E7%AC%AC%E4%B8%80%E7%AB%A0.xhtml" media-type="application/xhtml+xml"/>
    <item id="second" href="Text/chapter%202.xhtml" media-type="application/xhtml+xml"/>
    <item id="fixed" href="Text/fixed.xhtml" media-type="application/xhtml+xml"/>
    <item id="svg" href="Art/page.svg" media-type="image/svg+xml"/>
    <item id="notes" href="Text/notes.xhtml" media-type="application/xhtml+xml"/>
    <item id="pic" href="Art/事务日志.png" media-type="image/png"/>
    <item id="css" href="Styles/main.css" media-type="text/css"/>
    <item id="font" href="Fonts/fixture.woff2" media-type="font/woff2"/>
    ${!includeToc ? "" : options.epub2 ? '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>' :
      '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'}
  </manifest>
  <spine ${options.epub2 && includeToc ? 'toc="ncx"' : ""} ${rtl}>
    <itemref idref="first"/><itemref idref="second"/><itemref idref="fixed" properties="rendition:layout-pre-paginated"/>
    <itemref idref="svg"/><itemref idref="notes" linear="no"/>
  </spine>
</package>`;
  const paragraphs = Array.from({ length: 46 }, (_, i) =>
    `<p id="para-${i + 1}"><b>段落 ${i + 1}。</b> ${pg} 当读者调整字号或窗口大小时，阅读位置应该稳定在当前段落。${i === 28 ? " 带有唯一定位词的段落。" : ""}</p>`).join("");
  const header = '<link rel="stylesheet" href="../Styles/main.css"/><style>.caption { font-style: italic }</style>';
  const first = xhtml(`<h1 id="start">事务日志与恢复</h1>
<p class="caption" id="intro" style="color: #262123">这组笔记记录写前日志的工作方式。<a href="notes.xhtml#wal-note" epub:type="noteref">术语脚注</a></p>
<figure><img id="local-image" src="../Art/事务日志.png" alt="写入与检查点的示意图"/><figcaption>图 1　日志写入与检查点</figcaption></figure>
<pre id="wide-code"><code>CREATE INDEX transaction_log_lookup ON transaction_log (transaction_identifier, checkpoint_sequence_number, persisted_transaction_snapshot_identifier);</code></pre>
<table id="wide-table"><thead><tr><th>Parameter</th><th>Behavior</th><th>Invariants</th></tr></thead><tbody><tr>
<td>checkpoint_sequence_number</td><td>Write-ahead log</td><td>redo_lsn_consistency_boundary_super_long_name</td></tr></tbody></table>
<p><ruby>一致性<rt>yí zhì xìng</rt></ruby> · <math xmlns="http://www.w3.org/1998/Math/MathML"><msup><mi>n</mi><mn>2</mn></msup></math></p>
${paragraphs}
<p><a href="chapter%202.xhtml#examples">继续阅读第二章</a></p>${options.extra ?? ""}`, header);
  const entries = {
    "mimetype": "application/epub+zip",
    "META-INF/container.xml": container,
    "OPS/book.opf": book,
    [paths.first]: first,
    [paths.second]: xhtml('<h1>从 WAL 到恢复</h1><p>先写入日志，再修改数据页。</p><h2 id="examples">恢复示例</h2><p>比较 <code>redo</code> 记录和检查点。</p>', header),
    [paths.fixed]: xhtml('<h1 id="fixed-heading" style="position:absolute;left:64px;top:80px">固定版式</h1>', '<meta name="viewport" content="width=640,height=480"/>'),
    [paths.svg]: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300"><rect width="420" height="300" fill="#d2e5df"/><text x="32" y="95">SVG page</text></svg>',
    [paths.notes]: xhtml('<aside id="wal-note" epub:type="footnote" hidden><h2>术语</h2><p>Write-ahead logging 的缩写是 WAL。</p>' +
      '<a href="第一章.xhtml#intro">返回正文</a></aside><aside id="second-note" role="doc-footnote"><p>Another footnote.</p></aside>'),
    "OPS/Styles/main.css": '@import "colors.css" screen; body {font-family: Georgia, serif; line-height: 1.8} .caption { letter-spacing: .02em; } .background { background-image: url("../Art/事务日志.png") }',
    "OPS/Styles/colors.css": '.caption { color: #322724; }',
    "OPS/Art/事务日志.png": illustration(),
  };
  if (includeToc) {
    entries["OPS/nav.xhtml"] = xhtml('<nav epub:type="toc"><ol><li><a href="Text/第一章.xhtml#start">事务日志</a>' +
      '<ol><li><a href="Text/第一章.xhtml#para-18">日志细节</a></li></ol></li>' +
      '<li><a href="Text/chapter%202.xhtml#examples">恢复示例</a></li><li><a href="Text/fixed.xhtml">固定版式</a></li></ol></nav>');
    entries["OPS/toc.ncx"] = '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap><navPoint id="chapter">' +
      '<navLabel><text>事务日志</text></navLabel><content src="Text/第一章.xhtml#start"/>' +
      '<navPoint id="detail"><navLabel><text>日志细节</text></navLabel><content src="Text/第一章.xhtml#para-18"/></navPoint></navPoint></navMap></ncx>';
  }
  if (options.encryption) {
    const algorithm = options.encryption;
    const target = options.encryption === "http://www.idpf.org/2008/embedding" ? "OPS/Fonts/fixture.woff2" : paths.first;
    entries["META-INF/encryption.xml"] = `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
      <EncryptedData xmlns="http://www.w3.org/2001/04/xmlenc#"><EncryptionMethod Algorithm="${algorithm}"/>
      <CipherData><CipherReference URI="${target}"/></CipherData></EncryptedData></encryption>`;
    if (target.endsWith(".woff2")) {
      const bytes = Buffer.from("wOF2test-font-payload");
      const key = createHash("sha1").update("urn:uuid:cadb1772-2467-48c3-924d-ad712887116c").digest();
      for (let i = 0; i < bytes.length; i++) bytes[i] ^= key[i % key.length];
      entries[target] = bytes;
      entries["OPS/Styles/colors.css"] += '@font-face { font-family: Fixture; src: url("../Fonts/fixture.woff2") format("woff2"); }';
    }
  }
  return entries;
}

export function repeatedSpineEntries(options = {}) {
  const entries = testEntries({ ...options, extra: '<p><a href="#para-18">Jump to first occurrence</a></p>' });
  entries["OPS/book.opf"] = entries["OPS/book.opf"].replace('<itemref idref="second"/>',
    '<itemref idref="second"/><itemref idref="first"/>');
  return entries;
}

export function fixtureZip(entries, { stored = false } = {}) {
  const zip = new ZipFile();
  for (const [name, bytes] of Object.entries(entries)) {
    zip.addBuffer(Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes), name, { compress: !stored && name !== "mimetype" });
  }
  zip.end();
  return zip.outputStream;
}

export async function fixtureBytes(entries = testEntries()) {
  const chunks = [];
  for await (const chunk of fixtureZip(entries)) chunks.push(chunk);
  return Buffer.concat(chunks);
}

export async function writeFixture(filename, entries = testEntries(), options) {
  await pipeline(fixtureZip(entries, options), createWriteStream(filename));
}

export function largeEntries(count = 72) {
  const png = illustration(600, 600, 0);
  const entries = { mimetype: "application/epub+zip", "META-INF/container.xml": container };
  const manifest = [];
  const spine = [];
  const toc = [];
  for (let i = 1; i <= count; i++) {
    const name = `Text/chapter-${i}.xhtml`;
    const art = `Art/image-${i}.png`;
    entries[`OPS/${name}`] = xhtml(`<h1 id="chapter">Chapter ${i}</h1><p>${pg}</p><img src="../${art}" alt="Checkpoint illustration"/>`);
    entries[`OPS/${art}`] = png;
    manifest.push(`<item id="p${i}" href="${name}" media-type="application/xhtml+xml"/><item id="i${i}" href="${art}" media-type="image/png"/>`);
    spine.push(`<itemref idref="p${i}"/>`);
    toc.push(`<li><a href="${name}">Chapter ${i}</a></li>`);
  }
  manifest.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>');
  entries["OPS/nav.xhtml"] = xhtml('<nav epub:type="toc"><ol>' + toc.join("") + '</ol></nav>');
  entries["OPS/book.opf"] = '<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="id" version="3.0">' +
    '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">fixture-large</dc:identifier><dc:language>en</dc:language>' +
    '<dc:title>Illustrated reference</dc:title><meta property="dcterms:modified">2026-12-01T00:00:00Z</meta>' +
    '</metadata><manifest>' + manifest.join("") + '</manifest><spine>' + spine.join("") + '</spine></package>';
  return entries;
}

// A single XHTML file with many distinct pages, each at a stable aspect ratio.
// The final page has different pixels to detect a stale response after a jump.
export function scanEntries(count = 541, png = illustration(48, 68)) {
  const entries = testEntries();
  const pages = [];
  for (let page = 1; page <= count; page++) {
    const name = 'scan-' + page + '.png';
    entries['OPS/Art/' + name] = page === count ? illustration(60, 84) : png;
    pages.push(`<p id="page-${page}"><img src="../Art/${name}" width="2176" height="3040" alt="Sheet ${page}"/></p>`);
  }
  entries[paths.first] = xhtml('<div id="start">' + pages.join('') + '</div>');
  return entries;
}
