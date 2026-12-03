// Dev helper: render a page of this repo in headless Chromium and save a screenshot.
// Files are served straight from disk through Playwright request routing (no server).
// usage: node dev/shot.cjs <path?query> <out.png> [w h] [waitms] [evalJS]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
(async () => {
  const [rel, out, w = 1400, h = 800, wait = 0, evalJs = ''] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const logs = [];
  page.on('console', (m) => logs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'game.local') return route.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://game.local/' + rel);
  try { await page.waitForFunction(() => window.__done === true, null, { timeout: 120000 }); } catch (e) { logs.push('timeout waiting __done'); }
  if (+wait) await page.waitForTimeout(+wait);
  if (evalJs) { try { const r = await page.evaluate(evalJs); if (r !== undefined) logs.push('eval: ' + JSON.stringify(r)); } catch (e) { logs.push('evalerr ' + e.message); } }
  await page.screenshot({ path: out });
  console.log(logs.slice(0, 60).join('\n'));
  await browser.close();
})();
