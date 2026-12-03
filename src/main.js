// Entry point: init the CrazyGames SDK, then drop the player straight into a heist.
import { SDK } from './core/sdk.js';
import { Game } from './game/game.js';

async function start() {
  try {
    await Promise.race([SDK.init(), new Promise((r) => setTimeout(r, 4000))]);
  } catch (e) { /* run without SDK */ }
  // make sure the display font is ready so canvas-drawn signs use it
  try { await Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* */ }
  const game = new Game();
  window.__game = game;
  await game.boot();
  window.__done = true;
}

// keep the page from scrolling / zooming / opening context menus while playing
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
document.addEventListener('gesturestart', (e) => e.preventDefault());

start().catch((e) => {
  console.error(e);
  window.__done = true;
  const t = document.getElementById('load-text');
  if (t) t.textContent = 'Something went wrong: ' + (e && e.message);
});
