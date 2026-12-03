// Dev check: progress is saved through the CrazyGames SDK data module (not localStorage),
// survives a reload, and a slow SDK init never overwrites the cloud save.
// A stand-in SDK is served for https://sdk.crazygames.com/crazygames-sdk-v3.js; its "cloud" lives in sessionStorage.
// usage: node dev/sdkdata.cjs [distDir or single html file]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const TARGET = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist'));
const SINGLE = TARGET.endsWith('.html');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const KEY = 'nothing-to-see-here-save-v1';
const mockSdk = (delay) => `window.CrazyGames = { SDK: {
  environment: 'crazygames',
  init() { return new Promise((r) => setTimeout(() => { window.__sdkInitDone = true; r(); }, ${delay})); },
  game: { settings: { muteAudio: false }, addSettingsChangeListener() {}, loadingStart() {}, loadingStop() {}, gameplayStart() { window.__gp = (window.__gp || 0) + 1; }, gameplayStop() {}, happytime() {} },
  ad: { requestAd(t, cb) { cb.adStarted && cb.adStarted(); setTimeout(() => cb.adFinished && cb.adFinished(), 30); } },
  data: {
    getItem(k) { window.__reads = (window.__reads || 0) + 1; return sessionStorage.getItem('cloud:' + k); },
    setItem(k, v) { window.__writes = (window.__writes || 0) + 1; sessionStorage.setItem('cloud:' + k, String(v)); },
    removeItem(k) { sessionStorage.removeItem('cloud:' + k); }, clear() {},
  },
} };`;
async function open(browser, delay, seed) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === 'sdk.crazygames.com') return route.fulfill({ status: 200, contentType: 'text/javascript', body: mockSdk(delay) });
    if (u.hostname !== 'game.local') return route.abort();
    const f = SINGLE ? TARGET : path.join(TARGET, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  if (seed) await page.addInitScript(([k, v]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('cloud:' + k, v); } }, [KEY, JSON.stringify(seed)]);
  await page.goto('http://game.local/index.html');
  await page.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
  return { ctx, page, errors };
}
const state = (page) => page.evaluate((k) => ({ cash: window.__game.save.cash, total: window.__game.save.totalCash, cloud: sessionStorage.getItem('cloud:' + k), local: localStorage.getItem(k), writes: window.__writes || 0, store: undefined }), KEY);
(async () => {
  const browser = await chromium.launch();
  let ok = true;
  const check = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); ok = ok && c; };

  // 1) normal init: finish a heist, progress lands in the data module, and comes back after reload
  let { ctx, page, errors } = await open(browser, 50);
  await page.evaluate(() => { const g = window.__game; for (const l of g.level.loot.slice(0, g.quota)) g.onSteal(l); g.showResults(); });
  await page.waitForTimeout(500);
  let s = await state(page);
  check(s.cash > 0 && s.cloud && JSON.parse(s.cloud).cash === s.cash, `heist cash ${s.cash} saved to data module (${s.writes} writes)`);
  check(s.local === null, 'nothing written to localStorage');
  await page.evaluate(() => { const g = window.__game; g.save.settings.music = false; g.persist(); });
  await page.reload();
  await page.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
  const s2 = await state(page);
  check(s2.cash === s.cash, `after reload cash restored from data module: ${s2.cash}`);
  check(await page.evaluate(() => window.__game.save.settings.music === false), 'settings restored');
  if (errors.length) console.log('page errors:', errors);
  await ctx.close();

  // 2) slow init (longer than the boot timeout): the cloud save must win, not be overwritten
  const seed = { cash: 7777, totalCash: 9999, unlocked: ['office', 'camp'], current: 'camp', tier: 0 };
  ({ ctx, page, errors } = await open(browser, 7000, seed));
  await page.evaluate(() => window.__game.persist()); // a write before the SDK is up goes to local only
  await page.waitForFunction(() => window.__sdkInitDone === true, null, { timeout: 20000 });
  await page.waitForTimeout(300);
  s = await state(page);
  check(s.cash === 7777 && JSON.parse(s.cloud).cash === 7777, `late SDK: cloud save adopted (cash ${s.cash}), cloud intact`);
  await page.evaluate(() => { window.__game.save.cash += 1; window.__game.persist(); });
  s = await state(page);
  check(JSON.parse(s.cloud).cash === 7778, 'late SDK: later saves go to the data module');
  if (errors.length) console.log('page errors:', errors);
  await ctx.close();
  await browser.close();
  console.log(ok ? 'ALL PASS' : 'SOME FAILED');
  process.exit(ok ? 0 : 1);
})();
