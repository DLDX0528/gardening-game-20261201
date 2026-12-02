// garden.js — the rules of Sunny Plot: plant, water, harvest, buy, quests, end day.
// Pure logic only: every function reads and writes the passed state object,
// never touches the canvas or the DOM. Sound is reported back through the
// `sfx` name on the returned result so main.js can play it.

import { cropById, harvestValue, seasonById } from './crops.js';
import { seasonOf, seasonName, dayInSeason, QUESTS } from './state.js';

export const MAX_LOG = 6;
export const TOAST_MS = 2600;

/** Add a log line (newest first, keep at most 6). */
export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > MAX_LOG) state.log.length = MAX_LOG;
}

/** Show a toast message (state.toastAt is a Date.now() timestamp). */
export function showToast(state, text) {
  state.toast = text;
  state.toastAt = Date.now();
}

/** Is this bed ripe and ready to harvest? */
export function isRipe(bed) {
  return !!bed.crop && bed.progress >= 1;
}

/** Is this bed thirsty (planted, water under 30)? */
export function isThirsty(bed) {
  return !!bed.crop && bed.water < 30;
}

/** Plant the selected seed in a bed. Returns { ok, sfx }. */
export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const crop = cropById(state.selectedCrop);
  if (!crop) return { ok: false, sfx: 'error' };
  if (bed.crop) {
    showToast(state, 'That bed is already planted!');
    return { ok: false, sfx: 'error' };
  }
  if ((state.seeds[crop.id] || 0) <= 0) {
    showToast(state, `Out of ${crop.name} seeds — buy more in the shop!`);
    return { ok: false, sfx: 'error' };
  }
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.progress = 0;
  if (bed.water < 45) bed.water = 45;
  bed.flash = Date.now();
  addLog(state, `Planted ${crop.name} in bed ${bedIndex + 1}.`);
  return { ok: true, sfx: 'plant' };
}

/** Water a bed. Returns { ok, sfx }. */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.crop) {
    bed.water = 100;
    const crop = cropById(bed.crop);
    addLog(state, `Watered the ${crop ? crop.name : bed.crop} in bed ${bedIndex + 1}. 💧`);
  } else {
    bed.water = Math.min(100, bed.water + 30);
    showToast(state, 'Watered bare soil — plant something there!');
  }
  bed.flash = Date.now();
  return { ok: true, sfx: 'water' };
}

/** Harvest a ripe bed. Returns { ok, sfx, coins }. */
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!isRipe(bed)) return { ok: false, sfx: 'error', coins: 0 };
  const crop = cropById(bed.crop);
  const season = seasonOf(state);
  const coins = harvestValue(crop, season.id);
  state.coins += coins;
  state.totalEarned += coins;
  state.totalHarvest += crop.yield;
  state.basket[crop.id] = (state.basket[crop.id] || 0) + crop.yield;
  if (crop.id === 'tomato') state.tomatoesHarvested += crop.yield;
  bed.crop = null;
  bed.progress = 0;
  bed.water = 50;
  bed.flash = Date.now();
  addLog(state, `Harvested ${crop.yield}× ${crop.name} for ${coins} coins! 🎉`);
  if (crop.favouriteSeason === season.id) {
    addLog(state, `${crop.name} loves ${season.name} — seasonal bonus!`);
  }
  updateQuests(state);
  return { ok: true, sfx: 'harvest', coins };
}

/** Buy one seed of the given crop. Returns { ok, sfx }. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, sfx: 'error' };
  if (state.coins < crop.seedPrice) {
    showToast(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice} 🪙).`);
    return { ok: false, sfx: 'error' };
  }
  state.coins -= crop.seedPrice;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
  addLog(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return { ok: true, sfx: 'coin' };
}

/** Refresh each quest's done flag from the totals. */
export function updateQuests(state) {
  for (const quest of state.quests) {
    if (quest.claimed || quest.done) continue;
    if (quest.id === 'harvest3' && state.totalHarvest >= 3) quest.done = true;
    if (quest.id === 'tomato' && state.tomatoesHarvested >= 1) quest.done = true;
    if (quest.id === 'earn100' && state.totalEarned >= 100) quest.done = true;
  }
}

/** Current progress (0..target) of a quest. */
export function questProgress(state, questId) {
  if (questId === 'harvest3') return Math.min(state.totalHarvest, 3);
  if (questId === 'tomato') return Math.min(state.tomatoesHarvested, 1);
  if (questId === 'earn100') return Math.min(state.totalEarned, 100);
  return 0;
}

/** Claim a finished quest's reward. Returns { ok, sfx }. */
export function claimQuest(state, questId) {
  const quest = state.quests.find((q) => q.id === questId);
  const def = QUESTS.find((q) => q.id === questId);
  if (!quest || !def || quest.claimed || !quest.done) return { ok: false, sfx: 'error' };
  quest.claimed = true;
  state.coins += def.reward;
  addLog(state, `Quest done: "${def.text}" — +${def.reward} coins! ⭐`);
  return { ok: true, sfx: 'coin' };
}

/** Roll tomorrow's weather: rain with probability 0.22. `rand` is injectable for tests. */
export function rollWeather(rand = Math.random) {
  return rand() < 0.22;
}

/**
 * End the day. Settlement order (spec 4.4):
 * 1. daysPassed + 1. 2. Rain soaks every bed. 3. Per bed: empty beds dry,
 *    watered crops grow 1/growDays (thirsty crops do not grow), all beds lose
 *    water. 4. Day + 1, season change on the boundary. 5. Roll tomorrow's
 *    weather. 6-8. Log lines.
 */
export function endDay(state, rand = Math.random) {
  const oldDay = state.day;
  state.daysPassed += 1;
  const wasRainy = state.rainy;
  if (wasRainy) {
    for (const bed of state.beds) bed.water = 100;
  }
  let grew = 0;
  let ripened = 0;
  for (const bed of state.beds) {
    if (!bed.crop) {
      bed.water = Math.max(0, bed.water - 25);
    } else {
      const crop = cropById(bed.crop);
      if (bed.water >= 30 && crop) {
        const before = bed.progress;
        bed.progress = Math.min(1, bed.progress + 1 / crop.growDays);
        grew += 1;
        if (before < 1 && bed.progress >= 1) ripened += 1;
      }
      bed.water = Math.max(0, bed.water - 35);
    }
    bed.flash = 0;
  }
  state.day += 1;
  const seasonChanged = dayInSeason(state) === 1 && state.day > 1;
  if (seasonChanged) {
    addLog(state, `A new season begins: ${seasonName(state)}! 🌷`);
  }
  state.rainy = rollWeather(rand);
  if (wasRainy) {
    addLog(state, 'Rain fell overnight — every bed is soaked! 🌧️');
  }
  const sky = state.rainy ? 'under rain clouds' : 'in sunshine';
  const ripePart = ripened > 0 ? `, ${ripened} ripened` : '';
  addLog(state, `Day ${state.day} dawns ${sky}. ${grew} crops grew${ripePart}.`);
  addLog(state, `— Day ${oldDay} ends, day ${state.day} begins —`);
  return { ok: true, sfx: 'newday', grew, ripened, seasonChanged };
}
