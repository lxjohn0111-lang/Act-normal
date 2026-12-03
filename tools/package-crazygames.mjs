// Packs the production build (run `npm run build` first) into ONE self-contained index.html
// - game code, styles and fonts all inlined, no other files - and zips it for CrazyGames:
//   crazygames-upload/nothing-to-see-here.zip  (contains only index.html)
// The CrazyGames SDK <script> tag stays: CrazyGames serves that file itself.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const outDir = path.join(root, 'crazygames-upload');
const zipPath = path.join(outDir, 'nothing-to-see-here.zip');

const read = (f) => fs.readFileSync(path.join(dist, f));
let html = read('index.html').toString();
let css = read('style.css').toString();
let js = read('game.js').toString();
if (js.includes('sourceMappingURL')) throw new Error('dist/ is a dev build - run `npm run build` first');

// fonts -> data URIs
css = css.replace(/url\('fonts\/([^']+\.woff2)'\)/g, (m, f) => `url('data:font/woff2;base64,${read('fonts/' + f).toString('base64')}')`);
if (/url\((?!'data:)/.test(css)) throw new Error('style.css still references an external file');
// make the code safe to sit inside an inline <script>
js = js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

const linkTag = '<link rel="stylesheet" href="style.css">';
const scriptTag = '<script src="game.js"></script>';
if (!html.includes(linkTag) || !html.includes(scriptTag)) throw new Error('index.html layout changed - update the packager');
// apart from the two tags inlined below, the only external file may be the CrazyGames SDK
const refs = [...html.replace(linkTag, '').replace(scriptTag, '').matchAll(/<(?:script|link|img)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
const bad = refs.filter((r) => r !== 'https://sdk.crazygames.com/crazygames-sdk-v3.js');
if (bad.length) throw new Error('unexpected external references: ' + bad.join(', '));
html = html.replace(linkTag, () => `<style>\n${css}\n</style>`);
html = html.replace(scriptTag, () => `<script>\n${js}\n</script>`);

// ---- minimal zip writer: one deflated entry called index.html ----
function zipOne(name, data) {
  const nameBuf = Buffer.from(name);
  const deflated = zlib.deflateRawSync(data, { level: 9 });
  const crc = zlib.crc32(data) >>> 0;
  const d = new Date();
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6); local.writeUInt16LE(8, 8);
  local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12); local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(deflated.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0, 8); central.writeUInt16LE(8, 10);
  central.writeUInt16LE(dosTime, 12); central.writeUInt16LE(dosDate, 14); central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(deflated.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt16LE(0, 30); central.writeUInt16LE(0, 32); central.writeUInt16LE(0, 34); central.writeUInt16LE(0, 36); central.writeUInt32LE((0o100644 << 16) >>> 0, 38); central.writeUInt32LE(0, 42);
  const localSize = local.length + nameBuf.length + deflated.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(0, 4); end.writeUInt16LE(0, 6); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + nameBuf.length, 12); end.writeUInt32LE(localSize, 16); end.writeUInt16LE(0, 20);
  return Buffer.concat([local, nameBuf, deflated, central, nameBuf, end]);
}

const htmlBuf = Buffer.from(html);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(zipPath, zipOne('index.html', htmlBuf));
console.log(`index.html ${(htmlBuf.length / 1024).toFixed(0)} KB -> ${path.relative(root, zipPath)} ${(fs.statSync(zipPath).size / 1024).toFixed(0)} KB`);
