// Geometry of the countable things, built once. All of it lies flat: x to the right, y up, z to the
// front. WHITE and GROOVE parts take each instance's colour; the others stay as painted.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, ball, shaped } from '../toon.js';
import { yarnGeometry, fishGeometry } from '../toys.js';

const col = (hex) => new THREE.Color(hex);
export const WHITE = col('#ffffff');
export const GROOVE = col('#d3c6cc');
const INK = col('#241a2e');
const PINK = col('#ff8fa8');

const cache = new Map();

function reuse(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

export const built = (key, add) => reuse(key, () => {
  const kit = new Kit();
  add(kit);
  return kit.build();
});

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const soft = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, r);

// Big ears leaning out, so they break the head's outline even seen from above.
function ears(kit, x, y, z, r) {
  for (const side of [-1, 1]) {
    const lean = { r: [-0.15, 0, -side * 0.65], p: [x + side * r * 0.68, y + r * 0.8, z - r * 0.1] };
    kit.add(shaped(new THREE.ConeGeometry(r * 0.46, r * 0.95, 10), lean), { color: WHITE });
  }
}

/** A kitten curled up asleep, face towards the front and up; stands on y = 0. */
export function sleeperGeometry() {
  return built('sleeper', (kit) => {
    kit.add(shaped(ball(1, 18, 12), { s: [0.125, 0.07, 0.105], p: [0.012, 0.062, -0.022] }), {
      color: (p) => (Math.sin(p.x * 80) > 0.55 ? GROOVE : WHITE),
    });
    const [x, y, z, r] = [-0.032, 0.092, 0.048, 0.08];
    kit.add(ball(r, 18, 14).translate(x, y, z), { color: WHITE });
    ears(kit, x, y, z, r);
    for (const side of [-1, 1]) {
      const lid = new THREE.TorusGeometry(0.019, 0.0065, 5, 10, Math.PI);
      kit.add(shaped(lid, { r: [-0.8, 0, Math.PI], p: [x + side * 0.032, y + 0.062, z + 0.058] }), { color: INK, outline: 0 });
    }
    kit.add(ball(0.012, 8, 6).translate(x, y + 0.036, z + 0.074), { color: PINK, outline: 0 });
    const tail = new THREE.TorusGeometry(0.092, 0.024, 6, 14, Math.PI * 0.75);
    kit.add(shaped(tail, { r: [Math.PI / 2, 0, 0], p: [0.032, 0.03, 0.026] }), { color: GROOVE });
  });
}

/** The same kitten awake and sitting up. */
export function sitterGeometry() {
  return built('sitter', (kit) => {
    kit.add(shaped(ball(1, 16, 10), { s: [0.082, 0.092, 0.075], p: [0, 0.09, -0.02] }), { color: WHITE });
    const [x, y, z, r] = [0, 0.215, 0.012, 0.083];
    kit.add(ball(r, 18, 14).translate(x, y, z), { color: WHITE });
    ears(kit, x, y, z, r);
    for (const side of [-1, 1]) {
      kit.add(ball(0.018, 8, 8).translate(side * 0.033, y + 0.022, z + 0.074), { color: INK, outline: 0 });
      kit.add(shaped(ball(1, 8, 6), { s: [0.028, 0.02, 0.032], p: [side * 0.032, 0.018, 0.052] }), { color: WHITE });
    }
    kit.add(ball(0.012, 8, 6).translate(0, y - 0.014, z + 0.083), { color: PINK, outline: 0 });
    const tail = new THREE.TorusGeometry(0.062, 0.018, 6, 14, Math.PI);
    kit.add(shaped(tail, { r: [Math.PI / 2, 0, 0], p: [0.04, 0.024, -0.04] }), { color: GROOVE });
  });
}

export const yarn = () => reuse('yarn', yarnGeometry);
export const fish = () => reuse('fish', fishGeometry);

/** A flat slab with round corners seen from above, `height` thick, standing on y = 0. */
export function slab(width, depth, height, radius) {
  const shape = new THREE.Shape();
  const [x, z] = [width / 2, depth / 2];
  const r = Math.min(radius, x, z);
  shape.moveTo(r - x, -z);
  shape.absarc(x - r, r - z, r, -Math.PI / 2, 0);
  shape.absarc(x - r, z - r, r, 0, Math.PI / 2);
  shape.absarc(r - x, z - r, r, Math.PI / 2, Math.PI);
  shape.absarc(r - x, r - z, r, Math.PI, Math.PI * 1.5);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 5 });
  return geometry.rotateX(-Math.PI / 2);
}

export function cushionGeometry() {
  return built('cushion', (kit) => kit.add(soft(0.31, 0.06, 0.3, 0.028).translate(0, 0.03, 0), { color: WHITE }));
}

/** The back panel of a shelf cubby, behind the ball (below it while flat). */
export function cubbyGeometry() {
  return built('cubby', (kit) => kit.add(box(0.32, 0.02, 0.33).translate(0, -0.15, 0), { color: WHITE, outline: 0 }));
}

export function dishGeometry() {
  return built('dish', (kit) => kit.add(soft(0.4, 0.04, 0.22, 0.018).translate(0, 0.045, 0), { color: WHITE, outline: 0.5 }));
}

export function paneGeometry() {
  return built('pane', (kit) => kit.add(box(0.31, 0.03, 0.31), { color: WHITE, outline: 0 }));
}

export function glintGeometry() {
  return built('glint', (kit) => {
    for (const [x, z, length] of [[-0.055, -0.045, 0.14], [0.005, -0.012, 0.07]]) {
      kit.add(shaped(box(length, 0.006, 0.022), { r: [0, Math.PI / 4, 0], p: [x, 0.02, z] }), { color: WHITE, outline: 0, glow: 0.3 });
    }
  });
}

export function tileGeometry() {
  return built('tile', (kit) => kit.add(soft(0.32, 0.045, 0.32, 0.015).translate(0, 0.04, 0), { color: WHITE, outline: 0 }));
}

export function pawGeometry() {
  return built('paw', (kit) => {
    const pad = (x, z, rx, rz) => kit.add(shaped(ball(1, 10, 6), { s: [rx, 0.012, rz], p: [x, 0.065, z] }), { color: WHITE, outline: 0, glow: 0.15 });
    pad(0, 0.04, 0.07, 0.055);
    for (const [x, z] of [[-0.085, -0.025], [-0.032, -0.073], [0.032, -0.073], [0.085, -0.025]]) pad(x, z, 0.026, 0.032);
  });
}

export function patchGeometry() {
  return built('patch', (kit) => {
    kit.add(soft(0.34, 0.055, 0.34, 0.024).translate(0, 0.04, 0), { color: WHITE, outline: 0.4 });
    for (const side of [-1, 1]) {
      kit.add(box(0.24, 0.006, 0.014).translate(0, 0.068, side * 0.12), { color: GROOVE, outline: 0 });
      kit.add(box(0.014, 0.006, 0.24).translate(side * 0.12, 0.068, 0), { color: GROOVE, outline: 0 });
    }
  });
}

export function buttonGeometry() {
  return built('button', (kit) => {
    kit.add(new THREE.CylinderGeometry(0.055, 0.06, 0.03, 16).translate(0, 0.075, 0), { color: WHITE });
    for (const side of [-1, 1]) kit.add(ball(0.01, 6, 4).translate(side * 0.018, 0.092, 0), { color: INK, outline: 0 });
  });
}
