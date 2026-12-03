// LEVEL 3 - "Night at the Museum Gift Shop": cameras, lasers and a vault.
import * as THREE from 'three';
import { Level } from '../world/level.js';
import * as P from '../models/props.js';
import { tileTex, woodTex, wallTex, signTex, glowTex } from '../gfx/textures.js';
import { Builder } from '../gfx/builder.js';
import { buildCharacterMesh, randomAppearance } from '../models/character.js';
import { Animator } from '../actors/anim.js';
import { makeRng } from '../core/util.js';

export const museumDef = {
  id: 'museum', name: 'Art Attack', place: 'Grand Natural History Museum', theme: 'museum', seed: 37,
  time: 240, quota: 4, npcs: 18, detectives: 2, dark: false,
  desc: 'Cameras sweep, lasers blink, and the diamond sits in a restricted vault. Time it right.',
  lootPreview: ['diamond', 'mask', 'painting', 'crown'],
  build: buildMuseum,
};

const BONE = '#e6dcc4', BONE2 = '#d4c6a8';
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler();

function buildMuseum(game) {
  const L = new Level(game, museumDef);
  L.bounds = { x0: -20, z0: -14, x1: 20, z1: 14 };
  const b = L.b;
  L.restricted = [{ x0: -8, z0: -14, x1: 8, z1: -6 }];

  // ---------- floors ----------
  L.floor(-8, -6, 8, 6, tileTex('#ece6da', '#d6cfc0', 'marble', 2), 2.4);
  L.floor(-8, 6, 8, 14, tileTex('#e2dccf', '#a89880', 'lobbym', 3), 3);
  L.floor(-20, -14, -8, 2, tileTex('#d8c49a', '#c8b088', 'sand', 3), 2.4);
  L.floor(8, -14, 20, 2, woodTex('#8a5a36', 'parq'), 2.4);
  L.floor(-8, -14, 8, -6, tileTex('#3a3d48', '#30333c', 'vault', 2), 2);
  L.floor(-20, 2, -8, 14, tileTex('#e8e2d4', '#3a3a3a', 'cafe', 6), 1.6);
  L.floor(8, 2, 20, 14, tileTex('#e8eef0', '#c8d4d8', 'shop', 4), 1.6);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#1a1c24' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; L.root.add(ground);

  // ---------- walls ----------
  const H = 4.0;
  const ext = { h: H, tex: wallTex('#e4dccb', 'mw'), color: '#e4dccb', t: 0.35, baseColor: '#6a5a4a', trimColor: '#c9a86a' };
  L.wall(-20, -14, 20, -14, { ...ext });
  L.wall(-20, 14, 20, 14, { ...ext, doors: [{ at: 20, w: 3.0, h: 3.0 }] });
  L.wall(-20, -14, -20, 14, { ...ext, windows: [{ at: 20, w: 2.4, y0: 1.0, y1: 3.0 }, { at: 25, w: 2.4, y0: 1.0, y1: 3.0 }] });
  L.wall(20, -14, 20, 14, { ...ext });
  const inner = { h: H, tex: wallTex('#ece4d2', 'mwi'), color: '#ece4d2', t: 0.25, baseColor: '#6a5a4a', trimColor: '#c9a86a' };
  const egypt = { ...inner, tex: wallTex('#c8a878', 'egw', '#a8885a'), color: '#c8a878' };
  const art = { ...inner, tex: wallTex('#5a2a32', 'artw'), color: '#5a2a32' };
  L.wall(-8, -14, -8, 6, { ...egypt, doors: [{ at: 12, w: 3.0, h: 3.0 }] });
  L.wall(-8, 6, -8, 14, { ...inner, doors: [{ at: 4, w: 2.2 }] });
  L.wall(8, -14, 8, 6, { ...art, doors: [{ at: 12, w: 3.0, h: 3.0 }] });
  L.wall(8, 6, 8, 14, { ...inner, doors: [{ at: 4, w: 2.2 }] });
  L.wall(-20, 2, -8, 2, { ...egypt, doors: [{ at: 6, w: 2.4 }] });
  L.wall(8, 2, 20, 2, { ...art, doors: [{ at: 6, w: 2.4 }] });
  L.wall(-8, -6, 8, -6, { ...inner, tex: wallTex('#5a5e6a', 'vw'), color: '#5a5e6a', doors: [{ at: 8, w: 2.0, h: 2.6 }] });
  L.wall(-8, 6, 8, 6, { ...inner, doors: [{ at: 8, w: 6.0, h: 3.2 }] });

  // ================= GRAND HALL: dinosaur =================
  // platform
  b.rbox(7.4, 0.36, 3.4, 0.08, '#8a7a6a', 0, 0.18, -0.4, {});
  b.box(7.6, 0.06, 3.6, '#c9a86a', 0, 0.37, -0.4, { mat: 'gold' });
  b.box(7.0, 0.02, 3.0, '#d8c8a8', 0, 0.39, -0.4, { noise: 0.15 });
  for (let i = 0; i < 18; i++) b.dode(0.08 + Math.random() * 0.12, '#a8987a', -3.2 + Math.random() * 6.4, 0.42, -1.6 + Math.random() * 2.4, { mat: 'flat', sy: 0.5 });
  L.addCollider(-3.7, -2.1, 3.7, 1.3, 0.4);
  dinosaur(L, 0, 0.4, -0.4);
  P.stanchions(L, [[-4.4, -2.9], [4.4, -2.9], [4.4, 2.1], [-4.4, 2.1], [-4.4, -2.9]], '#a01828');
  // plaque + admire spots around the dino
  plaque(L, 0, 2.5, Math.PI, 'TYRANNO-WHAT?');
  for (const [x, z, ry] of [[-2.2, 2.75, Math.PI], [2.2, 2.75, Math.PI], [5.2, -0.4, -Math.PI / 2], [-5.2, -0.4, Math.PI / 2], [-2.0, -3.6, 0], [2.0, -3.6, 0]]) {
    L.addSpot({ type: 'dino', anim: Math.random() < 0.5 ? 'admire' : 'point', x, z, ry, dur: [6, 12], label: 'Admire the dinosaur' });
  }
  // columns
  for (const x of [-6.6, 6.6]) for (const z of [-4.4, 0.2, 4.6]) column(L, x, z, H);
  // crown display
  displayCase(L, -4.6, 4.2, 0.8, 1.05, 0.55, true);
  L.placeLoot('crown', -4.6, 1.06, 4.2, 0.3, 1.0);
  L.addSpot({ type: 'case', anim: 'admire', x: -4.6, z: 3.2, ry: Math.PI, dur: [5, 10], label: 'Admire the crown' });
  displayCase(L, 4.6, 4.2, 0.8, 1.05, 0.55, true);
  meteorite(L, 4.6, 1.06, 4.2);
  L.addSpot({ type: 'case', anim: 'inspect', x: 4.6, z: 3.2, ry: Math.PI, dur: [5, 10], label: 'Examine the meteorite' });
  P.bench(L, -2.4, 4.5, Math.PI, 1.8, '#6a4a3a', '#3a3a3a', { label: 'Rest your feet' });
  P.bench(L, 2.4, 4.5, Math.PI, 1.8, '#6a4a3a', '#3a3a3a', { label: 'Rest your feet' });
  banner(L, -7.86, 2.9, -0.5 - 3.4, Math.PI / 2, 'ANCIENT EGYPT', '#c8a040', '#2a1a0a');
  banner(L, 7.86, 2.9, -0.5 - 3.4, -Math.PI / 2, 'FINE ART', '#7a1a2a', '#f0e0c0');
  banner(L, 0, 3.62, 5.86, Math.PI, 'DINOSAURS!', '#2a5a3a', '#f8f0d0', 2.6, 0.62);
  P.plant(L, -7.3, 5.4, 'palm', 1.2, '#c8b898');
  P.plant(L, 7.3, 5.4, 'palm', 1.2, '#c8b898');

  // ================= VAULT (restricted) =================
  // pedestal + glass dome with the diamond
  const vb = b.at(0, 0, -11.2);
  vb.cyl(0.55, 0.7, 0.2, '#2a2a30', 0, 0.1, 0, { seg: 24 });
  vb.cyl(0.35, 0.42, 0.9, '#3a3a44', 0, 0.65, 0, { seg: 24 });
  vb.cyl(0.46, 0.46, 0.08, '#c9a040', 0, 1.12, 0, { seg: 24, mat: 'gold' });
  vb.sph(0.42, '#d0f0ff', 0, 1.16, 0, { tl: Math.PI / 2, mat: 'glass', ws: 24, hs: 12 });
  L.addCollider(-0.55, -11.75, 0.55, -10.65, 1.2);
  L.placeLoot('diamond', 0, 1.16, -11.2, 0, 1.15);
  L.pointLight(0, 3.2, -11.2, '#bfe8ff', 6, 7, true, 4);
  // lasers in front of the pedestal (blinking - time your move!)
  laser(L, -2.6, -9.0, 2.6, -9.0, { period: 3.6, duty: 0.55, phase: 0 });
  laser(L, -2.6, -12.8, -2.6, -9.0, { period: 3.6, duty: 1, phase: 0, heights: [0.5, 1.0] });
  laser(L, 2.6, -12.8, 2.6, -9.0, { period: 3.6, duty: 1, phase: 0, heights: [0.5, 1.0] });
  laser(L, -2.6, -12.8, 2.6, -12.8, { period: 3.6, duty: 1, phase: 0, heights: [0.5, 1.0] });
  // gold bars, safety deposit wall, hazard tape
  for (let i = 0; i < 3; i++) goldStack(L, -6.4 + i * 0.9, -13.4);
  for (let i = 0; i < 3; i++) goldStack(L, 4.6 + i * 0.9, -13.4);
  depositWall(L, -7.82, -10, Math.PI / 2);
  depositWall(L, 7.82, -10, -Math.PI / 2);
  hazardTape(L, -1.2, -6.3, 2.4);
  securityCam(L, -7.5, -13.5, 0.785, 0.55, { range: 7.5, speed: 0.55 });
  securityCam(L, 7.5, -13.5, -0.785, 0.55, { range: 7.5, speed: 0.55, phase: Math.PI });
  L.texMat('staff_sign', signTex('STAFF ONLY', '#a01818', '#ffffff', 256, 64));
  b.plane(1.3, 0.32, '#ffffff', 0, 2.95, -5.86, { mat: 'staff_sign' });

  // ================= EGYPT GALLERY =================
  sarcophagus(L, -14, -8.4, 0);
  L.addSpot({ type: 'egypt', anim: 'admire', x: -14, z: -6.2, ry: Math.PI, dur: [6, 12], label: 'Admire the sarcophagus' });
  L.addSpot({ type: 'egypt', anim: 'point', x: -11.9, z: -8.4, ry: -Math.PI / 2, dur: [5, 10], label: 'Point at the mummy' });
  pharaoh(L, -18.6, -12.4, Math.PI / 4);
  pharaoh(L, -9.4, -12.4, -Math.PI / 4);
  obelisk(L, -14, -1.0);
  displayCase(L, -17.8, -5.2, 0.8, 1.0, 0.6, true);
  L.placeLoot('mask', -17.8, 1.01, -5.2, Math.PI / 2, 1.0);
  L.addSpot({ type: 'case', anim: 'admire', x: -16.8, z: -5.2, ry: -Math.PI / 2, dur: [5, 10], label: 'Stare at the mask' });
  pedestal(L, -10.2, -3.2, 0.7, 0.9, '#8a6a4a');
  L.placeLoot('vase', -10.2, 0.9, -3.2, 0, 1.0);
  pedestal(L, -18.4, 0.6, 0.7, 0.9, '#8a6a4a');
  L.placeLoot('idol', -18.4, 0.9, 0.6, Math.PI / 2, 1.0);
  for (const [x, z] of [[-19.8, -9.0], [-19.8, -2.8]]) hieroglyphPanel(L, x, z, Math.PI / 2);
  hieroglyphPanel(L, -14, -13.81, 0, 3.2);
  P.plant(L, -19.3, -13.3, 'palm', 1.3, '#a87a4a');
  P.plant(L, -8.8, 1.3, 'palm', 1.2, '#a87a4a');
  P.bench(L, -14, -3.6, 0, 2.0, '#8a6a4a', '#3a3a3a', { label: 'Sit and ponder' });
  statue(L, -11.0, 0.9, Math.PI, 'facepalm', 'THE REGRET', 101);
  securityCam(L, -19.5, 1.5, Math.PI * 0.75, 0.35, { range: 8, speed: 0.45 });

  // ================= FINE ART GALLERY =================
  for (const [i, x] of [9.8, 12.4, 15.6, 18.2].entries()) P.wallArt(L, x, 2.0, -13.8, 0, 'painting', 40 + i, 1.4 + (i % 2) * 0.3, 1.0 + (i % 3) * 0.2, '#c9a040');
  for (const [i, z] of [-11.5, -8.0, -4.5, -1.0].entries()) P.wallArt(L, 19.8, 2.0, z, -Math.PI / 2, ['landscape', 'portrait', 'painting', 'landscape'][i], 50 + i, 1.6, 1.1, '#c9a040');
  // free-standing partition walls with art on both sides
  for (const z of [-6.0]) {
    const pw = b.at(12.6, 0, z);
    pw.box(4.0, 3.0, 0.24, '#e8e0d0', 0, 1.5, 0);
    pw.box(4.1, 0.1, 0.3, '#c9a86a', 0, 3.02, 0);
    pw.box(4.1, 0.12, 0.3, '#5a4a3a', 0, 0.06, 0);
    L.addCollider(10.6, z - 0.14, 14.6, z + 0.14, 3.0);
    P.wallArt(L, 11.6, 1.7, z + 0.13, 0, 'landscape', 61, 1.2, 0.9, '#3a2614');
    P.wallArt(L, 13.6, 1.7, z + 0.13, 0, 'portrait', 62, 0.8, 1.1, '#c9a040');
    P.wallArt(L, 12.6, 1.7, z - 0.13, Math.PI, 'painting', 63, 1.8, 1.2, '#c9a040');
  }
  // the masterpiece on an easel behind a laser
  easel(L, 14.0, -12.6, 0);
  L.placeLoot('painting', 14.0, 0.72, -12.5, 0, 1.0);
  laser(L, 12.0, -11.0, 16.0, -11.0, { period: 4.2, duty: 0.6, phase: 1.5 });
  P.stanchions(L, [[12.0, -11.0], [12.0, -13.4]]);
  P.stanchions(L, [[16.0, -11.0], [16.0, -13.4]]);
  plaque(L, 14.0, -10.6, Math.PI, 'PORTRAIT OF A DUCK');
  for (const [x, z, ry] of [[11.2, -8.8, Math.PI], [16.8, -8.8, Math.PI], [12.6, -4.9, 0], [17.5, -3.0, -Math.PI / 2], [17.5, -6.5, -Math.PI / 2], [12.6, -7.1, Math.PI]]) {
    L.addSpot({ type: 'art', anim: 'admire', x, z, ry, dur: [6, 12], label: 'Appreciate art' });
  }
  P.bench(L, 14, -2.4, Math.PI, 2.0, '#3a2a2a', '#c9a040', { label: 'Contemplate' });
  statue(L, 10.0, 0.6, Math.PI * 0.75, 'cheer', 'VICTORY (FOR NOW)', 202, 'bronze');
  statue(L, 18.6, 0.6, -Math.PI * 0.75, 'shrug', 'THE SHRUGGER', 303);
  securityCam(L, 19.5, -13.5, -Math.PI / 4, 0.4, { range: 9, speed: 0.4 });

  // ================= CAFE =================
  P.counter(L, -19.55, 7.0, Math.PI / 2, 4.2, { sink: 0.6 });
  P.coffeeMachine(L, -19.5, 5.6, Math.PI / 2);
  P.microwave(L, -19.55, 8.4, Math.PI / 2);
  L.addSpot({ type: 'coffee', anim: 'drink', x: -18.7, z: 5.6, ry: -Math.PI / 2, dur: [6, 12], label: 'Grab a latte' });
  L.addSpot({ type: 'counter', anim: 'counter', x: -18.75, z: 7.6, ry: -Math.PI / 2, dur: [6, 12], label: 'Make a sandwich' });
  for (const [x, z] of [[-14.5, 5.4], [-11.4, 5.4], [-14.5, 9.4], [-11.4, 9.4], [-16.8, 12.2]]) cafeTable(L, x, z);
  P.vendingMachine(L, -9.0, 13.3, Math.PI);
  P.plant(L, -8.8, 2.8, 'monstera', 1.1, '#e8e2d6');
  P.wallArt(L, -14, 2.2, 13.8, Math.PI, 'poster', 3, 0.9, 1.2);
  L.texMat('cafe_sign', signTex('JURASSIC JAVA', '#2a4a3a', '#f0e0c0', 384, 80, 'bold 40px "Lilita One", sans-serif'));
  b.plane(2.4, 0.5, '#ffffff', -19.8, 2.6, 7.0, { mat: 'cafe_sign', ry: Math.PI / 2 });

  // ================= GIFT SHOP & RESTROOMS =================
  P.restroomBooth(L, 18.8, 7.0, -Math.PI / 2, 'RESTROOM');
  P.restroomBooth(L, 18.8, 9.4, -Math.PI / 2, 'RESTROOM');
  for (const z of [4.4, 10.4]) giftShelf(L, 13.0, z, 0);
  P.counter(L, 10.6, 12.8, Math.PI, 2.4, { upper: false });
  register(L, 10.4, 12.75);
  L.addSpot({ type: 'shop', anim: 'counter', x: 10.6, z: 12.0, ry: 0, dur: [8, 14], label: 'Ring up a sale', player: true });
  L.addSpot({ type: 'shop', anim: 'read', x: 13.0, z: 5.3, ry: Math.PI, dur: [6, 12], label: 'Browse souvenirs' });
  L.addSpot({ type: 'shop', anim: 'inspect', x: 13.0, z: 9.75, ry: 0, dur: [6, 12], label: 'Browse souvenirs' });
  L.addSpot({ type: 'shop', anim: 'phone', x: 15.4, z: 8.0, ry: Math.PI / 2, dur: [6, 12], label: 'Take a selfie' });
  plush(L, 16.4, 3.0);
  L.texMat('shop_sign', signTex('GIFT SHOP', '#3a2a5a', '#ffd870', 256, 64));
  b.plane(1.6, 0.4, '#ffffff', 10.5, 2.9, 2.14, { mat: 'shop_sign' });

  // ================= LOBBY =================
  const td = b.at(-4.2, 0, 9.6, 0);
  td.rbox(3.0, 1.05, 0.7, 0.05, '#6a4a32', 0, 0.525, 0);
  td.box(3.1, 0.05, 0.8, '#e8e0d0', 0, 1.07, 0);
  td.box(2.6, 0.5, 0.02, '#c9a86a', 0, 0.6, 0.36, { mat: 'gold' });
  td.box(0.4, 0.3, 0.05, '#1a1a1a', -0.8, 1.25, -0.1, {});
  td.box(0.36, 0.26, 0.01, '#3a8ac8', -0.8, 1.25, -0.07, { mat: 'glow' });
  td.box(0.3, 0.1, 0.2, '#e8e8e8', 0.6, 1.14, 0, {});
  L.addCollider(-5.75, 9.2, -2.65, 10.0, 1.1);
  P.officeChair(L, -4.6, 8.85, 0, '#2a2a30');
  L.addSpot({ type: 'tickets', anim: 'sitType', x: -4.6, z: 8.85, ry: 0, sit: true, dur: [10, 20], label: 'Sell tickets' });
  P.stanchions(L, [[-1.6, 10.6], [-1.6, 12.6]], '#a01828');
  P.stanchions(L, [[-0.4, 10.6], [-0.4, 12.6]], '#a01828');
  revolvingDoor(L, 0, 13.6);
  L.setExit(0, 12.6, Math.PI, { label: 'Revolving door' });
  for (const x of [-6.8, 6.8]) { P.plant(L, x, 13.2, 'palm', 1.3, '#c8b898'); }
  P.bench(L, 4.6, 12.9, Math.PI, 2.0, '#6a4a3a', '#3a3a3a', { label: 'Wait for a friend' });
  mapBoard(L, 4.6, 9.0, 0);
  L.addSpot({ type: 'map', anim: 'point', x: 4.6, z: 9.8, ry: Math.PI, dur: [5, 9], label: 'Read the map' });
  donationBox(L, 1.8, 7.0);
  banner(L, -7.86, 2.9, 12.4, Math.PI / 2, 'WELCOME', '#2a3a6a', '#f0e0c0');

  // ---------- skylights & light ----------
  for (const [x, z] of [[0, -0.4], [-14, -6], [14, -6], [-14, 8], [14, 8], [0, 10], [0, -10]]) L.lightPool(x, z, '#fff2d8', 7, 0.1);
  L.pointLight(0, 3.6, -0.4, '#fff4e0', 8, 12, false);
  L.pointLight(-14, 3.4, -6, '#ffd8a0', 6, 11, false);
  L.pointLight(14, 3.4, -6, '#ffe8d0', 6, 11, false);
  // gallery spotlights on paintings (just glow pools on the wall)
  for (const x of [9.8, 12.4, 15.6, 18.2]) wallGlow(L, x, 2.4, -13.75, 0);

  // ---------- AI helpers ----------
  L.patrol = [[0, 3.2], [-5.5, -2], [5.5, -2], [0, -4.8], [0, -7.5], [-5, -9.5], [5, -9.5], [-11, -1], [-16, -4], [-16, -11], [-11, -11], [11, -1], [17, -4], [17, -10], [11, -10], [-14, 4], [-11, 11], [12, 8], [16, 12], [3, 9], [-3, 12]];
  L.wander = [
    { x0: -6, z0: -4, x1: 6, z1: 4 }, { x0: -18, z0: -12, x1: -10, z1: 0 }, { x0: 10, z0: -10, x1: 18, z1: 0 }, { x0: -18, z0: 4, x1: -10, z1: 12 }, { x0: 10, z0: 4, x1: 17, z1: 12 }, { x0: -6, z0: 7, x1: 6, z1: 12 },
  ];
  L.spawn.set(2.6, 0, 8.6);
  L.sun = { color: '#fff0dc', intensity: 1.5, pos: [6, 20, 9], hemi: ['#fff4e4', '#3a3228', 1.2], bg: '#1a1c24', fog: null, exposure: 1.05, grade: [1.02, 1.0, 0.96] };
  L.finalize();
  return L;
}

// ================================================================== helpers
function boneBetween(p, a, c, r, color = BONE, mat) {
  _v.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = _v.length();
  _q.setFromUnitVectors(_up, _v.normalize());
  _e.setFromQuaternion(_q, 'XYZ');
  p.cap(r, Math.max(0.01, len - r * 2), color, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, { rx: _e.x, ry: _e.y, rz: _e.z, rs: 8, cs: 2, mat });
  p.sph(r * 1.35, BONE2, a[0], a[1], a[2], { ws: 8, hs: 6 });
}

function dinosaur(L, x, y, z) {
  const p = L.b.at(x, y, z);
  // spine curve: skull -> neck -> back -> tail
  const spine = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const sx = 2.4 - t * 6.0;
    const sy = t < 0.2 ? 2.7 - t * 1.0 + Math.sin(t * 15) * 0.15 : 2.55 - Math.pow(Math.max(0, t - 0.35), 1.4) * 2.6;
    spine.push([sx, sy, Math.sin(t * 5) * 0.12 * t]);
  }
  for (let i = 0; i < spine.length; i++) {
    const [sx, sy, sz] = spine[i];
    const r = 0.11 * (1 - i / spine.length * 0.75);
    p.cyl(r, r, r * 1.3, BONE, sx, sy, sz, { rz: Math.PI / 2 - 0.25, seg: 8 });
    p.box(0.03, r * 2.4, r * 0.8, BONE2, sx, sy + r * 1.6, sz, { rz: 0.2 });
    if (i < spine.length - 1) boneBetween(p, spine[i], spine[i + 1], r * 0.45, BONE2);
  }
  // skull
  const s = p.at(3.0, 2.85, 0, 0, 0, -0.15);
  s.rbox(1.05, 0.5, 0.48, 0.12, BONE, 0, 0, 0);
  s.rbox(0.6, 0.38, 0.4, 0.1, BONE, 0.45, -0.05, 0, {});
  s.sph(0.11, '#2a2420', -0.12, 0.08, 0.2, { ws: 10, hs: 8 });
  s.sph(0.11, '#2a2420', -0.12, 0.08, -0.2, { ws: 10, hs: 8 });
  s.sph(0.05, '#2a2420', 0.72, 0.06, 0.12, {});
  s.sph(0.05, '#2a2420', 0.72, 0.06, -0.12, {});
  s.box(0.5, 0.08, 0.02, '#2a2420', 0.15, -0.06, 0.24, {});
  // jaw (open, roaring)
  const j = s.at(-0.35, -0.22, 0, 0, 0, -0.35);
  j.rbox(1.1, 0.16, 0.38, 0.06, BONE2, 0.5, -0.05, 0);
  for (let i = 0; i < 9; i++) {
    for (const zz of [-0.15, 0.15]) {
      j.cone(0.028, 0.12, '#f4eee0', 0.15 + i * 0.1, 0.07, zz, { seg: 5 });
      s.cone(0.03, 0.13, '#f4eee0', -0.15 + i * 0.1, -0.3, zz, { rx: Math.PI, seg: 5 });
    }
  }
  // ribs hanging from the back
  for (let i = 0; i < 8; i++) {
    const t = 0.2 + i * 0.04;
    const idx = Math.floor(t * 30);
    const [sx, sy] = spine[idx];
    const rr = 0.55 - Math.abs(i - 3) * 0.05;
    p.tor(rr, 0.03, BONE, sx, sy - rr * 0.9, 0, { ry: Math.PI / 2, rz: -0.2 * Math.PI, arc: Math.PI * 1.4, ts: 18, rs: 4, sx: 0.85 });
  }
  // sternum
  boneBetween(p, [1.3, 1.45, 0], [-0.2, 1.6, 0], 0.04, BONE2);
  // hind legs
  for (const side of [-1, 1]) {
    const zz = side * 0.42;
    const hip = [-0.4, 2.3, zz], knee = [0.3, 1.35, zz * 1.1], ankle = [-0.35, 0.55, zz * 1.1], foot = [0.15, 0.08, zz * 1.15];
    p.sph(0.22, BONE, hip[0], hip[1], zz * 0.8, { sx: 1.6, sy: 0.9 });
    boneBetween(p, hip, knee, 0.1);
    boneBetween(p, knee, ankle, 0.08);
    boneBetween(p, ankle, foot, 0.06);
    for (const a of [-0.35, 0, 0.35]) {
      const tip = [foot[0] + Math.cos(a) * 0.42, 0.04, foot[2] + Math.sin(a) * 0.3];
      boneBetween(p, foot, tip, 0.035);
      p.cone(0.035, 0.1, '#c8b898', tip[0] + 0.05, 0.04, tip[2], { rz: -Math.PI / 2, seg: 5 });
    }
    // tiny arms (ha!)
    const sh = [1.5, 2.15, side * 0.3], el = [1.85, 1.85, side * 0.33], hd = [2.1, 1.95, side * 0.3];
    boneBetween(p, sh, el, 0.04);
    boneBetween(p, el, hd, 0.035);
    for (const a of [-0.3, 0.3]) p.cone(0.02, 0.1, BONE2, hd[0] + 0.05, hd[1] + a * 0.1, hd[2], { rz: -Math.PI / 2, seg: 4 });
  }
  // steel support rods
  for (const sx of [1.2, -1.4]) {
    p.cyl(0.025, 0.025, 2.1, '#4a4a52', sx, 1.05, 0, { mat: 'metal', seg: 8 });
    p.cyl(0.12, 0.12, 0.03, '#4a4a52', sx, 0.02, 0, { mat: 'metal', seg: 12 });
  }
}

function column(L, x, z, H) {
  const p = L.b.at(x, 0, z);
  p.box(0.9, 0.2, 0.9, '#d8d0c0', 0, 0.1, 0);
  p.cyl(0.38, 0.42, 0.16, '#e4dccb', 0, 0.28, 0, { seg: 20 });
  p.tor(0.37, 0.05, '#e4dccb', 0, 0.38, 0, { rx: Math.PI / 2, ts: 24, rs: 6 });
  p.cyl(0.32, 0.35, H - 0.95, '#efe8da', 0, 0.4 + (H - 0.95) / 2, 0, { seg: 20 });
  // flutes
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.box(0.04, H - 1.05, 0.03, '#d8d0bf', Math.cos(a) * 0.335, 0.4 + (H - 0.95) / 2, Math.sin(a) * 0.335, { ry: -a });
  }
  p.tor(0.34, 0.05, '#e4dccb', 0, H - 0.52, 0, { rx: Math.PI / 2, ts: 24, rs: 6 });
  p.cyl(0.48, 0.36, 0.25, '#e4dccb', 0, H - 0.36, 0, { seg: 20 });
  p.box(1.0, 0.18, 1.0, '#d8d0c0', 0, H - 0.14, 0);
  for (const s of [-1, 1]) p.cyl(0.08, 0.08, 1.0, '#e4dccb', s * 0.46, H - 0.32, 0, { rx: Math.PI / 2, seg: 10 });
  L.addCollider(x - 0.45, z - 0.45, x + 0.45, z + 0.45, H);
}

function displayCase(L, x, z, w, h, gh, gold = false) {
  const p = L.b.at(x, 0, z);
  p.rbox(w, h - 0.05, w, 0.03, '#2a2a32', 0, (h - 0.05) / 2, 0);
  p.box(w + 0.06, 0.05, w + 0.06, gold ? '#c9a040' : '#5a5a62', 0, h - 0.025, 0, { mat: gold ? 'gold' : 'metal' });
  p.box(w - 0.1, 0.02, w - 0.1, '#7a1a2a', 0, h + 0.005, 0);
  p.box(w - 0.04, gh, w - 0.04, '#d0f0ff', 0, h + gh / 2, 0, { mat: 'glass' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.025, gh, 0.025, '#c9a040', sx * (w / 2 - 0.02), h + gh / 2, sz * (w / 2 - 0.02), { mat: 'gold' });
  p.box(w, 0.025, w, '#c9a040', 0, h + gh, 0, { mat: 'gold' });
  p.box(0.3, 0.1, 0.01, '#c9a040', 0, h * 0.7, w / 2 + 0.005, { mat: 'gold' });
  L.addCollider(x - w / 2, z - w / 2, x + w / 2, z + w / 2, 1.2);
}

function pedestal(L, x, z, w, h, color) {
  const p = L.b.at(x, 0, z);
  p.box(w + 0.1, 0.08, w + 0.1, '#3a3a3a', 0, 0.04, 0);
  p.box(w, h - 0.14, w, color, 0, (h - 0.14) / 2 + 0.08, 0, { noise: 0.1 });
  p.box(w + 0.08, 0.06, w + 0.08, '#3a3a3a', 0, h - 0.03, 0);
  L.addCollider(x - w / 2, z - w / 2, x + w / 2, z + w / 2, h);
}

function meteorite(L, x, y, z) {
  const p = L.b.at(x, y, z);
  p.cyl(0.12, 0.15, 0.05, '#2a2a2a', 0, 0.025, 0, { seg: 12 });
  p.dode(0.17, '#4a4440', 0, 0.2, 0, { mat: 'flat', sy: 0.85 });
  p.dode(0.1, '#6a5a50', 0.08, 0.27, 0.05, { mat: 'flat' });
  for (let i = 0; i < 6; i++) p.oct(0.02, '#8ad0ff', (Math.random() - 0.5) * 0.25, 0.15 + Math.random() * 0.15, (Math.random() - 0.5) * 0.25, { mat: 'glow' });
}

function plaque(L, x, z, ry, text) {
  const p = L.b.at(x, 0, z, ry);
  p.cyl(0.03, 0.03, 0.9, '#3a3a3a', 0, 0.45, 0, { mat: 'metal', seg: 8 });
  p.cyl(0.15, 0.17, 0.03, '#3a3a3a', 0, 0.015, 0, { mat: 'metal', seg: 12 });
  const key = 'plq_' + text;
  L.texMat(key, signTex(text, '#2a241c', '#e8d8a8', 256, 96, 'bold 24px "Lilita One", sans-serif'));
  const q = p.at(0, 0.98, 0, 0, -0.6);
  q.box(0.62, 0.26, 0.03, '#c9a040', 0, 0, 0, { mat: 'gold' });
  q.plane(0.56, 0.21, '#ffffff', 0, 0, 0.017, { mat: key });
  L.addCollider(x - 0.12, z - 0.12, x + 0.12, z + 0.12, 1.0);
}

function banner(L, x, y, z, ry, text, bg, fg, w = 1.6, h = 1.0) {
  const key = 'ban_' + text;
  L.texMat(key, signTex(text, bg, fg, 512, 128, 'bold 60px "Lilita One", sans-serif'));
  const p = L.b.at(x, y, z, ry);
  p.box(w + 0.24, 0.05, 0.05, '#c9a040', 0, h / 2 + 0.03, 0.07, { mat: 'gold' });
  for (const s of [-1, 1]) p.sph(0.045, '#c9a040', s * (w / 2 + 0.12), h / 2 + 0.03, 0.07, { mat: 'gold' });
  p.box(w, h, 0.012, bg, 0, 0, 0.05);
  p.plane(w * 0.96, w * 0.24, '#ffffff', 0, h > 0.7 ? h * 0.12 : 0, 0.058, { mat: key });
  if (h > 0.7) {
    p.box(w * 0.8, 0.025, 0.014, fg, 0, -h * 0.22, 0.057);
    for (const s of [-1, 1]) p.cone(w * 0.25, 0.25, bg, s * w * 0.25, -h / 2 - 0.12, 0.05, { rz: Math.PI, seg: 3, sz: 0.03, ry: 0 });
  }
}

function laser(L, x0, z0, x1, z1, o = {}) {
  const b = L.b;
  for (const [x, z] of [[x0, z0], [x1, z1]]) {
    b.cyl(0.06, 0.08, 1.4, '#2a2a30', x, 0.7, z, { seg: 10, mat: 'metal' });
    b.cyl(0.09, 0.09, 0.04, '#2a2a30', x, 0.02, z, { seg: 10, mat: 'metal' });
    b.sph(0.05, '#ff3030', x, 1.42, z, { mat: 'glow' });
    L.addCollider(x - 0.08, z - 0.08, x + 0.08, z + 0.08, 1.4);
  }
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.Group();
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  const core = new THREE.MeshBasicMaterial({ color: '#ff4040', toneMapped: false });
  const halo = new THREE.MeshBasicMaterial({ color: '#ff2020', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const h of o.heights || [0.35, 0.75, 1.15]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, len, 6), core);
    c.rotation.x = Math.PI / 2; c.position.y = h;
    const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 8, 1, true), halo);
    hh.rotation.x = Math.PI / 2; hh.position.y = h;
    g.add(c, hh);
  }
  L.root.add(g);
  L.lasers.push({ x0, z0, x1, z1, period: o.period || 4, duty: o.duty ?? 0.6, phase: o.phase || 0, mesh: g, t: 0 });
}

function securityCam(L, x, z, yaw0, sweep, o = {}) {
  const pivot = new THREE.Group();
  pivot.position.set(x, 0, z);
  const hb = new Builder();
  hb.rbox(0.2, 0.17, 0.38, 0.04, '#ecebe6', 0, 3.25, 0.16);
  hb.box(0.26, 0.02, 0.46, '#d8d8d4', 0, 3.35, 0.18);
  hb.cyl(0.07, 0.07, 0.05, '#1a1a1a', 0, 3.25, 0.36, { rx: Math.PI / 2, seg: 14 });
  hb.cyl(0.045, 0.045, 0.01, '#3a5aa0', 0, 3.25, 0.39, { rx: Math.PI / 2, seg: 14, mat: 'gloss' });
  hb.sph(0.022, '#ff2020', 0.07, 3.3, 0.34, { mat: 'glow' });
  hb.cyl(0.03, 0.03, 0.2, '#888', 0, 3.42, 0, { mat: 'metal', seg: 8 });
  const head = hb.build(L.mats);
  pivot.add(head);
  const range = o.range || 8, fov = o.fov || 0.42;
  const fanMat = new THREE.MeshBasicMaterial({ color: 0xfff0a0, map: glowTex(), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
  const cone = new THREE.Mesh(new THREE.CircleGeometry(range, 28, -Math.PI / 2 - fov, fov * 2), fanMat);
  cone.rotation.x = -Math.PI / 2; cone.position.y = 0.03;
  cone.scale.setScalar(1);
  pivot.add(cone);
  // a faint 3D view cone from the lens
  const vol = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(fov) * 3.2, 3.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  vol.position.set(0, 3.25 - Math.sin(0.65) * 1.8, 0.4 + Math.cos(0.65) * 1.8);
  vol.rotation.x = 0.65 - Math.PI / 2;
  pivot.add(vol);
  L.root.add(pivot);
  // wall bracket
  L.b.box(0.08, 0.08, 0.3, '#888', x, 3.5, z, { mat: 'metal' });
  L.cameras.push({ x, z, yaw0, sweep, speed: o.speed || 0.5, phase: o.phase || 0, range, fov, pivot, cone, t: 0 });
}

function goldStack(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.box(0.8, 0.3, 0.5, '#3a3a40', 0, 0.15, 0, { mat: 'metal' });
  for (let l = 0; l < 3; l++) for (let i = 0; i < 4 - l; i++) for (let k = 0; k < 2; k++) {
    p.box(0.16, 0.07, 0.2, '#e8b83a', -0.27 + i * 0.18 + l * 0.09, 0.335 + l * 0.07, -0.11 + k * 0.22, { mat: 'gold' });
  }
  L.addCollider(x - 0.4, z - 0.25, x + 0.4, z + 0.25, 0.6);
}

function depositWall(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.box(5.0, 2.8, 0.2, '#6a6e78', 0, 1.4, 0.1, { mat: 'metal' });
  for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) {
    p.box(0.44, 0.4, 0.03, '#9a9ea8', -2.25 + i * 0.5, 0.35 + k * 0.45, 0.21, { mat: 'metal' });
    p.cyl(0.025, 0.025, 0.03, '#e8b83a', -2.12 + i * 0.5, 0.35 + k * 0.45, 0.235, { rx: Math.PI / 2, mat: 'gold', seg: 8 });
  }
  const [wx, wz] = P.toWorld(x, z, ry, 0, 0.12);
  L.rectCollider(wx, wz, 5.0, 0.25, ry, 2.8);
}

function hazardTape(L, x, z, len) {
  const p = L.b.at(x, 0, z);
  const n = Math.round(len / 0.2);
  for (let i = 0; i < n; i++) p.box(0.2, 0.004, 0.16, i % 2 ? '#1a1a1a' : '#f0c020', i * 0.2 + 0.1, 0.006, 0, { ry: 0 });
}

function sarcophagus(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.box(2.6, 0.35, 1.2, '#8a7a5a', 0, 0.175, 0);
  p.box(2.7, 0.05, 1.3, '#c9a040', 0, 0.36, 0, { mat: 'gold' });
  // coffin body (tapered) lying along x
  const pts = [[0, 0], [0.42, 0], [0.48, 0.3], [0.44, 0.9], [0.36, 1.4], [0.4, 1.7], [0.38, 1.95], [0.2, 2.1], [0, 2.12]];
  p.lathe(pts, '#2a4a8a', -1.05, 0.62, 0, { rz: -Math.PI / 2, seg: 16, sz: 0.7, mat: 'gloss' });
  // gold bands and face
  for (let i = 0; i < 6; i++) p.cyl(0.47 - Math.abs(i - 1.5) * 0.02, 0.47 - Math.abs(i - 1.5) * 0.02, 0.06, '#e8b83a', -0.8 + i * 0.3, 0.62, 0, { rz: Math.PI / 2, mat: 'gold', seg: 16, sz: 0.72 });
  p.sph(0.3, '#e8b83a', 0.72, 0.7, 0, { sx: 0.8, sy: 1.0, sz: 0.85, mat: 'gold' });
  p.sph(0.04, '#1a1a1a', 0.83, 0.98, 0.08, {});
  p.sph(0.04, '#1a1a1a', 0.83, 0.98, -0.08, {});
  p.box(0.25, 0.08, 0.62, '#2a4a8a', 0.6, 0.95, 0, { mat: 'gloss' });
  for (const s of [-1, 1]) p.box(0.5, 0.06, 0.08, '#e8b83a', 0.2, 0.95, s * 0.22, { mat: 'gold', ry: s * 0.6 });
  // lid leaning against the pedestal
  p.box(2.0, 0.08, 0.8, '#2a4a8a', 0.2, 0.75, -0.95, { rx: 1.2, mat: 'gloss' });
  L.rectCollider(x, z, 2.7, 1.5, ry, 1.1);
}

function pharaoh(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  const st = '#c8b088', dk = '#a88a5a';
  p.box(1.2, 0.5, 1.2, dk, 0, 0.25, 0);
  // seated figure
  p.box(0.9, 0.7, 0.8, st, 0, 0.85, -0.05);
  p.box(0.8, 0.9, 0.5, st, 0, 1.65, -0.2);
  for (const s of [-1, 1]) {
    p.box(0.28, 0.25, 0.7, st, s * 0.22, 1.32, 0.15);
    p.box(0.24, 0.65, 0.26, st, s * 0.22, 0.85, 0.45);
    p.box(0.2, 0.18, 0.55, st, s * 0.5, 1.72, -0.05, { rx: 0.0 });
    p.box(0.16, 0.42, 0.16, st, s * 0.52, 1.55, 0.22);
  }
  p.box(0.5, 0.5, 0.45, st, 0, 2.35, -0.15);
  // nemes headdress
  p.box(0.75, 0.55, 0.5, '#2a4a8a', 0, 2.42, -0.22, {});
  for (let i = 0; i < 5; i++) p.box(0.76, 0.04, 0.51, '#e8b83a', 0, 2.2 + i * 0.1, -0.22, { mat: 'gold' });
  p.box(0.12, 0.3, 0.1, st, 0, 2.05, 0.09);
  p.box(0.08, 0.06, 0.06, '#1a1a1a', -0.1, 2.42, 0.08);
  p.box(0.08, 0.06, 0.06, '#1a1a1a', 0.1, 2.42, 0.08);
  p.cone(0.06, 0.2, '#e8b83a', 0, 2.75, 0.06, { mat: 'gold', seg: 6 });
  L.rectCollider(x, z, 1.2, 1.2, ry, 2.8);
}

function obelisk(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.box(1.2, 0.3, 1.2, '#8a7a5a', 0, 0.15, 0);
  p.cyl(0.36, 0.48, 3.0, '#c8b088', 0, 1.8, 0, { seg: 4, ry: Math.PI / 4 });
  p.cone(0.36, 0.5, '#e8b83a', 0, 3.55, 0, { seg: 4, ry: Math.PI / 4, mat: 'gold' });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) p.box(0.14, 0.12, 0.02, '#8a6a3a', (i % 2) * 0.1 - 0.05, 0.6 + i * 0.32, s * (0.42 - i * 0.016), {});
  L.addCollider(x - 0.5, z - 0.5, x + 0.5, z + 0.5, 3.5);
}

let _glyph = null;
function glyphTex() {
  if (_glyph) return _glyph;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8a878'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#6a4a2a'; g.fillStyle = '#6a4a2a'; g.lineWidth = 3;
  for (let col = 0; col < 6; col++) {
    g.beginPath(); g.moveTo(col * 42 + 4, 0); g.lineTo(col * 42 + 4, 256); g.stroke();
    for (let row = 0; row < 7; row++) {
      const x = col * 42 + 24, y = row * 36 + 20;
      const k = (col * 7 + row * 3) % 6;
      g.beginPath();
      if (k === 0) { g.ellipse(x, y, 10, 6, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 4, y + 6); g.lineTo(x - 8, y + 14); g.stroke(); }
      else if (k === 1) { g.arc(x, y - 6, 5, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x, y + 12); g.moveTo(x - 8, y + 3); g.lineTo(x + 8, y + 3); g.stroke(); }
      else if (k === 2) { g.moveTo(x - 10, y + 10); g.lineTo(x, y - 10); g.lineTo(x + 10, y + 10); g.closePath(); g.stroke(); }
      else if (k === 3) { g.ellipse(x - 2, y, 8, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 5, y - 2); g.lineTo(x + 12, y - 8); g.stroke(); g.fillRect(x - 6, y + 4, 2, 8); g.fillRect(x + 1, y + 4, 2, 8); }
      else if (k === 4) { for (let w = 0; w < 3; w++) { g.moveTo(x - 10, y - 4 + w * 5); for (let i = 0; i <= 4; i++) g.lineTo(x - 10 + i * 5, y - 4 + w * 5 + (i % 2 ? -3 : 0)); } g.stroke(); }
      else { g.arc(x, y, 8, Math.PI, 0); g.lineTo(x + 8, y + 8); g.lineTo(x - 8, y + 8); g.closePath(); g.stroke(); }
    }
  }
  _glyph = new THREE.CanvasTexture(c); _glyph.colorSpace = THREE.SRGBColorSpace;
  return _glyph;
}

function hieroglyphPanel(L, x, z, ry, w = 2.6) {
  L.texMat('glyphs', glyphTex());
  const p = L.b.at(x, 0, z, ry);
  p.box(w + 0.16, 2.2, 0.06, '#8a6a3a', 0, 1.9, 0.02);
  p.plane(w, 2.0, '#ffffff', 0, 1.9, 0.055, { mat: 'glyphs' });
  p.box(w + 0.2, 0.1, 0.1, '#e8b83a', 0, 3.0, 0.04, { mat: 'gold' });
}

function statue(L, x, z, ry, action, title, seed, kind = 'marble') {
  pedestal(L, x, z, 0.9, 0.7, kind === 'bronze' ? '#3a3a40' : '#d8d0c0');
  plaqueSmall(L, x, z, ry, title);
  const rng = makeRng(seed);
  const app = randomAppearance(rng, { theme: 'museum' });
  app.hat = null; app.glasses = null;
  const mat = kind === 'bronze'
    ? new THREE.MeshStandardMaterial({ color: '#8a6a3a', metalness: 0.75, roughness: 0.38 })
    : new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.55 });
  const { mesh, bones, info } = buildCharacterMesh(app, mat);
  const c = { bones, seed, armOut: info.armOut };
  const anim = new Animator(c);
  anim.play(action);
  for (let i = 0; i < 70; i++) anim.update(0.04, 0);
  mesh.scale.setScalar(app.height * 1.15);
  mesh.castShadow = true; mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.position.set(x, 0.7, z);
  g.rotation.y = ry;
  g.add(mesh);
  L.root.add(g);
  L.addCollider(x - 0.45, z - 0.45, x + 0.45, z + 0.45, 2.6);
  L.addSpot({ type: 'statue', anim: action === 'shrug' ? 'shrug' : 'admire', x: x + Math.sin(ry) * 1.3, z: z + Math.cos(ry) * 1.3, ry: ry + Math.PI, dur: [5, 10], label: 'Copy the statue' });
}

function plaqueSmall(L, x, z, ry, text) {
  const key = 'plqs_' + text;
  L.texMat(key, signTex(text, '#2a241c', '#e8d8a8', 256, 64, 'bold 22px "Lilita One", sans-serif'));
  const p = L.b.at(x, 0, z, ry);
  p.box(0.6, 0.15, 0.02, '#c9a040', 0, 0.45, 0.46, { mat: 'gold' });
  p.plane(0.56, 0.12, '#ffffff', 0, 0.45, 0.472, { mat: key });
}

function easel(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  for (const s of [-1, 1]) p.box(0.05, 1.7, 0.05, '#6a4426', s * 0.32, 0.85, 0.05, { rz: s * -0.12, rx: -0.12 });
  p.box(0.05, 1.6, 0.05, '#6a4426', 0, 0.8, -0.38, { rx: 0.25 });
  p.box(0.8, 0.05, 0.12, '#6a4426', 0, 0.7, 0.12);
  p.box(0.3, 0.1, 0.04, '#6a4426', 0, 1.62, 0.0);
  L.rectCollider(x, z, 0.8, 0.6, ry, 1.0);
}

function cafeTable(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(0.42, 0.42, 0.04, '#f0ece4', 0, 0.75, 0, { seg: 20 });
  p.cyl(0.035, 0.035, 0.72, '#2a2a2a', 0, 0.37, 0, { mat: 'metal' });
  p.cyl(0.25, 0.27, 0.03, '#2a2a2a', 0, 0.015, 0, { seg: 16, mat: 'metal' });
  p.cyl(0.045, 0.035, 0.1, '#ffffff', 0.12, 0.82, 0.05, { seg: 10 });
  p.cyl(0.06, 0.06, 0.01, '#ffffff', 0.12, 0.775, 0.05, { seg: 10 });
  p.cyl(0.1, 0.1, 0.012, '#ffffff', -0.15, 0.776, -0.1, { seg: 14 });
  p.sph(0.05, '#a86a3a', -0.15, 0.79, -0.1, { sy: 0.5 });
  L.addCollider(x - 0.42, z - 0.42, x + 0.42, z + 0.42, 0.8);
  P.woodChair(L, x - 0.75, z, Math.PI / 2, '#2a2a2a', '#c84a3a', { type: 'cafe', anim: 'sitPhone', dur: [10, 20], label: 'Sip coffee' });
  P.woodChair(L, x + 0.75, z, -Math.PI / 2, '#2a2a2a', '#c84a3a', { type: 'cafe', anim: 'sit', dur: [10, 20], label: 'Sit' });
}

function giftShelf(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  p.box(3.6, 1.4, 0.6, '#e8e0d0', 0, 0.7, 0);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) p.box(3.5, 0.03, 0.26, '#c8b8a0', 0, 0.35 + k * 0.4, s * 0.17);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) {
      const ix = -1.6 + i * 0.4, y = 0.37 + k * 0.4;
      const kind = (i + k) % 4;
      if (kind === 0) { p.sph(0.08, '#5a9a4a', ix, y + 0.1, s * 0.17, { sx: 1.4 }); p.sph(0.05, '#5a9a4a', ix + 0.1, y + 0.17, s * 0.17); } // dino plush
      else if (kind === 1) { p.box(0.08, 0.22, 0.08, '#efeae0', ix, y + 0.11, s * 0.17); p.sph(0.045, '#efeae0', ix, y + 0.26, s * 0.17); } // mini statue
      else if (kind === 2) { p.box(0.24, 0.16, 0.02, ['#3a8ac8', '#e85a5a', '#f0c040'][i % 3], ix, y + 0.08, s * 0.2, { rx: s * -0.2 }); } // postcards
      else { p.cyl(0.05, 0.05, 0.12, '#f4f0e8', ix, y + 0.06, s * 0.17, { seg: 10 }); p.cyl(0.051, 0.051, 0.04, '#c84a3a', ix, y + 0.06, s * 0.17, { seg: 10 }); } // mugs
    }
  }
  L.rectCollider(x, z, 3.6, 0.6, ry, 1.4);
}

function register(L, x, z) {
  const p = L.b.at(x, 0.92, z, Math.PI);
  p.rbox(0.38, 0.16, 0.36, 0.03, '#3a3a40', 0, 0.08, 0);
  p.box(0.3, 0.15, 0.02, '#1a1a1a', 0, 0.25, -0.12, { rx: -0.3 });
  p.box(0.26, 0.11, 0.01, '#5aff8a', 0, 0.25, -0.11, { rx: -0.3, mat: 'glow' });
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) p.box(0.05, 0.02, 0.05, '#d8d8d8', -0.07 + i * 0.07, 0.17, 0.0 + k * 0.06);
}

function plush(L, x, z) {
  // giant inflatable dinosaur at the shop entrance
  const p = L.b.at(x, 0, z, -0.6, 0, 0, 1.0);
  p.sph(0.55, '#6aba5a', 0, 0.8, 0, { sx: 1.3, sy: 1.0 });
  p.cap(0.25, 0.6, '#6aba5a', 0.5, 1.45, 0, { rz: -0.5 });
  p.sph(0.32, '#6aba5a', 0.75, 1.95, 0, { sx: 1.3 });
  p.sph(0.08, '#ffffff', 0.85, 2.08, 0.2, {});
  p.sph(0.04, '#1a1a1a', 0.88, 2.09, 0.26, {});
  p.sph(0.08, '#ffffff', 0.85, 2.08, -0.2, {});
  p.sph(0.04, '#1a1a1a', 0.88, 2.09, -0.26, {});
  p.tor(0.12, 0.015, '#2a5a2a', 1.0, 1.88, 0, { ry: Math.PI / 2, arc: Math.PI, rz: Math.PI, ts: 10 });
  p.cap(0.2, 0.9, '#6aba5a', -0.75, 0.5, 0, { rz: 1.2 });
  for (const s of [-1, 1]) { p.cap(0.14, 0.35, '#6aba5a', 0.1, 0.25, s * 0.35, {}); p.cap(0.06, 0.15, '#6aba5a', 0.6, 1.05, s * 0.25, { rz: -1.2 }); }
  for (let i = 0; i < 5; i++) p.cone(0.08, 0.16, '#f0a040', 0.3 - i * 0.25, 1.4 - i * 0.12, 0, { seg: 6 });
  L.addCollider(x - 0.7, z - 0.6, x + 0.7, z + 0.6, 2.0);
}

function revolvingDoor(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.cyl(1.3, 1.3, 0.05, '#3a3a40', 0, 0.025, 0, { seg: 28, mat: 'metal' });
  p.cyl(1.3, 1.3, 0.2, '#3a3a40', 0, 2.95, 0, { seg: 28, mat: 'metal' });
  p.cyl(1.32, 1.32, 2.9, '#d0f0ff', 0, 1.47, 0, { seg: 28, open: true, ts: Math.PI * 0.25, tl: Math.PI * 0.5, mat: 'glass' });
  p.cyl(1.32, 1.32, 2.9, '#d0f0ff', 0, 1.47, 0, { seg: 28, open: true, ts: Math.PI * 1.25, tl: Math.PI * 0.5, mat: 'glass' });
  p.cyl(0.06, 0.06, 2.9, '#c9a040', 0, 1.47, 0, { mat: 'gold', seg: 10 });
  for (let i = 0; i < 4; i++) p.box(1.25, 2.7, 0.04, '#d0f0ff', Math.cos(i * Math.PI / 2 + 0.4) * 0.63, 1.4, Math.sin(i * Math.PI / 2 + 0.4) * 0.63, { ry: -(i * Math.PI / 2 + 0.4), mat: 'glass' });
  L.texMat('exit_sign', signTex('EXIT', '#1a7a3a', '#ffffff', 128, 64));
  p.plane(0.6, 0.3, '#ffffff', 0, 3.3, -0.2, { mat: 'exit_sign', ry: Math.PI });
}

function mapBoard(L, x, z, ry) {
  const p = L.b.at(x, 0, z, ry);
  for (const s of [-1, 1]) p.box(0.06, 1.6, 0.06, '#3a3a40', s * 0.7, 0.8, 0, { mat: 'metal' });
  p.box(1.5, 1.0, 0.05, '#3a3a40', 0, 1.35, 0, { mat: 'metal' });
  // the floor plan
  const cols = ['#c8a878', '#ece6da', '#5a2a32', '#5a5e6a', '#e8e2d4', '#c8d4d8'];
  const q = p.at(0, 1.35, 0.03);
  q.box(1.4, 0.9, 0.01, '#f4f0e8', 0, 0, 0);
  [[-0.45, 0.15, 0.4, 0.5], [0, 0.1, 0.4, 0.4], [0.45, 0.15, 0.4, 0.5], [0, 0.35, 0.4, 0.2], [-0.45, -0.3, 0.4, 0.3], [0.45, -0.3, 0.4, 0.3]].forEach(([mx, my, w, h], i) => q.box(w, h, 0.012, cols[i], mx, my, 0.002));
  q.sph(0.035, '#e83a3a', 0.05, -0.32, 0.01, {});
  L.rectCollider(x, z, 1.5, 0.2, ry, 1.6);
}

function donationBox(L, x, z) {
  const p = L.b.at(x, 0, z);
  p.box(0.5, 0.9, 0.5, '#5a3a20', 0, 0.45, 0);
  p.box(0.48, 0.6, 0.48, '#d0f0ff', 0, 1.2, 0, { mat: 'glass' });
  for (let i = 0; i < 10; i++) p.box(0.12, 0.01, 0.06, '#5a9a4a', (Math.random() - 0.5) * 0.3, 0.92 + i * 0.012, (Math.random() - 0.5) * 0.3, { ry: Math.random() * 3 });
  p.box(0.5, 0.04, 0.5, '#c9a040', 0, 1.52, 0, { mat: 'gold' });
  L.addCollider(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 1.5);
}

function wallGlow(L, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffe8b0', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(x, y, z + 0.06);
  m.rotation.y = ry;
  L.root.add(m);
}
