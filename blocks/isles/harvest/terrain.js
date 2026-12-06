import { fbm, inRect } from '../../engine/kit.js';

const FIELDS = [
  { x0: -11, x1: -7, z0: -6, z1: -3, top: 4 },
  { x0: -12, x1: -7, z0: -2, z1: 1, top: 3 },
  { x0: -11, x1: -6, z0: 2, z1: 5, top: 2 },
];
const STREAM = { x0: 7, x1: 8, z0: -6, z1: 6 };
const SATELLITES = [
  { x: -18, z: -7, radius: 3.5, top: 0 },
  { x: 15, z: -10, radius: 3.6, top: 2 },
  { x: -14, z: 8, radius: 2.3, top: -2 },
];

export const LAYOUT = {
  origin: { x: -5, y: 3, z: -4 },
  ground: 3,
  plot: { x0: -5, x1: 6, z0: -6, z1: 6 },
  busy: { x0: -5, x1: 6, z0: -5, z1: 1 },
  hero: { x: -2.1, z: 4.2 },
  pet: { x: -4, z: 5.4 },
  path: { x: -3, z0: 1, z1: 6 },
  focus: { x: -0.6, z: -1.5 },
};

export const FLOWS = {
  pools: [{ ...STREAM, y: 1.78 }],
  falls: [{ at: [8, 7.01], width: 2, bottom: -12, top: 1.78 }],
  colors: { deep: '#32a7c8', light: '#6cddd6', foam: '#fff6d9' },
  speed: 0.85,
  splash: { colors: ['#e2fff1', '#a5f1e8'], rate: 7 },
};

function satellite(x, z) {
  for (const isle of SATELLITES) {
    const distance = Math.hypot(x + 0.5 - isle.x, z + 0.5 - isle.z) + (fbm(x * 0.33, z * 0.33) - 0.5) * 1.5;
    if (distance > isle.radius) continue;
    return { top: isle.top, bottom: isle.top - 2 - Math.floor((isle.radius - distance) * 1.55), kind: 'grass' };
  }
  return null;
}

function column(x, z) {
  const noise = fbm(x * 0.23 + 15, z * 0.22 - 6);
  const distance = Math.hypot((x + 0.5) * 0.79, (z + 0.5) * 1.03);
  const main = distance < 11.1 + (noise - 0.5) * 3.8;
  const field = FIELDS.find((bed) => inRect(bed, x, z));
  if (!main && !field) return satellite(x, z);
  if (x >= STREAM.x0 && x <= STREAM.x1 && z > STREAM.z1) return null;

  const canal = inRect(STREAM, x, z);
  const plot = inRect(LAYOUT.plot, x, z);
  const ledge = Math.hypot(x + 5, (z + 8) * 1.7) < 4.2;
  let kind = 'grass';
  let top = ledge ? 3 + Math.floor(noise * 2) : distance > 8.3 ? 1 : 2;
  if (plot) top = 2;
  if (field) {
    top = field.top;
    kind = z === field.z1 ? 'grass' : 'field';
  }
  if (canal) {
    top = 0;
    kind = 'canal';
  }
  const core = Math.max(0, 1 - distance / 11.5);
  const point = Math.max(0, 1 - Math.hypot(x + 5, z - 2) / 6);
  const underside = Math.floor(2 + core * 6 + point * 5 + noise * 2.3);
  return { top, bottom: top - underside, kind };
}

function blockAt({ top, kind, bottom }, y, random) {
  if (y === top) {
    if (kind === 'canal') return 'harvestSlab';
    return kind === 'field' ? 'harvestField' : 'harvestGrass';
  }
  if (y >= top - 2 && y > bottom + 1) return 'harvestDirt';
  if (y === bottom && random() < 0.32) return 'harvestDark';
  return 'harvestRock';
}

function orchardTree(world, x, z) {
  const ground = world.top(x, z);
  if (ground === null) return;
  const height = 3 + Math.floor(world.random() * 2);
  const crown = ground + height;
  for (let y = ground + 1; y <= crown; y++) world.set(x, y, z, 'harvestTimber');
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      for (let dy = -1; dy <= 2; dy++) {
        const distance = Math.hypot(dx * 0.8, dz * 0.8, dy);
        if (distance < 1.85 || (distance < 2.15 && world.random() < 0.4)) {
          world.fill(x + dx, crown + dy, z + dz, world.random() < 0.27 ? 'harvestLeafLight' : 'harvestLeaf');
        }
      }
    }
  }
}

function features(world) {
  for (const [x, z] of [[-17, -7], [-14, 8], [-9, -8], [-3, -8], [3, -8], [12, -5], [16, -10]]) {
    orchardTree(world, x, z);
  }
  // The cliff supports and the hay along the upper rim are visible before a round begins.
  for (const [x, z] of [[-10, -7], [-11, -3], [-12, 1], [-8, 6], [10, 4]]) {
    const ground = world.top(x, z);
    if (ground !== null) world.fill(x, ground + 1, z, 'harvestHay');
  }
  for (const [x, z, top] of [[-11, 5, 0], [-6, 9, 0], [10, 7, 1], [-13, 0, 2]]) {
    for (let y = top - 2; y <= top; y++) world.fill(x, y, z, y === top ? 'harvestGrass' : 'harvestRock');
  }
}

export const terrain = { min: [-25, -13, -23], seed: 39, glow: 1.35, column, block: blockAt, features };
