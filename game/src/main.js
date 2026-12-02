// main.js — Sunny Plot startup, HUD, tool handling and the main loop.

import { CROPS, CROP_ORDER, SEASONS } from './crops.js';
import { createFreshState, loadState, saveState, seasonOf, seasonIndexOf, dayInSeason, totalSeeds, totalBasket } from './state.js';
import { plantSeed, waterBed, harvestBed, buySeed, claimQuest, endDay, isRipe, questProgress, addLog } from './garden.js';
import { renderFrame } from './render.js';
import { bindInput } from './input.js';
import { ensureAudio, toggleMuted, setMuted, playSfx } from './audio.js';
import { applyShot, runSelfTest } from './shots.js';
import { QUESTS } from './state.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selfTestMode = params.get('selftest') === '1';
const useSave = !shotName && !selfTestMode;

let state = createFreshState();
if (shotName) {
  applyShot(state, shotName);
} else if (!selfTestMode) {
  state = loadState() || createFreshState();
}
setMuted(state.muted);

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const gardener = { x: 480, y: 600, targetX: 480, targetY: 600, wateringUntil: 0 };
let hoveredBed = -1;
let lastFrame = performance.now();

function save() {
  if (useSave) saveState(state);
}

function play(name) {
  playSfx(name);
}

// ---------------------------------------------------------------- HUD

const $ = (id) => document.getElementById(id);

function renderCalendar() {
  const grid = $('calendar-grid');
  const idx = seasonIndexOf(state);
  grid.innerHTML = '';
  SEASONS.forEach((season, i) => {
    const cell = document.createElement('div');
    cell.className = 'season-cell' + (i === idx ? ' current' : '');
    const status = i === idx ? `Day ${dayInSeason(state)}/10` : i < idx ? 'Done ✓' : 'Next';
    cell.innerHTML = `<div class="season-emoji">${season.label.split(' ')[0]}</div><div class="season-name">${season.name}</div><div class="season-status">${status}</div>`;
    grid.appendChild(cell);
  });
  $('calendar-status').textContent = `${seasonOf(state).label} · Day ${dayInSeason(state)}/10 · Year Day ${state.day}`;
  $('weather-line').textContent = `${state.rainy ? '🌧️ Rainy' : '☀️ Sunny'} · 🪙 ${state.coins}`;
}

function renderShop() {
  $('seed-total').textContent = `Seeds: ${totalSeeds(state)}`;
  const wrap = $('seed-cards');
  wrap.innerHTML = '';
  for (const crop of CROPS) {
    const card = document.createElement('div');
    const selected = state.tool === 'plant' && state.selectedCrop === crop.id;
    card.className = 'seed-card' + (selected ? ' selected' : '');
    const bonus = crop.favouriteSeason === seasonOf(state).id;
    card.innerHTML = `<div class="seed-emoji">${crop.emoji}</div><div class="seed-name">${crop.name}</div><div class="seed-meta">Own ${state.seeds[crop.id] || 0} · ${crop.seedPrice}🪙</div><div class="seed-meta">${crop.growDays}d · ${bonus ? '⭐ Season bonus!' : `loves ${crop.favouriteSeason}`}</div>`;
    card.addEventListener('click', () => {
      state.selectedCrop = crop.id;
      state.tool = 'plant';
      renderHud();
    });
    card.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      const result = buySeed(state, crop.id);
      play(result.sfx);
      save();
      renderHud();
    });
    wrap.appendChild(card);
  }
}

function renderBasket() {
  $('basket-summary').textContent = `Basket: ${totalBasket(state)} crops · earned ${state.totalEarned}🪙`;
  const wrap = $('basket-chips');
  wrap.innerHTML = '';
  for (const crop of CROPS) {
    const chip = document.createElement('span');
    chip.className = 'basket-chip';
    chip.textContent = `${crop.emoji} ${crop.name} ×${state.basket[crop.id] || 0}`;
    wrap.appendChild(chip);
  }
}

function renderQuests() {
  const wrap = $('quest-list');
  wrap.innerHTML = '';
  for (const def of QUESTS) {
    const quest = state.quests.find((q) => q.id === def.id);
    const progress = questProgress(state, def.id);
    const row = document.createElement('div');
    row.className = 'quest-row' + (quest.claimed ? ' claimed' : '');
    const mark = quest.done ? '✅' : '🎯';
    row.innerHTML = `<span>${mark} ${def.text} — ${progress}/${def.target} (+${def.reward}🪙)</span>`;
    if (quest.done && !quest.claimed) {
      const btn = document.createElement('button');
      btn.className = 'claim-btn';
      btn.textContent = 'Claim';
      btn.addEventListener('click', () => {
        const result = claimQuest(state, def.id);
        play(result.sfx);
        save();
        renderHud();
      });
      row.appendChild(btn);
    }
    wrap.appendChild(row);
  }
}

function renderLog() {
  const wrap = $('log-list');
  wrap.innerHTML = '';
  for (const line of state.log.slice(0, 3)) {
    const item = document.createElement('div');
    item.className = 'log-line';
    item.textContent = line;
    wrap.appendChild(item);
  }
}

function renderToolbar() {
  const crop = CROPS.find((c) => c.id === state.selectedCrop);
  const name =
    state.tool === 'plant' ? `🌱 ${crop ? crop.name : ''} Seeds`
    : state.tool === 'water' ? '🪣 Watering Can'
    : '🧺 Harvest Basket';
  $('tool-name').textContent = name;
  for (const btn of document.querySelectorAll('.tool-btn')) {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  }
  $('btn-sound').textContent = state.muted ? '🔇 Muted' : '🔊 Sound';
}

function renderHud() {
  renderCalendar();
  renderShop();
  renderBasket();
  renderQuests();
  renderLog();
  renderToolbar();
}

// ---------------------------------------------------------------- actions

function useToolOnBed(index) {
  const bed = state.beds[index];
  ensureAudio();
  if (isRipe(bed)) {
    const result = harvestBed(state, index);
    play(result.sfx);
    save();
    renderHud();
    return;
  }
  if (state.tool === 'plant') {
    const result = plantSeed(state, index);
    play(result.sfx);
    save();
  } else if (state.tool === 'water') {
    const result = waterBed(state, index);
    gardener.wateringUntil = performance.now() + 900;
    play(result.sfx);
    save();
  } else if (state.tool === 'harvest') {
    if (bed.crop) {
      const crop = CROPS.find((c) => c.id === bed.crop);
      state.toast = `${crop ? crop.name : bed.crop} is not ripe yet — keep watering!`;
      state.toastAt = Date.now();
      play('error');
    }
  }
  renderHud();
}

function doEndDay() {
  ensureAudio();
  const result = endDay(state);
  play(result.sfx);
  save();
  renderHud();
}

function pickSeed(index) {
  const crop = CROP_ORDER[index];
  if (!crop) return;
  state.selectedCrop = crop;
  state.tool = 'plant';
  renderHud();
}

// ---------------------------------------------------------------- input

bindInput(canvas, {
  onHover: (bed) => { hoveredBed = bed; },
  onMove: () => {},
  onBedClick: (bed) => useToolOnBed(bed),
  onWalkTo: (x, y) => {
    gardener.targetX = x;
    gardener.targetY = y;
  },
  onPickSeed: pickSeed,
  onTool: (tool) => {
    state.tool = tool;
    renderHud();
  },
  onEndDay: doEndDay,
  onMute: () => {
    const muted = toggleMuted();
    state.muted = muted;
    renderHud();
  },
  onStep: (dx, dy) => {
    gardener.x = Math.max(40, Math.min(920, gardener.x + dx));
    gardener.y = Math.max(560, Math.min(620, gardener.y + dy));
    gardener.targetX = gardener.x;
    gardener.targetY = gardener.y;
  },
});

$('btn-end-day').addEventListener('click', doEndDay);
$('btn-new-game').addEventListener('click', () => {
  state = createFreshState();
  gardener.x = 480;
  gardener.y = 600;
  gardener.targetX = 480;
  gardener.targetY = 600;
  save();
  renderHud();
});
$('btn-sound').addEventListener('click', () => {
  const muted = toggleMuted();
  setMuted(muted);
  state.muted = muted;
  renderHud();
});
for (const btn of document.querySelectorAll('.tool-btn')) {
  btn.addEventListener('click', () => {
    state.tool = btn.dataset.tool;
    renderHud();
  });
}

// ---------------------------------------------------------------- self-test

if (selfTestMode) {
  const result = runSelfTest();
  const lines = [`SELFTEST ${result.passed}/${result.total}`];
  for (const r of result.results) lines.push(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}`);
  const pre = $('selftest-result');
  pre.textContent = lines.join('\n');
  pre.style.display = 'block';
  document.title = `SELFTEST ${result.passed}/${result.total}`;
}

// ---------------------------------------------------------------- main loop

renderHud();

function frame(now) {
  const dt = Math.min(50, now - lastFrame);
  lastFrame = now;
  const step = (4 * dt) / 16.67;
  const dx = gardener.targetX - gardener.x;
  const dy = gardener.targetY - gardener.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.5) {
    const move = Math.min(step, dist);
    gardener.x += (dx / dist) * move;
    gardener.y += (dy / dist) * move;
  }
  renderFrame(ctx, state, hoveredBed, gardener, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
