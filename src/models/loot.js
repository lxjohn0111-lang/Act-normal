// Stealable items. Each one is a small, detailed model built around the origin (base at y=0).
import * as THREE from 'three';
import { newBuilder } from '../gfx/builder.js';
import { getMats } from '../world/level.js';
import { screenTex, paintingTex } from '../gfx/textures.js';

const GOLD = '#e8b83a';

export const LOOT = {
  briefcase: { name: 'Briefcase', value: 350, build(b) {
    b.rbox(0.5, 0.36, 0.13, 0.03, '#6a3a1e', 0, 0.18, 0);
    b.box(0.5, 0.012, 0.135, '#4a2810', 0, 0.3, 0);
    b.tor(0.06, 0.015, '#3a2010', 0, 0.38, 0, { arc: Math.PI, ts: 10 });
    for (const s of [-1, 1]) {
      b.box(0.05, 0.035, 0.02, GOLD, s * 0.14, 0.3, 0.07, { mat: 'gold' });
      b.box(0.04, 0.04, 0.14, '#c8ccd2', s * 0.235, 0.02, 0, { mat: 'metal' });
      b.box(0.04, 0.04, 0.14, '#c8ccd2', s * 0.235, 0.34, 0, { mat: 'metal' });
    }
  } },
  laptop: { name: 'Laptop', value: 300, build(b) {
    b.rbox(0.42, 0.022, 0.3, 0.01, '#c0c4ca', 0, 0.011, 0, { mat: 'metal' });
    for (let r = 0; r < 5; r++) b.box(0.34, 0.006, 0.026, '#222', 0, 0.024, -0.1 + r * 0.035);
    b.box(0.12, 0.004, 0.07, '#9a9ea4', 0, 0.023, 0.1);
    const s = b.at(0, 0.02, -0.15, 0, -1.85);
    s.rbox(0.42, 0.29, 0.014, 0.01, '#c0c4ca', 0, 0.145, -0.007, { mat: 'metal' });
    s.plane(0.38, 0.25, '#ffffff', 0, 0.145, 0.002, { mat: 'scr_code' });
    s.sph(0.012, '#ffffff', 0, 0.145, -0.016, { mat: 'glow' });
  } },
  trophy: { name: 'Golden Trophy', value: 600, build(b) {
    b.box(0.22, 0.08, 0.22, '#2a2a2a', 0, 0.04, 0);
    b.box(0.17, 0.06, 0.17, '#3a3a3a', 0, 0.11, 0);
    b.box(0.12, 0.03, 0.005, GOLD, 0, 0.06, 0.111, { mat: 'gold' });
    b.lathe([[0, 0], [0.05, 0], [0.025, 0.04], [0.02, 0.14], [0.05, 0.17], [0.11, 0.24], [0.13, 0.38], [0.12, 0.38], [0, 0.26]], GOLD, 0, 0.14, 0, { mat: 'gold', seg: 18 });
    for (const s of [-1, 1]) b.tor(0.06, 0.014, GOLD, s * 0.13, 0.43, 0, { arc: Math.PI, rz: s > 0 ? -Math.PI / 2 : Math.PI / 2, mat: 'gold', ts: 10 });
    b.oct(0.04, '#ffe680', 0, 0.56, 0, { mat: 'gold', sy: 1.3 });
  } },
  cash: { name: 'Stack of Cash', value: 800, build(b) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      b.box(0.16, 0.06, 0.07, '#5a9a4a', -0.08 + j * 0.165, 0.03 + i * 0.062, -0.04 + k * 0.075, { ry: (i % 2) * 0.05 });
      b.box(0.04, 0.062, 0.072, '#f0e8c0', -0.08 + j * 0.165, 0.03 + i * 0.062, -0.04 + k * 0.075, {});
    }
    b.box(0.2, 0.08, 0.09, GOLD, 0.05, 0.226, 0.0, { mat: 'gold', ry: 0.3 });
  } },
  harddrive: { name: 'Secret Files', value: 500, build(b) {
    b.rbox(0.3, 0.06, 0.2, 0.01, '#2a2e36', 0, 0.03, 0, { mat: 'metal' });
    b.box(0.2, 0.002, 0.08, '#c02020', 0, 0.061, 0, {});
    b.box(0.12, 0.003, 0.02, '#ffffff', 0, 0.062, 0, {});
    b.box(0.01, 0.01, 0.01, '#30ff60', 0.13, 0.04, 0.1, { mat: 'glow' });
    for (let i = 0; i < 3; i++) b.box(0.24, 0.01, 0.31, ['#e8d8a8', '#d8c898', '#f0e0b0'][i], 0, 0.075 + i * 0.012, 0.0, { ry: 0.1 * i });
    b.box(0.08, 0.002, 0.06, '#c02020', 0.03, 0.11, 0.06, { ry: 0.2 });
  } },
  stapler: { name: 'Golden Stapler', value: 250, build(b) {
    b.rbox(0.07, 0.03, 0.26, 0.01, GOLD, 0, 0.015, 0, { mat: 'gold' });
    b.rbox(0.06, 0.04, 0.24, 0.015, GOLD, 0, 0.06, -0.005, { rx: -0.08, mat: 'gold' });
    b.cyl(0.02, 0.02, 0.07, '#888', 0, 0.04, -0.11, { rz: Math.PI / 2, mat: 'metal' });
  } },
  // ---- camp
  guitar: { name: 'Acoustic Guitar', value: 400, build(b) {
    const g = b.at(0, 0.02, 0, 0, -1.35);
    g.sph(0.2, '#c8843a', 0, 0.2, 0, { sy: 1.0, sz: 0.25 });
    g.sph(0.15, '#c8843a', 0, 0.47, 0, { sz: 0.25 });
    g.cyl(0.06, 0.06, 0.012, '#2a1a0a', 0, 0.36, 0.05, { rx: Math.PI / 2, seg: 16 });
    g.box(0.065, 0.55, 0.03, '#5a3a1a', 0, 0.85, 0.02);
    g.box(0.09, 0.15, 0.03, '#3a2210', 0, 1.18, 0.02);
    g.box(0.1, 0.02, 0.02, '#2a1a0a', 0, 0.16, 0.05);
    for (let i = 0; i < 6; i++) g.box(0.002, 1.0, 0.002, '#e8e8e8', -0.02 + i * 0.008, 0.66, 0.045, { mat: 'metal' });
  } },
  lantern: { name: 'Antique Lantern', value: 250, build(b) {
    b.cyl(0.09, 0.1, 0.04, '#3a3a2a', 0, 0.02, 0, { mat: 'metal' });
    b.cyl(0.075, 0.075, 0.2, '#ffd890', 0, 0.14, 0, { mat: 'glass' });
    b.sph(0.03, '#ffcc66', 0, 0.12, 0, { mat: 'glow', sy: 1.5 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; b.box(0.01, 0.2, 0.01, '#3a3a2a', Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08, { mat: 'metal' }); }
    b.cone(0.09, 0.08, '#3a3a2a', 0, 0.28, 0, { mat: 'metal' });
    b.tor(0.05, 0.008, '#3a3a2a', 0, 0.36, 0, { mat: 'metal' });
  } },
  camera: { name: 'Vintage Camera', value: 450, build(b) {
    b.rbox(0.24, 0.14, 0.1, 0.015, '#1e1e1e', 0, 0.07, 0);
    b.box(0.245, 0.05, 0.102, '#c8ccd2', 0, 0.12, 0, { mat: 'metal' });
    b.cyl(0.05, 0.055, 0.08, '#222', 0.02, 0.07, 0.08, { rx: Math.PI / 2, seg: 16 });
    b.cyl(0.035, 0.035, 0.01, '#4a6aa0', 0.02, 0.07, 0.12, { rx: Math.PI / 2, mat: 'gloss', seg: 16 });
    b.box(0.06, 0.03, 0.04, '#c8ccd2', -0.07, 0.16, 0, { mat: 'metal' });
    b.cyl(0.012, 0.012, 0.015, '#c02020', 0.08, 0.15, 0.0, {});
  } },
  watch: { name: 'Gold Pocket Watch', value: 700, build(b) {
    const w = b.at(0, 0.0, 0, 0, -1.3);
    w.cyl(0.08, 0.08, 0.025, GOLD, 0, 0.09, 0, { rx: Math.PI / 2, mat: 'gold', seg: 20 });
    w.cyl(0.068, 0.068, 0.005, '#f8f4e8', 0, 0.09, 0.014, { rx: Math.PI / 2, seg: 20 });
    w.box(0.004, 0.05, 0.004, '#222', 0, 0.11, 0.018);
    w.box(0.035, 0.004, 0.004, '#222', 0.015, 0.09, 0.018);
    w.cyl(0.015, 0.015, 0.025, GOLD, 0, 0.18, 0, { mat: 'gold' });
    w.tor(0.02, 0.005, GOLD, 0, 0.21, 0, { mat: 'gold' });
    for (let i = 0; i < 8; i++) b.tor(0.012, 0.004, GOLD, 0.03 + i * 0.022, 0.01, 0.12 + Math.sin(i) * 0.03, { rx: Math.PI / 2, ry: i, mat: 'gold' });
  } },
  fish: { name: 'Trophy Fish', value: 350, build(b) {
    b.rbox(0.6, 0.3, 0.04, 0.02, '#6a4428', 0, 0.15, 0, { rx: 0 });
    b.sph(0.18, '#5a8a6a', 0, 0.16, 0.06, { sx: 1.3, sy: 0.5, sz: 0.3 });
    b.cone(0.09, 0.14, '#4a7a5a', 0.27, 0.16, 0.06, { rz: Math.PI / 2, sz: 0.3 });
    b.sph(0.02, '#111', -0.16, 0.19, 0.11, {});
    b.box(0.2, 0.04, 0.005, GOLD, 0, 0.04, 0.025, { mat: 'gold' });
  } },
  boombox: { name: 'Boombox', value: 300, build(b) {
    b.rbox(0.5, 0.26, 0.14, 0.03, '#3a3a40', 0, 0.13, 0);
    for (const s of [-1, 1]) {
      b.cyl(0.085, 0.085, 0.02, '#1a1a1a', s * 0.15, 0.12, 0.07, { rx: Math.PI / 2, seg: 18 });
      b.cyl(0.035, 0.035, 0.03, '#555', s * 0.15, 0.12, 0.075, { rx: Math.PI / 2, seg: 12 });
    }
    b.box(0.12, 0.07, 0.01, '#90c8a0', 0, 0.16, 0.072, { mat: 'glow' });
    b.box(0.12, 0.04, 0.02, '#222', 0, 0.06, 0.07);
    b.tor(0.15, 0.015, '#888', 0, 0.26, 0, { arc: Math.PI, ts: 12, mat: 'metal' });
  } },
  // ---- museum
  mask: { name: 'Golden Mask', value: 1200, build(b) {
    b.box(0.26, 0.06, 0.2, '#2a2a30', 0, 0.03, 0);
    const m = b.at(0, 0.06, 0, 0, -0.1);
    m.sph(0.15, GOLD, 0, 0.2, 0, { sx: 0.95, sy: 1.25, sz: 0.6, ps: 0, pl: Math.PI * 2, mat: 'gold' });
    for (let i = 0; i < 5; i++) m.box(0.42 - i * 0.04, 0.025, 0.12, i % 2 ? '#2a4aa0' : GOLD, 0, 0.07 + i * 0.04, -0.06, { mat: i % 2 ? 'gloss' : 'gold' });
    for (const s of [-1, 1]) {
      m.sph(0.025, '#f8f8f0', s * 0.05, 0.24, 0.085, { sz: 0.4 });
      m.sph(0.013, '#111', s * 0.05, 0.24, 0.093, {});
      m.box(0.06, 0.012, 0.01, '#111', s * 0.055, 0.28, 0.085, { rz: s * 0.1 });
    }
    m.cap(0.012, 0.06, GOLD, 0, 0.0, 0.05, { mat: 'gold', rx: 0.3 });
    m.box(0.045, 0.012, 0.01, '#8a2a2a', 0, 0.13, 0.085);
  } },
  diamond: { name: 'Big Diamond', value: 1500, build(b) {
    b.cyl(0.1, 0.12, 0.08, '#3a1a2a', 0, 0.04, 0, { seg: 16 });
    b.cyl(0.08, 0.08, 0.02, '#a02040', 0, 0.09, 0, { seg: 16 });
    b.cone(0.1, 0.1, '#bfefff', 0, 0.16, 0, { rx: Math.PI, seg: 8, mat: 'glass' });
    b.cyl(0.06, 0.1, 0.05, '#dff8ff', 0, 0.235, 0, { seg: 8, mat: 'glass' });
    b.oct(0.06, '#ffffff', 0, 0.2, 0, { mat: 'glow', sy: 0.8 });
  } },
  vase: { name: 'Ancient Vase', value: 700, build(b) {
    const pts = [[0, 0], [0.08, 0], [0.09, 0.03], [0.17, 0.18], [0.16, 0.32], [0.07, 0.42], [0.06, 0.5], [0.1, 0.55], [0.09, 0.56], [0, 0.5]];
    b.lathe(pts, '#c86a3a', 0, 0, 0, { seg: 20 });
    b.cyl(0.172, 0.172, 0.04, '#1a1a1a', 0, 0.2, 0, { seg: 20, open: true });
    b.cyl(0.165, 0.165, 0.02, '#1a1a1a', 0, 0.28, 0, { seg: 20, open: true });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.box(0.03, 0.05, 0.01, '#1a1a1a', Math.cos(a) * 0.168, 0.24, Math.sin(a) * 0.168, { ry: -a + Math.PI / 2 }); }
    for (const s of [-1, 1]) b.tor(0.05, 0.012, '#c86a3a', s * 0.1, 0.45, 0, { ry: 0, rz: s * 0.4, arc: Math.PI * 1.2 });
  } },
  crown: { name: 'Royal Crown', value: 1100, build(b) {
    b.cyl(0.12, 0.12, 0.05, '#7a1a2a', 0, 0.06, 0, { seg: 18 });
    b.cyl(0.13, 0.13, 0.08, GOLD, 0, 0.06, 0, { seg: 18, open: true, mat: 'gold' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.cone(0.03, 0.1, GOLD, Math.cos(a) * 0.125, 0.15, Math.sin(a) * 0.125, { mat: 'gold', seg: 6 });
      b.sph(0.018, GOLD, Math.cos(a) * 0.125, 0.205, Math.sin(a) * 0.125, { mat: 'gold' });
      b.oct(0.02, ['#e02040', '#20a0e0', '#20e060'][i % 3], Math.cos(a + 0.4) * 0.135, 0.06, Math.sin(a + 0.4) * 0.135, { mat: 'gloss' });
    }
    b.sph(0.1, '#7a1a2a', 0, 0.09, 0, { tl: Math.PI / 2, sy: 0.9 });
    b.cyl(0.008, 0.008, 0.08, GOLD, 0, 0.2, 0, { mat: 'gold' });
    b.box(0.06, 0.012, 0.012, GOLD, 0, 0.22, 0, { mat: 'gold' });
  } },
  idol: { name: 'Golden Idol', value: 900, build(b) {
    b.box(0.2, 0.05, 0.2, '#5a4a3a', 0, 0.025, 0);
    b.cyl(0.07, 0.09, 0.16, GOLD, 0, 0.13, 0, { mat: 'gold', seg: 10 });
    b.sph(0.09, GOLD, 0, 0.28, 0, { sx: 1.1, sy: 1.0, mat: 'gold' });
    for (const s of [-1, 1]) b.sph(0.02, '#111', s * 0.035, 0.29, 0.075, {});
    b.box(0.06, 0.012, 0.02, '#2a1a0a', 0, 0.25, 0.08);
    b.cone(0.05, 0.08, GOLD, 0, 0.38, 0, { mat: 'gold', seg: 6 });
    for (const s of [-1, 1]) b.cap(0.025, 0.08, GOLD, s * 0.09, 0.16, 0.02, { rz: s * 0.4, mat: 'gold' });
  } },
  painting: { name: 'Portrait of a Duck', value: 1000, build(b) {
    const f = b.at(0, 0.0, 0, 0, -0.18);
    f.box(0.6, 0.72, 0.05, '#c9a040', 0, 0.36, 0, { mat: 'gold' });
    f.box(0.5, 0.62, 0.02, '#8a6a20', 0, 0.36, 0.02, { mat: 'gold' });
    f.plane(0.46, 0.58, '#ffffff', 0, 0.36, 0.032, { mat: 'paint_duck' });
    f.box(0.03, 0.4, 0.03, '#3a2a1a', 0, 0.2, -0.15, { rx: 0.4 });
  } },
  // ---- gala
  record: { name: 'Gold Record', value: 650, build(b) {
    const f = b.at(0, 0, 0, 0, -0.2);
    f.box(0.42, 0.5, 0.03, '#1a1a1a', 0, 0.25, 0);
    f.cyl(0.15, 0.15, 0.01, GOLD, 0, 0.29, 0.02, { rx: Math.PI / 2, mat: 'gold', seg: 24 });
    f.cyl(0.05, 0.05, 0.012, '#c02020', 0, 0.29, 0.022, { rx: Math.PI / 2, seg: 16 });
    f.box(0.2, 0.04, 0.005, GOLD, 0, 0.08, 0.02, { mat: 'gold' });
    f.box(0.03, 0.3, 0.03, '#2a2a2a', 0, 0.15, -0.12, { rx: 0.4 });
  } },
  egg: { name: 'Jeweled Egg', value: 1400, build(b) {
    b.cyl(0.06, 0.08, 0.06, GOLD, 0, 0.03, 0, { mat: 'gold', seg: 12 });
    b.sph(0.11, '#2a6ac0', 0, 0.19, 0, { sy: 1.3, mat: 'gloss', ws: 18, hs: 14 });
    for (let i = 0; i < 3; i++) b.tor(0.108 - Math.abs(i - 1) * 0.02, 0.008, GOLD, 0, 0.12 + i * 0.07, 0, { rx: Math.PI / 2, mat: 'gold', ts: 20 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.sph(0.014, '#ff3060', Math.cos(a) * 0.11, 0.19, Math.sin(a) * 0.11, { mat: 'gloss' }); }
    b.sph(0.025, GOLD, 0, 0.34, 0, { mat: 'gold' });
  } },
  necklace: { name: 'Diamond Necklace', value: 1300, build(b) {
    b.lathe([[0, 0], [0.1, 0], [0.08, 0.04], [0.05, 0.2], [0.07, 0.28], [0.15, 0.33], [0.16, 0.36], [0, 0.4]], '#2a2a32', 0, 0, 0, { seg: 16 });
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI * 0.7 + (i / 12) * Math.PI * 1.4;
      b.sph(0.018, '#e8f8ff', Math.sin(a) * 0.12, 0.3 - Math.cos(a) * 0.05 + (i === 6 ? -0.02 : 0), Math.cos(a) * 0.1 + 0.03, { mat: 'glow' });
    }
    b.oct(0.035, '#a0e8ff', 0, 0.22, 0.12, { mat: 'glass' });
  } },
  sax: { name: 'Golden Saxophone', value: 800, build(b) {
    const s = b.at(0, 0.02, 0, 0.3, -1.4);
    s.cyl(0.03, 0.04, 0.5, GOLD, 0, 0.3, 0, { mat: 'gold', seg: 12 });
    s.tor(0.07, 0.04, GOLD, 0.07, 0.05, 0, { arc: Math.PI, rz: Math.PI, mat: 'gold' });
    s.cyl(0.09, 0.05, 0.22, GOLD, 0.14, 0.15, 0, { mat: 'gold', seg: 14 });
    s.cyl(0.015, 0.025, 0.12, GOLD, -0.03, 0.6, 0, { rz: 0.5, mat: 'gold' });
    for (let i = 0; i < 5; i++) s.cyl(0.012, 0.012, 0.01, '#f8f0d0', 0.035, 0.18 + i * 0.07, 0, { rz: Math.PI / 2, mat: 'gold' });
  } },
  wine: { name: 'Vintage Wine', value: 500, build(b) {
    b.lathe([[0, 0], [0.045, 0], [0.045, 0.2], [0.02, 0.27], [0.016, 0.34], [0, 0.34]], '#2a1018', 0, 0, 0, { mat: 'gloss', seg: 14 });
    b.cyl(0.0465, 0.0465, 0.09, '#f0e8d0', 0, 0.1, 0, { seg: 14, open: true });
    b.cyl(0.018, 0.018, 0.05, '#8a1a2a', 0, 0.32, 0, { seg: 10 });
  } },
};

// build a standalone mesh group for a loot item
export function buildLoot(id) {
  const def = LOOT[id];
  const b = newBuilder();
  def.build(b);
  const mats = getMats();
  if (!mats.scr_code) {
    mats.scr_code = new THREE.MeshBasicMaterial({ map: screenTex('code', 3) });
    mats.scr_code.userData.noShadow = true;
  }
  if (!mats.paint_duck) mats.paint_duck = new THREE.MeshStandardMaterial({ map: paintingTex(4, 'duck'), roughness: 0.8 });
  const g = b.build(mats);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
