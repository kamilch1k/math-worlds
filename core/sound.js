import { load, save } from './store.js';

// Sound starts off; the player turns it on in Settings and the choice is remembered.
const settings = { on: false, volume: 0.6, ...load('sound', {}) };
let ctx = null;
let master = null;

function ensureContext() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  master.gain.value = settings.on ? settings.volume : 0;
}

export function soundSettings() {
  return { ...settings };
}

export function setSound(patch) {
  Object.assign(settings, patch);
  save('sound', settings);
  if (settings.on || ctx) ensureContext();
}

/**
 * Plays synth notes. Each note: { f: Hz, at: start s, d: length s, type, gain, to: Hz slide target }.
 * Worlds use this for their own sounds (meows, bubbles, block pops).
 */
export function play(notes) {
  if (!settings.on) return;
  ensureContext();
  const now = ctx.currentTime;
  for (const note of notes) {
    const start = now + (note.at ?? 0);
    const end = start + (note.d ?? 0.15);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = note.type ?? 'sine';
    osc.frequency.setValueAtTime(note.f, start);
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, end);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(note.gain ?? 0.25, start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

export const sfx = {
  key: () => play([{ f: 900, d: 0.04, type: 'triangle', gain: 0.08 }]),
  correct(streak = 1) {
    const step = Math.min(streak - 1, SCALE.length - 3);
    play([0, 1, 2].map((i) => ({ f: SCALE[step + i], at: i * 0.07, d: 0.18, type: 'triangle', gain: 0.2 })));
  },
  wrong: () => play([{ f: 300, to: 180, d: 0.25, type: 'square', gain: 0.08 }]),
  finish: () => play(SCALE.slice(0, 6).map((f, i) => ({ f, at: i * 0.09, d: 0.3, type: 'triangle', gain: 0.18 }))),
};
