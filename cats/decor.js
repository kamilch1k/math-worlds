import * as THREE from 'three';
import { ball, shaped } from './toon.js';

const col = (hex) => new THREE.Color(hex);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const CUSHION_COLORS = ['#ffd166', '#9fd6ee', '#cdb4f0', '#ffadc6', '#b5df9c', '#ffc39b'].map(col);
const LEAF = [col('#5fb36f'), col('#4a9d5f'), col('#7cc788')];
const TREE = { x: -3.5, z: -2.3, low: 1.25, high: 2.35 };
const BACK_Z = -6;

const MAIN_SPOT = v3(0, 0.2, 0.35);
const BASKET = { pos: v3(2.65, 0, 1.6), radius: 0.6, height: 0.5 };
const CUP = v3(4.25, 1.12, -0.85);

// Kitten seats, nearest first, so the café fills from the middle outwards.
const FLOOR_SEATS = [[-1.5, -0.5], [1.5, -0.5], [-2.1, 0.75], [2.0, 0.5], [-0.8, -1.75], [0.85, -1.75], [2.9, -1.9], [-1.75, 1.75], [0, -3.2], [3.3, -0.5]];
const RAISED_SEATS = [v3(TREE.x, TREE.low + 0.18, TREE.z), v3(-1.1, 1.13, -5.45), v3(1.1, 1.13, -5.45), v3(TREE.x, TREE.high + 0.18, TREE.z)];
const SEAT_ORDER = [0, 1, 2, 3, 4, 5, 'r0', 6, 'r1', 'r2', 7, 'r3', 8, 9];

function cushion(kit, at, color, radius = 0.42) {
  kit.add(shaped(ball(1, 20, 10), { p: [at.x, at.y + 0.07, at.z], s: [radius, 0.11, radius * 0.9] }), { color });
  kit.add(shaped(ball(0.05, 10, 8), { p: [at.x, at.y + 0.17, at.z], s: [1, 0.5, 1] }), { color: col('#fff4e6'), outline: 0 });
}

function addPouf(kit) {
  const { x, z } = MAIN_SPOT;
  kit.add(shaped(new THREE.CylinderGeometry(0.72, 0.68, 0.16, 32), { p: [x, 0.09, z] }), { color: col('#8fd0bb') });
  kit.add(shaped(new THREE.TorusGeometry(0.7, 0.07, 10, 36), { r: [Math.PI / 2, 0, 0], p: [x, 0.17, z] }), { color: col('#a9e0cd') });
}

function addCatTree(kit) {
  const { x, z, low, high } = TREE;
  const carpet = col('#b9a3e6');
  const sisal = col('#e5c48f');
  const rope = col('#c9a26a');
  kit.add(shaped(new THREE.BoxGeometry(1.4, 0.16, 1.3), { p: [x, 0.08, z] }), { color: carpet });
  const posts = [[x + 0.35, 0.16, low, z + 0.2], [x - 0.3, low, high, z - 0.15]];
  for (const [px, y0, y1, pz] of posts) {
    kit.add(shaped(new THREE.CylinderGeometry(0.13, 0.13, y1 - y0, 14), { p: [px, (y0 + y1) / 2, pz] }), { color: sisal });
    for (let y = y0 + 0.1; y < y1 - 0.05; y += 0.16) {
      kit.add(shaped(new THREE.TorusGeometry(0.135, 0.018, 4, 12), { r: [Math.PI / 2, 0, 0], p: [px, y, pz] }), { color: rope, outline: 0 });
    }
  }
  for (const y of [low, high]) {
    kit.add(shaped(new THREE.CylinderGeometry(0.66, 0.62, 0.13, 28), { p: [x, y + 0.02, z] }), { color: carpet });
  }
  kit.add(shaped(new THREE.TorusGeometry(0.52, 0.09, 10, 28), { r: [Math.PI / 2, 0, 0], p: [x, high + 0.12, z] }), { color: col('#d1c1f2') });
  kit.add(shaped(new THREE.BoxGeometry(0.75, 0.75, 0.75), { p: [x - 0.3, 0.55, z - 0.1] }), { color: col('#a58ee0') });
  const door = shaped(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 20), { r: [Math.PI / 2, 0, 0], p: [x - 0.3, 0.52, z + 0.28] });
  kit.add(door, { color: col('#4b3560'), outline: 0 });
  kit.add(shaped(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), { p: [x + 0.55, low - 0.25, z + 0.3] }), { color: col('#fff4e6'), outline: 0 });
  kit.add(shaped(ball(0.09, 14, 10), { p: [x + 0.55, low - 0.55, z + 0.3] }), { color: col('#ff8fb1') });
}

function plant(kit, at, size, leaves) {
  kit.add(shaped(new THREE.CylinderGeometry(0.42 * size, 0.3 * size, 0.7 * size, 20), { p: [at.x, at.y + 0.35 * size, at.z] }), { color: col('#e07a52') });
  kit.add(shaped(new THREE.TorusGeometry(0.42 * size, 0.05 * size, 8, 20), { r: [Math.PI / 2, 0, 0], p: [at.x, at.y + 0.7 * size, at.z] }), { color: col('#ec8e66') });
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.4;
    const up = 0.5 + (i % 3) * 0.25;
    const leaf = shaped(ball(1, 12, 8), { s: [0.3 * size, 0.04 * size, 0.55 * size], p: [0, 0, 0.5 * size] });
    shaped(leaf, { r: [-up, 0, 0] });
    shaped(leaf, { r: [0, a, 0], p: [at.x, at.y + (0.75 + (i % 4) * 0.22) * size, at.z] });
    kit.add(leaf, { color: LEAF[i % LEAF.length] });
  }
}

function hangingPlant(kit, x, z) {
  const top = 5.4;
  kit.add(shaped(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4), { p: [x, top - 0.6, z] }), { color: col('#8a6a4e'), outline: 0 });
  kit.add(shaped(ball(0.3, 20, 12), { p: [x, top - 1.3, z], s: [1, 0.8, 1] }), { color: col('#f2dcc2') });
  for (let v = 0; v < 6; v++) {
    const a = (v / 6) * Math.PI * 2;
    const length = 5 + (v % 3) * 2;
    for (let i = 0; i < length; i++) {
      const p = [x + Math.cos(a) * (0.28 + i * 0.015), top - 1.25 - i * 0.13, z + Math.sin(a) * (0.28 + i * 0.015)];
      kit.add(shaped(ball(0.07, 6, 4), { p, s: [1, 0.6, 1] }), { color: LEAF[(v + i) % LEAF.length], outline: 0.6 });
    }
  }
}

function shelf(kit, x0, x1, y) {
  const z = BACK_Z + 0.22;
  kit.add(shaped(new THREE.BoxGeometry(x1 - x0, 0.08, 0.44), { p: [(x0 + x1) / 2, y, z] }), { color: col('#a8683f') });
  const mugColors = ['#ffffff', '#ffd166', '#9fd6ee', '#ffadc6'].map(col);
  let x = x0 + 0.3;
  let i = 0;
  while (x < x1 - 0.25) {
    const kind = i % 4;
    if (kind === 0 || kind === 2) {
      kit.add(shaped(new THREE.CylinderGeometry(0.11, 0.1, 0.22, 14), { p: [x, y + 0.15, z] }), { color: mugColors[(i / 2) % 4 | 0] });
      kit.add(shaped(new THREE.TorusGeometry(0.06, 0.02, 6, 12), { p: [x + 0.12, y + 0.15, z] }), { color: mugColors[(i / 2) % 4 | 0] });
      x += 0.4;
    } else if (kind === 1) {
      kit.add(shaped(new THREE.CylinderGeometry(0.12, 0.09, 0.18, 12), { p: [x, y + 0.13, z] }), { color: col('#e07a52') });
      kit.add(shaped(ball(0.16, 12, 10), { p: [x, y + 0.3, z] }), { color: LEAF[i % 3] });
      x += 0.45;
    } else {
      const books = ['#7aa6e8', '#f28c8c', '#f6d06f', '#8ccf9c'].map(col);
      books.forEach((color, b) => {
        kit.add(shaped(new THREE.BoxGeometry(0.08, 0.3 + (b % 2) * 0.06, 0.26), { p: [x + b * 0.09, y + 0.2, z], r: [0, 0, b === 3 ? -0.25 : 0] }), { color });
      });
      x += 0.55;
    }
    i += 1;
  }
}

// A framed doodle: a cat face or a fish, built from flat shapes on the wall.
function frame(kit, x, y, picture) {
  const z = BACK_Z + 0.05;
  kit.add(shaped(new THREE.BoxGeometry(1.0, 0.8, 0.06), { p: [x, y, z] }), { color: col('#e2aa5c') });
  kit.add(shaped(new THREE.BoxGeometry(0.84, 0.64, 0.02), { p: [x, y, z + 0.035] }), { color: col('#fff6e8'), outline: 0 });
  const ink = col(picture === 'cat' ? '#f39a4c' : '#6fb8e8');
  const flat = (geometry, p, s, r = [Math.PI / 2, 0, 0]) => kit.add(shaped(geometry, { r, s, p: [x + p[0], y + p[1], z + 0.05] }), { color: ink, outline: 0 });
  if (picture === 'cat') {
    flat(new THREE.CylinderGeometry(0.18, 0.18, 0.01, 20), [0, -0.05], [1, 1, 0.85]);
    for (const side of [-1, 1]) flat(new THREE.ConeGeometry(0.08, 0.14, 3), [side * 0.11, 0.13, 0], 1, [0, 0, -side * 0.3]);
  } else {
    flat(new THREE.CylinderGeometry(0.18, 0.18, 0.01, 20), [-0.04, 0], [1.3, 1, 0.65]);
    flat(new THREE.ConeGeometry(0.12, 0.16, 3), [0.24, 0], 1, [0, 0, Math.PI / 2]);
  }
}

function table(kit) {
  const { x, z } = CUP;
  kit.add(shaped(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 10), { p: [x, 0.5, z] }), { color: col('#8c5a3c') });
  kit.add(shaped(new THREE.CylinderGeometry(0.35, 0.4, 0.06, 20), { p: [x, 0.03, z] }), { color: col('#8c5a3c') });
  kit.add(shaped(new THREE.CylinderGeometry(0.62, 0.6, 0.07, 32), { p: [x, 1.02, z] }), { color: col('#f3e2cf') });
  kit.add(shaped(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), { p: [x, 1.065, z] }), { color: col('#ffffff') });
  kit.add(shaped(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 16), { p: [x, 1.15, z] }), { color: col('#ffadc6') });
  kit.add(shaped(new THREE.CylinderGeometry(0.095, 0.095, 0.01, 16), { p: [x, 1.23, z] }), { color: col('#8a5634'), outline: 0 });
  const cake = shaped(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16, 1, false, 0, 1.0), { p: [x - 0.32, 1.15, z + 0.12] });
  kit.add(cake, { color: col('#fff0dc') });
  kit.add(shaped(ball(0.05, 10, 8), { p: [x - 0.22, 1.27, z + 0.26] }), { color: col('#ff5d73') });
}

function basket(kit) {
  const { pos, radius, height } = BASKET;
  const weave = (p) => {
    const a = Math.atan2(p.z - pos.z, p.x - pos.x);
    return (Math.floor(a * 6) + Math.floor(p.y * 14)) % 2 ? col('#d9a066') : col('#c08850');
  };
  kit.add(shaped(new THREE.CylinderGeometry(radius, radius * 0.85, height, 32, 6, true), { p: [pos.x, height / 2, pos.z] }), { color: weave });
  kit.add(shaped(new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 0.04, 24), { p: [pos.x, 0.03, pos.z] }), { color: col('#8a5a32') });
  kit.add(shaped(new THREE.TorusGeometry(radius, 0.05, 8, 32), { r: [Math.PI / 2, 0, 0], p: [pos.x, height, pos.z] }), { color: col('#e2b47a') });
}

function seatPosition(key) {
  if (typeof key === 'string') return RAISED_SEATS[Number(key.slice(1))].clone();
  const [x, z] = FLOOR_SEATS[key];
  return v3(x, 0.17, z);
}

/** Adds furniture and returns where cats sit, where toys pile and where the cup steams. */
export function addDecor(kit) {
  addPouf(kit);
  addCatTree(kit);
  FLOOR_SEATS.forEach(([x, z], i) => cushion(kit, v3(x, 0, z), CUSHION_COLORS[i % CUSHION_COLORS.length]));
  RAISED_SEATS.forEach((at, i) => cushion(kit, at.clone().setY(at.y - 0.17), CUSHION_COLORS[(i + 3) % CUSHION_COLORS.length], 0.36));
  plant(kit, v3(4.9, 0, -4.4), 1.2, 11);
  plant(kit, v3(-5.4, 0, -4.6), 0.9, 8);
  plant(kit, v3(-2.25, 1.0, -5.5), 0.45, 6);
  plant(kit, v3(2.25, 1.0, -5.5), 0.45, 6);
  hangingPlant(kit, -1.5, -4.7);
  hangingPlant(kit, 1.6, -4.9);
  shelf(kit, -6.2, -3.4, 2.35);
  shelf(kit, 3.4, 6.2, 2.35);
  frame(kit, -4.8, 3.5, 'cat');
  frame(kit, 4.8, 3.5, 'fish');
  table(kit);
  basket(kit);
  const slots = SEAT_ORDER.map((key) => {
    const pos = seatPosition(key);
    return { pos, yaw: Math.atan2(-pos.x * 0.35, 6 - pos.z) };
  });
  return { mainSpot: MAIN_SPOT.clone(), slots, basket: BASKET, cup: CUP.clone().setY(CUP.y + 0.15) };
}
