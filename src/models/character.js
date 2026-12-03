// Procedural, highly detailed cartoon people.
// Every limb segment is a capsule whose end-spheres are centred exactly on the joint,
// so shoulders, elbows, hips, knees and ankles stay perfectly connected in every pose.
// The whole body is merged into a single rigidly-skinned SkinnedMesh (one draw call).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../gfx/builder.js';
import { charMaterial } from '../gfx/materials.js';
import { SoftMesh, blend } from './softbody.js';

export const PAL = {
  skin: ['#f3cba9', '#eab894', '#d9a47c', '#c48a62', '#a56d4a', '#7d4f33', '#f6d6c0', '#e0ac85'],
  hair: ['#241812', '#3b2618', '#5a3920', '#7d4c2a', '#a8703c', '#c99d5e', '#1b1b1d', '#6f6f72', '#bfb8ad', '#8a3a22', '#d6c49a'],
  shirt: ['#5b7fa6', '#7c97a8', '#c9a54a', '#8b4c3b', '#5e7d4f', '#b9b2a3', '#3f5a73', '#9c6b8a', '#c46a3d', '#6e6e78', '#ddd3bf', '#486b6b', '#a33f3f', '#3f7fbf', '#d8c7a0', '#56497a', '#2f6b5a'],
  pants: ['#2f3a52', '#3d3d42', '#5a4a3a', '#8a7a5a', '#2a2a2e', '#46607a', '#6b5a48', '#55603f', '#1f2a3d'],
  shoes: ['#2a211c', '#3a2a20', '#1e1e22', '#6a4a30', '#7a7a80', '#e8e4dc', '#8a3030', '#3a4a6a'],
  tie: ['#a02a2a', '#2a4aa0', '#2a6a3a', '#7a5a1a', '#5a2a6a', '#1e1e1e'],
  eye: ['#5a3a1e', '#2e5a8a', '#3e6a3a', '#3a2a1e', '#6a6a7a'],
};

const HAIR_STYLES = ['short', 'short', 'mop', 'bald', 'spiky', 'long', 'bun', 'ponytail', 'afro', 'side', 'curly', 'buzz'];
const SHIRT_STYLES = ['tee', 'shirt', 'shirt', 'sweater', 'polo', 'hoodie', 'blazer', 'vest', 'stripes', 'dress'];

export function randomAppearance(r, opt = {}) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const fem = r() < 0.42;
  let hairStyle = pick(HAIR_STYLES);
  if (fem && ['bald', 'buzz', 'spiky'].includes(hairStyle)) hairStyle = pick(['long', 'bun', 'ponytail', 'curly', 'mop']);
  let shirtStyle = pick(SHIRT_STYLES);
  if (!fem && shirtStyle === 'dress') shirtStyle = 'sweater';
  const body = pick(['slim', 'avg', 'avg', 'chubby', 'chubby']);
  const a = {
    seed: Math.floor(r() * 1e6),
    skin: pick(PAL.skin),
    hair: pick(PAL.hair),
    hairStyle,
    shirt: pick(PAL.shirt),
    shirt2: pick(PAL.shirt),
    shirtStyle,
    pants: pick(PAL.pants),
    pantsStyle: shirtStyle === 'dress' ? 'dress' : (r() < 0.12 ? 'shorts' : (fem && r() < 0.25 ? 'skirt' : 'pants')),
    shoes: pick(PAL.shoes),
    shoeStyle: pick(['sneaker', 'dress', 'sneaker', 'boot']),
    tie: shirtStyle === 'shirt' && r() < 0.5 ? pick(PAL.tie) : null,
    body,
    height: 0.94 + r() * 0.14,
    headShape: pick(['egg', 'round', 'tall', 'wide', 'egg', 'tall']),
    nose: pick(['round', 'long', 'button', 'big', 'round']),
    mouth: pick(['smile', 'flat', 'smirk', 'smile', 'o']),
    brows: pick(['flat', 'angry', 'sad', 'raised', 'flat']),
    eye: pick(PAL.eye),
    mustache: !fem && r() < 0.38 ? pick(['walrus', 'thin', 'handlebar', 'walrus', 'chevron']) : null,
    beard: !fem && r() < 0.16 ? pick(['full', 'goatee', 'stubble']) : null,
    glasses: r() < 0.3 ? pick(['round', 'square', 'square', 'sun']) : null,
    hat: r() < 0.16 ? pick(['cap', 'beanie', 'fedora']) : null,
    sleeves: r() < 0.55 ? 'long' : 'short',
    blush: fem || r() < 0.2,
    freckles: r() < 0.15,
    lashes: fem,
    earrings: fem && r() < 0.4,
    jacket: null,
    coat: false,
    badge: false,
  };
  if (a.shirtStyle === 'blazer') { a.jacket = pick(['#2d3340', '#4a3a30', '#3a4a3a', '#5a5a62', '#6a4a5a', '#7a6a50']); a.sleeves = 'long'; }
  if (a.shirtStyle === 'hoodie' || a.shirtStyle === 'sweater' || a.shirtStyle === 'stripes') a.sleeves = 'long';
  if (a.shirtStyle === 'dress' || a.shirtStyle === 'tee' || a.shirtStyle === 'polo') a.sleeves = r() < 0.7 ? 'short' : 'long';
  if (opt.theme === 'camp') {
    if (r() < 0.4) a.shirtStyle = pick(['flannel', 'hoodie', 'vest', 'tee']);
    if (a.shirtStyle === 'flannel') a.sleeves = 'long';
    if (r() < 0.3) a.hat = pick(['beanie', 'cap', 'beanie']);
    if (a.pantsStyle === 'dress') a.pantsStyle = 'pants';
    if (a.shirtStyle === 'blazer') { a.shirtStyle = 'flannel'; a.jacket = null; }
  }
  if (opt.theme === 'gala') {
    if (!fem) { a.shirtStyle = 'blazer'; a.jacket = pick(['#1c1c22', '#2a2a3a', '#3a1a2a', '#f0ead8', '#1c2a3a']); a.tie = pick(['#1a1a1a', '#a02a2a', '#c9a030']); a.shirt = '#f2efe8'; a.sleeves = 'long'; a.pants = a.jacket === '#f0ead8' ? '#1c1c22' : a.jacket; a.shoeStyle = 'dress'; a.shoes = '#151518'; }
    else { a.shirtStyle = 'dress'; a.pantsStyle = 'dress'; a.shirt = pick(['#a0203a', '#203a8a', '#1a1a1e', '#c9a030', '#6a2a7a', '#2a7a6a', '#e8a0b0']); a.shoeStyle = 'dress'; }
    if (a.hat === 'beanie' || a.hat === 'cap') a.hat = null;
  }
  if (opt.theme === 'museum' && r() < 0.25) a.hat = null;
  return a;
}

// Special uniforms
export function detectiveAppearance() {
  return {
    seed: 4242, skin: '#e8b48f', hair: '#3a2a20', hairStyle: 'short', shirt: '#e8e2d2', shirt2: '#e8e2d2', shirtStyle: 'shirt',
    pants: '#3a3630', pantsStyle: 'pants', shoes: '#2a1d16', shoeStyle: 'dress', tie: '#6a2020', body: 'avg', height: 1.08,
    headShape: 'tall', nose: 'long', mouth: 'flat', brows: 'angry', eye: '#2e2e3a', mustache: 'walrus', beard: 'stubble', glasses: null,
    hat: 'fedora', hatColor: '#5a4a38', sleeves: 'long', jacket: '#a8875a', coat: true, badge: true, blush: false, freckles: false, lashes: false,
  };
}
export function guardAppearance(r) {
  const a = randomAppearance(r);
  Object.assign(a, {
    shirt: '#3a4f78', shirtStyle: 'uniform', pants: '#232a3a', pantsStyle: 'pants', shoes: '#151518', shoeStyle: 'boot', tie: '#1a1a24',
    hat: 'police', hatColor: '#1e2638', sleeves: 'short', jacket: null, badge: true, glasses: r() < 0.3 ? 'sun' : null, body: r() < 0.5 ? 'chubby' : 'avg',
  });
  return a;
}
export function rangerAppearance() {
  return {
    seed: 5151, skin: '#d9a47c', hair: '#5a3920', hairStyle: 'short', shirt: '#7a7a4a', shirt2: '#5a5a32', shirtStyle: 'uniform',
    pants: '#4a4a30', pantsStyle: 'pants', shoes: '#3a2a1a', shoeStyle: 'boot', tie: null, body: 'chubby', height: 1.06,
    headShape: 'egg', nose: 'big', mouth: 'flat', brows: 'angry', eye: '#3a2a1e', mustache: 'handlebar', beard: null, glasses: null,
    hat: 'ranger', hatColor: '#9a7a4a', sleeves: 'short', jacket: null, coat: false, badge: true, blush: true, freckles: false, lashes: false,
  };
}

// ---------------------------------------------------------------------------
const HEAD_SHAPES = { egg: [1, 1.12], round: [1.05, 1.0], tall: [0.94, 1.24], wide: [1.12, 0.98] };

function torsoProfile(body) {
  const b = body === 'chubby' ? 1 : body === 'slim' ? 0 : 0.45;
  const w = body === 'slim' ? 0.168 : body === 'chubby' ? 0.19 : 0.18;
  return {
    w, b,
    pts: [
      [0.0, -0.07], [w * 0.93, -0.066], [w + 0.006 + 0.022 * b, 0.03], [w + 0.014 + 0.05 * b, 0.15],
      [w + 0.018 + 0.04 * b, 0.27], [w + 0.02 + 0.014 * b, 0.37], [w + 0.016 + 0.006 * b, 0.44], [w - 0.004, 0.495],
      [w * 0.8, 0.532], [w * 0.55, 0.556], [0.088, 0.57], [0.0, 0.576],
    ],
  };
}
function radiusAt(pts, y) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (y >= a[1] && y <= b[1]) {
      const t = (y - a[1]) / Math.max(1e-6, b[1] - a[1]);
      return a[0] + (b[0] - a[0]) * t;
    }
  }
  return 0;
}

export const ZS = 0.8; // torso depth scale

function shade(c, k) {
  const col = new THREE.Color(c);
  col.multiplyScalar(k);
  return '#' + col.getHexString();
}

// Build geometry for every bone. Returns { parts, bonePos }
function buildParts(a) {
  const parts = {};
  const P = (n) => parts[n] || (parts[n] = new Builder());
  const tp = torsoProfile(a.body);
  const pts = tp.pts;
  const rAt = (y) => radiusAt(pts, y);
  const fz = (y, extra = 0) => rAt(y) * ZS + extra; // front surface z at height y
  const skin = a.skin, hair = a.hair;
  const sleeveCol = a.jacket || a.shirt;
  const longSleeve = a.sleeves === 'long' || !!a.jacket;
  const shX = tp.w + 0.036 + 0.016 * tp.b;
  const hipX = 0.094 + 0.014 * tp.b;
  const NR = 0.07; // neck radius
  const soft = new SoftMesh();

  // ---------------- TORSO (spine bone, origin at hip joint height) -------------
  const T = P('spine');
  const torsoCol = a.shirtStyle === 'stripes' ? a.shirt : a.shirt;
  T.lathe(pts, torsoCol, 0, 0, 0, { seg: 22, sz: ZS });
  // neck: one skinned tube that bends smoothly between torso and head
  {
    const HY = 0.88, rings = [];
    for (const [y, r] of [[0.47, 0.05], [0.52, NR + 0.012], [0.555, NR + 0.004], [0.6, NR], [0.66, NR - 0.004], [0.72, 0.05]]) {
      rings.push({ c: [0, HY + y, -0.006], r, rz: r * 0.94, col: skin, w: blend('spine', 'neck', y, 0.53, 0.6) });
    }
    soft.tube(rings, { seg: 16 });
  }
  // collar band
  const style = a.shirtStyle;
  if (style === 'stripes') {
    for (let i = 0; i < 6; i++) {
      const y = 0.05 + i * 0.075;
      const r = rAt(y) + 0.003;
      T.cyl(r, r, 0.028, a.shirt2, 0, y, 0, { seg: 22, open: true, sz: ZS });
    }
    T.tor(NR + 0.01, 0.017, a.shirt2, 0, 0.556, 0, { rx: Math.PI / 2, sz: 1 });
  }
  if (style === 'tee' || style === 'dress') {
    T.tor(NR + 0.008, 0.015, shade(a.shirt, 0.8), 0, 0.556, 0, { rx: Math.PI / 2 });
    if (style === 'tee' && (a.seed % 3 === 0)) {
      // chest print: a little circle logo
      T.cyl(0.05, 0.05, 0.006, a.shirt2, 0, 0.33, fz(0.33) + 0.002, { rx: Math.PI / 2, seg: 18 });
      T.cyl(0.028, 0.028, 0.008, shade(a.shirt, 1.25), 0, 0.33, fz(0.33) + 0.004, { rx: Math.PI / 2, seg: 5 });
    }
  }
  if (style === 'shirt' || style === 'polo' || style === 'uniform' || style === 'flannel' || style === 'blazer' || style === 'vest') {
    // pointed collar flaps
    const cc = style === 'blazer' || style === 'vest' ? '#f2efe8' : a.shirt;
    for (const s of [-1, 1]) {
      T.box(0.075, 0.012, 0.08, shade(cc, 0.95), s * 0.055, 0.545, 0.078, { rx: 0.7, ry: s * 0.6, rz: s * 0.25 });
    }
    T.tor(NR + 0.008, 0.016, shade(cc, 0.9), 0, 0.558, 0, { rx: Math.PI / 2 });
    // button placket and buttons
    const nB = style === 'polo' ? 2 : 5;
    for (let i = 0; i < nB; i++) {
      const y = 0.5 - i * 0.085;
      if (y < 0.05) break;
      T.cyl(0.009, 0.009, 0.006, '#e8e4da', 0, y, fz(y) + 0.003, { rx: Math.PI / 2, seg: 8 });
    }
    T.box(0.03, style === 'polo' ? 0.14 : 0.44, 0.004, shade(a.shirt, 0.92), 0, style === 'polo' ? 0.46 : 0.28, 0, { tag: 'placket' });
    // chest pocket
    if (style !== 'polo') {
      T.box(0.07, 0.075, 0.006, shade(a.shirt, 0.9), 0.085, 0.36, fz(0.36) - 0.004, { rx: -0.05 });
      T.box(0.072, 0.014, 0.008, shade(a.shirt, 0.82), 0.085, 0.395, fz(0.395) - 0.002);
      if (a.badge && !a.coat) {
        // star badge
        T.cyl(0.03, 0.03, 0.008, '#d8b440', -0.085, 0.37, fz(0.37) + 0.002, { rx: Math.PI / 2, seg: 5, mat: 'std' });
        T.cyl(0.016, 0.016, 0.01, '#f4dc7a', -0.085, 0.37, fz(0.37) + 0.004, { rx: Math.PI / 2, seg: 5 });
      }
    }
    if (style === 'flannel') {
      // plaid bands
      for (let i = 0; i < 5; i++) {
        const y = 0.06 + i * 0.1;
        const r = rAt(y) + 0.002;
        T.cyl(r, r, 0.03, shade(a.shirt, 0.62), 0, y, 0, { seg: 22, open: true, sz: ZS });
      }
    }
    if (style === 'uniform') {
      // epaulettes
      for (const s of [-1, 1]) T.box(0.1, 0.014, 0.07, shade(a.shirt, 0.7), s * (shX - 0.04), 0.522, 0, { rz: -s * 0.3 });
      T.box(0.06, 0.02, 0.008, '#e0e0e0', 0.09, 0.42, fz(0.42) + 0.002);
    }
  }
  if (a.tie) {
    const ty = 0.49;
    T.sph(0.024, a.tie, 0, ty, fz(ty) + 0.012, { sz: 0.7 });
    const len = 0.32;
    // two-segment tie following the belly
    T.box(0.05, len * 0.5, 0.012, a.tie, 0, ty - len * 0.25, fz(ty - len * 0.25) + 0.008, { rx: -0.08 });
    T.box(0.062, len * 0.5, 0.012, a.tie, 0, ty - len * 0.75, fz(ty - len * 0.75) + 0.008, { rx: -0.22 + tp.b * -0.15 });
    T.cone(0.044, 0.05, a.tie, 0, ty - len - 0.015, fz(ty - len) + 0.004, { rx: Math.PI, seg: 4, sz: 0.25, ry: Math.PI / 4 });
  }
  if (style === 'sweater') {
    T.cyl(rAt(0.02) + 0.01, rAt(0.0) + 0.012, 0.06, shade(a.shirt, 0.85), 0, 0.01, 0, { seg: 22, sz: ZS });
    T.tor(NR + 0.01, 0.022, shade(a.shirt, 0.85), 0, 0.556, 0, { rx: Math.PI / 2 });
    // knit diamond motif
    T.box(0.06, 0.06, 0.008, a.shirt2, 0, 0.3, fz(0.3), { rz: Math.PI / 4 });
  }
  if (style === 'hoodie') {
    T.tor(0.105, 0.045, shade(a.shirt, 0.9), 0, 0.54, -0.035, { rx: Math.PI / 2 + 0.35, sz: 1 });
    T.sph(0.12, shade(a.shirt, 0.88), 0, 0.5, -0.12, { sx: 1.1, sy: 0.7, sz: 0.6 });
    for (const s of [-1, 1]) T.cyl(0.006, 0.006, 0.14, '#eeeeee', s * 0.035, 0.44, fz(0.44) + 0.01);
    T.rbox(0.2, 0.1, 0.03, 0.02, shade(a.shirt, 0.88), 0, 0.12, fz(0.12) - 0.005);
    T.cyl(rAt(0.02) + 0.012, rAt(0.0) + 0.012, 0.05, shade(a.shirt, 0.85), 0, 0.005, 0, { seg: 22, sz: ZS });
  }
  if (style === 'vest') {
    // knitted vest over a shirt
    const vp = pts.map((p) => [p[0] * 1.045, p[1]]).slice(1, 8);
    T.lathe(vp, a.shirt2, 0, 0, 0, { seg: 22, sz: ZS, phiStart: 0.35, phiLen: Math.PI * 2 - 0.7 });
    for (const s of [-1, 1]) T.box(0.045, 0.3, 0.012, a.shirt2, s * 0.04, 0.3, fz(0.3) + 0.004, { rz: s * 0.2 });
    for (let i = 0; i < 3; i++) T.cyl(0.009, 0.009, 0.006, '#3a2a1a', 0.03, 0.12 + i * 0.07, fz(0.12 + i * 0.07) + 0.01, { rx: Math.PI / 2, seg: 8 });
  }
  if (a.jacket) {
    // open blazer / trench coat shell with lapels
    const jp = pts.map((p) => [p[0] * 1.075 + 0.004, p[1]]).slice(0, 9);
    jp[0] = [jp[1][0] * 0.98, -0.08];
    T.lathe(jp, a.jacket, 0, 0, 0, { seg: 22, sz: ZS, phiStart: 0.42, phiLen: Math.PI * 2 - 0.84 });
    for (const s of [-1, 1]) {
      T.box(0.07, 0.24, 0.014, shade(a.jacket, 0.85), s * 0.075, 0.4, fz(0.4) + 0.018, { rz: s * 0.32, rx: -0.12 });
      T.box(0.05, 0.11, 0.012, shade(a.jacket, 0.8), s * 0.09, 0.5, fz(0.5) + 0.02, { rz: s * -0.4, rx: -0.3 });
      // pocket flaps
      T.box(0.08, 0.02, 0.012, shade(a.jacket, 0.82), s * 0.12, 0.13, fz(0.13) * 1.07, { ry: s * 0.45 });
    }
    T.cyl(0.012, 0.012, 0.008, '#222', 0.075, 0.2, fz(0.2) * 1.08 + 0.004, { rx: Math.PI / 2, seg: 8 });
    T.box(0.04, 0.02, 0.006, '#e8e0c8', -0.1, 0.39, fz(0.39) * 1.08 + 0.002, { rz: 0.15 }); // pocket square
    if (a.coat) {
      // trench belt + big collar
      T.cyl(rAt(0.05) * 1.1, rAt(0.05) * 1.1, 0.04, shade(a.jacket, 0.75), 0, 0.05, 0, { seg: 22, sz: ZS, open: true, ts: 0.5, tl: Math.PI * 2 - 1.0 });
      T.tor(0.1, 0.035, shade(a.jacket, 0.9), 0, 0.53, -0.02, { rx: Math.PI / 2 + 0.2, sz: 1, arc: Math.PI * 1.4, rz: -0.2 });
    }
    if (a.badge && a.coat) {
      T.cyl(0.028, 0.028, 0.008, '#d8b440', -0.09, 0.32, fz(0.32) * 1.08 + 0.006, { rx: Math.PI / 2, seg: 6 });
    }
  }
  if (style === 'dress') {
    T.cyl(rAt(0.02) + 0.008, rAt(0.0) + 0.008, 0.035, shade(a.shirt, 0.75), 0, 0.02, 0, { seg: 22, sz: ZS });
  }

  // ---------------- PELVIS (hips bone) ----------------
  const H = P('hips');
  const pw = tp.w + 0.012 + 0.02 * tp.b;
  if (a.pantsStyle === 'dress' || a.pantsStyle === 'skirt') {
    const sc = a.pantsStyle === 'dress' ? a.shirt : a.pants;
    const len = a.pantsStyle === 'dress' ? 0.5 : 0.36;
    H.lathe([[0.0, -len], [pw + 0.13, -len], [pw + 0.135, -len + 0.03], [pw + 0.06, -0.12], [pw + 0.012, 0.0], [pw, 0.04], [0, 0.04]], sc, 0, 0, 0, { seg: 22, sz: 0.86 });
    H.tor(pw + 0.13, 0.012, shade(sc, 0.8), 0, -len + 0.012, 0, { rx: Math.PI / 2, ts: 22, sy: 0.86 });
  } else {
    H.lathe([[0.0, -0.2], [0.05, -0.198], [hipX + 0.02, -0.17], [pw - 0.012, -0.12], [pw + 0.004, -0.06], [pw + 0.006, -0.01], [pw + 0.004, 0.035], [0, 0.035]], a.pants, 0, 0, 0, { seg: 26, sz: 0.86 });
    // fly seam
    H.box(0.006, 0.1, 0.004, shade(a.pants, 0.82), 0, -0.07, (pw - 0.004) * 0.86, { rx: -0.25 });
    // belt with buckle and loops
    H.cyl(pw + 0.014, pw + 0.014, 0.042, '#2a1f18', 0, 0.015, 0, { seg: 26, sz: 0.86, open: true });
    H.box(0.05, 0.035, 0.01, '#c9b26a', 0, 0.015, (pw + 0.014) * 0.86 + 0.003, { mat: 'std' });
    H.box(0.03, 0.02, 0.012, '#2a1f18', 0, 0.015, (pw + 0.014) * 0.86 + 0.004);
    for (const s of [-1, 1]) H.box(0.014, 0.05, 0.008, '#2a1f18', s * (pw * 0.62), 0.005, (pw + 0.012) * 0.86 * 0.82, { ry: s * 0.6 }); // belt loops
    // back pockets
    for (const s of [-1, 1]) H.box(0.075, 0.07, 0.006, shade(a.pants, 0.82), s * 0.085, -0.055, -(pw + 0.004) * 0.86 * 0.96 - 0.002, { ry: s * -0.35 });
    if (a.coat) {
      // trench coat skirt
      H.lathe([[pw + 0.12, -0.5], [pw + 0.08, -0.2], [pw + 0.03, -0.02], [pw + 0.03, 0.03]], a.jacket, 0, 0, 0, { seg: 22, sz: 0.88, phiStart: 0.4, phiLen: Math.PI * 2 - 0.8 });
    }
  }

  // ---------------- HEAD (neck bone) ----------------
  const hs = HEAD_SHAPES[a.headShape] || HEAD_SHAPES.egg;
  const R = 0.19;
  const Rx = R * hs[0], Ry = R * hs[1], Rz = R * 0.96;
  const HC = Ry + 0.006; // head center above neck joint
  const N = P('neck');
  N.sph(R, skin, 0, HC, 0, { sx: hs[0], sy: hs[1], sz: 0.96, ws: 22, hs: 16 });
  const surf = (x, y) => Rz * Math.sqrt(Math.max(0, 1 - (x / Rx) ** 2 - (y / Ry) ** 2));
  // jaw/cheeks
  N.sph(R * 0.62, skin, 0, HC - Ry * 0.45, 0.04, { sx: hs[0] * 1.15, sy: 0.75, sz: 1.0 });
  if (a.blush) for (const s of [-1, 1]) N.sph(0.028, '#e88a7a', s * Rx * 0.55, HC - 0.05, surf(Rx * 0.55, -0.05) - 0.012, { sz: 0.4 });
  if (a.freckles) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) N.sph(0.006, '#9a5a3a', s * (Rx * 0.42 + i * 0.015), HC - 0.03 - (i % 2) * 0.012, surf(Rx * 0.45, -0.03) + 0.0, {});
  // ears
  for (const s of [-1, 1]) {
    N.sph(0.046, skin, s * (Rx - 0.004), HC - 0.005, -0.015, { sx: 0.45, sy: 1, sz: 0.8 });
    N.sph(0.026, shade(skin, 0.8), s * (Rx + 0.008), HC - 0.005, -0.01, { sx: 0.3, sy: 0.7, sz: 0.5 });
    if (a.earrings) N.sph(0.012, '#e8c860', s * (Rx + 0.003), HC - 0.05, -0.01, {});
  }
  // eyes
  const ex = 0.078 * hs[0], ey = 0.025;
  const er = 0.058;
  const ez = surf(ex, ey) - 0.008;
  for (const s of [-1, 1]) {
    N.sph(er, '#fbfbf6', s * ex, HC + ey, ez, { sz: 0.75, ws: 16, hs: 12 });
    // eye socket shadow ring
    N.tor(er * 0.97, 0.005, shade(skin, 0.88), s * ex, HC + ey, ez - 0.014, { sy: 1.0 });
  }
  // brows
  const browTilt = { flat: 0, angry: 0.32, sad: -0.3, raised: -0.12 }[a.brows] || 0;
  const browY = ey + 0.088 + (a.brows === 'raised' ? 0.015 : 0);
  for (const s of [-1, 1]) {
    N.rbox(0.085, 0.022, 0.03, 0.009, shade(hair, 0.9), s * ex, HC + browY, surf(ex, browY) + 0.006, { rz: s * browTilt, ry: s * 0.25 });
  }
  if (a.lashes) for (const s of [-1, 1]) N.box(0.03, 0.006, 0.012, '#151515', s * (ex + 0.05), HC + ey + 0.035, ez + 0.01, { rz: s * -0.6, ry: s * 0.6 });
  // nose
  const ny = -0.035, nz = surf(0, ny);
  if (a.nose === 'long') {
    N.cap(0.03, 0.06, shade(skin, 0.97), 0, HC + ny - 0.005, nz + 0.03, { rx: 1.25 });
    N.sph(0.035, shade(skin, 0.97), 0, HC + ny - 0.03, nz + 0.06, {});
  } else if (a.nose === 'button') {
    N.sph(0.03, shade(skin, 0.97), 0, HC + ny, nz + 0.012, { sz: 1.1 });
  } else if (a.nose === 'big') {
    N.sph(0.058, shade(skin, 0.96), 0, HC + ny - 0.01, nz + 0.02, { sx: 1.05, sy: 0.95, sz: 1.05 });
  } else {
    N.sph(0.044, shade(skin, 0.97), 0, HC + ny, nz + 0.014, { sx: 1, sy: 0.95, sz: 1.15 });
  }
  for (const s of [-1, 1]) N.sph(0.01, shade(skin, 0.45), s * 0.018, HC + ny - 0.038, nz + 0.02, { sz: 0.6 });
  // mouth
  const my = -0.105, mz = surf(0, my);
  const mc = '#4a2620';
  if (a.mouth === 'smile') {
    N.tor(0.036, 0.009, mc, 0, HC + my + 0.02, mz - 0.006, { arc: Math.PI, rz: Math.PI, ts: 12 });
    N.box(0.04, 0.008, 0.006, '#fafafa', 0, HC + my - 0.002, mz + 0.0, {});
  } else if (a.mouth === 'smirk') {
    N.tor(0.03, 0.008, mc, 0.012, HC + my + 0.012, mz - 0.006, { arc: Math.PI * 0.7, rz: Math.PI + 0.3, ts: 10 });
  } else if (a.mouth === 'o') {
    N.tor(0.016, 0.008, mc, 0, HC + my, mz - 0.003, { ts: 12 });
    N.sph(0.014, '#2a1210', 0, HC + my, mz - 0.006, { sz: 0.4 });
  } else {
    N.cap(0.008, 0.045, mc, 0, HC + my, mz - 0.003, { rz: Math.PI / 2 });
  }
  // facial hair
  const mustY = -0.07, mustZ = surf(0, mustY) + 0.008;
  if (a.mustache === 'walrus') {
    for (const s of [-1, 1]) N.sph(0.045, hair, s * 0.034, HC + mustY, mustZ, { sx: 1.25, sy: 0.55, sz: 0.65, rz: s * 0.35 });
  } else if (a.mustache === 'thin') {
    N.cap(0.011, 0.07, hair, 0, HC + mustY, mustZ, { rz: Math.PI / 2 });
  } else if (a.mustache === 'handlebar') {
    for (const s of [-1, 1]) {
      N.cap(0.016, 0.05, hair, s * 0.03, HC + mustY, mustZ, { rz: Math.PI / 2 + s * 0.2 });
      N.tor(0.018, 0.008, hair, s * 0.068, HC + mustY + 0.01, mustZ - 0.008, { arc: Math.PI * 1.2, rz: s > 0 ? -0.6 : Math.PI - 1.2, ts: 8 });
    }
  } else if (a.mustache === 'chevron') {
    N.rbox(0.1, 0.03, 0.025, 0.01, hair, 0, HC + mustY, mustZ, {});
  }
  if (a.beard === 'full') {
    N.sph(R * 1.03, hair, 0, HC, 0, { sx: hs[0], sy: hs[1], sz: 0.98, ts: Math.PI * 0.6, tl: Math.PI * 0.4, ws: 18, hs: 8 });
    N.sph(0.07, hair, 0, HC - Ry * 0.86, surf(0, -Ry * 0.75) - 0.02, { sx: 1.2, sy: 0.9, sz: 0.8 });
  } else if (a.beard === 'goatee') {
    N.sph(0.04, hair, 0, HC - Ry * 0.78, surf(0, -Ry * 0.72) - 0.005, { sx: 1, sy: 1.3, sz: 0.7 });
  } else if (a.beard === 'stubble') {
    N.sph(R * 1.014, shade(skin, 0.82), 0, HC, 0.003, { sx: hs[0], sy: hs[1], sz: 0.965, ts: Math.PI * 0.62, tl: Math.PI * 0.3, ws: 18, hs: 6, ps: -Math.PI * 0.35 + Math.PI / 2 - Math.PI / 2, pl: Math.PI * 2 });
  }
  // hair
  const hcap = (tl, tilt, scale = 1.045, col = hair) => N.sph(R * scale, col, 0, HC + 0.004, -0.004, { sx: hs[0], sy: hs[1], sz: 0.98, ts: 0, tl, rx: tilt, ws: 22, hs: 12 });
  switch (a.hat === 'fedora' || a.hat === 'police' || a.hat === 'ranger' ? 'short' : a.hairStyle) {
    case 'short':
      hcap(1.3, -0.5);
      for (const s of [-1, 1]) N.box(0.025, 0.07, 0.04, hair, s * (Rx - 0.008), HC + 0.02, 0.02, {});
      N.sph(0.06, hair, 0.05, HC + Ry * 0.82, 0.07, { sx: 1.6, sy: 0.5, sz: 1.0, rz: -0.2 });
      break;
    case 'buzz':
      hcap(1.25, -0.55, 1.012, shade(hair, 0.85));
      break;
    case 'mop':
      hcap(1.5, -0.42, 1.06);
      for (let i = -2; i <= 2; i++) N.sph(0.05, hair, i * 0.045 * hs[0], HC + Ry * 0.62, surf(i * 0.045, Ry * 0.62) + 0.01, { sx: 1, sy: 0.8, sz: 0.7 });
      break;
    case 'bald':
      N.tor(Rx * 0.96, 0.042, hair, 0, HC - 0.01, -0.02, { rx: -Math.PI / 2, arc: Math.PI, ts: 14, sz: 1.0, sy: 0.95 });
      for (let i = 0; i < 3; i++) N.tor(0.07, 0.004, hair, 0, HC + Ry * 0.95, 0.0 - i * 0.03 + 0.03, { rx: 0, ry: Math.PI / 2, arc: Math.PI, ts: 8 });
      break;
    case 'spiky':
      hcap(1.25, -0.5);
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const rr = i === 0 ? 0 : 0.08;
        N.cone(0.045, 0.11, hair, Math.cos(ang) * rr * hs[0], HC + Ry * 0.93 - rr * 0.25, Math.sin(ang) * rr - 0.02, { rx: Math.sin(ang) * 0.5, rz: -Math.cos(ang) * 0.5, seg: 6 });
      }
      break;
    case 'long':
      hcap(1.45, -0.6, 1.06);
      N.rbox(Rx * 2.05, 0.36, 0.12, 0.05, hair, 0, HC - 0.1, -Rz * 0.62, {});
      for (const s of [-1, 1]) N.cap(0.04, 0.2, hair, s * Rx * 0.95, HC - 0.07, 0.0, { rz: s * 0.05 });
      N.sph(0.07, hair, -0.06, HC + Ry * 0.78, 0.08, { sx: 1.7, sy: 0.55, sz: 1.0, rz: 0.3 });
      break;
    case 'bun':
      hcap(1.35, -0.55);
      N.sph(0.075, hair, 0, HC + Ry * 0.95, -0.07, {});
      N.tor(0.05, 0.012, '#c04040', 0, HC + Ry * 0.85, -0.05, { rx: Math.PI / 2 - 0.5 });
      break;
    case 'ponytail':
      hcap(1.38, -0.55);
      N.tor(0.03, 0.012, '#3060c0', 0, HC + 0.06, -Rz * 1.02, { ry: 0 });
      N.cap(0.04, 0.2, hair, 0, HC - 0.06, -Rz * 1.08, { rx: -0.25 });
      break;
    case 'afro':
      N.ico(R * 1.32, hair, 0, HC + 0.06, -0.035, { detail: 2, sx: hs[0], sy: 1.0, sz: 0.95, noise: 0.15 });
      break;
    case 'side':
      hcap(1.35, -0.48);
      N.sph(0.09, hair, Rx * 0.35, HC + Ry * 0.72, 0.06, { sx: 1.6, sy: 0.55, sz: 1.1, rz: -0.35 });
      break;
    case 'curly':
      hcap(1.35, -0.5);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const el = 0.5 + (i % 3) * 0.3;
        N.sph(0.055, hair, Math.cos(ang) * Math.cos(el) * Rx * 1.02, HC + Math.sin(el) * Ry * 0.98, Math.sin(ang) * Math.cos(el) * Rz - 0.02, {});
      }
      break;
    default:
      hcap(1.3, -0.5);
  }
  // hats
  const hatC = a.hatColor || a.shirt2;
  if (a.hat === 'cap') {
    N.sph(R * 1.08, hatC, 0, HC + 0.01, -0.01, { sx: hs[0], sy: hs[1] * 0.95, sz: 0.98, tl: Math.PI / 2 - 0.05, rx: -0.25 });
    N.cyl(0.11, 0.11, 0.014, shade(hatC, 0.85), 0, HC + Ry * 0.55, Rz * 0.98, { sz: 0.9, rx: 0.12 });
    N.sph(0.016, shade(hatC, 0.8), 0, HC + Ry * 1.05, -0.01, {});
  } else if (a.hat === 'beanie') {
    N.sph(R * 1.09, hatC, 0, HC + 0.02, -0.01, { sx: hs[0], sy: hs[1] * 1.05, sz: 0.99, tl: 1.42, rx: -0.3, noise: 0.08 });
    N.tor(R * 1.02, 0.03, shade(hatC, 0.85), 0, HC + Ry * 0.42, -0.06, { rx: Math.PI / 2 - 0.3, sx: hs[0], sy: 0.98 });
    N.sph(0.05, shade(hatC, 1.2), 0, HC + Ry * 1.12, -0.04, { noise: 0.2 });
  } else if (a.hat === 'fedora') {
    const fy = HC + Ry * 0.72;
    N.cyl(R * 1.75, R * 1.75, 0.018, hatC, 0, fy, 0, { seg: 24, sz: 0.92, rx: -0.06 });
    N.cyl(R * 0.82, R * 1.0, 0.17, hatC, 0, fy + 0.09, -0.005, { seg: 20, sz: 0.85 });
    N.sph(R * 0.82, hatC, 0, fy + 0.17, -0.005, { sx: 1, sy: 0.22, sz: 0.85 });
    N.cyl(R * 1.005, R * 1.005, 0.04, '#2a1e16', 0, fy + 0.03, -0.005, { seg: 20, sz: 0.85 });
    N.box(0.02, 0.02, 0.01, '#c04030', R * 0.6, fy + 0.03, R * 0.62, {});
  } else if (a.hat === 'police') {
    const fy = HC + Ry * 0.62;
    N.cyl(R * 1.12, R * 1.02, 0.1, hatC, 0, fy + 0.05, 0, { seg: 20, sz: 0.95 });
    N.cyl(R * 1.25, R * 1.25, 0.03, hatC, 0, fy + 0.11, -0.01, { seg: 20, sz: 1.0, rx: -0.12 });
    N.cyl(0.1, 0.1, 0.012, '#111', 0, fy + 0.0, Rz * 0.92, { sz: 0.7, rx: 0.3 });
    N.cyl(0.026, 0.026, 0.01, '#d8b440', 0, fy + 0.06, R * 1.08 * 0.95, { rx: Math.PI / 2, seg: 6 });
  } else if (a.hat === 'ranger') {
    const fy = HC + Ry * 0.66;
    N.cyl(R * 1.95, R * 1.95, 0.02, hatC, 0, fy, 0, { seg: 24 });
    N.cone(R * 1.0, 0.24, hatC, 0, fy + 0.12, 0, { seg: 4, ry: Math.PI / 4, sz: 0.95 });
    N.cyl(R * 0.98, R * 0.98, 0.035, '#4a3020', 0, fy + 0.03, 0, { seg: 4, ry: Math.PI / 4 });
  }
  // glasses
  if (a.glasses) {
    const gz = ez + er * 0.75 + 0.008;
    const rimC = a.glasses === 'sun' ? '#111' : a.glasses === 'round' ? '#8a6a2a' : '#1e1e22';
    for (const s of [-1, 1]) {
      if (a.glasses === 'square') N.tor(0.064, 0.009, rimC, s * ex, HC + ey, gz, { rs: 4, ts: 4, rz: Math.PI / 4 });
      else N.tor(0.062, 0.008, rimC, s * ex, HC + ey, gz, { ts: 16 });
      if (a.glasses === 'sun') N.cyl(0.06, 0.06, 0.006, '#151520', s * ex, HC + ey, gz, { rx: Math.PI / 2, seg: 16 });
      N.cyl(0.006, 0.006, Rz * 0.95, rimC, s * (Rx - 0.01), HC + ey + 0.01, gz - Rz * 0.5, { rx: Math.PI / 2 });
    }
    N.cyl(0.006, 0.006, ex * 2 - 0.12, rimC, 0, HC + ey + 0.012, gz + 0.004, { rz: Math.PI / 2 });
  }

  // pupils & lids (own bones -> blink & look)
  const PU = P('pupils');
  const pz = er * 0.75;
  for (const s of [-1, 1]) {
    PU.sph(0.031, a.eye, s * ex, 0, pz - 0.006, { sz: 0.35, ws: 12, hs: 8 });
    PU.sph(0.019, '#0b0b0b', s * ex, 0, pz + 0.0, { sz: 0.4, ws: 10, hs: 6 });
    PU.sph(0.0075, '#ffffff', s * ex + 0.009, 0.011, pz + 0.006, { ws: 6, hs: 4 });
  }
  const LI = P('lids');
  for (const s of [-1, 1]) {
    LI.sph(er * 1.07, shade(skin, 0.96), s * ex, 0, 0, { sz: 0.78, tl: Math.PI / 2, ws: 16, hs: 6 });
    if (a.lashes) LI.tor(er * 1.07, 0.006, '#151515', s * ex, 0, 0, { rx: Math.PI / 2, sy: 0.78 * 1, arc: Math.PI, rz: 0, sz: 1 });
  }

  // ---------------- ARMS ----------------
  // One continuous skinned tube per arm: it starts inside the chest, sweeps out into a
  // round deltoid and runs down to the wrist, blending spine -> upper arm -> forearm -> hand.
  const UA = 0.27, FA = 0.235;
  const HY = 0.88, SHY = HY + 0.445;
  const ARM_R = [[0, 0.082], [0.05, 0.076], [0.12, 0.069], [UA - 0.04, 0.063], [UA, 0.061], [UA + 0.05, 0.062], [UA + 0.12, 0.057], [UA + FA - 0.03, 0.047], [UA + FA + 0.012, 0.044]];
  const lerpR = (tab, x) => {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 0; i < tab.length - 1; i++) {
      if (x <= tab[i + 1][0]) { const t = (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0]); return tab[i][1] + (tab[i + 1][1] - tab[i][1]) * t; }
    }
    return tab[tab.length - 1][1];
  };
  const armR = (sv) => lerpR(ARM_R, sv);
  const cuffS = UA + FA - 0.05, hemS = 0.125;
  const sleeveLoose = a.jacket ? 0.012 : 0.007;
  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    const sh = side + 'Sh', el = side + 'El', hd = side + 'Hand';
    const W = (sv) => (sv < 0.12 ? blend('spine', sh, sv, -0.07, 0.075) : sv < UA + 0.1 ? blend(sh, el, sv, UA - 0.05, UA + 0.05) : blend(el, hd, sv, UA + FA - 0.03, UA + FA + 0.012));
    const stepS = longSleeve ? cuffS : hemS;
    const colAt = (sv) => (sv < stepS ? sleeveCol : skin);
    const rAt2 = (sv) => armR(sv) + (sv < stepS ? sleeveLoose : 0);
    const rings = [];
    // root inside the chest, sweeping up and out into the shoulder
    rings.push({ c: [sx * (shX - 0.105), SHY - 0.004, 0], r: 0.045, col: sleeveCol, w: { spine: 1 } });
    rings.push({ c: [sx * (shX - 0.064), SHY + 0.012, 0], r: 0.066 + sleeveLoose * 0.5, col: sleeveCol, w: { spine: 0.95, [sh]: 0.05 } });
    rings.push({ c: [sx * (shX - 0.026), SHY + 0.01, 0], r: 0.079 + sleeveLoose, rz: 0.084 + sleeveLoose, col: sleeveCol, w: blend('spine', sh, -0.035, -0.07, 0.075) });
    const samples = [0, 0.035, 0.075, 0.12, 0.17, 0.22, UA - 0.03, UA, UA + 0.035, UA + 0.085, UA + 0.14, UA + FA - 0.06, UA + FA - 0.03, UA + FA + 0.012];
    let stepped = false;
    for (const sv of samples) {
      if (!stepped && sv >= stepS) {
        rings.push({ c: [sx * shX, SHY - stepS, 0], r: armR(stepS) + sleeveLoose, col: sleeveCol, w: W(stepS) });
        rings.push({ c: [sx * shX, SHY - stepS, 0], r: armR(stepS) * 0.97, col: skin, w: W(stepS) });
        stepped = true;
        if (Math.abs(sv - stepS) < 0.004) continue;
      }
      const rr = rAt2(sv);
      rings.push({ c: [sx * shX, SHY - sv, 0], r: rr, rz: sv < 0.06 ? rr * 1.05 : rr, col: colAt(sv), w: W(sv) });
    }
    soft.tube(rings, { seg: 18 });

    const U = P(sh), F = P(el), Hd = P(hd);
    if (longSleeve) {
      // cuff band (+ shirt cuff peeking out of a jacket)
      const cy = -(cuffS - UA);
      F.tor(armR(cuffS) + sleeveLoose - 0.003, 0.0085, a.jacket ? shade(a.jacket, 0.82) : shade(sleeveCol, 0.85), 0, cy, 0, { rx: Math.PI / 2, ts: 18, rs: 6 });
      if (a.jacket) F.cyl(armR(cuffS + 0.01) + 0.004, armR(cuffS + 0.01) + 0.004, 0.018, '#f2efe8', 0, cy - 0.012, 0, { seg: 16, open: true });
      // soft fold lines at the elbow
      for (const k of [-1, 1]) F.tor(armR(UA) + sleeveLoose - 0.002, 0.004, shade(sleeveCol, 0.86), 0, -0.035 + k * 0.012, 0.004, { rx: Math.PI / 2 + k * 0.15, ts: 16, rs: 4, arc: Math.PI, rz: Math.PI });
    } else {
      U.tor(armR(hemS) + sleeveLoose - 0.002, 0.0095, shade(sleeveCol, 0.82), 0, -hemS, 0, { rx: Math.PI / 2, ts: 18, rs: 6 });
      if (a.badge && side === 'l' && a.shirtStyle === 'uniform') U.box(0.01, 0.05, 0.04, '#d8b440', (armR(0.06) + sleeveLoose) * sx, -0.06, 0, {});
    }
    // watch on the left wrist sometimes
    if (side === 'l' && a.seed % 4 === 1 && !longSleeve) {
      F.cyl(armR(UA + FA - 0.035) + 0.006, armR(UA + FA - 0.035) + 0.006, 0.022, '#2a2a2a', 0, -FA + 0.035, 0, { seg: 16 });
      F.cyl(0.018, 0.018, 0.012, '#d8d0b8', sx * (armR(UA + FA - 0.035) + 0.008), -FA + 0.035, 0, { rz: Math.PI / 2, seg: 12, mat: 'std' });
    }
    // HAND: a big, friendly cartoon hand - padded palm, four chunky fingers and a thumb
    const mx = -sx; // towards the body
    Hd.sph(0.064, skin, mx * 0.004, -0.058, 0.002, { sx: 0.58, sy: 1.0, sz: 0.98, ws: 16, hs: 12 });
    Hd.sph(0.05, skin, mx * 0.002, -0.022, 0, { sx: 0.7, sy: 0.6, sz: 0.85, ws: 12, hs: 8 }); // wrist pad
    for (let f = 0; f < 4; f++) {
      const fz2 = -0.034 + f * 0.0225;
      const flen = [0.034, 0.044, 0.042, 0.032][f];
      Hd.cap(0.0175, flen, skin, mx * 0.01, -0.112 - flen * 0.32, fz2, { rz: mx * 0.22, rx: -0.12 + f * 0.08, rs: 8, cs: 4 });
      Hd.sph(0.0035, shade(skin, 1.08), mx * 0.012 - mx * 0.016, -0.125 - flen * 0.55, fz2, { ws: 5, hs: 4 }); // nail hint
    }
    Hd.cap(0.0195, 0.036, skin, mx * 0.022, -0.052, 0.046, { rx: -0.85, rz: mx * 0.4, rs: 8, cs: 4 });
  }

  // ---------------- LEGS ----------------
  const TH = 0.36, SH = 0.345;
  const bareLegs = a.pantsStyle === 'dress' || a.pantsStyle === 'skirt';
  const shorts = a.pantsStyle === 'shorts';
  const HJY = HY - 0.075;
  const LEG_R = [[-0.05, 0.084], [0, 0.088], [0.07, 0.086], [0.15, 0.081], [TH - 0.06, 0.071], [TH, 0.067], [TH + 0.05, 0.068], [TH + 0.13, 0.07], [TH + SH - 0.08, 0.056], [TH + SH - 0.03, 0.05], [TH + SH + 0.01, 0.048]];
  const PANT_R = [[-0.05, 0.092], [0, 0.097], [0.15, 0.092], [TH, 0.082], [TH + 0.15, 0.078], [TH + SH, 0.079]];
  const tights = bareLegs && a.seed % 3 === 0 ? shade(a.pants, 0.55) : null;
  const sock = shorts ? '#f2f0ea' : null;
  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    const hp = side + 'Hip', kn = side + 'Knee', ft = side + 'Foot';
    const W = (sv) => (sv < 0.12 ? blend('hips', hp, sv, -0.07, 0.065) : sv < TH + 0.1 ? blend(hp, kn, sv, TH - 0.05, TH + 0.05) : blend(kn, ft, sv, TH + SH - 0.035, TH + SH + 0.01));
    const rings = [];
    const legCol = tights || skin;
    rings.push({ c: [sx * hipX * 0.55, HJY + 0.085, 0], r: 0.06, col: bareLegs ? legCol : a.pants, w: { hips: 1 } });
    if (!bareLegs && !shorts) {
      // full trousers down to the shoe
      for (const sv of [-0.05, 0, 0.06, 0.13, 0.2, TH - 0.08, TH - 0.02, TH + 0.04, TH + 0.12, TH + 0.22, TH + SH - 0.04, TH + SH + 0.004]) {
        rings.push({ c: [sx * hipX, HJY - sv, 0], r: lerpR(PANT_R, sv), col: a.pants, w: W(sv) });
      }
    } else {
      const topCol = shorts ? a.pants : legCol;
      const hem = shorts ? 0.19 : -1;
      const sockS = sock ? TH + SH - 0.075 : 99;
      for (const sv of [-0.05, 0, 0.06, 0.13, 0.19, 0.25, TH - 0.06, TH, TH + 0.05, TH + 0.13, TH + SH - 0.075, TH + SH - 0.03, TH + SH + 0.01]) {
        if (Math.abs(sv - hem) < 1e-6) {
          rings.push({ c: [sx * hipX, HJY - sv, 0], r: lerpR(PANT_R, sv) + 0.004, col: topCol, w: W(sv) });
          rings.push({ c: [sx * hipX, HJY - sv, 0], r: lerpR(LEG_R, sv) * 0.97, col: legCol, w: W(sv) });
          continue;
        }
        if (Math.abs(sv - sockS) < 1e-6) {
          rings.push({ c: [sx * hipX, HJY - sv, 0], r: lerpR(LEG_R, sv), col: legCol, w: W(sv) });
          rings.push({ c: [sx * hipX, HJY - sv, 0], r: lerpR(LEG_R, sv) + 0.006, col: sock, w: W(sv) });
          continue;
        }
        const inShort = sv < hem;
        const col = inShort ? topCol : sv > sockS ? sock : legCol;
        const r = inShort ? lerpR(PANT_R, sv) + 0.004 : lerpR(LEG_R, sv) + (sv > sockS ? 0.006 : 0);
        rings.push({ c: [sx * hipX, HJY - sv, 0], r, rz: r * (sv > TH && sv < TH + 0.2 ? 1.04 : 1), fwd: sv > TH + 0.06 && sv < TH + 0.2 && !inShort ? -0.006 : 0, col, w: W(sv) });
      }
    }
    soft.tube(rings, { seg: 18 });

    const Th = P(hp), Sn = P(kn), Ft = P(ft);
    if (shorts) Th.tor(lerpR(PANT_R, 0.19) + 0.002, 0.009, shade(a.pants, 0.82), 0, -0.19, 0, { rx: Math.PI / 2, ts: 18 });
    if (!bareLegs && !shorts) {
      // trouser hem and a soft crease down the front
      Sn.tor(lerpR(PANT_R, TH + SH) - 0.002, 0.008, shade(a.pants, 0.84), 0, -SH + 0.012, 0, { rx: Math.PI / 2, ts: 18, rs: 5 });
      Th.box(0.006, TH * 0.8, 0.004, shade(a.pants, 0.88), 0, -TH * 0.5, lerpR(PANT_R, TH * 0.5) - 0.001, {});
      Sn.box(0.006, SH * 0.85, 0.004, shade(a.pants, 0.88), 0, -SH * 0.5, lerpR(PANT_R, TH + SH * 0.5) - 0.001, {});
      if (a.coat) Sn.tor(lerpR(PANT_R, TH + SH) + 0.002, 0.006, shade(a.pants, 0.7), 0, -SH + 0.04, 0, { rx: Math.PI / 2, ts: 18 });
    }
    // shoes: chunky and rounded
    const sole = a.shoeStyle === 'sneaker' ? '#f0ede6' : shade(a.shoes, 0.6);
    Ft.rbox(0.13, 0.04, 0.285, 0.017, sole, 0, -0.083, 0.048, {});
    Ft.sph(0.074, a.shoes, 0, -0.05, 0.06, { sx: 0.97, sy: 0.72, sz: 1.72, ws: 18, hs: 12 });
    Ft.cyl(0.07, 0.074, a.shoeStyle === 'boot' ? 0.12 : 0.055, a.shoes, 0, a.shoeStyle === 'boot' ? -0.015 : -0.04, -0.005, { seg: 16 });
    if (a.shoeStyle === 'sneaker') {
      Ft.box(0.132, 0.02, 0.11, a.shirt2, 0, -0.05, 0.02, {});
      for (let i = 0; i < 3; i++) Ft.box(0.064, 0.008, 0.012, '#fafafa', 0, -0.01 - i * 0.004, 0.065 + i * 0.03, { rx: 0.4 });
    } else if (a.shoeStyle === 'dress') {
      Ft.sph(0.044, shade(a.shoes, 1.3), 0, -0.028, 0.125, { sx: 1.3, sy: 0.6, sz: 1.2 });
    } else {
      for (let i = 0; i < 4; i++) Ft.box(0.074, 0.006, 0.01, '#c9a56a', 0, 0.02 - i * 0.025, 0.064 - i * 0.004, {});
    }
  }

  // ---- how far the arms must hang out so they clear the belly / skirt ----
  const bodyR = (y) => {
    if (y >= -0.07) return rAt(Math.min(0.57, y)) * (a.jacket ? 1.055 : 1);
    const dy = -y;
    if (a.coat) return pw + 0.03 + dy * 0.18;
    if (a.pantsStyle === 'dress' || a.pantsStyle === 'skirt') return pw + 0.012 + Math.min(1, dy / 0.12) * 0.05 + Math.max(0, dy - 0.12) * 0.2;
    return pw + 0.006;
  };
  let armOut = 0.06;
  for (; armOut < 0.6; armOut += 0.01) {
    let ok = true;
    for (let sv = 0.2; sv <= UA + FA + 0.001; sv += 0.025) {
      const x = shX + Math.sin(armOut) * sv;
      const y = 0.445 - Math.cos(armOut) * sv;
      const extra = sv < UA ? -0.014 : 0.006;
      if (x - rAt2Max(sv) < bodyR(y) + extra) { ok = false; break; }
    }
    if (ok) break;
  }
  function rAt2Max(sv) { return armR(sv) + (longSleeve || sv < hemS ? sleeveLoose : 0); }

  return { parts, soft, shX, hipX, HC, ex, ey, ez, er, armOut, UA, FA, TH, SH, Rx, Ry, Rz, tp };
}

const BONE_DEFS = (d) => [
  ['root', null, [0, 0, 0]],
  ['hips', 'root', [0, 0.88, 0]],
  ['spine', 'hips', [0, 0, 0]],
  ['neck', 'spine', [0, 0.555, 0]],
  ['lids', 'neck', [0, d.HC + d.ey, d.ez]],
  ['pupils', 'neck', [0, d.HC + d.ey, d.ez]],
  ['lSh', 'spine', [d.shX, 0.445, 0]],
  ['lEl', 'lSh', [0, -d.UA, 0]],
  ['lHand', 'lEl', [0, -d.FA, 0]],
  ['rSh', 'spine', [-d.shX, 0.445, 0]],
  ['rEl', 'rSh', [0, -d.UA, 0]],
  ['rHand', 'rEl', [0, -d.FA, 0]],
  ['lHip', 'hips', [d.hipX, -0.075, 0]],
  ['lKnee', 'lHip', [0, -d.TH, 0]],
  ['lFoot', 'lKnee', [0, -d.SH, 0]],
  ['rHip', 'hips', [-d.hipX, -0.075, 0]],
  ['rKnee', 'rHip', [0, -d.TH, 0]],
  ['rFoot', 'rKnee', [0, -d.SH, 0]],
];

let _charMat = null;
export function getCharMat() {
  if (!_charMat) _charMat = charMaterial();
  return _charMat;
}

// Build a skinned character. Returns { mesh, bones, info }
export function buildCharacterMesh(a, material) {
  const d = buildParts(a);
  const bones = {};
  const list = [];
  for (const [name, parent, pos] of BONE_DEFS(d)) {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(pos[0], pos[1], pos[2]);
    bones[name] = b;
    list.push(b);
    if (parent) bones[parent].add(b);
  }
  // Rotation orders that make poses intuitive (twist first, then raise, then swing)
  for (const n of ['lSh', 'rSh', 'lHip', 'rHip']) bones[n].rotation.order = 'XZY';
  for (const n of ['spine', 'neck', 'hips', 'root']) bones[n].rotation.order = 'YXZ';
  bones.root.updateMatrixWorld(true);
  const geos = [];
  list.forEach((b, i) => {
    const builder = d.parts[b.name];
    if (!builder) return;
    const g = builder.mergeAll();
    if (!g) return;
    g.applyMatrix4(b.matrixWorld);
    const n = g.attributes.position.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let k = 0; k < n; k++) { si[k * 4] = i; sw[k * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    geos.push(g);
  });
  const boneIndex = {};
  list.forEach((b, i) => { boneIndex[b.name] = i; });
  const sg = d.soft.toGeometry(boneIndex);
  if (sg) geos.push(sg);
  const geo = mergeGeometries(geos, false);
  const mesh = new THREE.SkinnedMesh(geo, material || getCharMat());
  mesh.add(bones.root);
  mesh.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(list);
  mesh.bind(skel);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  mesh.frustumCulled = true;
  for (const b of list) b.userData.bind = b.position.clone();
  return { mesh, bones, info: d };
}
