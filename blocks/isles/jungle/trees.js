// The voxel jungle: emergent giants with buttress roots and layered umbrella crowns, smaller trees,
// an overgrown ruin and the fallen log across the river.

// [x, z, trunk height, crown radius, leaves]. The tall ones stand behind the build, never in front.
const GIANTS = [
  [4, -18, 9, 4.2, 'leafMid'],
  [10, -13, 13, 4.6, 'leafDeep'],
  [-8, -19, 6, 3.6, 'leafDeep'],
  [15, -5, 8, 3.6, 'leafLime'],
  [13, -17, 7, 3.4, 'blossom'],
];
const TREES = [
  [-7, -12, 5, 2.6, 'leafLime'],
  [5, -10, 4, 2.2, 'blossom'],
  [-2, -11, 3, 1.8, 'leafDeep'],
  [14, -11, 6, 2.8, 'leafMid'],
  [-16, -13, 4, 2.6, 'leafMid'],
  [-10, -15, 3, 2.2, 'leafLime'],
  [12, -1, 3, 2, 'leafMid'],
  [-17, -2, 2, 2.2, 'leafLime'],
  [-16, 7, 4, 2.4, 'blossom'],
];
// Low bushes that fill the gaps along the sides.
const BUSHES = [[-9, -9], [-8, -8], [3, -9], [9, -7], [10, -7], [12, -9], [11, 4], [13, 2], [-15, 3], [-14, 9], [8, -10], [-4, -10]];

// A flat, ragged disc of leaves: the building block of every crown.
function disc(world, x, y, z, r, leaf) {
  const reach = Math.ceil(r);
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dz = -reach; dz <= reach; dz++) {
      const d = Math.hypot(dx, dz);
      if (d < r - 0.8 || (d < r + 0.2 && world.random() < 0.6)) world.fill(x + dx, y, z + dz, leaf);
    }
  }
}

function trunk(world, x, z, ground, height, width) {
  for (let y = ground; y < ground + height; y++) {
    for (let dx = 0; dx < width; dx++) {
      for (let dz = 0; dz < width; dz++) world.set(x + dx, y, z + dz, 'kapok');
    }
  }
}

function giant(world, [x, z, height, r, leaf]) {
  const col = world.column(x, z);
  if (!col) return;
  const ground = col.top + 1;
  trunk(world, x, z, ground, height, 2);
  // Buttress roots fanning out from the foot.
  const roots = [[-1, 0, 3], [-2, 0, 1], [2, 1, 3], [3, 1, 1], [0, 2, 2], [1, 2, 1], [1, -1, 2]];
  for (const [dx, dz, tall] of roots) {
    for (let y = 0; y < tall; y++) world.fill(x + dx, ground + y, z + dz, 'kapok');
  }
  const crown = ground + height;
  disc(world, x, crown - 1, z, r, leaf);
  disc(world, x + 1, crown, z + 1, r - 0.8, leaf);
  disc(world, x, crown + 1, z, r - 2.2, leaf);
  // A side branch with its own small crown, lower down.
  const side = x > 0 ? 1 : -1;
  const branch = ground + Math.floor(height * 0.6);
  for (let i = 1; i <= 3; i++) world.fill(x + (side > 0 ? 1 + i : -i), branch, z, 'kapok');
  disc(world, x + (side > 0 ? 5 : -4), branch + 1, z, 2, leaf);
}

function tree(world, [x, z, height, r, leaf]) {
  const col = world.column(x, z);
  if (!col) return;
  const ground = col.top + 1;
  trunk(world, x, z, ground, height, 1);
  const crown = ground + height;
  disc(world, x, crown - 1, z, r, leaf);
  disc(world, x, crown, z, r - 0.7, leaf);
  disc(world, x, crown + 1, z, r - 1.8, leaf);
}

function bush(world, [x, z]) {
  const col = world.column(x, z);
  if (!col || world.reserved(x, z)) return;
  const y = col.top + 1;
  const leaf = world.random() < 0.5 ? 'bushLime' : 'bushMid';
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [-1, 0]]) {
    if (world.column(x + dx, z + dz)?.top === col.top) world.fill(x + dx, y, z + dz, leaf);
  }
  world.fill(x, y + 1, z, leaf);
}

// A broken gateway of an old stone city, half swallowed by the forest at the back right.
function ruin(world) {
  const stones = [[7, 3], [8, 1], [11, 4], [12, 2]];
  for (const [x, tall] of stones) {
    const ground = (world.top(x, -8) ?? 1) + 1;
    for (let y = 0; y < tall; y++) world.fill(x, ground + y, -8, y === tall - 1 && tall > 2 ? 'glyph' : 'ruin');
  }
  const beam = (world.top(7, -8) ?? 1) + 4;
  for (const x of [8, 9, 10]) world.fill(x, beam, -8, 'ruin');
  world.fill(7, beam - 1, -8, 'ruin');
}

export function plantTrees(world) {
  ruin(world);
  for (const spec of GIANTS) giant(world, spec);
  for (const spec of TREES) tree(world, spec);
  for (const spot of BUSHES) bush(world, spot);
  // The fallen log that bridges the river.
  for (let x = -13; x <= -9; x++) world.fill(x, 2, 2, 'mossLog');
}
