import * as THREE from 'three';

// Ready-made drifting particles. box is [[minX, minY, minZ], [maxX, maxY, maxZ]] around the island,
// speed the starting [vx, vy, vz] with a random spread of `jitter` each way.
const still = { gravity: 0, drag: 0, spin: 1.5, grow: 0 };
export const AMBIENT_TYPES = {
  snow: {
    glow: false, rate: 30, life: 9, size: 0.12, colors: ['#ffffff', '#e8f4ff'],
    box: [[-16, 9, -14], [16, 14, 14]], speed: [0.2, -1.3, 0], jitter: [0.2, 0.3, 0.2], motion: { ...still, sway: 0.6 },
  },
  petals: {
    glow: false, rate: 8, life: 9, size: 0.14, colors: ['#ffc1dc', '#ff9ec7', '#ffe3ef'],
    box: [[-14, 7, -12], [14, 12, 12]], speed: [0.6, -0.9, 0.2], jitter: [0.3, 0.2, 0.3], motion: { ...still, spin: 4, sway: 1 },
  },
  leaves: {
    glow: false, rate: 2, life: 7, size: 0.16, colors: ['#6cc456', '#b5d94a', '#e8a93a'],
    box: [[-13, 6, -11], [13, 8, 6]], speed: [0.4, -0.8, 0.1], jitter: [0.3, 0.2, 0.3], motion: { ...still, spin: 3, sway: 0.9 },
  },
  embers: {
    glow: true, rate: 20, life: 5, size: 0.12, boost: 2.2, colors: ['#ff7a1a', '#ffb02e', '#ff4d1a'],
    box: [[-22, 0.5, -18], [22, 2, 18]], speed: [0, 1.2, 0], jitter: [0.4, 0.6, 0.4], motion: { ...still, spin: 5, sway: 0.7 },
  },
  ash: {
    glow: false, rate: 6, life: 10, size: 0.1, colors: ['#8a7f7a', '#5d5450', '#b4a9a2'],
    box: [[-16, 9, -14], [16, 13, 14]], speed: [0.3, -0.8, 0], jitter: [0.2, 0.2, 0.2], motion: { ...still, sway: 0.5 },
  },
  spores: {
    glow: true, rate: 8, life: 6, size: 0.11, boost: 1.8, colors: ['#7dfff0', '#c9a4ff', '#a6ff7a'],
    box: [[-12, 2.5, -10], [12, 5, 10]], speed: [0, 0.35, 0], jitter: [0.2, 0.15, 0.2], motion: { ...still, sway: 0.4 },
  },
  fireflies: {
    glow: true, rate: 7, life: 3, size: 0.1, boost: 3, colors: ['#fff2a0'],
    box: [[-7, 2, -8], [9, 7, 6]], speed: [0, 0.1, 0], jitter: [0.3, 0.2, 0.3], motion: { ...still, gravity: -0.08, drag: 0.2, spin: 2 },
  },
  dust: {
    glow: false, rate: 10, life: 4, size: 0.1, colors: ['#f0d8a0', '#e4c784'],
    box: [[-18, 2.2, -12], [4, 5, 12]], speed: [4, 0.2, 0], jitter: [1, 0.3, 0.4], motion: { ...still, spin: 6, sway: 0.4 },
  },
};

function spread(list, jitter) {
  return list.map((value, i) => value + (Math.random() * 2 - 1) * jitter[i]);
}

function makeEmitter(entry) {
  const config = { when: 'always', boost: 1, ...AMBIENT_TYPES[entry.type], ...entry };
  if (!config.box) throw new Error(`Unknown ambient type '${entry.type}'`);
  return { ...config, colors: config.colors.map((hex) => new THREE.Color(hex)), debt: 0 };
}

/**
 * Runs a biome's ambient list: [{ type, when?: 'always' | 'day' | 'evening', ...overrides }].
 * particles is { lit, glow }.
 */
export function createAmbient(particles, list) {
  const emitters = list.map(makeEmitter);
  let evening = false;

  function emit(e) {
    const [min, max] = e.box;
    const position = min.map((low, i) => low + Math.random() * (max[i] - low));
    const color = e.colors[Math.floor(Math.random() * e.colors.length)];
    const pool = e.glow ? particles.glow : particles.lit;
    pool.emit(...position, ...spread(e.speed, e.jitter), color, e.life * (0.7 + Math.random() * 0.6), e.size, e.motion, e.boost);
  }

  return {
    setEvening(on) {
      evening = on;
    },
    update(dt) {
      for (const e of emitters) {
        if (e.when !== 'always' && (e.when === 'evening') !== evening) continue;
        e.debt += dt * e.rate;
        for (; e.debt >= 1; e.debt -= 1) emit(e);
      }
    },
  };
}
