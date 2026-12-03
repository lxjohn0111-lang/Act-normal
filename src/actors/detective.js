// The hunter. Patrols, scans the crowd with a sweeping gaze, gets curious, inspects,
// chases and tackles. It never "knows" who the player is - it only reacts to behaviour.
import { PathAgent } from './npc.js';
import { rand, clamp, angleDiff } from '../core/util.js';

const HMM = ['Hmm...', 'Interesting...', "Something's off...", 'Who are you?', 'Hmmmm.'];
const OK = ['Carry on.', 'Never mind.', 'My mistake.', 'Hmph. Fine.', 'As you were.'];
const CHASE = ['STOP! THIEF!', 'Freeze!', 'Got you now!', "Don't move!", 'HALT!'];
const LOST = ['Where did they go?!', 'Lost them...', 'Blast!', 'Hiding, are we?'];
const WRONG = ['Oops. Sorry!', 'Wrong guy...', 'My bad.', 'Er... carry on.'];

export class Detective {
  constructor(game, person, opts = {}) {
    this.game = game;
    this.p = person;
    this.agent = new PathAgent(person);
    this.state = 'patrol';
    this.t = 0;
    this.patrolI = Math.floor(Math.random() * 10);
    this.fov = opts.fov || 1.05; // half angle (rad)
    this.range = opts.range || 13;
    this.walkSpeed = 1.6;
    this.runSpeed = opts.runSpeed || 4.05;
    this.scan = Math.random() * 6;
    this.sees = false;
    this.lastKnown = null;
    this.lostT = 0;
    this.cooldown = 0;
    this.flashlight = !!opts.flashlight;
    this.kind = opts.kind || 'detective';
    this.discovered = new Set();
    this.icon = null;
    this.stunT = 0;
    this.searchTargets = [];
    this.repathT = 0;
    if (this.flashlight) person.forcedProp = 'flashlight';
  }

  // direction the detective is looking (body + head)
  lookYaw() { return this.p.yaw + this.p.anim.cur.nkRy * 0.9; }

  canSee(px, pz, extraRange = 0) {
    if (this.stunT > 0) return false;
    const p = this.p;
    const dx = px - p.pos.x, dz = pz - p.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.4) return true;
    let range = this.range + extraRange;
    if (this.game.level.def.dark && !this.flashlight) range *= 0.75;
    if (d > range) return false;
    const a = Math.atan2(dx, dz);
    if (Math.abs(angleDiff(this.lookYaw(), a)) > this.fov) return false;
    return this.game.level.los(p.pos.x, p.pos.z, px, pz);
  }

  setState(s, t = 0) {
    this.state = s;
    this.t = t;
    this.agent.path = null;
  }

  nextPatrol() {
    const L = this.game.level;
    const pts = L.patrol;
    let x, z;
    if (pts.length && Math.random() < 0.75) {
      this.patrolI = (this.patrolI + 1 + Math.floor(Math.random() * 2)) % pts.length;
      [x, z] = pts[this.patrolI];
    } else {
      [x, z] = L.randomWalkablePoint(Math.random);
    }
    this.agent.goTo(L, x, z);
  }

  say(text, d = 2.2) { this.game.say(this.p, text, d, 'det'); }

  update(dt) {
    const g = this.game, p = this.p, L = g.level;
    const pl = g.player;
    this.cooldown -= dt;
    this.stunT -= dt;
    this.repathT -= dt;
    // head scanning while patrolling
    this.scan += dt;
    const ps = pl.p;
    const visible = !pl.hidden && !g.busted && this.canSee(ps.pos.x, ps.pos.z);
    this.sees = visible;
    if (visible) this.lastKnown = [ps.pos.x, ps.pos.z];
    const dist = p.dist(ps);
    const sus = g.suspicion;

    if (this.stunT > 0 && this.state !== 'stunned') { this.setState('stunned', this.stunT); p.play('facepalm'); this.say('*cough cough*', 2); }

    switch (this.state) {
      case 'patrol': {
        p.lookLock = false;
        if (!this.agent.path) {
          this.t -= dt;
          p.move(dt, 0, 0);
          if (this.t <= 0) { p.play(this.flashlight ? 'flashlight' : null); this.nextPatrol(); }
        } else {
          const arrived = this.agent.step(dt, this.walkSpeed);
          if (arrived || this.agent.stuck > 2.5) {
            this.agent.path = null;
            this.t = rand.range(1.5, 4);
            p.play(Math.random() < 0.5 ? 'lookAround' : 'inspect');
          }
        }
        p.anim.headYaw = p.action === 'lookAround' ? 0 : Math.sin(this.scan * 0.9) * 0.6;
        if (visible && sus >= 35 && this.cooldown <= 0 && !g.anyHunterBusy(this)) {
          this.setState('suspect', 2.2);
          p.play(null);
          this.say(HMM[Math.floor(Math.random() * HMM.length)]);
          g.audio.hmm();
        }
        this.checkMissingLoot();
        break;
      }
      case 'suspect': {
        p.move(dt, 0, 0);
        p.lookLock = true;
        p.faceTo(ps.pos.x, ps.pos.z);
        p.anim.headYaw = 0;
        this.icon = '?';
        this.t -= dt;
        if (sus >= 100) { this.startChase(); break; }
        if (sus >= 60) { this.setState('approach'); break; }
        if (this.t <= 0 || sus < 22) { this.icon = null; this.cooldown = 4; this.setState('patrol', 1); }
        break;
      }
      case 'approach': {
        this.icon = '?';
        p.lookLock = false;
        if (sus >= 100) { this.startChase(); break; }
        if (this.repathT <= 0) { this.repathT = 0.6; this.agent.goTo(L, ps.pos.x, ps.pos.z); }
        this.agent.step(dt, this.walkSpeed * 1.15, 1.6);
        p.anim.headYaw = 0;
        if (dist < 1.9) { this.setState('inspect', 3.6); p.play('inspect'); g.onInspected(this); }
        if (sus < 25) { this.icon = null; this.setState('patrol', 1); this.say(OK[Math.floor(Math.random() * OK.length)]); this.cooldown = 6; }
        break;
      }
      case 'inspect': {
        this.icon = '?';
        p.move(dt, 0, 0);
        p.lookLock = true;
        p.faceTo(ps.pos.x, ps.pos.z);
        this.t -= dt;
        if (sus >= 100) { this.startChase(); break; }
        if (dist > 3.2) { g.addSuspicion(22, 'walkaway'); this.setState('approach'); this.say('Hey! Where are you going?'); break; }
        if (this.t <= 0) {
          this.icon = null;
          p.play(null);
          g.suspicion = Math.max(10, sus - 35);
          this.say(OK[Math.floor(Math.random() * OK.length)]);
          this.cooldown = 9;
          this.setState('patrol', 1.2);
          g.onInspectPassed();
        }
        break;
      }
      case 'chase': {
        this.icon = '!';
        p.lookLock = false;
        p.play(null);
        if (visible) {
          this.lostT = 0;
          if (this.repathT <= 0 || !this.agent.path) { this.repathT = 0.35; this.agent.goTo(L, ps.pos.x, ps.pos.z); }
        } else {
          this.lostT += dt;
          if (!this.agent.path && this.lastKnown) this.agent.goTo(L, this.lastKnown[0], this.lastKnown[1]);
        }
        const arrived = this.agent.step(dt, this.runSpeed * g.chaseSpeedMul, 0.4);
        if (dist < 0.9 && visible) { g.onTackle(this); break; }
        if (this.lostT > 3.2 || (arrived && !visible)) {
          this.say(LOST[Math.floor(Math.random() * LOST.length)]);
          this.startSearch();
        }
        break;
      }
      case 'search': {
        this.icon = '?';
        this.t -= dt;
        if (visible && sus >= 70) { this.startChase(); break; }
        if (!this.agent.path) {
          this.waitT -= dt;
          p.move(dt, 0, 0);
          if (this.waitT <= 0) {
            const tgt = this.searchTargets.shift();
            if (tgt && tgt.p !== ps) {
              this.agent.goTo(L, tgt.p.pos.x, tgt.p.pos.z);
              this.inspecting = tgt;
            } else {
              const [x, z] = this.lastKnown || L.randomWalkablePoint(Math.random);
              this.agent.goTo(L, x + rand.range(-4, 4), z + rand.range(-4, 4));
              this.inspecting = null;
            }
          }
        } else {
          const arrived = this.agent.step(dt, this.walkSpeed * 1.2, 1.4);
          if (arrived || this.agent.stuck > 2) {
            this.agent.path = null;
            this.waitT = rand.range(1.5, 2.5);
            p.play('lookAround');
            const n = this.inspecting;
            if (n && n.p && n.react && Math.random() < 0.4 && !g.wrongArrestDone) {
              // wrongful arrest of an innocent bystander
              g.wrongArrest(this, n);
              this.say(WRONG[Math.floor(Math.random() * WRONG.length)], 2.4);
            }
          }
        }
        if (this.t <= 0) {
          this.icon = null;
          g.suspicion = Math.min(g.suspicion, 55);
          this.cooldown = 4;
          this.setState('patrol', 1);
          g.onSearchEnd();
        }
        break;
      }
      case 'alert': {
        // heading somewhere because a witness shouted / camera spotted something
        this.icon = '!';
        if (sus >= 100) { this.startChase(); break; }
        if (!this.agent.path) this.agent.goTo(L, this.alertPos[0], this.alertPos[1]);
        const arrived = this.agent.step(dt, this.walkSpeed * 1.8, 1.2);
        if (visible && sus >= 50 && dist < 6) { this.setState('approach'); break; }
        if (arrived || this.agent.stuck > 2.5) { this.lastKnown = this.alertPos; this.startSearch(6); }
        break;
      }
      case 'stunned':
        p.move(dt, 0, 0);
        this.icon = '~';
        this.t -= dt;
        if (this.t <= 0) { p.play(null); this.icon = null; this.startSearch(5); }
        break;
      case 'celebrate':
        p.move(dt, 0, 0);
        break;
      case 'discover': {
        this.icon = '!';
        if (sus >= 100) { this.startChase(); break; }
        if (this.agent.path) {
          const arrived = this.agent.step(dt, this.walkSpeed * 1.4, 1.2);
          if (arrived || this.agent.stuck > 2) { this.agent.path = null; p.play('inspect'); this.t = 2.5; }
        } else {
          p.move(dt, 0, 0);
          this.t -= dt;
          if (this.t <= 0) { p.play(null); this.lastKnown = this.discoverPos; this.startSearch(6); }
        }
        break;
      }
    }
  }

  startChase() {
    const g = this.game;
    if (this.state !== 'chase') {
      this.say(CHASE[Math.floor(Math.random() * CHASE.length)], 2);
      g.onChaseStart(this);
    }
    this.setState('chase');
    this.lostT = 0;
    this.p.play(null);
  }

  startSearch(t = 9) {
    const g = this.game;
    this.setState('search', t);
    this.waitT = 0.8;
    // pick a couple of nearby bystanders to check out
    const c = this.lastKnown || [this.p.pos.x, this.p.pos.z];
    this.searchTargets = g.npcs.filter((n) => Math.hypot(n.p.pos.x - c[0], n.p.pos.z - c[1]) < 7).sort(() => Math.random() - 0.5).slice(0, 2);
    g.onSearchStart(this);
  }

  alert(x, z) {
    if (this.state === 'chase') return;
    this.alertPos = [x, z];
    this.setState('alert');
    this.p.play(null);
  }

  checkMissingLoot() {
    const g = this.game;
    for (const l of g.level.loot) {
      if (!l.stolen || this.discovered.has(l) || l.discovered) continue;
      const d = Math.hypot(l.x - this.p.pos.x, l.z - this.p.pos.z);
      if (d < 7 && this.canSee(l.x, l.z)) {
        this.discovered.add(l);
        l.discovered = true;
        this.say(`Hey! The ${l.name} is gone!`, 2.6);
        this.setState('discover');
        this.discoverPos = [l.x, l.z];
        this.agent.goTo(g.level, l.x, l.z);
        g.onLootDiscovered(l, this);
        return;
      }
    }
  }
}
