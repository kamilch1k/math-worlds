// Voxel cherry and pine trees.

const TONES = ['blossom', 'blossom', 'blossomPale', 'blossomDeep'];
// Trunk height, crown radius and how far the weeping strands hang, by tree size 1..4.
const CHERRY = [
  { trunk: 2, radius: 1.7, strands: 1 },
  { trunk: 3, radius: 2.4, strands: 2 },
  { trunk: 4, radius: 2.9, strands: 2 },
  { trunk: 4, radius: 4.6, strands: 4 },
];

// A flattened ball of blossom whose underside is darker and top paler.
function puff(world, x, y, z, radius) {
  const reach = Math.ceil(radius);
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dz = -reach; dz <= reach; dz++) {
      for (let dy = -1; dy <= Math.ceil(radius * 0.7); dy++) {
        const d = Math.hypot(dx, dz, dy * 1.45) + world.random() * 0.7;
        if (d > radius + 0.2) continue;
        const roll = world.random();
        const tone = dy < 0 ? 'blossomDeep' : roll < 0.2 + dy * 0.2 ? 'blossomPale' : TONES[Math.floor(roll * TONES.length)];
        world.fill(x + dx, y + dy, z + dz, tone);
      }
    }
  }
}

/** A cherry tree with a leaning trunk, a wide billowing crown and drooping strands. */
export function plantCherry(world, x, ground, z, size) {
  const { trunk, radius, strands } = CHERRY[size - 1];
  const lean = x < 0 ? 1 : -1;
  let tx = x;
  for (let i = 0; i < trunk; i++) {
    if (i === Math.ceil(trunk / 2)) tx += lean;
    world.set(tx, ground + i, z, 'cherryLog');
    if (tx !== x && i === Math.ceil(trunk / 2)) world.set(x, ground + i, z, 'cherryLog');
  }
  const top = ground + trunk;
  puff(world, tx, top, z, radius);
  if (size > 2) {
    puff(world, tx - Math.round(radius * 0.7), top - 1, z + 1, radius * 0.6);
    puff(world, tx + Math.round(radius * 0.75), top, z - 1, radius * 0.62);
    world.set(tx - 1, top - 1, z, 'cherryLog');
    world.set(tx + 1, top - 1, z, 'cherryLog');
  }
  for (let i = 0; i < strands * 5; i++) {
    const angle = (i / (strands * 5)) * Math.PI * 2 + world.random();
    const r = radius * (0.75 + world.random() * 0.25);
    const px = tx + Math.round(Math.cos(angle) * r);
    const pz = z + Math.round(Math.sin(angle) * r);
    const length = 1 + Math.floor(world.random() * (strands > 2 ? 4 : 2));
    // Strands only hang from blossom that is there.
    if (!world.get(px, top - 1, pz) && !world.get(px, top, pz)) continue;
    for (let d = 0; d < length; d++) world.fill(px, top - 1 - d, pz, d === length - 1 ? 'blossomPale' : 'blossom');
  }
}

/** A cloud-pruned pine: flat pads of needles stepped up a bare trunk. */
export function plantPine(world, x, ground, z, height) {
  for (let i = 0; i < height; i++) world.set(x, ground + i, z, 'cherryLog');
  const pad = (px, y, pz, r) => {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) + Math.abs(dz) <= r + (r > 1 ? 1 : 0)) world.fill(px + dx, y, pz + dz, 'pine');
      }
    }
  };
  pad(x, ground + height, z, height > 2 ? 2 : 1);
  pad(x, ground + height + 1, z, 1);
  if (height > 2) pad(x + 2, ground + height - 2, z, 1);
}
