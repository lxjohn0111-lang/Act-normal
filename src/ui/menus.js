// Menu screens (only shown after the first heist ends - the game boots straight into gameplay).
import { fmtCash } from '../core/util.js';
import { UPGRADES, rankOf } from '../core/save.js';
import { LEVELS, LEVEL_ORDER } from '../levels/index.js';
import { LOOT } from '../models/loot.js';

const root = () => document.getElementById('menus');
const THUMBS = { office: ['🏢', '#5a7a9a'], camp: ['🏕️', '#2a3a5a'], museum: ['🏛️', '#8a7a5a'], gala: ['🥂', '#6a2a4a'] };

export class Menus {
  constructor(game) { this.game = game; }

  hideAll() { root().innerHTML = ''; }

  screen(html, cls = '') {
    root().innerHTML = `<div class="screen ${cls}">${html}</div>`;
    const el = root().firstChild;
    el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (b.disabled) return;
      this.game.audio.ui();
      this.act(b.dataset.act, b);
    }));
    return el;
  }

  show(name) {
    if (name === 'hideout') this.showHideout();
    else if (name === 'levels') this.showLevels();
    else if (name === 'shop') this.showShop();
    else if (name === 'howto') this.showHowto('hideout');
  }

  act(a, btn) {
    const g = this.game;
    switch (a) {
      case 'resume': g.resume(); break;
      case 'sound': g.save.settings.sound = !g.save.settings.sound; g.applySettings(); g.persist(); g.hud.refreshSound(); this.showPause(); break;
      case 'music': g.save.settings.music = !g.save.settings.music; g.applySettings(); g.persist(); this.showPause(); break;
      case 'quality': {
        const q = g.gfx.quality === 'high' ? 'low' : 'high';
        g.gfx.setQuality(q); g.save.settings.quality = q; g.persist();
        if (g.state === 'paused') this.showPause(); else this.showHideout();
        break;
      }
      case 'howto': this.showHowto(g.state === 'paused' ? 'pause' : 'hideout'); break;
      case 'back-pause': this.showPause(); break;
      case 'quit': g.toMenu('hideout'); break;
      case 'hideout': g.toMenu('hideout'); break;
      case 'levels': this.showLevels(); break;
      case 'shop': this.showShop(); break;
      case 'play': g.startLevel(btn.dataset.id || g.save.current); break;
      case 'next': g.startLevel(g.nextLevelId()); break;
      case 'retry': g.startLevel(g.levelId, g.tier); break;
      case 'continue': {
        btn.disabled = true;
        g.continueRun(this.failReason).then((ok) => { if (!ok) { btn.textContent = 'Ad not available'; } });
        break;
      }
      case 'double': {
        btn.disabled = true;
        g.rewardedAd().then((ok) => {
          if (ok && g.lastResults) {
            g.save.cash += g.lastResults.total;
            g.save.totalCash += g.lastResults.total;
            g.persist();
            g.audio.cash();
            const t = document.getElementById('res-total');
            if (t) t.textContent = fmtCash(g.lastResults.total * 2);
            btn.innerHTML = '✔ Doubled!';
          } else btn.innerHTML = 'Ad not available';
        });
        break;
      }
      case 'buy': {
        if (g.buyUpgrade(btn.dataset.k)) this.showShop();
        break;
      }
      case 'smoke': if (g.buySmoke()) this.showShop(); break;
      case 'freesmoke': {
        btn.disabled = true;
        g.rewardedAd().then((ok) => { if (ok) { g.save.smoke += 1; g.persist(); g.audio.cash(); } this.showShop(); });
        break;
      }
    }
  }

  // ---------------------------------------------------------------- pause
  showPause() {
    const s = this.game.save.settings;
    this.screen(`<div class="card" style="text-align:center;min-width:330px">
      <h1>PAUSED</h1><p style="opacity:.7">Nobody suspects a thing... yet.</p>
      <div class="row" style="flex-direction:column">
        <button class="btn green big" data-act="resume">▶ RESUME</button>
        <div class="toggle-row">
          <button class="btn small ghost" data-act="sound">${s.sound ? '🔊 Sound ON' : '🔇 Sound OFF'}</button>
          <button class="btn small ghost" data-act="music">${s.music ? '🎵 Music ON' : '🎵 Music OFF'}</button>
          <button class="btn small ghost" data-act="quality">✨ ${this.game.gfx.quality === 'high' ? 'High' : 'Fast'} gfx</button>
        </div>
        <button class="btn blue" data-act="howto">❓ How to play</button>
        <button class="btn red small" data-act="quit">🏠 Abandon heist</button>
      </div></div>`);
  }

  showHowto(back) {
    const t = this.game.hud.touch;
    this.screen(`<div class="card" style="max-width:600px">
      <h1>HOW TO STEAL</h1>
      <div class="howto">${t ? `
        🥸 Everyone looks like you. The detective only notices <b>weird behaviour</b>.<br>
        🕹️ Left thumb walks, right thumb turns the camera. <kbd>RUN</kbd> sprints.<br>
        ✨ <b>Hold</b> <kbd>✋</kbd> next to sparkly loot to steal it.<br>
        👁 Running, jumping and stealing in view raise <b>suspicion</b>.<br>
        😌 Sit, work or emote <kbd>😀</kbd> to calm things down.<br>
        🚽 Slip into a restroom unseen for a <b>new disguise</b>. 💨 Smoke bombs blind detectives.<br>
        🚪 Steal the quota, then follow the <b>green arrows</b> out!` : `
        🥸 You look exactly like everyone else. The detective doesn't know who you are - he only notices <b>weird behaviour</b>.<br>
        🕹️ <kbd>WASD</kbd> walk • <kbd>SHIFT</kbd> run • <kbd>SPACE</kbd> jump • <kbd>E</kbd> steal / sit / use • drag mouse to look • scroll to zoom<br>
        ✨ <b>Hold</b> <kbd>E</kbd> next to sparkly loot to steal it. Steal the quota, then escape through the glowing exit.<br>
        👁 Running, jumping and stealing in view raise <b>suspicion</b>. Bystanders who see you steal will shout for security!<br>
        😌 Sitting, working, drinking coffee, or emoting (<kbd>1</kbd>-<kbd>4</kbd>) - especially the same thing as people nearby - makes suspicion fade.<br>
        🚽 Duck into a restroom / outhouse / changing booth unseen to get a <b>new disguise</b>.<br>
        💨 Smoke bombs (<kbd>Q</kbd>) blind nearby detectives.<br>
        🕵️ If the detective is inspecting you - stay calm and do something normal!`}
      </div>
      <div class="row"><button class="btn green" data-act="${back === 'pause' ? 'back-pause' : 'hideout'}">GOT IT</button></div></div>`);
  }

  // ---------------------------------------------------------------- results
  showResults(r) {
    const g = this.game;
    const loot = g.level.loot.map((l) => `<img src="${g.hud.thumb(l.id)}" class="${l.stolen ? '' : 'miss'}" title="${l.name}">`).join('');
    const bon = r.bonuses.map(([n, v]) => `<div class="li"><span>${n}</span><b>+${fmtCash(v)}</b></div>`).join('');
    const next = LEVELS[g.nextLevelId()];
    const rank = r.rank;
    const el = this.screen(`<div class="card results" style="text-align:center;min-width:360px">
      <div class="stampbig ok">ESCAPED!</div>
      <h1>${LEVELS[g.levelId].name}</h1>
      <div class="res-cols"><div class="res-main">
      <div class="lootrow">${loot}</div>
      <div class="reslist"><div class="li"><span>Loot (${g.stolen.length} items)</span><b>+${fmtCash(r.loot)}</b></div>${bon}
      ${r.mul > 1 ? `<div class="li"><span>Heat multiplier</span><b>x${r.mul.toFixed(2)}</b></div>` : ''}</div>
      <div class="total" id="res-total">${fmtCash(r.total)}</div>
      <div class="rank"><div class="rname">🏅 ${rank.name}${rank.next ? ` → <span style="opacity:.6">${rank.next}</span>` : ''}</div><div class="rbar"><div class="rfill" id="rfill"></div></div></div>
      ${r.newUnlock ? `<p class="note" style="color:#1a7a2a">🔓 New heist unlocked: ${LEVELS[r.newUnlock].name}!</p>` : ''}
      ${r.tierUp ? `<p class="note" style="color:#c0302a">🔥 Heat level ${g.save.tier + 1} unlocked - more guards, bigger payouts!</p>` : ''}
      </div><div class="res-side">
      <div class="stars"><span class="star">⭐</span><span class="star">⭐</span><span class="star">⭐</span></div>
      <div class="row">
        <button class="btn green big" data-act="next">NEXT: ${next.name.toUpperCase()} ▶</button>
      </div>
      <div class="row">
        <button class="btn blue small" data-act="double">💰 Double cash <span class="ad">AD</span></button>
        <button class="btn ghost small" data-act="retry">↻ Replay</button>
        <button class="btn ghost small" data-act="hideout">🏠 Hideout</button>
      </div>
      </div></div></div>`, 'clear');
    void el;
    g.lineup.show(g.player.p.app);
    g.lineup.chars.forEach((c, i) => { c.anim.play(i === 2 ? 'cheer' : ['clap', 'shrug', 'facepalm', 'clap'][i % 4]); });
    const stars = el.querySelectorAll('.star');
    for (let i = 0; i < r.stars; i++) setTimeout(() => { stars[i].classList.add('on'); g.audio.star(i); }, 500 + i * 380);
    setTimeout(() => { const f = document.getElementById('rfill'); if (f) f.style.width = Math.round(rank.progress * 100) + '%'; }, 200);
  }

  showFail(reason) {
    const g = this.game;
    this.failReason = reason;
    g.hud.show(false);
    g.lineup.show(g.player.p.app);
    g.lineup.chars.forEach((c, i) => c.anim.play(i === 2 ? 'lineup' : ['shrug', 'listen', 'lineup', 'lookAround'][i % 4]));
    const title = reason === 'time' ? "TIME'S UP!" : 'BUSTED!';
    const sub = reason === 'time' ? 'The police arrived before you could escape.' : 'The detective saw right through your disguise.';
    const canCont = !g.continueUsed;
    this.screen(`<div class="card" style="text-align:center;min-width:340px">
      <div class="stampbig no">${reason === 'time' ? 'LATE!' : 'GUILTY'}</div>
      <h1>${title}</h1><p style="opacity:.75">${sub}</p>
      <p>Stolen: <b>${g.stolen.length}</b> / ${g.quota} needed</p>
      <div class="row" style="flex-direction:column">
        ${canCont ? `<button class="btn green big" data-act="continue">${reason === 'time' ? '⏱ +90 SECONDS' : '🥸 ONE MORE DISGUISE'} <span class="ad">AD</span></button>` : ''}
        <button class="btn ${canCont ? 'ghost' : 'green big'}" data-act="retry">↻ TRY AGAIN</button>
        <button class="btn ghost small" data-act="hideout">🏠 Hideout</button>
      </div></div>`, 'clear');
  }

  // ---------------------------------------------------------------- hideout (main menu)
  showHideout() {
    const g = this.game, s = g.save;
    const rank = rankOf(s.totalCash);
    const cur = s.unlocked.includes(s.current) ? s.current : 'office';
    this.screen(`<div class="title-block">
      <div class="big-logo"><div class="a">NOTHING</div><div class="b">TO SEE</div><div class="c">HERE</div></div>
      <div class="chips" style="margin-bottom:10px">
        <span class="stat-chip">💰 <b>${fmtCash(s.cash)}</b></span>
        <span class="stat-chip">🏅 ${rank.name}</span>
        <span class="stat-chip">🔥 Heat <b>${s.tier + 1}</b></span>
        <span class="stat-chip">💨 <b>${s.smoke}</b></span>
      </div>
      <div class="side-menu">
        <button class="btn green big" data-act="play" data-id="${cur}">▶ PLAY: ${LEVELS[cur].name.toUpperCase()}</button>
        <button class="btn" data-act="levels">🗺️ Choose heist</button>
        <button class="btn blue" data-act="shop">🛠️ Upgrades & gadgets</button>
        <button class="btn ghost small" data-act="howto">❓ How to play</button>
        <button class="btn ghost small" data-act="quality">✨ Graphics: ${g.gfx.quality === 'high' ? 'High' : 'Fast'}</button>
      </div></div>`, 'clear');
  }

  showLevels() {
    const g = this.game, s = g.save;
    const cards = LEVEL_ORDER.map((id) => {
      const d = LEVELS[id];
      const un = s.unlocked.includes(id);
      const st = (s.levels[id] && s.levels[id].stars) || 0;
      const best = (s.levels[id] && s.levels[id].best) || 0;
      const [ic, col] = THUMBS[id];
      const lootIcons = d.lootPreview ? d.lootPreview.map((l) => LOOT[l] ? `<img src="${g.hud.thumb(l)}" style="width:30px;height:30px">` : '').join('') : '';
      return `<button class="lvl ${un ? '' : 'locked'}" ${un ? `data-act="play" data-id="${id}"` : 'disabled'}>
        <div class="thumb" style="background:${col}">${ic}</div>
        <div class="ln">${d.name}</div><div class="lp">${d.place}</div>
        <div class="ls">${'⭐'.repeat(st)}${'<span style="opacity:.2">⭐</span>'.repeat(3 - st)}</div>
        <div class="ld">${d.desc}</div>
        <div>${lootIcons}</div>
        ${best ? `<div class="lb">Best: ${fmtCash(best)}</div>` : ''}
      </button>`;
    }).join('');
    this.screen(`<div class="card" style="width:min(980px,96vw)">
      <h1>CHOOSE YOUR HEIST</h1><p style="opacity:.7">Heat ${s.tier + 1}: finishing the last heist raises the heat - more guards, more cash.</p>
      <div class="levels">${cards}</div>
      <div class="row"><button class="btn ghost" data-act="hideout">◀ Back</button></div></div>`);
  }

  showShop() {
    const g = this.game, s = g.save;
    const items = Object.entries(UPGRADES).map(([k, u]) => {
      const lvl = s.upgrades[k];
      const maxed = lvl >= u.max;
      const cost = maxed ? 0 : u.cost[lvl];
      const pips = Array.from({ length: u.max }, (_, i) => `<span class="pip ${i < lvl ? 'on' : ''}"></span>`).join('');
      return `<div class="item"><div class="ic">${u.icon}</div><div class="grow"><div class="in">${u.name}</div><div class="id">${u.desc}</div><div class="pips">${pips}</div></div>
        <button class="btn small ${maxed ? 'ghost' : 'green'}" data-act="buy" data-k="${k}" ${maxed || s.cash < cost ? 'disabled' : ''}>${maxed ? 'MAX' : fmtCash(cost)}</button></div>`;
    }).join('');
    this.screen(`<div class="card" style="width:min(980px,96vw)">
      <div class="card-head"><h1>THE HIDEOUT</h1>
      <div class="cashline">💰 ${fmtCash(s.cash)}</div></div>
      <div class="shop">${items}
        <div class="item"><div class="ic">💨</div><div class="grow"><div class="in">Smoke Bombs ×2</div><div class="id">Blind nearby detectives. You have ${s.smoke}.</div></div>
          <button class="btn small green" data-act="smoke" ${s.cash < 400 ? 'disabled' : ''}>$400</button></div>
        <div class="item"><div class="ic">🎁</div><div class="grow"><div class="in">Free Smoke Bomb</div><div class="id">Watch a short ad</div></div>
          <button class="btn small blue" data-act="freesmoke">FREE <span class="ad">AD</span></button></div>
      </div>
      <div class="row"><button class="btn green" data-act="play" data-id="${s.unlocked.includes(s.current) ? s.current : 'office'}">▶ Play</button><button class="btn ghost" data-act="hideout">◀ Back</button></div></div>`);
  }
}
