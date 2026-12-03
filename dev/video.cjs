// Records the CrazyGames preview videos from real gameplay.
// The page runs on a virtual clock (game loop, timers and CSS animations), advanced exactly one
// video frame per capture, so the result is perfectly smooth no matter how slow the machine renders.
//
// usage: node dev/video.cjs <out.mp4> <landscape|portrait> [--draft]
//   landscape: 1920x1080 (16:9)   portrait: 1080x1620 (2:3), phone layout with touch controls
// needs: npm run build:dev (or build) first, ffmpeg on PATH
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.map': 'application/json' };
const [OUT, MODE = 'landscape'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const DRAFT = process.argv.includes('--draft');
const FPS = DRAFT ? 15 : 30;
const XFADE = 0.25; // seconds of cross-fade between shots
const VIEW = MODE === 'portrait'
  ? { viewport: { width: 360, height: 540 }, deviceScaleFactor: DRAFT ? 1 : 3, hasTouch: true, isMobile: true, prCap: 3, camDist: 6.8 }
  : { viewport: DRAFT ? { width: 640, height: 360 } : { width: 1280, height: 720 }, deviceScaleFactor: DRAFT ? 1 : 1.5, hasTouch: false, isMobile: false, prCap: 1.5, camDist: 6.0 };

// ---- virtual clock, installed before any page script runs (passthrough until __vtStart) ----
function virtualClock() {
  const realNow = performance.now.bind(performance), realDate = Date.now;
  const realRAF = window.requestAnimationFrame.bind(window), realCAF = window.cancelAnimationFrame.bind(window);
  const realST = window.setTimeout.bind(window), realCT = window.clearTimeout.bind(window);
  const realSI = window.setInterval.bind(window), realCI = window.clearInterval.bind(window);
  let on = false, vt = 0, date0 = 0, nextId = 1e7;
  let raf = [];
  const timers = new Map();
  performance.now = () => (on ? vt : realNow());
  Date.now = () => (on ? date0 + vt : realDate());
  window.requestAnimationFrame = (cb) => { if (!on) return realRAF(cb); const id = nextId++; raf.push([id, cb]); return id; };
  window.cancelAnimationFrame = (id) => { raf = raf.filter((r) => r[0] !== id); realCAF(id); };
  window.setTimeout = (fn, ms = 0, ...a) => { if (!on) return realST(fn, ms, ...a); const id = nextId++; timers.set(id, { due: vt + Math.max(0, +ms || 0), fn, a }); return id; };
  window.clearTimeout = (id) => { if (!timers.delete(id)) realCT(id); };
  window.setInterval = (fn, ms = 0, ...a) => { if (!on) return realSI(fn, ms, ...a); const id = nextId++; timers.set(id, { due: vt + Math.max(1, +ms || 0), fn, a, every: Math.max(1, +ms || 0) }); return id; };
  window.clearInterval = (id) => { if (!timers.delete(id)) realCI(id); };
  window.__vtStart = () => { vt = realNow(); date0 = realDate() - vt; on = true; };
  window.__vtStep = (ms) => {
    const end = vt + ms;
    for (;;) {
      let best = null;
      for (const [id, t] of timers) if (t.due <= end && (!best || t.due < best[1].due)) best = [id, t];
      if (!best) break;
      const [id, t] = best;
      vt = Math.max(vt, t.due);
      if (t.every) t.due += t.every; else timers.delete(id);
      try { if (typeof t.fn === 'function') t.fn(...t.a); } catch (e) { console.error(e); }
    }
    vt = end;
    const q = raf; raf = [];
    for (const [, cb] of q) { try { cb(vt); } catch (e) { console.error(e); } }
    // CSS animations / transitions follow the virtual clock too
    for (const an of document.getAnimations()) {
      if (an.__v0 === undefined) { an.__v0 = vt - (an.currentTime || 0); an.pause(); }
      an.currentTime = vt - an.__v0;
    }
  };
}

// ---- in-page director: scripted thumb/keyboard input on top of the real input system ----
function installDirector(opts) {
  const g = window.__game;
  window.__prCap = opts.prCap;
  g.gfx.setQuality('high');
  g.gfx.render = ((orig) => function (dt, ...r) { this.fpsAcc = 0; this.fpsN = 0; return orig.call(this, dt, ...r); })(g.gfx.render); // no auto quality drop while recording
  g.save.tutorial = true;
  g.save.smoke = 5;
  g.hud.controlsHint = () => {};
  g.hud.tutStep = -1;
  for (const id of ['hint', 'tutorial']) document.getElementById(id).classList.add('hidden');
  // desktop video: keep the top HUD, drop the bottom emote / stamina bar so the action has room
  if (!g.hud.touch) for (const id of ['hud-bl', 'hud-br']) document.getElementById(id).style.display = 'none';
  g.camDist = opts.camDist;
  g.camPitch = 0.76;
  const D = { path: null, sprint: false, hold: false, press: false, smoke: false, spin: 0, cap: 100 };
  window.__D = D;
  const poll = g.input.poll.bind(g.input);
  g.input.poll = () => {
    const o = poll();
    const pl = g.player;
    o.lookX = 0; o.lookY = 0; o.wheel = 0;
    if (!pl || !g.input.enabled) return o;
    o.mx = 0; o.my = 0; o.sprint = D.sprint;
    o.interactDown = D.hold; o.interactPressed = D.press; D.press = false;
    o.smokePressed = D.smoke; D.smoke = false;
    if (D.path) {
      const p = pl.p.pos;
      while (D.path.length > 1 && Math.hypot(D.path[0][0] - p.x, D.path[0][1] - p.z) < 0.35) D.path.shift();
      const q = D.path[0];
      const dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz);
      if (l > 0.12) {
        const cy = g.camYaw, fx = -Math.sin(cy), fz = -Math.cos(cy), rx = -fz, rz = fx;
        o.mx = (dx * rx + dz * rz) / l; o.my = (dx * fx + dz * fz) / l;
      } else if (D.path.length === 1) D.path = null;
    }
    return o;
  };
  // helpers used by the shots
  const L = () => g.level;
  window.__H = {
    pathLen(p, x, z) { let d = 0; for (const q of p) { d += Math.hypot(q[0] - x, q[1] - z); x = q[0]; z = q[1]; } return d; },
    // a point `back` metres before (x1,z1) along the walkable path from (x0,z0)
    approach(x0, z0, x1, z1, back) {
      const p = [[x0, z0], ...(L().findPath(x0, z0, x1, z1) || [[x1, z1]])];
      let need = back;
      for (let i = p.length - 1; i > 0; i--) {
        const a = p[i - 1], b = p[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (seg >= need) { const k = need / seg; return [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]; }
        need -= seg;
      }
      return [x0, z0];
    },
    place(x, z, faceX, faceZ) {
      const p = g.player.p;
      p.pos.set(x, 0, z); p.vx = 0; p.vz = 0;
      if (faceX !== undefined) { p.yaw = p.targetYaw = Math.atan2(faceX - x, faceZ - z); }
      g.snapCamera();
    },
    calmHunters(x, z) {
      for (const h of g.hunters) { h.setState('patrol'); h.lastKnown = null; h.stunT = 0; if (x !== undefined) { h.p.pos.set(x, 0, z); } }
      g.suspicion = 0;
    },
  };
}

// ---- the shots: [name, seconds (max), setup(page-side), tick(page-side, t, dt) -> true when done] ----
const SHOTS = [
  {
    name: 'intro', dur: 3.6,
    setup: async () => {
      const g = window.__game;
      const loading = g.startLevel('office', 0);
      window.__vtStep(60); // startLevel waits on a short timer, which runs on the virtual clock
      await loading;
      const l = g.level.loot[0], p = g.player.p;
      window.__D.path = g.level.findPath(p.pos.x, p.pos.z, l.x, l.z);
      window.__D.spin = 0.06; window.__D.cap = 30;
      g.camYaw = 0.55; g.snapCamera();
    },
  },
  {
    name: 'steal', dur: 3.4,
    setup: () => {
      const g = window.__game, H = window.__H, D = window.__D, L = g.level;
      const l = L.loot[0];
      H.calmHunters(16, -11);
      const a = H.approach(-6, -5.4, l.x, l.z, 1.7);
      H.place(a[0], a[1], l.x, l.z);
      g.camYaw = 0.35; g.snapCamera();
      D.path = [[l.x, l.z]]; D.hold = false; D.spin = -0.05; D.cap = 70;
      window.__S = { l, doneT: -1 };
    },
    tick: (t, dt) => {
      const g = window.__game, D = window.__D, S = window.__S, pl = g.player;
      if (!S.l.stolen && pl.target && pl.target.kind === 'loot' && pl.target.obj === S.l) { D.path = null; D.hold = true; }
      if (S.l.stolen && S.doneT < 0) { S.doneT = t; D.hold = false; }
      if (S.doneT >= 0 && t - S.doneT > 0.45 && !D.path) { const L = g.level, n = L.loot[1], p = pl.p.pos; D.path = L.findPath(p.x, p.z, n.x, n.z); }
      return false;
    },
  },
  {
    name: 'chase', dur: 3.7,
    setup: () => {
      const g = window.__game, H = window.__H, D = window.__D, L = g.level;
      const from = L.loot[0], to = L.loot[1];
      const p = L.findPath(from.x + 0.8, from.z + 1.0, to.x, to.z);
      H.place(from.x + 0.8, from.z + 1.0, p[0][0], p[0][1]);
      const h = g.hunters[0];
      const dx = p[0][0] - (from.x + 0.8), dz = p[0][1] - (from.z + 1.0), dl = Math.hypot(dx, dz);
      h.p.pos.set(from.x + 0.8 - dx / dl * 3.6, 0, from.z + 1.0 - dz / dl * 3.6);
      g.suspicion = 100; h.startChase();
      g.camYaw = 0.9; g.snapCamera();
      D.path = p; D.sprint = true; D.hold = false; D.spin = 0.12; D.cap = 100;
      window.__S = { smoked: false };
    },
    tick: (t) => {
      const D = window.__D, S = window.__S;
      if (!S.smoked && t > 1.5) { S.smoked = true; D.smoke = true; }
      return false;
    },
  },
  {
    name: 'escape', dur: 9.5,
    setup: () => {
      const g = window.__game, H = window.__H, D = window.__D, L = g.level;
      H.calmHunters(6, -6.2);
      for (const h of g.hunters) h.say = () => {};
      // the two items stolen off-camera
      for (const i of [1, 2]) if (!L.loot[i].stolen) g.onSteal(L.loot[i]);
      document.getElementById('toasts').innerHTML = '';
      const l = L.loot[3];
      const ex = L.findPath(l.x, l.z, L.exit.x, L.exit.z);
      const dx = l.x - ex[0][0], dz = l.z - ex[0][1], dl = Math.hypot(dx, dz) || 1;
      let ax = l.x + dx / dl * 1.8, az = l.z + dz / dl * 1.8;
      if (!L.findPath(ax, az, l.x, l.z)) { const a = H.approach(L.exit.x, L.exit.z, l.x, l.z, 1.8); ax = a[0]; az = a[1]; }
      H.place(ax, az, l.x, l.z);
      g.camYaw = 2.6; g.snapCamera();
      D.path = [[l.x, l.z]]; D.sprint = false; D.hold = false; D.spin = 0.05; D.cap = 60;
      window.__S = { l, stolenT: -1, resT: -1 };
    },
    tick: (t) => {
      const g = window.__game, D = window.__D, S = window.__S, pl = g.player, L = g.level;
      if (!S.l.stolen && pl.target && pl.target.kind === 'loot' && pl.target.obj === S.l) { D.path = null; D.hold = true; }
      if (S.l.stolen && S.stolenT < 0) { S.stolenT = t; D.hold = false; }
      if (S.stolenT >= 0 && t - S.stolenT > 0.7 && g.state === 'play') {
        if (!D.path) { const p = pl.p.pos; D.path = L.findPath(p.x, p.z, L.exit.x, L.exit.z); D.sprint = true; }
        if (pl.target && pl.target.kind === 'exit') D.press = true;
      }
      if (g.state === 'results' && S.resT < 0) S.resT = t;
      return S.resT >= 0 && t - S.resT > 2.6;
    },
  },
];

async function recordShot(page, shot, file) {
  await page.evaluate(`(${shot.setup.toString()})()`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', DRAFT ? 'veryfast' : 'slow', '-crf', DRAFT ? '26' : '16', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const dt = 1 / FPS;
  const tick = shot.tick ? shot.tick.toString() : 'null';
  let n = 0;
  for (let t = 0; t < shot.dur; t += dt, n++) {
    const done = await page.evaluate(`(() => {
      const g = window.__game, D = window.__D;
      const tick = ${tick};
      const r = tick ? tick(${t}, ${dt}) : false;
      if (D.spin) g.camYaw += D.spin * ${dt};
      if (g.suspicion > D.cap) g.suspicion = D.cap;
      window.__vtStep(${1000 * dt});
      return r;
    })()`);
    const buf = await page.screenshot({ type: 'jpeg', quality: DRAFT ? 80 : 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (done) break;
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  const len = n / FPS;
  console.log(`  ${shot.name}: ${n} frames (${len.toFixed(2)} s)`);
  return len;
}

(async () => {
  if (!OUT) { console.error('usage: node dev/video.cjs <out.mp4> <landscape|portrait> [--draft]'); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ntsh-video-'));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: VIEW.viewport, deviceScaleFactor: VIEW.deviceScaleFactor, hasTouch: VIEW.hasTouch, isMobile: VIEW.isMobile });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.addInitScript(virtualClock);
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'game.local') return route.abort();
    const f = path.join(ROOT, 'dist', decodeURIComponent(u.pathname));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://game.local/index.html');
  await page.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
  await page.evaluate(`(${installDirector.toString()})(${JSON.stringify({ prCap: VIEW.prCap, camDist: VIEW.camDist })})`);
  await page.evaluate(() => window.__vtStart());
  const t0 = Date.now();
  console.log(`recording ${MODE} ${VIEW.viewport.width * VIEW.deviceScaleFactor}x${VIEW.viewport.height * VIEW.deviceScaleFactor} @${FPS}fps`);
  const parts = [];
  for (const s of SHOTS) {
    const f = path.join(tmp, s.name + '.mp4');
    parts.push([f, await recordShot(page, s, f)]);
  }
  await browser.close();
  // join the shots with short cross-fades
  const args = ['-y', '-loglevel', 'error'];
  for (const [f] of parts) args.push('-i', f);
  let filter = '', last = '[0:v]', offset = 0;
  for (let i = 1; i < parts.length; i++) {
    offset += parts[i - 1][1] - XFADE;
    const outL = i === parts.length - 1 ? '[v]' : `[x${i}]`;
    filter += `${last}[${i}:v]xfade=transition=fade:duration=${XFADE}:offset=${offset.toFixed(3)}${outL};`;
    last = outL;
  }
  args.push('-filter_complex', filter.replace(/;$/, ''), '-map', '[v]', '-c:v', 'libx264', '-preset', DRAFT ? 'veryfast' : 'slow', '-crf', DRAFT ? '26' : '19',
    '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', '-an', OUT);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate:format=duration,size', '-of', 'default=nw=1', OUT]).toString().replace(/\n/g, ' ');
  console.log(`done in ${((Date.now() - t0) / 60000).toFixed(1)} min -> ${OUT}: ${probe}`);
})().catch((e) => { console.error(e); process.exit(1); });
