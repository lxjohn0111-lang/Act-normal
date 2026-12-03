// CrazyGames SDK v3 wrapper with graceful fallback when running outside CrazyGames.
export const SDK = {
  sdk: null,
  ready: false,
  env: 'disabled',
  inGameplay: false,
  adPlaying: false,
  listeners: { mute: [] },

  async init() {
    try {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        await window.CrazyGames.SDK.init();
        this.sdk = window.CrazyGames.SDK;
        this.env = this.sdk.environment;
        this.ready = this.env !== 'disabled';
        if (this.store === 'local' && this.ready && this.sdk.data) this.lateDataHandlers.forEach((f) => { try { f(); } catch (e) { console.warn(e); } });
        try {
          this.sdk.game.addSettingsChangeListener((s) => {
            if (s && typeof s.muteAudio === 'boolean') this.listeners.mute.forEach((f) => f(s.muteAudio));
          });
        } catch (e) { /* older sdk */ }
      }
    } catch (e) {
      console.warn('CrazyGames SDK unavailable', e);
      this.ready = false;
    }
    return this.ready;
  },
  get muteSetting() {
    try { return !!(this.ready && this.sdk.game.settings && this.sdk.game.settings.muteAudio); } catch (e) { return false; }
  },
  loadingStart() { try { this.ready && this.sdk.game.loadingStart(); } catch (e) { /* */ } },
  loadingStop() { try { this.ready && this.sdk.game.loadingStop(); } catch (e) { /* */ } },
  gameplayStart() {
    if (this.inGameplay) return;
    this.inGameplay = true;
    try { this.ready && this.sdk.game.gameplayStart(); } catch (e) { /* */ }
  },
  gameplayStop() {
    if (!this.inGameplay) return;
    this.inGameplay = false;
    try { this.ready && this.sdk.game.gameplayStop(); } catch (e) { /* */ }
  },
  happytime() { try { this.ready && this.sdk.game.happytime(); } catch (e) { /* */ } },

  // returns a promise that resolves when the ad is done (or failed)
  requestAd(type, hooks = {}) {
    return new Promise((resolve) => {
      if (!this.ready || this.adPlaying) { resolve(type === 'rewarded' ? false : true); return; }
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        this.adPlaying = false;
        hooks.after && hooks.after();
        resolve(ok);
      };
      try {
        this.sdk.ad.requestAd(type, {
          adStarted: () => { this.adPlaying = true; hooks.before && hooks.before(); },
          adFinished: () => finish(true),
          adError: (err) => { console.warn('ad error', err); finish(false); },
        });
      } catch (e) {
        finish(false);
      }
    });
  },

  // ---- persistent storage ----
  // On CrazyGames all progress goes through the SDK data module (synced to the player's
  // CrazyGames account; guests are handled by the SDK itself). localStorage is only used
  // when the game runs outside CrazyGames. The backend is fixed on the first read, so one
  // session never mixes the two and a slow SDK can never overwrite a cloud save.
  store: null, // 'data' | 'local'
  lateDataHandlers: [],
  usesData() {
    if (this.store === null) this.store = this.ready && this.sdk && this.sdk.data ? 'data' : 'local';
    return this.store === 'data';
  },
  getItem(key) {
    if (this.usesData()) {
      try { return this.sdk.data.getItem(key); } catch (e) {
        console.warn('data module read failed', e);
        this.store = 'local'; // never write over a cloud save we could not read
      }
    }
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  },
  setItem(key, value) {
    if (this.usesData()) {
      try { this.sdk.data.setItem(key, value); return; } catch (e) { console.warn('data module write failed', e); }
      return;
    }
    try { window.localStorage.setItem(key, value); } catch (e) { /* */ }
  },
  // The SDK finished initialising after the save was already loaded from localStorage:
  // let the game pick up the cloud save, then switch to the data module.
  onLateData(fn) { this.lateDataHandlers.push(fn); },
  switchToData() { this.store = 'data'; },
};
