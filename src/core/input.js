// Keyboard + mouse + touch input. Produces a simple per-frame snapshot.
import { isTouchDevice } from './util.js';

export class Input {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0;
    this.dragging = false;
    this.locked = false;
    this.touch = isTouchDevice();
    this.joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
    this.look = { id: null, x: 0, y: 0 };
    this.btn = { interact: false, sprint: false };
    this.btnPressed = new Set();
    this.enabled = true;
    this.mx = 0; this.my = 0;
    this.sprint = false;
    this.emotePressed = [false, false, false, false];
    const block = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
    window.addEventListener('keydown', (e) => {
      if (block.includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.btn.interact = false; this.btn.sprint = false; });
    canvas.addEventListener('mousedown', (e) => {
      if (this.touch) return;
      this.dragging = true;
      if (this.onCanvasClick) this.onCanvasClick(e);
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (this.locked || this.dragging) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
    });
    canvas.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (this.onLockChange) this.onLockChange(this.locked);
    });
    // touch
    const tz = document.getElementById('touch-zone');
    if (tz) {
      tz.addEventListener('touchstart', (e) => this.touchStart(e), { passive: false });
      tz.addEventListener('touchmove', (e) => this.touchMove(e), { passive: false });
      tz.addEventListener('touchend', (e) => this.touchEnd(e), { passive: false });
      tz.addEventListener('touchcancel', (e) => this.touchEnd(e), { passive: false });
    }
  }

  touchStart(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.clientX < window.innerWidth * 0.45 && this.joy.id === null) {
        this.joy.id = t.identifier; this.joy.ox = t.clientX; this.joy.oy = t.clientY; this.joy.x = 0; this.joy.y = 0;
        this.showJoy(true, t.clientX, t.clientY);
      } else if (this.look.id === null) {
        this.look.id = t.identifier; this.look.x = t.clientX; this.look.y = t.clientY;
      }
    }
  }
  touchMove(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === this.joy.id) {
        let dx = t.clientX - this.joy.ox, dy = t.clientY - this.joy.oy;
        const R = 55, d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        this.joy.x = dx / R; this.joy.y = dy / R;
        this.moveKnob(dx, dy);
      } else if (t.identifier === this.look.id) {
        this.mouseDX += (t.clientX - this.look.x) * 1.6;
        this.mouseDY += (t.clientY - this.look.y) * 1.6;
        this.look.x = t.clientX; this.look.y = t.clientY;
      }
    }
  }
  touchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === this.joy.id) { this.joy.id = null; this.joy.x = 0; this.joy.y = 0; this.showJoy(false); }
      if (t.identifier === this.look.id) this.look.id = null;
    }
  }
  showJoy(on, x, y) {
    const j = document.getElementById('joy');
    if (!j) return;
    j.style.display = on ? 'block' : 'none';
    if (on) { j.style.left = x - 60 + 'px'; j.style.top = y - 60 + 'px'; this.moveKnob(0, 0); }
  }
  moveKnob(dx, dy) {
    const k = document.getElementById('joy-knob');
    if (k) k.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  // virtual buttons
  press(name) { this.btnPressed.add(name); }

  requestLock() {
    if (this.touch || this.locked) return;
    try { const r = this.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignore */ }
  }
  exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }

  // build the frame snapshot
  poll() {
    const k = this.keys;
    let mx = 0, my = 0;
    if (k.has('KeyW') || k.has('ArrowUp') || k.has('KeyZ')) my += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) my -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft') || k.has('KeyQ') && false) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (this.joy.id !== null) { mx = this.joy.x; my = -this.joy.y; }
    this.mx = mx; this.my = my;
    this.sprint = k.has('ShiftLeft') || k.has('ShiftRight') || this.btn.sprint;
    const P = this.pressed, B = this.btnPressed;
    this.jumpPressed = P.has('Space') || B.has('jump');
    this.interactPressed = P.has('KeyE') || P.has('KeyF') || B.has('interact');
    this.interactDown = k.has('KeyE') || k.has('KeyF') || this.btn.interact;
    this.smokePressed = P.has('KeyQ') || P.has('KeyG') || B.has('smoke');
    this.pausePressed = P.has('Escape') || P.has('KeyP');
    this.mapPressed = P.has('KeyM');
    for (let i = 0; i < 4; i++) this.emotePressed[i] = P.has('Digit' + (i + 1)) || P.has('Numpad' + (i + 1)) || B.has('emote' + i);
    const out = { mx, my, sprint: this.sprint, jumpPressed: this.jumpPressed, interactPressed: this.interactPressed, interactDown: this.interactDown, smokePressed: this.smokePressed, emotePressed: this.emotePressed.slice(), lookX: this.mouseDX, lookY: this.mouseDY, wheel: this.wheel, pausePressed: this.pausePressed };
    if (!this.enabled) { out.mx = 0; out.my = 0; out.sprint = false; out.jumpPressed = false; out.interactPressed = false; out.interactDown = false; out.emotePressed = [false, false, false, false]; out.smokePressed = false; }
    this.pressed.clear();
    this.btnPressed.clear();
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0;
    return out;
  }
}
