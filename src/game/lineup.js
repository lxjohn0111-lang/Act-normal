// The police line-up diorama used behind every menu screen.
import * as THREE from 'three';
import { lineupTex, signTex } from '../gfx/textures.js';
import { buildCharacterMesh, randomAppearance, detectiveAppearance } from '../models/character.js';
import { Animator } from '../actors/anim.js';
import { makeRng } from '../core/util.js';

export class Lineup {
  constructor(game) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a1714');
    this.camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 60);
    this.active = false;
    this.t = 0;
    this.chars = [];
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.12), new THREE.MeshStandardMaterial({ map: lineupTex(), roughness: 0.95 }));
    wall.position.set(0, 2.56, -1.2);
    wall.receiveShadow = true;
    this.scene.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: '#4a4540', roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    this.scene.add(floor);
    // number plates on the floor
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: signTex(String(i + 1), '#e8e0c8', '#222', 128, 64, 'bold 44px "Lilita One", sans-serif') }));
      m.rotation.x = -Math.PI / 2; m.position.set(-2.6 + i * 1.3, 0.01, 0.75);
      this.scene.add(m);
    }
    this.scene.add(new THREE.HemisphereLight(0xfff0dd, 0x302820, 0.7));
    const spot = new THREE.SpotLight(0xfff0d0, 90, 20, 0.7, 0.6, 1.4);
    spot.position.set(0, 7, 5);
    spot.target.position.set(0, 1, 0);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    this.scene.add(spot, spot.target);
    const rim = new THREE.DirectionalLight(0x8ab0ff, 0.6);
    rim.position.set(-4, 3, -2);
    this.scene.add(rim);
    window.addEventListener('resize', () => { this.camera.aspect = window.innerWidth / window.innerHeight; this.camera.updateProjectionMatrix(); });
  }

  populate(centerApp = null, withDetective = false) {
    for (const c of this.chars) { this.scene.remove(c.group); c.mesh.geometry.dispose(); }
    this.chars = [];
    const rng = makeRng((Math.random() * 1e9) | 0);
    for (let i = 0; i < 5; i++) {
      let a = randomAppearance(rng, {});
      if (i === 2 && centerApp) a = centerApp;
      if (i === 4 && withDetective) a = detectiveAppearance();
      const { mesh, bones, info } = buildCharacterMesh(a);
      const g = new THREE.Group();
      mesh.scale.setScalar(a.height);
      g.add(mesh);
      g.position.set(-2.6 + i * 1.3, 0, 0.15);
      this.scene.add(g);
      const c = { group: g, mesh, bones, seed: a.seed, armOut: info.armOut };
      c.anim = new Animator(c);
      c.anim.t = Math.random() * 10;
      const acts = ['lineup', 'lineup', 'shrug', 'listen', 'lookAround', 'lineup'];
      c.act = i === 2 ? 'lineup' : acts[Math.floor(rng() * acts.length)];
      if (i === 4 && withDetective) c.act = 'listen';
      c.anim.play(c.act);
      this.chars.push(c);
    }
  }

  show(centerApp = null) {
    if (!this.chars.length || centerApp) this.populate(centerApp || (this.game.player && this.game.player.p.app));
    this.active = true;
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    for (const c of this.chars) c.anim.update(dt, 0);
    const portrait = window.innerWidth < window.innerHeight;
    this.camera.fov = portrait ? 58 : 36;
    this.camera.updateProjectionMatrix();
    // landscape: shift the line-up to the right so the menu card on the left doesn't cover it
    const sx = portrait ? 0 : -1.5;
    this.camera.position.set(sx + Math.sin(this.t * 0.15) * 0.3, 1.4, portrait ? 9.5 : 9.0);
    this.camera.lookAt(sx, 1.12, 0);
  }
}
