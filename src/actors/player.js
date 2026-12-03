// The player-controlled thief. Moves like everyone else - the whole trick is to not stand out.
import { clamp } from '../core/util.js';

export const EMOTE_KEYS = ['wave', 'phone', 'stretch', 'dance'];

export class Player {
  constructor(game, person) {
    this.game = game;
    this.p = person;
    this.state = 'free';
    this.stamina = 1;
    this.emote = null;
    this.stealT = 0;
    this.stealTarget = null;
    this.target = null; // current interact candidate
    this.idleT = 0;
    this.jumpT = 0;
    this.running = false;
    this.hidden = false;
    this.spot = null;
    this.walkSpeed = 1.45;
    this.runSpeed = 4.4;
    this.boothT = 0;
    this.bumpT = 0;
  }

  get stealing() { return this.state === 'steal'; }
  get blending() {
    return this.state === 'act' || (this.emote && this.p.speed < 0.3) || this.state === 'enter';
  }

  findTarget() {
    const g = this.game, L = g.level, p = this.p;
    const px = p.pos.x, pz = p.pos.z;
    let best = null, bd = 1e9;
    for (const l of L.loot) {
      if (l.stolen) continue;
      const d = Math.hypot(l.x - px, l.z - pz);
      if (d < 1.45 && d < bd) { bd = d; best = { kind: 'loot', obj: l, label: `Steal ${l.name}`, hold: true }; }
    }
    if (best) return best;
    if (L.exit && L.exit.open) {
      const d = Math.hypot(L.exit.x - px, L.exit.z - pz);
      if (d < 2.0) return { kind: 'exit', obj: L.exit, label: 'Escape!' };
    }
    for (const b of L.disguises) {
      const d = Math.hypot(b.x - px, b.z - pz);
      if (d < 1.3 && d < bd) { bd = d; best = { kind: 'booth', obj: b, label: 'Change disguise' }; }
    }
    if (best) return best;
    for (const s of L.spots) {
      if (s.occupant || !s.player) continue;
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < 1.15 && d < bd) { bd = d; best = { kind: 'spot', obj: s, label: s.label || 'Act natural' }; }
    }
    return best;
  }

  cancelEmote() {
    if (this.emote) { this.emote = null; this.p.play(null); }
  }

  leaveSpot() {
    const s = this.spot, p = this.p;
    if (!s) return;
    p.play(null);
    this.state = 'exit';
    this.enterT = 0;
    const back = s.sit ? 0.62 : 0.0;
    this.from = [p.pos.x, p.pos.z];
    this.to = [s.x + Math.sin(s.ry) * back, s.z + Math.cos(s.ry) * back];
    p.spot = null;
  }

  update(dt, inp) {
    const g = this.game, p = this.p;
    this.jumpT -= dt;
    this.bumpT -= dt;
    // movement intent in world space
    const cy = g.camYaw;
    const fx = -Math.sin(cy), fz = -Math.cos(cy);
    const rx = -fz, rz = fx;
    let mx = inp.mx * rx + inp.my * fx, mz = inp.mx * rz + inp.my * fz;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    const moving = ml > 0.15;

    this.target = this.state === 'free' || this.state === 'steal' ? this.findTarget() : null;

    switch (this.state) {
      case 'free': {
        let sp = this.walkSpeed * Math.min(1, ml / 0.95 + 0.0);
        this.running = false;
        if (inp.sprint && moving && this.stamina > 0.02) {
          sp = this.runSpeed * g.upg.runMul;
          this.running = true;
          this.stamina = Math.max(0, this.stamina - dt / g.upg.stamina);
        } else this.stamina = Math.min(1, this.stamina + dt / 4.5);
        if (moving && this.emote && !['phone'].includes(this.emote)) this.cancelEmote();
        p.move(dt, mx * sp, mz * sp, this.running ? 9 : 12);
        if (moving) this.idleT = 0; else if (!this.emote) this.idleT += dt;
        if (inp.jumpPressed && p.jump()) { this.jumpT = 0.8; g.onJump(); this.cancelEmote(); }
        for (let i = 0; i < 4; i++) if (inp.emotePressed[i]) this.toggleEmote(EMOTE_KEYS[i]);
        // interact
        const t = this.target;
        if (t && inp.interactDown && t.kind === 'loot' && p.grounded) {
          this.state = 'steal';
          this.stealTarget = t.obj;
          this.cancelEmote();
          p.play('steal');
          g.audio.rustle();
        } else if (t && inp.interactPressed) {
          if (t.kind === 'spot') {
            const s = t.obj;
            s.occupant = p;
            this.spot = s;
            this.cancelEmote();
            this.state = 'enter';
            this.enterT = 0;
            this.from = [p.pos.x, p.pos.z];
            p.noCollide = true;
          } else if (t.kind === 'booth') {
            this.state = 'booth';
            this.boothT = 1.6;
            this.hidden = true;
            p.group.visible = false;
            p.noCollide = true;
            p.pos.x = t.obj.x - Math.sin(t.obj.ry) * 1.0;
            p.pos.z = t.obj.z - Math.cos(t.obj.ry) * 1.0;
            this.boothObj = t.obj;
            g.onEnterBooth();
          } else if (t.kind === 'exit') {
            g.onEscape();
          }
        }
        if (inp.smokePressed) g.useSmoke();
        break;
      }
      case 'steal': {
        const l = this.stealTarget;
        p.move(dt, 0, 0);
        p.lookLock = true;
        p.faceTo(l.x, l.z);
        this.stamina = Math.min(1, this.stamina + dt / 5);
        if (!inp.interactDown || moving || l.stolen) {
          this.state = 'free';
          p.lookLock = false;
          p.play(null);
          break;
        }
        l.progress = (l.progress || 0) + dt / (g.stealTime(l));
        if (l.progress >= 1) {
          l.progress = 1;
          this.state = 'free';
          p.lookLock = false;
          p.play(null);
          g.onSteal(l);
        }
        break;
      }
      case 'enter': {
        const s = this.spot;
        this.enterT += dt * 2.6;
        const k = Math.min(1, this.enterT);
        p.pos.x = this.from[0] + (s.x - this.from[0]) * k;
        p.pos.z = this.from[1] + (s.z - this.from[1]) * k;
        p.vx = 0; p.vz = 0; p.speed = k < 1 ? 1 : 0;
        p.lookLock = true;
        p.targetYaw = s.ry;
        if (k >= 1) { p.spot = s; p.play(s.anim); this.state = 'act'; g.onUseSpot(s); }
        break;
      }
      case 'act': {
        p.speed = 0;
        this.idleT = 0;
        this.stamina = Math.min(1, this.stamina + dt / 4);
        if (moving || inp.interactPressed || inp.jumpPressed) this.leaveSpot();
        break;
      }
      case 'exit': {
        this.enterT += dt * 2.6;
        const k = Math.min(1, this.enterT);
        p.pos.x = this.from[0] + (this.to[0] - this.from[0]) * k;
        p.pos.z = this.from[1] + (this.to[1] - this.from[1]) * k;
        p.speed = k < 1 ? 0.8 : 0;
        if (k >= 1) {
          p.noCollide = false;
          p.lookLock = false;
          if (this.spot && this.spot.occupant === p) this.spot.occupant = null;
          this.spot = null;
          this.state = 'free';
        }
        break;
      }
      case 'booth': {
        this.boothT -= dt;
        if (this.boothT <= 0) {
          const b = this.boothObj;
          p.pos.x = b.x; p.pos.z = b.z;
          p.yaw = p.targetYaw = b.ry;
          p.group.visible = true;
          p.noCollide = false;
          this.hidden = false;
          this.state = 'free';
          g.onExitBooth();
        }
        break;
      }
      case 'busted':
      case 'escaped':
        p.move(dt, 0, 0);
        break;
    }
  }

  toggleEmote(name) {
    if (this.emote === name) { this.cancelEmote(); return; }
    this.emote = name;
    this.p.play(name);
    this.game.onEmote(name);
  }

  forceFree() {
    const p = this.p;
    if (this.spot && this.spot.occupant === p) this.spot.occupant = null;
    this.spot = null;
    p.spot = null;
    p.noCollide = false;
    p.lookLock = false;
    p.play(null);
    p.group.visible = true;
    this.hidden = false;
    this.emote = null;
    this.state = 'free';
    this.stamina = clamp(this.stamina, 0.3, 1);
  }
}
