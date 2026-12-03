// Smoothly skinned body parts.
// Limbs are swept tubes whose rings blend between neighbouring bones, so shoulders,
// elbows, hips and knees bend like one continuous body instead of stacked pieces.
import * as THREE from 'three';

const _c = new THREE.Color();
const Z = new THREE.Vector3(0, 0, 1);

export class SoftMesh {
  constructor() {
    this.pos = []; this.nrm = []; this.col = []; this.bw = []; this.idx = [];
  }
  get count() { return this.pos.length / 3; }
  vert(p, n, col, w) {
    this.pos.push(p.x, p.y, p.z);
    this.nrm.push(n.x, n.y, n.z);
    _c.set(col);
    this.col.push(_c.r, _c.g, _c.b);
    this.bw.push(w);
    return this.count - 1;
  }

  // rings: [{ c:[x,y,z], r, rz?, col, w:{ bone: weight } }]
  // Consecutive rings at the same centre make a crisp colour/radius step (cuffs, hems).
  tube(rings, o = {}) {
    const seg = o.seg || 18;
    const n = rings.length;
    const C = rings.map((r) => new THREE.Vector3(r.c[0], r.c[1], r.c[2]));
    // tangents (skip duplicate centres)
    const T = [];
    for (let i = 0; i < n; i++) {
      let a = i, b = i;
      while (a > 0 && C[a].distanceToSquared(C[i]) < 1e-10) a--;
      while (b < n - 1 && C[b].distanceToSquared(C[i]) < 1e-10) b++;
      if (a === i && i > 0) a = i - 1;
      const t = new THREE.Vector3().subVectors(C[b], C[a]);
      if (t.lengthSq() < 1e-12) t.set(0, -1, 0);
      T.push(t.normalize());
    }
    // cumulative length for radius slope
    const S = [0];
    for (let i = 1; i < n; i++) S.push(S[i - 1] + C[i].distanceTo(C[i - 1]));
    const slope = (i) => {
      let a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      if (S[b] - S[a] < 1e-6) return 0;
      return (rings[b].r - rings[a].r) / (S[b] - S[a]);
    };
    const u = new THREE.Vector3(), v = new THREE.Vector3(), p = new THREE.Vector3(), nn = new THREE.Vector3();
    const ringStart = [];
    for (let i = 0; i < n; i++) {
      const R = rings[i];
      const t = T[i];
      u.crossVectors(t, Z);
      if (u.lengthSq() < 1e-8) u.set(1, 0, 0);
      u.normalize();
      v.crossVectors(u, t).normalize();
      const rx = R.r, rz = R.rz ?? R.r;
      const sl = R.flat ? 0 : slope(i);
      const fo = R.fwd || 0; // push the ring forward/back (belly, calves)
      ringStart.push(this.count);
      for (let k = 0; k < seg; k++) {
        const th = (k / seg) * Math.PI * 2;
        const cs = Math.cos(th), sn = Math.sin(th);
        p.copy(C[i]).addScaledVector(u, cs * rx).addScaledVector(v, sn * rz + fo);
        nn.copy(u).multiplyScalar(cs / rx).addScaledVector(v, sn / rz).normalize().addScaledVector(t, -sl).normalize();
        if (R.flat) nn.copy(t).multiplyScalar(R.flat);
        this.vert(p, nn, R.col, R.w);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const a0 = ringStart[i], b0 = ringStart[i + 1];
      for (let k = 0; k < seg; k++) {
        const k1 = (k + 1) % seg;
        this.idx.push(a0 + k, b0 + k, a0 + k1);
        this.idx.push(b0 + k, b0 + k1, a0 + k1);
      }
    }
    // dome caps
    const cap = (i, dir) => {
      const R = rings[i];
      const t = T[i].clone().multiplyScalar(dir);
      const rx = R.r, rz = R.rz ?? R.r;
      u.crossVectors(T[i], Z); if (u.lengthSq() < 1e-8) u.set(1, 0, 0); u.normalize();
      v.crossVectors(u, T[i]).normalize();
      let prev = ringStart[i];
      const steps = [0.55, 0.85];
      for (const f of steps) {
        const ang = f * Math.PI / 2;
        const start = this.count;
        for (let k = 0; k < seg; k++) {
          const th = (k / seg) * Math.PI * 2;
          const cs = Math.cos(th), sn = Math.sin(th);
          p.copy(C[i]).addScaledVector(u, cs * rx * Math.cos(ang)).addScaledVector(v, sn * rz * Math.cos(ang) + (R.fwd || 0)).addScaledVector(t, Math.sin(ang) * Math.min(rx, rz) * 0.8);
          nn.copy(u).multiplyScalar(cs * Math.cos(ang)).addScaledVector(v, sn * Math.cos(ang)).addScaledVector(t, Math.sin(ang)).normalize();
          this.vert(p, nn, R.col, R.w);
        }
        for (let k = 0; k < seg; k++) {
          const k1 = (k + 1) % seg;
          if (dir > 0) { this.idx.push(prev + k, start + k, prev + k1); this.idx.push(start + k, start + k1, prev + k1); }
          else { this.idx.push(prev + k, prev + k1, start + k); this.idx.push(start + k, prev + k1, start + k1); }
        }
        prev = start;
      }
      p.copy(C[i]).addScaledVector(t, Math.min(rx, rz) * 0.8).addScaledVector(v, R.fwd || 0);
      const pole = this.vert(p, t, R.col, R.w);
      for (let k = 0; k < seg; k++) {
        const k1 = (k + 1) % seg;
        if (dir > 0) this.idx.push(prev + k, pole, prev + k1);
        else this.idx.push(prev + k, prev + k1, pole);
      }
    };
    if (o.capStart !== false) cap(0, -1);
    if (o.capEnd !== false) cap(n - 1, 1);
  }

  // Build a BufferGeometry with skin attributes. boneIndex: name -> index
  toGeometry(boneIndex) {
    const n = this.count;
    if (!n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = this.bw[i];
      const ent = Object.entries(w).filter((e) => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
      let tot = 0;
      for (const e of ent) tot += e[1];
      ent.forEach((e, j) => { si[i * 4 + j] = boneIndex[e[0]]; sw[i * 4 + j] = e[1] / tot; });
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const I = n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx);
    g.setIndex(new THREE.BufferAttribute(I, 1));
    return g;
  }
}

// smooth 0..1 blend weight between two bones around a joint
export function blend(a, b, s, s0, s1) {
  const t = Math.min(1, Math.max(0, (s - s0) / (s1 - s0)));
  const k = t * t * (3 - 2 * t);
  return { [a]: 1 - k, [b]: k };
}
