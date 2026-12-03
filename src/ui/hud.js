// In-game HUD: suspicion eye, loot checklist with rendered 3D icons, minimap, prompts, toasts.
import * as THREE from 'three';
import { SEE } from '../gfx/materials.js';
import { fmtTime, fmtCash, clamp, isTouchDevice } from '../core/util.js';
import { buildLoot } from '../models/loot.js';
import { buildCharacterMesh } from '../models/character.js';

const $ = (id) => document.getElementById(id);
const thumbCache = {};

export class HUD {
  constructor(game) {
    this.game = game;
    this.el = $('hud');
    this.touch = isTouchDevice();
    if (this.touch) document.body.classList.add('touch');
    this.reasonT = 0;
    this.toastEls = [];
    this.iconBubbles = new Map();
    this.mm = $('minimap').getContext('2d');
    this.tutStep = -1;
    // buttons
    $('btn-pause').addEventListener('click', () => { game.audio.ui(); game.pause(); });
    $('btn-sound').addEventListener('click', () => {
      game.save.settings.sound = !game.save.settings.sound;
      game.applySettings(); game.persist(); this.refreshSound();
    });
    document.querySelectorAll('.emote').forEach((b) => {
      const fire = (e) => { e.preventDefault(); e.stopPropagation(); game.input.press('emote' + b.dataset.i); if (this.touch) this.emoteMenu(false); };
      b.addEventListener('mousedown', fire);
      b.addEventListener('touchstart', fire, { passive: false });
    });
    const smoke = $('btn-smoke');
    const fs = (e) => { e.preventDefault(); e.stopPropagation(); game.input.press('smoke'); };
    smoke.addEventListener('mousedown', fs); smoke.addEventListener('touchstart', fs, { passive: false });
    // touch buttons
    const ti = $('t-interact');
    ti.addEventListener('touchstart', (e) => { e.preventDefault(); game.input.btn.interact = true; game.input.press('interact'); }, { passive: false });
    ti.addEventListener('touchend', (e) => { e.preventDefault(); game.input.btn.interact = false; }, { passive: false });
    const ts = $('t-sprint');
    ts.addEventListener('touchstart', (e) => { e.preventDefault(); game.input.btn.sprint = true; ts.classList.add('on'); }, { passive: false });
    ts.addEventListener('touchend', (e) => { e.preventDefault(); game.input.btn.sprint = false; ts.classList.remove('on'); }, { passive: false });
    $('t-jump').addEventListener('touchstart', (e) => { e.preventDefault(); game.input.press('jump'); }, { passive: false });
    if (this.touch) this.touchLayout();
    else $('hud-tc').append($('tutorial'), $('toasts')); // stack under the suspicion meter instead of overlapping it
    this.refreshSound();
  }

  // Phones: stack the centre messages in one column and tuck the emotes behind a single button,
  // so the small screen never has two things drawn on top of each other.
  touchLayout() {
    $('prompt-k').textContent = '✋';
    $('hud-feed').append($('exit-guide'), $('tutorial'), $('prompt'), $('toasts'));
    $('hud-tl').appendChild($('lives'));
    const tog = $('emote-toggle');
    const t = (e) => { e.preventDefault(); e.stopPropagation(); this.emoteMenu(!$('emotes').classList.contains('open')); };
    tog.addEventListener('touchstart', t, { passive: false });
    tog.addEventListener('mousedown', t);
  }
  emoteMenu(open) {
    $('emotes').classList.toggle('open', open);
    $('emote-toggle').classList.toggle('on', open);
  }

  loading(p, text) {
    $('load-fill').style.width = Math.round(p * 100) + '%';
    if (text) $('load-text').textContent = text;
  }
  hideLoading() { $('loading').classList.add('out'); setTimeout(() => $('loading').classList.add('hidden'), 700); }
  loadingFlash() {
    const f = $('flash'); f.style.transition = 'none'; f.style.background = '#000'; f.style.opacity = 1;
    requestAnimationFrame(() => { f.style.transition = 'opacity 0.6s'; f.style.opacity = 0; });
  }
  show(on) { this.el.classList.toggle('hidden', !on); }
  refreshSound() { $('btn-sound').textContent = this.game.save.settings.sound ? '🔊' : '🔇'; }

  // ---- thumbnails rendered with the real renderer ----
  thumb(id) {
    if (thumbCache[id]) return thumbCache[id];
    const r = this.game.gfx.renderer;
    const size = 128;
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 2.2));
    const dl = new THREE.DirectionalLight(0xffffff, 2.5); dl.position.set(2, 4, 3); scene.add(dl);
    const g = buildLoot(id);
    scene.add(g);
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const R = Math.max(s.x, s.y, s.z) * 0.85;
    const cam = new THREE.PerspectiveCamera(32, 1, 0.01, 20);
    cam.position.set(c.x + R * 1.4, c.y + R * 1.1, c.z + R * 2.2);
    cam.lookAt(c);
    const prevT = r.toneMapping;
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 0);
    r.clear();
    const seeR = SEE.r.value; SEE.r.value = 0;
    r.render(scene, cam);
    SEE.r.value = seeR;
    const px = new Uint8Array(size * size * 4);
    r.readRenderTargetPixels(rt, 0, 0, size, size, px);
    r.setRenderTarget(null);
    r.toneMapping = prevT;
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size * 4; x++) {
        let v = px[(size - 1 - y) * size * 4 + x];
        if (x % 4 !== 3) v = Math.min(255, Math.pow(v / 255, 1 / 2.2) * 255); // linear -> sRGB
        img.data[y * size * 4 + x] = v;
      }
    }
    ctx.putImageData(img, 0, 0);
    rt.dispose();
    g.traverse((o) => o.geometry && o.geometry.dispose());
    return (thumbCache[id] = cv.toDataURL());
  }

  // portrait of the player's current disguise
  refreshPortrait() {
    const p = this.game.player && this.game.player.p;
    if (!p) return;
    const r = this.game.gfx.renderer;
    const size = 128;
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff0e0, 0x403020, 2.0));
    const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.set(1, 3, 4); scene.add(dl);
    const { mesh } = buildCharacterMesh(p.app);
    mesh.updateMatrixWorld(true);
    scene.add(mesh);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 10);
    const hy = 1.62 + (p.app.height - 1) * 1.5;
    cam.position.set(0.35, hy + 0.12, 1.25);
    cam.lookAt(0, hy, 0);
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam);
    const px = new Uint8Array(size * size * 4);
    r.readRenderTargetPixels(rt, 0, 0, size, size, px);
    r.setRenderTarget(null);
    const ctx = $('portrait').getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size * 4; x++) {
      let v = px[(size - 1 - y) * size * 4 + x];
      if (x % 4 !== 3) v = Math.min(255, Math.pow(v / 255, 1 / 2.2) * 255);
      img.data[y * size * 4 + x] = v;
    }
    ctx.clearRect(0, 0, size, size);
    ctx.putImageData(img, 0, 0);
    rt.dispose();
    mesh.geometry.dispose();
    this.portraitURL = $('portrait').toDataURL();
  }

  setupLevel(def, L) {
    $('lvl-name').textContent = def.name.toUpperCase() + (this.game.tier ? `  ★${this.game.tier + 1}` : '');
    $('lvl-obj').textContent = `Steal ${this.game.quota} of ${L.loot.length} items, then escape`;
    const list = $('loot-list');
    list.innerHTML = '';
    this.lootEls = new Map();
    for (const l of L.loot) {
      const d = document.createElement('div');
      d.className = 'loot';
      d.title = `${l.name} - $${l.value}`;
      d.innerHTML = `<img src="${this.thumb(l.id)}"><span class="val">$${l.value}</span>`;
      list.appendChild(d);
      this.lootEls.set(l, d);
    }
    this.buildMinimapBase(L);
    this.refreshLives();
    this.refreshSmoke();
    this.refreshPortrait();
    for (const [, b] of this.iconBubbles) b.el.remove();
    this.iconBubbles.clear();
    $('busted-banner').classList.add('hidden');
    $('toasts').innerHTML = '';
  }

  onSteal(l) {
    const d = this.lootEls.get(l);
    if (d) { d.classList.add('got', 'pop'); setTimeout(() => d.classList.remove('pop'), 600); }
  }
  refreshLives() {
    const g = this.game;
    const max = g.upg.lives;
    let h = '';
    for (let i = 0; i < max; i++) h += `<span class="${i < g.lives ? '' : 'dead'}">🎭</span>`;
    $('lives').innerHTML = h;
  }
  refreshSmoke() {
    const n = this.game.save.smoke;
    $('smoke-count').textContent = n;
    $('btn-smoke').classList.toggle('empty', n <= 0);
  }

  intro(def, tier, quota) {
    const el = $('intro');
    $('intro-place').textContent = def.place + (tier ? ` • Heat ${tier + 1}` : '');
    $('intro-title').textContent = def.name;
    $('intro-obj').textContent = `Steal ${quota} items. Blend in. Don't get caught.`;
    el.classList.remove('hidden', 'out');
    clearTimeout(this.introT);
    this.introT = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.classList.add('hidden'), 650); }, 3000);
  }

  controlsHint() {
    const h = $('hint');
    h.innerHTML = '<kbd>WASD</kbd> walk &nbsp; <kbd>SHIFT</kbd> run (suspicious!) &nbsp; <kbd>E</kbd> steal / sit / use &nbsp; <kbd>1-4</kbd> emotes &nbsp; <kbd>SPACE</kbd> jump &nbsp; <kbd>DRAG</kbd> camera';
    h.classList.remove('hidden');
    clearTimeout(this.hintT);
    this.hintT = setTimeout(() => h.classList.add('hidden'), 14000);
  }

  startTutorial() {
    this.controlsHint();
    const k = this.touch;
    this.tut = k ? [
      ['🥸 You are a thief. <b>Blend in</b> with everyone!', 5],
      ['🕹️ Left thumb walks. Hold <kbd>RUN</kbd> to sprint - it looks suspicious!', 6],
      ['✨ Hold <kbd>✋</kbd> next to sparkly loot to steal it.', 6],
      ['👁 Running, jumping and stealing fill the eye meter.', 6],
      ['🙈 Don\'t steal while people are watching!', 5],
      ['😌 Sit, work or emote <kbd>😀</kbd> to calm down.', 6],
      ['🚪 Steal enough, then follow the arrows out!', 5],
    ] : [
      ['🥸 You are a thief hiding among ordinary people. <b>Look like everyone else.</b>', 5],
      [k ? 'Walk with the left stick. Hold <kbd>RUN</kbd> to sprint - but running looks suspicious!' : 'Walk with <kbd>WASD</kbd>. Holding <kbd>SHIFT</kbd> runs - but running looks <b>very</b> suspicious!', 6],
      ['✨ Sparkly objects are loot. Get close and <b>HOLD</b> ' + (k ? '<kbd>USE</kbd>' : '<kbd>E</kbd>') + ' to steal them.', 6],
      ['🕵️ The detective notices <b>running, jumping and stealing</b>. Watch the eye at the top!', 6],
      ['👁 Bystanders who see you steal will shout! Wait until nobody is looking.', 6],
      ['😌 Sit down, work, drink coffee (' + (k ? '<kbd>USE</kbd>' : '<kbd>E</kbd>') + ') or emote (' + (k ? 'left buttons' : '<kbd>1-4</kbd>') + ') to calm suspicion.', 7],
      ['🚪 Steal enough loot, then escape through the glowing exit!', 5],
    ];
    this.tutStep = 0;
    this.tutT = 0;
    this.tutDelay = 3.2; // let the level title finish first
    $('tutorial').classList.add('hidden');
    $('tut-text').innerHTML = this.tut[0][0];
  }
  updateTutorial(dt) {
    if (this.tutStep < 0 || this.game.state !== 'play') return;
    if (this.tutDelay > 0) {
      this.tutDelay -= dt;
      if (this.tutDelay <= 0) $('tutorial').classList.remove('hidden');
      return;
    }
    this.tutT += dt;
    const [, d] = this.tut[this.tutStep];
    $('tut-fill').style.width = Math.min(100, (this.tutT / d) * 100) + '%';
    if (this.tutT >= d) {
      this.tutStep++;
      this.tutT = 0;
      if (this.tutStep >= this.tut.length) { this.tutStep = -1; $('tutorial').classList.add('hidden'); return; }
      $('tut-text').innerHTML = this.tut[this.tutStep][0];
    }
  }

  // short: optional phone-length version of the message
  toast(text, cls = '', dur = 2, short = null) {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.textContent = this.touch && short ? short : text;
    box.appendChild(el);
    while (box.children.length > (this.touch ? 2 : 3)) box.removeChild(box.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, dur * 1000);
  }
  flashReason(text) {
    const el = $('sus-reason');
    if (el.textContent !== text) el.textContent = text;
    el.classList.add('on');
    this.reasonT = 0.6;
  }
  busted(lives) {
    $('busted-banner').classList.remove('hidden');
    $('busted-sub').textContent = lives > 0 ? `${lives} ${lives === 1 ? 'disguise' : 'disguises'} left...` : 'Out of disguises!';
    setTimeout(() => $('busted-banner').classList.add('hidden'), 2500);
  }

  // ---- exit guidance banner ----
  exitGuide(label, dist) {
    const el = $('exit-guide');
    if (!label) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); this.egLabel = null; return; }
    if (el.classList.contains('hidden')) el.classList.remove('hidden');
    if (this.egLabel !== label) { this.egLabel = label; $('eg-text').textContent = this.touch ? 'EXIT' : `Escape! Follow the green arrows to the ${label}`; }
    const d = dist < 2.5 ? 'almost there!' : Math.round(dist) + ' m';
    const de = $('eg-dist');
    if (de.textContent !== d) de.textContent = d;
  }

  // ---- minimap ----
  buildMinimapBase(L) {
    const B = L.bounds;
    const ppm = 8; // pixels per metre
    const w = Math.ceil((B.x1 - B.x0) * ppm), h = Math.ceil((B.z1 - B.z0) * ppm);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    x.fillStyle = 'rgba(60,64,72,0.55)'; x.fillRect(0, 0, w, h);
    for (const c of L.colliders) {
      x.fillStyle = c.kind === 'wall' ? 'rgba(235,228,210,0.95)' : c.kind === 'glass' ? 'rgba(140,200,240,0.8)' : c.h > 1.4 ? 'rgba(150,140,125,0.85)' : 'rgba(110,105,98,0.7)';
      x.fillRect((c.x0 - B.x0) * ppm, (c.z0 - B.z0) * ppm, Math.max(1, (c.x1 - c.x0) * ppm), Math.max(1, (c.z1 - c.z0) * ppm));
    }
    for (const c of L.visBlockers) { x.fillStyle = 'rgba(90,140,60,0.6)'; x.fillRect((c.x0 - B.x0) * ppm, (c.z0 - B.z0) * ppm, (c.x1 - c.x0) * ppm, (c.z1 - c.z0) * ppm); }
    this.mmBase = { cv, ppm, B };
  }
  drawMinimap() {
    const g = this.game, L = g.level, ctx = this.mm, M = this.mmBase;
    if (!M || !g.player) return;
    const W = 300, R = 150, scale = 1.55; // canvas px per base px
    const pp = g.player.p.pos;
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate(g.camYaw);
    ctx.scale(scale, scale);
    ctx.translate(-(pp.x - M.B.x0) * M.ppm, -(pp.z - M.B.z0) * M.ppm);
    ctx.drawImage(M.cv, 0, 0);
    const toPx = (x, z) => [(x - M.B.x0) * M.ppm, (z - M.B.z0) * M.ppm];
    // security cameras
    for (const c of L.cameras) {
      const [cx, cz] = toPx(c.x, c.z);
      ctx.fillStyle = c.sees ? 'rgba(255,60,60,0.35)' : 'rgba(255,220,120,0.18)';
      ctx.beginPath(); ctx.moveTo(cx, cz);
      ctx.arc(cx, cz, c.range * M.ppm, Math.PI / 2 - c.yaw - c.fov, Math.PI / 2 - c.yaw + c.fov);
      ctx.fill();
    }
    // hunters with vision cones
    for (const h of g.hunters) {
      const [hx, hz] = toPx(h.p.pos.x, h.p.pos.z);
      const yaw = h.lookYaw();
      const col = h.state === 'chase' ? 'rgba(255,40,40,0.38)' : h.sees ? 'rgba(255,200,40,0.32)' : 'rgba(255,90,90,0.16)';
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(hx, hz);
      const rr = h.range * M.ppm * (L.def.dark && !h.flashlight ? 0.75 : 1);
      ctx.arc(hx, hz, rr, Math.PI / 2 - yaw - h.fov, Math.PI / 2 - yaw + h.fov);
      ctx.closePath(); ctx.fill();
    }
    for (const l of L.loot) {
      if (l.stolen) continue;
      const [lx, lz] = toPx(l.x, l.z);
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx, lz, 5, 0, 7); ctx.fill(); ctx.stroke();
    }
    const guide = g.guide && L.exit && L.exit.open && g.guide.path ? g.guide : null;
    if (guide) {
      // route to the exit
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(...toPx(pp.x, pp.z));
      for (const q of guide.path) ctx.lineTo(...toPx(q[0], q[1]));
      ctx.strokeStyle = 'rgba(14,58,22,0.9)'; ctx.lineWidth = 7 / scale; ctx.stroke();
      ctx.setLineDash([6 / scale, 5 / scale]); ctx.lineDashOffset = -(g.time * 18) / scale;
      ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 3.5 / scale; ctx.stroke();
      ctx.setLineDash([]);
    }
    if (L.exit) {
      const [ex, ez] = toPx(L.exit.x, L.exit.z);
      if (L.exit.open) {
        const pr = 9 + Math.sin(g.time * 5) * 3;
        ctx.fillStyle = 'rgba(91,227,106,0.35)'; ctx.beginPath(); ctx.arc(ex, ez, pr + 6, 0, 7); ctx.fill();
        ctx.fillStyle = '#5be36a'; ctx.strokeStyle = '#0e3a16'; ctx.lineWidth = 2;
        ctx.fillRect(ex - 7, ez - 7, 14, 14); ctx.strokeRect(ex - 7, ez - 7, 14, 14);
      } else {
        ctx.fillStyle = 'rgba(150,150,150,0.6)';
        ctx.fillRect(ex - 6, ez - 6, 12, 12);
      }
    }
    for (const d of L.disguises) {
      const [dx, dz] = toPx(d.x, d.z);
      ctx.fillStyle = '#4db6ff'; ctx.beginPath(); ctx.arc(dx, dz, 4, 0, 7); ctx.fill();
    }
    for (const h of g.hunters) {
      const [hx, hz] = toPx(h.p.pos.x, h.p.pos.z);
      ctx.fillStyle = '#ff3b3b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hx, hz, 5.5, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    // exit beyond the map edge: arrow on the rim pointing at it
    if (guide) {
      const dx = (L.exit.x - pp.x) * M.ppm * scale, dz = (L.exit.z - pp.z) * M.ppm * scale;
      const c = Math.cos(g.camYaw), s2 = Math.sin(g.camYaw);
      const rx = dx * c - dz * s2, rz = dx * s2 + dz * c;
      const rd = Math.hypot(rx, rz);
      if (rd > R - 16) {
        const ang = Math.atan2(rz, rx);
        ctx.save();
        ctx.translate(R + Math.cos(ang) * (R - 16), R + Math.sin(ang) * (R - 16));
        ctx.rotate(ang + Math.PI / 2);
        const k = 1 + Math.sin(g.time * 6) * 0.12;
        ctx.scale(k, k);
        ctx.fillStyle = '#5be36a'; ctx.strokeStyle = '#0e3a16'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(11, 7); ctx.lineTo(-11, 7); ctx.closePath(); ctx.stroke(); ctx.fill();
        ctx.restore();
      }
    }
    // player arrow (always centre)
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate(-(g.player.p.yaw - g.camYaw) + Math.PI);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }

  useButton(label, prog) {
    const l = $('t-use-label');
    if (l.textContent !== label) l.textContent = label;
    $('t-interact').style.setProperty('--p', prog.toFixed(3));
  }

  update(dt) {
    const g = this.game;
    if (!g.player || g.state === 'menu') return;
    this.updateTutorial(dt);
    // suspicion
    const s = g.suspicion;
    const chasing = g.hunters.some((h) => h.state === 'chase');
    const searching = g.hunters.some((h) => h.state === 'search');
    $('sus-fill').style.width = s.toFixed(1) + '%';
    $('sus-fill').style.backgroundPosition = '0 0';
    let label = chasing ? 'WANTED!' : searching ? 'SEARCHING' : s >= 70 ? 'SUSPICIOUS' : s >= 35 ? 'CURIOUS' : s > 5 ? 'NOTICED' : 'UNNOTICED';
    // phones have no room for a second line: the reason replaces the label for a moment
    const why = this.touch && !chasing && this.reasonT > 0 ? $('sus-reason').textContent : '';
    if (why) label = why.toUpperCase();
    const le = $('sus-label');
    if (le.textContent !== label) le.textContent = label;
    le.style.color = chasing || why ? '#ff6b6b' : s >= 70 ? '#ff8a4d' : s >= 35 ? '#ffd23f' : '#9af0a4';
    $('sus').classList.toggle('alarm', chasing);
    $('sus').classList.toggle('watched', !!g.seen);
    $('sus-lid').style.height = (chasing ? 0 : 62 - s * 0.6) + '%';
    const watcher = g.hunters.find((h) => h.sees);
    if (watcher) {
      const a = Math.atan2(watcher.p.pos.x - g.player.p.pos.x, watcher.p.pos.z - g.player.p.pos.z) - g.camYaw;
      $('sus-pupil').style.transform = `translate(${(-Math.sin(a) * 9).toFixed(1)}px, ${(Math.cos(a) * 3).toFixed(1)}px)`;
    } else $('sus-pupil').style.transform = 'translate(0,0)';
    this.reasonT -= dt;
    if (this.reasonT <= 0) $('sus-reason').classList.remove('on');
    // timer
    const te = $('timer');
    te.textContent = fmtTime(g.timeLeft);
    te.classList.toggle('low', g.timeLeft < 30);
    $('run-cash').textContent = fmtCash(g.runCash);
    $('stamina-fill').style.width = (g.player.stamina * 100).toFixed(0) + '%';
    // emote buttons
    const emoteIdx = ['wave', 'phone', 'stretch', 'dance'].indexOf(g.player.emote);
    document.querySelectorAll('.emote').forEach((b, i) => b.classList.toggle('on', i === emoteIdx));
    if (this.touch) {
      $('t-sprint').style.setProperty('--sta', g.player.stamina.toFixed(3));
      const ic = emoteIdx >= 0 ? ['👋', '📱', '🙆', '🕺'][emoteIdx] : '😀';
      const ti = $('emote-toggle-ic');
      if (ti.textContent !== ic) ti.textContent = ic;
    }
    // prompt
    const pl = g.player;
    const pr = $('prompt');
    const t = pl.target;
    if (g.state === 'play' && t && (pl.state === 'free' || pl.state === 'steal')) {
      pr.classList.remove('hidden');
      $('prompt-text').textContent = t.label;
      let sub = '';
      if (t.kind === 'loot') {
        sub = `$${t.obj.value} • HOLD`;
        if (g.watchers > 0) sub = `👁 ${g.watchers} watching!`;
        else if (g.seen) sub = '🕵️ Detective is looking!';
      } else if (t.kind === 'spot') sub = 'Blend in';
      $('prompt-sub').textContent = sub;
      pr.classList.toggle('danger', t.kind === 'loot' && (g.watchers > 0 || g.seen));
      const prog = t.kind === 'loot' ? (t.obj.progress || 0) : 0;
      $('prompt-ring').style.strokeDashoffset = (107 * (1 - prog)).toFixed(1);
      if (this.touch) this.useButton(t.kind === 'loot' ? 'STEAL' : t.kind === 'spot' ? 'BLEND' : 'USE', prog);
    } else if (g.state === 'play' && pl.state === 'act') {
      pr.classList.remove('hidden');
      $('prompt-text').textContent = 'Blending in...';
      $('prompt-sub').textContent = 'Move to leave';
      pr.classList.remove('danger');
      $('prompt-ring').style.strokeDashoffset = 107;
      if (this.touch) this.useButton('USE', 0);
    } else {
      pr.classList.add('hidden');
      if (this.touch) this.useButton('USE', 0);
    }
    // detective icons
    for (const h of g.hunters) {
      const b = this.iconBubbles.get(h);
      if (h.icon) {
        if (!b || b.t > b.dur - 0.2 || b.el.textContent !== h.icon) {
          const nb = g.fx.bubble(h.p, h.icon, 999, 'icon', 0.55);
          nb.el.classList.toggle('alarm', h.icon === '!');
          this.iconBubbles.set(h, nb);
        }
      } else if (b) { b.t = b.dur; this.iconBubbles.delete(h); }
    }
    this.mmT = (this.mmT || 0) - dt;
    if (this.mmT <= 0) { this.mmT = 1 / 30; this.drawMinimap(); }
    void clamp;
  }
}
