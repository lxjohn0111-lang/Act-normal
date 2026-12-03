// NPC brains: wander between activity spots, chat with each other, react to chaos.
import { rand, clamp } from '../core/util.js';

export class PathAgent {
  constructor(person) {
    this.p = person;
    this.path = null;
    this.i = 0;
    this.stuck = 0;
    this.goal = null;
    this.lastX = 0; this.lastZ = 0;
  }
  goTo(level, x, z) {
    this.goal = [x, z];
    this.path = level.findPath(this.p.pos.x, this.p.pos.z, x, z) || [[x, z]];
    this.i = 0;
    this.stuck = 0;
    return !!this.path;
  }
  // returns true when arrived
  step(dt, speed, arriveDist = 0.25) {
    const p = this.p;
    if (!this.path) { p.move(dt, 0, 0); return true; }
    let tgt = this.path[this.i];
    let dx = tgt[0] - p.pos.x, dz = tgt[1] - p.pos.z;
    let d = Math.hypot(dx, dz);
    const last = this.i >= this.path.length - 1;
    if (d < (last ? arriveDist : 0.45)) {
      if (last) { p.move(dt, 0, 0, 14); this.path = null; return true; }
      this.i++;
      tgt = this.path[this.i];
      dx = tgt[0] - p.pos.x; dz = tgt[1] - p.pos.z; d = Math.hypot(dx, dz);
    }
    let sp = speed;
    if (last && d < 0.8) sp = Math.max(0.5, speed * d / 0.8);
    // separation from nearby people
    let sx = 0, sz = 0;
    const g = p.game;
    for (const o of g.people) {
      if (o === p || o.hidden) continue;
      const ox = p.pos.x - o.pos.x, oz = p.pos.z - o.pos.z;
      const od = ox * ox + oz * oz;
      if (od < 0.55 && od > 1e-4) { const k = (0.75 - Math.sqrt(od)) * 2.2; sx += ox * k; sz += oz * k; }
    }
    p.move(dt, (dx / d) * sp + sx, (dz / d) * sp + sz);
    // stuck detection
    const moved = Math.hypot(p.pos.x - this.lastX, p.pos.z - this.lastZ);
    this.lastX = p.pos.x; this.lastZ = p.pos.z;
    if (moved < speed * dt * 0.2) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt);
    return false;
  }
}

const LINES = {
  office: ['Is it Friday yet?', 'Who stole my yogurt?', 'Per my last email...', 'Synergy!', 'Reply all? Really?', 'Coffee. Need coffee.', 'Nice tie!', 'Meeting at 3?', 'Did you see the game?', 'My printer hates me.', 'Love the new carpet.', "Let's circle back.", 'Is that a new haircut?', 'I am SO busy.'],
  camp: ["S'mores anyone?", 'Did you hear that?', 'Mosquitos...', 'Beautiful night.', 'Ghost stories at 10!', "Where's my flashlight?", 'I love camping!', 'Is that a bear?', 'Pass the marshmallows.', 'The stars are amazing.'],
  museum: ['Fascinating...', 'My kid could paint that.', 'Is that a duck?', 'Very postmodern.', "Where's the gift shop?", 'Look at the brushwork!', 'So... old.', 'Is that real gold?', 'Shh, this is a museum.', 'Hmm, profound.'],
  gala: ['Darling!', 'Champagne?', 'Love this song!', 'Who invited HIM?', 'Lovely evening.', 'Is that real gold?', 'Mwah mwah!', 'Fabulous!', 'Simply divine.', 'Try the caviar!'],
};
export const BUMP_LINES = ['Hey, watch it!', 'Excuse you!', 'Rude!', 'Ow!', 'Careful!', 'Hey!'];
const EMOTES = ['phone', 'text', 'stretch', 'lookAround', 'wave', 'listen'];

export class NPC {
  constructor(game, person, opts = {}) {
    this.game = game;
    this.p = person;
    this.agent = new PathAgent(person);
    this.state = 'think';
    this.t = rand.range(0.2, 2.5);
    this.walkSpeed = rand.range(1.15, 1.45);
    this.spot = null;
    this.partner = null;
    this.talkT = 0;
    this.sayT = rand.range(4, 16);
    this.noticeT = 0;
    this.witnessCd = 0;
    this.bumpCd = 0;
    this.theme = opts.theme || 'office';
    this.role = opts.role || null; // 'janitor', 'waiter', 'dancer'
    this.lookAt = null;
    this.lookT = 0;
    this.leaving = null;
  }

  free() {
    if (this.spot) { if (this.spot.occupant === this.p) this.spot.occupant = null; this.spot = null; }
    if (this.partner) { const o = this.partner; this.partner = null; if (o.partner === this) { o.partner = null; o.endTalk(); } }
  }

  decide() {
    const g = this.game, L = g.level, p = this.p;
    if (this.role === 'janitor' && Math.random() < 0.6) {
      const [x, z] = L.randomWalkablePoint(Math.random);
      this.agent.goTo(L, x, z);
      p.forcedProp = 'broom';
      this.state = 'walk';
      this.after = 'sweep';
      return;
    }
    if (this.role === 'waiter') {
      p.forcedProp = 'tray';
    }
    const r = Math.random();
    if (r < 0.62) {
      const cands = L.spots.filter((s) => !s.occupant && s.npc && Math.hypot(s.x - p.pos.x, s.z - p.pos.z) < 22 && !(this.lastSpot === s));
      if (cands.length) {
        const s = cands[Math.floor(Math.random() * cands.length)];
        s.occupant = p;
        this.spot = s;
        this.lastSpot = s;
        this.agent.goTo(L, s.x, s.z);
        this.state = 'walk';
        return;
      }
    }
    if (r < 0.8 || L.wander.length === 0) {
      const area = L.wander.length ? L.wander[Math.floor(Math.random() * L.wander.length)] : null;
      const [x, z] = L.randomWalkablePoint(Math.random, area);
      this.agent.goTo(L, x, z);
      this.state = 'walk';
      this.after = Math.random() < 0.35 ? EMOTES[Math.floor(Math.random() * EMOTES.length)] : null;
      return;
    }
    if (r < 0.9) {
      // find a chat partner
      for (const n of g.npcs) {
        if (n === this || n.state !== 'think' || n.partner) continue;
        const d = n.p.dist(p);
        if (d < 7 && d > 0.5) {
          this.partner = n; n.partner = this;
          const mx = (n.p.pos.x + p.pos.x) / 2, mz = (n.p.pos.z + p.pos.z) / 2;
          const dx = (n.p.pos.x - p.pos.x) / d, dz = (n.p.pos.z - p.pos.z) / d;
          this.agent.goTo(L, mx - dx * 0.55, mz - dz * 0.55);
          n.agent.goTo(L, mx + dx * 0.55, mz + dz * 0.55);
          this.state = 'walkTalk'; n.state = 'walkTalk';
          return;
        }
      }
    }
    // emote in place
    const e = EMOTES[Math.floor(Math.random() * EMOTES.length)];
    p.play(e);
    this.state = 'emote';
    this.t = rand.range(3, 7);
  }

  endTalk() {
    this.p.play(null);
    this.p.lookLock = false;
    this.state = 'think';
    this.t = rand.range(0.5, 2);
  }

  arriveSpot() {
    const s = this.spot, p = this.p;
    p.noCollide = true;
    this.state = 'enter';
    this.enterT = 0;
    this.from = [p.pos.x, p.pos.z];
    void s;
  }

  leaveSpot() {
    const s = this.spot, p = this.p;
    p.play(null);
    this.state = 'exit';
    this.enterT = 0;
    const back = s.sit ? 0.62 : 0.0;
    this.from = [p.pos.x, p.pos.z];
    this.to = [s.x + Math.sin(s.ry) * back, s.z + Math.cos(s.ry) * back];
    p.spot = null;
  }

  update(dt) {
    const p = this.p, g = this.game;
    this.witnessCd -= dt;
    this.bumpCd -= dt;
    if (this.lookT > 0) {
      this.lookT -= dt;
      if (this.lookAt) {
        const yaw = Math.atan2(this.lookAt.x - p.pos.x, this.lookAt.z - p.pos.z);
        let d = yaw - p.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        p.anim.headYaw = clamp(d, -1.1, 1.1);
      }
      if (this.lookT <= 0) { p.anim.headYaw = 0; this.lookAt = null; }
    }
    switch (this.state) {
      case 'think':
        p.move(dt, 0, 0);
        this.t -= dt;
        if (this.t <= 0) this.decide();
        break;
      case 'walk': {
        const arrived = this.agent.step(dt, this.walkSpeed, this.spot ? (this.spot.sit ? 0.9 : 0.6) : 0.3);
        if (this.agent.stuck > 2.5) { this.free(); this.state = 'think'; this.t = 0.3; this.agent.path = null; break; }
        if (arrived) {
          if (this.spot) this.arriveSpot();
          else if (this.after) { p.play(this.after); this.state = 'emote'; this.t = rand.range(3, 8); this.after = null; }
          else { this.state = 'think'; this.t = rand.range(0.5, 3); }
        }
        break;
      }
      case 'enter': {
        const s = this.spot;
        if (!s || s.occupant !== p) { p.noCollide = false; this.state = 'think'; this.t = 0.2; break; }
        this.enterT += dt * 2.2;
        const k = Math.min(1, this.enterT);
        p.pos.x = this.from[0] + (s.x - this.from[0]) * k;
        p.pos.z = this.from[1] + (s.z - this.from[1]) * k;
        p.speed = k < 1 ? 1 : 0; p.vx = 0; p.vz = 0;
        p.targetYaw = s.ry;
        if (k >= 1) {
          p.spot = s;
          p.play(s.anim);
          this.state = 'act';
          this.t = rand.range(s.dur[0], s.dur[1]);
          p.speed = 0;
        }
        break;
      }
      case 'act':
        p.speed = 0;
        this.t -= dt;
        if (this.t <= 0) this.leaveSpot();
        break;
      case 'exit': {
        this.enterT += dt * 2.0;
        const k = Math.min(1, this.enterT);
        p.pos.x = this.from[0] + (this.to[0] - this.from[0]) * k;
        p.pos.z = this.from[1] + (this.to[1] - this.from[1]) * k;
        p.speed = k < 1 ? 0.8 : 0;
        if (k >= 1) {
          p.noCollide = false;
          if (this.spot && this.spot.occupant === p) this.spot.occupant = null;
          this.spot = null;
          this.state = 'think';
          this.t = rand.range(0.3, 1.5);
        }
        break;
      }
      case 'emote':
        p.move(dt, 0, 0);
        this.t -= dt;
        if (this.t <= 0) { p.play(null); p.forcedProp = null; p.syncProps(null); this.state = 'think'; this.t = rand.range(0.5, 2); }
        break;
      case 'walkTalk': {
        const o = this.partner;
        if (!o) { this.state = 'think'; this.t = 0.5; break; }
        const arrived = this.agent.step(dt, this.walkSpeed, 0.35);
        if (this.agent.stuck > 2.5) { this.free(); this.state = 'think'; this.t = 0.5; break; }
        if (arrived) {
          this.state = 'waitTalk';
        }
        break;
      }
      case 'waitTalk': {
        const o = this.partner;
        p.move(dt, 0, 0);
        if (!o) { this.state = 'think'; this.t = 0.3; break; }
        if (o.state === 'waitTalk' || o.state === 'talk') {
          this.state = 'talk'; o.state = 'talk';
          this.talkT = rand.range(8, 15); o.talkT = this.talkT;
          this.speaker = true; o.speaker = false;
          this.swapT = rand.range(2, 4); o.swapT = 999;
          p.play('talk'); o.p.play('listen');
          p.lookLock = true; o.p.lookLock = true;
        }
        break;
      }
      case 'talk': {
        const o = this.partner;
        p.move(dt, 0, 0);
        if (!o) { this.endTalk(); break; }
        p.faceTo(o.p.pos.x, o.p.pos.z);
        this.talkT -= dt;
        if (this.speaker) {
          this.swapT -= dt;
          if (this.swapT <= 0) {
            this.speaker = false; o.speaker = true; o.swapT = rand.range(2, 4);
            p.play(Math.random() < 0.3 ? 'shrug' : 'listen'); o.p.play('talk');
          }
          if (Math.random() < dt * 0.25) g.babble(p, this.theme);
        }
        if (this.talkT <= 0) { const oo = o; this.partner = null; oo.partner = null; this.endTalk(); oo.endTalk(); }
        break;
      }
      case 'stunned':
      case 'react':
        p.move(dt, 0, 0);
        this.t -= dt;
        if (this.t <= 0) { p.play(null); p.lookLock = false; this.state = 'think'; this.t = 0.5; }
        break;
    }
    // random chatter
    this.sayT -= dt;
    if (this.sayT <= 0) {
      this.sayT = rand.range(10, 30);
      if (g.player && p.dist(g.player.p) < 9 && Math.random() < 0.6) g.say(p, LINES[this.theme][Math.floor(Math.random() * LINES[this.theme].length)], 2.6);
    }
  }

  // interrupt and react to something (look & maybe point)
  react(anim, t, lookAt) {
    if (this.state === 'act' || this.state === 'enter' || this.state === 'exit') {
      this.lookAt = lookAt; this.lookT = t; return;
    }
    this.free();
    this.agent.path = null;
    this.state = 'react';
    this.t = t;
    this.p.play(anim);
    if (lookAt) { this.p.lookLock = true; this.p.faceTo(lookAt.x, lookAt.z); }
  }
}
