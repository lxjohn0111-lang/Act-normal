// Dev helper: open the exit and screenshot the exit guidance (floor arrows, head arrow, minimap, banner).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.map': 'application/json' };
(async () => {
  const [out, ...levels] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error') logs.push('console: ' + m.text()); });
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'game.local') return route.abort();
    const f = path.join(ROOT, 'dist', decodeURIComponent(u.pathname));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://game.local/index.html');
  await page.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
  for (const id of levels) {
    const r = await page.evaluate(async (id) => {
      const g = window.__game;
      if (g.levelId !== id) await g.startLevel(id);
      g.hud.tutDone = true; document.getElementById('tutorial').classList.add('hidden'); g.hud.updateTutorial = () => {};
      for (const h of g.hunters) h.p.pos.set(g.level.spawn.x + 40, 0, 0);
      const L = g.level;
      L.exit.open = true; if (L.exit.onOpen) L.exit.onOpen();
      return { exit: [L.exit.x, L.exit.z], spawn: [L.spawn.x, L.spawn.z], t: Math.round(g.timeLeft) };
    }, id);
    await page.waitForTimeout(2500);
    const g2 = await page.evaluate(() => { const G = window.__game.guide; return { n: G.chev.count, len: G.len.toFixed(1), arrow: G.arrow.visible, banner: document.getElementById('exit-guide').className, text: document.getElementById('exit-guide').textContent }; });
    console.log(id, JSON.stringify(r), JSON.stringify(g2));
    await page.screenshot({ path: path.join(out, id + '-guide.png') });
  }
  console.log(logs.join('\n'));
  await browser.close();
})();
