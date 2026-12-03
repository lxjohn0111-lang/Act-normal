// Dev helper: full heist flow per level - steal the quota, follow the exit guide path, escape, check results.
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
    await page.evaluate(async (id) => { const g = window.__game; if (g.levelId !== id || g.state !== 'play') await g.startLevel(id); }, id);
    await page.waitForTimeout(800);
    const r1 = await page.evaluate(() => {
      const g = window.__game;
      for (const h of g.hunters) { h.p.pos.set(g.level.spawn.x + 40, 0, 0); }
      const todo = g.level.loot.filter((l) => !l.stolen).slice(0, g.quota);
      for (const l of todo) g.onSteal(l);
      return { stolen: g.stolen.length, quota: g.quota, open: g.level.exit.open };
    });
    await page.waitForTimeout(1200);
    // follow the guide path by walking it in small hops (like a player following the arrows)
    let hops = 0, arrived = false;
    for (; hops < 80; hops++) {
      const st = await page.evaluate(() => {
        const g = window.__game, G = g.guide, pp = g.player.p, e = g.level.exit;
        for (const h of g.hunters) h.p.pos.set(g.level.spawn.x + 40, 0, 0);
        const d = Math.hypot(pp.pos.x - e.x, pp.pos.z - e.z);
        if (d < 1.0 || !G.path) return { d, done: d < 1.0 };
        const nx = G.path[0][0], nz = G.path[0][1];
        const dd = Math.hypot(nx - pp.pos.x, nz - pp.pos.z), k = Math.min(1, 0.8 / Math.max(dd, 1e-6));
        pp.pos.x += (nx - pp.pos.x) * k; pp.pos.z += (nz - pp.pos.z) * k;
        g.level.collide(pp.pos, pp.radius);
        G.pathT = 0; g.snapCamera();
        return { d, done: false };
      });
      if (st.done) { arrived = true; break; }
      await page.waitForTimeout(120);
    }
    await page.screenshot({ path: path.join(out, id + '-at-exit.png') });
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(500);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__game.state !== 'play', null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const r2 = await page.evaluate(() => ({ state: window.__game.state, results: !!document.querySelector('#menus .results, #menus h1') && document.querySelector('#menus h1') && document.querySelector('#menus h1').textContent }));
    await page.screenshot({ path: path.join(out, id + '-end.png') });
    console.log(id, JSON.stringify(r1), 'hops', hops, 'arrived', arrived, JSON.stringify(r2));
    await page.evaluate(() => window.__game.toMenu('hideout'));
  }
  console.log(logs.join('\n'));
  await browser.close();
})();
