// Dev helper: boot the built game, visit every level and menu, and save screenshots.
// usage: node dev/tour.cjs <outdir> [steps...]   steps: level ids, "menu", "results", "fail", "pause", "top:<id>"
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.map': 'application/json' };
(async () => {
  const [out, ...steps] = process.argv.slice(2);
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
  await page.waitForTimeout(1500);
  for (const st of steps) {
    const t0 = Date.now();
    if (st === 'menu') await page.evaluate(() => window.__game.toMenu('hideout'));
    else if (st === 'levels') await page.evaluate(() => window.__game.menus.showLevels());
    else if (st === 'shop') await page.evaluate(() => { window.__game.save.cash = 2500; window.__game.menus.showShop(); });
    else if (st === 'pause') await page.evaluate(() => window.__game.pause());
    else if (st === 'resume') await page.evaluate(() => window.__game.resume());
    else if (st === 'fail') await page.evaluate(() => window.__game.fail('caught'));
    else if (st === 'results') await page.evaluate(() => { const g = window.__game; for (const l of g.level.loot.slice(0, g.quota)) g.onSteal(l); g.showResults(); });
    else if (st.startsWith('top:') || st.startsWith('far:')) {
      const id = st.slice(4);
      await page.evaluate(async ([id, top]) => {
        const g = window.__game; g.save.heists = 0; await g.startLevel(id);
        if (top) { g.camDist = 13; g.camPitch = 1.2; }
      }, [id, st.startsWith('top:')]);
      await page.waitForTimeout(2500);
    } else if (st.startsWith('at:')) {
      const [, x, z, yaw] = st.split(':');
      await page.evaluate(([x, z, yaw]) => { const g = window.__game; g.player.p.pos.set(+x, 0, +z); g.camYaw = +yaw; g.snapCamera(); g.hud.hideTutorial && g.hud.hideTutorial(); }, [x, z, yaw || 0.75]);
      await page.waitForTimeout(1200);
    } else {
      await page.evaluate(async (id) => { const g = window.__game; g.save.heists = 0; await g.startLevel(id); }, st);
      await page.waitForTimeout(3000);
    }
    const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }));
    const name = st.replace(/[^a-z0-9.-]/gi, '_');
    await page.screenshot({ path: path.join(out, name + '.png') });
    console.log(`${st}: ${Date.now() - t0}ms fps~${fps}`);
  }
  console.log(logs.filter((l) => !l.includes('GPU stall') && !l.includes('ERR_FAILED')).slice(0, 40).join('\n'));
  await browser.close();
})();
