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

  // persistent storage (CrazyGames data module, localStorage fallback)
  getItem(key) {
    try { if (this.ready && this.sdk.data) return this.sdk.data.getItem(key); } catch (e) { /* */ }
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  },
  setItem(key, value) {
    try { if (this.ready && this.sdk.data) { this.sdk.data.setItem(key, value); return; } } catch (e) { /* */ }
    try { window.localStorage.setItem(key, value); } catch (e) { /* */ }
  },
};
