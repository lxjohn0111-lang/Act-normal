// Dev helper: force a chase, let the detective tackle the player twice, check respawn + fail screen.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.map': 'application/json' };
(async () => {
  const [out, level = 'office'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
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
  if (level !== 'office') await page.evaluate(async (id) => { await window.__game.startLevel(id); }, level);
  await page.waitForTimeout(800);
  const st = () => page.evaluate(() => { const g = window.__game; const h = g.hunters[0]; return { state: g.state, sus: Math.round(g.suspicion), lives: g.lives, h: h.state, hd: +h.p.dist(g.player.p).toFixed(2), sees: h.sees }; });
  for (let round = 0; round < 2; round++) {
    await page.evaluate(() => {
      const g = window.__game, pp = g.player.p, h = g.hunters[0];
      h.p.pos.set(pp.pos.x + 2.5, 0, pp.pos.z + 0.5);
      h.p.yaw = h.p.targetYaw = Math.atan2(pp.pos.x - h.p.pos.x, pp.pos.z - h.p.pos.z);
      g.suspicion = 100; g.lastGainT = g.time;
    });
    for (let i = 0; i < 8; i++) { await page.waitForTimeout(700); const s = await st(); console.log('r' + round, i, JSON.stringify(s)); if (i === 1) await page.screenshot({ path: path.join(out, `c${round}-chase.png`) }); if (s.state === 'busted') { await page.screenshot({ path: path.join(out, `c${round}-busted.png`) }); break; } }
    await page.waitForTimeout(7000);
    console.log('after', JSON.stringify(await st()));
    if (round === 0) await page.evaluate(() => { window.__game.lives = 1; });
  }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(out, 'c-fail.png') });
  console.log('final', JSON.stringify(await st()));
  console.log(logs.filter((l) => !l.includes('GPU stall') && !l.includes('ERR_FAILED')).slice(0, 30).join('\n'));
  await browser.close();
})();
