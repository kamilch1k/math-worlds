// What real objects are made of on an island: its own ground and the common blocks.
// biome.real overrides any field (see BIOMES.md).

// A duckling, feet on the ground, facing +z: the pet's friend on an island that names none.
const DUCKLING = [
  { s: [0.46, 0.3, 0.5], p: [0, 0.25, 0], c: 0xffd84a },
  { s: [0.32, 0.3, 0.3], p: [0, 0.52, 0.16], c: 0xffe36e },
  { s: [0.18, 0.08, 0.14], p: [0, 0.48, 0.36], c: 0xff8a2a },
  { s: [0.06, 0.07, 0.02], p: [-0.08, 0.57, 0.315], c: 0x2b1d16 },
  { s: [0.06, 0.07, 0.02], p: [0.08, 0.57, 0.315], c: 0x2b1d16 },
  { s: [0.1, 0.12, 0.1], p: [-0.12, 0.05, 0.04], c: 0xff8a2a },
  { s: [0.1, 0.12, 0.1], p: [0.12, 0.05, 0.04], c: 0xff8a2a },
  { s: [0.2, 0.14, 0.14], p: [0, 0.34, -0.28], c: 0xffd84a },
];

const shifted = (parts, [dx, dy, dz]) => parts.map((part) => ({ ...part, p: [part.p[0] + dx, part.p[1] + dy, part.p[2] + dz] }));

// The island's own cube pet as boxes standing on the ground, to ride along with the others.
function petPassenger(pet) {
  if (!pet.body) return null;
  const { center, body, eyes, top } = pet;
  const head = [...shifted(eyes.parts, eyes.at), ...(top ? shifted(top.parts, top.at) : [])];
  return shifted([...body, ...head], [0, center, 0]);
}

// The tiles of the block the hero stands on, `down` blocks below the surface.
function groundTiles(biome, terrain, down) {
  const x = Math.floor(biome.layout.hero.x);
  const z = Math.floor(biome.layout.hero.z);
  const column = terrain.column(x, z);
  const block = column && biome.blocks[terrain.get(x, column.top - down, z)];
  if (!block) return 'stone';
  const { all, side = all, top = all ?? side, bottom = all ?? top } = block;
  return { side, top, bottom };
}

export function realPalette(biome, terrain) {
  const pet = petPassenger(biome.pet);
  const { friends = [DUCKLING], ...own } = biome.real ?? {};
  return {
    // Atlas tiles (or { side, top, bottom }): the terrace and under it, then the things themselves.
    ground: groundTiles(biome, terrain, 0),
    under: groundTiles(biome, terrain, 2),
    edge: 'cobble',
    soil: 'dirt',
    sand: 'sand',
    wall: ['bigBrick'],
    floor: ['bigStone'],
    plank: ['bigPlank'],
    pontoon: 'logSide',
    frame: 'planks',
    pane: 'ice',
    crate: 'crate',
    // Colours of the small things, painted on the plain tile.
    rowShade: [1.2, 0.66],
    mortar: '#3b2a20',
    pallet: '#8a5a32',
    wheat: ['#9fb23a', '#ffd447', '#eeab2c'],
    cropGlow: 0,
    sprout: '#4fc23f',
    flowers: ['#ff4f5e', '#ffd447', '#a97bff', '#ff8fc8'],
    heart: '#ffe14d',
    sack: '#e8c48a',
    seed: '#8a5a32',
    mark: '#ffe14d',
    sail: '#fff8ec',
    // Passengers of a raft: the island's pet and its friends (boxModel parts, feet at y 0, facing +z).
    animals: pet ? [pet, ...friends] : friends,
    ...own,
  };
}
