// audio.js — WebAudio synth sound effects for Sunny Plot. No audio files.
// The AudioContext is created on first user interaction (autoplay policy).

let ctx = null;
let muted = false;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  } catch (err) {
    return false;
  }
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = !!value;
}

/** One short oscillator blip with an exponential decay envelope. */
function blip(freq, duration, type, volume, delay = 0) {
  if (muted) return;
  if (!ensureAudio() || !ctx) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch (err) {
    /* sound is best-effort */
  }
}

export function playPlant() {
  blip(320, 0.12, 'triangle', 0.15);
  blip(480, 0.1, 'triangle', 0.12, 0.07);
}

export function playWater() {
  blip(900, 0.08, 'sine', 0.12);
  blip(700, 0.1, 'sine', 0.12, 0.08);
  blip(500, 0.12, 'sine', 0.12, 0.16);
}

export function playHarvest() {
  blip(523, 0.12, 'triangle', 0.15);
  blip(659, 0.12, 'triangle', 0.15, 0.08);
  blip(784, 0.16, 'triangle', 0.15, 0.16);
}

export function playCoin() {
  blip(988, 0.1, 'square', 0.07);
  blip(1319, 0.14, 'square', 0.07, 0.07);
}

export function playNewDay() {
  blip(392, 0.14, 'sine', 0.12);
  blip(523, 0.14, 'sine', 0.12, 0.1);
  blip(659, 0.18, 'sine', 0.12, 0.2);
}

export function playError() {
  blip(180, 0.15, 'sawtooth', 0.08);
}

/** Play a named effect ('plant' | 'water' | 'harvest' | 'coin' | 'newday' | 'error'). */
export function playSfx(name) {
  if (name === 'plant') playPlant();
  else if (name === 'water') playWater();
  else if (name === 'harvest') { playHarvest(); playCoin(); }
  else if (name === 'coin') playCoin();
  else if (name === 'newday') playNewDay();
  else if (name === 'error') playError();
}
