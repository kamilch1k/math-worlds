// The garden's fine woodwork and stonework, finer than a block: the red arched bridge, stone
// lanterns, the picnic under a red parasol, the bamboo grove, pond rocks, lilies and the sea gate.
// Merged into two meshes: only what stands by the pagoda casts shadows, to spare triangles.
import { boxModel, rng } from '../../engine/kit.js';
import { BRIDGE, POND_Y, GROVE, TORII } from './layout.js';

const RED = 0xd6382a;
const RED_DARK = 0x9c231c;
const BLACK = 0x2a1c1e;
const GOLD = 0xffc83a;
const GRANITE = 0xb9bcc6;
const GRANITE_DARK = 0x8c8f9c;
const MOSS = 0x6cab45;
const PICNIC = { x: 8.6, z: 1.6 };
const BANK = 2;

// [x, z]: the stone lanterns standing about the garden.
export const LANTERNS = [[-5.4, 3.7], [5.6, 4.3], [-13.6, 4.4], [-6.4, -3.4], [8.4, -2.4], [3.4, 6.2]];
// Height of a lantern's light above its foot.
export const LANTERN_GLOW = 1.08;

const box = (x, y, z, w, h, d, c, r) => ({ s: [w, h, d], p: [x, y, z], c, r });

// Height of the bridge deck along its length, 0..1.
const arch = (t) => BANK + 0.1 + Math.sin(Math.PI * t) * BRIDGE.rise;

function bridge(parts) {
  const { x0, x1, z, width } = BRIDGE;
  const planks = 14;
  const step = (x1 - x0) / planks;
  for (let i = 0; i < planks; i++) {
    const x = x0 + (i + 0.5) * step;
    const y = arch((i + 0.5) / planks);
    parts.push(box(x, y - 0.08, z, step + 0.04, 0.16, width, i % 2 ? 0xc8603a : 0xb44e30));
    for (const side of [-1, 1]) {
      const edge = z + side * (width / 2 + 0.05);
      // The painted girder under the deck and the top rail follow the arch.
      parts.push(box(x, y - 0.24, edge, step + 0.04, 0.22, 0.14, RED_DARK));
      parts.push(box(x, y + 0.62, edge, step + 0.06, 0.14, 0.14, RED));
      parts.push(box(x, y + 0.34, edge, step + 0.04, 0.07, 0.07, RED_DARK));
    }
  }
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const x = x0 + t * (x1 - x0);
    const end = i === 0 || i === 6;
    for (const side of [-1, 1]) {
      const edge = z + side * (width / 2 + 0.05);
      const height = end ? 1.05 : 0.8;
      parts.push(box(x, arch(t) + height / 2 - 0.1, edge, 0.2, height, 0.2, RED));
      parts.push(box(x, arch(t) + height - 0.04, edge, 0.28, 0.12, 0.28, end ? GOLD : BLACK));
      if (end) parts.push(box(x, arch(t) + height + 0.09, edge, 0.16, 0.16, 0.16, GOLD));
    }
  }
  for (const t of [0.25, 0.75]) {
    for (const side of [-1, 1]) parts.push(box(x0 + t * (x1 - x0), 1.4, z + side * 0.55, 0.26, 2.1, 0.26, RED_DARK));
  }
}

// A garden lantern of stone: foot, post, a light box between four corners, a wide cap and a bud.
function stoneLantern(parts, [x, z]) {
  const add = (y, w, h, c) => parts.push(box(x, BANK + y, z, w, h, w, c));
  add(0.09, 0.8, 0.18, GRANITE_DARK);
  add(0.46, 0.28, 0.6, GRANITE);
  add(0.82, 0.74, 0.14, GRANITE);
  for (const dx of [-0.23, 0.23]) {
    for (const dz of [-0.23, 0.23]) parts.push(box(x + dx, BANK + LANTERN_GLOW, z + dz, 0.1, 0.4, 0.1, GRANITE));
  }
  add(1.34, 0.98, 0.14, GRANITE_DARK);
  add(1.47, 0.66, 0.12, GRANITE);
  add(1.62, 0.22, 0.2, GRANITE_DARK);
  parts.push(box(x - 0.18, BANK + 1.53, z + 0.12, 0.28, 0.06, 0.22, MOSS));
}

// A red felt mat with tea and dumplings, under a red paper parasol.
function picnic(parts) {
  const { x, z } = PICNIC;
  parts.push(box(x, BANK + 0.04, z, 2.5, 0.08, 1.7, RED));
  parts.push(box(x, BANK + 0.045, z, 2.62, 0.05, 1.82, GOLD));
  parts.push(box(x - 0.55, BANK + 0.22, z + 0.2, 0.34, 0.28, 0.34, 0x2f5f6a), box(x - 0.55, BANK + 0.4, z + 0.2, 0.16, 0.08, 0.16, GOLD));
  parts.push(box(x - 0.55, BANK + 0.25, z + 0.44, 0.07, 0.07, 0.18, 0x2f5f6a));
  for (const dx of [-0.08, 0.22]) parts.push(box(x + dx, BANK + 0.15, z + 0.45, 0.16, 0.14, 0.16, 0xfff4ea));
  parts.push(box(x + 0.65, BANK + 0.14, z + 0.3, 0.74, 0.06, 0.34, 0xfff4ea));
  [0xff8cb4, 0xfffaf0, 0x8cc850].forEach((c, i) => parts.push(box(x + 0.44 + i * 0.21, BANK + 0.27, z + 0.3, 0.19, 0.19, 0.19, c)));
  parts.push(box(x + 0.3, BANK + 1.25, z - 0.45, 0.12, 2.5, 0.12, 0x7a5030));
  for (const turn of [0, Math.PI / 4]) {
    parts.push(box(x + 0.3, BANK + 2.34, z - 0.45, 2.1, 0.1, 2.1, RED, [0, turn, 0]));
    parts.push(box(x + 0.3, BANK + 2.46, z - 0.45, 1.5, 0.14, 1.5, 0xe8503c, [0, turn, 0]));
  }
  parts.push(box(x + 0.3, BANK + 2.62, z - 0.45, 0.62, 0.18, 0.62, RED_DARK), box(x + 0.3, BANK + 2.78, z - 0.45, 0.18, 0.18, 0.18, BLACK));
}

// Tall jointed canes with a few leaf sprays near the top.
function bamboo(parts) {
  const random = rng(41);
  for (let i = 0; i < 21; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * (GROVE.r - 0.6);
    const x = GROVE.x + Math.cos(angle) * radius;
    const z = GROVE.z + Math.sin(angle) * radius * 0.85;
    const height = 2.8 + random() * 3.6;
    const green = [0x8cc04a, 0x6fa63a, 0xa6cc58][i % 3];
    const lean = (random() - 0.5) * 0.08;
    const along = (y) => x + (y - height / 2) * -lean;
    parts.push(box(x, 3 + height / 2, z, 0.2, height, 0.2, green, [0, 0, lean]));
    for (let y = 1.2; y < height; y += 1.6) parts.push(box(along(y), 3 + y, z, 0.27, 0.08, 0.27, 0xd8e49a));
    for (let k = 0; k < 3; k++) {
      const y = height - random() * 1.6;
      const side = random() < 0.5 ? -1 : 1;
      parts.push(box(along(y) + side * 0.34, 3 + y, z + (random() - 0.5) * 0.5, 0.66, 0.09, 0.24,
        k % 2 ? 0x4f9a3a : 0x76b844, [0, random() * 1.2 - 0.6, side * -0.45]));
    }
  }
}

function pondLife(parts) {
  const rocks = [[-6.4, -0.8, 0.9], [-6.1, 4.2, 0.65], [-12.4, -1.2, 1], [-13, 4.4, 0.7], [-8.9, -4.4, 0.8], [-12.1, -4.1, 0.6], [-9.4, 5.1, 0.55]];
  rocks.forEach(([x, z, s], i) => {
    parts.push(box(x, BANK + s * 0.18, z, s, s * 0.5, s * 0.85, GRANITE_DARK, [0, i * 0.7, 0]));
    parts.push(box(x - s * 0.1, BANK + s * 0.5, z, s * 0.6, s * 0.22, s * 0.55, i % 2 ? MOSS : GRANITE, [0, i * 0.7, 0]));
  });
  const pads = [[-11.4, 3.9, 0.9, true], [-10.6, 4.4, 0.6], [-8.1, 3.6, 0.8, true], [-11.9, -0.3, 0.7], [-7.4, 0.2, 0.65, true], [-12.3, 0.6, 0.5], [-9.3, 4.1, 0.5]];
  pads.forEach(([x, z, s, lotus], i) => {
    const y = POND_Y + 0.03;
    parts.push(box(x, y, z, s, 0.05, s * 0.8, 0x4f9a44, [0, i, 0]), box(x, y + 0.006, z, s * 0.7, 0.05, s, 0x5cae4c, [0, i, 0]));
    if (!lotus) return;
    for (const turn of [0, Math.PI / 4]) parts.push(box(x, y + 0.12, z, 0.36, 0.12, 0.36, 0xff8cbc, [0, turn, 0]));
    parts.push(box(x, y + 0.22, z, 0.24, 0.14, 0.24, 0xffd0e4), box(x, y + 0.31, z, 0.1, 0.08, 0.1, GOLD));
  });
}

// Flat stepping stones from the pagoda's terrace down to the front shore.
function steppingStones(parts) {
  for (let i = 0; i < 6; i++) {
    const x = 0.5 + (i % 2 ? 0.24 : -0.24);
    parts.push(box(x, BANK + 0.03, 3.5 + i * 0.92, 0.9 - (i % 3) * 0.08, 0.08, 0.66, i % 2 ? GRANITE : 0xcdd0d8, [0, (i % 3 - 1) * 0.18, 0]));
  }
}

// A tall red gate standing in the sea, with a dark, up-swept top beam.
function seaGate(parts) {
  const { x, z } = TORII;
  for (const side of [-1, 1]) {
    parts.push(box(x + side * 2.3, 3.1, z, 0.55, 7.4, 0.55, RED), box(x + side * 2.3, 0.7, z, 0.85, 0.6, 0.85, BLACK));
    parts.push(box(x + side * 3.55, 7.13, z, 0.9, 0.3, 0.74, BLACK, [0, 0, side * 0.24]));
  }
  parts.push(box(x, 6.94, z, 6.4, 0.3, 0.74, BLACK), box(x, 6.62, z, 6.2, 0.36, 0.58, RED), box(x, 5.35, z, 5.6, 0.34, 0.36, RED));
  parts.push(box(x, 5.98, z, 0.5, 0.92, 0.4, RED), box(x, 5.98, z + 0.21, 0.4, 0.7, 0.04, GOLD));
}

function merged(builders, castShadow) {
  const parts = [];
  for (const build of builders) build(parts);
  const model = boxModel(parts);
  Object.assign(model.children[0], { castShadow, receiveShadow: true });
  return model;
}

export function createScenery(scene) {
  const lanterns = (parts) => LANTERNS.forEach((spot) => stoneLantern(parts, spot));
  scene.add(merged([bridge, lanterns, picnic], true), merged([bamboo, pondLife, steppingStones, seaGate], false));
}
