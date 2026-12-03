// The game director: loads heists, runs the suspicion system, AI, camera and flow.
import * as THREE from 'three';
import { Gfx } from './gfx.js';
import { FX } from './fx.js';
import { Audio } from '../core/audio.js';
import { Input } from '../core/input.js';
import { SDK } from '../core/sdk.js';
import { loadSave, writeSave, reconcileLateCloudSave, UPGRADES, rankOf } from '../core/save.js';
import { clamp, damp, rand, makeRng, segBox, angleDiff } from '../core/util.js';
import { Person } from '../actors/person.js';
import { NPC, BUMP_LINES } from '../actors/npc.js';
import { Detective } from '../actors/detective.js';
import { Player } from '../actors/player.js';
import { randomAppearance, detectiveAppearance, guardAppearance, rangerAppearance } from '../models/character.js';
import { HUD } from '../ui/hud.js';
import { Menus } from '../ui/menus.js';
import { LEVELS, LEVEL_ORDER } from '../levels/index.js';
import { Lineup } from './lineup.js';
import { SEE } from '../gfx/materials.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('c');
    this.gfx = new Gfx(this.canvas);
    this.audio = new Audio();
    this.input = new Input(this.canvas);
    this.save = loadSave();
    SDK.onLateData(() => {
      const s = reconcileLateCloudSave(this.save);
      if (!s || s === this.save) return;
      this.save = s;
      this.applySettings();
      if (this.state === 'menu' && document.querySelector('#menus .title-block')) this.menus.showHideout();
    });
    if (this.save.settings.quality) this.gfx.setQuality(this.save.settings.quality);
    this.fx = new FX(this);
    this.hud = new HUD(this);
    this.menus = new Menus(this);
    this.lineup = new Lineup(this);
    this.people = [];
    this.npcs = [];
    this.hunters = [];
    this.player = null;
    this.level = null;
    this.state = 'loading';
    this.camYaw = 0.75;
    this.camPitch = 0.88;
    this.camDist = 8.6;
    this.camTarget = new THREE.Vector3();
    this.camShake = 0;
    this.suspicion = 0;
    this.lastGainT = 0;
    this.clock = new THREE.Clock();
    this.time = 0;
    this.lastMidgame = -999;
    this.applySettings();
    const unlockAudio = () => { this.audio.init(); this.applySettings(); };
    window.addEventListener('pointerdown', unlockAudio, { capture: true });
    window.addEventListener('keydown', unlockAudio, { capture: true });
    window.addEventListener('touchstart', unlockAudio, { capture: true });
    SDK.listeners.mute.push((m) => { this.sdkMuted = m; this.applySettings(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(); });
  }

  get upg() {
    const u = this.save.upgrades;
    return {
      stealMul: 1 - 0.1 * u.hands,
      runMul: 1 + 0.02 * u.feet,
      runSus: 1 - 0.11 * u.feet,
      stamina: 3.6 * (1 + 0.15 * u.feet),
      calm: 1 + 0.22 * u.face,
      lives: 3 + u.lives,
    };
  }

  applySettings() {
    const s = this.save.settings;
    this.audio.setMuted(!s.sound || !!this.sdkMuted || SDK.muteSetting);
    if (this.audio.ctx) this.audio.setMusic(s.music);
    else this.audio.musicOn = s.music;
  }

  persist() { writeSave(this.save); }

  // ------------------------------------------------------------------ flow
  async boot() {
    SDK.loadingStart();
    this.hud.loading(0.2, 'Casing the joint...');
    await new Promise((r) => setTimeout(r, 30));
    const lvl = this.save.unlocked.includes(this.save.current) ? this.save.current : 'office';
    this.loadLevel(lvl);
    this.hud.loading(0.9, 'Blending in...');
    // warm up shaders
    try { this.gfx.renderer.compile(this.gfx.scene, this.gfx.camera); } catch (e) { /* */ }
    this.render(0);
    await new Promise((r) => setTimeout(r, 30));
    this.hud.loading(1, '');
    SDK.loadingStop();
    this.hud.hideLoading();
    this.beginPlay(true);
    this.loop();
  }

  loop() {
    const frame = () => {
      requestAnimationFrame(frame);
      let dt = this.clock.getDelta();
      if (dt > 0.1) dt = 0.1;
      this.update(dt);
      this.render(dt);
    };
    requestAnimationFrame(frame);
  }

  clearLevel() {
    for (const p of this.people) p.dispose();
    this.people = []; this.npcs = []; this.hunters = []; this.player = null;
    if (this.level) { this.gfx.scene.remove(this.level.root); this.level.dispose(); }
    this.fx.detach();
    this.level = null;
  }

  loadLevel(id, tier = this.save.tier) {
    this.clearLevel();
    const def = LEVELS[id];
    this.levelId = id;
    this.tier = tier;
    this.save.current = id;
    const L = def.build(this);
    this.level = L;
    this.gfx.scene.add(L.root);
    this.gfx.applyLevel(L);
    this.fx.attach(this.gfx.scene);
    this.audio.startAmbience(def.theme);
    this.audio.theme = def.theme;
    const rng = makeRng(((Math.random() * 1e9) | 0));
    // NPCs
    const nNpc = def.npcs + tier * 2;
    for (let i = 0; i < nNpc; i++) {
      const [x, z] = L.randomWalkablePoint(rng);
      const app = randomAppearance(rng, { theme: def.theme });
      const p = this.spawnPerson(app, 'npc', x, z);
      const role = def.roles && i < def.roles.length ? def.roles[i] : null;
      this.npcs.push(new NPC(this, p, { theme: def.theme, role }));
    }
    // player - drawn from exactly the same wardrobe as everyone else
    const pApp = randomAppearance(rng, { theme: def.theme });
    const pp = this.spawnPerson(pApp, 'player', L.spawn.x, L.spawn.z);
    this.player = new Player(this, pp);
    pp.yaw = pp.targetYaw = this.camYaw + Math.PI;
    // hunters
    const nHunt = def.detectives + Math.min(3, Math.floor(tier * 0.75 + (tier > 0 ? 0.5 : 0)));
    for (let i = 0; i < nHunt; i++) {
      const app = i === 0 ? (def.theme === 'camp' ? rangerAppearance() : detectiveAppearance()) : guardAppearance(rng);
      let x, z;
      for (let k = 0; k < 30; k++) {
        [x, z] = L.patrol.length ? L.patrol[Math.floor(rng() * L.patrol.length)] : L.randomWalkablePoint(rng);
        if (Math.hypot(x - L.spawn.x, z - L.spawn.z) > 9) break;
      }
      const p = this.spawnPerson(app, 'hunter', x, z);
      const h = new Detective(this, p, { flashlight: !!def.dark, range: def.dark ? 10 : 12 + tier * 0.4, runSpeed: 3.7 + tier * 0.07 });
      this.hunters.push(h);
    }
    // run state
    this.suspicion = 0;
    this.lives = this.upg.lives;
    this.timeLeft = Math.max(300, def.time - tier * 15);
    this.timeTotal = this.timeLeft;
    this.quota = Math.min(L.loot.length, def.quota + (tier >= 2 ? 1 : 0));
    this.stolen = [];
    this.runCash = 0;
    this.framed = 0;
    this.chased = false;
    this.caughtCount = 0;
    this.heat = 1 + tier * 0.1;
    this.busted = false;
    this.wrongArrestDone = false;
    this.continueUsed = false;
    this.chaseSpeedMul = 1;
    this.inspectedOnce = false;
    this.restrictedT = 0;
    this.camTarget.copy(pp.pos).y += 1.1;
    for (const l of L.loot) { l.outline = this.fx.makeOutline(l.mesh); l.sparkT = Math.random(); }
    this.beacon = this.makeBeacon(L);
    this.marker = this.makeMarker();
    this.guide = this.makeExitGuide();
    this.hud.setupLevel(def, L);
    this.snapCamera();
    this.persist();
  }

  spawnPerson(app, kind, x, z) {
    const p = new Person(this, app, kind);
    p.pos.set(x, 0, z);
    p.yaw = p.targetYaw = Math.random() * Math.PI * 2;
    this.gfx.scene.add(p.group);
    this.people.push(p);
    return p;
  }

  makeBeacon(L) {
    if (!L.exit) return null;
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.9, 0.9, 6, 24, 1, true);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float t; varying vec2 vUv; void main(){ float a = (1.0 - vUv.y) * 0.55 * (0.75 + 0.25 * sin(t * 4.0 + vUv.y * 10.0)); gl_FragColor = vec4(0.35, 1.0, 0.45, a); }',
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.y = 3;
    g.add(m);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0x5aff6a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
    g.add(ring);
    g.position.set(L.exit.x, 0, L.exit.z);
    g.visible = false;
    g.userData.mat = mat;
    this.level.root.add(g);
    return g;
  }
  // Glowing chevrons on the floor + a bobbing arrow over the thief's head that lead
  // the way to the exit once the quota is stolen.
  makeExitGuide() {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.3); sh.lineTo(0.4, -0.1); sh.lineTo(0.4, -0.32); sh.lineTo(0, 0.06); sh.lineTo(-0.4, -0.32); sh.lineTo(-0.4, -0.1); sh.closePath();
    const cg = new THREE.ShapeGeometry(sh);
    cg.rotateX(Math.PI / 2);
    const N = 22;
    const chev = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }), N);
    chev.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) chev.setColorAt(i, new THREE.Color(0, 0, 0));
    chev.count = 0;
    chev.frustumCulled = false;
    chev.renderOrder = 2;
    this.level.root.add(chev);
    // head arrow: a chunky 3D arrow with a dark rim so it reads on any floor
    const ash = new THREE.Shape();
    ash.moveTo(0, 0.42); ash.lineTo(0.3, 0.08); ash.lineTo(0.12, 0.08); ash.lineTo(0.12, -0.32); ash.lineTo(-0.12, -0.32); ash.lineTo(-0.12, 0.08); ash.lineTo(-0.3, 0.08); ash.closePath();
    const ag = new THREE.ExtrudeGeometry(ash, { depth: 0.09, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
    ag.translate(0, 0, -0.045);
    ag.rotateX(Math.PI / 2);
    const arrow = new THREE.Group();
    const am = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ color: 0x4dff6a, emissive: 0x2acc44, emissiveIntensity: 0.9, roughness: 0.4 }));
    const rim = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0x0c3a14, side: THREE.BackSide }));
    rim.scale.setScalar(1.18);
    arrow.add(rim, am);
    arrow.visible = false;
    this.level.root.add(arrow);
    return { chev, arrow, N, path: null, pathT: 0, len: 0, shown: 0 };
  }

  updateExitGuide(dt) {
    const G = this.guide, L = this.level;
    if (!G || !L.exit) return;
    const pl = this.player && this.player.p;
    const on = L.exit.open && this.state === 'play' && pl && !pl.hidden;
    G.shown = clamp(G.shown + (on ? dt * 2.5 : -dt * 4), 0, 1);
    if (G.shown <= 0) { G.chev.count = 0; G.arrow.visible = false; this.hud.exitGuide(null); return; }
    G.pathT -= dt;
    if (G.pathT <= 0 || !G.path) {
      G.pathT = 0.35;
      const p = L.findPath(pl.pos.x, pl.pos.z, L.exit.x, L.exit.z) || [[L.exit.x, L.exit.z]];
      G.path = p;
    }
    // polyline from the thief to the exit
    const pts = [[pl.pos.x, pl.pos.z], ...G.path];
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    G.len = total;
    const at = (d) => {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const sl = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d <= sl || i === pts.length - 1) {
          const t = sl > 1e-6 ? Math.min(1, d / sl) : 1;
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
        }
        d -= sl;
      }
      const e = pts[pts.length - 1];
      return [e[0], e[1], 0];
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    let n = 0;
    const step = 0.9, start = 1.1, end = Math.min(total - 0.6, start + step * (G.N - 1));
    for (let d = start; d <= end && n < G.N; d += step, n++) {
      const [x, z, yaw] = at(d);
      e.set(0, yaw, 0); q.setFromEuler(e);
      const wave = Math.max(0, Math.sin(this.time * 6 - n * 0.75));
      const fade = Math.min(1, (end - d + 0.5) / 2.0) * G.shown;
      const k = (0.28 + 0.72 * wave * wave) * fade;
      sc.setScalar(0.85 + wave * 0.2);
      m.compose(v.set(x, 0.045, z), q, sc);
      G.chev.setMatrixAt(n, m);
      G.chev.setColorAt(n, col.setRGB(0.25 * k, 1.0 * k, 0.35 * k));
    }
    G.chev.count = n;
    G.chev.instanceMatrix.needsUpdate = true;
    if (G.chev.instanceColor) G.chev.instanceColor.needsUpdate = true;
    // head arrow points along the route
    const [ax, az] = at(Math.min(total, 1.6));
    const yaw = Math.atan2(ax - pl.pos.x, az - pl.pos.z);
    const h = (pl.app ? pl.app.height : 1) * 2.15 + 0.35 + Math.sin(this.time * 4) * 0.08 + pl.y;
    G.arrow.visible = true;
    G.arrow.position.set(pl.pos.x, h, pl.pos.z);
    G.arrow.rotation.set(0, yaw, 0);
    G.arrow.scale.setScalar(0.9 * G.shown + Math.sin(this.time * 8) * 0.03);
    this.hud.exitGuide(L.exit.label, total);
  }

  makeMarker() {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.025;
    this.level.root.add(m);
    this.markerT = 6;
    return m;
  }

  beginPlay(first = false) {
    this.state = 'play';
    this.menus.hideAll();
    this.hud.show(true);
    this.input.enabled = true;
    SDK.gameplayStart();
    this.audio.setIntensity(0);
    const def = LEVELS[this.levelId];
    this.hud.intro(def, this.tier, this.quota);
    if (!this.save.tutorial && this.levelId === 'office') this.hud.startTutorial();
    else if (first) this.hud.controlsHint();
  }

  pause() {
    if (this.state !== 'play') return;
    this.state = 'paused';
    SDK.gameplayStop();
    this.input.enabled = false;
    this.menus.showPause();
  }
  resume() {
    if (this.state !== 'paused') return;
    this.state = 'play';
    this.menus.hideAll();
    this.input.enabled = true;
    SDK.gameplayStart();
  }

  // ------------------------------------------------------------------ update
  update(dt) {
    this.time += dt;
    const inp = this.input.poll();
    this.audio.update();
    if (this.state === 'menu' || this.state === 'results') {
      this.lineup.update(dt);
      return;
    }
    if (!this.level) return;
    if (inp.pausePressed && this.state === 'play') { this.pause(); return; }
    if (this.state === 'paused') return;
    const playing = this.state === 'play';
    const pl = this.player;
    if (playing) {
      pl.update(dt, inp);
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.fail('time'); }
    } else pl.update(dt, { mx: 0, my: 0, emotePressed: [false, false, false, false] });
    for (const n of this.npcs) n.update(dt);
    if (playing) for (const h of this.hunters) h.update(dt);
    for (const p of this.people) p.update(dt);
    this.level.update(dt);
    if (playing && this.state === 'play') {
      this.updateWitnesses(dt);
      this.updateSecurity(dt);
      this.updateSuspicion(dt);
      this.checkBumps(dt);
    }
    this.updateLootFx(dt);
    this.updateCamera(dt, inp);
    this.fx.update(dt, this.gfx.camera);
    this.hud.update(dt);
    this.audio.ambientTick(dt);
    this.gfx.followShadow(this.camTarget.x, this.camTarget.z);
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 2);
    // music intensity
    const chasing = this.hunters.some((h) => h.state === 'chase');
    this.audio.setIntensity(chasing ? 2 : this.suspicion > 45 ? 1 : 0);
    this.gfx.grade.uniforms.uRed.value = damp(this.gfx.grade.uniforms.uRed.value, chasing ? 0.8 : this.suspicion > 70 ? 0.4 : 0, 4, dt);
  }

  render(dt) {
    if ((this.state === 'menu' || this.state === 'results') && this.lineup.active) {
      this.gfx.render(dt, this.lineup.scene, this.lineup.camera);
    } else this.gfx.render(dt);
  }

  // ------------------------------------------------------------------ camera
  snapCamera() {
    const p = this.player.p;
    this.camTarget.set(p.pos.x, 1.1, p.pos.z);
    this.placeCamera(1);
  }
  placeCamera(k) {
    const cam = this.gfx.camera;
    const d = this.camDistCur ?? this.camDist;
    const t = this.camTarget;
    const cp = Math.cos(this.camPitch);
    const want = new THREE.Vector3(t.x + Math.sin(this.camYaw) * cp * d, t.y + Math.sin(this.camPitch) * d, t.z + Math.cos(this.camYaw) * cp * d);
    cam.position.lerp(want, k);
    if (this.camShake > 0) cam.position.add(new THREE.Vector3((Math.random() - 0.5) * this.camShake * 0.3, (Math.random() - 0.5) * this.camShake * 0.3, 0));
    cam.lookAt(t);
  }
  updateCamera(dt, inp) {
    this.camYaw -= inp.lookX * 0.0045;
    this.camPitch = clamp(this.camPitch + inp.lookY * 0.003, 0.42, 1.25);
    this.camDist = clamp(this.camDist + inp.wheel * 0.7, 4.5, 13);
    const p = this.player.p;
    const busted = this.state === 'busted' || this.state === 'escaped';
    const wantD = busted ? 5.2 : this.camDist;
    this.camDistCur = damp(this.camDistCur ?? wantD, wantD, 3, dt);
    const ty = busted ? 0.7 : 1.1;
    this.camTarget.x = damp(this.camTarget.x, p.pos.x, 10, dt);
    this.camTarget.z = damp(this.camTarget.z, p.pos.z, 10, dt);
    this.camTarget.y = damp(this.camTarget.y, ty + p.y * 0.5, 6, dt);
    this.placeCamera(1);
    // dither away props between the camera and the thief
    const cam = this.gfx.camera;
    SEE.cam.value.copy(cam.position);
    SEE.tgt.value.set(p.pos.x, 1.0 + p.y, p.pos.z);
    SEE.r.value = 1.15;
    // fade walls that block the view
    for (const w of this.level.walls) {
      const b = w.userData.box;
      const blocks = segBox(cam.position.x, cam.position.z, p.pos.x, p.pos.z, { x0: b.x0 - 0.2, x1: b.x1 + 0.2, z0: b.z0 - 0.2, z1: b.z1 + 0.2 }) >= 0;
      // only fade if the wall actually rises into the sight line
      const target = blocks ? 0.22 : 1;
      if (Math.abs(w.userData.fade - target) > 0.01) {
        w.userData.fade = damp(w.userData.fade, target, 8, dt);
        w.traverse((m) => { if (m.isMesh && m.userData.fadeable) { m.material.opacity = w.userData.fade; m.material.depthWrite = w.userData.fade > 0.9; } });
      }
    }
  }

  // ------------------------------------------------------------------ suspicion
  addSuspicion(v, why) {
    if (this.state !== 'play') return;
    this.suspicion = clamp(this.suspicion + v * this.heat, 0, 100);
    this.lastGainT = this.time;
    if (why) this.hud.flashReason(why);
  }

  updateSuspicion(dt) {
    const pl = this.player, pp = pl.p;
    const seers = this.hunters.filter((h) => h.sees);
    let gain = 0, why = null;
    if (seers.length && !pl.hidden) {
      let d = 99;
      for (const h of seers) d = Math.min(d, h.p.dist(pp));
      const prox = clamp(1.45 - d / 14, 0.55, 1.45);
      if (pl.running) { gain += 30 * prox * this.upg.runSus; why = 'Running!'; }
      if (pl.jumpT > 0) { gain += 22 * prox; why = 'Jumping around!'; }
      if (pl.stealing) { gain += 95 * prox; why = 'Stealing!'; }
      if (this.inRestricted(pp.pos.x, pp.pos.z)) { gain += 14; why = why || 'Restricted area!'; }
      if (pl.idleT > 7 && d < 5 && !pl.blending) { gain += 6; why = why || 'Loitering...'; }
      if (pl.emote === 'dance' && !this.level.def.danceOk) { gain += 8; why = why || 'Weird dancing...'; }
    }
    this.seen = seers.length > 0;
    if (gain > 0) {
      this.suspicion = clamp(this.suspicion + gain * dt * this.heat, 0, 100);
      this.lastGainT = this.time;
      if (why) this.hud.flashReason(why);
    } else if (this.time - this.lastGainT > 1.2) {
      const chasing = this.hunters.some((h) => h.state === 'chase');
      if (!chasing) {
        let decay = this.seen ? 4 : 10;
        if (pl.blending) decay += 11;
        if (this.crowdBonus()) decay += 5;
        this.suspicion = clamp(this.suspicion - decay * dt * this.upg.calm, 0, 100);
      }
    }
    if (this.suspicion >= 100) {
      let best = null, bd = 1e9;
      for (const h of this.hunters) {
        if (h.state === 'chase') { best = null; break; }
        const d = h.p.dist(pp) * (h.sees ? 0.5 : 1);
        if (d < bd) { bd = d; best = h; }
      }
      if (best) best.startChase();
    }
  }
  inRestricted(x, z) {
    for (const r of this.level.restricted || []) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true;
    return false;
  }
  crowdBonus() {
    const pl = this.player;
    const a = pl.p.action;
    if (!a) return false;
    for (const n of this.npcs) if (n.p.action === a && n.p.dist(pl.p) < 7) return true;
    return false;
  }
  anyHunterBusy(except) {
    return this.hunters.some((h) => h !== except && ['suspect', 'approach', 'inspect', 'chase'].includes(h.state));
  }

  npcCanSee(n, pp) {
    const p = n.p;
    const d = p.dist(pp);
    if (d > 7.5 || n.state === 'react') return false;
    if (p.action === 'sleep') return false;
    const focused = p.action === 'sitType' || p.action === 'read' || p.action === 'text' || p.action === 'sitPhone';
    if (focused && d > 2.6) return false;
    const yaw = p.yaw + p.anim.cur.nkRy;
    const a = Math.atan2(pp.pos.x - p.pos.x, pp.pos.z - p.pos.z);
    if (Math.abs(angleDiff(yaw, a)) > 1.0) return false;
    return this.level.los(p.pos.x, p.pos.z, pp.pos.x, pp.pos.z);
  }

  updateWitnesses(dt) {
    const pl = this.player, pp = pl.p;
    const nearLoot = pl.target && pl.target.kind === 'loot';
    this.eyeT = (this.eyeT || 0) - dt;
    const showEyes = (nearLoot || pl.stealing) && this.eyeT <= 0;
    if (showEyes) this.eyeT = 0.25;
    let watchers = 0;
    for (const n of this.npcs) {
      const sees = (nearLoot || pl.stealing) && !pl.hidden && this.npcCanSee(n, pp);
      if (sees) watchers++;
      if (sees && showEyes) this.fx.bubble(n.p, '👁', 0.3, 'eye', 0.25);
      if (pl.stealing && sees && n.witnessCd <= 0) {
        n.noticeT += dt;
        if (n.noticeT > 0.55 + (n.seedDelay || (n.seedDelay = Math.random() * 0.6))) this.witnessShout(n);
      } else n.noticeT = Math.max(0, n.noticeT - dt * 0.5);
    }
    this.watchers = watchers;
  }
  witnessShout(n) {
    const pp = this.player.p;
    n.noticeT = 0;
    n.witnessCd = 18;
    n.react('shout', 2.6, pp.pos);
    this.say(n.p, ['THIEF!!', 'Hey! Stop!', 'SECURITY!', 'Thief! Over here!'][Math.floor(Math.random() * 4)], 2.4, 'shout');
    this.audio.shout(1 + Math.random() * 0.3);
    this.addSuspicion(42, 'A witness shouted!');
    let best = null, bd = 1e9;
    for (const h of this.hunters) { const d = h.p.dist(pp); if (d < bd && h.state !== 'chase') { bd = d; best = h; } }
    if (best) best.alert(pp.pos.x, pp.pos.z);
  }

  updateSecurity(dt) {
    const L = this.level, pl = this.player, pp = pl.p;
    for (const c of L.cameras) {
      c.t = (c.t || 0) + dt;
      c.yaw = c.yaw0 + Math.sin(c.t * c.speed + c.phase) * c.sweep;
      c.pivot.rotation.y = c.yaw;
      const dx = pp.pos.x - c.x, dz = pp.pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const inCone = d < c.range && Math.abs(angleDiff(c.yaw, Math.atan2(dx, dz))) < c.fov && L.los(c.x, c.z, pp.pos.x, pp.pos.z) && !pl.hidden;
      c.sees = inCone;
      c.cone.material.color.set(inCone ? (pl.stealing || pl.running ? 0xff3030 : 0xffc040) : 0xfff0a0);
      if (inCone && (pl.stealing || pl.running)) {
        this.suspicion = clamp(this.suspicion + (pl.stealing ? 65 : 18) * dt * this.heat, 0, 100);
        this.lastGainT = this.time;
        this.hud.flashReason('Security camera!');
        c.alarmT = (c.alarmT || 0) + dt;
        if (c.alarmT > 0.7 && !c.cool) { c.cool = 8; this.audio.alarm(); for (const h of this.hunters) h.alert(pp.pos.x, pp.pos.z); }
      }
      if (c.cool) { c.cool -= dt; if (c.cool <= 0) { c.cool = 0; c.alarmT = 0; } }
    }
    for (const las of L.lasers) {
      las.t = (las.t || 0) + dt;
      const on = ((las.t + las.phase) % las.period) < las.period * las.duty;
      las.on = on;
      las.mesh.visible = on;
      if (!on || pl.hidden) continue;
      // point-segment distance
      const ax = las.x0, az = las.z0, bx = las.x1, bz = las.z1;
      const t = clamp(((pp.pos.x - ax) * (bx - ax) + (pp.pos.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
      const d = Math.hypot(pp.pos.x - (ax + (bx - ax) * t), pp.pos.z - (az + (bz - az) * t));
      if (d < 0.3 && !(las.cool > 0)) {
        las.cool = 3;
        this.audio.alarm();
        this.addSuspicion(55, 'Tripped a laser!');
        this.hud.toast('🚨 LASER TRIPPED!', 'bad');
        for (const h of this.hunters) h.alert(pp.pos.x, pp.pos.z);
      }
      if (las.cool > 0) las.cool -= dt;
    }
  }

  checkBumps(dt) {
    const pl = this.player, pp = pl.p;
    if (!pl.running || pl.bumpT > 0) return;
    for (const n of this.npcs) {
      if (n.p.dist(pp) < 0.62) {
        pl.bumpT = 1.2;
        this.say(n.p, BUMP_LINES[Math.floor(Math.random() * BUMP_LINES.length)], 1.8);
        this.audio.babble(1.3, 3, 0.09);
        n.lookAt = pp.pos; n.lookT = 2;
        if (this.seen) this.addSuspicion(12, 'Bumped into someone!');
        break;
      }
    }
  }

  updateLootFx(dt) {
    const pl = this.player;
    for (const l of this.level.loot) {
      if (l.stolen) {
        if (l.mesh.visible) {
          l.vanish = (l.vanish || 0) + dt * 4;
          const s = Math.max(0, 1 - l.vanish);
          l.mesh.scale.setScalar(s);
          l.mesh.position.y = l.y + l.vanish * 0.5;
          if (s <= 0) l.mesh.visible = false;
        }
        continue;
      }
      l.sparkT -= dt;
      if (l.sparkT <= 0) { l.sparkT = 0.35 + Math.random() * 0.4; this.fx.emit('glow', l.x + (Math.random() - 0.5) * 0.5, l.y + 0.15 + Math.random() * 0.4, l.z + (Math.random() - 0.5) * 0.5, { vy: 0.35, life: 1.1, r: 1, g: 0.85, b: 0.4, size: 0.1 + Math.random() * 0.08, flicker: 1, drag: 0 }); }
      const targeted = pl.target && pl.target.obj === l;
      l.outline.visible = targeted || pl.stealTarget === l && pl.stealing;
      if (l.outline.visible) this.fx.outlineMat.color.set(this.watchers > 0 ? 0xff6a50 : 0x7dff6a);
      if (!pl.stealing || pl.stealTarget !== l) l.progress = Math.max(0, (l.progress || 0) - dt * 0.35);
    }
    this.updateExitGuide(dt);
    if (this.beacon) {
      this.beacon.visible = this.level.exit.open;
      this.beacon.userData.mat.uniforms.t.value += dt;
    }
    if (this.marker) {
      this.markerT -= dt;
      const pp = pl.p;
      this.marker.position.x = pp.pos.x; this.marker.position.z = pp.pos.z;
      this.marker.material.opacity = clamp(this.markerT / 2, 0, 0.7) * (0.6 + 0.4 * Math.sin(this.time * 6));
    }
  }

  // ------------------------------------------------------------------ events
  say(person, text, dur = 2.4, cls = 'say') {
    this.fx.bubble(person, text, dur, cls);
    const d = this.player ? person.dist(this.player.p) : 99;
    if (d < 12 && cls !== 'eye') this.audio.babble(cls === 'det' ? 0.7 : 0.9 + (person.seed % 7) * 0.08, Math.min(8, 2 + Math.floor(text.length / 4)), 0.06 * clamp(1.4 - d / 10, 0.2, 1));
  }
  babble(person, theme) {
    if (!this.player || person.dist(this.player.p) > 10) return;
    this.audio.babble(0.9 + (person.seed % 7) * 0.08, 4, 0.04);
  }
  onFootstep(person, speed) {
    if (!this.player) return;
    const d = person.dist(this.player.p);
    if (d > 9) return;
    this.audio.footstep(speed, (person === this.player.p ? 1 : 0.5) * clamp(1.3 - d / 8, 0, 1));
  }
  onLand(person) { if (this.player && person === this.player.p) this.audio.land(); }
  onJump() { this.audio.jump(); }
  onEmote(name) {
    if (this.crowdBonus()) this.hud.toast('👯 Copycat! Blending in with the crowd', 'good', 1.8, '👯 Copycat!');
  }
  onUseSpot(s) {
    if (!this.usedSpotOnce) { this.usedSpotOnce = true; this.hud.toast('😌 Acting natural - suspicion fades faster', 'good', 2.2, '😌 Acting natural'); }
  }

  stealTime(l) { return clamp(0.9 + l.value / 900, 1.2, 2.6) * this.upg.stealMul; }

  onSteal(l) {
    l.stolen = true;
    this.stolen.push(l);
    this.runCash += l.value;
    this.fx.burst('sparkle', l.x, l.y + 0.2, l.z, 26);
    this.fx.burst('cash', l.x, l.y + 0.2, l.z, 10);
    this.fx.floatText(l.x, l.y + 0.6, l.z, '+$' + l.value);
    this.audio.cash();
    this.hud.onSteal(l);
    if (this.stolen.length === this.quota && this.level.exit && !this.level.exit.open) {
      this.level.exit.open = true;
      if (this.level.exit.onOpen) this.level.exit.onOpen();
      this.audio.ding();
      this.hud.toast(`🚪 Quota reached! Follow the green arrows to the ${this.level.exit.label} - or grab more loot`, "good", 4, '🚪 Quota reached! Follow the arrows');
    } else if (this.stolen.length === this.level.loot.length) {
      this.hud.toast('💰 Everything stolen! Now get out!', 'good', 2.5);
    }
    this.heat += 0.04;
    if (this.chaseSpeedMul < 1.06) this.chaseSpeedMul += 0.01;
  }

  onLootDiscovered(l, h) {
    this.heat += 0.08;
    this.audio.suspectSting();
    this.hud.toast(`🔎 The ${l.name} was discovered missing!`, 'bad', 2.5, '🔎 Theft discovered!');
    const pp = this.player.p;
    if (Math.hypot(pp.pos.x - l.x, pp.pos.z - l.z) < 6) this.addSuspicion(25, 'Near the crime scene!');
  }
  onInspected(h) {
    this.audio.suspectSting();
    if (!this.inspectedOnce) { this.inspectedOnce = true; this.hud.toast('🕵️ You are being inspected - act natural! (sit, emote, work...)', 'warn', 3, '🕵️ Inspected! Act natural'); }
    else this.hud.toast('🕵️ Act natural...', 'warn', 1.6);
  }
  onInspectPassed() {
    this.runCash += 25;
    this.hud.toast('😎 Cool as ice. +$25', 'good', 1.6);
  }
  onChaseStart(h) {
    this.chased = true;
    this.audio.whistle();
    this.hud.toast('🚨 BUSTED? RUN! Break line of sight & blend in!', 'bad', 2.6, '🚨 RUN! Then blend in');
    this.camShake = 0.6;
    for (const o of this.hunters) if (o !== h && o.state !== 'chase' && o.sees) o.startChase();
    for (const n of this.npcs) if (n.p.dist(this.player.p) < 8 && Math.random() < 0.4) { n.lookAt = this.player.p.pos; n.lookT = 2.5; }
  }
  onSearchStart() { this.wrongArrestDone = false; }
  onSearchEnd() { }
  wrongArrest(h, n) {
    this.wrongArrestDone = true;
    n.react('handsUp', 2.8, h.p.pos);
    this.say(n.p, ["It wasn't me!", "I'm innocent!", 'Huh?!', 'I just work here!'][Math.floor(Math.random() * 4)], 2.4);
    this.framed++;
    this.runCash += 150;
    this.fx.floatText(n.p.pos.x, 2.4, n.p.pos.z, 'FRAMED +$150', 'float framed');
    this.hud.toast('🤭 The detective grabbed an innocent! +$150', 'good', 2.2, '🤭 Wrong person! +$150');
    h.p.play('handsUp');
    setTimeout(() => h.p.play(null), 1200);
  }

  useSmoke() {
    if (this.save.smoke <= 0) { this.hud.toast('No smoke bombs - buy some in the Hideout', 'warn', 1.6, 'No smoke bombs'); return; }
    this.save.smoke--;
    this.persist();
    const pp = this.player.p;
    this.fx.burst('poof', pp.pos.x, 0.2, pp.pos.z, 40);
    this.audio.poof();
    for (const h of this.hunters) if (h.p.dist(pp) < 9) { h.stunT = 4.5; h.lastKnown = null; }
    this.suspicion = Math.max(0, this.suspicion - 35);
    this.hud.toast('💨 Smoke bomb!', 'good', 1.4);
    this.hud.refreshSmoke();
  }

  onEnterBooth() {
    this.audio.door();
    this.boothSeen = this.hunters.some((h) => h.sees && h.p.dist(this.player.p) < 9);
  }
  onExitBooth() {
    const pp = this.player.p;
    const app = randomAppearance(makeRng((Math.random() * 1e9) | 0), { theme: this.level.def.theme });
    pp.setAppearance(app);
    this.fx.burst('poof', pp.pos.x, 0.2, pp.pos.z, 18);
    this.audio.poof();
    this.markerT = 4;
    if (this.boothSeen) {
      this.hud.toast("👀 They saw you go in... disguise didn't fool them", 'bad', 2.2, '👀 They saw you go in!');
    } else {
      this.suspicion = 0;
      for (const h of this.hunters) if (['chase', 'search', 'approach', 'suspect', 'inspect', 'alert'].includes(h.state)) { h.icon = null; h.lastKnown = null; h.cooldown = 6; h.setState('patrol', 1); }
      this.hud.toast('🥸 New disguise! Nobody recognizes you', 'good', 2.2, '🥸 New disguise!');
    }
    this.hud.refreshPortrait();
  }

  onTackle(h) {
    if (this.busted) return;
    this.busted = true;
    this.state = 'busted';
    const pl = this.player, pp = pl.p;
    this.caughtCount++;
    this.lives--;
    pl.forceFree();
    pl.state = 'busted';
    pp.vx = pp.vz = 0;
    pp.targetYaw = Math.atan2(pp.pos.x - h.p.pos.x, pp.pos.z - h.p.pos.z);
    pp.yaw = pp.targetYaw;
    pp.play('tackled');
    h.p.play('tackle');
    h.p.vx = h.p.vz = 0;
    h.p.lookLock = true;
    h.p.targetYaw = h.p.yaw = pp.yaw;
    h.setState('celebrate');
    h.icon = null;
    this.fx.burst('dust', pp.pos.x, 0, pp.pos.z, 18);
    this.audio.thud();
    this.camShake = 1;
    this.input.enabled = false;
    this.hud.busted(this.lives);
    for (const n of this.npcs) if (n.p.dist(pp) < 10) { n.react(Math.random() < 0.5 ? 'clap' : 'point', 2.5, pp.pos); }
    setTimeout(() => {
      if (this.lives > 0) this.respawn();
      else { this.audio.sadTrombone(); this.fail('caught'); }
    }, 2600);
  }

  respawn() {
    const L = this.level, pl = this.player, pp = pl.p;
    const app = randomAppearance(makeRng((Math.random() * 1e9) | 0), { theme: L.def.theme });
    pp.setAppearance(app);
    pl.forceFree();
    const [x, z] = [L.spawn.x, L.spawn.z];
    pp.pos.set(x, 0, z);
    pp.play(null);
    this.suspicion = 0;
    for (const h of this.hunters) {
      h.icon = null; h.lastKnown = null; h.cooldown = 8; h.p.play(null); h.p.lookLock = false;
      h.setState('patrol', 1);
      if (h.p.dist(pp) < 9) { const [hx, hz] = L.patrol.length ? L.patrol[Math.floor(Math.random() * L.patrol.length)] : L.randomWalkablePoint(Math.random); h.p.pos.set(hx, 0, hz); }
    }
    this.busted = false;
    this.state = 'play';
    this.input.enabled = true;
    this.markerT = 6;
    this.snapCamera();
    this.hud.toast(`🥸 New disguise. ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left`, 'warn', 2.6);
    this.hud.refreshPortrait();
    this.hud.refreshLives();
  }

  onEscape() {
    if (this.state !== 'play') return;
    this.state = 'escaped';
    const pl = this.player, pp = pl.p;
    pl.state = 'escaped';
    pp.play('cheer');
    this.input.enabled = false;
    this.fx.burst('confetti', pp.pos.x, 1.5, pp.pos.z, 80);
    this.audio.fanfare();
    for (const h of this.hunters) h.setState('celebrate');
    this.hud.toast('🎉 ESCAPED!', 'good', 2);
    setTimeout(() => this.showResults(true), 1800);
  }

  fail(reason) {
    if (this.state === 'results' || this.state === 'menu') return;
    this.state = 'results';
    this.input.enabled = false;
    SDK.gameplayStop();
    this.save.busts++;
    this.persist();
    this.fx.clearBubbles();
    if (reason === 'time') this.audio.sadTrombone();
    this.menus.showFail(reason);
  }

  // rewarded continue after failing
  async continueRun(reason) {
    const ok = await this.rewardedAd();
    if (!ok) return false;
    this.continueUsed = true;
    if (reason === "time") this.timeLeft += 90;
    else { this.lives = 1; }
    this.menus.hideAll();
    this.lineup.active = false;
    if (reason !== 'time') this.respawn();
    this.state = 'play';
    this.input.enabled = true;
    this.hud.show(true);
    this.hud.refreshLives();
    SDK.gameplayStart();
    return true;
  }

  computeResults() {
    const loot = this.stolen.reduce((a, l) => a + l.value, 0);
    const bonuses = [];
    const all = this.stolen.length === this.level.loot.length;
    if (all) bonuses.push(['Greedy Gus (all loot)', 300]);
    if (!this.chased) bonuses.push(['Ghost (never chased)', 250]);
    if (this.caughtCount === 0) bonuses.push(['Clean getaway', 200]);
    if (this.framed) bonuses.push([`Framed ${this.framed} innocent${this.framed > 1 ? 's' : ''}`, this.framed * 150]);
    const tb = Math.round(this.timeLeft * 1.1);
    if (tb > 0) bonuses.push(['Time bonus', tb]);
    const extra = this.runCash - loot; // inspection passes etc.
    if (extra > this.framed * 150) bonuses.push(['Smooth talking', extra - this.framed * 150]);
    const mul = 1 + this.tier * 0.25;
    const sub = loot + bonuses.reduce((a, b) => a + b[1], 0);
    const total = Math.round(sub * mul);
    const stars = 1 + (all ? 1 : 0) + (this.caughtCount === 0 ? 1 : 0);
    return { loot, bonuses, mul, total, stars };
  }

  showResults() {
    this.state = 'results';
    SDK.gameplayStop();
    this.hud.show(false);
    this.fx.clearBubbles();
    const res = this.computeResults();
    const s = this.save;
    const id = this.levelId;
    const prev = s.levels[id] || { stars: 0, best: 0 };
    s.levels[id] = { stars: Math.max(prev.stars, res.stars), best: Math.max(prev.best, res.total), clears: (prev.clears || 0) + 1 };
    s.cash += res.total;
    s.totalCash += res.total;
    s.totalStolen += this.stolen.length;
    s.heists++;
    s.tutorial = true;
    // unlock next
    const idx = LEVEL_ORDER.indexOf(id);
    let newUnlock = null;
    if (idx < LEVEL_ORDER.length - 1 && !s.unlocked.includes(LEVEL_ORDER[idx + 1])) { s.unlocked.push(LEVEL_ORDER[idx + 1]); newUnlock = LEVEL_ORDER[idx + 1]; }
    let tierUp = false;
    if (idx === LEVEL_ORDER.length - 1 && this.tier === s.tier) { s.tier++; tierUp = true; }
    this.persist();
    if (res.stars === 3 || newUnlock || tierUp) SDK.happytime();
    this.lastResults = { ...res, newUnlock, tierUp, rank: rankOf(s.totalCash) };
    this.menus.showResults(this.lastResults);
  }

  nextLevelId() {
    const idx = LEVEL_ORDER.indexOf(this.levelId);
    if (idx < LEVEL_ORDER.length - 1) return LEVEL_ORDER[idx + 1];
    return LEVEL_ORDER[0];
  }

  async startLevel(id, tier = this.save.tier) {
    // midgame ad between heists (rate limited)
    if (this.time - this.lastMidgame > 150 && this.save.heists > 0) {
      this.lastMidgame = this.time;
      await this.midgameAd();
    }
    this.menus.hideAll();
    this.lineup.active = false;
    this.hud.loadingFlash();
    await new Promise((r) => setTimeout(r, 40));
    this.loadLevel(id, tier);
    this.beginPlay();
  }

  toMenu(screen = 'hideout') {
    this.state = 'menu';
    this.fx.clearBubbles();
    SDK.gameplayStop();
    this.input.enabled = false;
    this.hud.show(false);
    this.lineup.show();
    this.menus.show(screen);
  }

  midgameAd() {
    return SDK.requestAd('midgame', {
      before: () => { this.audio.setAdMuted(true); this.adPause = true; },
      after: () => { this.audio.setAdMuted(false); this.adPause = false; },
    });
  }
  rewardedAd() {
    return SDK.requestAd('rewarded', {
      before: () => { this.audio.setAdMuted(true); },
      after: () => { this.audio.setAdMuted(false); },
    }).then((ok) => ok || !SDK.ready);
  }

  buyUpgrade(key) {
    const u = UPGRADES[key];
    const lvl = this.save.upgrades[key];
    if (lvl >= u.max) return false;
    const cost = u.cost[lvl];
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    this.save.upgrades[key]++;
    this.persist();
    this.audio.cash();
    return true;
  }
  buySmoke() {
    if (this.save.cash < 400) return false;
    this.save.cash -= 400;
    this.save.smoke += 2;
    this.persist();
    this.audio.cash();
    return true;
  }
}
