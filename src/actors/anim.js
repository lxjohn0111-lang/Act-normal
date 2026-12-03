// Procedural pose-based animation for the skinned characters.
// Each frame we compute a target pose (locomotion + optional action layer) and
// critically-damp every joint toward it, which gives that bouncy, hand-animated feel.
import { clamp, lerp } from '../core/util.js';

export const CH = [
  'rootX', 'rootY', 'rootZ', 'rootRx', 'rootRz', 'hipsY', 'hipsRx', 'hipsRy', 'hipsRz',
  'spRx', 'spRy', 'spRz', 'nkRx', 'nkRy', 'nkRz',
  'lsx', 'lsy', 'lsz', 'lex', 'rsx', 'rsy', 'rsz', 'rex', 'lhx', 'lhz', 'rhx', 'rhz',
  'llx', 'llz', 'lkx', 'lfx', 'rlx', 'rlz', 'rkx', 'rfx', 'lid', 'eyeX', 'eyeY',
];
const UPPER = new Set(['spRx', 'spRy', 'spRz', 'nkRx', 'nkRy', 'nkRz', 'lsx', 'lsy', 'lsz', 'lex', 'rsx', 'rsy', 'rsz', 'rex', 'lhx', 'lhz', 'rhx', 'rhz']);
const RIGHT_ARM = new Set(['rsx', 'rsy', 'rsz', 'rex', 'rhx', 'rhz']);
const HP = Math.PI / 2;

export function emptyPose() {
  const o = {};
  for (const k of CH) o[k] = 0;
  o.lid = -0.55;
  return o;
}

function idle(o, t, c) {
  const br = Math.sin(t * 1.7 + c.seed);
  const ws = Math.sin(t * 0.45 + c.seed * 3.1);
  o.spRx = 0.03 + br * 0.018;
  o.nkRx = -0.03 - br * 0.012;
  o.lsx = 0.03 + br * 0.01; o.rsx = 0.03 + br * 0.01;
  o.lsz = c.armOut + br * 0.012; o.rsz = -c.armOut - br * 0.012;
  o.lsy = 0.1; o.rsy = -0.1;
  o.lex = -0.18; o.rex = -0.18;
  o.lhx = 0; o.rhx = 0;
  o.hipsRz = ws * 0.035;
  o.hipsRy = ws * 0.05;
  o.spRz = -ws * 0.03;
  o.llz = -o.hipsRz + 0.025; o.rlz = -o.hipsRz - 0.025;
  o.lkx = 0.05 + Math.max(0, ws) * 0.08; o.rkx = 0.05 + Math.max(0, -ws) * 0.08;
  o.llx = -o.lkx * 0.5; o.rlx = -o.rkx * 0.5;
  o.lfx = -(o.llx + o.lkx); o.rfx = -(o.rlx + o.rkx);
  o.hipsY = -Math.abs(ws) * 0.01 - 0.005;
}

function locomote(o, ph, s, c) {
  const w = clamp(s / 1.3, 0, 1);
  const run = clamp((s - 2.0) / 2.0, 0, 1);
  const sn = Math.sin(ph), cs = Math.cos(ph);
  const A = lerp(0.42, 0.8, run);
  const kA = lerp(0.65, 1.45, run);
  const tgt = {};
  tgt.llx = -sn * A - run * 0.18;
  tgt.rlx = sn * A - run * 0.18;
  tgt.lkx = 0.08 + Math.max(0, cs) * kA + run * 0.2;
  tgt.rkx = 0.08 + Math.max(0, -cs) * kA + run * 0.2;
  tgt.lfx = -(tgt.llx + tgt.lkx) * 0.75 + Math.max(0, -sn) * 0.15;
  tgt.rfx = -(tgt.rlx + tgt.rkx) * 0.75 + Math.max(0, sn) * 0.15;
  tgt.llz = 0.02; tgt.rlz = -0.02;
  const aA = lerp(0.38, 0.9, run);
  tgt.lsx = sn * aA - run * 0.1;
  tgt.rsx = -sn * aA - run * 0.1;
  tgt.lsz = c.armOut + run * 0.05; tgt.rsz = -c.armOut - run * 0.05;
  tgt.lex = -lerp(0.25, 1.45, run) - Math.max(0, -sn) * 0.15;
  tgt.rex = -lerp(0.25, 1.45, run) - Math.max(0, sn) * 0.15;
  tgt.lsy = 0.15; tgt.rsy = -0.15;
  tgt.hipsY = (-0.02 + Math.cos(ph * 2) * lerp(0.022, 0.045, run)) - run * 0.04;
  tgt.hipsRy = sn * lerp(0.13, 0.18, run);
  tgt.spRy = -sn * lerp(0.17, 0.28, run);
  tgt.hipsRz = cs * 0.045;
  tgt.spRz = -cs * 0.03;
  tgt.spRx = lerp(0.06, 0.3, run);
  tgt.nkRx = -lerp(0.04, 0.2, run);
  tgt.nkRy = sn * 0.05;
  for (const k in tgt) o[k] = lerp(o[k], tgt[k], w);
}

function air(o, t, c, vy) {
  o.llx = -0.7; o.lkx = 1.1; o.rlx = -0.15; o.rkx = 0.55;
  o.lfx = 0.2; o.rfx = 0.25;
  o.lsx = -0.4; o.rsx = 0.3; o.lsz = 0.7; o.rsz = -0.7;
  o.lex = -0.5; o.rex = -0.5;
  o.spRx = 0.1;
  o.hipsY = 0;
}

// ---------------------------------------------------------------------------
// Actions. Each writes target values for the channels it controls.
export const ACTIONS = {
  wave: { upper: true, fn(o, t) {
    const w = Math.sin(t * 9);
    o.rsz = -2.55 + w * 0.22; o.rsx = -0.25; o.rsy = -0.3; o.rex = -0.45 - w * 0.25;
    o.nkRz = 0.1; o.nkRy = -0.12; o.nkRx = -0.05; o.spRz = 0.05;
  } },
  phone: { upper: true, fn(o, t) {
    o.rsx = -0.2; o.rsz = -0.62; o.rsy = -1.55; o.rex = -2.35; o.rhx = 0; o.rhz = 0;
    o.nkRz = -0.18 + Math.sin(t * 1.3) * 0.05; o.nkRy = Math.sin(t * 0.7) * 0.25; o.nkRx = 0.02;
    o.lsx = -0.15; o.lsz = 0.35; o.lsy = -1.4; o.lex = -1.6; // hand on hip-ish
  } },
  text: { upper: true, fn(o, t) {
    o.rsx = -0.45; o.rsz = -0.2; o.rex = -1.35; o.rsy = 0.25;
    o.lsx = -0.45; o.lsz = 0.2; o.lex = -1.35; o.lsy = -0.25;
    o.rhx = Math.sin(t * 14) * 0.1; o.nkRx = 0.45; o.spRx = 0.12;
  } },
  stretch: { upper: true, fn(o, t) {
    const s = Math.sin(t * 2.2);
    o.lsz = 2.85; o.rsz = -2.85; o.lsx = -0.1; o.rsx = -0.1; o.lex = -0.25; o.rex = -0.25;
    o.lsy = 0; o.rsy = 0;
    o.spRx = -0.18 + s * 0.06; o.spRz = s * 0.12; o.nkRx = -0.35; o.lid = 0.6;
  } },
  dance: { upper: false, fn(o, t, c) {
    const b = t * 7.2;
    const s = Math.sin(b), s2 = Math.sin(b * 0.5);
    const style = c.seed % 3;
    o.hipsY = -0.05 + Math.abs(s) * 0.05;
    o.lkx = 0.25 + Math.abs(s) * 0.2; o.rkx = 0.25 + Math.abs(s) * 0.2;
    o.llx = -0.14; o.rlx = -0.14; o.lfx = -0.1; o.rfx = -0.1;
    o.hipsRz = s2 * 0.14; o.llz = -o.hipsRz + 0.05; o.rlz = -o.hipsRz - 0.05;
    o.nkRz = Math.sin(b + 1) * 0.15; o.nkRx = -0.08 + Math.abs(s) * 0.1;
    if (style === 0) { // disco point
      const up = s2 > 0;
      o.rsz = up ? -2.6 : -0.6; o.rsx = up ? -0.4 : -0.2; o.rex = -0.1;
      o.lsz = 0.5; o.lsx = -0.3; o.lex = -1.7; o.lsy = 0.6;
      o.spRz = up ? 0.12 : -0.08;
    } else if (style === 1) { // arm pump
      o.lsx = -1.0 + s * 0.5; o.rsx = -1.0 - s * 0.5; o.lex = -1.4; o.rex = -1.4;
      o.lsz = 0.4; o.rsz = -0.4; o.lsy = 0.3; o.rsy = -0.3;
      o.spRy = s2 * 0.3;
    } else { // wavy arms
      o.lsz = 1.3 + s * 0.4; o.rsz = -1.3 + s * 0.4; o.lex = -0.6 - s * 0.4; o.rex = -0.6 + s * 0.4;
      o.lsx = -0.3; o.rsx = -0.3; o.spRz = s * 0.1;
    }
  } },
  sit: { upper: false, fn(o, t, c) {
    o.rootY = -0.36; o.hipsY = 0; o.hipsRz = 0; o.hipsRy = 0;
    o.llx = -1.5; o.rlx = -1.5; o.lkx = 1.45; o.rkx = 1.45; o.lfx = 0.05; o.rfx = 0.05;
    o.llz = 0.1; o.rlz = -0.1;
    o.lsx = -0.45; o.rsx = -0.45; o.lex = -0.75; o.rex = -0.75; o.lsz = c.armOut + 0.05; o.rsz = -c.armOut - 0.05;
    o.lsy = 0.3; o.rsy = -0.3;
    o.spRx = -0.04 + Math.sin(t * 1.5) * 0.015; o.nkRy = Math.sin(t * 0.35 + c.seed) * 0.4; o.nkRx = 0.0;
  } },
  sitType: { upper: false, fn(o, t, c) {
    ACTIONS.sit.fn(o, t, c);
    o.lsx = -0.75; o.rsx = -0.75; o.lex = -1.25; o.rex = -1.25; o.lsz = 0.15; o.rsz = -0.15; o.lsy = -0.15; o.rsy = 0.15;
    o.lhx = Math.sin(t * 17) * 0.15; o.rhx = Math.sin(t * 15 + 1) * 0.15;
    o.spRx = 0.16; o.nkRx = 0.05; o.nkRy = Math.sin(t * 0.3) * 0.1;
  } },
  sitPhone: { upper: false, fn(o, t, c) {
    ACTIONS.sit.fn(o, t, c);
    ACTIONS.text.fn(o, t, c);
  } },
  sitGuitar: { upper: false, fn(o, t, c) {
    ACTIONS.sit.fn(o, t, c);
    o.lsx = -0.6; o.lsz = 0.75; o.lsy = 0.3; o.lex = -1.45;
    o.rsx = -0.45; o.rsz = -0.35; o.rex = -1.25 + Math.sin(t * 9) * 0.2; o.rsy = 0.5;
    o.nkRx = 0.3; o.nkRz = Math.sin(t * 2) * 0.1;
  } },
  sleep: { upper: false, fn(o, t, c) {
    ACTIONS.sit.fn(o, t, c);
    o.nkRx = 0.5 + Math.sin(t * 1.1) * 0.04; o.nkRy = 0; o.nkRz = 0.25; o.lid = 1.6; o.spRx = 0.15;
    o.lsx = -0.3; o.rsx = -0.3; o.lex = -0.5; o.rex = -0.5;
  } },
  warm: { upper: true, fn(o, t) {
    const r = Math.sin(t * 5);
    o.lsx = -1.2; o.rsx = -1.2; o.lsz = 0.12; o.rsz = -0.12; o.lex = -0.3; o.rex = -0.3;
    o.lsy = -0.5 + r * 0.1; o.rsy = 0.5 + r * 0.1;
    o.lhx = -0.4; o.rhx = -0.4;
    o.spRx = 0.1; o.nkRx = 0.12;
  } },
  admire: { upper: true, fn(o, t) {
    o.lsx = 0.38; o.rsx = 0.38; o.lsz = 0.22; o.rsz = -0.22; o.lsy = -1.1; o.rsy = 1.1; o.lex = -1.5; o.rex = -1.5;
    o.nkRx = -0.12 + Math.sin(t * 0.6) * 0.04; o.nkRz = Math.sin(t * 0.45) * 0.12; o.spRx = -0.04;
  } },
  talk: { upper: true, fn(o, t, c) {
    const k = c.seed;
    o.rsx = -0.55 + Math.sin(t * 2.7 + k) * 0.28; o.rex = -1.1 + Math.sin(t * 4.1 + k) * 0.35; o.rsz = -0.25; o.rsy = 0.4;
    o.lsx = -0.3 + Math.sin(t * 2.1 + 2 + k) * 0.2; o.lex = -0.9 + Math.sin(t * 3.3 + k) * 0.3; o.lsz = 0.25; o.lsy = -0.4;
    o.nkRy = Math.sin(t * 1.1 + k) * 0.18; o.nkRx = Math.sin(t * 3.6) * 0.05; o.nkRz = Math.sin(t * 0.8 + k) * 0.08;
  } },
  listen: { upper: true, fn(o, t, c) {
    // arms crossed
    o.lsx = -0.55; o.lsz = 0.32; o.lsy = 0.5; o.lex = -1.95;
    o.rsx = -0.5; o.rsz = -0.34; o.rsy = -0.5; o.rex = -1.95;
    o.nkRx = Math.max(0, Math.sin(t * 2.2 + c.seed)) * 0.12; o.nkRz = 0.08;
  } },
  drink: { upper: true, fn(o, t) {
    const cyc = t % 4;
    const up = cyc > 2.2 && cyc < 3.4;
    o.rsx = up ? -0.75 : -0.35; o.rex = up ? -2.25 : -1.45; o.rsz = -0.25; o.rsy = up ? 0.6 : 0.2;
    o.nkRx = up ? -0.25 : 0.05;
    o.lsz = 0.3; o.lsx = 0.1; o.lex = -0.3;
  } },
  point: { upper: true, fn(o, t) {
    o.rsx = -1.5; o.rex = -0.1; o.rsz = -0.12; o.rsy = 0; o.nkRx = 0; o.spRx = 0.05;
    o.lsz = 0.25; o.lex = -0.4;
  } },
  shout: { upper: true, fn(o, t) {
    o.rsx = -1.5 + Math.sin(t * 12) * 0.12; o.rex = -0.1; o.rsz = -0.12; o.rsy = 0;
    o.lsx = -0.6; o.lsz = 0.6; o.lex = -1.6; o.lsy = 1.2; o.spRx = -0.08; o.nkRx = -0.15; o.lid = -1.2;
  } },
  clap: { upper: true, fn(o, t) {
    const s = Math.sin(t * 13);
    o.lsx = -1.0; o.rsx = -1.0; o.lex = -1.0; o.rex = -1.0;
    o.lsz = -0.05 + s * 0.15; o.rsz = 0.05 - s * 0.15; o.lsy = 0.3; o.rsy = -0.3;
    o.nkRx = -0.1;
  } },
  steal: { upper: false, fn(o, t) {
    o.hipsY = -0.2; o.llx = -0.75; o.lkx = 1.25; o.lfx = -0.5; o.rlx = -0.1; o.rkx = 0.95; o.rfx = -0.85;
    o.spRx = 0.55; o.nkRx = -0.35; o.nkRy = Math.sin(t * 3.2) * 0.55;
    o.rsx = -1.35 + Math.sin(t * 8) * 0.18; o.rex = -0.35; o.rsz = -0.1; o.rsy = 0;
    o.lsx = -1.15 + Math.sin(t * 8 + 1.5) * 0.18; o.lex = -0.45; o.lsz = 0.1; o.lsy = 0;
    o.eyeX = Math.sin(t * 3.2) * 0.012; o.lid = -0.9;
  } },
  handsUp: { upper: false, fn(o, t) {
    o.lsz = 1.35; o.rsz = -1.35; o.lsy = HP; o.rsy = -HP; o.lex = -1.45; o.rex = -1.45; o.lsx = -0.2; o.rsx = -0.2;
    o.nkRx = -0.1 + Math.sin(t * 9) * 0.03; o.lid = -1.25; o.hipsY = Math.sin(t * 18) * 0.004;
  } },
  cheer: { upper: false, fn(o, t) {
    const j = Math.abs(Math.sin(t * 6));
    o.lsz = 2.6; o.rsz = -2.6; o.lex = -0.3; o.rex = -0.3; o.lsx = -0.2; o.rsx = -0.2;
    o.rootY = j * 0.14; o.lkx = 0.3 - j * 0.25; o.rkx = 0.3 - j * 0.25; o.llx = -0.15; o.rlx = -0.15;
    o.nkRx = -0.25; o.spRx = -0.05;
  } },
  inspect: { upper: true, fn(o, t) {
    o.spRx = 0.25; o.nkRx = 0.08; o.nkRy = Math.sin(t * 0.9) * 0.2;
    o.rsx = -0.7; o.rsz = -0.2; o.rsy = -0.9; o.rex = -2.15;
    o.lsx = -0.6; o.lsz = 0.35; o.lsy = 0.6; o.lex = -1.75;
    o.lid = -0.2;
  } },
  flashlight: { upper: true, fn(o, t) {
    o.rsx = -1.25; o.rex = -0.25; o.rsz = -0.05; o.rsy = 0; o.rhx = 0;
  } },
  lookAround: { upper: true, fn(o, t) {
    o.nkRy = Math.sin(t * 1.4) * 0.75; o.spRy = Math.sin(t * 1.4) * 0.2;
    o.lsx = -0.1; o.lsz = 0.45; o.lsy = 1.0; o.lex = -1.3; o.rsx = -0.1; o.rsz = -0.45; o.rsy = -1.0; o.rex = -1.3;
  } },
  shrug: { upper: true, fn(o, t) {
    o.lsz = 0.55; o.rsz = -0.55; o.lsy = HP; o.rsy = -HP; o.lex = -1.2; o.rex = -1.2; o.lsx = -0.3; o.rsx = -0.3;
    o.nkRz = 0.2; o.lid = -0.3;
  } },
  facepalm: { upper: true, fn(o, t) {
    o.rsx = -0.9; o.rsz = -0.2; o.rsy = -1.1; o.rex = -2.3; o.nkRx = 0.35; o.spRx = 0.12; o.lid = 1.6;
  } },
  read: { upper: true, fn(o, t) {
    o.lsx = -0.5; o.rsx = -0.5; o.lex = -1.4; o.rex = -1.4; o.lsz = 0.18; o.rsz = -0.18; o.lsy = -0.3; o.rsy = 0.3;
    o.nkRx = 0.38 + Math.sin(t * 0.5) * 0.04; o.nkRy = Math.sin(t * 0.9) * 0.08;
  } },
  counter: { upper: true, fn(o, t) {
    o.lsx = -0.85; o.rsx = -0.85; o.lex = -0.55; o.rex = -0.55; o.lsz = 0.1; o.rsz = -0.1;
    o.lhx = Math.sin(t * 9) * 0.2; o.rhx = Math.sin(t * 7 + 1) * 0.2; o.spRx = 0.22; o.nkRx = 0.2;
  } },
  water: { upper: true, fn(o, t) {
    o.rsx = -0.95 + Math.sin(t * 1.2) * 0.1; o.rex = -0.3; o.rsz = -0.2; o.spRx = 0.2; o.nkRx = 0.3;
    o.lsz = 0.3; o.lsy = -1.3; o.lex = -1.5;
  } },
  fish: { upper: true, fn(o, t) {
    const tw = Math.sin(t * 0.7) > 0.93 ? Math.sin(t * 20) * 0.1 : 0;
    o.rsx = -0.9 + tw; o.rex = -0.6; o.rsz = -0.1; o.lsx = -0.9 + tw; o.lex = -0.75; o.lsz = 0.05; o.lsy = 0.3; o.rsy = -0.3;
    o.nkRx = 0.0;
  } },
  sweep: { upper: true, fn(o, t) {
    const s = Math.sin(t * 2.4);
    o.rsx = -0.6 + s * 0.3; o.rex = -0.6; o.lsx = -0.9 + s * 0.3; o.lex = -0.9; o.rsz = -0.2; o.lsz = 0.1;
    o.spRx = 0.22; o.spRy = s * 0.15; o.nkRx = 0.25;
  } },
  lineup: { upper: true, fn(o, t) {
    o.lsx = -0.55; o.rsx = -0.55; o.lex = -1.35; o.rex = -1.35; o.lsz = 0.12; o.rsz = -0.12; o.lsy = -0.25; o.rsy = 0.25;
    o.nkRx = -0.04 + Math.sin(t * 0.8) * 0.02;
  } },
  tackled: { upper: false, fn(o, t) {
    o.rootRx = 1.45; o.rootY = 0.12; o.rootZ = 0.0; o.hipsY = 0;
    o.lsz = 2.4; o.rsz = -2.4; o.lex = -0.3; o.rex = -0.3; o.llx = 0.1; o.rlx = 0.2; o.lkx = 0.4 + Math.sin(t * 9) * 0.3; o.rkx = 0.4 - Math.sin(t * 9) * 0.3;
    o.nkRx = -0.6; o.lid = 0.3;
  } },
  tackle: { upper: false, fn(o, t) {
    o.rootRx = 1.3; o.rootY = 0.25; o.hipsY = 0;
    o.lsx = -2.6; o.rsx = -2.6; o.lex = -0.2; o.rex = -0.2; o.llx = 0.3; o.rlx = 0.1; o.lkx = 0.5; o.rkx = 0.7;
    o.nkRx = -0.7; o.lid = -1.2;
  } },
};

// ---------------------------------------------------------------------------
export class Animator {
  constructor(char) {
    this.c = char; // has seed, armOut, bones
    this.cur = emptyPose();
    this.tgt = emptyPose();
    this.base = emptyPose();
    this.act = emptyPose();
    this.phase = Math.random() * 6;
    this.t = Math.random() * 10;
    this.action = null;
    this.actionT = 0;
    this.actionW = 0;
    this.prevAction = null;
    this.blinkT = 1 + Math.random() * 3;
    this.blink = 0;
    this.lookX = 0; this.lookY = 0; this.lookT = 0;
    this.headYaw = 0; // extra head turn for "looking at" something
    this.headPitch = 0;
    this.lidBias = 0;
    this.stiff = 14;
    this.onStep = null;
  }
  play(name) {
    if (this.action === name) return;
    if (name && !ACTIONS[name]) { console.warn('no action', name); return; }
    this.prevAction = this.action;
    this.action = name;
    this.actionT = 0;
  }
  stop() { this.play(null); }

  update(dt, speed, grounded = true, vy = 0) {
    const c = this.c;
    this.t += dt;
    // phase driven by distance
    const stride = lerp(1.25, 2.1, clamp((speed - 2) / 2, 0, 1));
    const prevPh = this.phase;
    this.phase += (speed * dt / stride) * Math.PI * 2;
    if (speed > 0.3 && Math.floor(prevPh / Math.PI) !== Math.floor(this.phase / Math.PI) && this.onStep) this.onStep(speed);

    const b = this.base;
    for (const k of CH) b[k] = 0;
    b.lid = -0.55 + this.lidBias;
    idle(b, this.t, c);
    if (speed > 0.05) locomote(b, this.phase, speed, c);
    if (!grounded) air(b, this.t, c, vy);

    // action layer
    if (this.action) { this.actionW = Math.min(1, this.actionW + dt * 5); this.actionT += dt; }
    else this.actionW = Math.max(0, this.actionW - dt * 5);
    const name = this.action || this.prevAction;
    const tgt = this.tgt;
    if (name && this.actionW > 0) {
      const A = ACTIONS[name];
      const a = this.act;
      for (const k of CH) a[k] = b[k];
      A.fn(a, this.actionT, c);
      const w = this.actionW;
      const moving = speed > 0.3;
      for (const k of CH) {
        // upper-body actions keep the legs walking
        if (A.upper && !UPPER.has(k) && k !== 'lid' && k !== 'eyeX') tgt[k] = b[k];
        else if (A.upper && moving && !RIGHT_ARM.has(k) && name !== 'stretch' && name !== 'text' && name !== 'flashlight' && UPPER.has(k) && k[0] === 'l') tgt[k] = lerp(b[k], a[k], w * 0.5);
        else tgt[k] = lerp(b[k], a[k], w);
      }
    } else {
      for (const k of CH) tgt[k] = b[k];
    }
    // head look offsets
    tgt.nkRy += this.headYaw;
    tgt.nkRx += this.headPitch;
    // eyes
    this.lookT -= dt;
    if (this.lookT <= 0) {
      this.lookT = 0.6 + Math.random() * 2.2;
      this.lookX = (Math.random() - 0.5) * 0.022;
      this.lookY = (Math.random() - 0.5) * 0.012;
    }
    tgt.eyeX += this.lookX; tgt.eyeY += this.lookY;
    // blink
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 0.13; this.blinkT = 1.8 + Math.random() * 3.5; }
    if (this.blink > 0) { this.blink -= dt; tgt.lid = 1.6; }

    const cur = this.cur;
    const k = this.stiff;
    const f = 1 - Math.exp(-k * dt);
    const fl = 1 - Math.exp(-40 * dt);
    for (const key of CH) cur[key] += (tgt[key] - cur[key]) * (key === 'lid' ? fl : f);
    this.apply();
  }

  apply() {
    const p = this.cur, B = this.c.bones;
    B.root.position.set(p.rootX, p.rootY, p.rootZ);
    B.root.rotation.set(p.rootRx, 0, p.rootRz);
    B.hips.position.y = 0.88 + p.hipsY;
    B.hips.rotation.set(p.hipsRx, p.hipsRy, p.hipsRz);
    B.spine.rotation.set(p.spRx, p.spRy, p.spRz);
    B.neck.rotation.set(p.nkRx, p.nkRy, p.nkRz);
    B.lSh.rotation.set(p.lsx, p.lsy, p.lsz);
    B.rSh.rotation.set(p.rsx, p.rsy, p.rsz);
    B.lEl.rotation.x = p.lex;
    B.rEl.rotation.x = p.rex;
    B.lHand.rotation.set(p.lhx, 0, p.lhz);
    B.rHand.rotation.set(p.rhx, 0, p.rhz);
    B.lHip.rotation.set(p.llx, 0, p.llz);
    B.rHip.rotation.set(p.rlx, 0, p.rlz);
    B.lKnee.rotation.x = p.lkx;
    B.rKnee.rotation.x = p.rkx;
    B.lFoot.rotation.x = p.lfx;
    B.rFoot.rotation.x = p.rfx;
    B.lids.rotation.x = p.lid;
    const pb = B.pupils.userData.bind;
    B.pupils.position.set(pb.x + p.eyeX, pb.y + p.eyeY, pb.z);
  }
}
