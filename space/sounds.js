import { play } from '../core/sound.js';

// Star Hop's own synth sounds. All go through core play(), which stays silent while sound is off.
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];
const STAR_ROOT = 1046;

const semis = (root, steps) => root * Math.pow(2, steps / 12);

export const sounds = {
  boost: () => play([{ f: 150, to: 520, d: 0.34, type: 'sawtooth', gain: 0.03 }]),
  star(index) {
    const f = semis(STAR_ROOT, PENTATONIC[index % PENTATONIC.length]);
    play([
      { f, d: 0.22, gain: 0.09 },
      { f: f * 1.5, at: 0.05, d: 0.3, gain: 0.05 },
    ]);
  },
  arrive: () => play([523, 659, 784, 1047, 1319].map((f, i) => ({ f, at: i * 0.08, d: 0.4, type: 'triangle', gain: 0.12 }))),
  milestone: (level) => play([0, 4, 7, 12].map((s, i) => ({ f: semis(440 + level * 40, s), at: i * 0.06, d: 0.3, type: 'square', gain: 0.04 }))),
  bonk: () => play([
    { f: 260, to: 110, d: 0.16, type: 'triangle', gain: 0.22 },
    { f: 520, to: 900, at: 0.12, d: 0.24, gain: 0.06 },
  ]),
  land: () => play([
    { f: 120, to: 60, d: 0.3, type: 'triangle', gain: 0.25 },
    { f: 784, at: 0.25, d: 0.5, type: 'triangle', gain: 0.1 },
    { f: 1175, at: 0.35, d: 0.6, type: 'triangle', gain: 0.08 },
  ]),
  row: (i) => play([{ f: semis(STAR_ROOT / 2, PENTATONIC[i % PENTATONIC.length]), d: 0.09, type: 'triangle', gain: 0.07 }]),
  launch: () => play([{ f: 110, to: 660, d: 0.5, type: 'sawtooth', gain: 0.035 }]),
  shine: () => play([0, 4, 7, 12, 16].map((s, i) => ({ f: semis(STAR_ROOT, s), at: i * 0.05, d: 0.2, gain: 0.05 }))),
  pop: () => play([{ f: 1400 + Math.random() * 600, to: 500, d: 0.2, gain: 0.04 }]),
};
