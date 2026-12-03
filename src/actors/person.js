// A character in the world: skinned model + animator + simple kinematic movement.
import * as THREE from 'three';
import { buildCharacterMesh } from '../models/character.js';
import { Animator } from './anim.js';
import { newBuilder } from '../gfx/builder.js';
import { getMats } from '../world/level.js';
import { dampAngle, clamp } from '../core/util.js';
import { blobTex } from '../gfx/textures.js';

// --- hand props (built once, shared) ---
const PROP_CACHE = {};
function propMesh(name) {
  if (!PROP_CACHE[name]) {
    const b = newBuilder();
    switch (name) {
      case 'phone':
        b.rbox(0.012, 0.13, 0.065, 0.006, '#151518', 0, -0.075, 0.01, {});
        b.box(0.002, 0.11, 0.055, '#3a7ad0', 0.007, -0.075, 0.01, { mat: 'glow' });
        break;
      case 'cup':
        b.cyl(0.04, 0.034, 0.1, '#f4f2ec', 0.045, -0.08, 0.0, { seg: 12 });
        b.cyl(0.034, 0.034, 0.004, '#4a2a14', 0.045, -0.032, 0.0, { seg: 12 });
        b.cyl(0.041, 0.041, 0.03, '#2a7a3a', 0.045, -0.08, 0.0, { seg: 12, open: true });
        break;
      case 'book':
        b.box(0.03, 0.2, 0.15, '#8a2a2a', 0.03, -0.08, 0.04, {});
        b.box(0.026, 0.19, 0.142, '#f4ecd8', 0.034, -0.08, 0.04, {});
        break;
      case 'flashlight':
        b.cyl(0.022, 0.022, 0.18, '#2a2a2e', 0.02, -0.06, 0.06, { rx: Math.PI / 2, mat: 'metal' });
        b.cyl(0.034, 0.024, 0.05, '#2a2a2e', 0.02, -0.06, 0.17, { rx: Math.PI / 2, mat: 'metal' });
        b.cyl(0.03, 0.03, 0.006, '#fff8d0', 0.02, -0.06, 0.198, { rx: Math.PI / 2, mat: 'glow' });
        break;
      case 'magnifier':
        b.cyl(0.012, 0.014, 0.12, '#5a3a1a', 0.02, -0.06, 0.0, {});
        b.tor(0.05, 0.008, '#c9a040', 0.02, 0.05, 0.0, { ry: Math.PI / 2, mat: 'metal' });
        b.cyl(0.048, 0.048, 0.004, '#cfeaff', 0.02, 0.05, 0.0, { rz: Math.PI / 2, mat: 'glass' });
        break;
      case 'broom':
        b.cyl(0.014, 0.014, 1.3, '#8a5a2a', 0.02, -0.25, 0.0, {});
        b.box(0.04, 0.16, 0.25, '#c8a050', 0.02, -0.95, 0.0, {});
        break;
      case 'can':
        b.cyl(0.07, 0.08, 0.16, '#3a8a5a', 0.06, -0.12, 0.05, { seg: 12 });
        b.cyl(0.012, 0.016, 0.22, '#3a8a5a', 0.06, -0.08, 0.17, { rx: 1.1 });
        break;
      case 'rod':
        b.cyl(0.01, 0.018, 1.8, '#3a2a1a', 0.02, -0.06, 0.7, { rx: Math.PI / 2 - 0.5 });
        b.cyl(0.035, 0.035, 0.03, '#888', 0.05, -0.1, 0.1, { rz: Math.PI / 2, mat: 'metal' });
        break;
      case 'placard':
        b.box(0.04, 0.22, 0.5, '#1a1a1a', 0.06, -0.05, 0.0, {});
        b.box(0.045, 0.18, 0.46, '#f2f0e8', 0.062, -0.05, 0.0, {});
        break;
      case 'tray':
        b.cyl(0.2, 0.2, 0.015, '#c8ccd2', 0.06, 0.02, 0.0, { mat: 'metal', seg: 18 });
        for (let i = 0; i < 3; i++) {
          b.cyl(0.02, 0.012, 0.08, '#f8e8a0', 0.06 + Math.cos(i * 2) * 0.1, 0.07, Math.sin(i * 2) * 0.1, { mat: 'glass' });
          b.cyl(0.004, 0.004, 0.06, '#e0e0e0', 0.06 + Math.cos(i * 2) * 0.1, 0.0, Math.sin(i * 2) * 0.1, { mat: 'glass' });
        }
        break;
      case 'bag':
        b.sph(0.16, '#5a4a3a', 0.12, -0.2, 0.0, { sy: 1.1, noise: 0.08 });
        b.tor(0.04, 0.012, '#3a2a1a', 0.1, -0.03, 0, {});
        b.box(0.02, 0.08, 0.02, '#e8d050', 0.12, -0.18, 0.17, {});
        break;
    }
    PROP_CACHE[name] = b.build(getMats());
  }
  return PROP_CACHE[name].clone();
}

const ANIM_PROPS = {
  phone: ['phone', 'rHand'], text: ['phone', 'rHand'], sitPhone: ['phone', 'rHand'], drink: ['cup', 'rHand'], read: ['book', 'rHand'],
  flashlight: ['flashlight', 'rHand'], inspect: ['magnifier', 'rHand'], sweep: ['broom', 'rHand'], water: ['can', 'rHand'], fish: ['rod', 'rHand'],
  lineup: ['placard', 'rHand'], tray: ['tray', 'lHand'],
};

let blobMat = null;

export class Person {
  constructor(game, appearance, kind = 'npc') {
    this.game = game;
    this.kind = kind;
    this.group = new THREE.Group();
    this.pos = this.group.position;
    this.yaw = 0;
    this.targetYaw = 0;
    this.lookLock = false;
    this.vx = 0; this.vz = 0;
    this.speed = 0;
    this.radius = 0.27;
    this.y = 0; this.vy = 0; this.grounded = true;
    this.spot = null;
    this.props = {};
    this.forcedProp = null;
    this.hidden = false;
    this.frozen = false;
    if (!blobMat) blobMat = new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.8 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), blobMat);
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.y = 0.01;
    this.blob.renderOrder = 1;
    this.group.add(this.blob);
    this.setAppearance(appearance);
  }

  setAppearance(a) {
    const old = this.anim;
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.skeleton.dispose();
    }
    this.app = a;
    const { mesh, bones, info } = buildCharacterMesh(a);
    this.mesh = mesh;
    this.bones = bones;
    this.info = info;
    this.seed = a.seed;
    this.armOut = info.armOut;
    this.mesh.scale.setScalar(a.height);
    this.group.add(mesh);
    this.anim = new Animator(this);
    if (old) { this.anim.action = old.action; this.anim.actionW = old.actionW; this.anim.phase = old.phase; }
    this.anim.onStep = (sp) => this.game && this.game.onFootstep && this.game.onFootstep(this, sp);
    this.props = {};
    this.headH = 1.95 * a.height;
  }

  // ---- animation helpers ----
  play(name) {
    this.anim.play(name);
    this.syncProps(name);
  }
  syncProps(name) {
    const want = ANIM_PROPS[name] || (this.forcedProp ? [this.forcedProp, 'rHand'] : null);
    for (const k of Object.keys(this.props)) {
      if (!want || want[0] !== k) { this.props[k].parent && this.props[k].parent.remove(this.props[k]); delete this.props[k]; }
    }
    if (want && !this.props[want[0]]) {
      const m = propMesh(want[0]);
      const bone = this.bones[want[1]];
      m.position.set(0, -0.07, 0);
      if (want[1] === 'lHand') m.scale.x = -1;
      bone.add(m);
      this.props[want[0]] = m;
    }
  }
  get action() { return this.anim.action; }

  faceTo(x, z) {
    this.targetYaw = Math.atan2(x - this.pos.x, z - this.pos.z);
  }

  // desired velocity (world units/s) -> integrate with collisions
  move(dt, dvx, dvz, accel = 10) {
    const k = 1 - Math.exp(-accel * dt);
    this.vx += (dvx - this.vx) * k;
    this.vz += (dvz - this.vz) * k;
    this.pos.x += this.vx * dt;
    this.pos.z += this.vz * dt;
    const L = this.game.level;
    if (L && !this.noCollide) L.collide(this.pos, this.radius);
    this.speed = Math.hypot(this.vx, this.vz);
    if (this.speed > 0.25 && !this.lookLock) this.targetYaw = Math.atan2(this.vx, this.vz);
  }

  update(dt) {
    this.yaw = dampAngle(this.yaw, this.targetYaw, this.speed > 2.5 ? 12 : 8, dt);
    // vertical (jumps)
    if (!this.grounded) {
      this.vy -= 18 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.grounded = true; this.game.onLand && this.game.onLand(this); }
    }
    this.group.rotation.y = this.yaw;
    this.mesh.position.y = this.y + (this.spot && this.spot.y ? this.spot.y : 0);
    this.blob.scale.setScalar(clamp(1 - this.y * 0.5, 0.4, 1));
    this.anim.update(dt, this.frozen ? 0 : this.speed, this.grounded, this.vy);
  }

  jump(v = 5.2) {
    if (!this.grounded) return false;
    this.vy = v; this.grounded = false;
    return true;
  }

  headWorld(out = new THREE.Vector3()) {
    out.set(this.pos.x, this.pos.y + this.headH + this.y, this.pos.z);
    return out;
  }
  dist(o) { return Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  forwardDot(x, z) {
    const dx = x - this.pos.x, dz = z - this.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    return (Math.sin(this.yaw) * dx + Math.cos(this.yaw) * dz) / d;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
    this.group.parent && this.group.parent.remove(this.group);
  }
}
