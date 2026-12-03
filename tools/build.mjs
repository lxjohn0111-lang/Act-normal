// Production build: bundles the game into dist/ ready to zip and upload to CrazyGames.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const dev = process.argv.includes('--dev');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'fonts'), { recursive: true });

await esbuild.build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  minify: !dev,
  sourcemap: dev,
  target: ['es2020'],
  outfile: path.join(dist, 'game.js'),
  legalComments: 'none',
  logLevel: 'info',
});
fs.copyFileSync(path.join(root, 'src/index.html'), path.join(dist, 'index.html'));
fs.copyFileSync(path.join(root, 'src/style.css'), path.join(dist, 'style.css'));
for (const f of fs.readdirSync(path.join(root, 'public/fonts'))) fs.copyFileSync(path.join(root, 'public/fonts', f), path.join(dist, 'fonts', f));
let total = 0;
for (const f of fs.readdirSync(dist, { recursive: true })) { const p = path.join(dist, f); if (fs.statSync(p).isFile()) total += fs.statSync(p).size; }
console.log(`dist/ ready (${(total / 1024).toFixed(0)} KB)`);
