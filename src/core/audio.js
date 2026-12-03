// Fully procedural audio: a sneaky jazz soundtrack that intensifies with suspicion,
// gibberish voices, footsteps, cash register dings, whistles and ambience.
export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.adMuted = false;
    this.musicOn = true;
    this.intensity = 0; // 0 calm, 1 tense, 2 chase
    this.mstep = 0;
    this.nextNote = 0;
    this.tempo = 104;
    this.ambience = null;
    this.theme = 'office';
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted || this.adMuted ? 0 : 0.8;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.42; this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
    this.ambBus = this.ctx.createGain(); this.ambBus.gain.value = 0.35; this.ambBus.connect(this.master);
    // reverb-ish delay for music
    this.delay = this.ctx.createDelay(); this.delay.delayTime.value = 0.23;
    const fb = this.ctx.createGain(); fb.gain.value = 0.22;
    const dl = this.ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200;
    this.delay.connect(dl); dl.connect(fb); fb.connect(this.delay); dl.connect(this.musicBus);
    this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 1, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.startAmbience(this.theme);
  }
  setMuted(m) { this.muted = m; this.applyGain(); }
  setAdMuted(m) { this.adMuted = m; this.applyGain(); }
  applyGain() {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(this.muted || this.adMuted ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }
  setMusic(on) { this.musicOn = on; if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 0.42 : 0, this.ctx.currentTime, 0.1); }

  // ---- primitives ----
  env(g, t, a, peak, dec, sus = 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + a + dec);
  }
  tone(freq, t, dur, type = 'sine', vol = 0.2, bus = this.sfxBus, opts = {}) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    if (opts.vib) {
      const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
      l.frequency.value = opts.vib; lg.gain.value = opts.vibAmt || 12;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    let node = o;
    if (opts.lp) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
    node.connect(g); g.connect(bus);
    if (opts.send && this.delay) g.connect(this.delay);
    this.env(g, t, opts.a || 0.005, vol, dur, 0.0001);
    o.start(t); o.stop(t + dur + 0.1);
  }
  noise(t, dur, vol = 0.2, freq = 1200, q = 1, type = 'bandpass', bus = this.sfxBus) {
    if (!this.ctx) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    s.playbackRate.value = 0.5 + Math.random();
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    s.connect(f); f.connect(g); g.connect(bus);
    this.env(g, t, 0.003, vol, dur, 0.0001);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---- music: sneaky walking-bass jazz ----
  update() {
    if (!this.ctx || !this.musicOn) return;
    const ahead = 0.25;
    const bpm = this.intensity >= 2 ? 150 : this.intensity >= 1 ? 118 : 100;
    const spb = 60 / bpm / 2; // eighth notes
    while (this.nextNote < this.ctx.currentTime + ahead) {
      this.playStep(this.mstep, this.nextNote, spb);
      this.nextNote += spb * (this.mstep % 2 === 0 ? 1.28 : 0.72); // swing
      this.mstep = (this.mstep + 1) % 64;
    }
  }
  playStep(s, t, spb) {
    const bar = Math.floor(s / 8) % 8;
    const beat = s % 8;
    // progression (minor, sneaky): Am - Am - Dm - E7 - Am - F - Dm - E7
    const roots = [45, 45, 50, 52, 45, 41, 50, 52];
    const r = roots[bar];
    const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const walk = [0, 3, 7, 10, 12, 10, 7, 3];
    const chase = this.intensity >= 2;
    // bass (pizzicato)
    if (beat % 2 === 0) {
      const n = r + (walk[beat] || 0) - 12 + (bar === 3 || bar === 7 ? (beat === 6 ? 1 : 0) : 0);
      this.tone(m2f(n), t, chase ? 0.18 : 0.32, 'triangle', 0.34, this.musicBus, { lp: 700 });
      this.tone(m2f(n + 12), t, 0.08, 'sine', 0.05, this.musicBus);
    }
    // brushes / hats
    if (beat % 2 === 1 || chase) this.noise(t, 0.05, chase ? 0.06 : 0.035, 7000, 0.7, 'highpass', this.musicBus);
    if (beat === 2 || beat === 6) this.noise(t, 0.16, 0.06, 2200, 0.6, 'bandpass', this.musicBus);
    if (chase && beat % 4 === 0) this.tone(70, t, 0.18, 'sine', 0.45, this.musicBus, { slide: 40 });
    // vibraphone stabs / melody
    const third = bar === 3 || bar === 7 ? 4 : 3;
    if ((beat === 0 && bar % 2 === 0) || (beat === 5 && Math.random() < 0.5)) {
      for (const iv of [0, third, 7, 10]) this.tone(m2f(r + 24 + iv), t, 0.9, 'sine', 0.035, this.musicBus, { vib: 5, vibAmt: 3, send: true });
    }
    const mel = [0, 3, 5, 6, 7, 10, 12];
    if (this.intensity >= 1 && Math.random() < 0.45) {
      const n = r + 24 + mel[Math.floor(Math.random() * mel.length)];
      this.tone(m2f(n), t, 0.16, 'square', 0.025, this.musicBus, { lp: 2400, send: true });
    } else if (beat === 3 && Math.random() < 0.35) {
      const n = r + 36 + mel[Math.floor(Math.random() * 5)];
      this.tone(m2f(n), t, 0.4, 'sine', 0.05, this.musicBus, { vib: 6, vibAmt: 4, send: true });
    }
    // tension tremolo strings
    if (this.intensity >= 1 && beat % 2 === 0) this.tone(m2f(r + 12 + 7), t, spb * 1.6, 'sawtooth', 0.018, this.musicBus, { lp: 1200, a: 0.02 });
  }
  setIntensity(i) { this.intensity = i; }

  // ---- ambience ----
  startAmbience(theme) {
    this.theme = theme;
    if (!this.ctx) return;
    if (this.ambience) { try { this.ambience.stop(); } catch (e) { /* */ } this.ambience = null; }
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    if (theme === 'camp') { f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.12; }
    else if (theme === 'gala') { f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.5; g.gain.value = 0.14; }
    else if (theme === 'museum') { f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0.1; }
    else { f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0.18; }
    s.connect(f); f.connect(g); g.connect(this.ambBus);
    s.start();
    this.ambience = s;
  }
  ambientTick(dt) {
    if (!this.ctx) return;
    const t = this.now;
    if (this.theme === 'camp') {
      if (Math.random() < dt * 2.5) for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 300, t + i * 0.05, 0.03, 'sine', 0.015, this.ambBus);
      if (Math.random() < dt * 6) this.noise(t, 0.02 + Math.random() * 0.04, 0.05, 1500 + Math.random() * 2000, 2, 'bandpass', this.ambBus);
    } else if (this.theme === 'office') {
      if (Math.random() < dt * 0.3) for (let i = 0; i < 4; i++) this.noise(t + i * 0.07 + Math.random() * 0.03, 0.02, 0.04, 3000, 3, 'bandpass', this.ambBus);
    } else if (this.theme === 'gala') {
      if (Math.random() < dt * 0.6) this.tone(1800 + Math.random() * 600, t, 0.4, 'sine', 0.012, this.ambBus);
    }
  }

  // ---- sfx ----
  footstep(speed, vol = 1) {
    if (!this.ctx) return;
    this.noise(this.now, 0.05, (speed > 2.5 ? 0.09 : 0.04) * vol, speed > 2.5 ? 900 : 600, 1.2, 'bandpass');
  }
  rustle() { if (!this.ctx) return; for (let i = 0; i < 4; i++) this.noise(this.now + i * 0.08, 0.07, 0.07, 3000 + Math.random() * 2000, 1.5); }
  cash() {
    if (!this.ctx) return;
    const t = this.now;
    this.noise(t, 0.08, 0.15, 5000, 1, 'highpass');
    this.tone(1568, t + 0.05, 0.5, 'sine', 0.18, this.sfxBus, { send: true });
    this.tone(2093, t + 0.12, 0.7, 'sine', 0.16, this.sfxBus, { send: true });
    this.tone(2637, t + 0.12, 0.6, 'triangle', 0.05);
  }
  coin(i = 0) { if (!this.ctx) return; this.tone(1200 + i * 90, this.now, 0.18, 'square', 0.05, this.sfxBus, { lp: 4000 }); }
  ui() { if (!this.ctx) return; this.tone(660, this.now, 0.06, 'triangle', 0.12); this.tone(990, this.now + 0.04, 0.08, 'triangle', 0.08); }
  hmm() {
    if (!this.ctx) return;
    const t = this.now;
    this.tone(160, t, 0.5, 'sawtooth', 0.12, this.sfxBus, { slide: 210, lp: 700, a: 0.05 });
  }
  suspectSting() {
    if (!this.ctx) return;
    const t = this.now;
    this.tone(220, t, 0.4, 'square', 0.05, this.sfxBus, { lp: 1500 });
    this.tone(233, t + 0.18, 0.5, 'square', 0.05, this.sfxBus, { lp: 1500 });
  }
  whistle() {
    if (!this.ctx) return;
    const t = this.now;
    this.tone(2900, t, 0.25, 'sine', 0.2, this.sfxBus, { vib: 32, vibAmt: 140 });
    this.tone(2900, t + 0.32, 0.55, 'sine', 0.22, this.sfxBus, { vib: 32, vibAmt: 140 });
  }
  alarm() {
    if (!this.ctx) return;
    const t = this.now;
    for (let i = 0; i < 4; i++) this.tone(880, t + i * 0.3, 0.15, 'square', 0.06, this.sfxBus, { slide: 660, lp: 3000 });
  }
  thud() { if (!this.ctx) return; this.tone(110, this.now, 0.3, 'sine', 0.5, this.sfxBus, { slide: 40 }); this.noise(this.now, 0.2, 0.25, 400, 1, 'lowpass'); }
  jump() { if (!this.ctx) return; this.tone(300, this.now, 0.15, 'square', 0.05, this.sfxBus, { slide: 600, lp: 2000 }); }
  land() { if (!this.ctx) return; this.noise(this.now, 0.08, 0.1, 500, 1, 'lowpass'); }
  poof() { if (!this.ctx) return; this.noise(this.now, 0.6, 0.3, 800, 0.5, 'lowpass'); this.tone(200, this.now, 0.4, 'sine', 0.1, this.sfxBus, { slide: 60 }); }
  door() { if (!this.ctx) return; this.noise(this.now, 0.25, 0.12, 300, 2, 'bandpass'); this.tone(90, this.now + 0.2, 0.2, 'sine', 0.2); }
  heartbeat() { if (!this.ctx) return; const t = this.now; this.tone(60, t, 0.12, 'sine', 0.4); this.tone(55, t + 0.18, 0.14, 'sine', 0.3); }
  ding() { if (!this.ctx) return; this.tone(1320, this.now, 0.6, 'sine', 0.15, this.sfxBus, { send: true }); this.tone(1760, this.now + 0.08, 0.6, 'sine', 0.1); }
  star(i) { if (!this.ctx) return; const t = this.now; this.tone(880 * Math.pow(1.26, i), t, 0.5, 'triangle', 0.15, this.sfxBus, { send: true }); this.tone(1760 * Math.pow(1.26, i), t, 0.3, 'sine', 0.06); }
  fanfare() {
    if (!this.ctx) return;
    const t = this.now, n = [523, 659, 784, 1047, 784, 1047];
    n.forEach((f, i) => { this.tone(f, t + i * 0.11, 0.35, 'square', 0.06, this.sfxBus, { lp: 3000, send: true }); this.tone(f / 2, t + i * 0.11, 0.3, 'triangle', 0.08); });
  }
  sadTrombone() {
    if (!this.ctx) return;
    const t = this.now, n = [392, 370, 349, 330];
    n.forEach((f, i) => this.tone(f, t + i * 0.45, i === 3 ? 1.2 : 0.42, 'sawtooth', 0.09, this.sfxBus, { lp: 900, vib: i === 3 ? 6 : 0, vibAmt: 8, slide: i === 3 ? f * 0.94 : undefined }));
  }
  // cartoon gibberish voice
  babble(pitch = 1, n = 6, vol = 0.07) {
    if (!this.ctx) return;
    const t = this.now;
    for (let i = 0; i < n; i++) {
      const f = (180 + Math.random() * 120) * pitch;
      this.tone(f, t + i * 0.075, 0.07, 'square', vol, this.sfxBus, { lp: 1400 + Math.random() * 800, slide: f * (0.8 + Math.random() * 0.5) });
    }
  }
  shout(pitch = 1) { this.babble(pitch * 1.3, 4, 0.12); }
}
