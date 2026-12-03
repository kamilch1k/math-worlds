import * as THREE from 'three';
import { Particles, Bubble } from './effects.js';

const HEART_COLORS = ['#ff5c8a', '#ff8fab', '#ff6f91', '#ffa3c4'].map((hex) => new THREE.Color(hex));
const SPARKLE_COLORS = ['#fff2b0', '#ffd6f0', '#c8f4ff', '#ffe08a'].map((hex) => new THREE.Color(hex).multiplyScalar(1.5));
const CONFETTI_COLORS = ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff', '#ff9f68'].map((hex) => new THREE.Color(hex));
const Z_COLOR = new THREE.Color('#e9e2ff');
const MOTE_COLOR = new THREE.Color('#ffd9a8').multiplyScalar(0.9);
const STEAM_COLOR = new THREE.Color('#ffffff').multiplyScalar(0.55);
const MOTE_EVERY = 0.12;
const STEAM_EVERY = 0.35;

const at = new THREE.Vector3();
const point = new THREE.Vector3();
const rand = (spread) => (Math.random() - 0.5) * spread;

/** Every particle effect of the café behind small, named helpers. */
export function createFx(scene, layout) {
  const heartPool = new Particles(scene, 'heart', 120);
  const sparklePool = new Particles(scene, 'sparkle', 220, { additive: true });
  const confettiPool = new Particles(scene, 'confetti', 260, { billboard: false });
  const zPool = new Particles(scene, 'z', 60);
  const pools = [heartPool, sparklePool, confettiPool, zPool];
  const bubble = new Bubble(scene);
  let moteTimer = 0;
  let steamTimer = 0;

  function headOf(cat) {
    return cat.headPosition(at);
  }

  // Hearts rising from a point; scale is the size of whoever sends them.
  function heartsAt(from, count = 4, power = 1, scale = 1) {
    for (let i = 0; i < count; i++) {
      heartPool.spawn({
        at: point.set(rand(0.5), 0.25 * scale, rand(0.3)).add(from),
        vel: [rand(1.2) * power, 0.9 + Math.random() * 0.9 * power, rand(0.6)],
        life: 1.3 + Math.random() * 0.6,
        size: (0.2 + Math.random() * 0.14) * (0.7 + 0.3 * scale) * Math.min(1.6, power),
        color: HEART_COLORS[i % HEART_COLORS.length],
        wobble: 0.6,
      });
    }
  }

  return {
    bubble,
    heartsAt,
    hearts(cat, count = 4, power = 1) {
      heartsAt(headOf(cat), count, power, cat.scale);
    },
    sparkles(pos, count = 10, speed = 1.6) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const up = Math.random() * 0.8 + 0.2;
        sparklePool.spawn({
          at: pos,
          vel: [Math.cos(a) * speed * (1 - up * 0.5), up * speed, Math.sin(a) * speed * 0.6],
          life: 0.5 + Math.random() * 0.5,
          size: 0.12 + Math.random() * 0.16,
          color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
          gravity: 1.5,
        });
      }
    },
    trail(pos) {
      sparklePool.spawn({ at: pos, vel: [rand(0.3), rand(0.3), rand(0.3)], life: 0.45, size: 0.14, color: SPARKLE_COLORS[0] });
    },
    confetti(center, count = 160) {
      for (let i = 0; i < count; i++) {
        confettiPool.spawn({
          at: point.set(center.x + rand(7), 4.6 + Math.random() * 1.2, center.z + rand(4)),
          vel: [rand(1), -0.4 - Math.random() * 0.8, rand(0.6)],
          life: 3 + Math.random() * 1.5,
          size: 0.16 + Math.random() * 0.1,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          wobble: 1.2,
          spin: 4 + Math.random() * 6,
          gravity: 0.25,
        });
      }
    },
    snore(cat) {
      headOf(cat);
      zPool.spawn({ at: at.add(point.set(0.15, 0.2, 0)), vel: [0.25, 0.45, 0], life: 2.4, size: 0.18 + 0.12 * cat.scale, color: Z_COLOR, wobble: 0.25 });
    },
    clear() {
      for (const pool of pools) pool.clear();
    },
    // Idle life: dust glinting in the window light and steam off the cup, all the time.
    update(dt, camera) {
      moteTimer -= dt;
      if (moteTimer <= 0) {
        moteTimer = MOTE_EVERY;
        sparklePool.spawn({ at: point.set(rand(4), 0.6 + Math.random() * 3.2, -2.6 + rand(3)), vel: [0.05, 0.04, 0.02], life: 4, size: 0.05 + Math.random() * 0.05, color: MOTE_COLOR, wobble: 0.08 });
      }
      steamTimer -= dt;
      if (steamTimer <= 0) {
        steamTimer = STEAM_EVERY;
        sparklePool.spawn({ at: layout.cup, vel: [rand(0.06), 0.28, 0], life: 2.2, size: 0.16, color: STEAM_COLOR, wobble: 0.12 });
      }
      for (const pool of pools) pool.update(dt, camera);
    },
  };
}
