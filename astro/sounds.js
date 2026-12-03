// The world's own sounds. play() stays silent until the child turns sound on.
import { play } from '../core/sound.js';

export const sounds = {
  visit: () => play([
    { f: 180, to: 620, d: 0.5, type: 'sawtooth', gain: 0.05 },
    { f: 1320, at: 0.38, d: 0.2, type: 'sine', gain: 0.1 },
  ]),
  comet: () => play([{ f: 700, to: 260, d: 0.6, type: 'sine', gain: 0.07 }]),
  pick: () => play([{ f: 520, to: 880, d: 0.16, type: 'triangle', gain: 0.12 }]),
  party: () => play([523, 659, 784, 1047, 1319].map((f, i) => ({ f, at: i * 0.12, d: 0.35, type: 'triangle', gain: 0.12 }))),
};
