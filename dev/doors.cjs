// Dev helper: check that no prop blocks a doorway and that every doorway can be walked through.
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
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['office', 'camp', 'museum', 'gala'];
  for (const id of ids) {
    const r = await page.evaluate(async (id) => {
      const g = window.__game; g.save.heists = 0;
      if (g.levelId !== id) await g.startLevel(id);
      const L = g.level, out = [];
      for (const d of L.doorways || []) {
        // corridor through the door: door width x 1.4m each side
        const hw = d.w / 2 - 0.05, dep = 1.4;
        const rect = d.horiz ? { x0: d.x - hw, x1: d.x + hw, z0: d.z - dep, z1: d.z + dep } : { x0: d.x - dep, x1: d.x + dep, z0: d.z - hw, z1: d.z + hw };
        const hits = L.colliders.filter((c) => c.kind !== 'wall' && c.x0 < rect.x1 && c.x1 > rect.x0 && c.z0 < rect.z1 && c.z1 > rect.z0)
          .map((c) => `${c.kind}[${c.x0.toFixed(2)},${c.z0.toFixed(2)} .. ${c.x1.toFixed(2)},${c.z1.toFixed(2)} h${c.h.toFixed(1)}]`);
        const a = d.horiz ? [d.x, d.z - 1.2] : [d.x - 1.2, d.z];
        const b = d.horiz ? [d.x, d.z + 1.2] : [d.x + 1.2, d.z];
        const p = L.findPath(a[0], a[1], b[0], b[1]);
        let len = 0, px = a[0], pz = a[1];
        if (p) for (const q of p) { len += Math.hypot(q[0] - px, q[1] - pz); px = q[0]; pz = q[1]; }
        const [ci, cj] = L.cellOf(d.x, d.z);
        const open = L.walkable(ci, cj);
        if (hits.length || !p || len > 4 || !open) out.push({ door: `${d.x.toFixed(2)},${d.z.toFixed(2)} w${d.w} ${d.horiz ? 'H' : 'V'}`, open, path: p ? len.toFixed(1) : 'NONE', hits });
      }
      // walkable pockets that cannot be reached from the spawn (rooms sealed off by props)
      const N = L.nav, comp = new Int32Array(N.nx * N.nz).fill(-1);
      const [si, sj] = L.nearestWalkable(L.spawn.x, L.spawn.z);
      const sealed = [];
      let cid = 0, spawnComp = -1;
      for (let j0 = 0; j0 < N.nz; j0++) for (let i0 = 0; i0 < N.nx; i0++) {
        if (!L.walkable(i0, j0) || comp[j0 * N.nx + i0] >= 0) continue;
        const q = [[i0, j0]]; comp[j0 * N.nx + i0] = cid; let n = 0, sx = 0, sz = 0;
        while (q.length) { const [i, j] = q.pop(); n++; const c = L.cellCenter(i, j); sx += c[0]; sz += c[1];
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = i + di, b2 = j + dj; if (L.walkable(a2, b2) && comp[b2 * N.nx + a2] < 0) { comp[b2 * N.nx + a2] = cid; q.push([a2, b2]); } } }
        if (comp[sj * N.nx + si] === cid) spawnComp = cid;
        else if (n >= 6) sealed.push({ cells: n, at: (sx / n).toFixed(1) + ',' + (sz / n).toFixed(1) });
        cid++;
      }
      return { id, doors: (L.doorways || []).length, problems: out, sealed };
    }, id);
    console.log(JSON.stringify(r, null, 1));
  }
  console.log(logs.join('\n'));
  await browser.close();
})();
