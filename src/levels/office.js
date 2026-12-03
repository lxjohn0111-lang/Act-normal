// LEVEL 1 - "Nine to Thief": an evening office floor.
import * as THREE from 'three';
import { Level } from '../world/level.js';
import * as P from '../models/props.js';
import { carpetTex, woodTex, tileTex, skylineTex, wallTex, paintingTex } from '../gfx/textures.js';

export const officeDef = {
  id: 'office', name: 'Nine to Thief', place: 'Dunder & Co. Offices', theme: 'office', seed: 11,
  time: 390, quota: 4, npcs: 18, detectives: 1, dark: false,
  desc: 'Late shift at the office. Swipe the valuables and leave by the elevator.',
  build: buildOffice,
};

function buildOffice(game) {
  const L = new Level(game, officeDef);
  L.bounds = { x0: -18, z0: -13, x1: 18, z1: 13 };
  const b = L.b;
  const r = L.rng;

  // ---------- floors ----------
  L.floor(-18, -13, 2, 4, carpetTex('#4b5560', '#414a54', 'c1'), 2.5);
  L.floor(2, -13, 10, -5, carpetTex('#5a4e44', '#4e443b', 'c2'), 2.5);
  L.floor(10, -13, 18, -5, woodTex('#7a4a2a'), 3);
  L.floor(2, -5, 18, 4, tileTex('#d9d2c3', '#cfc7b6', 'kt', 4), 2);
  L.floor(-10, 4, 10, 13, tileTex('#e2dccf', '#bdb4a2', 'lobby', 2), 3);
  L.floor(-18, 4, -10, 13, tileTex('#3a3f48', '#30353d', 'srv', 4), 2);
  L.floor(10, 4, 18, 13, tileTex('#e8eef0', '#c8d4d8', 'wc', 4), 1.5);
  // outside the windows: night skyline
  const sky = new THREE.MeshBasicMaterial({ map: skylineTex() });
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), sky); s1.position.set(0, 3, -22); L.root.add(s1);
  const s2 = new THREE.Mesh(new THREE.PlaneGeometry(50, 15), sky); s2.position.set(-27, 3, 0); s2.rotation.y = Math.PI / 2; L.root.add(s2);
  const s3 = new THREE.Mesh(new THREE.PlaneGeometry(50, 15), sky); s3.position.set(27, 3, 0); s3.rotation.y = -Math.PI / 2; L.root.add(s3);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#151826' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; L.root.add(ground);

  // ---------- walls ----------
  const wt = wallTex('#cbbfa8', 'ow');
  const ext = { h: 3.2, color: '#cbbfa8', tex: wt, t: 0.3 };
  L.wall(-18, -13, 18, -13, { ...ext, windows: [-14, -9, -4, 1, 6, 14].map((x) => ({ at: x + 18, w: 2.6, y0: 0.8, y1: 2.6 })) });
  L.wall(-18, 13, 18, 13, { ...ext });
  L.wall(-18, -13, -18, 13, { ...ext, windows: [-9, -3].map((z) => ({ at: z + 13, w: 2.4, y0: 0.8, y1: 2.6 })) });
  L.wall(18, -13, 18, 13, { ...ext, windows: [-9, 0].map((z) => ({ at: z + 13, w: 2.4, y0: 0.8, y1: 2.6 })) });
  const inner = { h: 3.0, color: '#d8cdb8', tex: wallTex('#d8cdb8', 'iw'), t: 0.18 };
  // corridor wall north of lobby
  L.wall(-18, 4, 18, 4, { ...inner, doors: [{ at: 14, w: 2.2 }, { at: 22, w: 2.2 }, { at: 32, w: 1.6 }] });
  // server room & restroom walls
  L.wall(-10, 4, -10, 13, { ...inner, doors: [{ at: 2.5, w: 1.4 }] });
  L.wall(10, 4, 10, 13, { ...inner, doors: [{ at: 2.5, w: 1.4 }] });
  // boss office
  L.wall(10, -13, 10, -5, { ...inner, tex: wallTex('#7a5a4a', 'bw'), color: '#7a5a4a' });
  L.wall(10, -5, 18, -5, { ...inner, tex: wallTex('#7a5a4a', 'bw'), color: '#7a5a4a', doors: [{ at: 3, w: 1.4 }] });
  // meeting room: glass walls with a frame
  glassWall(L, 2, -13, 2, -5, [{ at: 6.5, w: 1.4 }]);
  glassWall(L, 2, -5, 10, -5, [{ at: 4, w: 1.4 }]);

  // ---------- open plan desks ----------
  for (const cx of [-14.5, -9.5, -4.5]) {
    for (const cz of [-8.5, -2.5]) {
      for (const dx of [-0.78, 0.78]) {
        P.desk(L, cx + dx, cz, 0, {});
        P.desk(L, cx + dx, cz - 0.8, Math.PI, {});
      }
    }
  }
  // printer corner & filing along the north wall
  P.printer(L, -16.5, -11.9, 0);
  P.filingCabinet(L, -14.8, -12.4, 0);
  P.filingCabinet(L, -14.3, -12.4, 0, '#6a7480');
  P.whiteboard(L, -10.5, -12.82, 0, true);
  P.bookshelf(L, -6.5, -12.6, 0, 1.4, 1.9);
  P.bookshelf(L, -4.9, -12.6, 0, 1.4, 1.9, '#5a3820');
  P.plant(L, -1.2, -12.3, 'spiky', 1.3);
  P.plant(L, -17.2, -6.5, 'monstera', 1.2, '#2a5a7a');
  P.plant(L, -17.2, 2.9, 'spiky', 1.4);
  P.waterCooler(L, -1.0, 2.8, Math.PI);
  P.trashBin(L, -12.2, -5.5); P.trashBin(L, -7.2, 0.3); P.trashBin(L, -2.2, -5.6);
  P.wallArt(L, -17.82, 1.6, -0.5, Math.PI / 2, 'poster', 1, 0.7, 0.95);
  P.wallArt(L, -17.82, 2.3, -6, Math.PI / 2, 'clock', 0);
  P.wallArt(L, -8, 1.7, 3.88, Math.PI, 'poster', 2, 0.7, 0.95);
  P.wallArt(L, -14, 1.7, 3.88, Math.PI, 'painting', 5, 1.2, 0.8);
  P.bench(L, -11.5, 2.9, Math.PI, 1.8, '#4a6a8a', '#2a2a2a', { label: 'Take a break' });

  // ---------- meeting room ----------
  const ms = P.meetingTable(L, 6, -9, 0, 4.2, 8);
  void ms;
  P.tvOnWall(L, 6, 1.7, -12.83, 0, 'tv');
  P.whiteboard(L, 9.82, -9, -Math.PI / 2, true);
  P.plant(L, 2.7, -12.3, 'bush', 1.2, '#e8e2d6');
  P.plant(L, 9.3, -5.7, 'spiky', 1.1);
  const briefcase = L.placeLoot('briefcase', 4.15, 0.785, -8.85, 0.3);
  void briefcase;

  // ---------- boss office ----------
  P.rug(L, 14, -9, 5.2, 4.2, 0, '#6a2a2a', '#c8a060');
  P.bossDesk(L, 14, -10.2, 0);
  P.safe(L, 17.2, -11.8, -Math.PI / 2);
  P.trophyCabinet(L, 11.4, -12.6, 0);
  P.bookshelf(L, 16.0, -12.6, 0, 1.3, 2.1, '#4a2a18');
  P.sofa(L, 11.0, -7.3, Math.PI / 2, '#5a2a24', 2, { pillowColor: '#c8a060' });
  P.plant(L, 17.3, -5.7, 'palm', 1.0, '#3a3a3a');
  P.wallArt(L, 14, 1.8, -12.83, 0, 'portrait', 7, 1.0, 1.2, '#c9a040');
  // golf putting green
  b.box(1.0, 0.02, 2.6, '#3a8a3a', 17.0, 0.01, -7.2, {});
  b.cyl(0.05, 0.05, 0.022, '#111', 17.0, 0.015, -8.2, { seg: 12 });
  b.sph(0.025, '#fff', 17.1, 0.035, -6.5, {});
  P.floorLamp(L, 10.7, -12.3, '#ffcf90');
  L.placeLoot('trophy', 13.2, 0.795, -10.25, 0.4, 0.9);
  L.placeLoot('cash', 17.2, 0.515, -11.85, Math.PI / 2, 0.9);

  // ---------- lounge / kitchen ----------
  P.counter(L, 17.55, -2.0, -Math.PI / 2, 4.2, { sink: 0.6 });
  P.coffeeMachine(L, 17.5, -3.4, -Math.PI / 2);
  P.microwave(L, 17.55, -0.4, -Math.PI / 2);
  P.fridge(L, 17.5, 1.3, -Math.PI / 2);
  L.addSpot({ type: 'coffee', anim: 'drink', x: 16.7, z: -3.4, ry: Math.PI / 2, dur: [6, 12], label: 'Grab a coffee' });
  L.addSpot({ type: 'counter', anim: 'counter', x: 16.75, z: -1.4, ry: Math.PI / 2, dur: [5, 10], label: 'Make a sandwich' });
  P.rug(L, 8, -0.5, 5.4, 4.2, 0, '#3a5a6a', '#d8c8a0');
  P.sofa(L, 8, -2.25, 0, '#e6dccb', 3);
  P.sofa(L, 8, 1.6, Math.PI, '#e6dccb', 3, { pillowColor: '#3a8a8a' });
  P.coffeeTable(L, 8, -0.2, 0);
  P.floorLamp(L, 4.6, -2.6, '#ffd8a8');
  P.floorLamp(L, 11.4, 2.0, '#ffd8a8');
  P.plant(L, 4.3, 1.9, 'monstera', 1.1, '#e8e2d6');
  P.plant(L, 2.8, -4.3, 'spiky', 1.2);
  P.vendingMachine(L, 12.1, 3.4, Math.PI);
  P.vendingMachine(L, 10.9, 3.4, Math.PI);
  P.waterCooler(L, 15.2, -4.4, 0);
  const t1 = L.addSpot({ type: 'chat', anim: 'talk', x: 14.0, z: -1.2, ry: -Math.PI / 2, dur: [8, 14], label: 'Small talk' });
  void t1;
  // round high table with stools
  b.cyl(0.45, 0.45, 0.05, '#e8e0d0', 14.2, 1.05, -0.6, { seg: 20 });
  b.cyl(0.04, 0.04, 1.0, '#333', 14.2, 0.52, -0.6);
  b.cyl(0.3, 0.3, 0.03, '#333', 14.2, 0.015, -0.6, { seg: 16 });
  L.addCollider(13.8, -1.0, 14.6, -0.2, 1.05);
  L.addSpot({ type: 'lean', anim: 'listen', x: 14.2, z: 0.25, ry: Math.PI, dur: [6, 12], label: 'Lean casually' });
  L.addSpot({ type: 'lean', anim: 'text', x: 15.05, z: -0.6, ry: -Math.PI / 2, dur: [6, 12], label: 'Check messages' });
  P.wallArt(L, 6, 1.7, 3.88, Math.PI, 'landscape', 3, 1.6, 0.9);

  // ---------- lobby ----------
  P.receptionDesk(L, 0, 7.6, 0);
  L.addSpot({ type: 'reception', anim: 'sitType', x: 0, z: 6.9, ry: 0, sit: true, dur: [10, 20], label: 'Answer phones', player: true });
  P.officeChair(L, 0, 6.9, 0, '#2a2a30');
  L.placeLoot('stapler', 0.7, 1.1, 8.7, 0.4, 1.0);
  const doors = P.elevator(L, -3, 12.82, Math.PI);
  const doors2 = P.elevator(L, 3, 12.82, Math.PI);
  void doors2;
  for (const x of [-7.5, 7.5]) {
    P.bench(L, x, 12.4, Math.PI, 2.0, '#8a3a2a', '#2a2a2a', { label: 'Wait patiently' });
    P.plant(L, x + (x < 0 ? -1.6 : 1.6), 12.3, 'palm', 1.0, '#c8c0b0');
  }
  P.rug(L, 0, 10.6, 6, 3, 0, '#2a3a5a', '#c8a050');
  P.wallArt(L, -9.82, 1.8, 9, Math.PI / 2, 'painting', 9, 1.4, 1.0);
  P.wallArt(L, 9.82, 1.8, 9, -Math.PI / 2, 'painting', 12, 1.4, 1.0);
  P.plant(L, -9.3, 4.6, 'spiky', 1.2);
  P.plant(L, 9.3, 4.6, 'monstera', 1.1, '#2a5a7a');
  L.setExit(-3, 12.0, Math.PI, {
    label: 'Elevator',
    onOpen: () => { for (const [i, d] of doors.entries()) { d.userData.open = true; d.userData.dir = i ? 1 : -1; } },
  });
  L.updaters.push((dt) => {
    for (const d of doors) if (d.userData.open) d.position.x += (d.userData.dir * 0.85 - d.position.x) * Math.min(1, dt * 2);
  });

  // ---------- server room ----------
  for (const z of [6.5, 9.2]) for (const x of [-16.6, -15.4, -14.2]) P.serverRack(L, x, z, 0);
  for (const x of [-16.6, -15.4, -14.2]) P.serverRack(L, x, 12.3, Math.PI);
  P.desk(L, -11.6, 11.8, Math.PI, { screen: 'cctv', divider: false, top: '#5a5e66' });
  L.placeLoot('harddrive', -11.15, 0.775, 11.85, 0.2);
  L.pointLight(-14, 2.6, 8.5, '#5a8aff', 6, 9, true, 6);
  // cable trays
  b.box(7.5, 0.06, 0.4, '#333', -14, 2.7, 7.85, { mat: 'metal' });

  // ---------- restroom (disguise booths) ----------
  P.restroomBooth(L, 12.0, 12.0, Math.PI, 'RESTROOM');
  P.restroomBooth(L, 14.0, 12.0, Math.PI, 'RESTROOM');
  P.counter(L, 17.6, 8.5, -Math.PI / 2, 2.4, { sink: 0, upper: false, cab: '#d8e0e4', door: '#e8f0f2' });
  b.box(0.04, 1.0, 2.2, '#c8e0f0', 17.95, 1.7, 8.5, { mat: 'gloss' });
  L.addSpot({ type: 'mirror', anim: 'admire', x: 16.9, z: 8.5, ry: Math.PI / 2, dur: [5, 9], label: 'Fix your hair' });

  // ---------- lights ----------
  for (const [x, z] of [[-14.5, -5.5], [-9.5, -5.5], [-4.5, -5.5], [-12, -11], [-4, 1.5], [6, -9], [8, 0], [14, -9], [14, -1], [0, 9], [14, 8.5]]) {
    L.lightPool(x, z, '#ffe2b0', 6.5, 0.13);
  }
  L.pointLight(6, 2.4, -9, '#ffdcb0', 5, 9, false);
  L.pointLight(14, 2.4, -9, '#ffc890', 5, 9, false);
  L.pointLight(0, 2.6, 9, '#fff0d8', 6, 12, false);

  // ---------- AI helpers ----------
  L.patrol = [[-12, -5.5], [-7, -5.5], [-2, -5.5], [-1, -11], [-12, -11], [-16.5, -1], [-1, 1], [6, -3.5], [6, -6.2], [6, -11.6], [14, -6.5], [14, -11.5], [15, 2], [4, 6], [0, 11], [-6, 9], [-13, 8], [13, 8]];
  L.wander = [
    { x0: -16, z0: -7, x1: -1, z1: -4 }, { x0: 3, z0: -4, x1: 16, z1: 3 }, { x0: -8, z0: 9, x1: 8, z1: 12 }, { x0: -16, z0: -12, x1: -2, z1: -10.5 },
  ];
  L.spawn.set(-6, 0, -5.4);
  L.sun = { color: '#ffe8c8', intensity: 1.6, pos: [8, 20, 6], hemi: ['#fff2dc', '#3a3020', 1.15], bg: '#151826', fog: null, exposure: 1.05 };
  L.finalize();
  return L;
}

function glassWall(L, x0, z0, x1, z1, doors) {
  const b = L.b;
  const horiz = Math.abs(z1 - z0) < 1e-3;
  const len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  let cur = 0;
  const segs = [];
  for (const d of doors) { segs.push([cur, d.at - d.w / 2]); cur = d.at + d.w / 2; }
  segs.push([cur, len]);
  const sx = Math.min(x0, x1), sz = Math.min(z0, z1);
  for (const [a, c] of segs) {
    const L2 = c - a, mid = (a + c) / 2;
    const px = horiz ? sx + mid : x0, pz = horiz ? z0 : sz + mid;
    const ry = horiz ? 0 : Math.PI / 2;
    const w = b.at(px, 0, pz, ry);
    w.box(L2, 2.7, 0.04, '#bcd8ec', 0, 1.45, 0, { mat: 'glass' });
    w.box(L2, 0.1, 0.12, '#3a3d45', 0, 0.05, 0, { mat: 'metal' });
    w.box(L2, 0.1, 0.12, '#3a3d45', 0, 2.85, 0, { mat: 'metal' });
    w.box(L2, 0.15, 0.05, '#e8e8e8', 0, 1.2, 0, {});
    const n = Math.max(1, Math.round(L2 / 1.4));
    for (let i = 0; i <= n; i++) w.box(0.06, 2.8, 0.1, '#3a3d45', -L2 / 2 + (L2 * i) / n, 1.45, 0, { mat: 'metal' });
    if (horiz) L.addCollider(sx + a, z0 - 0.08, sx + c, z0 + 0.08, 1.2, 'glass');
    else L.addCollider(x0 - 0.08, sz + a, x0 + 0.08, sz + c, 1.2, 'glass');
  }
  for (const d of doors) {
    const px = horiz ? sx + d.at : x0, pz = horiz ? z0 : sz + d.at;
    const w = b.at(px, 0, pz, horiz ? 0 : Math.PI / 2);
    w.box(d.w + 0.1, 0.1, 0.12, '#3a3d45', 0, 2.85, 0, { mat: 'metal' });
    (L.doorways || (L.doorways = [])).push({ x: px, z: pz, horiz, w: d.w });
  }
  void paintingTex;
}
