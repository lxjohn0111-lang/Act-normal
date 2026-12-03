// Level base: static batched geometry, colliders, navigation grid, line of sight,
// activity spots (things NPCs and the player can "do" to look normal) and loot.
import * as THREE from 'three';
import { newBuilder, Builder } from '../gfx/builder.js';
import { makeMats } from '../gfx/materials.js';
import { segBox, clamp, makeRng } from '../core/util.js';
import { glowTex, blobTex } from '../gfx/textures.js';
import { buildLoot, LOOT } from '../models/loot.js';

let MATS = null;
export function getMats() {
  if (!MATS) MATS = makeMats();
  return MATS;
}

export class Level {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.root = new THREE.Group();
    this.b = newBuilder();
    this.mats = { ...getMats() };
    this.texMats = {};
    this.colliders = [];
    this.visBlockers = [];
    this.spots = [];
    this.loot = [];
    this.walls = [];
    this.updaters = [];
    this.patrol = [];
    this.wander = [];
    this.disguises = [];
    this.cameras = [];
    this.lasers = [];
    this.lights = [];
    this.spawn = new THREE.Vector3();
    this.exit = null;
    this.bounds = { x0: -20, z0: -20, x1: 20, z1: 20 };
    this.rng = makeRng(def.seed || 1);
    this.time = 0;
  }

  // ---- material helpers -------------------------------------------------
  texMat(key, map, opts = {}) {
    if (!this.mats[key]) {
      const m = opts.basic
        ? new THREE.MeshBasicMaterial({ map, toneMapped: opts.toneMapped ?? true, transparent: !!opts.transparent })
        : new THREE.MeshStandardMaterial({ map, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0, transparent: !!opts.transparent });
      if (opts.basic) m.userData.noShadow = true;
      if (opts.noReceive) m.userData.noReceive = true;
      if (opts.color) m.color = new THREE.Color(opts.color);
      this.mats[key] = m;
    }
    return key;
  }

  // ---- collision --------------------------------------------------------
  addCollider(x0, z0, x1, z1, h = 1, kind = 'prop') {
    const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h, kind };
    this.colliders.push(c);
    return c;
  }
  // rotated rectangle -> AABB collider
  rectCollider(cx, cz, w, d, ry, h = 1, kind = 'prop', shrink = 0) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    const hw = (w * c + d * s) / 2 - shrink, hd = (w * s + d * c) / 2 - shrink;
    return this.addCollider(cx - hw, cz - hd, cx + hw, cz + hd, h, kind);
  }
  addVisBlocker(x0, z0, x1, z1, h = 2.2) {
    this.visBlockers.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h });
  }

  // push a circle out of all colliders. returns true if collided
  collide(p, r) {
    let hit = false;
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.colliders) {
        if (p.x + r < c.x0 || p.x - r > c.x1 || p.z + r < c.z0 || p.z - r > c.z1) continue;
        const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1);
        let dx = p.x - nx, dz = p.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 > r * r) continue;
        hit = true;
        if (d2 < 1e-8) {
          // centre inside the box: push out along the smallest axis
          const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, bt = c.z1 - p.z;
          const m = Math.min(l, rr, t, bt);
          if (m === l) p.x = c.x0 - r; else if (m === rr) p.x = c.x1 + r; else if (m === t) p.z = c.z0 - r; else p.z = c.z1 + r;
        } else {
          const d = Math.sqrt(d2);
          p.x = nx + (dx / d) * r;
          p.z = nz + (dz / d) * r;
        }
      }
    }
    const B = this.bounds;
    p.x = clamp(p.x, B.x0 + r, B.x1 - r);
    p.z = clamp(p.z, B.z0 + r, B.z1 - r);
    return hit;
  }

  // Line of sight at eye height (only tall stuff blocks)
  los(x0, z0, x1, z1, minH = 1.45) {
    for (const c of this.colliders) {
      if (c.h < minH) continue;
      const t = segBox(x0, z0, x1, z1, c);
      if (t >= 0 && t < 0.999) {
        // ignore if we start inside (e.g. standing in a doorway edge)
        if (x0 >= c.x0 && x0 <= c.x1 && z0 >= c.z0 && z0 <= c.z1) continue;
        return false;
      }
    }
    for (const c of this.visBlockers) {
      const t = segBox(x0, z0, x1, z1, c);
      if (t >= 0) {
        const inside0 = x0 >= c.x0 && x0 <= c.x1 && z0 >= c.z0 && z0 <= c.z1;
        const inside1 = x1 >= c.x0 && x1 <= c.x1 && z1 >= c.z0 && z1 <= c.z1;
        if (inside1) return false; // target hidden inside cover
        if (!inside0) return false;
      }
    }
    return true;
  }
  inCover(x, z) {
    for (const c of this.visBlockers) if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) return true;
    return false;
  }

  // ---- spots ------------------------------------------------------------
  // type: what the activity is called; anim: action name; ry: facing angle
  addSpot(s) {
    const spot = {
      type: s.type || s.anim, anim: s.anim, x: s.x, z: s.z, ry: s.ry || 0, dur: s.dur || [6, 14],
      label: s.label || null, occupant: null, prop: s.prop || null, sit: !!s.sit, pair: null,
      player: s.player !== false, npc: s.npc !== false, after: s.after || null, y: s.y || 0,
    };
    this.spots.push(spot);
    return spot;
  }
  pairSpots(a, b) { a.pair = b; b.pair = a; }

  // ---- walls (separate meshes so they can fade when blocking the camera) ---
  wall(x0, z0, x1, z1, opts = {}) {
    const h = opts.h ?? 3.0, t = opts.t ?? 0.18;
    const horiz = Math.abs(z1 - z0) < 1e-3;
    const len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
    const doors = (opts.doors || []).slice().sort((a, b) => a.at - b.at);
    const windows = opts.windows || [];
    const segs = [];
    let cur = 0;
    for (const d of doors) {
      const a = d.at - d.w / 2, b2 = d.at + d.w / 2;
      if (a > cur) segs.push([cur, a, 0, h]);
      segs.push([a, b2, d.h ?? 2.3, h]); // lintel
      cur = b2;
    }
    if (cur < len) segs.push([cur, len, 0, h]);
    const sx = Math.min(x0, x1), sz = Math.min(z0, z1);
    const mat = (opts.mat || this.wallMat(opts.color || '#b8ab98', opts.tex)).clone();
    const group = new THREE.Group();
    const wb = new Builder();
    for (const [a, b2, y0, y1] of segs) {
      if (b2 - a < 0.01 || y1 - y0 < 0.01) continue;
      // windows cut into a solid segment
      const wins = windows.filter((w) => w.at > a && w.at < b2 && y0 === 0);
      const pieces = [];
      if (wins.length) {
        let c2 = a;
        for (const w of wins) {
          const wa = w.at - w.w / 2, wbb = w.at + w.w / 2;
          pieces.push([c2, wa, 0, h]);
          pieces.push([wa, wbb, 0, w.y0 ?? 0.9]);
          pieces.push([wa, wbb, w.y1 ?? 2.4, h]);
          c2 = wbb;
          this.windowFrame(horiz, sx, sz, x0, z0, wa, wbb, w.y0 ?? 0.9, w.y1 ?? 2.4, t, opts);
        }
        pieces.push([c2, b2, 0, h]);
      } else pieces.push([a, b2, y0, y1]);
      for (const [pa, pb, py0, py1] of pieces) {
        if (pb - pa < 0.01 || py1 - py0 < 0.01) continue;
        const L = pb - pa, H = py1 - py0, mid = (pa + pb) / 2;
        const g = new THREE.BoxGeometry(horiz ? L : t, H, horiz ? t : L);
        // world-scaled UVs
        const uv = g.attributes.uv;
        const pos = g.attributes.position, nrm = g.attributes.normal;
        for (let i = 0; i < uv.count; i++) {
          const nx = Math.abs(nrm.getX(i)), nz = Math.abs(nrm.getZ(i));
          const u = nx > 0.5 ? pos.getZ(i) : pos.getX(i);
          uv.setXY(i, (u + mid) / 2, (pos.getY(i) + py0 + H / 2) / 2);
          void nz;
        }
        const mesh = new THREE.Mesh(g, mat);
        if (horiz) mesh.position.set(sx + mid, py0 + H / 2, z0);
        else mesh.position.set(x0, py0 + H / 2, sz + mid);
        mesh.castShadow = true; mesh.receiveShadow = true;
        group.add(mesh);
        if (py0 === 0 && opts.base !== false) {
          // skirting board
          if (horiz) wb.box(L, 0.12, t + 0.03, opts.baseColor || '#5a4a3a', sx + mid, 0.06, z0);
          else wb.box(t + 0.03, 0.12, L, opts.baseColor || '#5a4a3a', x0, 0.06, sz + mid);
        }
        if (py1 === h && opts.trim !== false) {
          if (horiz) wb.box(L, 0.06, t + 0.04, opts.trimColor || '#e8e0d0', sx + mid, h - 0.03, z0);
          else wb.box(t + 0.04, 0.06, L, opts.trimColor || '#e8e0d0', x0, h - 0.03, sz + mid);
        }
        // collider for solid parts that reach the floor
        if (py0 === 0) {
          if (horiz) this.addCollider(sx + pa, z0 - t / 2, sx + pb, z0 + t / 2, py1 >= 1.5 ? h : py1, 'wall');
          else this.addCollider(x0 - t / 2, sz + pa, x0 + t / 2, sz + pb, py1 >= 1.5 ? h : py1, 'wall');
        }
      }
    }
    const trims = wb.build(this.mats);
    trims.traverse((m) => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      m.material.transparent = true;
      m.userData.fadeable = true;
    });
    group.add(trims);
    group.traverse((m) => { if (m.isMesh) m.userData.fadeable = true; });
    // record for camera fading
    const box = horiz ? { x0: sx, x1: sx + len, z0: z0 - t / 2, z1: z0 + t / 2, h } : { x0: x0 - t / 2, x1: x0 + t / 2, z0: sz, z1: sz + len, h };
    group.userData.box = box;
    group.userData.fade = 1;
    this.root.add(group);
    this.walls.push(group);
    // door frames (+ remember doorways so props can be kept clear of them)
    for (const d of doors) {
      this.doorFrame(horiz, sx, sz, z0, x0, d, t, opts);
      (this.doorways || (this.doorways = [])).push({ x: horiz ? sx + d.at : x0, z: horiz ? z0 : sz + d.at, horiz, w: d.w });
    }
    return group;
  }
  wallMat(color, tex) {
    const key = 'wall' + color + (tex ? tex.uuid : '');
    if (!this.mats[key]) {
      this.mats[key] = new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : color, map: tex || null, roughness: 0.92, transparent: true, opacity: 1 });
    }
    return this.mats[key];
  }
  windowFrame(horiz, sx, sz, x0, z0, a, b, y0, y1, t, opts) {
    const B = this.b;
    const L = b - a, mid = (a + b) / 2, H = y1 - y0;
    const fc = opts.frameColor || '#e8e4da';
    const px = horiz ? sx + mid : x0, pz = horiz ? z0 : sz + mid;
    const ry = horiz ? 0 : Math.PI / 2;
    const w = B.at(px, 0, pz, ry);
    w.box(L, 0.06, t + 0.1, fc, 0, y0, 0);
    w.box(L, 0.06, t + 0.06, fc, 0, y1, 0);
    w.box(0.06, H, t + 0.06, fc, -L / 2, (y0 + y1) / 2, 0);
    w.box(0.06, H, t + 0.06, fc, L / 2, (y0 + y1) / 2, 0);
    const n = Math.max(1, Math.round(L / 1.2));
    for (let i = 1; i < n; i++) w.box(0.04, H, 0.06, fc, -L / 2 + (L * i) / n, (y0 + y1) / 2, 0);
    w.box(L, 0.04, 0.06, fc, 0, y0 + H * 0.62, 0);
    w.box(L, H, 0.02, '#a8c8e0', 0, (y0 + y1) / 2, 0, { mat: 'glass' });
    if (opts.sill !== false) w.box(L + 0.1, 0.04, t + 0.22, fc, 0, y0 - 0.02, 0.05);
  }
  doorFrame(horiz, sx, sz, z0, x0, d, t, opts) {
    const fc = opts.doorFrame || '#6a4a30';
    const px = horiz ? sx + d.at : x0, pz = horiz ? z0 : sz + d.at;
    const ry = horiz ? 0 : Math.PI / 2;
    const f = this.b.at(px, 0, pz, ry);
    const dh = d.h ?? 2.3;
    f.box(0.08, dh, t + 0.06, fc, -d.w / 2 - 0.02, dh / 2, 0);
    f.box(0.08, dh, t + 0.06, fc, d.w / 2 + 0.02, dh / 2, 0);
    f.box(d.w + 0.2, 0.08, t + 0.06, fc, 0, dh + 0.02, 0);
    if (d.sign) {
      f.box(0.6, 0.18, 0.02, '#2a5a3a', 0, dh + 0.25, t / 2 + 0.02, { mat: 'glow' });
    }
  }

  // ---- lights -----------------------------------------------------------
  pointLight(x, y, z, color, intensity, dist, pool = true, poolSize = 3.2) {
    const l = new THREE.PointLight(color, intensity, dist, 1.6);
    l.position.set(x, y, z);
    this.root.add(l);
    this.lights.push(l);
    if (pool) this.lightPool(x, z, color, poolSize, 0.18);
    return l;
  }
  lightPool(x, z, color, size, opacity = 0.2, y = 0.012) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
      map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.renderOrder = 1;
    this.root.add(m);
    return m;
  }
  floor(x0, z0, x1, z1, tex, repeatScale = 1, y = 0, color = 0xffffff, roughness = 0.9) {
    const w = x1 - x0, d = z1 - z0;
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(w / repeatScale, d / repeatScale);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness, color }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }
  decal(x, z, w, d, tex, ry = 0, y = 0.015, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent: !!opts.transparent, depthWrite: !opts.transparent, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.set(-Math.PI / 2, 0, ry);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }

  // ---- loot & exit --------------------------------------------------------
  placeLoot(id, x, y, z, ry = 0, scale = 1) {
    const def = LOOT[id];
    const mesh = buildLoot(id);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.scale.setScalar(scale);
    this.root.add(mesh);
    const l = { id, name: def.name, value: def.value, x, y, z, ry, mesh, stolen: false, progress: 0, discovered: false };
    this.loot.push(l);
    return l;
  }
  setExit(x, z, ry, opts = {}) {
    this.exit = { x, z, ry, open: false, label: opts.label || 'Exit', onOpen: opts.onOpen || null };
    return this.exit;
  }

  // ---- finalize ---------------------------------------------------------
  finalize() {
    const g = this.b.build(this.mats);
    this.root.add(g);
    this.buildNav();
  }

  // ---- navigation grid --------------------------------------------------
  buildNav(cell = 0.5, r = 0.34) {
    const B = this.bounds;
    const nx = Math.ceil((B.x1 - B.x0) / cell), nz = Math.ceil((B.z1 - B.z0) / cell);
    const grid = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = B.x0 + (i + 0.5) * cell, z = B.z0 + (j + 0.5) * cell;
      let blocked = 0;
      for (const c of this.colliders) {
        if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) { blocked = 1; break; }
      }
      if (x < B.x0 + 0.4 || x > B.x1 - 0.4 || z < B.z0 + 0.4 || z > B.z1 - 0.4) blocked = 1;
      grid[j * nx + i] = blocked;
    }
    this.nav = { cell, nx, nz, grid, x0: B.x0, z0: B.z0 };
  }
  cellOf(x, z) {
    const N = this.nav;
    return [clamp(Math.floor((x - N.x0) / N.cell), 0, N.nx - 1), clamp(Math.floor((z - N.z0) / N.cell), 0, N.nz - 1)];
  }
  walkable(i, j) {
    const N = this.nav;
    return i >= 0 && j >= 0 && i < N.nx && j < N.nz && !N.grid[j * N.nx + i];
  }
  nearestWalkable(x, z) {
    const [ci, cj] = this.cellOf(x, z);
    if (this.walkable(ci, cj)) return [ci, cj];
    for (let rr = 1; rr < 12; rr++) {
      for (let dj = -rr; dj <= rr; dj++) for (let di = -rr; di <= rr; di++) {
        if (Math.abs(di) !== rr && Math.abs(dj) !== rr) continue;
        if (this.walkable(ci + di, cj + dj)) return [ci + di, cj + dj];
      }
    }
    return [ci, cj];
  }
  cellCenter(i, j) {
    const N = this.nav;
    return [N.x0 + (i + 0.5) * N.cell, N.z0 + (j + 0.5) * N.cell];
  }
  // grid line walk check
  clearLine(x0, z0, x1, z1) {
    const N = this.nav;
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.ceil(dist / (N.cell * 0.4));
    for (let s = 0; s <= steps; s++) {
      const t = s / Math.max(1, steps);
      const [i, j] = this.cellOf(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
      if (!this.walkable(i, j)) return false;
    }
    return true;
  }
  findPath(x0, z0, x1, z1) {
    const N = this.nav;
    const [si, sj] = this.nearestWalkable(x0, z0);
    const [ei, ej] = this.nearestWalkable(x1, z1);
    const nx = N.nx, total = N.nx * N.nz;
    const start = sj * nx + si, goal = ej * nx + ei;
    if (start === goal) return [[x1, z1]];
    const g = new Float32Array(total).fill(Infinity);
    const came = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const heap = [];
    const h = (i, j) => { const dx = Math.abs(i - ei), dz = Math.abs(j - ej); return (dx + dz) + (1.4142 - 2) * Math.min(dx, dz); };
    const push = (node, f) => {
      heap.push([f, node]);
      let k = heap.length - 1;
      while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
        }
      }
      return top;
    };
    g[start] = 0;
    push(start, h(si, sj));
    let found = false, iter = 0;
    while (heap.length && iter++ < 20000) {
      const [, cur] = pop();
      if (cur === goal) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const ci = cur % nx, cj = (cur / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (!this.walkable(ni, nj)) continue;
        if (di && dj && (!this.walkable(ci + di, cj) || !this.walkable(ci, cj + dj))) continue;
        const nn = nj * nx + ni;
        if (closed[nn]) continue;
        const ng = g[cur] + (di && dj ? 1.4142 : 1);
        if (ng < g[nn]) { g[nn] = ng; came[nn] = cur; push(nn, ng + h(ni, nj)); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let c = goal; c !== -1; c = came[c]) cells.push(c);
    cells.reverse();
    const pts = cells.map((c) => this.cellCenter(c % nx, (c / nx) | 0));
    pts[pts.length - 1] = [x1, z1];
    // string pulling
    const out = [];
    let anchor = [x0, z0];
    let k = 0;
    while (k < pts.length - 1) {
      let far = k + 1;
      for (let m = pts.length - 1; m > k + 1; m--) {
        if (this.clearLine(anchor[0], anchor[1], pts[m][0], pts[m][1])) { far = m; break; }
      }
      out.push(pts[far]);
      anchor = pts[far];
      k = far;
    }
    if (!out.length) out.push([x1, z1]);
    return out;
  }
  randomWalkablePoint(rng = Math.random, area = null) {
    const B = area || this.bounds;
    for (let tries = 0; tries < 60; tries++) {
      const x = B.x0 + rng() * (B.x1 - B.x0), z = B.z0 + rng() * (B.z1 - B.z0);
      const [i, j] = this.cellOf(x, z);
      if (this.walkable(i, j) && this.walkable(i + 1, j) && this.walkable(i - 1, j) && this.walkable(i, j + 1) && this.walkable(i, j - 1)) return [x, z];
    }
    return [this.spawn.x, this.spawn.z];
  }

  update(dt) {
    this.time += dt;
    for (const u of this.updaters) u(dt, this.time);
  }

  blobShadow() {
    return blobTex();
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
}
