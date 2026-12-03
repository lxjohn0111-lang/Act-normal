// Persistent progress (CrazyGames data module with localStorage fallback).
import { SDK } from './sdk.js';

const KEY = 'nothing-to-see-here-save-v1';

export const UPGRADES = {
  hands: { name: 'Quick Hands', desc: 'Steal items faster', icon: '🖐️', max: 5, cost: [250, 500, 900, 1500, 2400] },
  feet: { name: 'Sneaky Sneakers', desc: 'Sprinting draws less attention, more stamina', icon: '👟', max: 5, cost: [300, 600, 1000, 1700, 2600] },
  face: { name: 'Poker Face', desc: 'Suspicion cools down faster', icon: '😐', max: 5, cost: [300, 650, 1100, 1800, 2800] },
  lives: { name: 'Lawyer on Speed Dial', desc: '+1 life per heist', icon: '💼', max: 2, cost: [1500, 4000] },
};

export function defaultSave() {
  return {
    cash: 0, totalCash: 0, totalStolen: 0, heists: 0, busts: 0,
    upgrades: { hands: 0, feet: 0, face: 0, lives: 0 },
    smoke: 1,
    levels: {}, // id -> { stars, best }
    unlocked: ['office'],
    tier: 0,
    current: 'office',
    settings: { sound: true, music: true, quality: null },
    tutorial: false,
    lastDaily: '',
  };
}

function parseSave(raw) {
  try {
    if (raw) {
      const s = JSON.parse(raw);
      const d = defaultSave();
      return { ...d, ...s, upgrades: { ...d.upgrades, ...(s.upgrades || {}) }, settings: { ...d.settings, ...(s.settings || {}) } };
    }
  } catch (e) { /* corrupted save */ }
  return null;
}

export function loadSave() {
  return parseSave(SDK.getItem(KEY)) || defaultSave();
}

// The CrazyGames SDK came up late: read the cloud save and keep whichever save has more progress.
export function reconcileLateCloudSave(current) {
  let cloud = null;
  try { cloud = parseSave(SDK.sdk.data.getItem(KEY)); } catch (e) { return null; }
  SDK.switchToData();
  const pick = cloud && (cloud.totalCash || 0) >= (current.totalCash || 0) ? cloud : current;
  writeSave(pick);
  return pick;
}

export function writeSave(s) {
  try { SDK.setItem(KEY, JSON.stringify(s)); } catch (e) { /* */ }
}

export const RANKS = [
  [0, 'Rookie Pickpocket'], [1500, 'Petty Thief'], [4000, 'Sneaky Snatcher'], [8000, 'Cat Burglar'],
  [15000, 'Smooth Operator'], [26000, 'Heist Artist'], [42000, 'Master Thief'], [65000, 'Phantom'], [100000, 'Legend of the Lineup'],
];
export function rankOf(total) {
  let i = 0;
  while (i + 1 < RANKS.length && total >= RANKS[i + 1][0]) i++;
  const cur = RANKS[i], next = RANKS[i + 1];
  return { name: cur[1], idx: i, progress: next ? (total - cur[0]) / (next[0] - cur[0]) : 1, next: next ? next[1] : null, nextAt: next ? next[0] : null };
}
