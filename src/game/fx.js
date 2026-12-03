// Visual effects: GPU particles, speech bubbles, floating texts, overhead icons, loot outlines.
import * as THREE from 'three';
import { glowTex, smokeTex } from '../gfx/textures.js';

const MAX = 900;

function makeSystem(tex, blending) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), size = new Float32Array(MAX);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('pcolor', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('psize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, scale: { value: 600 } },
    vertexShader: `attribute vec4 pcolor; attribute float psize; varying vec4 vC; uniform float scale;
      void main(){ vC = pcolor; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = psize * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec4 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb * t.rgb, vC.a * t.a); if (gl_FragColor.a < 0.01) discard; }`,
    transparent: true, depthWrite: false, blending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  return { pts, geo, pos, col, size, parts: [] };
}

export class FX {
  constructor(game) {
    this.game = game;
    this.glow = makeSystem(glowTex(), THREE.AdditiveBlending);
    this.smoke = makeSystem(smokeTex(), THREE.NormalBlending);
    this.bubbles = [];
    this.layer = document.getElementById('bubbles');
    this.tmp = new THREE.Vector3();
    this.outlineMat = new THREE.MeshBasicMaterial({ color: 0x7dff6a, side: THREE.BackSide });
    this.outlineMat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.018;');
    };
    this.confetti = null;
  }
  attach(scene) {
    scene.add(this.glow.pts);
    scene.add(this.smoke.pts);
  }
  detach() {
    this.glow.pts.parent && this.glow.pts.parent.remove(this.glow.pts);
    this.smoke.pts.parent && this.smoke.pts.parent.remove(this.smoke.pts);
    this.clearBubbles();
    this.glow.parts.length = 0;
    this.smoke.parts.length = 0;
  }

  emit(sys, x, y, z, o) {
    const S = sys === 'smoke' ? this.smoke : this.glow;
    if (S.parts.length >= MAX) S.parts.shift();
    S.parts.push({
      x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life || 1, t: 0,
      r: o.r ?? 1, g: o.g ?? 1, b: o.b ?? 1, a: o.a ?? 1, size: o.size || 0.2, grow: o.grow || 0, drag: o.drag ?? 0.5, grav: o.grav || 0,
      flicker: o.flicker || 0,
    });
  }

  burst(kind, x, y, z, n = 20) {
    const R = Math.random;
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, s = R();
      if (kind === 'sparkle') this.emit('glow', x, y, z, { vx: Math.cos(a) * 2 * s, vy: 1 + R() * 2.5, vz: Math.sin(a) * 2 * s, life: 0.6 + R() * 0.6, r: 1, g: 0.85, b: 0.35, size: 0.12 + R() * 0.12, grav: 4, flicker: 1 });
      else if (kind === 'cash') this.emit('glow', x, y, z, { vx: Math.cos(a) * 1.5 * s, vy: 2 + R() * 2, vz: Math.sin(a) * 1.5 * s, life: 0.9, r: 0.4, g: 1, b: 0.4, size: 0.18, grav: 5 });
      else if (kind === 'poof') this.emit('smoke', x + (R() - 0.5) * 0.6, y + R() * 1.4, z + (R() - 0.5) * 0.6, { vx: Math.cos(a) * 1.6 * s, vy: 0.3 + R() * 0.6, vz: Math.sin(a) * 1.6 * s, life: 1.4 + R(), r: 0.85, g: 0.85, b: 0.9, a: 0.9, size: 1.0 + R() * 0.8, grow: 1.4, drag: 1.5 });
      else if (kind === 'dust') this.emit('smoke', x, y + 0.2, z, { vx: Math.cos(a) * 2.5 * s, vy: 0.4 + R(), vz: Math.sin(a) * 2.5 * s, life: 0.9 + R() * 0.5, r: 0.7, g: 0.62, b: 0.52, a: 0.75, size: 0.5 + R() * 0.4, grow: 1.0, drag: 2.5 });
      else if (kind === 'confetti') {
        const c = new THREE.Color().setHSL(R(), 0.85, 0.6);
        this.emit('glow', x, y, z, { vx: Math.cos(a) * 3 * s, vy: 4 + R() * 4, vz: Math.sin(a) * 3 * s, life: 2 + R(), r: c.r, g: c.g, b: c.b, size: 0.14, grav: 6, drag: 1.2, flicker: 0.6 });
      } else if (kind === 'stars') this.emit('glow', x + Math.cos(a) * 0.4, y, z + Math.sin(a) * 0.4, { vx: Math.cos(a) * 0.8, vy: 0.5, vz: Math.sin(a) * 0.8, life: 1.0, r: 1, g: 1, b: 0.6, size: 0.12, flicker: 1 });
    }
  }

  updateSys(S, dt) {
    let n = 0;
    const parts = S.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
    }
    for (const p of parts) {
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02 && p.grav) { p.y = 0.02; p.vy *= -0.3; }
      const f = p.t / p.life;
      S.pos[n * 3] = p.x; S.pos[n * 3 + 1] = p.y; S.pos[n * 3 + 2] = p.z;
      const fl = p.flicker ? 0.6 + 0.4 * Math.sin(p.t * 30 + n) : 1;
      S.col[n * 4] = p.r; S.col[n * 4 + 1] = p.g; S.col[n * 4 + 2] = p.b; S.col[n * 4 + 3] = p.a * (1 - f) * (f < 0.1 ? f * 10 : 1) * fl;
      S.size[n] = p.size * (1 + p.grow * f);
      n++;
    }
    S.geo.setDrawRange(0, n);
    S.geo.attributes.position.needsUpdate = true;
    S.geo.attributes.pcolor.needsUpdate = true;
    S.geo.attributes.psize.needsUpdate = true;
  }

  // ---------- DOM overlays ----------
  bubble(target, text, dur = 2.5, cls = 'say', yOff = 0.35) {
    // one speech bubble per target per class
    for (const b of this.bubbles) if (b.target === target && b.cls === cls && cls !== 'float') { b.el.textContent = text; b.t = 0; b.dur = dur; return b; }
    const el = document.createElement('div');
    el.className = 'bubble ' + cls;
    el.textContent = text;
    this.layer.appendChild(el);
    const b = { el, target, t: 0, dur, cls, yOff, rise: cls === 'float' ? 1.2 : 0 };
    this.bubbles.push(b);
    return b;
  }
  floatText(x, y, z, text, cls = 'float') {
    return this.bubble({ pos: new THREE.Vector3(x, y, z), fixed: true }, text, 1.4, cls, 0);
  }
  clearBubbles() {
    for (const b of this.bubbles) b.el.remove();
    this.bubbles.length = 0;
  }

  update(dt, camera) {
    this.updateSys(this.glow, dt);
    this.updateSys(this.smoke, dt);
    const w = window.innerWidth, h = window.innerHeight;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.t += dt;
      if (b.t >= b.dur) { b.el.remove(); this.bubbles.splice(i, 1); continue; }
      const v = this.tmp;
      if (b.target.fixed) v.copy(b.target.pos);
      else if (b.target.headWorld) b.target.headWorld(v);
      else v.copy(b.target.pos);
      v.y += b.yOff + b.rise * b.t;
      v.project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 && !(b.target.group && !b.target.group.visible);
      b.el.style.display = vis ? 'block' : 'none';
      if (!vis) continue;
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      const fade = Math.min(1, (b.dur - b.t) * 4, b.t * 8);
      b.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${0.8 + Math.min(1, b.t * 6) * 0.2})`;
      b.el.style.opacity = fade.toFixed(2);
    }
  }

  // outline meshes for a loot item
  makeOutline(group) {
    const o = new THREE.Group();
    group.traverse((m) => {
      if (m.isMesh && m.material && !m.material.transparent) {
        const om = new THREE.Mesh(m.geometry, this.outlineMat);
        om.position.copy(m.position); om.rotation.copy(m.rotation); om.scale.copy(m.scale);
        o.add(om);
      }
    });
    o.visible = false;
    group.add(o);
    return o;
  }
}
