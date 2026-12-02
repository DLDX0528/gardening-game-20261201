// render.js — Canvas 2D rendering for Sunny Plot. All art is hand-drawn shapes.
// Draw order: sky & grass -> sun & clouds -> rain -> title bar -> beds -> gardener -> toast.

import { cropById, stageOf, daysLeft, STAGE_NAMES } from './crops.js';
import { seasonOf, dayInSeason } from './state.js';
import { isThirsty, isRipe } from './garden.js';

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 640;

const BED_W = 208;
const BED_H = 138;
const BED_GAP_X = 24;
const BED_GAP_Y = 26;
const BED_ORIGIN_X = 28;
const BED_ORIGIN_Y = 92;

/** Bed rectangle (canvas coordinates) for bed index 0..11. */
export function bedRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: BED_ORIGIN_X + col * (BED_W + BED_GAP_X),
    y: BED_ORIGIN_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

/** Which bed (0..11) contains the canvas point, or -1. */
export function bedAt(x, y) {
  for (let i = 0; i < 12; i++) {
    const r = bedRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Mix dry soil colour into wet soil colour by water 0..100. */
function soilColor(water) {
  const t = water / 100;
  const r = Math.round(111 + (71 - 111) * t);
  const g = Math.round(74 + (52 - 74) * t);
  const b = Math.round(43 + (33 - 43) * t);
  return `rgb(${r},${g},${b})`;
}

/** Draw one plant at the given bed rect, swaying gently with time. */
function drawPlant(ctx, bed, rect, now) {
  const crop = cropById(bed.crop);
  if (!crop) return;
  const stage = stageOf(bed.progress);
  const cx = rect.x + rect.w / 2 + Math.sin(now / 700 + bed.progress * 9) * 2;
  const baseY = rect.y + rect.h - 26;
  ctx.strokeStyle = '#3f8f2a';
  ctx.fillStyle = '#4da337';
  if (stage === 0) {
    ctx.fillStyle = '#5a3a22';
    for (let i = -1; i <= 1; i++) ellipse(ctx, cx + i * 14, baseY - 4, 4, 4);
    return;
  }
  const stemH = [0, 14, 26, 38, 46][stage];
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - stemH);
  ctx.stroke();
  const leaf = (dx, dy, tilt) => {
    ctx.save();
    ctx.translate(cx + dx, baseY - dy);
    ctx.rotate(tilt);
    ellipse(ctx, 0, 0, 9, 5);
    ctx.restore();
  };
  if (stage === 1) {
    leaf(-6, stemH, -0.5);
    leaf(6, stemH, 0.5);
  } else {
    ctx.fillStyle = '#3f8f2a';
    ctx.save();
    ctx.translate(cx - 9, baseY - stemH * 0.55);
    ctx.rotate(-0.5);
    ellipse(ctx, 0, 0, 13, 7);
    ctx.restore();
    ctx.save();
    ctx.translate(cx + 9, baseY - stemH * 0.55);
    ctx.rotate(0.5);
    ellipse(ctx, 0, 0, 13, 7);
    ctx.restore();
  }
  if (crop.id === 'sunflower' && stage >= 3) {
    const fy = baseY - stemH - 8;
    ctx.fillStyle = '#ffc93c';
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * 13, fy + Math.sin(a) * 13, 7, 4);
    }
    ctx.fillStyle = '#7a4a1f';
    ellipse(ctx, cx, fy, 11, 11);
    return;
  }
  if (stage >= 3) {
    const fruitCount = stage === 3 ? 2 : 3;
    const fruitR = stage === 3 ? 7 : 10;
    ctx.fillStyle = crop.color;
    for (let i = 0; i < fruitCount; i++) {
      const fx = cx + (i - (fruitCount - 1) / 2) * 20;
      const fy = baseY - stemH + 8 + (i % 2) * 10;
      ellipse(ctx, fx, fy, fruitR, fruitR);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ellipse(ctx, fx - 3, fy - 3, 2, 2);
      ctx.fillStyle = crop.color;
    }
  }
  if (crop.id === 'pumpkin' && stage === 4) {
    ctx.fillStyle = '#ff8c1a';
    ellipse(ctx, cx, baseY - 8, 22, 16);
    ctx.strokeStyle = '#a35a10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 22);
    ctx.lineTo(cx, baseY + 6);
    ctx.stroke();
  }
}

/** Draw one garden bed. */
function drawBed(ctx, state, index, hovered, now) {
  const bed = state.beds[index];
  const rect = bedRect(index);
  const isHover = hovered === index;
  // Wooden frame.
  ctx.fillStyle = isHover ? '#a4713a' : '#8a5a28';
  roundRect(ctx, rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10, 12);
  ctx.fill();
  // Soil.
  ctx.fillStyle = soilColor(bed.water);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  // Soil speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 8; i++) {
    const sx = rect.x + 16 + ((i * 53 + index * 29) % (rect.w - 32));
    const sy = rect.y + 14 + ((i * 37 + index * 17) % (rect.h - 28));
    ellipse(ctx, sx, sy, 3, 3);
  }
  // Water bar.
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  roundRect(ctx, rect.x + 10, rect.y + rect.h - 14, rect.w - 20, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#4aa3df';
  roundRect(ctx, rect.x + 10, rect.y + rect.h - 14, (rect.w - 20) * (bed.water / 100), 6, 3);
  ctx.fill();
  // Bed number.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Bed ${index + 1}`, rect.x + 8, rect.y + 16);
  if (bed.crop) {
    const crop = cropById(bed.crop);
    const stage = stageOf(bed.progress);
    const ripe = isRipe(bed);
    // Crop tag, top right — sized to fit the text so long stage names are not clipped.
    ctx.font = '12px sans-serif';
    const tagText = `${crop.emoji} ${crop.name} · ${ripe ? 'RIPE!' : STAGE_NAMES[stage]}`;
    const tagW = Math.min(rect.w - 8, ctx.measureText(tagText).width + 14);
    const tagX = rect.x + rect.w - 4 - tagW;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, tagX, rect.y + 6, tagW, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(tagText, tagX + tagW / 2, rect.y + 20);
    // Ripe glow ring.
    if (ripe) {
      const pulse = 30 + Math.sin(now / 300) * 3;
      ctx.strokeStyle = 'rgba(255,200,60,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2 - 6, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('✦ HARVEST ✦', rect.x + rect.w / 2, rect.y + 52);
    } else if (isThirsty(bed)) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('💧 THIRSTY!', rect.x + rect.w / 2, rect.y + 52);
    }
    // Days left.
    if (!ripe) {
      const left = daysLeft(crop, bed.progress);
      ctx.fillStyle = '#ffffff';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${left} day${left === 1 ? '' : 's'} left`, rect.x + 8, rect.y + rect.h - 22);
    }
    drawPlant(ctx, bed, rect, now);
    // Flash sparkles after plant/water/harvest.
    if (bed.flash && now - bed.flash < 1000) {
      ctx.fillStyle = 'rgba(255,240,150,0.95)';
      for (let i = 0; i < 3; i++) {
        ellipse(ctx, rect.x + rect.w / 2 + (i - 1) * 26, rect.y + 44 + (i % 2) * 14, 4, 4);
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Empty bed — plant a seed!', rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  // Hover outline.
  if (isHover) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10, 12);
    ctx.stroke();
  }
}

/** Draw the gardener standing on the bottom grass. */
function drawGardener(ctx, gardener, state, now) {
  const bob = Math.sin(now / 500) * 1.5;
  const x = gardener.x;
  const y = gardener.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, x, gardener.y + 34, 26, 7);
  // Legs.
  ctx.strokeStyle = '#2c4a7a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 8);
  ctx.lineTo(x - 8, y + 32);
  ctx.moveTo(x + 7, y + 8);
  ctx.lineTo(x + 8, y + 32);
  ctx.stroke();
  // Apron body.
  ctx.fillStyle = '#3f8f2a';
  roundRect(ctx, x - 15, y - 24, 30, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x - 15, y - 8, 30, 4);
  // Arms.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 18);
  ctx.lineTo(x + 24, y - 6);
  ctx.moveTo(x - 12, y - 18);
  ctx.lineTo(x - 22, y - 4);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ellipse(ctx, x, y - 34, 13, 13);
  ctx.fillStyle = '#222222';
  ellipse(ctx, x - 5, y - 35, 1.6, 1.6);
  ellipse(ctx, x + 5, y - 35, 1.6, 1.6);
  // Straw hat.
  ctx.fillStyle = '#f2c94c';
  ellipse(ctx, x, y - 44, 22, 6);
  ctx.fillStyle = '#e0b62e';
  ctx.beginPath();
  ctx.arc(x, y - 44, 11, Math.PI, 0);
  ctx.fill();
  // Watering can, only when the watering tool is active.
  if (state.tool === 'water') {
    ctx.fillStyle = '#3a7bd5';
    roundRect(ctx, x + 22, y - 14, 26, 18, 5);
    ctx.fill();
    ctx.strokeStyle = '#2f66ad';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 46, y - 10);
    ctx.lineTo(x + 58, y - 18);
    ctx.stroke();
    ctx.fillStyle = '#2f66ad';
    ellipse(ctx, x + 59, y - 19, 3, 3);
    if (gardener.wateringUntil && now < gardener.wateringUntil) {
      ctx.fillStyle = '#4aa3df';
      for (let i = 0; i < 6; i++) {
        const dropY = y - 14 + ((now / 12 + i * 9) % 34);
        ellipse(ctx, x + 58 + (i % 2) * 4, dropY, 2.5, 3.5);
      }
    }
  }
}

/** Draw one full frame. `gardener` is { x, y, wateringUntil }. */
export function renderFrame(ctx, state, hovered, gardener, now) {
  const season = seasonOf(state);
  // Sky-to-grass gradient.
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(0.55, '#eaf7d8');
  grad.addColorStop(1, season.grass);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sun.
  ctx.fillStyle = state.rainy ? '#cfd8e3' : '#fff3b0';
  ellipse(ctx, 880, 52, 30, 30);
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ellipse(ctx, 180, 48, 42, 14);
  ellipse(ctx, 520, 36, 50, 15);
  ellipse(ctx, 720, 60, 36, 12);
  // Rain.
  if (state.rainy) {
    ctx.strokeStyle = 'rgba(120,150,190,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const rx = (i * 41 + 30) % CANVAS_WIDTH;
      const ry = ((i * 23 + now / 9) % 200);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
  // Title bar.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 20, 12, 560, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#1e5c1e';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🌻 Sunny Plot — ${season.label} · Day ${dayInSeason(state)}/10`, 34, 42);
  ctx.fillStyle = '#5a7a4a';
  ctx.font = '15px sans-serif';
  ctx.fillText(
    state.rainy ? '🌧️ Rainy — beds water themselves!' : '☀️ Sunny — keep the beds watered!',
    600, 35,
  );
  // Beds.
  for (let i = 0; i < 12; i++) drawBed(ctx, state, i, hovered, now);
  // Gardener.
  drawGardener(ctx, gardener, state, now);
  // Toast.
  if (state.toast && now - state.toastAt < 2600) {
    ctx.font = '15px sans-serif';
    const w = ctx.measureText(state.toast).width + 36;
    const tx = (CANVAS_WIDTH - w) / 2;
    ctx.fillStyle = 'rgba(40,32,20,0.85)';
    roundRect(ctx, tx, CANVAS_HEIGHT - 48, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 26);
  }
}
