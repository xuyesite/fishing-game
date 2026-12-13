// state.js — what the angler keeps between casts and between visits:
// coins, gear, the species log, and today's tally. Saved to localStorage
// when the browser allows it; the game runs fine when it does not.

import { DAY, GEAR, SPECIES } from './config.js';

const SAVE_KEY = 'duskwater-angler-v1';

export function freshState() {
  const gear = {};
  for (const g of GEAR) gear[g.id] = 0;
  const log = {};
  for (const s of SPECIES) log[s.id] = { count: 0, bestKg: 0 };
  return {
    coins: 25,
    gear,
    log,
    day: 1,
    hour: DAY.startHour,
    weather: 'clear', // 'clear' | 'rain', rolled each morning
    today: { casts: 0, caught: 0, coins: 0, bestName: null, bestKg: 0 },
    totals: { casts: 0, caught: 0, coins: 0, escaped: 0, snapped: 0 },
    muted: false,
    seenHints: {},
  };
}

export function loadState() {
  const base = freshState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    // Merge over a fresh state so new fields never arrive undefined.
    const merged = { ...base, ...saved };
    merged.gear = { ...base.gear, ...(saved.gear || {}) };
    merged.log = { ...base.log, ...(saved.log || {}) };
    merged.today = { ...base.today, ...(saved.today || {}) };
    merged.totals = { ...base.totals, ...(saved.totals || {}) };
    merged.seenHints = saved.seenHints || {};
    return merged;
  } catch {
    return base;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Private mode, file://, a locked-down host: play on without saving.
  }
}

// Record a landed fish: log it, pay for it, and report what was special.
export function recordCatch(state, species, kg, coins) {
  const entry = state.log[species.id];
  const isNewSpecies = entry.count === 0;
  const isPersonalBest = kg > entry.bestKg;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  state.coins += coins;
  state.today.caught += 1;
  state.today.coins += coins;
  if (kg > state.today.bestKg) {
    state.today.bestKg = kg;
    state.today.bestName = species.name;
  }
  state.totals.caught += 1;
  state.totals.coins += coins;
  saveState(state);
  return { isNewSpecies, isPersonalBest };
}

export function speciesLogged(state) {
  return SPECIES.filter((s) => state.log[s.id].count > 0).length;
}

// "07:40" from a fractional hour.
export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
