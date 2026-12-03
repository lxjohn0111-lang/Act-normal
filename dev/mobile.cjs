// Dev helper: screenshot the game on emulated phones (portrait + landscape) across gameplay and menus.
// usage: node dev/mobile.cjs <outdir> [device names...]
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.map': 'application/json' };
const STEPS = (process.env.STEPS || 'play,prompt,emotes,guide,pause,menu,levels,shop,howto,results,fail').split(',');
(async () => {
  const [out, ...names] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  for (const name of (names.length ? names : ['iPhone 13', 'iPhone 13 landscape', 'iPhone SE landscape', 'Galaxy S9+'])) {
    const dev = devices[name];
    const ctx = await browser.newContext({ ...dev });
    const page = await ctx.newPage();
    const logs = [];
    page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'game.local') return route.abort();
      const f = path.join(ROOT, 'dist', decodeURIComponent(u.pathname));
      if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
      route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await page.goto('http://game.local/index.html');
    await page.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
    const tag = name.replace(/[^a-z0-9]+/gi, '_');
    for (const st of STEPS) {
      if (st === 'play') await page.waitForTimeout(1500);
      else if (st === 'prompt') await page.evaluate(() => { const g = window.__game, l = g.level.loot[0]; g.player.p.pos.set(l.x + 0.9, 0, l.z); g.snapCamera(); g.hud.toast('💰 Sample toast message that is quite long and wordy', 'good', 5); g.hud.toast('🕵️ Second toast', 'warn', 5); if (g.hud.tutStep >= 0) { g.hud.tutDelay = 0.01; } });
      else if (st === 'emotes') await page.evaluate(() => window.__game.hud.emoteMenu(true));
      else if (st === 'guide') await page.evaluate(() => { const g = window.__game; for (const l of g.level.loot.slice(0, g.quota)) if (!l.stolen) g.onSteal(l); });
      else if (st === 'pause') await page.evaluate(() => window.__game.pause());
      else if (st === 'menu') await page.evaluate(() => { window.__game.resume(); window.__game.toMenu('hideout'); });
      else if (st === 'levels') await page.evaluate(() => window.__game.menus.showLevels());
      else if (st === 'shop') await page.evaluate(() => { window.__game.save.cash = 2500; window.__game.menus.showShop(); });
      else if (st === 'howto') await page.evaluate(() => window.__game.menus.showHowto('hideout'));
      else if (st === 'results') await page.evaluate(async () => { const g = window.__game; await g.startLevel('office'); for (const l of g.level.loot.slice(0, g.quota)) g.onSteal(l); g.showResults(); });
      else if (st === 'fail') await page.evaluate(async () => { const g = window.__game; await g.startLevel('office'); g.fail('caught'); });
      await page.waitForTimeout(st === 'results' || st === 'fail' ? 3500 : 1200);
      await page.screenshot({ path: path.join(out, `${tag}-${st}.png`) });
      // report elements that overflow the viewport or overlap each other
      const rep = await page.evaluate(() => {
        const vw = innerWidth, vh = innerHeight, bad = [];
        const vis = (e) => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; let p = e.parentElement; while (p) { const ps = getComputedStyle(p); if (ps.display === 'none' || ps.visibility === 'hidden') return false; p = p.parentElement; } const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
        const sel = ['.hud-btns', '#sus', '#timer', '#minimap-wrap', '#hud-tl', '#exit-guide', '#tutorial', '#prompt', '#t-interact', '#t-sprint', '#t-jump', '#btn-smoke', '#emote-toggle', '#emotes', '#intro', '#hud-tc', '#hud-tr', '#hud-bl', '#hud-br', '#stamina'];
        const els = sel.map((s) => [s, document.querySelector(s)]).filter(([, e]) => e && vis(e));
        document.querySelectorAll('.toast').forEach((e, i) => vis(e) && els.push(['.toast' + i, e]));
        const R = {};
        for (const [s, e] of els) { const r = e.getBoundingClientRect(); R[s] = r; if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) bad.push(`${s} offscreen [${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}]`); }
        const ov = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
          const [sa, ea] = els[i], [sb, eb] = els[j];
          if (ea.contains(eb) || eb.contains(ea)) continue;
          if (ov(R[sa], R[sb])) bad.push(`overlap ${sa} x ${sb}`);
        }
        // menu card overflow
        const card = document.querySelector('#menus .card');
        if (card && vis(card)) { const r = card.getBoundingClientRect(); const sc = document.querySelector('#menus .screen'); if (r.top < -1 || r.bottom > vh + 1 || r.left < -1 || r.right > vw + 1) bad.push(`card [${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}] scroll ${sc.scrollHeight}/${sc.clientHeight}`); }
        return { vw, vh, bad };
      });
      console.log(tag, st, rep.vw + 'x' + rep.vh, rep.bad.join(' | '));
    }
    if (logs.length) console.log(logs.join('\n'));
    await ctx.close();
  }
  await browser.close();
})();
