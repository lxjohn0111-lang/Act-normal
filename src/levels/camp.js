// LEVEL 2 - "Campfire Caper": a lakeside summer camp at night.
import * as THREE from 'three';
import { Level } from '../world/level.js';
import * as P from '../models/props.js';
import { groundTex, dirtTex, woodTex, signTex, glowTex, starSpriteTex } from '../gfx/textures.js';
import { Builder } from '../gfx/builder.js';

export const campDef = {
  id: 'camp', name: 'Campfire Caper', place: 'Camp Pinecone Lake', theme: 'camp', seed: 23,
  time: 225, quota: 4, npcs: 16, detectives: 1, dark: true,
  desc: 'Marshmallows, ghost stories and unattended valuables. The ranger has a flashlight.',
  lootPreview: ['guitar', 'boombox', 'fish', 'watch'],
  build: buildCamp,
};

const BARK = '#5a3a22', BARK2 = '#4a2e1a';
const PINES = ['#1f4a32', '#245238', '#1a4030', '#2a5a3a'];

function buildCamp(game) {
  const L = new Level(game, campDef);
  L.bounds = { x0: -22, z0: -18, x1: 22, z1: 18 };
  const b = L.b;
  const r = L.rng;
  const keepOut = [];
  const keep = (x0, z0, x1, z1) => keepOut.push({ x0, z0, x1, z1 });
  const free = (x, z, pad = 0) => !keepOut.some((k) => x > k.x0 - pad && x < k.x1 + pad && z > k.z0 - pad && z < k.z1 + pad);

  // ---------- ground ----------
  const gt = groundTex('#24361f', 'campg');
  L.floor(-60, -60, 60, 8.6, gt, 4, -0.01);
  L.floor(-60, 8.6, 4, 60, gt, 4, -0.01);
  const dirt = dirtTex('campdirt');
  L.decal(0, 0, 11, 11, discTex('#5a4630', '#3a2c1c'), 0, 0.006, { transparent: true });
  // winding dirt paths
  pathStrip(L, [[0, 0], [-6, -4], [-12, -6.5]], 2.0, dirt);
  pathStrip(L, [[0, 0], [2, -6], [2, -9]], 1.8, dirt);
  pathStrip(L, [[0, 0], [5, 4], [9.5, 8]], 1.8, dirt);
  pathStrip(L, [[0, 0], [-5, 6], [-10, 9], [-16, 12]], 2.0, dirt);
  pathStrip(L, [[-19.5, 18], [-19.2, 8], [-19, -4], [-18.5, -17]], 3.0, dirt); // road
  pathStrip(L, [[0, 0], [7, -2], [11, -4]], 1.6, dirt);

  // ---------- sky: moon + stars ----------
  addSky(L);

  // ---------- campfire ----------
  keep(-3.6, -3.6, 3.6, 3.6);
  const fire = campfire(L, 0, 0);
  // log benches around the fire
  const logs = [[0, 3.0, Math.PI / 2], [3.0, 0, 0], [0, -3.0, Math.PI / 2], [-3.0, 0, 0]];
  const seatAnims = ['sitGuitar', 'sit', 'sitPhone', 'sit'];
  logs.forEach(([x, z, ry], i) => {
    logBench(L, x, z, ry);
    // two seats per log, facing the fire
    const along = ry === 0 ? [[0, -0.55], [0, 0.55]] : [[-0.55, 0], [0.55, 0]];
    along.forEach(([dx, dz], k) => {
      const sx = x + dx, sz = z + dz;
      L.addSpot({ type: 'log', anim: k ? seatAnims[i] : 'sit', x: sx, z: sz, ry: Math.atan2(-sx, -sz), sit: true, dur: [10, 22], label: 'Sit by the fire' });
    });
  });
  for (const a of [0.78, 2.35, 3.93, 5.5]) {
    const x = Math.sin(a) * 1.75, z = Math.cos(a) * 1.75;
    L.addSpot({ type: 'warm', anim: 'warm', x, z, ry: Math.atan2(-x, -z), dur: [8, 16], label: 'Warm your hands' });
  }
  L.placeLoot('guitar', 3.25, 0.0, 1.35, -1.2, 1.0);
  // marshmallow sticks & a cooler
  for (let i = 0; i < 3; i++) {
    const a = 0.9 + i * 0.5;
    b.cyl(0.008, 0.008, 1.1, '#a07a50', Math.sin(a) * 1.1, 0.32, Math.cos(a) * 1.1, { rx: 0.9 * Math.cos(a), rz: -0.9 * Math.sin(a), seg: 5 });
  }
  cooler(L, -2.1, 2.35, 0.4, '#2a6ac8');

  // ---------- cabin ----------
  keep(-18.6, -14.6, -8.4, -6.0);
  const cabinRoof = cabin(L, -13.5, -11);

  // ---------- tents ----------
  keep(-5.6, -15, 8.5, -8.5);
  tent(L, -3.5, -11.5, 0.45, '#d8742a');
  tent(L, 1.2, -12.2, 0.05, '#3a7ac8');
  tent(L, 5.8, -11.4, -0.35, '#4a9a4a');
  campChair(L, 3.4, -9.4, 0.4, '#c83a3a', { type: 'chair', anim: 'sleep', dur: [14, 24], label: 'Take a nap' });
  campChair(L, -1.2, -9.1, -0.3, '#2a8ac8', { type: 'chair', anim: 'sitPhone', dur: [10, 18], label: 'Relax' });
  campTable(L, 4.35, -9.1, 0.4);
  L.placeLoot('camera', 4.35, 0.6, -9.1, 0.9, 1.0);
  // clothesline between tents
  b.cyl(0.03, 0.03, 1.9, '#6a4a2a', -6.0, 0.95, -9.0, { seg: 6 });
  b.cyl(0.03, 0.03, 1.9, '#6a4a2a', -1.6, 0.95, -8.2, { seg: 6 });
  L.addCollider(-6.08, -9.08, -5.92, -8.92, 1.9);
  L.addCollider(-1.68, -8.28, -1.52, -8.12, 1.9);
  b.tube([[-6.0, 1.85, -9.0], [-3.8, 1.65, -8.6], [-1.6, 1.85, -8.2]], 0.006, '#e8e0d0', { tseg: 8, rs: 3 });
  [['#e85a5a', -5.2], ['#5a8ae8', -4.3], ['#f0d050', -3.3], ['#ffffff', -2.4]].forEach(([c, x]) => {
    const t = (x + 6) / 4.4;
    b.box(0.42, 0.5, 0.02, c, x, 1.45 - Math.sin(t * Math.PI) * 0.15, -9.0 + t * 0.8, { ry: -0.18 });
  });

  // ---------- cornfield (hide inside!) ----------
  keep(10.4, -17.5, 21.6, 1.8);
  cornField(L, 11, -17, 21.5, 1.2);
  scarecrow(L, 16, -8);

  // ---------- lake & dock ----------
  keep(3.4, 7.2, 22, 18);
  const water = lake(L, 4, 8.6, 22, 18);
  dock(L, 9.5, 8.0, 15.2);
  L.addSpot({ type: 'fish', anim: 'fish', x: 9.0, z: 14.8, ry: 0, dur: [14, 26], label: 'Go fishing' });
  L.addSpot({ type: 'fish', anim: 'fish', x: 10.0, z: 14.8, ry: 0, dur: [14, 26], label: 'Go fishing' });
  L.addSpot({ type: 'dock', anim: 'stretch', x: 9.5, z: 12.0, ry: 0.2, dur: [6, 10], label: 'Stretch' });
  cooler(L, 10.15, 13.6, 0.0, '#e8e2d0', 0.12);
  L.placeLoot('fish', 10.15, 0.62, 13.6, 0.4, 1.0);
  canoe(L, 6.0, 8.0, 0.35, '#c84a2a');
  canoe(L, 13.6, 8.1, -0.2, '#2a7a5a');
  // reeds
  for (let i = 0; i < 80; i++) {
    const x = 4 + r() * 18, z = 8.4 + r() * 0.9;
    if (Math.abs(x - 9.5) < 1.4) continue;
    const h = 0.6 + r() * 0.6;
    b.cyl(0.008, 0.012, h, '#4a6a2a', x, h / 2, z, { rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3, seg: 4 });
    if (r() < 0.3) b.cap(0.022, 0.1, '#5a3a1a', x, h, z, { rs: 6 });
  }

  // ---------- picnic area & grill ----------
  keep(-11, 4, -2, 12.5);
  picnicTable(L, -6.0, 6.6, 0.15, '#8a5a32');
  picnicTable(L, -8.8, 10.4, -0.25, '#7a4a2a');
  L.placeLoot('lantern', -6.75, 0.78, 6.5, 0.3, 1.0);
  grill(L, -3.4, 9.8, -0.6);
  L.addSpot({ type: 'grill', anim: 'counter', x: -3.85, z: 10.55, ry: Math.PI - 0.6, dur: [8, 16], label: 'Flip burgers' });
  trashCan(L, -10.6, 7.2);

  // ---------- parking: station wagon + getaway van ----------
  keep(-22, -18, -16.6, 18);
  keep(-15.8, 10.2, -11, 15.0);
  car(L, -13.2, 12.6, Math.PI / 2, '#a8402a', { wagon: true });
  L.placeLoot('boombox', -13.25, 1.6, 12.6, Math.PI / 2, 1.0);
  const van = car(L, -19.4, 14.2, Math.PI, '#e8e0c8', { van: true });
  L.setExit(-17.4, 14.4, -Math.PI / 2, {
    label: 'Getaway van',
    onOpen: () => { van.userData.open = true; },
  });
  L.updaters.push((dt) => {
    if (!van.userData.open) return;
    const d = van.userData.door;
    d.position.x += (-0.98 - d.position.x) * Math.min(1, dt * 6);
    d.position.z += (-0.95 - d.position.z) * Math.min(1, dt * 2.5);
  });
  // signpost
  signpost(L, -16.0, 6.2, 0.4);

  // ---------- outhouses (disguise booths) ----------
  keep(-21.6, -4.6, -17.6, 2.4);
  outhouse(L, -16.6, -3.0, Math.PI / 2);
  outhouse(L, -16.6, -0.4, Math.PI / 2);

  // ---------- trees & scatter ----------
  keep(-4, 3.4, 4.5, 8.5); // spawn clearing
  keep(3, -4, 10, 8); // walk to the dock
  keep(-12, -8, -3, -3.5); // path to the cabin
  // ring of pines around the map + some inner ones
  let placed = 0;
  for (let i = 0; i < 400 && placed < 64; i++) {
    const x = -21 + r() * 42, z = -17 + r() * 34;
    const edge = Math.min(x + 22, 22 - x, z + 18, 18 - z);
    if (edge > 4.5 && r() < 0.82) continue;
    if (!free(x, z, edge > 4.5 ? 2.2 : 1.2)) continue;
    pineTree(L, x, z, 0.8 + r() * 0.6);
    keep(x - 0.7, z - 0.7, x + 0.7, z + 0.7);
    placed++;
  }
  // trees just outside the bounds for depth
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const x = Math.cos(a) * (26 + r() * 10), z = Math.sin(a) * (21 + r() * 9);
    if (x > 3 && z > 16) continue; // keep the lake view open
    pineTree(L, x, z, 0.9 + r() * 0.7, false);
  }
  for (let i = 0; i < 60; i++) {
    const x = -21 + r() * 42, z = -17 + r() * 34;
    if (!free(x, z, 0.4)) continue;
    const k = r();
    if (k < 0.35) rock(L, x, z, 0.25 + r() * 0.45);
    else if (k < 0.6) shrub(L, x, z, 0.6 + r() * 0.5);
    else if (k < 0.8) mushrooms(L, x, z);
    else grassTuft(L, x, z);
  }
  for (let i = 0; i < 260; i++) {
    const x = -21.5 + r() * 43, z = -17.5 + r() * 35;
    if (!free(x, z, 0.2)) continue;
    grassTuft(L, x, z);
  }
  // string lights from the cabin porch to the trees around the fire
  stringLights(L, [[-9.1, 2.45, -6.0], [-5.5, 2.3, -4.4], [-2.6, 2.6, -4.6], [1.5, 2.4, -5.0], [4.8, 2.6, -4.2]], ['#ffd27a', '#ff7a6a', '#7ad0ff', '#a6ff7a']);
  for (const [x, z] of [[-5.5, -4.4], [-2.6, -4.6], [1.5, -5.0], [4.8, -4.2]]) {
    b.cyl(0.06, 0.08, 2.7, '#5a3e26', x, 1.35, z, { seg: 7, noise: 0.15 });
    L.addCollider(x - 0.1, z - 0.1, x + 0.1, z + 0.1, 2.7);
  }
  // lantern posts
  for (const [x, z] of [[-9.2, 4.8], [7.6, 7.4], [-15.2, 8.4], [9.2, -6.6]]) lanternPost(L, x, z);

  // ---------- lights ----------
  const fireLight = L.pointLight(0, 1.3, 0, '#ff9a4a', 26, 16, true, 8);
  L.pointLight(-13.5, 2.1, -11, '#ffb060', 6, 8, false);
  L.pointLight(9.5, 1.8, 13.6, '#ffc880', 4, 7, true, 4);
  L.pointLight(-7.4, 2.2, 8.6, '#ffc070', 5, 9, false);
  L.lightPool(-13.2, 12.6, '#ffc070', 4, 0.1);

  // ---------- animation ----------
  let fx = 0;
  L.updaters.push((dt, t) => {
    // fire flicker
    fireLight.intensity = 22 + Math.sin(t * 13) * 3 + Math.sin(t * 7.3) * 2.5 + Math.random() * 3;
    fire.update(dt, t);
    water.material.uniforms.t.value = t;
    if (cabinRoof) {
      const pp = game.player && game.player.p.pos;
      const inside = pp && pp.x > -18 && pp.x < -9 && pp.z > -14 && pp.z < -8;
      cabinRoof.userData.fade = THREE.MathUtils.damp(cabinRoof.userData.fade, inside ? 0.12 : 1, 6, dt);
      cabinRoof.material.opacity = cabinRoof.userData.fade;
      cabinRoof.material.depthWrite = cabinRoof.userData.fade > 0.95;
    }
    // embers, fireflies
    fx -= dt;
    if (fx <= 0 && game.fx) {
      fx = 0.05;
      game.fx.emit('glow', (Math.random() - 0.5) * 0.6, 0.6, (Math.random() - 0.5) * 0.6, { vx: (Math.random() - 0.5) * 0.4, vy: 1.4 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 0.4, life: 1.2 + Math.random(), r: 1, g: 0.55 + Math.random() * 0.3, b: 0.15, size: 0.05 + Math.random() * 0.05, flicker: 1, drag: 0.3 });
      if (Math.random() < 0.35) {
        const x = -20 + Math.random() * 40, z = -16 + Math.random() * 32;
        game.fx.emit('glow', x, 0.4 + Math.random() * 1.4, z, { vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.2, vz: (Math.random() - 0.5) * 0.3, life: 2.5 + Math.random() * 2, r: 0.75, g: 1, b: 0.35, size: 0.07, flicker: 1, drag: 0 });
      }
    }
  });

  // ---------- AI helpers ----------
  L.patrol = [[0, -4.5], [-6, -5.5], [-11, -6.0], [-12.5, -9.5], [-14, -12.5], [-1, -9.5], [5, -8.5], [9.6, -6], [9.4, -1], [9.5, 6.5], [9.5, 12.5], [4, 5], [-4, 4.5], [-7.5, 8.5], [-12, 9.0], [-15.5, 3], [-14.8, -1.6], [3.5, 3.5]];
  L.wander = [
    { x0: -4.5, z0: -4.5, x1: 4.5, z1: 4.5 }, { x0: -11, z0: 4, x1: -3, z1: 12 }, { x0: -5, z0: -9, x1: 7, z1: -4 }, { x0: 5, z0: 3, x1: 10, z1: 8 },
  ];
  L.spawn.set(-1.5, 0, 5.2);
  L.sun = {
    color: '#a8c0ff', intensity: 1.35, pos: [-8, 20, -10], hemi: ['#7a8ad0', '#2a2430', 1.25], bg: '#0e1830', fog: ['#0e1830', 26, 64],
    exposure: 1.35, bloom: 0.55, bloomThreshold: 0.78, grade: [0.98, 1.0, 1.06], env: 0.25,
  };
  L.finalize();
  return L;
}

// ================================================================== helpers
function discTex(c1, c2) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, c1); gr.addColorStop(0.7, c2); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '20,14,8' : '120,100,70'},${Math.random() * 0.3})`; const a = Math.random() * 6.28, d = Math.random() * 110; g.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pathStrip(L, pts, w) {
  // a ribbon of dirt following a poly-line (batched planes sharing one material)
  if (!L.mats.camp_path) {
    const m = new THREE.MeshStandardMaterial({ map: pathTex(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    m.userData.noShadow = true;
    L.mats.camp_path = m;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.ceil(len / 1.4);
    const th = Math.atan2(-(x1 - x0), -(z1 - z0));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      L.b.plane(w * (0.9 + Math.random() * 0.25), (len / n) * 1.5, '#ffffff', x, 0.004 + Math.random() * 0.003, z, { rx: -Math.PI / 2, rz: th + (Math.random() - 0.5) * 0.2, mat: 'camp_path' });
    }
  }
}
let _pathTex = null;
function pathTex() {
  if (_pathTex) return _pathTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 128, 0);
  gr.addColorStop(0, 'rgba(90,70,48,0)'); gr.addColorStop(0.2, 'rgba(90,70,48,0.9)'); gr.addColorStop(0.8, 'rgba(90,70,48,0.9)'); gr.addColorStop(1, 'rgba(90,70,48,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const gv = g.createLinearGradient(0, 0, 0, 128);
  gv.addColorStop(0, 'rgba(0,0,0,1)'); gv.addColorStop(0.15, 'rgba(0,0,0,0)'); gv.addColorStop(0.85, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gv; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 260; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(60,45,30,0.5)' : 'rgba(130,110,80,0.4)'; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 3, 2 + Math.random() * 2); }
  _pathTex = new THREE.CanvasTexture(c); _pathTex.colorSpace = THREE.SRGBColorSpace;
  return _pathTex;
}

function addSky(L) {
  const n = 700;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.3;
    const R = 90;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * R; pos[i * 3 + 1] = Math.sin(e) * R; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * R;
    const w = 0.6 + Math.random() * 0.4;
    col[i * 3] = w; col[i * 3 + 1] = w; col[i * 3 + 2] = w + Math.random() * 0.2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: starSpriteTex(), transparent: true, depthWrite: false, fog: false }));
  stars.frustumCulled = false;
  L.root.add(stars);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false, toneMapped: false }));
  moon.position.set(-40, 55, -60); moon.lookAt(0, 0, 0);
  L.root.add(moon);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#8aa0ff', transparent: true, opacity: 0.35, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(moon.position).multiplyScalar(1.01); halo.lookAt(0, 0, 0);
  L.root.add(halo);
}

function campfire(L, x, z) {
  const b = L.b;
  const p = b.at(x, 0, z);
  // stone ring
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    p.dode(0.17 + Math.random() * 0.06, ['#6a6a6a', '#7a7672', '#5a5856'][i % 3], Math.cos(a) * 0.78, 0.1, Math.sin(a) * 0.78, { mat: 'flat', sy: 0.7, ry: a });
  }
  // ash bed and logs
  p.cyl(0.66, 0.7, 0.04, '#2a2420', 0, 0.02, 0, { seg: 18 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const q = p.at(0, 0, 0, a);
    q.cyl(0.06, 0.075, 0.9, i % 2 ? BARK : BARK2, 0, 0.22, 0.22, { rx: -1.0, seg: 8, noise: 0.25 });
    q.cyl(0.05, 0.05, 0.02, '#ff7a2a', 0, 0.42, 0.53, { rx: -1.0, seg: 8, mat: 'glow' });
  }
  for (let i = 0; i < 10; i++) p.dode(0.05 + Math.random() * 0.04, Math.random() < 0.5 ? '#ff5a1a' : '#ffb03a', (Math.random() - 0.5) * 0.7, 0.06, (Math.random() - 0.5) * 0.7, { mat: 'glow' });
  L.addCollider(x - 0.85, z - 0.85, x + 0.85, z + 0.85, 0.6);
  // flames: animated additive shader cones
  const group = new THREE.Group();
  group.position.set(x, 0.1, z);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 } },
    vertexShader: `uniform float t; varying float vY; varying vec2 vUv; attribute float seed;
      void main(){ vUv = uv; vec3 p = position; vY = uv.y;
        float w = sin(t * 9.0 + p.y * 7.0 + seed * 6.0) * 0.07 * uv.y + sin(t * 15.0 + seed * 3.0) * 0.03 * uv.y;
        p.x += w; p.z += cos(t * 8.0 + p.y * 5.0 + seed) * 0.05 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying float vY; varying vec2 vUv;
      void main(){ float edge = 1.0 - abs(vUv.x - 0.5) * 2.0; edge = pow(max(edge,0.0), 0.6);
        vec3 c = mix(vec3(1.0, 0.95, 0.55), vec3(1.0, 0.35, 0.05), smoothstep(0.0, 0.8, vY));
        float a = (1.0 - vY) * edge * 0.9; gl_FragColor = vec4(c * 1.6, a); }`,
  });
  const flames = [];
  for (let i = 0; i < 7; i++) {
    const h = 0.7 + Math.random() * 0.6;
    const geo = new THREE.ConeGeometry(0.16 + Math.random() * 0.1, h, 8, 6, true);
    geo.translate(0, h / 2, 0);
    // remap uv.y along height
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setY(k, pos.getY(k) / h);
    const seed = new Float32Array(pos.count).fill(Math.random());
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.Mesh(geo, mat);
    const a = (i / 7) * Math.PI * 2;
    m.position.set(i ? Math.cos(a) * 0.18 : 0, 0, i ? Math.sin(a) * 0.18 : 0);
    m.userData.h = h;
    m.renderOrder = 3;
    flames.push(m);
    group.add(m);
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ff8a3a', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.y = 0.6;
  group.add(glow);
  L.root.add(group);
  return {
    update(dt, t) {
      mat.uniforms.t.value = t;
      flames.forEach((m, i) => { m.scale.y = 0.85 + Math.sin(t * (6 + i) + i) * 0.15 + Math.random() * 0.06; m.rotation.y = t * 0.5 + i; });
      glow.quaternion.copy(L.game.gfx.camera.quaternion);
      glow.material.opacity = 0.4 + Math.sin(t * 11) * 0.05;
    },
  };
}

function logBench(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.cyl(0.21, 0.23, 1.9, BARK, 0, 0.22, 0, { rz: Math.PI / 2, seg: 12, noise: 0.25 });
  for (const s of [-1, 1]) {
    p.cyl(0.19, 0.19, 0.02, '#c8a070', s * 0.95, 0.22, 0, { rz: Math.PI / 2, seg: 12 });
    p.tor(0.12, 0.012, '#a07a4a', s * 0.956, 0.22, 0, { ry: Math.PI / 2, ts: 14, rs: 3 });
    p.tor(0.06, 0.01, '#a07a4a', s * 0.956, 0.22, 0, { ry: Math.PI / 2, ts: 10, rs: 3 });
  }
  // flat sitting surface + a little branch stub
  p.box(1.7, 0.03, 0.22, '#7a5634', 0, 0.43, 0);
  p.cyl(0.03, 0.04, 0.22, BARK2, 0.4, 0.36, 0.19, { rx: 1.2, seg: 6 });
  L.rectCollider(x, z, 1.9, 0.44, ry, 0.45, 'prop', 0.04);
}

function cooler(L, x, z, ry, color, y = 0) {
  const p = L.b.at(x, y, z, ry);
  p.rbox(0.62, 0.38, 0.4, 0.04, color, 0, 0.19, 0);
  p.rbox(0.64, 0.08, 0.42, 0.03, '#f2f0ea', 0, 0.42, 0);
  for (const s of [-1, 1]) p.box(0.05, 0.05, 0.12, '#f2f0ea', s * 0.33, 0.32, 0);
  p.box(0.3, 0.02, 0.02, '#d8d4c8', 0, 0.47, 0.05);
  L.rectCollider(x, z, 0.62, 0.4, ry, 0.5);
}

function tent(L, x, z, ry, color) {
  const p = L.b.at(x, 0, z, ry);
  const w = 2.2, h = 1.55, d = 2.6;
  const dark = new THREE.Color(color).multiplyScalar(0.7).getStyle();
  // two sloped canvas panels
  const slope = Math.atan2(h, w / 2), len = Math.hypot(h, w / 2);
  for (const s of [-1, 1]) {
    p.box(0.03, len + 0.06, d, color, s * w / 4, h / 2, 0, { rz: s * (Math.PI / 2 - slope) });
    // seams
    for (const k of [-0.33, 0.33]) p.box(0.035, len + 0.06, 0.03, dark, s * w / 4, h / 2, k * d, { rz: s * (Math.PI / 2 - slope) });
  }
  // back triangle
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  p.ext(tri, 0.03, dark, 0, 0, -d / 2, {});
  // front: two door flaps rolled open, dark interior
  for (const s of [-1, 1]) {
    const half = s > 0 ? [new THREE.Vector2(0, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)] : [new THREE.Vector2(0, 0), new THREE.Vector2(0, h), new THREE.Vector2(-w / 2, 0)];
    p.ext(new THREE.Shape(half), 0.03, color, 0, 0, d / 2 - 0.03, {});
    p.cyl(0.07, 0.07, 0.95, dark, s * 0.55, 0.55, d / 2 + 0.02, { rz: s * 0.62, seg: 8 });
  }
  // the doorway gap
  p.ext(new THREE.Shape([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0, 1.1)]), 0.04, '#120e0a', 0, 0, d / 2 - 0.01, {});
  // ridge pole, guy ropes, pegs
  p.cyl(0.02, 0.02, d + 0.3, '#8a8a8a', 0, h + 0.01, 0, { rx: Math.PI / 2, seg: 6, mat: 'metal' });
  for (const sz of [-1, 1]) {
    p.cyl(0.015, 0.015, h, '#8a8a8a', 0, h / 2, sz * (d / 2 + 0.12), { seg: 6, mat: 'metal' });
    p.tube([[0, h, sz * (d / 2 + 0.14)], [0, h * 0.5, sz * (d / 2 + 0.6)], [0, 0.04, sz * (d / 2 + 1.0)]], 0.006, '#e8e0c8', { tseg: 6, rs: 3 });
  }
  for (const sx of [-1, 1]) for (const sz of [-0.8, 0.8]) {
    p.tube([[sx * w * 0.35, h * 0.3, sz], [sx * (w / 2 + 0.5), 0.03, sz * 1.1]], 0.006, '#e8e0c8', { tseg: 2, rs: 3 });
    p.cone(0.02, 0.12, '#c8c8c8', sx * (w / 2 + 0.5), 0.04, sz * 1.1, { seg: 5, mat: 'metal' });
  }
  // sleeping bag sticking out + lantern inside
  p.cap(0.18, 0.9, '#3a6a9a', 0.25, 0.12, 0.6, { rx: Math.PI / 2, rs: 10 });
  p.sph(0.16, '#e8e0d0', 0.25, 0.14, 0.05, { sy: 0.6 });
  p.cyl(0.06, 0.06, 0.14, '#ffd27a', -0.5, 0.1, -0.5, { mat: 'glow', seg: 8 });
  L.rectCollider(x, z, w + 0.2, d + 0.2, ry, 1.6);
}

function campChair(L, x, z, ry, color, spot) {
  const p = L.b.at(x, 0, z, ry);
  for (const s of [-1, 1]) {
    p.cyl(0.012, 0.012, 0.62, '#2a2a2a', s * 0.22, 0.28, 0.05, { rx: 0.5, seg: 6, mat: 'metal' });
    p.cyl(0.012, 0.012, 0.62, '#2a2a2a', s * 0.22, 0.28, -0.05, { rx: -0.5, seg: 6, mat: 'metal' });
    p.cyl(0.012, 0.012, 0.5, '#2a2a2a', s * 0.24, 0.62, -0.22, { rx: -0.2, seg: 6, mat: 'metal' });
    p.box(0.06, 0.03, 0.3, color, s * 0.25, 0.6, 0.02);
  }
  p.box(0.46, 0.03, 0.42, color, 0, 0.42, 0.02, { rx: -0.08 });
  p.box(0.46, 0.5, 0.03, color, 0, 0.7, -0.24, { rx: -0.2 });
  p.cyl(0.035, 0.03, 0.08, '#e8e0d0', 0.27, 0.64, 0.12, { seg: 8 });
  L.rectCollider(x, z, 0.55, 0.55, ry, 0.9, 'prop', 0.08);
  if (spot) return P.spotAt(L, x, z, ry, 0, 0.02, 0, { sit: true, ...spot });
  return null;
}

function cabin(L, cx, cz) {
  const b = L.b;
  const W = 9, D = 6;
  const x0 = cx - W / 2, x1 = cx + W / 2, z0 = cz - D / 2, z1 = cz + D / 2;
  const logTex = woodTex('#6a4426', 'cabinlog');
  const wopt = { h: 2.6, tex: logTex, color: '#6a4426', t: 0.26, baseColor: '#3a2614', trimColor: '#4a301a', frameColor: '#e8dcc0', doorFrame: '#3a2414' };
  L.wall(x0, z1, x1, z1, { ...wopt, doors: [{ at: 4.5, w: 1.3, h: 2.1 }], windows: [{ at: 1.6, w: 1.3, y0: 0.9, y1: 1.9 }, { at: 7.4, w: 1.3, y0: 0.9, y1: 1.9 }] });
  L.wall(x0, z0, x1, z0, { ...wopt, windows: [{ at: 4.5, w: 1.6, y0: 1.0, y1: 1.9 }] });
  L.wall(x0, z0, x0, z1, { ...wopt });
  L.wall(x1, z0, x1, z1, { ...wopt, windows: [{ at: 3, w: 1.4, y0: 0.9, y1: 1.9 }] });
  L.floor(x0, z0, x1, z1, woodTex('#8a6038', 'cabfl'), 2, 0.012);
  // log ends sticking out at the corners
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
    for (let i = 0; i < 9; i++) {
      b.cyl(0.13, 0.13, 0.5, '#6a4426', x, 0.15 + i * 0.29, z, { rz: Math.PI / 2, seg: 10, noise: 0.2 });
      b.cyl(0.13, 0.13, 0.5, '#6a4426', x, 0.15 + i * 0.29, z, { rx: Math.PI / 2, seg: 10, noise: 0.2 });
    }
  }
  // porch
  const pz = z1 + 1.1;
  b.box(W + 0.6, 0.05, 2.0, '#7a5434', cx, 0.025, pz, { noise: 0.1 });
  for (let i = 0; i < 12; i++) b.box(0.02, 0.052, 2.0, '#4a301a', x0 - 0.2 + i * 0.8, 0.026, pz);
  for (const x of [x0 + 0.1, cx - 1.1, cx + 1.1, x1 - 0.1]) {
    b.cyl(0.08, 0.09, 2.5, '#5a3a20', x, 1.33, z1 + 2.0, { seg: 8, noise: 0.2 });
    L.addCollider(x - 0.1, z1 + 1.9, x + 0.1, z1 + 2.1, 2.5);
  }
  b.box(W + 0.6, 0.12, 0.14, '#5a3a20', cx, 2.58, z1 + 2.0);
  // porch railing (left and right of steps)
  for (const [a, c] of [[x0 + 0.1, cx - 1.1], [cx + 1.1, x1 - 0.1]]) {
    b.box(c - a, 0.07, 0.07, '#5a3a20', (a + c) / 2, 0.95, z1 + 2.0);
    for (let x = a + 0.3; x < c - 0.1; x += 0.3) b.box(0.04, 0.75, 0.04, '#6a4426', x, 0.55, z1 + 2.0);
    L.addCollider(a, z1 + 1.94, c, z1 + 2.06, 1.0);
  }
  // rocking chair & sign
  rockingChair(L, x0 + 1.3, z1 + 1.1, Math.PI + 0.3);
  L.texMat('cabin_sign', signTex('RANGER CABIN', '#3a2414', '#f0d8a0', 384, 80, 'bold 40px "Lilita One", sans-serif'));
  b.plane(1.8, 0.38, '#ffffff', cx, 2.35, z1 + 0.16, { mat: 'cabin_sign' });
  b.box(1.9, 0.46, 0.04, '#2a1a0c', cx, 2.35, z1 + 0.13);
  // interior: bunk bed, table, stove, shelves, rug
  P.rug(L, cx, cz + 0.3, 3.2, 2.2, 0, '#7a2a24', '#d8b070');
  const bb = b.at(x0 + 0.75, 0, z0 + 1.6, 0);
  for (const sx of [-0.45, 0.45]) for (const sz of [-1.0, 1.0]) bb.box(0.07, 1.9, 0.07, '#5a3a20', sx, 0.95, sz);
  for (const y of [0.35, 1.3]) {
    bb.box(0.95, 0.08, 2.1, '#6a4426', 0, y, 0);
    bb.rbox(0.85, 0.14, 1.95, 0.05, '#e8e0d0', 0, y + 0.11, 0);
    bb.rbox(0.8, 0.12, 1.2, 0.05, y > 1 ? '#3a6a4a' : '#8a3a3a', 0, y + 0.22, 0.35);
    bb.rbox(0.45, 0.1, 0.28, 0.05, '#f4f0e8', 0, y + 0.24, -0.75);
  }
  for (let i = 0; i < 5; i++) bb.box(0.4, 0.04, 0.04, '#5a3a20', 0.5, 0.3 + i * 0.3, 0.9);
  L.rectCollider(x0 + 0.75, z0 + 1.6, 1.0, 2.2, 0, 1.9);
  // table + chairs
  const tx = cx + 1.4, tz = cz + 0.2;
  b.rbox(1.4, 0.06, 0.9, 0.02, '#8a5a32', tx, 0.76, tz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.06, 0.74, 0.06, '#5a3a20', tx + sx * 0.6, 0.37, tz + sz * 0.36);
  L.addCollider(tx - 0.7, tz - 0.45, tx + 0.7, tz + 0.45, 0.8);
  P.woodChair(L, tx - 0.4, tz - 0.75, 0, '#6a4426', '#8a3a3a', { type: 'table', anim: 'read', dur: [10, 20], label: 'Read a map' });
  P.woodChair(L, tx + 0.4, tz + 0.75, Math.PI, '#6a4426', null, { type: 'table', anim: 'sit', dur: [10, 20], label: 'Sit' });
  L.placeLoot('watch', tx + 0.2, 0.79, tz - 0.05, 0.5, 1.0);
  b.cyl(0.05, 0.05, 0.16, '#ffd27a', tx - 0.35, 0.87, tz + 0.15, { mat: 'glow', seg: 8 });
  b.cyl(0.07, 0.07, 0.02, '#3a3a3a', tx - 0.35, 0.79, tz + 0.15, { seg: 10, mat: 'metal' });
  b.cyl(0.07, 0.07, 0.02, '#3a3a3a', tx - 0.35, 0.96, tz + 0.15, { seg: 10, mat: 'metal' });
  // wood stove with chimney pipe
  const sx = x1 - 0.7, sz = z0 + 0.8;
  b.rbox(0.7, 0.6, 0.6, 0.05, '#2a2a2a', sx, 0.45, sz, { mat: 'metal' });
  for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(0.05, 0.15, 0.05, '#1a1a1a', sx + a * 0.28, 0.08, sz + c * 0.24);
  b.box(0.36, 0.22, 0.02, '#ff7a2a', sx, 0.42, sz + 0.305, { mat: 'glow' });
  b.cyl(0.09, 0.09, 1.9, '#3a3a3a', sx, 1.7, sz, { seg: 10, mat: 'metal' });
  L.addCollider(sx - 0.38, sz - 0.32, sx + 0.38, sz + 0.32, 1.2);
  L.addSpot({ type: 'stove', anim: 'warm', x: sx, z: sz + 0.9, ry: Math.PI, dur: [8, 14], label: 'Warm up' });
  // shelves with jars & a mounted fish
  P.bookshelf(L, cx - 1.0, z0 + 0.3, 0, 1.3, 1.8, '#5a3a20');
  b.box(0.7, 0.3, 0.04, '#5a3a20', cx + 1.6, 1.85, z0 + 0.16);
  b.sph(0.12, '#6a8a9a', cx + 1.55, 1.85, z0 + 0.24, { sx: 2.0, sy: 0.8, sz: 0.4, mat: 'gloss' });
  b.cone(0.1, 0.16, '#6a8a9a', cx + 1.85, 1.85, z0 + 0.24, { rz: Math.PI / 2, seg: 6, mat: 'gloss' });
  // roof: separate fading mesh
  const rb = new Builder();
  const rh = 1.6, over = 0.6;
  const slope = Math.atan2(rh, D / 2), rl = (D / 2 + over) / Math.cos(slope) + 0.1;
  const midY = (2.6 + rh + 2.6 - over * Math.tan(slope)) / 2 + 0.07;
  for (const s of [-1, 1]) {
    const q = rb.at(cx, midY, cz + s * (D / 4 + over / 2), 0, s * slope);
    q.box(W + 1.4, 0.14, rl, '#4a3a32', 0, 0, 0);
    // shingle rows
    for (let i = 0; i < 9; i++) q.box(W + 1.42, 0.035, 0.06, '#3a2c26', 0, 0.08, -rl / 2 + 0.2 + i * (rl - 0.3) / 8);
  }
  rb.box(W + 1.5, 0.12, 0.2, '#3a2c26', cx, 2.6 + rh + 0.1, cz);
  const tri = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rh)]);
  for (const s of [-1, 1]) rb.ext(tri, 0.2, '#6a4426', cx + s * (W / 2) - (s > 0 ? 0.2 : 0), 2.6, cz, { ry: Math.PI / 2 });
  rb.box(0.5, 1.2, 0.5, '#6a5a52', x1 - 0.7, 3.8, z0 + 0.8, {});
  rb.box(0.6, 0.1, 0.6, '#4a3a32', x1 - 0.7, 4.42, z0 + 0.8, {});
  const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, opacity: 1 });
  const roofMesh = rb.build({ std: roofMat }).children[0];
  roofMesh.castShadow = true;
  roofMesh.userData.fade = 1;
  L.root.add(roofMesh);
  return roofMesh;
}

function rockingChair(L, x, z, ry) {
  const p = L.b.at(x, 0.0, z, ry);
  for (const s of [-1, 1]) {
    p.tor(0.9, 0.025, '#5a3a20', s * 0.24, 0.93, 0, { order: 'YXZ', ry: Math.PI / 2, arc: 0.75, rz: Math.PI * 1.5 - 0.375, ts: 12, rs: 4 });
    p.box(0.04, 0.5, 0.04, '#6a4426', s * 0.24, 0.25, 0.18);
    p.box(0.04, 1.0, 0.04, '#6a4426', s * 0.24, 0.5, -0.2, { rx: -0.12 });
    p.box(0.05, 0.04, 0.42, '#6a4426', s * 0.25, 0.65, 0);
  }
  p.box(0.5, 0.04, 0.45, '#7a5434', 0, 0.45, 0);
  for (let i = 0; i < 5; i++) p.box(0.04, 0.55, 0.02, '#7a5434', -0.18 + i * 0.09, 0.75, -0.22, { rx: -0.12 });
  p.rbox(0.42, 0.06, 0.38, 0.03, '#a83a2a', 0, 0.49, 0.02);
  L.rectCollider(x, z, 0.6, 0.6, ry, 0.9, 'prop', 0.08);
  P.spotAt(L, x, z, ry, 0, 0.02, 0, { sit: true, type: 'rock', anim: 'sleep', dur: [12, 24], label: 'Doze off' });
}

function cornField(L, x0, z0, x1, z1) {
  const b = L.b, r = L.rng;
  for (let x = x0 + 0.3; x < x1; x += 0.62) {
    for (let z = z0 + 0.3; z < z1; z += 0.5) {
      if (r() < 0.06) continue;
      const jx = x + (r() - 0.5) * 0.25, jz = z + (r() - 0.5) * 0.2;
      const h = 1.9 + r() * 0.6;
      const q = b.at(jx, 0, jz, r() * 6, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08);
      q.cyl(0.018, 0.03, h, '#6a8a3a', 0, h / 2, 0, { seg: 5, grad: ['#4a6a2a', '#a0a84a'] });
      for (let k = 0; k < 4; k++) {
        const y = 0.5 + k * 0.38;
        const ll = 0.5 + r() * 0.25;
        q.at(0, y, 0, k * 2.1 + r()).box(0.07, 0.008, ll, k % 2 ? '#5a8a32' : '#6a9a3a', 0, ll * 0.25, ll / 2, { rx: -0.55, mat: 'leaf' });
      }
      q.cone(0.035, 0.32, '#c8a848', 0, h + 0.12, 0, { seg: 5 });
      if (r() < 0.55) {
        q.cap(0.045, 0.16, '#e8c84a', 0.06, h * 0.55, 0, { rz: -0.35, rs: 6 });
        q.cone(0.05, 0.22, '#7a9a3a', 0.06, h * 0.55 - 0.05, 0, { rz: -0.35, seg: 5, mat: 'leaf' });
      }
    }
  }
  // fence posts around the field
  for (let x = x0; x <= x1; x += 2.2) for (const z of [z0 - 0.3, z1 + 0.3]) {
    b.box(0.1, 1.0, 0.1, '#6a5038', x, 0.5, z);
  }
  for (const z of [z0 - 0.3, z1 + 0.3]) for (const y of [0.45, 0.8]) {
    const len = x1 - x0;
    // leave openings for paths
    b.box(len * 0.45, 0.05, 0.04, '#7a5c40', x0 + len * 0.225, y, z);
    b.box(len * 0.4, 0.05, 0.04, '#7a5c40', x1 - len * 0.2, y, z);
  }
  // you can hide inside the corn: it blocks sight lines
  L.addVisBlocker(x0, z0, x1, z1, 2.3);
}

function scarecrow(L, x, z) {
  const p = L.b.at(x, 0, z, 0.4);
  p.cyl(0.04, 0.05, 2.3, '#6a4a2a', 0, 1.15, 0, { seg: 6 });
  p.cyl(0.03, 0.03, 1.4, '#6a4a2a', 0, 1.7, 0, { rz: Math.PI / 2, seg: 6 });
  p.rbox(0.5, 0.65, 0.28, 0.08, '#a83a2a', 0, 1.5, 0);
  for (let i = 0; i < 3; i++) p.box(0.52, 0.02, 0.29, '#3a2a2a', 0, 1.25 + i * 0.22, 0);
  for (const s of [-1, 1]) {
    p.cyl(0.07, 0.06, 0.55, '#3a5a8a', s * 0.45, 1.7, 0, { rz: Math.PI / 2, seg: 8 });
    for (let k = 0; k < 4; k++) p.cone(0.02, 0.16, '#e8c860', s * (0.74 + (k % 2) * 0.03), 1.68 + (k - 1.5) * 0.04, 0, { rz: -s * (Math.PI / 2 + (k - 1.5) * 0.3), seg: 4 });
  }
  p.sph(0.2, '#d8c8a0', 0, 2.0, 0, { ws: 12, hs: 10 });
  p.box(0.06, 0.06, 0.02, '#1a1a1a', -0.07, 2.04, 0.19, { rz: 0.785 });
  p.box(0.06, 0.06, 0.02, '#1a1a1a', 0.07, 2.04, 0.19, { rz: 0.785 });
  p.tor(0.06, 0.008, '#1a1a1a', 0, 1.94, 0.19, { arc: Math.PI, rz: Math.PI, ts: 10, rs: 3 });
  p.cyl(0.36, 0.38, 0.04, '#c8a848', 0, 2.17, 0, { seg: 16 });
  p.cyl(0.17, 0.2, 0.2, '#c8a848', 0, 2.28, 0, { seg: 12 });
  p.cyl(0.205, 0.205, 0.05, '#a83a2a', 0, 2.22, 0, { seg: 12 });
  // a crow!
  p.sph(0.08, '#1a1a22', 0.55, 1.83, 0, { sx: 1.4 });
  p.sph(0.05, '#1a1a22', 0.65, 1.9, 0);
  p.cone(0.02, 0.07, '#e8a030', 0.7, 1.9, 0, { rz: -Math.PI / 2, seg: 4 });
  L.addCollider(x - 0.15, z - 0.15, x + 0.15, z + 0.15, 1.0);
}

function lake(L, x0, z0, x1, z1) {
  const w = 60 - x0, d = 60 - z0;
  const geo = new THREE.PlaneGeometry(w, d, 1, 1);
  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 } }]),
    vertexShader: [
      '#include <fog_pars_vertex>',
      'varying vec3 vW;',
      'void main(){',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vW = wp.xyz;',
      '  vec4 mvPosition = viewMatrix * wp;',
      '  gl_Position = projectionMatrix * mvPosition;',
      '  #include <fog_vertex>',
      '}',
    ].join('\n'),
    fragmentShader: [
      '#include <common>',
      '#include <fog_pars_fragment>',
      'uniform float t; varying vec3 vW;',
      'void main(){',
      '  float w1 = sin(vW.x * 1.7 + t * 1.3) * sin(vW.z * 2.1 - t * 1.1);',
      '  float w2 = sin(vW.x * 4.3 - t * 2.1 + vW.z * 3.1) * 0.5;',
      '  float rip = smoothstep(0.55, 1.0, w1 * 0.6 + w2 * 0.6);',
      '  vec3 deep = vec3(0.03, 0.07, 0.15), shallow = vec3(0.06, 0.15, 0.25);',
      '  vec3 col = mix(deep, shallow, 0.5 + 0.5 * w1);',
      '  float path = exp(-pow((vW.x + 0.5 * vW.z - 14.0) * 0.16, 2.0)) * 0.45;',
      '  col += vec3(0.55, 0.62, 0.85) * rip * (0.2 + path);',
      '  col += vec3(0.25, 0.3, 0.45) * path * 0.25;',
      '  gl_FragColor = vec4(col, 1.0);',
      '  #include <fog_fragment>',
      '}',
    ].join('\n'),
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set((x0 + 60) / 2, -0.18, (z0 + 60) / 2);
  L.root.add(m);
  // bank: a sloped dirt edge + rocks
  const b = L.b;
  b.box(x1 - x0 + 2, 0.4, 0.8, '#3a3020', (x0 + x1) / 2, -0.12, z0 - 0.15, { rx: -0.35 });
  b.box(0.8, 0.4, z1 - z0 + 2, '#3a3020', x0 - 0.15, -0.12, (z0 + z1) / 2, { rz: 0.35 });
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const x = i < 18 ? x0 + t * 1.45 * (x1 - x0) : x0 - 0.2;
    const z = i < 18 ? z0 - 0.1 : z0 + (i - 18) * 1.2;
    if (Math.abs(x - 9.5) < 1.3) continue;
    b.dode(0.18 + Math.random() * 0.25, ['#5a5a58', '#6a6862', '#4a4a4a'][i % 3], x, 0.0, z, { mat: 'flat', sy: 0.6 });
  }
  // lily pads
  for (let i = 0; i < 14; i++) {
    const x = x0 + 1 + Math.random() * (x1 - x0 - 2), z = z0 + 1 + Math.random() * 6;
    if (Math.abs(x - 9.5) < 1.6) continue;
    b.cyl(0.25, 0.25, 0.02, '#3a6a3a', x, -0.16, z, { seg: 10, tl: Math.PI * 1.8 });
    if (Math.random() < 0.3) b.sph(0.06, '#f0a0c0', x + 0.05, -0.12, z, { sy: 0.6 });
  }
  // water blocks movement (but not sight); the dock is walkable
  L.addCollider(x0, z0, 8.55, z1, 0.2, 'water');
  L.addCollider(10.45, z0, x1, z1, 0.2, 'water');
  L.addCollider(8.55, 15.3, 10.45, z1, 0.2, 'water');
  return m;
}

function dock(L, x, z0, z1) {
  const b = L.b;
  const w = 1.9;
  for (let z = z0; z < z1; z += 0.32) b.box(w, 0.06, 0.28, ['#8a6a48', '#7a5a3a', '#94724e'][Math.floor(z * 3) % 3], x, 0.06, z + 0.16, { noise: 0.12 });
  for (let z = z0 + 0.5; z <= z1; z += 2.0) for (const s of [-1, 1]) {
    b.cyl(0.08, 0.08, 1.1, '#5a4030', x + s * (w / 2 - 0.05), -0.2, z, { seg: 8 });
    b.cyl(0.085, 0.085, 0.02, '#c8a878', x + s * (w / 2 - 0.05), 0.36, z, { seg: 8 });
  }
  for (const s of [-1, 1]) b.box(0.08, 0.05, z1 - z0, '#5a4030', x + s * (w / 2 - 0.02), 0.0, (z0 + z1) / 2);
  // ladder at the end
  for (const s of [-1, 1]) b.box(0.04, 0.8, 0.04, '#9a9a9a', x + s * 0.25, -0.1, z1 + 0.02, { mat: 'metal' });
  for (let i = 0; i < 3; i++) b.box(0.5, 0.03, 0.03, '#9a9a9a', x, -0.35 + i * 0.22, z1 + 0.02, { mat: 'metal' });
  // life ring on a post
  b.cyl(0.06, 0.06, 1.2, '#5a4030', x - 0.85, 0.6, z0 + 1.0, { seg: 8 });
  b.tor(0.22, 0.06, '#e8e2d8', x - 0.85, 0.9, z0 + 1.07, { ts: 18, rs: 8 });
  for (let i = 0; i < 4; i++) b.box(0.1, 0.13, 0.13, '#d83a2a', x - 0.85 + Math.cos(i * 1.57) * 0.22, 0.9 + Math.sin(i * 1.57) * 0.22, z0 + 1.07, { rz: i * 1.57 });
  L.addCollider(x - 0.92, z0 + 0.92, x - 0.78, z0 + 1.08, 1.2);
}

function canoe(L, x, z, ry, color) {
  const p = L.b.at(x, 0.05, z, ry);
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.sin(t * Math.PI) * 0.34 + 0.001, (t - 0.5) * 3.4]); }
  p.lathe(pts, color, 0, 0.18, 0, { rx: Math.PI / 2, seg: 14, phiStart: Math.PI / 2, phiLen: Math.PI, sy: 1, sx: 1 });
  p.box(0.62, 0.03, 0.06, '#c8a070', 0, 0.2, -0.5);
  p.box(0.62, 0.03, 0.06, '#c8a070', 0, 0.2, 0.6);
  p.box(0.08, 0.02, 1.4, '#c8a070', 0.45, 0.04, 0.1, { ry: 0.3 });
  p.box(0.16, 0.02, 0.38, '#c8a070', 0.45 + 0.2, 0.04, 0.78, { ry: 0.3 });
  L.rectCollider(x, z, 0.7, 3.3, ry, 0.4);
}

function picnicTable(L, x, z, ry, color) {
  const p = L.b.at(x, 0, z, ry);
  for (let i = 0; i < 4; i++) p.box(1.9, 0.05, 0.19, color, 0, 0.75, -0.3 + i * 0.2, { noise: 0.1 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) p.box(1.9, 0.045, 0.14, color, 0, 0.44, s * (0.62 + i * 0.15), { noise: 0.1 });
    p.box(0.08, 0.95, 0.08, '#5a3a20', s * 0.75, 0.38, 0, { rx: 0.0 });
    for (const t of [-1, 1]) p.box(0.07, 0.85, 0.08, '#5a3a20', s * 0.75, 0.38, t * 0.32, { rx: t * 0.55 });
    p.box(0.08, 0.06, 1.55, '#5a3a20', s * 0.75, 0.39, 0);
  }
  // checkered table cloth & food
  p.box(1.1, 0.008, 0.7, '#d83a3a', 0.15, 0.78, 0);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) if ((i + k) % 2) p.box(0.22, 0.009, 0.233, '#f4f0e8', 0.15 - 0.44 + i * 0.22, 0.781, -0.233 + k * 0.233);
  p.cyl(0.12, 0.1, 0.03, '#f4f0e8', 0.45, 0.8, 0.15, { seg: 14 });
  p.sph(0.07, '#c87a3a', 0.45, 0.83, 0.15, { sy: 0.5 });
  p.cyl(0.035, 0.035, 0.12, '#c83a2a', 0.65, 0.84, -0.15, { seg: 10 });
  p.cyl(0.035, 0.035, 0.14, '#e8c83a', 0.72, 0.85, -0.05, { seg: 10 });
  p.cyl(0.06, 0.05, 0.1, '#f4f0e8', 0.25, 0.83, -0.2, { seg: 12 });
  L.rectCollider(x, z, 1.95, 1.7, ry, 0.8, 'prop', 0.1);
  for (const s of [-1, 1]) for (const lx of [-0.5, 0.5]) {
    P.spotAt(L, x, z, ry, lx, s * 1.05, s > 0 ? Math.PI : 0, { type: 'picnic', anim: lx < 0 ? 'sit' : 'sitPhone', sit: true, dur: [10, 20], label: 'Have a snack' });
  }
}

function grill(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    p.cyl(0.018, 0.018, 0.75, '#2a2a2a', Math.sin(a) * 0.2, 0.37, Math.cos(a) * 0.2, { rx: Math.cos(a) * 0.25, rz: -Math.sin(a) * 0.25, seg: 6, mat: 'metal' });
  }
  p.sph(0.34, '#1e1e1e', 0, 0.82, 0, { tl: Math.PI / 2, ts: Math.PI / 2, mat: 'metal' });
  p.sph(0.34, '#1e1e1e', 0, 0.84, -0.06, { tl: Math.PI / 2, rx: -1.2, mat: 'metal' });
  p.cyl(0.32, 0.32, 0.01, '#5a5a5a', 0, 0.84, 0, { seg: 18, mat: 'metal' });
  for (let i = 0; i < 4; i++) p.cyl(0.07, 0.07, 0.025, '#5a2a1a', -0.14 + (i % 2) * 0.24, 0.86, -0.08 + Math.floor(i / 2) * 0.17, { seg: 10 });
  p.box(0.1, 0.03, 0.03, '#888', 0, 1.0, 0.3, { mat: 'metal' });
  L.addCollider(x - 0.35, z - 0.35, x + 0.35, z + 0.35, 1.0);
}

function trashCan(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.28, 0.25, 0.85, '#3a5a3a', 0, 0.425, 0, { seg: 16 });
  for (let i = 0; i < 3; i++) p.tor(0.282, 0.012, '#2a4a2a', 0, 0.15 + i * 0.3, 0, { rx: Math.PI / 2, ts: 18, rs: 3 });
  p.cyl(0.3, 0.3, 0.06, '#2a4a2a', 0, 0.88, 0, { seg: 16 });
  p.box(0.25, 0.03, 0.04, '#2a4a2a', 0, 0.93, 0);
  L.addCollider(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.9);
}

function car(L, x, z, ry, color, opt = {}) {
  const p = L.b.at(x, 0, z, ry);
  const van = !!opt.van;
  const len = van ? 4.6 : 4.4, w = 1.8;
  const trim = '#2a2a2e';
  // body
  p.rbox(w, 0.55, len, 0.12, color, 0, 0.62, 0, { mat: 'gloss' });
  if (van) {
    p.rbox(w - 0.04, 1.15, len - 0.9, 0.18, color, 0, 1.45, -0.35, { mat: 'gloss' });
    p.rbox(w - 0.1, 0.6, 0.8, 0.15, color, 0, 1.15, len / 2 - 0.62, { mat: 'gloss', rx: 0.35 });
    // stripe + windows
    p.box(w + 0.01, 0.12, len - 0.4, '#c84a2a', 0, 1.0, 0);
    p.box(w + 0.01, 0.08, len - 0.4, '#e8a030', 0, 1.12, 0);
    for (const s of [-1, 1]) {
      p.box(0.02, 0.5, 0.9, '#2a3a4a', s * (w / 2 - 0.01), 1.6, 1.25, { mat: 'gloss' });
      p.box(0.02, 0.45, 1.2, '#2a3a4a', s * (w / 2 - 0.01), 1.62, -1.4, { mat: 'gloss' });
    }
    p.box(w - 0.3, 0.55, 0.02, '#2a3a4a', 0, 1.35, len / 2 - 0.3, { rx: 0.35, mat: 'gloss' });
    // roof rack with surfboard
    for (const s of [-0.9, 0.6]) p.box(w - 0.2, 0.05, 0.06, trim, 0, 2.06, s, { mat: 'metal' });
    p.cap(0.25, 2.2, '#f0d040', 0, 2.14, -0.3, { rx: Math.PI / 2, sx: 1.4, sy: 0.25, rs: 12 });
  } else {
    // station wagon cabin
    p.rbox(w - 0.12, 0.6, len - 1.6, 0.12, color, 0, 1.15, -0.35, { mat: 'gloss' });
    for (const s of [-1, 1]) {
      p.box(0.02, 0.42, 1.05, '#2a3a4a', s * (w / 2 - 0.06), 1.2, 0.0, { mat: 'gloss' });
      p.box(0.02, 0.42, 1.0, '#2a3a4a', s * (w / 2 - 0.06), 1.2, -1.15, { mat: 'gloss' });
      p.box(0.02, 0.2, len - 0.6, '#c8a878', s * (w / 2 + 0.005), 0.66, 0); // wood panel
    }
    p.box(w - 0.3, 0.45, 0.02, '#2a3a4a', 0, 1.18, len / 2 - 1.45, { rx: 0.45, mat: 'gloss' });
    p.box(w - 0.3, 0.42, 0.02, '#2a3a4a', 0, 1.18, -len / 2 + 0.85, { rx: -0.2, mat: 'gloss' });
    for (const s of [-0.8, 0.3]) p.box(w - 0.2, 0.05, 0.06, trim, 0, 1.47, s, { mat: 'metal' });
    p.box(w - 0.3, 0.04, 1.4, trim, 0, 1.47, -0.25, { mat: 'metal' });
  }
  // wheels
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wz = sz * (len / 2 - 0.85);
    p.cyl(0.36, 0.36, 0.26, '#151515', sx * (w / 2 - 0.08), 0.36, wz, { rz: Math.PI / 2, seg: 16 });
    p.cyl(0.2, 0.2, 0.27, '#b8b8b8', sx * (w / 2 - 0.08), 0.36, wz, { rz: Math.PI / 2, seg: 12, mat: 'metal' });
    p.cyl(0.07, 0.07, 0.28, '#888', sx * (w / 2 - 0.08), 0.36, wz, { rz: Math.PI / 2, seg: 8, mat: 'metal' });
    p.tor(0.42, 0.06, color, sx * (w / 2 - 0.02), 0.5, wz, { ry: Math.PI / 2, arc: Math.PI, ts: 12, rs: 5, mat: 'gloss' });
  }
  // lights, bumpers, grille, plates
  for (const s of [-1, 1]) {
    p.cyl(0.1, 0.1, 0.04, '#fff6d0', s * 0.62, 0.72, len / 2 + 0.005, { rx: Math.PI / 2, mat: 'glow', seg: 12 });
    p.box(0.25, 0.1, 0.04, '#ff2a2a', s * 0.62, 0.75, -len / 2 - 0.005, { mat: 'glow' });
  }
  p.rbox(w + 0.04, 0.16, 0.16, 0.05, '#c8c8c8', 0, 0.42, len / 2, { mat: 'metal' });
  p.rbox(w + 0.04, 0.16, 0.16, 0.05, '#c8c8c8', 0, 0.42, -len / 2, { mat: 'metal' });
  p.box(0.8, 0.2, 0.03, '#1a1a1a', 0, 0.68, len / 2 + 0.01);
  for (let i = 0; i < 5; i++) p.box(0.78, 0.015, 0.035, '#8a8a8a', 0, 0.6 + i * 0.04, len / 2 + 0.012, { mat: 'metal' });
  p.box(0.42, 0.14, 0.02, '#f0f0e8', 0, 0.55, -len / 2 - 0.09);
  for (const s of [-1, 1]) p.box(0.04, 0.08, 0.16, trim, s * (w / 2 + 0.05), 1.0, len / 2 - 1.5);
  L.rectCollider(x, z, w + 0.1, len + 0.2, ry, 1.6);
  // light cones from headlights
  const [hx, hz] = P.toWorld(x, z, ry, 0, len / 2 + 2.2);
  L.lightPool(hx, hz, '#fff0c0', 3.6, 0.12);
  // sliding side door for the van (separate mesh so it can open)
  const grp = new THREE.Group();
  if (van) {
    const db = new Builder();
    db.rbox(0.05, 1.3, 1.2, 0.04, color, 0, 0, 0, { mat: 'gloss' });
    db.box(0.06, 0.12, 1.2, '#c84a2a', 0, -0.45, 0);
    db.box(0.06, 0.5, 0.9, '#2a3a4a', 0, 0.2, 0, { mat: 'gloss' });
    db.box(0.08, 0.04, 0.2, trim, 0, -0.05, 0.4);
    const dm = db.build(L.mats);
    dm.position.set(-(w / 2) - 0.01, 1.3, 0.25);
    grp.add(dm);
    grp.userData.door = dm;
    // dark interior visible when door opens
    const ib = new Builder();
    ib.box(0.02, 1.2, 1.1, '#120e0c', 0, 0, 0);
    const im = ib.build(L.mats);
    im.position.set(-(w / 2) + 0.03, 1.3, 0.25);
    grp.add(im);
  }
  grp.position.set(x, 0, z);
  grp.rotation.y = ry;
  L.root.add(grp);
  return grp;
}

function signpost(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.cyl(0.06, 0.07, 2.2, '#5a3a20', 0, 1.1, 0, { seg: 8 });
  const signs = [['LAKE', 0.4, '#c8a070'], ['CABIN', -0.5, '#b89060'], ['PARKING', 2.4, '#c8a070']];
  signs.forEach(([t, a, c], i) => {
    const key = 'camp_sign_' + t;
    L.texMat(key, signTex(t + ' ➜', '#5a3a20', '#f0e0c0', 256, 64, 'bold 34px "Lilita One", sans-serif'));
    const q = p.at(0, 1.85 - i * 0.32, 0, a);
    q.box(0.9, 0.24, 0.04, c, 0.45, 0, 0);
    q.plane(0.82, 0.2, '#ffffff', 0.45, 0, 0.021, { mat: key });
    q.plane(0.82, 0.2, '#ffffff', 0.45, 0, -0.021, { mat: key, ry: Math.PI });
  });
  L.addCollider(x - 0.1, z - 0.1, x + 0.1, z + 0.1, 2.2);
}

function outhouse(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  const wood = '#7a5434', dark = '#5a3a20';
  p.box(1.3, 0.12, 1.3, '#4a4a46', 0, 0.06, 0);
  for (const s of [-1, 1]) p.box(0.06, 2.2, 1.2, wood, s * 0.6, 1.2, 0, { noise: 0.15 });
  p.box(1.2, 2.3, 0.06, wood, 0, 1.25, -0.6, { noise: 0.15 });
  // slanted roof
  p.box(1.5, 0.08, 1.6, '#3a3a3a', 0, 2.45, 0.02, { rx: 0.12, mat: 'metal' });
  // door with a crescent moon
  p.box(1.08, 2.0, 0.05, '#8a6040', 0, 1.15, 0.6);
  for (let i = 0; i < 5; i++) p.box(0.015, 2.0, 0.052, dark, -0.43 + i * 0.215, 1.15, 0.6);
  p.box(1.08, 0.1, 0.06, dark, 0, 0.5, 0.61, { rz: 0.0 });
  p.box(1.08, 0.1, 0.06, dark, 0, 1.75, 0.61);
  p.tor(0.1, 0.03, '#120c08', 0, 1.9, 0.63, { arc: Math.PI * 1.3, rz: -0.6, ts: 12, rs: 4 });
  p.cyl(0.025, 0.025, 0.08, '#c8c8c8', 0.4, 1.1, 0.64, { rx: Math.PI / 2, mat: 'metal' });
  p.cyl(0.05, 0.05, 0.08, '#40ff60', 0, 2.25, 0.62, { rx: Math.PI / 2, mat: 'glow', seg: 10 });
  // toilet paper roll on the outside (classic)
  p.cyl(0.06, 0.06, 0.1, '#f4f4f0', 0.66, 1.0, 0.3, { rz: Math.PI / 2, seg: 10 });
  L.rectCollider(x, z, 1.35, 1.35, ry, 2.4);
  const [wx, wz] = P.toWorld(x, z, ry, 0, 1.1);
  const d = { x: wx, z: wz, ry: ry + Math.PI, label: 'OUTHOUSE' };
  L.disguises.push(d);
  return d;
}

function pineTree(L, x, z, s = 1, collide = true) {
  const r = L.rng;
  const p = L.b.at(x, 0, z, r() * 6, 0, 0, s);
  const h = 4.2 + r() * 1.8;
  p.cyl(0.13, 0.22, h * 0.45, BARK, 0, h * 0.22, 0, { seg: 7, noise: 0.25 });
  // root flare
  for (let i = 0; i < 4; i++) p.cone(0.08, 0.3, BARK2, Math.cos(i * 1.6) * 0.18, 0.08, Math.sin(i * 1.6) * 0.18, { rz: Math.cos(i * 1.6) * 1.2, rx: -Math.sin(i * 1.6) * 1.2, seg: 5 });
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const rad = (1.55 - t * 1.1) * (0.9 + r() * 0.2);
    const y = h * 0.28 + t * h * 0.6;
    const col = PINES[(i + Math.floor(r() * 4)) % 4];
    p.cone(rad, rad * 1.25, col, (r() - 0.5) * 0.1, y + rad * 0.62, (r() - 0.5) * 0.1, { seg: 8, mat: 'flat', ry: r() * 2 });
    // droopy skirt
    p.cone(rad * 1.04, 0.18, new THREE.Color(col).multiplyScalar(0.8).getStyle(), 0, y + 0.02, 0, { seg: 8, mat: 'flat', open: true, ry: r() * 2 });
  }
  p.cone(0.18, 0.6, PINES[1], 0, h * 0.93 + 0.3, 0, { seg: 6, mat: 'flat' });
  if (collide) L.addCollider(x - 0.2 * s, z - 0.2 * s, x + 0.2 * s, z + 0.2 * s, 3);
}

function rock(L, x, z, s) {
  const p = L.b.at(x, 0, z, Math.random() * 6, 0, 0, s);
  p.dode(1, '#6a6864', 0, 0.25, 0, { mat: 'flat', sy: 0.6 });
  p.dode(0.55, '#5a5854', 0.6, 0.15, 0.3, { mat: 'flat', sy: 0.6 });
  p.ico(0.5, '#3a5a2a', -0.1, 0.62, 0.1, { mat: 'flat', sy: 0.18 });
  if (s > 0.4) L.addCollider(x - 0.7 * s, z - 0.7 * s, x + 0.7 * s, z + 0.7 * s, 0.5 * s);
}

function shrub(L, x, z, s) {
  const p = L.b.at(x, 0, z, Math.random() * 6, 0, 0, s);
  for (let i = 0; i < 6; i++) p.ico(0.35 + Math.random() * 0.15, ['#2a5a2a', '#346a32', '#24502a'][i % 3], (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.6, { mat: 'flat', detail: 1 });
  if (Math.random() < 0.4) for (let i = 0; i < 6; i++) p.sph(0.04, '#c83a5a', (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 0.35, (Math.random() - 0.5) * 0.7, { ws: 6, hs: 4 });
}

function mushrooms(L, x, z) {
  const p = L.b.at(x, 0, z, Math.random() * 6);
  for (let i = 0; i < 3; i++) {
    const h = 0.08 + Math.random() * 0.1, r = 0.05 + Math.random() * 0.05;
    const mx = (Math.random() - 0.5) * 0.3, mz = (Math.random() - 0.5) * 0.3;
    p.cyl(0.015, 0.02, h, '#f0e8d8', mx, h / 2, mz, { seg: 6 });
    p.sph(r, '#d83a2a', mx, h, mz, { tl: Math.PI / 2, ws: 10, hs: 5 });
    p.sph(r * 0.18, '#ffffff', mx + r * 0.4, h + r * 0.6, mz, { ws: 4, hs: 3 });
  }
}

function grassTuft(L, x, z) {
  const p = L.b.at(x, 0, z, Math.random() * 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    p.cone(0.025, 0.22 + Math.random() * 0.15, ['#3a6a2a', '#4a7a32', '#2e5a26'][i % 3], Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.05, { rz: Math.cos(a) * 0.4, rx: -Math.sin(a) * 0.4, seg: 3, mat: 'leaf' });
  }
}

function stringLights(L, pts, colors) {
  const b = L.b;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1];
    const mid = [(x0 + x1) / 2, Math.min(y0, y1) - 0.35, (z0 + z1) / 2];
    b.tube([pts[i], mid, pts[i + 1]], 0.008, '#1a1a1a', { tseg: 10, rs: 3 });
    const n = 7;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      // quadratic-ish sag
      const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 0.35 - 0.06;
      b.sph(0.045, colors[(i * n + k) % colors.length], x, y, z, { mat: 'glow', ws: 8, hs: 6 });
    }
  }
}

function lanternPost(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.05, 0.07, 2.0, '#3a2a1a', 0, 1.0, 0, { seg: 8 });
  p.box(0.5, 0.05, 0.05, '#3a2a1a', 0.2, 1.95, 0);
  p.cyl(0.005, 0.005, 0.15, '#222', 0.4, 1.86, 0, {});
  p.cyl(0.08, 0.08, 0.04, '#2a2a2a', 0.4, 1.78, 0, { seg: 10, mat: 'metal' });
  p.cyl(0.065, 0.065, 0.18, '#ffcf7a', 0.4, 1.67, 0, { seg: 10, mat: 'glow' });
  p.cyl(0.08, 0.08, 0.03, '#2a2a2a', 0.4, 1.57, 0, { seg: 10, mat: 'metal' });
  L.addCollider(x - 0.08, z - 0.08, x + 0.08, z + 0.08, 2.0);
  L.lightPool(x + 0.4, z, '#ffc070', 3.0, 0.16);
}

function campTable(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.rbox(0.6, 0.03, 0.45, 0.01, '#d8d0c0', 0, 0.58, 0);
  for (const s of [-1, 1]) {
    p.cyl(0.012, 0.012, 0.66, '#3a3a3a', s * 0.24, 0.29, 0, { rx: 0.55, seg: 6, mat: 'metal' });
    p.cyl(0.012, 0.012, 0.66, '#3a3a3a', s * 0.24, 0.29, 0, { rx: -0.55, seg: 6, mat: 'metal' });
  }
  // a mug and a map
  p.cyl(0.035, 0.03, 0.08, '#3a6ac8', -0.18, 0.64, 0.1, { seg: 10 });
  p.box(0.2, 0.004, 0.14, '#e8dcb0', 0.12, 0.598, 0.12, { ry: 0.3 });
  L.rectCollider(x, z, 0.6, 0.45, ry, 0.6, 'prop', 0.04);
}
