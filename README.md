# Nothing To See Here

A cozy-chaotic **hide-in-plain-sight heist game** for the browser, built for **CrazyGames** (SDK v3 integrated).

You look exactly like every other NPC. The detective doesn't know who you are — only who is *acting weird*.
Steal the loot, keep your suspicion low, blend in with the crowd, and slip out the exit.

The game boots **straight into gameplay** (no title screen). Menus only appear after your first heist ends.

## Features

- **4 hand-built heists** with their own look, music mood, loot and twist:
  - *Nine to Thief*: an evening office floor with a glass meeting room, a boss office with a safe, and a lobby elevator escape.
  - *Campfire Caper*: a lakeside summer camp at night with a crackling campfire, a cornfield to hide in, a dock, outhouses, and a ranger with a flashlight.
  - *Art Attack*: a natural history museum with a dinosaur skeleton, an Egyptian wing, security cameras, blinking lasers and a restricted vault.
  - *Black Tie Burglary*: a mansion gala with a light-up dance floor, a jazz stage, a library, a bar and a hedge garden. Dancing is normal here.
- **Exit guidance**: once you have stolen enough, glowing arrows on the floor, an arrow over your head, a banner and a route on the minimap lead you to the exit.
- **Kid-friendly pacing**: heists last 6.5-7.5 minutes, suspicion builds slowly and fades quickly, and detectives are a little slower than you.
- **Characters**: one smoothly skinned body per character. Shoulders, elbows, hips and knees bend as one piece, with chunky cartoon hands and full limbs. Outfits, hair and faces are layered on top.
- **Endless heat tiers**: finishing the last heist raises the heat. You get more guards, less time and a bigger payout multiplier.
- **Suspicion system**:
  - Running, jumping, loitering and stealing in view raise suspicion.
  - Sitting, working, drinking coffee or copying what nearby NPCs do lowers it.
  - Bystanders who see you steal will shout for security.
- **Detective AI**: patrols, gets suspicious, walks over to inspect you, chases, searches your last known position, discovers missing loot, and sometimes tackles an innocent.
- **Disguise booths** (restrooms, outhouses, powder rooms): duck in unseen to get a brand-new look.
- **Gadgets & upgrades**: Quick Hands, Sneaky Sneakers, Poker Face, Lawyer on Speed Dial (+1 life) and smoke bombs.
- **Meta progression**: cash, ranks, stars per heist, best scores, and a police-lineup diorama behind every menu.
- **Procedural everything**: every model, texture, character, sound effect and the swing-jazz soundtrack is generated in code. There are no external art assets.
- Mobile support: a dedicated phone layout for portrait and landscape (compact HUD rows that never overlap, one right-thumb action cluster with steal-progress and stamina rings, emotes behind one button, shorter phone texts, scrollable menus), virtual joystick, auto quality fallback.

## Controls

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Walk | WASD / arrows | left stick |
| Run (suspicious!) | Shift | RUN |
| Steal / sit / use | hold E (or F) | ✋ (STEAL / BLEND / USE) |
| Jump | Space | JUMP |
| Emotes | 1–4 | 😀 EMOTE, then pick one |
| Smoke bomb | Q (or G) | 💨 |
| Map | M | minimap |
| Camera | drag with the mouse, scroll to zoom | drag right side |
| Pause | Esc / P | ⏸ |

## CrazyGames SDK integration

`src/core/sdk.js` wraps SDK v3 (`https://sdk.crazygames.com/crazygames-sdk-v3.js`, loaded in `index.html`):

- `SDK.init()` on boot, with a graceful fallback when running outside CrazyGames.
- `loadingStart` / `loadingStop` around the initial level build.
- `gameplayStart` / `gameplayStop` on play, pause, results and menus.
- `happytime()` on 3-star clears, new unlocks and heat-tier ups.
- **Midgame ads** between heists, rate-limited to one every 150 seconds and only after the first heist.
- **Rewarded ads**:
  - double your heist cash;
  - a second chance after failing (+90 seconds, or one more life after getting caught);
  - a free smoke bomb.
- Game audio is muted while an ad plays, and the CrazyGames `muteAudio` setting is respected.
- **Progress is saved with the SDK data module** (`SDK.data.getItem` / `setItem`, synced to the player's CrazyGames account). On CrazyGames the game reads and writes only through the data module; `localStorage` is used only when the game runs somewhere else. The storage backend is fixed on the first read, and if the SDK finishes starting after the save was already loaded, the cloud save is picked up instead of being overwritten. In the upload form, answer "Does your game save progress?" with **Yes, using the Data Module**.

## Build & upload

```bash
npm install
npm run package:cg   # production build + crazygames-upload/nothing-to-see-here.zip
```

`crazygames-upload/` holds everything for the CrazyGames submission:

- `nothing-to-see-here.zip`: contains a single self-contained `index.html` (game code, styles and fonts inlined; the only external tag is the CrazyGames SDK). Upload it as the HTML5 build.
- `video-landscape-1920x1080.mp4` and `video-portrait-1080x1620.mp4`: preview videos (16:9 and 2:3, under 20 s, no audio).
- `STORE-TEXT.md`: description, controls and upload-form answers.

`npm run build` alone builds the multi-file version into `dist/`. `npm run build:dev` makes an unminified build with source maps.

Re-record the videos from real gameplay (needs `ffmpeg`; run a build first):

```bash
node dev/video.cjs crazygames-upload/video-landscape-1920x1080.mp4 landscape
node dev/video.cjs crazygames-upload/video-portrait-1080x1620.mp4 portrait
```

The recorder runs the game on a virtual clock and advances it exactly one frame per capture, so the videos are smooth even on a slow machine. Other checks: `node dev/sdkdata.cjs [dist dir | index.html]` (saving through the data module), `node dev/mobile.cjs <outdir>` (phone layouts and overlaps).

## Project layout

```
src/
  main.js            entry: SDK init -> Game.boot()
  game/              game director (flow, suspicion, camera), renderer/post-fx, particles, line-up scene
  actors/            Person (movement + skinned character), NPC, Detective, Player, procedural animator
  models/            character builder (single skinned mesh, seamless limbs), props, loot
  world/level.js     level base: batching, colliders, nav grid + A*, line of sight, activity spots
  levels/            office, camp, museum, gala
  ui/                HUD + menus
  core/              input, audio (procedural music/SFX), save, CrazyGames SDK wrapper, utils
  gfx/               geometry builder, materials (rim light, see-through dither), canvas textures
dev/                 headless Playwright helpers used during development (screenshots, playtests)
tools/build.mjs      esbuild bundler
tools/package-crazygames.mjs   single-file index.html + zip for CrazyGames
```
