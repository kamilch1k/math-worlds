import { play } from '../core/sound.js';

// Reef sounds, all synthesised through the core (silent until the player turns sound on).
export const reefSounds = {
  hatch: () => play([
    { f: 420, to: 1100, d: 0.12, gain: 0.12 },
    { f: 640, to: 1500, at: 0.09, d: 0.1, gain: 0.08 },
  ]),
  turtle: () => play([392, 494, 587, 784].map((f, i) => ({ f, at: i * 0.12, d: 0.35, type: 'triangle', gain: 0.1 }))),
  jellies: () => play([1568, 2093, 2637, 2093, 3136].map((f, i) => ({ f, at: i * 0.08, d: 0.4, gain: 0.06 }))),
  whale: () => play([
    { f: 150, to: 230, d: 1.3, gain: 0.22 },
    { f: 230, to: 170, at: 1.2, d: 1.6, gain: 0.18 },
    { f: 300, to: 420, at: 0.3, d: 1, gain: 0.05 },
  ]),
  puff: () => play([
    { f: 180, to: 520, d: 0.32, type: 'triangle', gain: 0.18 },
    { f: 700, to: 140, at: 1.35, d: 0.55, type: 'sawtooth', gain: 0.04 },
  ]),
  treasure: () => play([523, 659, 784, 1047, 1319, 1568].map((f, i) => ({ f, at: 0.3 + i * 0.1, d: 0.5, gain: 0.1 }))),
  // One bubbly note per counted row, climbing.
  count: (i) => play([{ f: 440 * 2 ** (i / 12), to: 660 * 2 ** (i / 12), d: 0.12, gain: 0.1 }]),
  joy: () => play([784, 988, 1175, 1568].map((f, i) => ({ f, at: i * 0.06, d: 0.25, type: 'triangle', gain: 0.1 }))),
};
