// input.js — mouse and keyboard bindings for Sunny Plot.
// Converts client coordinates to canvas coordinates and dispatches keys.

import { bedAt } from './render.js';

/**
 * Bind input on the canvas element.
 * callbacks: onHover(bedIndex|null), onMove(x, y), onBedClick(bedIndex),
 *   onWalkTo(x, y), onPickSeed(index), onTool(tool), onEndDay(), onMute(),
 *   onStep(dx, dy).
 */
export function bindInput(canvas, callbacks) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 640,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    callbacks.onMove(p.x, p.y);
    callbacks.onHover(bedAt(p.x, p.y));
  });

  canvas.addEventListener('mouseleave', () => {
    callbacks.onHover(-1);
  });

  canvas.addEventListener('click', (event) => {
    const p = toCanvas(event);
    const bed = bedAt(p.x, p.y);
    if (bed >= 0) callbacks.onBedClick(bed);
    const wx = Math.max(40, Math.min(920, p.x));
    const wy = Math.max(560, Math.min(620, p.y));
    callbacks.onWalkTo(wx, wy);
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '5') {
      callbacks.onPickSeed(Number(key) - 1);
    } else if (key === 'q' || key === 'Q') {
      callbacks.onTool('plant');
    } else if (key === 'w' || key === 'W') {
      callbacks.onTool('water');
    } else if (key === 'h' || key === 'H') {
      callbacks.onTool('harvest');
    } else if (key === ' ') {
      event.preventDefault();
      callbacks.onEndDay();
    } else if (key === 'm' || key === 'M') {
      callbacks.onMute();
    } else if (key === 'ArrowLeft') {
      event.preventDefault();
      callbacks.onStep(-26, 0);
    } else if (key === 'ArrowRight') {
      event.preventDefault();
      callbacks.onStep(26, 0);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      callbacks.onStep(0, -26);
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      callbacks.onStep(0, 26);
    }
  });
}
