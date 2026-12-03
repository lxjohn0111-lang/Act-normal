// Dev helper: scripted playtest of a heist - walk, steal the quota, get spotted, escape.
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
  if (level !== 'office') { await page.evaluate(async (id) => { await window.__game.startLevel(id); }, level); }
  await page.waitForTimeout(1000);
  const st = () => page.evaluate(() => { const g = window.__game; return { state: g.state, sus: Math.round(g.suspicion), stolen: g.stolen.length, quota: g.quota, lives: g.lives, hunters: g.hunters.map((h) => h.state), target: g.player.target && g.player.target.label, pstate: g.player.state, t: Math.round(g.timeLeft) }; });
  // walk a bit
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1500); await page.keyboard.up('KeyW');
  console.log('after walk', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(out, 'p1.png') });
  // steal each loot up to the quota: teleport next to it (unseen), hold E
  const n = await page.evaluate(() => window.__game.quota);
  for (let i = 0; i < n; i++) {
    const info = await page.evaluate((i) => {
      const g = window.__game, L = g.level, l = L.loot.filter((x) => !x.stolen)[0];
      // find a free standing point near the loot
      let best = null;
      for (let a = 0; a < 16; a++) {
        const x = l.x + Math.sin(a / 16 * 6.283) * 0.9, z = l.z + Math.cos(a / 16 * 6.283) * 0.9;
        const [ci, cj] = L.cellOf(x, z);
        if (L.walkable(ci, cj)) { best = [x, z]; break; }
      }
      if (!best) best = [l.x + 0.8, l.z];
      g.player.p.pos.set(best[0], 0, best[1]);
      g.player.p.yaw = g.player.p.targetYaw = Math.atan2(l.x - best[0], l.z - best[1]);
      for (const h of g.hunters) h.p.pos.set(g.level.spawn.x + 30, 0, 0); // move the hunters away for the test
      g.snapCamera();
      return { id: l.id, at: best };
    }, i);
    await page.waitForTimeout(300);
    const s1 = await st();
    await page.keyboard.down('KeyE');
    await page.waitForTimeout(i === 0 ? 1200 : 7000);
    if (i === 0) await page.screenshot({ path: path.join(out, 'p2-stealing.png') });
    await page.waitForTimeout(i === 0 ? 6000 : 0);
    await page.keyboard.up('KeyE');
    console.log('steal', info.id, 'target before:', s1.target, '->', JSON.stringify(await st()));
  }
  await page.screenshot({ path: path.join(out, 'p3-quota.png') });
  // get spotted running: put a hunter in front of the player and sprint
  await page.evaluate(() => {
    const g = window.__game, pp = g.player.p, h = g.hunters[0];
    h.p.pos.set(pp.pos.x + 3, 0, pp.pos.z); h.setState('patrol', 1);
    h.p.yaw = h.p.targetYaw = Math.atan2(pp.pos.x - h.p.pos.x, pp.pos.z - h.p.pos.z);
  });
  await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyA');
  await page.waitForTimeout(2500);
  await page.keyboard.up('KeyA'); await page.keyboard.up('ShiftLeft');
  console.log('after running in view', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(out, 'p4-spotted.png') });
  await page.waitForTimeout(4000);
  console.log('later', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(out, 'p5-later.png') });
  // escape
  await page.evaluate(() => { const g = window.__game, e = g.level.exit; g.player.p.pos.set(e.x, 0, e.z); for (const h of g.hunters) { h.p.pos.set(e.x + 30, 0, e.z); h.setState('patrol', 1); } g.suspicion = 0; g.snapCamera(); });
  await page.waitForTimeout(500);
  console.log('at exit', JSON.stringify(await st()));
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(6000);
  console.log('after escape', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(out, 'p6-results.png') });
  console.log(logs.filter((l) => !l.includes('GPU stall') && !l.includes('ERR_FAILED')).slice(0, 30).join('\n'));
  await browser.close();
})();
