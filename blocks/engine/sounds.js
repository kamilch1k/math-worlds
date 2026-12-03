import { play } from '../../core/sound.js';

const PENTATONIC = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const MAX_TOCKS = 6;

/**
 * The island's own sounds, all through core play(), which stays silent until sound is on.
 * voice (biome.structure.sound) is the knock of a landing block: { f, step, to, type, gain }.
 */
export function createTunes(voice) {
  return {
    // A knock for each landing block, rising a little each time.
    place(count, stagger, dropTime) {
      const notes = [];
      for (let i = 0; i < Math.min(count, MAX_TOCKS); i++) {
        notes.push({ f: voice.f + i * voice.step, to: voice.to, at: dropTime + i * stagger, d: 0.08, type: voice.type, gain: voice.gain });
      }
      play(notes);
    },
    boing() {
      play([
        { f: 260, to: 520, d: 0.16, type: 'sine', gain: 0.14 },
        { f: 520, to: 230, at: 0.16, d: 0.3, type: 'sine', gain: 0.1 },
      ]);
    },
    gems() {
      play(PENTATONIC.slice(4).map((f, i) => ({ f, at: 0.35 + i * 0.06, d: 0.22, type: 'sine', gain: 0.1 })));
    },
    rocket(at) {
      play([{ f: 300, to: 1200, at, d: 0.5, type: 'sawtooth', gain: 0.025 }]);
    },
    burst(at) {
      play([
        { f: 120, to: 50, at, d: 0.3, type: 'square', gain: 0.07 },
        { f: 1800, to: 900, at: at + 0.05, d: 0.12, type: 'triangle', gain: 0.05 },
        { f: 2200, to: 1300, at: at + 0.14, d: 0.1, type: 'triangle', gain: 0.04 },
      ]);
    },
    rainbow() {
      play(PENTATONIC.map((f, i) => ({ f, at: i * 0.07, d: 0.4, type: 'sine', gain: 0.09 })));
    },
    // The finished structure.
    fanfare() {
      play([523, 659, 784, 1047, 784, 1047].map((f, i) => ({ f, at: 0.2 + i * 0.11, d: 0.3, type: 'triangle', gain: 0.1 })));
    },
    lightsOn() {
      play([392, 523, 659, 784].map((f, i) => ({ f, at: 0.3 + i * 0.12, d: 0.9, type: 'triangle', gain: 0.07 })));
    },
  };
}
