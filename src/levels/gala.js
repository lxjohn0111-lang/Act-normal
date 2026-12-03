// LEVEL 4 - "Black Tie Burglary": a mansion charity gala with a jazz band and a dance floor.
import * as THREE from 'three';
import { Level } from '../world/level.js';
import * as P from '../models/props.js';
import { tileTex, woodTex, wallTex, carpetTex, signTex, glowTex } from '../gfx/textures.js';
import { Builder } from '../gfx/builder.js';

export const galaDef = {
  id: 'gala', name: 'Black Tie Burglary', place: 'Vandermoney Mansion Gala', theme: 'gala', seed: 53,
  time: 240, quota: 4, npcs: 22, detectives: 2, dark: false, danceOk: true,
  desc: 'Champagne, jazz and priceless trinkets. Dancing is totally normal here - use it.',
  lootPreview: ['egg', 'necklace', 'sax', 'record'],
  roles: ['waiter', 'waiter', 'waiter', 'waiter'],
  build: buildGala,
};

const GOLD = '#c9a040', CREAM = '#efe6d2', WOOD = '#5a3420';

function buildGala(game) {
  const L = new Level(game, galaDef);
  L.bounds = { x0: -20, z0: -14, x1: 20, z1: 14 };
  const b = L.b;

  // ---------- floors ----------
  L.floor(-8, -14, 8, 6, woodTex('#6a3a22', 'herring'), 2.2);
  L.floor(-8, 6, 8, 14, tileTex('#efe8da', '#1a1a1a', 'foyer', 2), 2.4);
  L.floor(-20, -14, -8, 2, carpetTex('#6a1a22', '#5a141c', 'dinc'), 2);
  L.floor(-20, 2, -8, 14, tileTex('#f4e8ea', '#e8d0d6', 'powder', 4), 1.6);
  L.floor(8, -14, 20, -6, carpetTex('#2a4a3a', '#22402f', 'libc'), 2);
  L.floor(8, -6, 20, 2, woodTex('#3a2418', 'bar'), 2);
  L.floor(8, 2, 20, 14, tileTex('#c8c0a8', '#b0a890', 'garden', 2), 2);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#141018' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; L.root.add(ground);
  // red carpet from the doors to the ballroom
  b.box(2.2, 0.012, 9.2, '#a01828', 0, 0.006, 9.6, {});
  for (const s of [-1, 1]) b.box(0.08, 0.014, 9.2, GOLD, s * 1.08, 0.007, 9.6, { mat: 'gold' });

  // ---------- walls ----------
  const H = 4.2;
  const ext = { h: H, tex: wallTex('#e8d8c0', 'gw', '#d8c4a4'), color: '#e8d8c0', t: 0.35, baseColor: '#3a2418', trimColor: GOLD };
  L.wall(-20, -14, 20, -14, { ...ext });
  L.wall(-20, 14, 20, 14, { ...ext, doors: [{ at: 20, w: 3.2, h: 3.2 }], windows: [{ at: 8, w: 2.4, y0: 1, y1: 3.2 }, { at: 32, w: 2.4, y0: 1, y1: 3.2 }] });
  L.wall(-20, -14, -20, 14, { ...ext, windows: [{ at: 21, w: 2.4, y0: 1, y1: 3.2 }] });
  L.wall(20, -14, 20, 14, { ...ext, windows: [{ at: 20, w: 2.4, y0: 1, y1: 3.2 }, { at: 24.5, w: 2.4, y0: 1, y1: 3.2 }] });
  const inner = (c, k, s) => ({ h: H, tex: wallTex(c, k, s), color: c, t: 0.25, baseColor: '#3a2418', trimColor: GOLD, doorFrame: '#3a2418' });
  L.wall(-8, -14, -8, 14, { ...inner('#7a2a2e', 'dinw', '#6a2226'), doors: [{ at: 10, w: 3.0, h: 3.0 }, { at: 23, w: 1.8 }] });
  L.wall(8, -14, 8, 14, { ...inner('#e8d8c0', 'bw2', '#d8c4a4'), doors: [{ at: 4, w: 2.0 }, { at: 12, w: 3.0, h: 3.0 }, { at: 24, w: 2.4 }] });
  L.wall(-20, 2, -8, 2, { ...inner('#e8c0c8', 'pw', '#dcb0ba'), doors: [{ at: 9, w: 1.8 }] });
  L.wall(8, -6, 20, -6, { ...inner('#2a4a3a', 'lw', '#244032'), doors: [{ at: 6, w: 2.0 }] });
  L.wall(8, 2, 20, 2, { ...inner('#3a2a4a', 'barw', '#30223e'), doors: [{ at: 4, w: 2.4 }] });
  L.wall(-8, 6, 8, 6, { ...inner('#e8d8c0', 'fw', '#d8c4a4'), doors: [{ at: 8, w: 5.0, h: 3.4 }] });

  // ================= BALLROOM =================
  const floor = danceFloor(L, 0, -1.6, 8, 7);
  for (let i = 0; i < 12; i++) {
    const x = -3.2 + (i % 4) * 2.1, z = -4.4 + Math.floor(i / 4) * 2.3;
    L.addSpot({ type: 'dance', anim: 'dance', x: x + (Math.random() - 0.5) * 0.4, z: z + (Math.random() - 0.5) * 0.4, ry: Math.random() * 6.28, dur: [10, 22], label: 'Dance!' });
  }
  // stage
  b.rbox(9.0, 0.5, 3.6, 0.06, '#3a2418', 0, 0.25, -12.1, {});
  b.box(9.2, 0.06, 3.8, GOLD, 0, 0.5, -12.1, { mat: 'gold' });
  b.box(8.9, 0.02, 3.5, '#4a2a1a', 0, 0.52, -12.1, {});
  for (let i = 0; i < 3; i++) b.box(2.0, 0.12, 0.35, '#3a2418', 0, 0.06 + i * 0.13, -10.1 + (2 - i) * 0.3 - 0.6, {});
  L.addCollider(-4.5, -13.9, 4.5, -10.3, 0.5);
  curtains(L, 0, -13.7, 9.6);
  grandPiano(L, -5.4, -9.0, Math.PI / 2);
  drumKit(L, 1.2, -12.6);
  doubleBass(L, 3.4, -12.2);
  micStand(L, 0, -10.9);
  saxStand(L, -1.3, -10.75);
  L.placeLoot('sax', -1.3, 0.52, -10.75, 0.4, 1.0);
  L.addSpot({ type: 'stage', anim: 'clap', x: -1.5, z: -8.6, ry: Math.PI, dur: [6, 12], label: 'Applaud the band' });
  L.addSpot({ type: 'stage', anim: 'clap', x: 1.5, z: -8.6, ry: Math.PI, dur: [6, 12], label: 'Applaud the band' });
  L.addSpot({ type: 'stage', anim: 'cheer', x: 0, z: -8.4, ry: Math.PI, dur: [6, 10], label: 'Cheer!' });
  // chandeliers
  const ch1 = chandelier(L, -3.2, -1.6);
  const ch2 = chandelier(L, 3.2, -1.6);
  // side tables with champagne & seating around the dance floor
  for (const [x, z] of [[-6.4, -4.5], [6.4, -4.5], [-6.4, 1.6], [6.4, 1.6]]) highTable(L, x, z);
  for (const [x, z, ry] of [[-6.5, 4.7, Math.PI], [6.5, 4.7, Math.PI]]) P.sofa(L, x, z, ry, '#7a1a2a', 2, { pillowColor: GOLD });
  // champagne tower
  champagneTower(L, 6.4, -8.6);
  L.addSpot({ type: 'champ', anim: 'drink', x: 5.4, z: -8.6, ry: Math.PI / 2, dur: [6, 12], label: 'Sip champagne' });
  P.plant(L, -7.3, -13.2, 'palm', 1.3, GOLD);
  P.plant(L, 7.3, -13.2, 'palm', 1.3, GOLD);
  P.plant(L, -7.4, -6.6, 'palm', 1.2, GOLD);
  P.plant(L, 7.4, -6.6, 'palm', 1.2, GOLD);
  for (const x of [-7.8, 7.8]) for (const z of [-11, -2, 3]) sconce(L, x, 2.6, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  banner(L, 0, 3.75, 5.86, Math.PI, 'CHARITY GALA', '#1a1a22', GOLD);

  // ================= DINING HALL =================
  banquetTable(L, -13.8, -6.2, 7.2);
  buffet(L, -14, -13.3);
  L.addSpot({ type: 'buffet', anim: 'counter', x: -15.5, z: -12.5, ry: Math.PI, dur: [6, 12], label: 'Raid the buffet' });
  L.addSpot({ type: 'buffet', anim: 'counter', x: -12.5, z: -12.5, ry: Math.PI, dur: [6, 12], label: 'Raid the buffet' });
  L.addSpot({ type: 'buffet', anim: 'drink', x: -17.6, z: -12.5, ry: Math.PI, dur: [6, 12], label: 'Ladle some punch' });
  fireplace(L, -19.8, -1.8, Math.PI / 2);
  L.addSpot({ type: 'fire', anim: 'warm', x: -18.6, z: -1.8, ry: -Math.PI / 2, dur: [6, 12], label: 'Warm up by the fire' });
  P.wallArt(L, -19.8, 2.3, -9.5, Math.PI / 2, 'portrait', 71, 1.1, 1.4, GOLD);
  P.wallArt(L, -14, 2.4, -13.8, 0, 'landscape', 72, 2.4, 1.2, GOLD);
  P.wallArt(L, -8.15, 2.3, -11, -Math.PI / 2, 'portrait', 73, 1.0, 1.3, GOLD);
  P.plant(L, -19.2, 1.2, 'bush', 1.2, GOLD);
  P.plant(L, -8.8, -13.2, 'monstera', 1.2, GOLD);

  // ================= POWDER ROOM (disguise booths) =================
  P.restroomBooth(L, -19.0, 5.2, Math.PI / 2, 'POWDER ROOM');
  P.restroomBooth(L, -19.0, 7.6, Math.PI / 2, 'POWDER ROOM');
  vanity(L, -14.0, 13.6, Math.PI);
  vanity(L, -11.2, 13.6, Math.PI);
  L.addSpot({ type: 'mirror', anim: 'admire', x: -14.0, z: 12.7, ry: 0, dur: [5, 10], label: 'Powder your nose' });
  L.addSpot({ type: 'mirror', anim: 'admire', x: -11.2, z: 12.7, ry: 0, dur: [5, 10], label: 'Check your teeth' });
  bust(L, -16.6, 13.4);
  L.placeLoot('necklace', -16.6, 0.81, 13.4, Math.PI, 1.0);
  coatRack(L, -8.7, 4.0);
  coatRack(L, -8.7, 5.3);
  P.sofa(L, -14.4, 3.0, 0, '#e8a0b0', 2, { pillowColor: '#ffffff' });
  P.plant(L, -8.8, 13.2, 'monstera', 1.0, '#e8a0b0');

  // ================= LIBRARY =================
  for (const x of [9.4, 10.8, 12.2, 15.8, 17.2, 18.6]) P.bookshelf(L, x, -13.6, 0, 1.35, 2.6, '#3a2214');
  for (const z of [-12.2, -10.8, -9.4, -8.0]) P.bookshelf(L, 19.6, z, -Math.PI / 2, 1.35, 2.6, '#3a2214');
  ladder(L, 14.0, -13.3);
  armchair(L, 10.4, -8.4, Math.PI * 0.75, '#2a5a3a', { type: 'lib', anim: 'read', dur: [12, 24], label: 'Read a book' });
  armchair(L, 12.6, -8.4, -Math.PI * 0.75, '#2a5a3a', { type: 'lib', anim: 'read', dur: [12, 24], label: 'Read a book' });
  globe(L, 11.5, -10.6);
  displayCaseG(L, 16.2, -9.6);
  L.placeLoot('egg', 16.2, 1.06, -9.6, 0, 1.0);
  L.addSpot({ type: 'egg', anim: 'admire', x: 16.2, z: -8.5, ry: Math.PI, dur: [5, 10], label: 'Admire the egg' });
  P.rug(L, 11.5, -9.6, 4.0, 3.0, 0, '#3a1a1a', GOLD);
  P.floorLamp(L, 9.0, -7.0, '#ffd8a0');

  // ================= BAR LOUNGE =================
  barCounter(L, 18.0, -2.0, 5.2);
  for (let i = 0; i < 5; i++) {
    const z = -4.4 + i * 1.2;
    stool(L, 16.95, z);
    L.addSpot({ type: 'bar', anim: i % 2 ? 'drink' : 'talk', x: 16.95, z, ry: Math.PI / 2, sit: true, dur: [10, 20], label: 'Order a drink', y: 0.22 });
  }
  L.addSpot({ type: 'barkeep', anim: 'counter', x: 19.3, z: -2.0, ry: -Math.PI / 2, dur: [10, 20], label: 'Mix a cocktail' });
  L.placeLoot('wine', 18.0, 1.12, 0.3, 0, 1.0);
  P.sofa(L, 10.4, -3.6, Math.PI / 2, '#4a2a5a', 3, { pillowColor: GOLD });
  P.coffeeTable(L, 12.2, -3.6, Math.PI / 2);
  armchair(L, 13.9, -3.6, -Math.PI / 2, '#4a2a5a', { type: 'lounge', anim: 'sitPhone', dur: [10, 20], label: 'Lounge' });
  jukebox(L, 9.0, 1.3, Math.PI);
  L.addSpot({ type: 'jukebox', anim: 'dance', x: 9.0, z: 0.3, ry: 0, dur: [6, 12], label: 'Pick a song' });
  recordStand(L, 15.4, 1.3);
  L.placeLoot('record', 15.4, 0.99, 1.3, Math.PI, 1.0);
  L.texMat('bar_sign', signTex('THE GILDED OLIVE', '#1a0a1e', '#ffcf5a', 384, 72, 'bold 38px "Lilita One", sans-serif'));
  b.plane(2.4, 0.45, '#ffffff', 19.8, 3.0, -2.0, { mat: 'bar_sign', ry: -Math.PI / 2 });

  // ================= WINTER GARDEN =================
  for (const [x0, z0, x1, z1] of [[10, 4.2, 14.4, 5.0], [15.6, 4.2, 19.6, 5.0], [10, 7.6, 12.2, 8.4], [13.4, 7.6, 17.8, 8.4], [14.6, 10.8, 19.6, 11.6], [10, 10.8, 13.4, 11.6]]) hedge(L, x0, z0, x1, z1);
  pedestalG(L, 18.6, 9.6);
  L.placeLoot('trophy', 18.6, 0.95, 9.6, -Math.PI / 2, 1.0);
  fountain(L, 12.0, 9.6, 0.8);
  for (const [x, z, ry] of [[16.6, 6.3, 0], [11.2, 13.1, Math.PI]]) P.bench(L, x, z, ry, 1.8, '#d8d0c0', '#8a8478', { label: 'Smell the roses' });
  for (let i = 0; i < 10; i++) roseBush(L, 9.2 + Math.random() * 10, 2.8 + Math.random() * 0.4);
  L.addSpot({ type: 'garden', anim: 'admire', x: 13.9, z: 9.6, ry: -Math.PI / 2, dur: [5, 10], label: 'Toss a coin' });

  // ================= FOYER =================
  fountain(L, -4.4, 10.0, 1.0);
  L.addSpot({ type: 'fount', anim: 'phone', x: -4.4, z: 8.05, ry: Math.PI, dur: [6, 12], label: 'Take a selfie' });
  coatCheck(L, 5.6, 9.0);
  L.addSpot({ type: 'check', anim: 'counter', x: 5.6, z: 8.15, ry: 0, dur: [8, 16], label: 'Check a coat', player: true });
  for (const x of [-2.2, 2.2]) for (const z of [7.8, 12.6]) P.stanchions(L, [[x, z], [x, z + (z < 10 ? 1.6 : -1.6)]], '#a01828');
  L.setExit(0, 12.9, Math.PI, { label: 'Limo' });
  limo(L, 0, 17.0);
  P.plant(L, -7.2, 13.2, 'palm', 1.3, GOLD);
  P.plant(L, 7.2, 13.2, 'palm', 1.3, GOLD);
  for (const x of [-6, 6]) for (const z of [7, 13]) sconce(L, x < 0 ? -7.84 : 7.84, 2.4, z - 0.5, x < 0 ? Math.PI / 2 : -Math.PI / 2);
  L.texMat('gala_board', signTex('WELCOME, DARLINGS', '#1a1a22', GOLD, 384, 72, 'bold 36px "Lilita One", sans-serif'));
  easelSign(L, 3.0, 11.6, 0.4, 'gala_board');

  // ---------- lights ----------
  L.pointLight(-3.2, 3.2, -1.6, '#ffd8a0', 10, 12, false);
  L.pointLight(3.2, 3.2, -1.6, '#ffd8a0', 10, 12, false);
  L.pointLight(0, 3.0, -11.5, '#ffb070', 8, 9, true, 5);
  L.pointLight(-14, 3.0, -6.2, '#ffc890', 7, 11, false);
  L.pointLight(14, 2.8, -1.8, '#c890ff', 6, 10, true, 5);
  for (const [x, z] of [[-14, 8], [14, -10], [14, 8], [0, 10]]) L.lightPool(x, z, '#ffe8c8', 6, 0.1);

  // ---------- animation ----------
  const pools = [['#ff4a8a', 1.3, 0.7], ['#4ac8ff', 0.9, 1.1], ['#ffd84a', 1.1, 1.7]].map(([c, a, b2]) => {
    const m = L.lightPool(0, -1.6, c, 3.2, 0.35, 0.03);
    m.userData = { a, b: b2 };
    return m;
  });
  L.updaters.push((dt, t) => {
    floor.update(t);
    for (const [i, m] of pools.entries()) {
      m.position.x = Math.sin(t * m.userData.a + i * 2) * 3.0;
      m.position.z = -1.6 + Math.cos(t * m.userData.b + i) * 2.4;
    }
    ch1.rotation.y = Math.sin(t * 0.4) * 0.05;
    ch2.rotation.y = -Math.sin(t * 0.4) * 0.05;
    // fountain sparkles
    if (game.fx && Math.random() < 0.6) {
      for (const [fx, fz, s] of [[-4.4, 10.0, 1.0], [12.0, 9.6, 0.8]]) {
        const a = Math.random() * 6.28;
        game.fx.emit('glow', fx + Math.cos(a) * 0.1, 1.5 * s, fz + Math.sin(a) * 0.1, { vx: Math.cos(a) * 0.8 * s, vy: 1.2, vz: Math.sin(a) * 0.8 * s, life: 0.8, r: 0.7, g: 0.9, b: 1, size: 0.06, grav: 4, drag: 0 });
      }
    }
  });

  // ---------- AI helpers ----------
  L.patrol = [[0, 3.2], [-5.5, -1.6], [5.5, -1.6], [0, -7.6], [-5.6, -10], [5.6, -10], [-11, -3.6], [-17, -3.6], [-11, -9.5], [-17, -9.5], [-14, 5.5], [-12, 10.5], [11, -11], [16, -8], [12, -4.5], [15.5, 0.5], [10, 6.3], [16, 9.6], [-4, 12.5], [4, 7.4]];
  L.wander = [
    { x0: -5, z0: -5, x1: 5, z1: 2 }, { x0: -18, z0: -11, x1: -10, z1: -2 }, { x0: 9, z0: -5, x1: 16, z1: 1 }, { x0: -6, z0: 7.5, x1: 6, z1: 12.5 }, { x0: 9, z0: 3, x1: 18, z1: 13 }, { x0: -18, z0: 3.5, x1: -10, z1: 12.5 },
  ];
  L.spawn.set(0.4, 0, 3.8);
  L.sun = {
    color: '#ffd8b0', intensity: 1.2, pos: [-6, 20, 8], hemi: ['#ffe8d0', '#2a1a20', 1.05], bg: '#141018', fog: null,
    exposure: 1.08, bloom: 0.5, bloomThreshold: 0.75, grade: [1.05, 0.99, 0.94],
  };
  L.finalize();
  return L;
}

// ================================================================== helpers
function danceFloor(L, cx, cz, nx, nz) {
  const geo = new THREE.BoxGeometry(0.96, 0.04, 0.96);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, nx * nz);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    m4.makeTranslation(cx - nx / 2 + 0.5 + i, 0.02, cz - nz / 2 + 0.5 + k);
    mesh.setMatrixAt(i * nz + k, m4);
    mesh.setColorAt(i * nz + k, new THREE.Color('#333'));
  }
  mesh.receiveShadow = false;
  L.root.add(mesh);
  // frame
  L.b.box(nx + 0.3, 0.05, 0.15, '#c9a040', cx, 0.025, cz - nz / 2 - 0.07, { mat: 'gold' });
  L.b.box(nx + 0.3, 0.05, 0.15, '#c9a040', cx, 0.025, cz + nz / 2 + 0.07, { mat: 'gold' });
  L.b.box(0.15, 0.05, nz, '#c9a040', cx - nx / 2 - 0.07, 0.025, cz, { mat: 'gold' });
  L.b.box(0.15, 0.05, nz, '#c9a040', cx + nx / 2 + 0.07, 0.025, cz, { mat: 'gold' });
  const pal = ['#ff3a7a', '#3ac8ff', '#ffd23a', '#9a5aff', '#3aff8a', '#ff8a3a'].map((c) => new THREE.Color(c));
  const dim = new THREE.Color('#2a2028');
  const c = new THREE.Color();
  let lastStep = -1;
  return {
    update(t) {
      const step = Math.floor(t * 2.2);
      if (step === lastStep) return;
      lastStep = step;
      const mode = Math.floor(step / 12) % 3;
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
        let on;
        if (mode === 0) on = (i + k + step) % 3 === 0;
        else if (mode === 1) on = Math.abs(Math.hypot(i - nx / 2 + 0.5, k - nz / 2 + 0.5) - (step % 5)) < 0.8;
        else on = ((i * 7 + k * 13 + step * 5) % 5) < 2;
        if (on) c.copy(pal[(i + k * 2 + Math.floor(step / 3)) % pal.length]).multiplyScalar(0.85);
        else c.copy(dim);
        mesh.setColorAt(i * nz + k, c);
      }
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

function curtains(L, x, z, w) {
  const p = L.b.at(x, 0, z);
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + (i + 0.5) * (w / n);
    p.cyl(0.16, 0.16, 3.8, i % 2 ? '#8a1a2a' : '#7a1424', cx, 2.4, 0, { seg: 8, ts: 0, tl: Math.PI, ry: Math.PI / 2 });
  }
  p.box(w + 0.4, 0.6, 0.3, '#8a1a2a', 0, 4.0, 0.1);
  for (let i = 0; i < 12; i++) p.sph(0.06, GOLD, -w / 2 + i * (w / 11), 3.68, 0.26, { mat: 'gold', ws: 8, hs: 6 });
  p.box(w + 0.4, 0.06, 0.32, GOLD, 0, 3.72, 0.1, { mat: 'gold' });
}

function grandPiano(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  // body: classic curved outline
  const s = new THREE.Shape();
  s.moveTo(-0.75, 0.0); s.lineTo(0.75, 0.0); s.lineTo(0.75, -0.6);
  s.bezierCurveTo(0.75, -1.3, 0.2, -1.2, 0.05, -1.6);
  s.bezierCurveTo(-0.1, -2.0, -0.4, -2.1, -0.75, -2.0);
  s.lineTo(-0.75, 0.0);
  p.ext(s, 0.3, '#121214', 0, 0.62, 0, { rx: Math.PI / 2, mat: 'gloss', curve: 12 });
  p.ext(s, 0.02, '#c9a86a', 0, 0.635, 0, { rx: Math.PI / 2, curve: 12 });
  // lid propped open
  const lid = p.at(-0.75, 0.66, 0, 0, 0, 0.75);
  lid.ext(s, 0.025, '#151518', 0.75, 0, 0, { rx: Math.PI / 2, mat: 'gloss', curve: 12 });
  p.cyl(0.012, 0.012, 0.85, '#c9a040', 0.35, 0.95, -1.2, { rz: 0.5, mat: 'gold' });
  // keyboard
  p.box(1.55, 0.1, 0.3, '#121214', 0, 0.56, 0.15, { mat: 'gloss' });
  p.box(1.4, 0.03, 0.18, '#f6f2ea', 0, 0.62, 0.16, {});
  for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) p.box(0.035, 0.03, 0.1, '#111', -0.68 + i * 0.07 + 0.035, 0.645, 0.11);
  p.box(1.5, 0.22, 0.03, '#121214', 0, 0.75, 0.02, { mat: 'gloss' });
  p.box(0.4, 0.25, 0.01, '#f4f0e0', 0, 0.82, 0.04, { rx: -0.2 });
  // legs + pedals
  for (const [lx, lz] of [[-0.6, 0.12], [0.6, 0.12], [-0.5, -1.7]]) {
    p.cyl(0.05, 0.06, 0.55, '#121214', lx, 0.3, lz, { seg: 10, mat: 'gloss' });
    p.sph(0.04, GOLD, lx, 0.03, lz, { mat: 'gold' });
  }
  p.box(0.25, 0.4, 0.04, '#121214', 0, 0.22, -0.05);
  for (let i = 0; i < 3; i++) p.box(0.03, 0.01, 0.08, GOLD, -0.06 + i * 0.06, 0.04, 0.0, { mat: 'gold' });
  // bench
  p.rbox(0.8, 0.08, 0.36, 0.03, '#121214', 0, 0.48, 0.6, { mat: 'gloss' });
  p.rbox(0.78, 0.04, 0.34, 0.02, '#7a1a2a', 0, 0.53, 0.6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.04, 0.45, 0.04, '#121214', sx * 0.35, 0.22, 0.6 + sz * 0.14);
  const [cx, cz] = P.toWorld(x, z, ry, 0, -0.9);
  L.rectCollider(cx, cz, 1.6, 2.4, ry, 1.0);
  P.spotAt(L, x, z, ry, 0, 0.62, Math.PI, { type: 'piano', anim: 'sitType', sit: true, dur: [14, 26], label: 'Play the piano' });
}

function drumKit(L, x, z) {
  const p = L.b.at(x, 0.52, z);
  p.cyl(0.32, 0.32, 0.36, '#c83a3a', 0, 0.34, 0.2, { rx: Math.PI / 2, seg: 20, mat: 'gloss' });
  p.cyl(0.3, 0.3, 0.37, '#f4f0e8', 0, 0.34, 0.2, { rx: Math.PI / 2, seg: 20 });
  p.cyl(0.33, 0.33, 0.02, '#c8c8c8', 0, 0.34, 0.38, { rx: Math.PI / 2, seg: 20, mat: 'metal' });
  for (const [tx, ty, tz, r] of [[-0.2, 0.75, 0.25, 0.13], [0.2, 0.75, 0.25, 0.13], [0.5, 0.45, 0.45, 0.18]]) {
    p.cyl(r, r, 0.2, '#c83a3a', tx, ty, tz, { seg: 16, mat: 'gloss' });
    p.cyl(r, r, 0.01, '#f4f0e8', tx, ty + 0.1, tz, { seg: 16 });
  }
  p.cyl(0.17, 0.17, 0.14, '#d8d8d8', -0.45, 0.55, 0.55, { seg: 16, mat: 'metal' });
  for (const [cx, cy, cz] of [[-0.6, 1.05, 0.2], [0.55, 1.15, 0.05], [-0.7, 0.75, 0.6]]) {
    p.cyl(0.01, 0.01, cy, '#888', cx, cy / 2, cz, { mat: 'metal' });
    p.cone(0.24, 0.04, '#e8b83a', cx, cy, cz, { seg: 18, mat: 'gold' });
  }
  p.cyl(0.18, 0.18, 0.06, '#1a1a1a', 0, 0.45, -0.35, { seg: 14 });
  p.cyl(0.02, 0.02, 0.45, '#888', 0, 0.22, -0.35, { mat: 'metal' });
  L.addCollider(x - 0.8, z - 0.5, x + 0.8, z + 0.8, 1.0);
}

function doubleBass(L, x, z) {
  const p = L.b.at(x, 0.52, z, -0.3, 0.12);
  p.sph(0.32, '#8a4a22', 0, 0.45, 0, { sz: 0.35, sy: 1.1, mat: 'gloss' });
  p.sph(0.25, '#8a4a22', 0, 0.95, 0, { sz: 0.35, sy: 1.0, mat: 'gloss' });
  p.box(0.08, 0.9, 0.04, '#1a1a1a', 0, 1.45, 0.1);
  p.cyl(0.05, 0.04, 0.2, '#5a2a14', 0, 1.95, 0.05, {});
  for (let i = 0; i < 4; i++) p.box(0.004, 1.5, 0.004, '#d8d8d8', -0.02 + i * 0.013, 1.0, 0.13, { mat: 'metal' });
  p.box(0.12, 0.03, 0.03, '#2a1a10', 0, 0.62, 0.12);
  p.cyl(0.006, 0.006, 0.12, '#888', 0, -0.03, 0, { mat: 'metal' });
  L.addCollider(x - 0.35, z - 0.25, x + 0.35, z + 0.25, 1.5);
}

function micStand(L, x, z) {
  const p = L.b.at(x, 0.52, z);
  p.cyl(0.15, 0.17, 0.03, '#1a1a1a', 0, 0.015, 0, { seg: 14, mat: 'metal' });
  p.cyl(0.012, 0.012, 1.45, '#888', 0, 0.74, 0, { mat: 'metal' });
  p.cap(0.035, 0.08, '#2a2a2a', 0, 1.5, 0.05, { rx: 0.6 });
  p.sph(0.04, '#c8c8c8', 0, 1.53, 0.09, { mat: 'metal' });
}

function saxStand(L, x, z) {
  const p = L.b.at(x, 0.52, z);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    p.cyl(0.01, 0.01, 0.3, '#1a1a1a', Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1, { rz: Math.cos(a) * 1.2, rx: -Math.sin(a) * 1.2, mat: 'metal' });
  }
  p.cyl(0.012, 0.012, 0.3, '#1a1a1a', 0, 0.15, 0, { mat: 'metal' });
  L.addCollider(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 1.0);
}

function chandelier(L, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const p = new Builder();
  p.cyl(0.015, 0.015, 0.7, GOLD, 0, 3.95, 0, { mat: 'gold' });
  for (let i = 0; i < 4; i++) p.tor(0.025, 0.008, GOLD, 0, 3.6 + i * 0.07, 0, { ts: 8, rs: 4, mat: 'gold', ry: i * 0.8 });
  p.sph(0.12, GOLD, 0, 3.45, 0, { mat: 'gold', sy: 1.4 });
  for (const [r, y, n] of [[0.75, 3.35, 10], [0.45, 3.6, 6]]) {
    p.tor(r, 0.022, GOLD, 0, y, 0, { rx: Math.PI / 2, ts: 32, rs: 5, mat: 'gold' });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      p.cyl(0.03, 0.025, 0.05, GOLD, cx, y + 0.04, cz, { mat: 'gold', seg: 8 });
      p.cyl(0.012, 0.012, 0.1, '#fff8e8', cx, y + 0.11, cz, { seg: 6 });
      p.sph(0.03, '#ffe8a0', cx, y + 0.19, cz, { mat: 'glow', sy: 1.5, ws: 8, hs: 6 });
      // dangling crystals
      p.cyl(0.003, 0.003, 0.18, '#e8f4ff', cx, y - 0.1, cz, { seg: 3 });
      p.oct(0.03, '#e8f8ff', cx, y - 0.22, cz, { sy: 1.6, mat: 'gloss' });
      // arms to the centre
      p.tube([[0, y + 0.06, 0], [cx * 0.5, y - 0.08, cz * 0.5], [cx, y, cz]], 0.01, GOLD, { tseg: 6, rs: 4, mat: 'gold' });
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    p.oct(0.022, '#f0faff', Math.cos(a) * 0.62, 3.05 + Math.sin(i * 1.7) * 0.04, Math.sin(a) * 0.62, { sy: 1.6, mat: 'gloss' });
  }
  p.oct(0.07, '#f0faff', 0, 3.1, 0, { sy: 1.8, mat: 'gloss' });
  const m = p.build(L.mats);
  g.add(m);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffcf80', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = 3.4; halo.rotation.x = -Math.PI / 2;
  g.add(halo);
  L.root.add(g);
  return g;
}

function highTable(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.38, 0.38, 0.04, '#f4f0e8', 0, 1.08, 0, { seg: 20 });
  p.cyl(0.4, 0.3, 0.9, '#f4f0e8', 0, 0.6, 0, { seg: 20, open: true });
  p.cyl(0.03, 0.03, 1.05, GOLD, 0, 0.53, 0, { mat: 'gold' });
  p.cyl(0.25, 0.27, 0.03, GOLD, 0, 0.015, 0, { seg: 16, mat: 'gold' });
  flute(p, 0.12, 1.1, 0.05);
  flute(p, -0.1, 1.1, -0.12);
  p.cyl(0.04, 0.03, 0.12, '#f4f0e8', -0.12, 1.16, 0.12, { seg: 10 });
  p.sph(0.025, '#ff6a8a', -0.12, 1.24, 0.12, { mat: 'flat' });
  L.addCollider(x - 0.38, z - 0.38, x + 0.38, z + 0.38, 1.1);
  for (const a of [0.4, 2.5, 4.4]) L.addSpot({ type: 'mingle', anim: ['drink', 'talk', 'listen'][Math.floor(a) % 3], x: x + Math.sin(a) * 0.85, z: z + Math.cos(a) * 0.85, ry: a + Math.PI, dur: [8, 16], label: 'Mingle' });
}

function flute(p, x, y, z) {
  p.cyl(0.035, 0.035, 0.005, '#e8f4ff', x, y + 0.003, z, { seg: 10, mat: 'glass' });
  p.cyl(0.004, 0.004, 0.1, '#e8f4ff', x, y + 0.05, z, { seg: 5, mat: 'glass' });
  p.cyl(0.025, 0.018, 0.12, '#f8e0a0', x, y + 0.16, z, { seg: 10, mat: 'gloss' });
}

function champagneTower(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.6, 0.6, 0.85, '#f4f0e8', 0, 0.425, 0, { seg: 20 });
  p.cyl(0.62, 0.62, 0.03, GOLD, 0, 0.86, 0, { seg: 20, mat: 'gold' });
  const levels = [[0.42, 8], [0.28, 6], [0.14, 4], [0, 1]];
  levels.forEach(([r, n], l) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + l;
      const gx = Math.cos(a) * r, gz = Math.sin(a) * r, gy = 0.88 + l * 0.17;
      p.cyl(0.05, 0.05, 0.005, '#e8f4ff', gx, gy, gz, { seg: 10, mat: 'glass' });
      p.cyl(0.005, 0.005, 0.08, '#e8f4ff', gx, gy + 0.04, gz, { seg: 4, mat: 'glass' });
      p.cyl(0.07, 0.03, 0.06, '#f8d880', gx, gy + 0.11, gz, { seg: 10, mat: 'gloss' });
    }
  });
  p.lathe([[0, 0], [0.05, 0], [0.05, 0.2], [0.02, 0.28], [0.018, 0.33], [0, 0.33]], '#1a3a1a', 0.5, 0.87, 0.3, { seg: 10, mat: 'gloss' });
  L.addCollider(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 1.4);
}

function sconce(L, x, y, z, ry) {
  const p = L.b.at(x, y, z, ry);
  p.box(0.12, 0.3, 0.04, GOLD, 0, 0, 0.02, { mat: 'gold' });
  for (const s of [-1, 1]) {
    p.tube([[0, -0.05, 0.03], [s * 0.1, -0.05, 0.12], [s * 0.15, 0.05, 0.15]], 0.01, GOLD, { tseg: 6, rs: 4, mat: 'gold' });
    p.cyl(0.03, 0.04, 0.12, '#fff4e0', s * 0.15, 0.12, 0.15, { seg: 10, mat: 'glow' });
  }
  const m = L.lightPool(0, 0, '#ffcf80', 1.6, 0.28, 0);
  const [wx, wz] = P.toWorld(x, z, ry, 0, 0.06);
  m.position.set(wx, y + 0.1, wz);
  m.rotation.set(0, ry, 0);
}

function banner(L, x, y, z, ry, text, bg, fg) {
  const key = 'gban_' + text;
  L.texMat(key, signTex(text, bg, fg, 512, 96, 'bold 54px "Lilita One", sans-serif'));
  const p = L.b.at(x, y, z, ry);
  p.box(3.2, 0.62, 0.03, GOLD, 0, 0, 0.03, { mat: 'gold' });
  p.plane(3.0, 0.56, '#ffffff', 0, 0, 0.047, { mat: key });
}

function banquetTable(L, x, z, len) {
  const p = L.b.at(x, 0, z);
  p.rbox(len, 0.06, 1.3, 0.02, '#5a3420', 0, 0.76, 0);
  p.box(len + 0.1, 0.02, 1.4, '#f8f4ec', 0, 0.8, 0);
  for (const s of [-1, 1]) p.box(len + 0.1, 0.35, 0.01, '#f8f4ec', 0, 0.62, s * 0.7);
  for (const s of [-1, 1]) p.box(0.01, 0.35, 1.4, '#f8f4ec', s * (len / 2 + 0.05), 0.62, 0);
  p.box(len - 0.4, 0.004, 0.36, '#a01828', 0, 0.812, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.08, 0.74, 0.08, WOOD, sx * (len / 2 - 0.2), 0.37, sz * 0.5);
  // candelabras
  for (const cx of [-len / 4, len / 4]) {
    p.cyl(0.08, 0.1, 0.03, GOLD, cx, 0.825, 0, { mat: 'gold' });
    p.cyl(0.02, 0.02, 0.4, GOLD, cx, 1.02, 0, { mat: 'gold' });
    for (const a of [-1, 0, 1]) {
      p.tube([[cx, 1.15, 0], [cx + a * 0.12, 1.15, 0], [cx + a * 0.18, 1.25, 0]], 0.01, GOLD, { tseg: 4, rs: 4, mat: 'gold' });
      p.cyl(0.015, 0.015, 0.16, '#fff8e8', cx + a * 0.18, 1.34, 0, { seg: 6 });
      p.sph(0.02, '#ffd27a', cx + a * 0.18, 1.45, 0, { mat: 'glow', sy: 1.6 });
    }
  }
  // roast + cake centrepiece
  p.cyl(0.2, 0.22, 0.02, '#e8e8e8', 0, 0.82, 0, { seg: 18, mat: 'metal' });
  p.sph(0.15, '#a8602a', 0, 0.88, 0, { sx: 1.3, sy: 0.7 });
  for (const s of [-1, 1]) { p.cyl(0.02, 0.025, 0.12, '#a8602a', s * 0.16, 0.92, 0.05, { rz: s * 1.0 }); p.sph(0.025, '#f8f4ec', s * 0.21, 0.95, 0.05); }
  // place settings
  const n = 8;
  const seatsN = Math.floor(len / 0.9);
  for (let i = 0; i < seatsN; i++) {
    const sx = -len / 2 + 0.45 + i * (len - 0.9) / (seatsN - 1);
    for (const s of [-1, 1]) {
      p.cyl(0.13, 0.13, 0.01, '#ffffff', sx, 0.815, s * 0.42, { seg: 16 });
      p.cyl(0.09, 0.09, 0.012, '#e8e0d0', sx, 0.82, s * 0.42, { seg: 14 });
      p.box(0.015, 0.004, 0.16, '#c8c8c8', sx - 0.17, 0.813, s * 0.42, { mat: 'metal' });
      p.box(0.015, 0.004, 0.16, '#c8c8c8', sx + 0.17, 0.813, s * 0.42, { mat: 'metal' });
      flute(p, sx + 0.12, 0.81, s * 0.25);
      P.woodChair(L, x + sx, z + s * 0.95, s > 0 ? Math.PI : 0, '#3a2014', '#a01828', { type: 'dine', anim: i % 3 === 0 ? 'talk' : i % 3 === 1 ? 'sit' : 'sitPhone', dur: [12, 24], label: 'Have dinner' });
    }
  }
  void n;
  L.addCollider(x - len / 2 - 0.05, z - 0.7, x + len / 2 + 0.05, z + 0.7, 0.85);
}

function buffet(L, x, z) {
  const p = L.b.at(x, 0, z);
  const len = 6.4;
  p.box(len, 0.06, 0.8, '#5a3420', 0, 0.86, 0);
  p.box(len + 0.06, 0.82, 0.84, '#f8f4ec', 0, 0.44, 0);
  p.box(len + 0.08, 0.06, 0.86, GOLD, 0, 0.1, 0, { mat: 'gold' });
  // chafing dishes, punch bowl, cake, fruit pyramid
  for (const cx of [-1.6, 0.0, 1.6]) {
    p.box(0.5, 0.05, 0.36, '#c8c8c8', cx, 0.92, 0, { mat: 'metal' });
    p.sph(0.22, '#c8c8c8', cx, 0.95, 0, { sx: 1.2, sy: 0.5, sz: 0.85, tl: Math.PI / 2, mat: 'metal' });
    p.sph(0.03, GOLD, cx, 1.07, 0, { mat: 'gold' });
  }
  p.lathe([[0, 0], [0.12, 0], [0.12, 0.03], [0.04, 0.06], [0.04, 0.12], [0.25, 0.18], [0.27, 0.3], [0, 0.26]], '#e8f4ff', -2.9 + 0.3, 0.89, 0, { seg: 18, mat: 'glass' });
  p.cyl(0.24, 0.2, 0.08, '#e83a5a', -2.6, 1.11, 0, { seg: 18, mat: 'gloss' });
  for (let i = 0; i < 3; i++) p.cyl(0.24 - i * 0.07, 0.24 - i * 0.07, 0.14, i % 2 ? '#f8e8f0' : '#f8f4ec', 2.7, 0.96 + i * 0.14, 0, { seg: 18 });
  p.sph(0.04, '#e83a3a', 2.7, 1.38, 0);
  for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let k = 0; k < 4 - l; k++) p.sph(0.05, ['#e83a3a', '#f0a030', '#8ac83a', '#a03ac8'][(i + k + l) % 4], 0.85 - 0.14 * 1.5 + i * 0.1 + l * 0.05, 0.94 + l * 0.08, -0.15 + k * 0.1 + l * 0.05, { ws: 8, hs: 6 });
  L.addCollider(x - len / 2, z - 0.42, x + len / 2, z + 0.42, 1.0);
}

function fireplace(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.box(2.4, 1.6, 0.5, '#e8e0d0', 0, 0.8, 0.25, { noise: 0.06 });
  p.box(2.7, 0.12, 0.65, '#d8d0c0', 0, 1.66, 0.3);
  p.box(1.3, 1.0, 0.1, '#1a1210', 0, 0.55, 0.47);
  for (const s of [-1, 1]) { p.box(0.22, 1.6, 0.6, '#d8d0c0', s * 1.1, 0.8, 0.28); p.cyl(0.08, 0.08, 1.4, '#e8e0d0', s * 0.82, 0.75, 0.55, { seg: 12 }); }
  for (let i = 0; i < 3; i++) p.cyl(0.07, 0.07, 0.8, WOOD, 0, 0.14 + (i === 2 ? 0.1 : 0), 0.35 + (i - 1) * 0.08, { rz: Math.PI / 2, ry: (i - 1) * 0.3, seg: 8 });
  for (let i = 0; i < 6; i++) p.cone(0.08 + Math.random() * 0.05, 0.3 + Math.random() * 0.25, i % 2 ? '#ffb030' : '#ff6a1a', -0.3 + i * 0.12, 0.35, 0.36, { mat: 'glow', seg: 6 });
  p.cyl(0.11, 0.11, 0.3, GOLD, -0.6, 1.88, 0.3, { mat: 'gold', seg: 10 });
  p.cyl(0.11, 0.11, 0.3, GOLD, 0.6, 1.88, 0.3, { mat: 'gold', seg: 10 });
  p.box(1.5, 1.1, 0.05, GOLD, 0, 2.55, 0.05, { mat: 'gold' });
  p.box(1.36, 0.96, 0.01, '#cfe4f0', 0, 2.55, 0.08, { mat: 'gloss' });
  L.rectCollider(...P.toWorld(x, z, ry, 0, 0.3), 2.7, 0.7, ry, 1.6);
  L.lightPool(...P.toWorld(x, z, ry, 0, 1.2), '#ff8a3a', 3.2, 0.25);
}

function vanity(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(1.6, 0.06, 0.5, 0.02, '#f4f0e8', 0, 0.8, 0);
  for (const s of [-1, 1]) p.box(0.4, 0.78, 0.48, '#f4e8ea', s * 0.58, 0.39, 0);
  p.lathe([[0, 0], [0.7, 0], [0.7, 0.03], [0, 0.03]], GOLD, 0, 1.6, -0.2, { rx: Math.PI / 2, seg: 24, mat: 'gold', sy: 1.3 });
  p.cyl(0.62, 0.62, 0.02, '#dceef8', 0, 1.6, -0.2, { rx: Math.PI / 2, seg: 24, mat: 'gloss', sz: 1.3 });
  for (let i = 0; i < 6; i++) { const a = -0.8 + i * 0.32; p.sph(0.04, '#fff4e0', Math.sin(a) * 0.8, 1.6 + Math.cos(a) * 0.95, -0.17, { mat: 'glow' }); }
  p.cyl(0.03, 0.03, 0.12, '#e83a8a', -0.4, 0.88, 0.05, { seg: 8, mat: 'gloss' });
  p.sph(0.04, '#f8d8e0', 0.3, 0.86, 0.05, { mat: 'gloss' });
  p.cyl(0.05, 0.05, 0.02, '#ffffff', 0.5, 0.84, 0.0, { seg: 10 });
  L.rectCollider(x, z, 1.6, 0.5, ry, 1.0);
}

function bust(L, x, z) {
  const p = L.b.at(x, 0, z, Math.PI);
  p.cyl(0.25, 0.3, 0.75, '#f4f0e8', 0, 0.375, 0, { seg: 16 });
  p.cyl(0.32, 0.32, 0.05, GOLD, 0, 0.77, 0, { seg: 16, mat: 'gold' });
  p.box(0.5, 0.02, 0.4, '#e8d8e0', 0, 0.8, 0);
  L.addCollider(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.9);
}

function coatRack(L, x, z) {
  const p = L.b.at(x, 0, z, Math.random() * 6);
  p.cyl(0.03, 0.03, 1.8, WOOD, 0, 0.9, 0, {});
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    p.cyl(0.02, 0.02, 0.4, WOOD, Math.cos(a) * 0.15, 0.1, Math.sin(a) * 0.15, { rz: Math.cos(a) * 1.0, rx: -Math.sin(a) * 1.0 });
    p.cyl(0.012, 0.012, 0.2, WOOD, Math.cos(a) * 0.08, 1.75, Math.sin(a) * 0.08, { rz: Math.cos(a) * 0.9, rx: -Math.sin(a) * 0.9 });
  }
  // coats hanging
  p.cap(0.16, 0.7, '#2a2a3a', 0.14, 1.25, 0, { sx: 0.6 });
  p.cap(0.15, 0.6, '#8a2a3a', -0.1, 1.3, 0.1, { sx: 0.6 });
  p.cyl(0.18, 0.2, 0.08, '#1a1a1a', 0, 1.86, 0, { seg: 14 });
  p.cyl(0.1, 0.11, 0.14, '#1a1a1a', 0, 1.96, 0, { seg: 14 });
  L.addCollider(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 1.8);
}

function ladder(L, x, z) {
  const p = L.b.at(x, 0, z, 0, -0.25);
  for (const s of [-1, 1]) p.box(0.05, 2.9, 0.05, WOOD, s * 0.25, 1.45, 0);
  for (let i = 0; i < 9; i++) p.box(0.5, 0.04, 0.04, WOOD, 0, 0.25 + i * 0.3, 0);
  L.addCollider(x - 0.3, z - 0.2, x + 0.3, z + 0.6, 1.0);
}

function armchair(L, x, z, ry, color, spot) {
  const p = L.b.at(x, 0, z, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.cyl(0.03, 0.02, 0.14, WOOD, sx * 0.3, 0.07, sz * 0.28, { seg: 8 });
  p.rbox(0.8, 0.3, 0.75, 0.08, color, 0, 0.29, 0);
  p.rbox(0.62, 0.12, 0.6, 0.05, color, 0, 0.47, 0.06);
  p.rbox(0.8, 0.65, 0.2, 0.08, color, 0, 0.72, -0.3, { rx: -0.1 });
  for (const s of [-1, 1]) {
    p.rbox(0.16, 0.32, 0.72, 0.07, color, s * 0.36, 0.55, 0);
    p.cyl(0.08, 0.08, 0.72, color, s * 0.36, 0.72, 0, { rx: Math.PI / 2, seg: 12 });
    // wings
    p.rbox(0.1, 0.45, 0.25, 0.04, color, s * 0.36, 0.95, -0.26);
  }
  for (let i = 0; i < 5; i++) p.sph(0.012, GOLD, -0.3 + i * 0.15, 0.82, -0.2, { mat: 'gold' });
  L.rectCollider(x, z, 0.85, 0.8, ry, 1.0, 'prop', 0.1);
  return P.spotAt(L, x, z, ry, 0, 0.05, 0, { sit: true, ...spot });
}

function globe(L, x, z) {
  const p = L.b.at(x, 0, z);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    p.cyl(0.025, 0.02, 0.6, WOOD, Math.cos(a) * 0.15, 0.3, Math.sin(a) * 0.15, { rz: Math.cos(a) * 0.35, rx: -Math.sin(a) * 0.35 });
  }
  p.tor(0.32, 0.025, WOOD, 0, 0.62, 0, { rx: Math.PI / 2, ts: 24 });
  p.sph(0.28, '#3a7aa8', 0, 0.9, 0, { ws: 20, hs: 14, mat: 'gloss' });
  for (let i = 0; i < 7; i++) p.sph(0.1 + Math.random() * 0.06, '#c8b070', Math.cos(i * 1.3) * 0.21, 0.9 + Math.sin(i * 2.1) * 0.15, Math.sin(i * 1.3) * 0.21, { sx: 0.7, sy: 0.9, sz: 0.4 });
  p.tor(0.3, 0.012, GOLD, 0, 0.9, 0, { ry: 0.4, ts: 24, mat: 'gold' });
  L.addCollider(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 1.2);
}

function displayCaseG(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.rbox(0.7, 1.0, 0.7, 0.04, '#2a1a10', 0, 0.5, 0, { mat: 'gloss' });
  p.box(0.76, 0.06, 0.76, GOLD, 0, 1.03, 0, { mat: 'gold' });
  p.box(0.66, 0.55, 0.66, '#e8f4ff', 0, 1.33, 0, { mat: 'glass' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.025, 0.55, 0.025, GOLD, sx * 0.33, 1.33, sz * 0.33, { mat: 'gold' });
  p.box(0.7, 0.03, 0.7, GOLD, 0, 1.62, 0, { mat: 'gold' });
  L.addCollider(x - 0.35, z - 0.35, x + 0.35, z + 0.35, 1.2);
}

function barCounter(L, x, z, len) {
  const p = L.b.at(x, 0, z);
  p.rbox(0.7, 1.05, len, 0.05, '#2a1418', 0, 0.525, 0, { mat: 'gloss' });
  p.box(0.85, 0.06, len + 0.1, '#1a1a1e', 0, 1.08, 0, { mat: 'gloss' });
  p.box(0.06, 0.05, len, GOLD, -0.4, 0.2, 0, { mat: 'gold' });
  for (let i = 0; i < 7; i++) p.box(0.02, 0.85, 0.04, GOLD, -0.36, 0.5, -len / 2 + 0.4 + i * (len - 0.8) / 6, { mat: 'gold' });
  // bottle shelves behind
  const bx = 1.6;
  for (let k = 0; k < 3; k++) {
    p.box(0.3, 0.03, len, '#3a2418', bx, 1.3 + k * 0.45, 0);
    for (let i = 0; i < 16; i++) {
      const bz = -len / 2 + 0.25 + i * (len - 0.5) / 15;
      const c = ['#2a5a2a', '#5a1a1a', '#c8a040', '#e8e8f0', '#3a2a1a', '#2a3a6a'][(i + k * 3) % 6];
      p.lathe([[0, 0], [0.04, 0], [0.04, 0.18], [0.015, 0.25], [0.014, 0.3], [0, 0.3]], c, bx, 1.32 + k * 0.45, bz, { seg: 8, mat: 'gloss' });
    }
  }
  p.box(0.05, 1.6, len + 0.2, '#1a0a14', bx + 0.18, 1.9, 0, {});
  for (let i = 0; i < 5; i++) p.cyl(0.04, 0.04, 0.02, '#ff60c0', bx + 0.14, 2.75, -len / 2 + 0.6 + i * (len - 1.2) / 4, { rz: Math.PI / 2, mat: 'glow', seg: 10 });
  // glasses, shaker, olives
  for (let i = 0; i < 4; i++) {
    const gz = -2.2 + i * 1.1;
    p.cyl(0.05, 0.005, 0.07, '#e8f4ff', 0, 1.18, gz, { seg: 10, mat: 'glass' });
    p.cyl(0.004, 0.004, 0.08, '#e8f4ff', 0, 1.11, gz, { mat: 'glass' });
    p.sph(0.012, '#6a8a2a', 0, 1.17, gz, {});
  }
  p.cyl(0.04, 0.045, 0.2, '#c8c8c8', 0.15, 1.21, 1.5, { seg: 10, mat: 'metal' });
  L.addCollider(x - 0.38, z - len / 2, x + 0.38, z + len / 2, 1.1);
  L.addCollider(x + 1.1, z - len / 2, x + 1.5, z + len / 2, 2.6);
}

function stool(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.2, 0.22, 0.03, '#1a1a1a', 0, 0.015, 0, { seg: 14, mat: 'metal' });
  p.cyl(0.03, 0.03, 0.66, '#c8c8c8', 0, 0.34, 0, { mat: 'metal' });
  p.tor(0.16, 0.012, '#c8c8c8', 0, 0.3, 0, { rx: Math.PI / 2, ts: 16, mat: 'metal' });
  p.cyl(0.2, 0.18, 0.08, '#7a1a2a', 0, 0.69, 0, { seg: 16 });
}

function jukebox(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(0.9, 1.2, 0.6, 0.06, '#7a1a2a', 0, 0.6, 0, { mat: 'gloss' });
  p.cyl(0.45, 0.45, 0.6, '#7a1a2a', 0, 1.2, 0, { rx: Math.PI / 2, seg: 20, ts: 0, tl: Math.PI, rz: -Math.PI / 2, mat: 'gloss' });
  p.tor(0.42, 0.04, '#ffcf5a', 0, 1.2, 0.3, { arc: Math.PI, ts: 20, mat: 'glow' });
  p.tor(0.32, 0.03, '#ff60c0', 0, 1.2, 0.31, { arc: Math.PI, ts: 20, mat: 'glow' });
  p.box(0.6, 0.35, 0.02, '#ffe8b0', 0, 0.95, 0.31, { mat: 'glow' });
  for (let i = 0; i < 6; i++) p.box(0.06, 0.4, 0.02, ['#ff4a4a', '#ffd04a', '#4aff8a', '#4ac8ff', '#c84aff', '#ff8a4a'][i], -0.25 + i * 0.1, 0.4, 0.31, { mat: 'glow' });
  p.box(0.7, 0.08, 0.03, GOLD, 0, 0.72, 0.31, { mat: 'gold' });
  L.rectCollider(x, z, 0.9, 0.6, ry, 1.6);
}

function recordStand(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.box(0.6, 0.95, 0.4, '#1a0a14', 0, 0.475, 0, { mat: 'gloss' });
  p.box(0.64, 0.04, 0.44, GOLD, 0, 0.97, 0, { mat: 'gold' });
  L.addCollider(x - 0.3, z - 0.2, x + 0.3, z + 0.2, 1.0);
}

function hedge(L, x0, z0, x1, z1) {
  const p = L.b;
  const w = x1 - x0, d = z1 - z0, h = 1.75;
  p.rbox(w, h, d, 0.12, '#2a5a2a', (x0 + x1) / 2, h / 2, (z0 + z1) / 2, { noise: 0.25, mat: 'flat' });
  for (let i = 0; i < Math.round(w * d * 6); i++) p.ico(0.12 + Math.random() * 0.08, ['#2f6a2f', '#356f30', '#286028'][i % 3], x0 + Math.random() * w, 0.3 + Math.random() * (h - 0.25), Math.random() < 0.5 ? z0 : z1, { mat: 'flat' });
  for (let i = 0; i < Math.round(w * 3); i++) p.ico(0.14, '#357a32', x0 + Math.random() * w, h, z0 + Math.random() * d, { mat: 'flat', sy: 0.6 });
  L.addCollider(x0, z0, x1, z1, h);
}

function pedestalG(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.28, 0.34, 0.1, '#d8d0c0', 0, 0.05, 0, { seg: 16 });
  p.cyl(0.2, 0.22, 0.75, '#e8e0d0', 0, 0.48, 0, { seg: 16 });
  p.cyl(0.3, 0.26, 0.1, '#d8d0c0', 0, 0.9, 0, { seg: 16 });
  L.texMat('rose_plq', signTex('BEST ROSES 1987', '#2a241c', '#e8d8a8', 256, 64, 'bold 26px "Lilita One", sans-serif'));
  p.plane(0.36, 0.09, '#ffffff', -0.23, 0.55, 0, { mat: 'rose_plq', ry: -Math.PI / 2 });
  L.addCollider(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 1.0);
}

function fountain(L, x, z, s) {
  const p = L.b.at(x, 0, z, 0, 0, 0, s);
  p.cyl(1.4, 1.5, 0.5, '#d8d0c0', 0, 0.25, 0, { seg: 28 });
  p.tor(1.42, 0.08, '#e8e0d0', 0, 0.5, 0, { rx: Math.PI / 2, ts: 32, rs: 6 });
  p.cyl(1.32, 1.32, 0.02, '#4a8ab8', 0, 0.42, 0, { seg: 28, mat: 'gloss' });
  p.cyl(0.18, 0.25, 1.0, '#e8e0d0', 0, 0.9, 0, { seg: 14 });
  p.lathe([[0, 0], [0.7, 0.05], [0.75, 0.15], [0.68, 0.18], [0, 0.12]], '#e8e0d0', 0, 1.35, 0, { seg: 24 });
  p.cyl(0.66, 0.66, 0.02, '#5a9ac8', 0, 1.5, 0, { seg: 24, mat: 'gloss' });
  p.cyl(0.08, 0.12, 0.4, '#e8e0d0', 0, 1.65, 0, { seg: 12 });
  p.sph(0.12, GOLD, 0, 1.9, 0, { mat: 'gold' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    p.tube([[Math.cos(a) * 0.68, 1.48, Math.sin(a) * 0.68], [Math.cos(a) * 0.95, 1.2, Math.sin(a) * 0.95], [Math.cos(a) * 1.05, 0.45, Math.sin(a) * 1.05]], 0.03, '#a8d8ff', { tseg: 8, rs: 5, mat: 'glass' });
  }
  for (let i = 0; i < 8; i++) p.cyl(0.04, 0.04, 0.005, '#e8b83a', (Math.random() - 0.5) * 2, 0.43, (Math.random() - 0.5) * 2, { seg: 8, mat: 'gold' });
  L.addCollider(x - 1.5 * s, z - 1.5 * s, x + 1.5 * s, z + 1.5 * s, 0.5);
}

function roseBush(L, x, z) {
  const p = L.b.at(x, 0, z, Math.random() * 6);
  for (let i = 0; i < 4; i++) p.ico(0.2, '#2f6a2f', (Math.random() - 0.5) * 0.4, 0.25 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3, { mat: 'flat' });
  for (let i = 0; i < 7; i++) p.dode(0.05, ['#e83a5a', '#ff8aa0', '#f8f4ec'][i % 3], (Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 0.2, (Math.random() - 0.5) * 0.4, { mat: 'flat' });
}

function coatCheck(L, x, z) {
  const p = L.b.at(x, 0, z, 0);
  p.rbox(2.2, 1.05, 0.6, 0.04, '#3a2418', 0, 0.525, 0, { mat: 'gloss' });
  p.box(2.3, 0.05, 0.7, GOLD, 0, 1.07, 0, { mat: 'gold' });
  p.box(0.3, 0.02, 0.2, '#f4f0e8', 0.5, 1.1, 0);
  p.cyl(0.05, 0.05, 0.08, GOLD, -0.6, 1.13, 0, { mat: 'gold' });
  p.sph(0.03, GOLD, -0.6, 1.18, 0, { mat: 'gold' });
  // rails of coats behind
  for (const s of [-1, 1]) p.cyl(0.015, 0.015, 1.8, '#c8c8c8', s * 1.0, 0.9, -1.6, { mat: 'metal' });
  p.cyl(0.015, 0.015, 2.0, '#c8c8c8', 0, 1.8, -1.6, { rz: Math.PI / 2, mat: 'metal' });
  for (let i = 0; i < 9; i++) p.cap(0.14, 0.6, ['#2a2a3a', '#5a2a2a', '#1a1a1a', '#6a5a4a'][i % 4], -0.9 + i * 0.22, 1.35, -1.6, { sx: 0.5 });
  L.rectCollider(x, z, 2.2, 0.6, 0, 1.1);
  L.addCollider(x - 1.0, z - 1.75, x + 1.0, z - 1.45, 2.0);
}

function limo(L, x, z) {
  const p = L.b.at(x, 0, z, Math.PI / 2);
  p.rbox(1.9, 0.6, 7.2, 0.15, '#111114', 0, 0.62, 0, { mat: 'gloss' });
  p.rbox(1.8, 0.5, 5.0, 0.15, '#111114', 0, 1.15, -0.3, { mat: 'gloss' });
  for (const s of [-1, 1]) p.box(0.02, 0.36, 4.6, '#1a2a3a', s * 0.9, 1.18, -0.3, { mat: 'gloss' });
  for (const sx of [-1, 1]) for (const sz of [-2.6, 2.6]) p.cyl(0.36, 0.36, 0.25, '#0a0a0a', sx * 0.85, 0.36, sz, { rz: Math.PI / 2, seg: 16 });
  p.box(1.92, 0.06, 7.24, '#c8c8c8', 0, 0.42, 0, { mat: 'metal' });
  for (const s of [-1, 1]) p.cyl(0.1, 0.1, 0.03, '#fff6d0', s * 0.6, 0.72, 3.6, { rx: Math.PI / 2, mat: 'glow' });
}

function easelSign(L, x, z, ry, key) {
  const p = L.b.at(x, 0, z, ry);
  for (const s of [-1, 1]) p.box(0.04, 1.6, 0.04, GOLD, s * 0.35, 0.8, 0, { rx: -0.12, mat: 'gold' });
  p.box(0.04, 1.5, 0.04, GOLD, 0, 0.75, -0.3, { rx: 0.25, mat: 'gold' });
  p.box(1.0, 0.5, 0.03, '#1a1a22', 0, 1.25, 0.08, { rx: -0.12 });
  p.plane(0.95, 0.18, '#ffffff', 0, 1.25, 0.1, { rx: -0.12, mat: key });
  L.rectCollider(x, z, 0.8, 0.5, ry, 1.0);
}
