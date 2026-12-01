import { play } from '../core/sound.js';

// Synth cat noises. They all go through core play(), so they stay silent until sound is turned on.
const PURR_BEATS = 16;

export const catSounds = {
  meow: () => play([
    { f: 620, to: 960, d: 0.13, type: 'sine', gain: 0.14 },
    { f: 960, to: 560, at: 0.12, d: 0.3, type: 'sine', gain: 0.14 },
  ]),
  mrr: () => play([
    { f: 220, to: 250, d: 0.16, type: 'triangle', gain: 0.16 },
    { f: 250, to: 430, at: 0.15, d: 0.24, type: 'triangle', gain: 0.14 },
  ]),
  mew: () => play([
    { f: 950, to: 1350, d: 0.09, type: 'sine', gain: 0.1 },
    { f: 1350, to: 880, at: 0.09, d: 0.18, type: 'sine', gain: 0.1 },
  ]),
  purr: () => play(Array.from({ length: PURR_BEATS }, (_, i) => ({ f: 46 + (i % 2) * 7, at: i * 0.12, d: 0.1, type: 'sawtooth', gain: 0.045 }))),
  boing: (n = 0) => play([{ f: 280 + n * 70, to: 640 + n * 90, d: 0.16, type: 'sine', gain: 0.1 }]),
  pop: () => play([{ f: 700, to: 300, d: 0.08, type: 'triangle', gain: 0.07 }]),
  chime: () => play([1047, 1319, 1568, 2093].map((f, i) => ({ f, at: i * 0.06, d: 0.35, type: 'sine', gain: 0.08 }))),
  fanfare: () => play([784, 988, 1175, 1568, 1175, 1568].map((f, i) => ({ f, at: i * 0.09, d: 0.22, type: 'triangle', gain: 0.1 }))),
};
