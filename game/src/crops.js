// crops.js — crop and season data for Sunny Plot, plus pure helpers.
// All tuned numbers live here; nothing in this file touches the DOM or canvas.

export const SEASONS = [
  { id: 'spring', name: 'Spring', label: '🌸 Spring', days: 10, sky: '#bfe8ff', grass: '#7ec850', favourite: 'lettuce' },
  { id: 'summer', name: 'Summer', label: '☀️ Summer', days: 10, sky: '#ffe9a8', grass: '#5fb53a', favourite: 'tomato' },
  { id: 'autumn', name: 'Autumn', label: '🍂 Autumn', days: 10, sky: '#ffd9a0', grass: '#c98f3d', favourite: 'pumpkin' },
  { id: 'winter', name: 'Winter', label: '❄️ Winter', days: 10, sky: '#dfe9f5', grass: '#a8b8a0', favourite: 'carrot' },
];

export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', emoji: '🥬', seedPrice: 3, sellPrice: 9, yield: 2, growDays: 2, favouriteSeason: 'spring', color: '#5fbf3f', blurb: 'Fast and friendly. Loves spring rain.' },
  { id: 'carrot', name: 'Carrot', emoji: '🥕', seedPrice: 4, sellPrice: 12, yield: 2, growDays: 3, favouriteSeason: 'winter', color: '#ff7f2a', blurb: 'Sweetens in the cold. A winter staple.' },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', seedPrice: 6, sellPrice: 16, yield: 1, growDays: 3, favouriteSeason: 'summer', color: '#ffc93c', blurb: 'Tall, sunny, and worth a smile.' },
  { id: 'tomato', name: 'Tomato', emoji: '🍅', seedPrice: 8, sellPrice: 24, yield: 2, growDays: 4, favouriteSeason: 'summer', color: '#e8442e', blurb: 'The summer star. Slow, but pays well.' },
  { id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', seedPrice: 10, sellPrice: 34, yield: 1, growDays: 5, favouriteSeason: 'autumn', color: '#ff8c1a', blurb: "Big, slow, golden. Autumn's jackpot." },
];

export const CROP_ORDER = ['lettuce', 'carrot', 'sunflower', 'tomato', 'pumpkin'];

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Almost ripe', 'Ripe!'];

/** Growth stage 0-4 from progress 0..1. Thresholds: 0 / 0.3 / 0.6 / 1. */
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.6) return 3;
  if (progress >= 0.3) return 2;
  if (progress > 0) return 1;
  return 0;
}

/** Coins for one harvest: round(sellPrice * yield * seasonFactor). Factor 1.5 in the crop's favourite season. */
export function harvestValue(crop, seasonId) {
  const factor = crop.favouriteSeason === seasonId ? 1.5 : 1;
  return Math.round(crop.sellPrice * crop.yield * factor);
}

/** Whole days left until ripe (0 when ripe). */
export function daysLeft(crop, progress) {
  if (progress >= 1) return 0;
  return Math.ceil((1 - progress) * crop.growDays);
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonById(id) {
  return SEASONS.find((s) => s.id === id) || SEASONS[0];
}
