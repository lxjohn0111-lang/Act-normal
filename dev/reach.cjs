// Dev helper: verify every loot, exit, booth and spot in every level is reachable from the spawn.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.map': 'application/json' };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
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
  await page.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
  for (const id of ['office', 'camp', 'museum', 'gala']) {
    const r = await page.evaluate(async (id) => {
      const g = window.__game; g.save.heists = 0;
      if (g.levelId !== id) await g.startLevel(id);
      const L = g.level, sx = L.spawn.x, sz = L.spawn.z;
      const N = L.nav;
      // flood fill from spawn
      const seen = new Uint8Array(N.nx * N.nz);
      const [si, sj] = L.nearestWalkable(sx, sz);
      const q = [[si, sj]]; seen[sj * N.nx + si] = 1;
      while (q.length) { const [i, j] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (L.walkable(a, b) && !seen[b * N.nx + a]) { seen[b * N.nx + a] = 1; q.push([a, b]); } } }
      const reach = (x, z, rad) => {
        for (let j = 0; j < N.nz; j++) for (let i = 0; i < N.nx; i++) {
          if (!seen[j * N.nx + i]) continue;
          const [cx, cz] = L.cellCenter(i, j);
          if (Math.hypot(cx - x, cz - z) < rad) return true;
        }
        return false;
      };
      const bad = [];
      for (const l of L.loot) if (!reach(l.x, l.z, 1.45)) bad.push('loot ' + l.id);
      if (L.exit && !reach(L.exit.x, L.exit.z, 1.8)) bad.push('exit');
      for (const d of L.disguises) if (!reach(d.x, d.z, 1.1)) bad.push('booth ' + d.x + ',' + d.z);
      let badSpots = 0; const bs = [];
      for (const s of L.spots) if (!reach(s.x, s.z, 0.9)) { badSpots++; bs.push(s.type + '@' + s.x.toFixed(1) + ',' + s.z.toFixed(1)); }
      const walk = seen.reduce((a, b) => a + b, 0);
      return { id, bad, badSpots, spots: L.spots.length, bs: bs.slice(0, 12), walk, cells: N.nx * N.nz, colliders: L.colliders.length, tris: (() => { let t = 0; L.root.traverse((m) => { if (m.isMesh && m.geometry.index) t += m.geometry.index.count / 3; }); return Math.round(t); })(), draws: (() => { let n = 0; L.root.traverse((m) => { if (m.isMesh || m.isPoints) n++; }); return n; })() };
    }, id);
    console.log(JSON.stringify(r));
  }
  console.log(logs.join('\n'));
  await browser.close();
})();
