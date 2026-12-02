// state.js — game state: creation, season math, save/load, small summaries.
// Pure data helpers only; no DOM, no canvas, no rules.

import { SEASONS, CROPS, CROP_ORDER } from './crops.js';

export const BED_COUNT = 12;
export const BED_COLUMNS = 4;
export const SAVE_KEY = 'sunny-plot-save';

export const QUESTS = [
  { id: 'harvest3', text: 'Harvest 3 crops', target: 3, reward: 15 },
  { id: 'tomato', text: 'Grow a Tomato', target: 1, reward: 20 },
  { id: 'earn100', text: 'Earn 100 coins', target: 100, reward: 25 },
];

/** A brand-new game, matching the spec's starting numbers. */
export function createFreshState() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) {
    beds.push({ crop: null, progress: 0, water: 55, flash: 0 });
  }
  const seeds = { lettuce: 5, carrot: 3, sunflower: 3, tomato: 3, pumpkin: 3 };
  const basket = { lettuce: 0, carrot: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
  return {
    coins: 42,
    day: 1,
    daysPassed: 0,
    rainy: false,
    seeds,
    basket,
    beds,
    quests: QUESTS.map((q) => ({ id: q.id, claimed: false, done: false })),
    totalHarvest: 0,
    totalEarned: 0,
    tomatoesHarvested: 0,
    log: ['Welcome to Sunny Plot! Plant a seed, water it, harvest it.'],
    toast: '',
    toastAt: 0,
    tool: 'plant',
    selectedCrop: 'lettuce',
    muted: false,
  };
}

/** Season index 0..3 from the total day number (10 days per season). */
export function seasonIndexOf(state) {
  return Math.floor((state.day - 1) / 10) % 4;
}

export function seasonOf(state) {
  return SEASONS[seasonIndexOf(state)];
}

/** Day within the current season, 1..10. */
export function dayInSeason(state) {
  return ((state.day - 1) % 10) + 1;
}

export function seasonName(state) {
  return seasonOf(state).name;
}

export function formatCoins(n) {
  return `${n}🪙`;
}

export function totalSeeds(state) {
  return CROP_ORDER.reduce((sum, id) => sum + (state.seeds[id] || 0), 0);
}

export function totalBasket(state) {
  return CROP_ORDER.reduce((sum, id) => sum + (state.basket[id] || 0), 0);
}

export function cropName(id) {
  const crop = CROPS.find((c) => c.id === id);
  return crop ? crop.name : id;
}

/** One-line summary of the current state, for debugging and tests. */
export function stateSummary(state) {
  const season = seasonOf(state);
  return `${season.name} Day ${dayInSeason(state)}/10 · Year Day ${state.day} · ${state.coins} coins · ${totalHarvestLabel(state)}`;
}

function totalHarvestLabel(state) {
  return `${state.totalHarvest} harvested`;
}

/** Persist the state to localStorage. Returns false on any failure, never throws. */
export function saveState(state) {
  try {
    const plain = { ...state, toast: '', toastAt: 0 };
    localStorage.setItem(SAVE_KEY, JSON.stringify(plain));
    return true;
  } catch (err) {
    return false;
  }
}

/** Load a saved state, or null when there is none / it is invalid. */
export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.beds) || data.beds.length !== BED_COUNT) return null;
    const fresh = createFreshState();
    const merged = { ...fresh, ...data };
    merged.seeds = { ...fresh.seeds, ...(data.seeds || {}) };
    merged.basket = { ...fresh.basket, ...(data.basket || {}) };
    merged.quests = fresh.quests.map((q) => {
      const saved = (data.quests || []).find((x) => x.id === q.id);
      return saved ? { ...q, ...saved } : q;
    });
    merged.log = Array.isArray(data.log) && data.log.length ? data.log.slice(0, 6) : fresh.log;
    return merged;
  } catch (err) {
    return null;
  }
}
