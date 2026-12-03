// Detailed procedural props. Every function adds geometry to the level's static batch,
// registers colliders, and creates activity spots where it makes sense.
import * as THREE from 'three';
import { screenTex, whiteboardTex, paintingTex, posterTex, clockTex, signTex } from '../gfx/textures.js';

export function toWorld(x, z, ry, lx, lz) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [x + lx * c + lz * s, z - lx * s + lz * c];
}
export function spotAt(L, x, z, ry, lx, lz, lry, spec) {
  const [wx, wz] = toWorld(x, z, ry, lx, lz);
  return L.addSpot({ ...spec, x: wx, z: wz, ry: ry + lry });
}

const pick = (r, a) => a[Math.floor(r() * a.length)];
const METAL = '#8a8e96', DARK = '#2a2b30', CHROME = '#c8ccd2';

// ------------------------------------------------------------------ chairs
export function officeChair(L, x, z, ry, color = '#3a3d48', spot = null) {
  const p = L.b.at(x, 0, z, ry);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const q = p.at(0, 0, 0, a);
    q.box(0.04, 0.035, 0.3, DARK, 0, 0.085, 0.15);
    q.cyl(0.028, 0.028, 0.03, '#151515', 0, 0.03, 0.29, { rz: Math.PI / 2, seg: 10 });
    q.cyl(0.012, 0.012, 0.05, DARK, 0, 0.06, 0.29, {});
  }
  p.cyl(0.05, 0.06, 0.06, DARK, 0, 0.1, 0);
  p.cyl(0.025, 0.025, 0.28, CHROME, 0, 0.26, 0, { mat: 'metal' });
  p.box(0.3, 0.04, 0.26, DARK, 0, 0.4, 0);
  p.rbox(0.5, 0.09, 0.48, 0.04, color, 0, 0.46, 0.02);
  p.box(0.06, 0.26, 0.04, DARK, 0, 0.55, -0.24);
  p.rbox(0.46, 0.5, 0.08, 0.04, color, 0, 0.88, -0.27, { rx: -0.08 });
  p.rbox(0.42, 0.12, 0.05, 0.02, color, 0, 0.66, -0.24, { rx: -0.05 });
  for (const s of [-1, 1]) {
    p.box(0.03, 0.2, 0.03, DARK, s * 0.25, 0.58, 0.0);
    p.rbox(0.06, 0.035, 0.26, 0.015, '#1e1e22', s * 0.25, 0.69, 0.02);
  }
  L.rectCollider(x, z, 0.5, 0.5, ry, 0.9, 'prop', 0.08);
  if (spot) return spotAt(L, x, z, ry, 0, 0.02, 0, { sit: true, ...spot });
  return null;
}

export function woodChair(L, x, z, ry, color = '#7a5232', seatColor = null, spot = null) {
  const p = L.b.at(x, 0, z, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.04, 0.45, 0.04, color, sx * 0.19, 0.225, sz * 0.19);
  p.rbox(0.46, 0.05, 0.46, 0.015, color, 0, 0.47, 0);
  if (seatColor) p.rbox(0.4, 0.04, 0.4, 0.02, seatColor, 0, 0.51, 0.01);
  for (const sx of [-1, 1]) p.box(0.04, 0.5, 0.04, color, sx * 0.19, 0.74, -0.2);
  for (let i = 0; i < 3; i++) p.box(0.38, 0.05, 0.025, color, 0, 0.62 + i * 0.13, -0.2);
  L.rectCollider(x, z, 0.46, 0.46, ry, 0.9, 'prop', 0.08);
  if (spot) return spotAt(L, x, z, ry, 0, 0.0, 0, { sit: true, ...spot });
  return null;
}

// ------------------------------------------------------------------ desks
export function desk(L, x, z, ry, opt = {}) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  const top = opt.top || '#c9b08a', leg = opt.leg || '#4a4d55';
  p.rbox(1.5, 0.05, 0.75, 0.015, top, 0, 0.75, 0);
  p.box(1.52, 0.02, 0.77, '#8a7050', 0, 0.72, 0);
  for (const s of [-1, 1]) {
    p.box(0.05, 0.72, 0.65, leg, s * 0.7, 0.36, 0, { mat: 'metal' });
    p.box(0.08, 0.03, 0.7, leg, s * 0.7, 0.015, 0, { mat: 'metal' });
  }
  p.box(1.3, 0.4, 0.02, leg, 0, 0.5, -0.33, { mat: 'metal' });
  // drawer pedestal
  p.box(0.4, 0.62, 0.6, '#b8a07a', 0.48, 0.31, 0.0);
  for (let i = 0; i < 3; i++) {
    p.box(0.36, 0.17, 0.01, '#c9b08a', 0.48, 0.12 + i * 0.2, 0.305);
    p.box(0.12, 0.015, 0.02, CHROME, 0.48, 0.17 + i * 0.2, 0.315, { mat: 'metal' });
  }
  // desk divider
  if (opt.divider !== false) {
    p.box(1.5, 0.45, 0.05, opt.divColor || '#5a6a7a', 0, 1.0, -0.4);
    p.box(1.52, 0.03, 0.06, '#3a3d45', 0, 1.235, -0.4);
    // pinned notes
    for (let i = 0; i < 4; i++) p.box(0.08, 0.08, 0.005, pick(r, ['#ffe66a', '#ff9ac8', '#9ae6ff', '#ffffff']), -0.6 + r() * 1.2, 0.95 + r() * 0.2, -0.372, { rz: (r() - 0.5) * 0.4 });
  }
  // monitor
  if (opt.monitor !== false) {
    const m = p.at(-0.1, 0.775, -0.12, (r() - 0.5) * 0.3);
    m.box(0.22, 0.015, 0.16, DARK, 0, 0.008, 0);
    m.box(0.04, 0.26, 0.03, DARK, 0, 0.14, -0.02);
    m.rbox(0.62, 0.4, 0.04, 0.012, '#18191d', 0, 0.42, 0);
    const kinds = ['code', 'sheet', 'chart', 'game'];
    const kind = opt.screen || pick(r, kinds);
    L.texMat('scr_' + kind, screenTex(kind, 3), { basic: true });
    m.plane(0.57, 0.35, '#ffffff', 0, 0.42, 0.021, { mat: 'scr_' + kind });
    // sticky notes on bezel
    m.box(0.05, 0.05, 0.004, '#ffe66a', 0.27, 0.58, 0.022, { rz: 0.2 });
    m.box(0.012, 0.012, 0.005, '#40ff60', 0.26, 0.235, 0.022, { mat: 'glow' });
  }
  // keyboard with key rows
  const k = p.at(-0.1, 0.775, 0.14);
  k.rbox(0.46, 0.022, 0.15, 0.008, '#2c2d32', 0, 0.011, 0);
  for (let row = 0; row < 4; row++) k.box(0.42, 0.012, 0.024, '#4a4b52', 0, 0.026, -0.05 + row * 0.034);
  // mouse + pad
  p.box(0.22, 0.004, 0.19, '#1f3a5a', 0.3, 0.777, 0.14);
  p.sph(0.03, '#e0e0e0', 0.3, 0.787, 0.14, { sx: 0.8, sy: 0.45, sz: 1.3 });
  // mug, papers, pens, photo, plant
  if (r() < 0.75) {
    const mc = pick(r, ['#c0392b', '#ffffff', '#2c7fb8', '#f1c40f', '#27ae60']);
    p.cyl(0.04, 0.036, 0.1, mc, -0.55, 0.825, 0.12, { seg: 12 });
    p.tor(0.028, 0.008, mc, -0.505, 0.83, 0.12, { ry: Math.PI / 2, ts: 10 });
    p.cyl(0.034, 0.034, 0.004, '#3a2414', -0.55, 0.872, 0.12, { seg: 12 });
  }
  for (let i = 0; i < 3; i++) p.box(0.21, 0.003, 0.29, '#f4f4ee', 0.35 + r() * 0.05, 0.777 + i * 0.004, -0.15, { ry: (r() - 0.5) * 0.4 });
  p.cyl(0.035, 0.035, 0.1, '#3a3a40', 0.6, 0.825, -0.22, { seg: 10, open: false });
  for (let i = 0; i < 3; i++) p.cyl(0.006, 0.006, 0.14, pick(r, ['#2050c0', '#c02020', '#202020']), 0.59 + i * 0.012, 0.88, -0.22, { rz: (i - 1) * 0.15 });
  if (r() < 0.5) {
    p.box(0.13, 0.16, 0.015, '#3a2a1a', -0.58, 0.86, -0.18, { rx: -0.2 });
    p.box(0.1, 0.12, 0.005, pick(r, ['#8ab0d0', '#d0b08a', '#a0d08a']), -0.58, 0.865, -0.17, { rx: -0.2 });
  } else {
    p.cyl(0.04, 0.032, 0.06, '#c86a3a', -0.58, 0.805, -0.2, { seg: 10 });
    p.cap(0.025, 0.06, '#4a8a3a', -0.58, 0.88, -0.2, { rs: 8 });
    p.cap(0.015, 0.03, '#4a8a3a', -0.55, 0.88, -0.2, { rz: -0.8, rs: 6 });
  }
  L.rectCollider(x, z, 1.5, 0.8, ry, 0.78);
  // chair + typing spot
  if (opt.chair !== false) {
    const [cx, cz] = toWorld(x, z, ry, -0.1, 0.62);
    const s = officeChair(L, cx, cz, ry + Math.PI, opt.chairColor || pick(r, ['#3a3d48', '#2a3a5a', '#5a2a2a', '#2a4a3a']));
    void s;
    return L.addSpot({ type: 'desk', anim: 'sitType', x: cx, z: cz, ry: ry + Math.PI, sit: true, dur: [8, 18], label: 'Pretend to work' });
  }
  return null;
}

// ------------------------------------------------------------------ sofa
export function sofa(L, x, z, ry, color = '#e6dccb', seats = 3, opt = {}) {
  const p = L.b.at(x, 0, z, ry);
  const w = seats * 0.62 + 0.3;
  const dark = new THREE.Color(color).multiplyScalar(0.82).getStyle();
  // base & legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.cyl(0.025, 0.02, 0.1, '#4a3020', sx * (w / 2 - 0.1), 0.05, sz * 0.32, { seg: 8 });
  p.rbox(w, 0.22, 0.86, 0.05, dark, 0, 0.21, 0);
  for (let i = 0; i < seats; i++) {
    const cx = -((seats - 1) * 0.62) / 2 + i * 0.62;
    p.rbox(0.6, 0.15, 0.62, 0.06, color, cx, 0.39, 0.08, { seg: 3 });
    p.rbox(0.58, 0.44, 0.2, 0.08, color, cx, 0.66, -0.3, { rx: -0.12, seg: 3 });
    p.sph(0.012, dark, cx, 0.67, -0.19, {});
  }
  for (const s of [-1, 1]) {
    p.rbox(0.18, 0.52, 0.86, 0.07, dark, s * (w / 2 - 0.08), 0.36, 0, { seg: 3 });
  }
  p.rbox(w, 0.5, 0.15, 0.05, dark, 0, 0.55, -0.37);
  if (opt.pillow !== false) {
    p.rbox(0.36, 0.34, 0.12, 0.08, opt.pillowColor || '#c0703a', -(w / 2 - 0.35), 0.62, -0.15, { rz: 0.2, rx: -0.3, seg: 3 });
  }
  L.rectCollider(x, z, w, 0.86, ry, 0.8, 'prop', 0.05);
  const spots = [];
  for (let i = 0; i < seats; i++) {
    const cx = -((seats - 1) * 0.62) / 2 + i * 0.62;
    spots.push(spotAt(L, x, z, ry, cx, 0.12, 0, { type: 'sofa', anim: pick(L.rng, ['sit', 'sit', 'sitPhone']), sit: true, dur: [10, 22], label: 'Sit' }));
  }
  return spots;
}

export function coffeeTable(L, x, z, ry, w = 1.1, d = 0.6) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.rbox(w, 0.05, d, 0.02, '#5a3a24', 0, 0.42, 0);
  p.rbox(w - 0.1, 0.03, d - 0.1, 0.01, '#4a2e1c', 0, 0.12, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.05, 0.42, 0.05, '#3a2414', sx * (w / 2 - 0.06), 0.21, sz * (d / 2 - 0.06));
  for (let i = 0; i < 3; i++) p.box(0.22, 0.01, 0.3, pick(r, ['#c03a3a', '#3a6ac0', '#f0d040', '#f0f0f0']), -0.2 + i * 0.05, 0.45 + i * 0.01, 0.02, { ry: (r() - 0.5) * 0.6 });
  p.lathe([[0, 0], [0.05, 0], [0.07, 0.06], [0.04, 0.16], [0.03, 0.2], [0, 0.2]], '#3a8a9a', 0.3, 0.445, 0, { mat: 'gloss', seg: 12 });
  for (let i = 0; i < 4; i++) p.cyl(0.006, 0.006, 0.2, '#4a7a3a', 0.3 + (r() - 0.5) * 0.05, 0.7, (r() - 0.5) * 0.05, { rz: (r() - 0.5) * 0.4 });
  for (let i = 0; i < 4; i++) p.sph(0.03, pick(r, ['#ff6a8a', '#ffd04a', '#ffffff']), 0.3 + (r() - 0.5) * 0.1, 0.8 + r() * 0.04, (r() - 0.5) * 0.1, {});
  L.rectCollider(x, z, w, d, ry, 0.45);
}

// ------------------------------------------------------------------ plants
export function plant(L, x, z, kind = 'spiky', scale = 1, potColor = '#c0392b') {
  const r = L.rng;
  const p = L.b.at(x, 0, z, r() * 6, 0, 0, scale);
  p.lathe([[0, 0], [0.14, 0], [0.17, 0.04], [0.2, 0.36], [0.21, 0.4], [0.18, 0.4], [0, 0.38]], potColor, 0, 0, 0, { seg: 14 });
  p.tor(0.2, 0.02, new THREE.Color(potColor).multiplyScalar(0.85).getStyle(), 0, 0.39, 0, { rx: Math.PI / 2, ts: 16 });
  p.cyl(0.18, 0.18, 0.02, '#3a2a1a', 0, 0.37, 0, { seg: 14 });
  if (kind === 'spiky') {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + r() * 0.3;
      const tilt = 0.35 + r() * 0.55;
      const len = 0.5 + r() * 0.35;
      const q = p.at(0, 0.38, 0, a);
      q.box(0.07, len, 0.012, i % 2 ? '#4f9a3a' : '#3f8a32', 0, len / 2, 0, { rx: tilt, mat: 'leaf' });
      q.cone(0.035, 0.12, '#5aa842', 0, len * Math.cos(tilt) + 0.04, len * Math.sin(tilt) + 0.02, { rx: tilt, seg: 4, mat: 'leaf' });
    }
  } else if (kind === 'bush') {
    for (let i = 0; i < 9; i++) p.ico(0.16 + r() * 0.08, pick(r, ['#3f7a35', '#4a8a3a', '#356a2e']), (r() - 0.5) * 0.25, 0.5 + r() * 0.35, (r() - 0.5) * 0.25, { mat: 'flat', detail: 1 });
  } else if (kind === 'palm') {
    p.cyl(0.03, 0.04, 0.9, '#7a5a3a', 0, 0.8, 0, { seg: 8 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const q = p.at(0, 1.22, 0, a);
      for (let s = 0; s < 4; s++) q.box(0.16 - s * 0.03, 0.01, 0.16, '#3f8a3a', 0, -s * s * 0.03, 0.1 + s * 0.14, { rx: 0.2 + s * 0.15, mat: 'leaf' });
    }
  } else if (kind === 'monstera') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + r();
      const q = p.at(0, 0.38, 0, a);
      const h = 0.3 + r() * 0.4;
      q.cyl(0.008, 0.008, h, '#3a6a2a', 0, h / 2, 0.06, { rx: 0.25 });
      q.sph(0.16, '#2f7a3a', 0, h + 0.02, 0.06 + h * 0.25 + 0.08, { sy: 0.12, sx: 0.9, rx: 0.5, mat: 'leaf', ws: 10, hs: 6 });
    }
  } else if (kind === 'cactus') {
    p.cap(0.09, 0.3, '#4a8a4a', 0, 0.62, 0, { rs: 8 });
    p.cap(0.05, 0.12, '#4a8a4a', 0.12, 0.66, 0, { rz: -1.0, rs: 8 });
    p.cap(0.05, 0.1, '#4a8a4a', 0.17, 0.76, 0, { rs: 8 });
    p.sph(0.04, '#ff6a9a', 0, 0.86, 0, {});
  }
  L.addCollider(x - 0.22 * scale, z - 0.22 * scale, x + 0.22 * scale, z + 0.22 * scale, kind === 'palm' ? 1.6 : 1.0);
}

// ------------------------------------------------------------------ kitchenette
export function waterCooler(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(0.34, 1.0, 0.34, 0.03, '#ecebe6', 0, 0.5, 0);
  p.box(0.3, 0.12, 0.02, '#cfd0d0', 0, 0.75, 0.17);
  p.box(0.03, 0.05, 0.04, '#d03030', -0.06, 0.82, 0.18);
  p.box(0.03, 0.05, 0.04, '#3060d0', 0.06, 0.82, 0.18);
  p.box(0.2, 0.02, 0.1, '#909090', 0, 0.68, 0.17);
  p.lathe([[0, 0], [0.15, 0.02], [0.16, 0.1], [0.16, 0.38], [0.12, 0.44], [0.04, 0.48], [0.04, 0.52], [0, 0.52]], '#7ab8e8', 0, 1.0, 0, { mat: 'glass', seg: 16 });
  p.cyl(0.14, 0.14, 0.34, '#5aa8e8', 0, 1.2, 0, { seg: 16, mat: 'gloss' });
  p.cyl(0.035, 0.035, 0.3, '#f0f0f0', 0.21, 0.6, 0, { seg: 10 });
  L.rectCollider(x, z, 0.36, 0.36, ry, 1.5);
  return spotAt(L, x, z, ry, 0, 0.6, Math.PI, { type: 'cooler', anim: 'drink', dur: [6, 12], label: 'Drink water' });
}

export function counter(L, x, z, ry, w = 2.4, opt = {}) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.box(w, 0.86, 0.6, opt.cab || '#e8e2d6', 0, 0.43, 0);
  p.box(w + 0.04, 0.05, 0.64, opt.top || '#4a4a52', 0, 0.885, 0.0);
  p.box(w, 0.08, 0.04, '#2a2a2a', 0, 0.04, 0.28);
  const n = Math.round(w / 0.6);
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + (i + 0.5) * (w / n);
    p.box(w / n - 0.03, 0.62, 0.01, opt.door || '#f2ede2', cx, 0.48, 0.302);
    p.box(0.12, 0.015, 0.02, CHROME, cx, 0.74, 0.31, { mat: 'metal' });
  }
  // sink
  if (opt.sink) {
    p.box(0.5, 0.02, 0.38, '#9aa0a6', opt.sink, 0.905, 0, { mat: 'metal' });
    p.box(0.44, 0.03, 0.32, '#6a7076', opt.sink, 0.9, 0, { mat: 'metal' });
    p.cyl(0.015, 0.015, 0.25, CHROME, opt.sink, 1.02, -0.2, { mat: 'metal' });
    p.cyl(0.012, 0.012, 0.16, CHROME, opt.sink, 1.14, -0.13, { rx: Math.PI / 2, mat: 'metal' });
  }
  // upper cabinets
  if (opt.upper !== false) {
    p.box(w, 0.7, 0.35, opt.cab || '#e8e2d6', 0, 1.85, -0.12);
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + (i + 0.5) * (w / n);
      p.box(w / n - 0.03, 0.64, 0.01, opt.door || '#f2ede2', cx, 1.85, 0.056);
      p.box(0.015, 0.1, 0.02, CHROME, cx + (i % 2 ? -0.2 : 0.2) * (w / n / 0.6), 1.65, 0.065, { mat: 'metal' });
    }
  }
  // stuff on top
  for (let i = 0; i < 3; i++) p.cyl(0.04, 0.035, 0.1, pick(r, ['#c0392b', '#f0f0f0', '#2c7fb8']), -w / 2 + 0.2 + i * 0.1, 0.96, 0.15, { seg: 10 });
  L.rectCollider(x, z, w, 0.62, ry, 0.95);
}

export function coffeeMachine(L, x, z, ry, y = 0.91) {
  const p = L.b.at(x, y, z, ry);
  p.rbox(0.32, 0.42, 0.3, 0.03, '#2a2a2e', 0, 0.21, 0);
  p.box(0.26, 0.1, 0.02, '#1a1a1e', 0, 0.33, 0.155);
  p.box(0.08, 0.03, 0.01, '#40d0ff', -0.05, 0.34, 0.166, { mat: 'glow' });
  for (let i = 0; i < 3; i++) p.cyl(0.012, 0.012, 0.01, ['#f04040', '#40f040', '#f0c040'][i], 0.05 + i * 0.03, 0.34, 0.166, { rx: Math.PI / 2, mat: 'glow', seg: 8 });
  p.box(0.2, 0.02, 0.12, '#555', 0, 0.02, 0.1);
  p.lathe([[0, 0], [0.07, 0], [0.08, 0.1], [0.06, 0.15], [0, 0.15]], '#6a4020', 0, 0.03, 0.08, { mat: 'glass', seg: 12 });
  p.cyl(0.075, 0.075, 0.05, '#3a2010', 0, 0.06, 0.08, { seg: 12 });
  p.box(0.05, 0.08, 0.015, '#1a1a1a', 0.1, 0.12, 0.13);
}

export function microwave(L, x, z, ry, y = 0.91) {
  const p = L.b.at(x, y, z, ry);
  p.rbox(0.5, 0.3, 0.36, 0.02, '#e0e0e0', 0, 0.15, 0);
  p.box(0.32, 0.22, 0.01, '#1a1a1a', -0.06, 0.15, 0.18, { mat: 'gloss' });
  p.box(0.08, 0.04, 0.01, '#40ff80', 0.17, 0.24, 0.182, { mat: 'glow' });
  for (let i = 0; i < 6; i++) p.box(0.025, 0.02, 0.01, '#888', 0.155 + (i % 2) * 0.035, 0.18 - Math.floor(i / 2) * 0.03, 0.182);
}

export function fridge(L, x, z, ry) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.rbox(0.75, 1.9, 0.7, 0.04, '#e9e9e6', 0, 0.95, 0);
  p.box(0.74, 0.01, 0.01, '#bbb', 0, 1.3, 0.355);
  p.box(0.03, 0.3, 0.04, CHROME, 0.3, 1.5, 0.37, { mat: 'metal' });
  p.box(0.03, 0.4, 0.04, CHROME, 0.3, 0.9, 0.37, { mat: 'metal' });
  for (let i = 0; i < 6; i++) p.box(0.07, 0.07, 0.008, pick(r, ['#ff6a6a', '#6aff8a', '#ffd04a', '#6ab0ff', '#ffffff']), -0.2 + r() * 0.35, 1.0 + r() * 0.6, 0.355, { rz: (r() - 0.5) * 0.5 });
  L.rectCollider(x, z, 0.75, 0.7, ry, 1.9);
}

export function vendingMachine(L, x, z, ry) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.rbox(1.0, 1.95, 0.8, 0.03, '#c0302a', 0, 0.975, 0);
  p.box(0.68, 1.4, 0.02, '#202830', -0.1, 1.15, 0.4);
  p.box(0.66, 1.38, 0.01, '#a8d0f0', -0.1, 1.15, 0.412, { mat: 'glass' });
  for (let row = 0; row < 5; row++) {
    p.box(0.64, 0.015, 0.3, '#888', -0.1, 0.55 + row * 0.27, 0.25);
    for (let c = 0; c < 5; c++) {
      const col = pick(r, ['#ffcc33', '#ff5533', '#33aaff', '#66dd44', '#ff66cc', '#ffffff', '#8844ff']);
      if (r() < 0.5) p.cyl(0.035, 0.035, 0.13, col, -0.36 + c * 0.13, 0.63 + row * 0.27, 0.28, { seg: 8 });
      else p.box(0.09, 0.15, 0.03, col, -0.36 + c * 0.13, 0.64 + row * 0.27, 0.3);
    }
  }
  p.box(0.22, 0.7, 0.02, '#1a1a1a', 0.36, 1.25, 0.4);
  for (let i = 0; i < 12; i++) p.box(0.04, 0.03, 0.01, '#d0d0d0', 0.31 + (i % 3) * 0.05, 1.45 - Math.floor(i / 3) * 0.05, 0.412);
  p.box(0.1, 0.05, 0.01, '#40ff60', 0.36, 1.53, 0.412, { mat: 'glow' });
  p.box(0.6, 0.18, 0.02, '#111', -0.1, 0.25, 0.41);
  p.box(0.9, 0.18, 0.02, '#ffd040', 0, 1.82, 0.41, { mat: 'glow' });
  L.rectCollider(x, z, 1.0, 0.8, ry, 1.95);
  L.lightPool(...toWorld(x, z, ry, 0, 0.9), '#ffd0a0', 2.2, 0.18);
  return spotAt(L, x, z, ry, 0, 0.75, Math.PI, { type: 'vending', anim: 'counter', dur: [4, 8], label: 'Buy snack' });
}

export function printer(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(0.9, 0.9, 0.65, 0.03, '#e4e2dc', 0, 0.45, 0);
  p.box(0.7, 0.2, 0.5, '#d4d2cc', 0, 1.0, -0.02);
  p.box(0.6, 0.02, 0.4, '#f8f8f6', 0, 1.115, -0.02);
  p.box(0.25, 0.12, 0.02, '#202020', 0.25, 0.98, 0.24, { rx: -0.5 });
  p.box(0.15, 0.06, 0.01, '#50c0ff', 0.25, 0.985, 0.255, { rx: -0.5, mat: 'glow' });
  for (let i = 0; i < 3; i++) {
    p.box(0.82, 0.2, 0.01, '#cfcdc6', 0, 0.17 + i * 0.22, 0.33);
    p.box(0.2, 0.02, 0.02, '#888', 0, 0.24 + i * 0.22, 0.34);
  }
  p.box(0.4, 0.03, 0.25, '#f6f6f2', -0.25, 0.86, 0.35);
  L.rectCollider(x, z, 0.9, 0.65, ry, 1.15);
  return spotAt(L, x, z, ry, 0, 0.75, Math.PI, { type: 'printer', anim: 'counter', dur: [5, 10], label: 'Make copies' });
}

export function filingCabinet(L, x, z, ry, color = '#7a8088') {
  const p = L.b.at(x, 0, z, ry);
  p.box(0.48, 1.3, 0.6, color, 0, 0.65, 0, { mat: 'metal' });
  for (let i = 0; i < 4; i++) {
    p.box(0.44, 0.29, 0.01, new THREE.Color(color).multiplyScalar(1.1).getStyle(), 0, 0.18 + i * 0.315, 0.302, { mat: 'metal' });
    p.box(0.14, 0.025, 0.03, CHROME, 0, 0.27 + i * 0.315, 0.31, { mat: 'metal' });
    p.box(0.08, 0.04, 0.005, '#f8f8f0', 0, 0.22 + i * 0.315, 0.31);
  }
  L.rectCollider(x, z, 0.48, 0.6, ry, 1.3);
}

export function bookshelf(L, x, z, ry, w = 1.2, h = 2.0, color = '#6a4428') {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.box(w, h, 0.04, new THREE.Color(color).multiplyScalar(0.8).getStyle(), 0, h / 2, -0.16);
  for (const s of [-1, 1]) p.box(0.04, h, 0.36, color, s * (w / 2 - 0.02), h / 2, 0);
  const shelves = Math.round(h / 0.4);
  for (let i = 0; i <= shelves; i++) p.box(w, 0.035, 0.36, color, 0, 0.02 + i * (h - 0.04) / shelves, 0);
  for (let i = 0; i < shelves; i++) {
    const y0 = 0.04 + i * (h - 0.04) / shelves;
    let bx = -w / 2 + 0.05;
    while (bx < w / 2 - 0.08) {
      const bw = 0.03 + r() * 0.04, bh = 0.2 + r() * 0.12;
      if (r() < 0.12) { bx += 0.08; continue; }
      const col = pick(r, ['#8a2a2a', '#2a4a8a', '#2a6a3a', '#c09a3a', '#5a2a6a', '#e0d8c0', '#3a3a3a', '#a05a2a']);
      const lean = r() < 0.08 ? 0.25 : 0;
      p.box(bw, bh, 0.24, col, bx + bw / 2, y0 + bh / 2, 0.02, { rz: lean });
      p.box(bw + 0.002, 0.012, 0.242, '#e8d8a0', bx + bw / 2, y0 + bh * 0.8, 0.02, { rz: lean });
      bx += bw + 0.004 + lean * 0.1;
    }
  }
  L.rectCollider(x, z, w, 0.38, ry, h);
  return spotAt(L, x, z, ry, 0, 0.7, Math.PI, { type: 'books', anim: 'read', dur: [6, 12], label: 'Browse books', prop: 'book' });
}

export function whiteboard(L, x, z, ry, onWall = true) {
  const p = L.b.at(x, 0, z, ry);
  L.texMat('wb', whiteboardTex(), { roughness: 0.3 });
  p.box(1.8, 1.0, 0.04, '#c8ccd0', 0, 1.5, 0, { mat: 'metal' });
  p.plane(1.72, 0.92, '#ffffff', 0, 1.5, 0.022, { mat: 'wb' });
  p.box(1.4, 0.03, 0.08, '#a8acb0', 0, 0.98, 0.04);
  for (let i = 0; i < 3; i++) p.cyl(0.01, 0.01, 0.12, ['#2050c0', '#c02a2a', '#1f8a3a'][i], -0.3 + i * 0.15, 1.005, 0.05, { rz: Math.PI / 2 });
  if (!onWall) {
    for (const s of [-1, 1]) {
      p.box(0.04, 1.9, 0.04, '#9aa0a6', s * 0.92, 0.95, 0);
      p.box(0.04, 0.04, 0.6, '#9aa0a6', s * 0.92, 0.05, 0);
    }
    L.rectCollider(x, z, 1.9, 0.6, ry, 1.9);
  }
  return spotAt(L, x, z, ry, 0.3, 0.85, Math.PI, { type: 'whiteboard', anim: 'point', dur: [5, 9], label: 'Explain the plan' });
}

export function wallArt(L, x, y, z, ry, kind = 'painting', seed = 1, w = 0.9, h = 0.7, frame = '#3a2614') {
  const p = L.b.at(x, y, z, ry);
  let key;
  if (kind === 'poster') { key = L.texMat('poster' + seed, posterTex(seed, ['TEAMWORK', 'SYNERGY', 'FOCUS', 'DREAM BIG'][seed % 4])); }
  else if (kind === 'clock') { key = L.texMat('clock', clockTex(), { roughness: 0.4 }); }
  else key = L.texMat('paint' + seed + kind, paintingTex(seed, kind === 'painting' ? ['abstract', 'landscape', 'portrait'][seed % 3] : kind));
  if (kind === 'clock') {
    p.cyl(0.2, 0.2, 0.05, '#2a2a2a', 0, 0, 0.02, { rx: Math.PI / 2, seg: 24 });
    p.add(new THREE.CircleGeometry(0.18, 24), '#ffffff', { z: 0.048, mat: key });
    return;
  }
  p.box(w + 0.08, h + 0.08, 0.04, frame, 0, 0, 0.02);
  p.box(w + 0.02, h + 0.02, 0.01, '#d8c890', 0, 0, 0.042);
  p.plane(w, h, '#ffffff', 0, 0, 0.048, { mat: key });
}

export function trashBin(L, x, z) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, r() * 6);
  p.lathe([[0, 0], [0.13, 0], [0.16, 0.38], [0.15, 0.38], [0.12, 0.02], [0, 0.02]], '#5a5e66', 0, 0, 0, { seg: 14, mat: 'metal' });
  for (let i = 0; i < 4; i++) p.ico(0.04, '#f4f4ee', (r() - 0.5) * 0.15, 0.34 + r() * 0.05, (r() - 0.5) * 0.15, { noise: 0.2 });
  L.addCollider(x - 0.16, z - 0.16, x + 0.16, z + 0.16, 0.4);
}

export function floorLamp(L, x, z, color = '#ffd8a0', light = true) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.16, 0.18, 0.03, DARK, 0, 0.015, 0, { seg: 16 });
  p.cyl(0.015, 0.015, 1.55, '#b89a5a', 0, 0.8, 0, { mat: 'metal' });
  p.lathe([[0.12, 0], [0.22, 0], [0.13, 0.3], [0.1, 0.3]], '#f0e0c0', 0, 1.45, 0, { seg: 16, mat: 'softglow' });
  p.sph(0.05, '#fff4d0', 0, 1.55, 0, { mat: 'glow' });
  L.addCollider(x - 0.18, z - 0.18, x + 0.18, z + 0.18, 1.7);
  if (light) L.pointLight(x, 1.6, z, color, 2.5, 7, true, 3.5);
}

export function rug(L, x, z, w, d, ry, c1 = '#7a3a2a', c2 = '#d0b080') {
  const p = L.b.at(x, 0.006, z, ry);
  p.box(w, 0.012, d, c1, 0, 0, 0, { mat: 'std' });
  p.box(w - 0.16, 0.014, d - 0.16, c2, 0, 0.001, 0);
  p.box(w - 0.32, 0.016, d - 0.32, c1, 0, 0.002, 0);
  p.box(w * 0.3, 0.018, d * 0.3, c2, 0, 0.003, 0, { ry: Math.PI / 4 });
}

export function tvOnWall(L, x, y, z, ry, kind = 'tv') {
  const p = L.b.at(x, y, z, ry);
  L.texMat('scr_' + kind, screenTex(kind, 5), { basic: true });
  p.rbox(1.6, 0.92, 0.06, 0.02, '#141416', 0, 0, 0.03);
  p.plane(1.52, 0.84, '#ffffff', 0, 0, 0.062, { mat: 'scr_' + kind });
}

export function serverRack(L, x, z, ry) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.box(0.7, 2.1, 0.9, '#1c1e24', 0, 1.05, 0, { mat: 'metal' });
  for (let i = 0; i < 14; i++) {
    const y = 0.2 + i * 0.13;
    p.box(0.62, 0.11, 0.02, '#2a2d36', 0, y, 0.45);
    for (let k = 0; k < 6; k++) if (r() < 0.6) p.box(0.015, 0.015, 0.01, pick(r, ['#30ff60', '#30ff60', '#ffb020', '#30a0ff', '#ff3030']), -0.27 + k * 0.03, y + 0.02, 0.462, { mat: 'glow' });
    p.box(0.25, 0.04, 0.005, '#111', 0.15, y - 0.01, 0.462);
  }
  L.rectCollider(x, z, 0.7, 0.9, ry, 2.1);
}

export function elevator(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.box(1.7, 2.6, 0.12, '#8a8e96', 0, 1.3, 0, { mat: 'metal' });
  p.box(0.25, 0.08, 0.02, '#111', 0, 2.45, 0.07);
  p.box(0.08, 0.05, 0.01, '#ff5030', 0, 2.45, 0.082, { mat: 'glow' });
  p.box(0.12, 0.25, 0.03, '#9aa0a6', 1.0, 1.2, 0.05, { mat: 'metal' });
  p.cyl(0.025, 0.025, 0.02, '#ffd050', 1.0, 1.25, 0.07, { rx: Math.PI / 2, mat: 'glow', seg: 10 });
  p.cyl(0.025, 0.025, 0.02, '#ffd050', 1.0, 1.15, 0.07, { rx: Math.PI / 2, mat: 'glow', seg: 10 });
  // doors: separate so they can slide open
  const mats = L.mats;
  const doors = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.69, 2.3, 0.05), mats.metal);
    g.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.geometry.attributes.position.count * 3).fill(0.75), 3));
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    holder.rotation.y = ry;
    g.position.set(s * 0.35, 1.15, 0.08);
    g.castShadow = true;
    holder.add(g);
    L.root.add(holder);
    doors.push(g);
  }
  return doors;
}

export function receptionDesk(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.lathe([[0.0, 0], [1.4, 0], [1.4, 1.05], [1.15, 1.05], [1.15, 0.0]], '#d8cdb8', 0, 0, 0, { seg: 20, phiStart: Math.PI / 2 + 0.6, phiLen: Math.PI - 1.2 });
  p.lathe([[1.1, 1.05], [1.48, 1.05], [1.48, 1.1], [1.1, 1.1]], '#5a3a24', 0, 0, 0, { seg: 20, phiStart: Math.PI / 2 + 0.55, phiLen: Math.PI - 1.1 });
  p.box(1.8, 0.04, 0.7, '#c9b08a', 0, 0.75, -0.9);
  p.cyl(0.04, 0.05, 0.05, '#d4b040', 0, 1.13, 1.28, { mat: 'metal' });
  p.sph(0.04, '#d4b040', 0, 1.16, 1.28, { tl: Math.PI / 2, mat: 'metal' });
  for (let i = 0; i < 3; i++) p.box(0.4, 0.06, 0.01, '#3a3a3a', -0.5 + i * 0.5, 0.6, 1.4);
  L.texMat('sign_lobby', signTex('WELCOME', '#2a3a4a', '#f0d080'));
  p.plane(1.2, 0.3, '#ffffff', 0, 0.55, 1.42, { mat: 'sign_lobby' });
  L.rectCollider(x, z + Math.cos(ry) * 0.2, 2.8, 1.6, ry, 1.1);
}

export function safe(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(0.8, 1.0, 0.7, 0.03, '#3a3f46', 0, 0.5, 0, { mat: 'metal' });
  // door swung open
  const d = p.at(0.4, 0, 0.35, -1.9);
  d.box(0.76, 0.94, 0.08, '#4a4f56', -0.38, 0.5, 0.04, { mat: 'metal' });
  d.cyl(0.1, 0.1, 0.04, '#c8ccd2', -0.38, 0.6, 0.1, { rx: Math.PI / 2, mat: 'metal', seg: 16 });
  d.box(0.03, 0.18, 0.04, '#c8ccd2', -0.38, 0.6, 0.12, { mat: 'metal' });
  p.box(0.7, 0.9, 0.02, '#20232a', 0, 0.5, 0.34);
  p.box(0.66, 0.02, 0.6, '#5a5f66', 0, 0.5, 0.0);
  L.rectCollider(x, z, 0.8, 0.7, ry, 1.0);
}

export function trophyCabinet(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.box(1.2, 1.9, 0.45, '#4a2e1c', 0, 0.95, 0);
  p.box(1.1, 1.75, 0.02, '#a8c8e0', 0, 1.0, 0.23, { mat: 'glass' });
  for (let i = 0; i < 3; i++) {
    p.box(1.1, 0.02, 0.4, '#6a4a2c', 0, 0.5 + i * 0.5, 0);
    for (let k = 0; k < 3; k++) {
      p.cyl(0.04, 0.05, 0.05, '#2a2a2a', -0.35 + k * 0.35, 0.53 + i * 0.5, 0);
      p.lathe([[0, 0], [0.02, 0], [0.02, 0.06], [0.07, 0.12], [0.07, 0.17], [0, 0.17]], k % 2 ? '#c0c4c8' : '#c98a3a', -0.35 + k * 0.35, 0.555 + i * 0.5, 0, { mat: 'metal', seg: 10 });
    }
  }
  L.rectCollider(x, z, 1.2, 0.45, ry, 1.9);
}

export function bossDesk(L, x, z, ry) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, ry);
  p.rbox(2.0, 0.07, 0.95, 0.02, '#4a2a18', 0, 0.76, 0);
  p.box(1.9, 0.7, 0.05, '#3a2010', 0, 0.38, -0.42);
  for (const s of [-1, 1]) {
    p.box(0.5, 0.72, 0.85, '#5a3220', s * 0.72, 0.36, 0);
    for (let i = 0; i < 3; i++) {
      p.box(0.44, 0.2, 0.01, '#6a3e28', s * 0.72, 0.13 + i * 0.22, -0.43);
      p.sph(0.018, '#d4b040', s * 0.72, 0.15 + i * 0.22, -0.445, { mat: 'metal' });
    }
  }
  // desk items: name plate, globe, lamp, cigar box
  p.box(0.3, 0.07, 0.06, '#d4b040', 0, 0.83, 0.32, { mat: 'metal', rx: -0.3 });
  p.box(0.26, 0.04, 0.01, '#1a1a1a', 0, 0.835, 0.345, { rx: -0.3 });
  p.cyl(0.05, 0.07, 0.03, '#3a2010', -0.75, 0.81, -0.2);
  p.sph(0.14, '#3a7ab0', -0.75, 1.0, -0.2, { ws: 16, hs: 12 });
  p.sph(0.07, '#5aa060', -0.72, 1.06, -0.12, { sx: 1.3, sz: 0.5 });
  p.tor(0.16, 0.008, '#b89a5a', -0.75, 1.0, -0.2, { ry: 0.4, mat: 'metal' });
  p.cyl(0.06, 0.08, 0.02, '#1a3a2a', 0.75, 0.81, -0.25);
  p.cyl(0.01, 0.01, 0.35, '#b89a5a', 0.75, 0.98, -0.25, { mat: 'metal' });
  p.lathe([[0.04, 0], [0.12, 0.0], [0.08, 0.12], [0.04, 0.12]], '#2a6a3a', 0.75, 1.13, -0.25, { mat: 'gloss', seg: 12 });
  p.box(0.25, 0.08, 0.15, '#6a3a1a', 0.4, 0.83, 0.1);
  for (let i = 0; i < 5; i++) p.box(0.21, 0.003, 0.29, '#f4f4ee', -0.3 + r() * 0.1, 0.8 + i * 0.004, 0.05, { ry: r() - 0.5 });
  L.rectCollider(x, z, 2.0, 0.95, ry, 0.82);
  // leather chair behind
  const [cx, cz] = toWorld(x, z, ry, 0, -0.85);
  const c = L.b.at(cx, 0, cz, ry);
  for (let i = 0; i < 5; i++) { const q = c.at(0, 0, 0, (i / 5) * Math.PI * 2); q.box(0.05, 0.04, 0.34, '#222', 0, 0.08, 0.17); q.cyl(0.03, 0.03, 0.03, '#111', 0, 0.03, 0.32, { rz: Math.PI / 2 }); }
  c.cyl(0.03, 0.03, 0.3, CHROME, 0, 0.26, 0, { mat: 'metal' });
  c.rbox(0.6, 0.14, 0.58, 0.06, '#5a1e1a', 0, 0.48, 0, { seg: 3 });
  c.rbox(0.62, 0.85, 0.16, 0.07, '#5a1e1a', 0, 1.0, -0.26, { seg: 3 });
  c.rbox(0.5, 0.2, 0.1, 0.05, '#6a2420', 0, 1.35, -0.2, { seg: 3 });
  for (const s of [-1, 1]) c.rbox(0.1, 0.25, 0.5, 0.04, '#4a1814', s * 0.33, 0.68, 0.0, { seg: 3 });
  L.rectCollider(cx, cz, 0.62, 0.6, ry, 1.0, 'prop', 0.08);
  return L.addSpot({ type: 'bossChair', anim: 'sit', x: cx, z: cz, ry, sit: true, dur: [8, 16], label: 'Sit in the big chair' });
}

export function meetingTable(L, x, z, ry, len = 4.2, chairs = 8) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(len, 0.07, 1.25, 0.03, '#e8dcc4', 0, 0.75, 0);
  p.box(len - 0.1, 0.03, 1.15, '#c8b89c', 0, 0.71, 0);
  for (const s of [-1, 1]) {
    p.box(0.12, 0.7, 0.8, '#3a3a40', s * (len / 2 - 0.5), 0.36, 0);
    p.box(0.5, 0.03, 0.9, '#2a2a30', s * (len / 2 - 0.5), 0.015, 0);
  }
  // conference phone
  p.cyl(0.12, 0.14, 0.04, '#2a2a2a', 0, 0.8, 0, { seg: 3 });
  // water bottles and notepads
  const r = L.rng;
  const spots = [];
  const per = chairs / 2;
  for (let i = 0; i < per; i++) {
    const cx = -len / 2 + 0.5 + i * ((len - 1) / Math.max(1, per - 1));
    for (const s of [-1, 1]) {
      p.box(0.21, 0.004, 0.29, '#f8f8f2', cx, 0.79, s * 0.35, { ry: (r() - 0.5) * 0.3 });
      if (r() < 0.6) p.lathe([[0, 0], [0.03, 0], [0.03, 0.15], [0.012, 0.19], [0.012, 0.21], [0, 0.21]], '#a8d8f0', cx + 0.15, 0.785, s * 0.4, { mat: 'glass', seg: 10 });
      const [wx, wz] = toWorld(x, z, ry, cx, s * 0.95);
      const sp = officeChair(L, wx, wz, ry + (s > 0 ? Math.PI : 0), '#5a3a2a', { type: 'meeting', anim: pick(r, ['sit', 'sitPhone', 'sit']), dur: [10, 20], label: 'Attend meeting' });
      spots.push(sp);
    }
  }
  L.rectCollider(x, z, len, 1.25, ry, 0.8);
  return spots;
}

// generic bench
export function bench(L, x, z, ry, len = 1.8, color = '#6a4428', legColor = '#2a2a2a', spotSpec = {}) {
  const p = L.b.at(x, 0, z, ry);
  for (let i = 0; i < 3; i++) p.rbox(len, 0.04, 0.12, 0.01, color, 0, 0.45, -0.15 + i * 0.15);
  for (const s of [-1, 1]) {
    p.box(0.06, 0.45, 0.5, legColor, s * (len / 2 - 0.12), 0.22, 0, { mat: 'metal' });
  }
  L.rectCollider(x, z, len, 0.5, ry, 0.5, 'prop', 0.05);
  const n = Math.max(1, Math.floor(len / 0.65));
  const spots = [];
  for (let i = 0; i < n; i++) spots.push(spotAt(L, x, z, ry, -len / 2 + (i + 0.5) * (len / n), 0.02, 0, { type: 'bench', anim: pick(L.rng, ['sit', 'sitPhone']), sit: true, dur: [8, 18], label: 'Take a seat', ...spotSpec }));
  return spots;
}

export function cubiclePartition(L, x, z, ry, len, color = '#6a7a8a') {
  const p = L.b.at(x, 0, z, ry);
  p.box(len, 1.25, 0.06, color, 0, 0.625, 0);
  p.box(len + 0.02, 0.04, 0.08, '#3a3d45', 0, 1.26, 0);
  L.rectCollider(x, z, len, 0.08, ry, 1.25);
}

export function restroomBooth(L, x, z, ry, label = 'RESTROOM') {
  // A booth the player can duck into to change disguise
  const p = L.b.at(x, 0, z, ry);
  p.box(1.4, 2.4, 0.08, '#5a7a8a', 0, 1.2, -0.7);
  for (const s of [-1, 1]) p.box(0.08, 2.4, 1.4, '#5a7a8a', s * 0.7, 1.2, 0);
  p.box(1.48, 0.08, 1.48, '#3a5a6a', 0, 2.42, 0);
  // door (closed look) with sign
  p.box(1.3, 2.1, 0.05, '#6a8a9a', 0, 1.1, 0.7);
  p.cyl(0.03, 0.03, 0.08, CHROME, 0.5, 1.1, 0.74, { rx: Math.PI / 2, mat: 'metal' });
  L.texMat('sign_' + label, signTex(label, '#1e2a3a', '#ffffff', 256, 64, 'bold 30px "Lilita One", sans-serif'));
  p.plane(0.7, 0.18, '#ffffff', 0, 1.9, 0.73, { mat: 'sign_' + label });
  p.cyl(0.06, 0.06, 0.01, '#40ff60', 0, 1.65, 0.73, { rx: Math.PI / 2, mat: 'glow', seg: 12 });
  L.rectCollider(x, z, 1.5, 1.5, ry, 2.4);
  const [wx, wz] = toWorld(x, z, ry, 0, 1.15);
  const d = { x: wx, z: wz, ry: ry + Math.PI, label };
  L.disguises.push(d);
  return d;
}

export function stanchions(L, pts, rope = '#a01828') {
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const p = L.b.at(x, 0, z);
    p.cyl(0.12, 0.14, 0.03, '#c9a040', 0, 0.015, 0, { mat: 'gold', seg: 14 });
    p.cyl(0.025, 0.025, 0.9, '#c9a040', 0, 0.47, 0, { mat: 'gold' });
    p.sph(0.045, '#c9a040', 0, 0.94, 0, { mat: 'gold' });
    if (i < pts.length - 1) {
      const [x2, z2] = pts[i + 1];
      const mx = (x + x2) / 2, mz = (z + z2) / 2;
      L.b.tube([[x, 0.88, z], [mx, 0.7, mz], [x2, 0.88, z2]], 0.022, rope, { tseg: 12 });
      // colliders along rope
      const n = Math.ceil(Math.hypot(x2 - x, z2 - z) / 0.4);
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const cx = x + (x2 - x) * t, cz = z + (z2 - z) * t;
        L.addCollider(cx - 0.12, cz - 0.12, cx + 0.12, cz + 0.12, 0.9);
      }
    }
  }
}
