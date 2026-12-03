import * as THREE from 'three';
import { buildCharacterMesh, randomAppearance, detectiveAppearance, guardAppearance, rangerAppearance } from '../src/models/character.js';
import { Animator } from '../src/actors/anim.js';
import { makeRng } from '../src/core/util.js';

const params = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1400, 800);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#3a3530');
const cam = new THREE.PerspectiveCamera(30, 1400 / 800, 0.1, 100);
const view = params.get('view') || 'front';
scene.add(new THREE.HemisphereLight(0xfff0e0, 0x403020, 1.2));
const dl = new THREE.DirectionalLight(0xffffff, 2.2);
dl.position.set(3, 6, 5); dl.castShadow = true; dl.shadow.bias = -0.0004; dl.shadow.normalBias = 0.02; dl.shadow.mapSize.set(2048, 2048); scene.add(dl);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#7a6a5a' }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const rng = makeRng(+(params.get('seed') || 3));
const actions = (params.get('actions') || 'idle,idle,idle,idle,idle,idle,idle,idle').split(',');
const chars = [];
const n = actions.length;
actions.forEach((act, i) => {
  let a = randomAppearance(rng);
  if (params.get('special') && i === 0) a = detectiveAppearance();
  if (params.get('special') && i === 1) a = guardAppearance(rng);
  if (params.get('special') && i === 2) a = rangerAppearance();
  const { mesh, bones, info } = buildCharacterMesh(a);
  const g = new THREE.Group(); g.add(mesh);
  g.scale.setScalar(a.height);
  g.position.x = (i - (n - 1) / 2) * 0.95;
  if (view === 'side') g.rotation.y = Math.PI / 2;
  if (view === 'back') g.rotation.y = Math.PI;
  if (view === '34') g.rotation.y = 0.6;
  scene.add(g);
  const c = { bones, seed: a.seed, armOut: info.armOut };
  const an = new Animator(c);
  chars.push({ an, act, g });
});
const zoom = +(params.get('zoom') || 1);
cam.position.set(0, 1.0 + (1 - zoom) * 0.3, 9.5 / zoom * (n / 8));
cam.lookAt(0, 0.9 + (zoom > 1.5 ? 0.6 : 0), 0);
let t = +(params.get('t') || 1.3);
for (let s = 0; s < t * 60; s++) {
  for (const c of chars) {
    let speed = 0;
    if (c.act === 'walk') speed = 1.5; else if (c.act === 'run') speed = 4.2;
    else if (c.act !== 'idle') c.an.play(c.act);
    c.an.update(1 / 60, speed);
  }
}
renderer.render(scene, cam);
window.__done = true;
