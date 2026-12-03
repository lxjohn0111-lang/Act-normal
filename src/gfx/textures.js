// Procedural canvas textures. Everything is generated at runtime - no image files.
import * as THREE from 'three';
import { makeRng } from '../core/util.js';

const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function tex(c, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function cached(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

function speckle(ctx, w, h, n, colors, rng, size = 2) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    const s = size * (0.5 + rng());
    ctx.fillRect(rng() * w, rng() * h, s, s);
  }
}

export function carpetTex(base = '#4a4038', pat = '#3d342d', key = 'carpet') {
  return cached(key + base, () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = makeRng(7);
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    speckle(x, 256, 256, 9000, ['rgba(0,0,0,0.13)', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.07)'], r, 1.6);
    x.strokeStyle = pat; x.lineWidth = 2; x.globalAlpha = 0.45;
    for (let i = 0; i < 256; i += 32) {
      for (let j = 0; j < 256; j += 32) {
        x.strokeRect(i + 4, j + 4, 24, 24);
      }
    }
    x.globalAlpha = 1;
    return tex(c, 1);
  });
}

export function woodTex(base = '#8a5a36', key = 'wood') {
  return cached(key + base, () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = makeRng(3);
    const col = new THREE.Color(base);
    for (let row = 0; row < 8; row++) {
      let off = (row % 2) * 96 + r() * 40;
      for (let i = -1; i < 3; i++) {
        const k = 0.86 + r() * 0.24;
        x.fillStyle = `rgb(${(col.r * 255 * k) | 0},${(col.g * 255 * k) | 0},${(col.b * 255 * k) | 0})`;
        x.fillRect(off + i * 128, row * 32, 128, 32);
        x.fillStyle = 'rgba(0,0,0,0.35)';
        x.fillRect(off + i * 128, row * 32, 2, 32);
      }
      x.fillStyle = 'rgba(0,0,0,0.3)';
      x.fillRect(0, row * 32, 256, 2);
      for (let g = 0; g < 7; g++) {
        x.strokeStyle = `rgba(40,20,10,${0.08 + r() * 0.1})`;
        x.beginPath();
        const y = row * 32 + 4 + r() * 24;
        x.moveTo(0, y);
        for (let s = 0; s <= 256; s += 32) x.lineTo(s, y + Math.sin(s * 0.05 + g) * 2);
        x.stroke();
      }
    }
    return tex(c, 1);
  });
}

export function tileTex(a = '#d8d2c6', b = '#b9b2a4', key = 'tile', n = 4) {
  return cached(key + a + b + n, () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = makeRng(11);
    const s = 256 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? a : b;
      x.fillRect(i * s, j * s, s, s);
    }
    // marble veins
    x.globalAlpha = 0.18;
    for (let v = 0; v < 26; v++) {
      x.strokeStyle = r() > 0.5 ? '#7a756c' : '#ffffff';
      x.lineWidth = 0.6 + r() * 1.4;
      x.beginPath();
      let px = r() * 256, py = r() * 256;
      x.moveTo(px, py);
      for (let k = 0; k < 8; k++) { px += (r() - 0.5) * 60; py += (r() - 0.3) * 40; x.lineTo(px, py); }
      x.stroke();
    }
    x.globalAlpha = 1;
    x.strokeStyle = 'rgba(60,50,40,0.35)'; x.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, 256); x.stroke();
      x.beginPath(); x.moveTo(0, i * s); x.lineTo(256, i * s); x.stroke();
    }
    return tex(c, 1);
  });
}

export function groundTex(base = '#2e3b2a', key = 'ground') {
  return cached(key + base, () => {
    const c = canvas(512, 512), x = c.getContext('2d'), r = makeRng(5);
    x.fillStyle = base; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      const px = r() * 512, py = r() * 512, rad = 30 + r() * 90;
      x.save(); x.translate(px, py); x.scale(rad, rad);
      g.addColorStop(0, r() > 0.5 ? 'rgba(80,70,40,0.16)' : 'rgba(10,30,10,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore();
    }
    speckle(x, 512, 512, 14000, ['rgba(0,0,0,0.12)', 'rgba(120,140,80,0.1)', 'rgba(255,255,200,0.04)'], r, 2);
    return tex(c, 1);
  });
}

export function dirtTex(key = 'dirt') {
  return cached(key, () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = makeRng(9);
    x.fillStyle = '#5c4632'; x.fillRect(0, 0, 256, 256);
    speckle(x, 256, 256, 6000, ['rgba(0,0,0,0.18)', 'rgba(160,130,90,0.15)', 'rgba(30,20,10,0.2)'], r, 3);
    return tex(c, 1);
  });
}

export function wallTex(base = '#b8ab98', key = 'wall', stripe = null) {
  return cached(key + base + stripe, () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = makeRng(13);
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    if (stripe) {
      x.fillStyle = stripe;
      for (let i = 0; i < 256; i += 32) x.fillRect(i, 0, 12, 256);
    }
    speckle(x, 256, 256, 5000, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.05)'], r, 2);
    return tex(c, 1);
  });
}

export function glowTex() {
  return cached('glow', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return tex(c, 1, false);
  });
}

export function blobTex() {
  return cached('blob', () => {
    const c = canvas(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return tex(c, 1, false);
  });
}

export function screenTex(kind = 'code', seed = 1) {
  return cached('screen' + kind + seed, () => {
    const c = canvas(128, 96), x = c.getContext('2d'), r = makeRng(seed);
    if (kind === 'code') {
      x.fillStyle = '#10202c'; x.fillRect(0, 0, 128, 96);
      for (let i = 0; i < 14; i++) {
        let px = 6 + (r() * 3 | 0) * 8;
        const cols = ['#7fd4ff', '#ffd27f', '#9cff9c', '#ff8fa8', '#d9d9d9'];
        while (px < 120 && r() > 0.15) {
          const w = 6 + r() * 22;
          x.fillStyle = cols[(r() * cols.length) | 0];
          x.fillRect(px, 6 + i * 6, w, 3);
          px += w + 4;
        }
      }
    } else if (kind === 'sheet') {
      x.fillStyle = '#eef3ee'; x.fillRect(0, 0, 128, 96);
      x.fillStyle = '#2f8f4f'; x.fillRect(0, 0, 128, 10);
      x.strokeStyle = '#b9c9bb';
      for (let i = 0; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 10); x.lineTo(i, 96); x.stroke(); }
      for (let j = 10; j < 96; j += 7) { x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke(); }
      x.fillStyle = '#3a3a3a';
      for (let k = 0; k < 40; k++) x.fillRect(((r() * 8) | 0) * 16 + 3, 12 + ((r() * 12) | 0) * 7, 8 + r() * 4, 2);
    } else if (kind === 'chart') {
      x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 128, 96);
      const cols = ['#e0614a', '#4a90e0', '#f0b030', '#50b070'];
      for (let i = 0; i < 7; i++) {
        const h = 15 + r() * 60;
        x.fillStyle = cols[i % 4];
        x.fillRect(10 + i * 16, 86 - h, 11, h);
      }
      x.strokeStyle = '#333'; x.beginPath(); x.moveTo(6, 86); x.lineTo(124, 86); x.stroke();
    } else if (kind === 'game') {
      const g = x.createLinearGradient(0, 0, 0, 96);
      g.addColorStop(0, '#5ec8ff'); g.addColorStop(1, '#a8e8ff');
      x.fillStyle = g; x.fillRect(0, 0, 128, 96);
      x.fillStyle = '#4caf50'; x.fillRect(0, 70, 128, 26);
      x.fillStyle = '#ff5050'; x.fillRect(40, 56, 10, 14);
      x.fillStyle = '#ffd040'; x.beginPath(); x.arc(100, 20, 9, 0, 7); x.fill();
    } else if (kind === 'cctv') {
      x.fillStyle = '#1b2420'; x.fillRect(0, 0, 128, 96);
      for (let q = 0; q < 4; q++) {
        x.fillStyle = `rgb(${40 + q * 10},${60 + q * 8},${50})`;
        x.fillRect((q % 2) * 64 + 2, ((q / 2) | 0) * 48 + 2, 60, 44);
        x.fillStyle = 'rgba(200,255,200,0.3)';
        x.fillRect((q % 2) * 64 + 10 + r() * 30, ((q / 2) | 0) * 48 + 20, 6, 14);
      }
      x.fillStyle = '#ff3030'; x.fillRect(118, 4, 6, 6);
    } else if (kind === 'tv') {
      const g = x.createLinearGradient(0, 0, 128, 96);
      g.addColorStop(0, '#2a3f7a'); g.addColorStop(1, '#7a3f6a');
      x.fillStyle = g; x.fillRect(0, 0, 128, 96);
      x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.fillText('Q4 GOALS', 22, 30);
      x.fillStyle = '#ffd34d'; x.fillRect(20, 44, 88, 6); x.fillRect(20, 58, 60, 6); x.fillRect(20, 72, 74, 6);
    }
    // scanline sheen
    x.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 96; i += 3) x.fillRect(0, i, 128, 1);
    const t = tex(c, 1);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function skylineTex() {
  return cached('skyline', () => {
    const c = canvas(1024, 256), x = c.getContext('2d'), r = makeRng(21);
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0d1022'); g.addColorStop(0.55, '#2b2547'); g.addColorStop(1, '#6b4a5a');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.7})`; x.fillRect(r() * 1024, r() * 110, 1.5, 1.5); }
    for (let layer = 0; layer < 2; layer++) {
      let px = 0;
      while (px < 1024) {
        const w = 30 + r() * 70, h = (layer ? 60 : 100) + r() * (layer ? 90 : 120);
        x.fillStyle = layer ? '#141428' : '#232340';
        x.fillRect(px, 256 - h, w, h);
        for (let wy = 256 - h + 6; wy < 250; wy += 9) for (let wx = px + 4; wx < px + w - 5; wx += 8) {
          if (r() < (layer ? 0.35 : 0.2)) { x.fillStyle = r() > 0.3 ? '#ffd88a' : '#9fd0ff'; x.fillRect(wx, wy, 4, 5); }
        }
        px += w + r() * 6;
      }
    }
    const t = tex(c, 1);
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function whiteboardTex() {
  return cached('wb', () => {
    const c = canvas(256, 128), x = c.getContext('2d'), r = makeRng(31);
    x.fillStyle = '#f7f7f2'; x.fillRect(0, 0, 256, 128);
    x.lineWidth = 3; x.lineCap = 'round';
    const cols = ['#2050c0', '#c02a2a', '#1f8a3a', '#222'];
    x.strokeStyle = cols[0];
    x.font = 'bold 20px sans-serif'; x.fillStyle = cols[3]; x.fillText('THE PLAN', 14, 26);
    x.strokeStyle = cols[1];
    x.beginPath(); x.arc(70, 76, 26, 0, 6.28); x.stroke();
    x.beginPath(); x.moveTo(96, 76); x.lineTo(160, 60); x.stroke();
    x.beginPath(); x.moveTo(150, 52); x.lineTo(162, 60); x.lineTo(150, 68); x.stroke();
    x.strokeStyle = cols[2];
    x.strokeRect(166, 40, 70, 46);
    x.fillStyle = cols[2]; x.font = '14px sans-serif'; x.fillText('$$$', 186, 68);
    x.strokeStyle = cols[0];
    for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(20, 104 + i * 6); x.lineTo(20 + 60 + r() * 120, 104 + i * 6); x.stroke(); }
    return tex(c, 1);
  });
}

// Procedural paintings for galleries and walls.
export function paintingTex(seed = 1, style = 'abstract') {
  return cached('paint' + seed + style, () => {
    const c = canvas(192, 192), x = c.getContext('2d'), r = makeRng(seed);
    const pal = [
      ['#e8c170', '#d0603a', '#3b6a8a', '#f4ead5', '#2a2a35'],
      ['#7bb08f', '#e9d8a6', '#ee9b00', '#ca6702', '#005f73'],
      ['#f2cc8f', '#81b29a', '#e07a5f', '#3d405b', '#f4f1de'],
      ['#ffcdb2', '#e5989b', '#6d6875', '#b5838d', '#ffb4a2'],
    ][seed % 4];
    if (style === 'landscape') {
      const g = x.createLinearGradient(0, 0, 0, 120);
      g.addColorStop(0, pal[2]); g.addColorStop(1, pal[3]);
      x.fillStyle = g; x.fillRect(0, 0, 192, 192);
      x.fillStyle = pal[0]; x.beginPath(); x.arc(40 + r() * 110, 50, 16, 0, 7); x.fill();
      for (let l = 0; l < 3; l++) {
        x.fillStyle = pal[(l + 1) % 5];
        x.beginPath(); x.moveTo(0, 192);
        for (let i = 0; i <= 192; i += 16) x.lineTo(i, 100 + l * 30 + Math.sin(i * 0.03 + r() * 6) * 20);
        x.lineTo(192, 192); x.fill();
      }
    } else if (style === 'portrait') {
      x.fillStyle = pal[4]; x.fillRect(0, 0, 192, 192);
      const g = x.createRadialGradient(96, 80, 10, 96, 96, 120);
      g.addColorStop(0, pal[3]); g.addColorStop(1, pal[4]);
      x.fillStyle = g; x.fillRect(0, 0, 192, 192);
      x.fillStyle = pal[1]; x.beginPath(); x.ellipse(96, 190, 60, 70, 0, 0, 7); x.fill();
      x.fillStyle = '#f0c8a0'; x.beginPath(); x.ellipse(96, 86, 34, 42, 0, 0, 7); x.fill();
      x.fillStyle = pal[0]; x.beginPath(); x.ellipse(96, 56, 38, 22, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(84, 84, 4, 0, 7); x.arc(108, 84, 4, 0, 7); x.fill();
      x.strokeStyle = '#7a3a2a'; x.lineWidth = 3; x.beginPath(); x.arc(96, 100, 10, 0.2, Math.PI - 0.2); x.stroke();
    } else if (style === 'duck') {
      x.fillStyle = '#3d4a3a'; x.fillRect(0, 0, 192, 192);
      const g = x.createRadialGradient(96, 70, 10, 96, 96, 130);
      g.addColorStop(0, '#9a8a5a'); g.addColorStop(1, '#2a2a22');
      x.fillStyle = g; x.fillRect(0, 0, 192, 192);
      x.fillStyle = '#3a2a2a'; x.beginPath(); x.ellipse(96, 190, 62, 64, 0, 0, 7); x.fill();
      x.fillStyle = '#f5e7a0'; x.beginPath(); x.ellipse(96, 86, 36, 40, 0, 0, 7); x.fill();
      x.fillStyle = '#f0902a'; x.beginPath(); x.ellipse(96, 102, 22, 9, 0, 0, 7); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.arc(84, 78, 4, 0, 7); x.arc(108, 78, 4, 0, 7); x.fill();
    } else {
      x.fillStyle = pal[3]; x.fillRect(0, 0, 192, 192);
      for (let i = 0; i < 9; i++) {
        x.fillStyle = pal[(r() * 5) | 0];
        x.globalAlpha = 0.85;
        const t = r();
        if (t < 0.4) { x.beginPath(); x.arc(r() * 192, r() * 192, 15 + r() * 50, 0, 7); x.fill(); }
        else if (t < 0.75) x.fillRect(r() * 150, r() * 150, 20 + r() * 80, 20 + r() * 80);
        else { x.beginPath(); x.moveTo(r() * 192, r() * 192); x.lineTo(r() * 192, r() * 192); x.lineTo(r() * 192, r() * 192); x.fill(); }
      }
      x.globalAlpha = 1;
    }
    // canvas grain
    speckle(x, 192, 192, 1500, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.05)'], r, 2);
    const t = tex(c, 1);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function signTex(text, bg = '#1e3a2a', fg = '#ffffff', w = 256, h = 64, font = 'bold 34px "Lilita One", sans-serif') {
  return cached('sign' + text + bg + fg + w + h, () => {
    const c = canvas(w, h), x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 2);
    const t = tex(c, 1);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function clockTex() {
  return cached('clock', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#f6f2e8'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
    x.fillStyle = '#222';
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      x.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 2, 4, 4);
    }
    x.strokeStyle = '#222'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 28); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(92, 74); x.stroke();
    const t = tex(c, 1);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function lineupTex() {
  return cached('lineup', () => {
    const c = canvas(512, 512), x = c.getContext('2d'), r = makeRng(77);
    x.fillStyle = '#9a968c'; x.fillRect(0, 0, 512, 512);
    speckle(x, 512, 512, 12000, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.05)', 'rgba(60,40,20,0.06)'], r, 3);
    // stains
    for (let i = 0; i < 14; i++) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      x.save(); x.translate(r() * 512, r() * 512); x.scale(20 + r() * 60, 20 + r() * 60);
      g.addColorStop(0, 'rgba(70,50,30,0.15)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    }
    // height lines: 512px = 2.56m => 200px per metre
    x.fillStyle = 'rgba(30,30,30,0.85)';
    x.font = 'bold 18px "Lilita One", sans-serif';
    for (let i = 0; i <= 30; i++) {
      const y = 512 - i * 16.9;
      const major = i % 3 === 0;
      x.fillRect(0, y - (major ? 2 : 1), 512, major ? 4 : 2);
      if (major) {
        const ft = 3 + Math.floor(i / 6) / 1, inch = (i % 6) * 2;
        x.fillText(`${Math.floor(i / 6) + 2}'${inch}"`, 6, y - 6);
        x.fillText(`${Math.floor(i / 6) + 2}'${inch}"`, 450, y - 6);
        void ft;
      }
    }
    const t = tex(c, 1);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function posterTex(seed = 1, title = 'TEAMWORK') {
  return cached('poster' + seed + title, () => {
    const c = canvas(128, 176), x = c.getContext('2d'), r = makeRng(seed);
    const pals = [['#1d3557', '#f1faee', '#e63946'], ['#264653', '#e9c46a', '#f4a261'], ['#3d405b', '#f4f1de', '#81b29a']];
    const p = pals[seed % 3];
    x.fillStyle = p[0]; x.fillRect(0, 0, 128, 176);
    const g = x.createLinearGradient(0, 20, 0, 130);
    g.addColorStop(0, p[2]); g.addColorStop(1, p[0]);
    x.fillStyle = g; x.fillRect(10, 10, 108, 120);
    x.fillStyle = p[1];
    x.beginPath(); x.moveTo(20, 130); x.lineTo(50 + r() * 20, 50); x.lineTo(80, 100); x.lineTo(95, 70); x.lineTo(118, 130); x.fill();
    x.font = 'bold 16px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText(title, 64, 152);
    x.font = '8px sans-serif'; x.fillText('together we achieve more', 64, 166);
    const t = tex(c, 1);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export function starSpriteTex() {
  return cached('starsprite', () => {
    const c = canvas(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,245,200,0.8)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(255,255,255,0.9)';
    x.fillRect(31, 4, 2, 56); x.fillRect(4, 31, 56, 2);
    return tex(c, 1, false);
  });
}

export function smokeTex() {
  return cached('smoke', () => {
    const c = canvas(64, 64), x = c.getContext('2d'), r = makeRng(4);
    for (let i = 0; i < 6; i++) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      x.save(); x.translate(20 + r() * 24, 20 + r() * 24); x.scale(14 + r() * 10, 14 + r() * 10);
      g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    }
    return tex(c, 1, false);
  });
}
