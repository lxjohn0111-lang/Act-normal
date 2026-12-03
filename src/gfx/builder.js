// Geometry builder: composes lots of primitive parts with per-vertex colours
// and merges them into a handful of meshes (one per material). This lets every
// prop be very detailed while keeping draw calls low.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();
const _c2 = new THREE.Color();
const KEEP = ['position', 'normal', 'uv'];

export function prepGeo(geo) {
  const n = geo.attributes.position.count;
  if (!geo.index) {
    const idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  for (const k of Object.keys(geo.attributes)) if (!KEEP.includes(k)) geo.deleteAttribute(k);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  geo.clearGroups();
  geo.morphAttributes = {};
  return geo;
}

function colorize(geo, color, o) {
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.set(color);
  if (o.jit) {
    const j = (Math.random() - 0.5) * o.jit;
    _c.offsetHSL(0, 0, j);
  }
  if (o.grad) {
    // vertical gradient from grad[0] (bottom) to grad[1] (top) in local y
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const c0 = new THREE.Color(o.grad[0]), c1 = new THREE.Color(o.grad[1]);
    const pos = geo.attributes.position;
    for (let i = 0; i < n; i++) {
      const t = (pos.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y);
      _c2.copy(c0).lerp(c1, t);
      col[i * 3] = _c2.r; col[i * 3 + 1] = _c2.g; col[i * 3 + 2] = _c2.b;
    }
  } else if (o.noise) {
    const pos = geo.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = 1 + (Math.sin(pos.getX(i) * 12.9898 + pos.getY(i) * 78.233 + pos.getZ(i) * 37.719) * 43758.5453 % 1) * o.noise;
      col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    }
  } else {
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

const V2 = (a) => a.map((p) => new THREE.Vector2(p[0], p[1]));

export class Builder {
  constructor(matrix = new THREE.Matrix4(), store = new Map(), defaults = {}) {
    this.m = matrix;
    this.store = store;
    this.defaults = defaults;
  }
  // Child builder with an additional local transform.
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    _e.set(rx, ry, rz, 'YXZ');
    _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(s, s, s));
    return new Builder(this.m.clone().multiply(m), this.store, this.defaults);
  }
  scaled(sx, sy, sz) {
    const m = new THREE.Matrix4().makeScale(sx, sy, sz);
    return new Builder(this.m.clone().multiply(m), this.store, this.defaults);
  }
  with(defaults) {
    return new Builder(this.m, this.store, { ...this.defaults, ...defaults });
  }
  add(geo, color, o = {}) {
    o = { ...this.defaults, ...o };
    const g = prepGeo(geo);
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
    _q.setFromEuler(_e);
    _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    _p.set(o.x || 0, o.y || 0, o.z || 0);
    if (o.grad || o.noise) colorize(g, color, o);
    _m.compose(_p, _q, _s);
    _m.premultiply(this.m);
    g.applyMatrix4(_m);
    if (!(o.grad || o.noise)) colorize(g, color, o);
    const key = o.mat || 'std';
    if (!this.store.has(key)) this.store.set(key, []);
    this.store.get(key).push(g);
    if (o.tag) g.userData.tag = o.tag;
    return g;
  }
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, { ...o, x, y, z });
  }
  // box whose bottom sits at y
  boxB(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
    return this.box(w, h, d, color, x, y + h / 2, z, o);
  }
  rbox(w, h, d, r, color, x = 0, y = 0, z = 0, o = {}) {
    const rr = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
    return this.add(new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.max(0.001, rr)), color, { ...o, x, y, z });
  }
  cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 12, o.hseg || 1, !!o.open, o.ts || 0, o.tl || Math.PI * 2), color, { ...o, x, y, z });
  }
  sph(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.ws || 14, o.hs || 10, o.ps || 0, o.pl || Math.PI * 2, o.ts || 0, o.tl || Math.PI), color, { ...o, x, y, z });
  }
  ico(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.IcosahedronGeometry(r, o.detail || 0), color, { ...o, x, y, z });
  }
  dode(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.DodecahedronGeometry(r, o.detail || 0), color, { ...o, x, y, z });
  }
  oct(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.OctahedronGeometry(r, o.detail || 0), color, { ...o, x, y, z });
  }
  cone(r, h, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.ConeGeometry(r, h, o.seg || 12, 1, !!o.open), color, { ...o, x, y, z });
  }
  tor(R, r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.TorusGeometry(R, r, o.rs || 6, o.ts || 18, o.arc || Math.PI * 2), color, { ...o, x, y, z });
  }
  cap(r, len, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.CapsuleGeometry(r, len, o.cs || 4, o.rs || 10), color, { ...o, x, y, z });
  }
  lathe(pts, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.LatheGeometry(V2(pts), o.seg || 16, o.phiStart || 0, o.phiLen || Math.PI * 2), color, { ...o, x, y, z });
  }
  ext(shape, depth, color, x = 0, y = 0, z = 0, o = {}) {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: !!o.bevel, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: 1, curveSegments: o.curve || 8,
    });
    return this.add(g, color, { ...o, x, y, z });
  }
  plane(w, h, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.PlaneGeometry(w, h, o.wseg || 1, o.hseg || 1), color, { ...o, x, y, z });
  }
  // A tube along a list of points
  tube(points, r, color, o = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    return this.add(new THREE.TubeGeometry(curve, o.tseg || 16, r, o.rs || 6, false), color, o);
  }

  // Merge everything into meshes. mats: key -> material.
  build(mats, opts = {}) {
    const group = new THREE.Group();
    for (const [key, list] of this.store) {
      if (!list.length) continue;
      const geo = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!geo) { console.warn('merge failed', key); continue; }
      geo.computeBoundingSphere();
      const mat = mats[key] || mats.std;
      const mesh = new THREE.Mesh(geo, mat);
      const noShadow = mat.userData.noShadow;
      mesh.castShadow = opts.cast !== false && !noShadow;
      mesh.receiveShadow = opts.receive !== false && !mat.userData.noReceive;
      mesh.name = key;
      group.add(mesh);
    }
    return group;
  }
  // Merge all into a single geometry regardless of key
  mergeAll() {
    const all = [];
    for (const list of this.store.values()) all.push(...list);
    if (!all.length) return null;
    return all.length === 1 ? all[0] : mergeGeometries(all, false);
  }
  clear() { this.store.clear(); }
}

export function newBuilder(defaults) {
  return new Builder(new THREE.Matrix4(), new Map(), defaults);
}
