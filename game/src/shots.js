// shots.js — screenshot presets and the self-test for Sunny Plot.
// Presets stage the game for the four screenshots (spec section 10).
// The self-test runs a full play loop with deterministic weather (always
// sunny) and reports 14 PASS/FAIL checks (spec section 11).

import { createFreshState, seasonIndexOf } from './state.js';
import { plantSeed, waterBed, buySeed, harvestBed, endDay, questProgress, updateQuests } from './garden.js';
import { harvestValue, cropById } from './crops.js';

function emptyBeds(state) {
  for (const bed of state.beds) {
    bed.crop = null;
    bed.progress = 0;
    bed.water = 55;
    bed.flash = 0;
  }
}

function setBed(state, index, crop, progress, water) {
  const bed = state.beds[index];
  bed.crop = crop;
  bed.progress = progress;
  bed.water = water;
  bed.flash = 0;
}

/** Apply a named screenshot preset to a fresh state. Returns true when known. */
export function applyShot(state, name) {
  if (name === 'cover') {
    state.day = 6;
    state.coins = 128;
    state.rainy = false;
    state.tool = 'water';
    state.selectedCrop = 'tomato';
    emptyBeds(state);
    setBed(state, 0, 'lettuce', 1, 90);
    setBed(state, 1, 'carrot', 0.15, 40);
    setBed(state, 2, 'sunflower', 0.55, 80);
    setBed(state, 3, 'tomato', 1, 95);
    setBed(state, 4, 'lettuce', 0.45, 25);
    setBed(state, 5, 'pumpkin', 0.35, 70);
    setBed(state, 6, 'carrot', 1, 60);
    setBed(state, 7, 'tomato', 0.75, 85);
    setBed(state, 8, 'sunflower', 0.1, 50);
    setBed(state, 9, 'lettuce', 1, 55);
    setBed(state, 10, 'pumpkin', 0.9, 30);
    setBed(state, 11, 'carrot', 0.6, 75);
    state.basket = { lettuce: 4, carrot: 2, sunflower: 0, tomato: 1, pumpkin: 0 };
    state.seeds = { lettuce: 5, carrot: 3, sunflower: 3, tomato: 4, pumpkin: 2 };
    state.totalHarvest = 7;
    state.totalEarned = 96;
    state.quests[0].done = true;
    state.log = [
      'Harvested 2× Tomato for 72 coins! 🎉',
      'Tomato loves Summer — seasonal bonus!',
      'Day 6 dawns in sunshine. 5 crops grew, 2 ripened.',
    ];
    return true;
  }
  if (name === 'plant') {
    state.day = 1;
    state.coins = 42;
    state.rainy = false;
    state.tool = 'plant';
    state.selectedCrop = 'lettuce';
    emptyBeds(state);
    setBed(state, 0, 'lettuce', 0.1, 80);
    setBed(state, 1, 'lettuce', 0, 70);
    setBed(state, 4, 'carrot', 0.05, 65);
    state.basket = { lettuce: 0, carrot: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
    state.log = ['Welcome to Sunny Plot! Plant a seed, water it, harvest it.'];
    return true;
  }
  if (name === 'harvest') {
    state.day = 14;
    state.coins = 312;
    state.rainy = false;
    state.tool = 'harvest';
    state.selectedCrop = 'tomato';
    emptyBeds(state);
    setBed(state, 0, 'tomato', 1, 60);
    setBed(state, 1, 'tomato', 1, 55);
    setBed(state, 2, 'sunflower', 1, 70);
    setBed(state, 3, 'lettuce', 1, 50);
    setBed(state, 4, 'carrot', 1, 65);
    setBed(state, 5, 'pumpkin', 0.8, 80);
    setBed(state, 6, 'sunflower', 0.7, 75);
    setBed(state, 7, 'tomato', 0.9, 40);
    setBed(state, 8, 'lettuce', 0.5, 85);
    setBed(state, 9, 'carrot', 0.6, 90);
    setBed(state, 10, 'pumpkin', 1, 45);
    setBed(state, 11, 'lettuce', 1, 60);
    state.basket = { lettuce: 8, carrot: 4, sunflower: 3, tomato: 6, pumpkin: 1 };
    state.totalHarvest = 22;
    state.totalEarned = 288;
    state.tomatoesHarvested = 6;
    state.quests[0].claimed = true;
    state.quests[0].done = true;
    state.quests[1].done = true;
    state.log = [
      'Harvested 2× Tomato for 72 coins! 🎉',
      'Quest done: "Grow a Tomato" — +20 coins! ⭐',
      'A new season begins: Summer! 🌷',
    ];
    return true;
  }
  if (name === 'autumn') {
    state.day = 28;
    state.coins = 245;
    state.rainy = true;
    state.tool = 'water';
    state.selectedCrop = 'pumpkin';
    emptyBeds(state);
    setBed(state, 0, 'pumpkin', 1, 100);
    setBed(state, 1, 'pumpkin', 0.95, 100);
    setBed(state, 2, 'carrot', 1, 100);
    setBed(state, 3, 'tomato', 0.7, 100);
    setBed(state, 4, 'sunflower', 0.4, 100);
    setBed(state, 5, 'lettuce', 1, 100);
    setBed(state, 6, 'pumpkin', 0.6, 100);
    setBed(state, 7, 'carrot', 0.85, 100);
    setBed(state, 8, 'tomato', 1, 100);
    setBed(state, 9, 'lettuce', 0.3, 100);
    setBed(state, 10, 'sunflower', 1, 100);
    setBed(state, 11, 'pumpkin', 0.5, 100);
    state.basket = { lettuce: 0, carrot: 5, sunflower: 0, tomato: 0, pumpkin: 3 };
    state.seeds = { lettuce: 5, carrot: 3, sunflower: 3, tomato: 3, pumpkin: 3 };
    state.totalHarvest = 18;
    state.totalEarned = 210;
    state.log = [
      'Rain fell overnight — every bed is soaked! 🌧️',
      'Pumpkin loves Autumn — seasonal bonus!',
      'Day 28 dawns under rain clouds. 6 crops grew, 3 ripened.',
    ];
    return true;
  }
  return false;
}

/** Deterministic random: always 0.9, so it never rains in the self-test. */
const alwaysSunny = () => 0.9;

/**
 * Run the 14 self-test checks on a fresh state. Returns
 * { passed, total, results: [{ name, ok }] }.
 */
export function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push({ name, ok: !!ok });
  const state = createFreshState();

  check('Fresh state has 12 beds', state.beds.length === 12);
  check('Starting coins are 42', state.coins === 42);

  state.selectedCrop = 'lettuce';
  state.tool = 'plant';
  const planted = plantSeed(state, 0);
  check('Plant lettuce in bed 1', planted.ok && state.beds[0].crop === 'lettuce');

  const replant = plantSeed(state, 0);
  check('Replanting the same bed fails', !replant.ok && state.beds[0].crop === 'lettuce');

  const watered = waterBed(state, 0);
  check('Watering bed 1 sets water to 100', watered.ok && state.beds[0].water === 100);

  const bought = buySeed(state, 'tomato');
  check('Buy a tomato seed (3 -> 4)', bought.ok && state.seeds.tomato === 4);

  endDay(state, alwaysSunny);
  check('After one day, total day is 2', state.day === 2);
  check('Watered crop grew (progress > 0)', state.beds[0].progress > 0);

  endDay(state, alwaysSunny);
  check('Lettuce is ripe after two days', state.beds[0].progress >= 1);

  const beforeCoins = state.coins;
  const expected = harvestValue(cropById('lettuce'), 'spring');
  const harvested = harvestBed(state, 0);
  check('Harvest pays the expected coins', harvested.ok && harvested.coins > 0 && state.coins === beforeCoins + expected);
  check('Harvest counts (basket >= 2, total >= 2)', state.basket.lettuce >= 2 && state.totalHarvest >= 2);

  updateQuests(state);
  check('Quest progress advanced (Harvest 3 > 0)', questProgress(state, 'harvest3') > 0);

  const seasonState = createFreshState();
  for (let i = 0; i < 10; i++) endDay(seasonState, alwaysSunny);
  check('After 10 days it is summer, day 11', seasonIndexOf(seasonState) === 1 && seasonState.day === 11);

  check('Crop table has 5 crops', cropById('lettuce') && cropById('carrot') && cropById('sunflower') && cropById('tomato') && cropById('pumpkin'));

  const passed = results.filter((r) => r.ok).length;
  return { passed, total: results.length, results };
}
