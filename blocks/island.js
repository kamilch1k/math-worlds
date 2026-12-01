import * as THREE from 'three';
import { VoxelGrid, meshVoxels } from './voxels.js';
import { atlasTextures } from './atlas.js';
import { fbm, rng } from './random.js';
import { patchShader, uTime } from './materials.js';
import { ISLAND_R, HILL, CHANNEL, POND, POND_RIM, PLOT, inRect } from './layout.js';

const BOTTOM = -5;
const EXTENT = 26;
const B = { grass: 1, dirt: 2, stone: 3, sand: 4, log: 5, leaves: 6, ore: 7 };
const TYPES = [
  null,
  { top: 'grassTop', side: 'grassSide', bottom: 'dirt' },
  { all: 'dirt' },
  { all: 'stone' },
  { all: 'sand' },
  { top: 'logTop', side: 'logSide' },
  { all: 'leaves', sway: 1 },
  { all: 'ore' },
];
// Trees stand behind and beside the house so none hides the hero from the front camera.
const TREES = [[8, -7], [10, 2], [-11, -6], [-6, -9], [-8, 7], [2, -10], [11, -3], [-9, 4]];
const ORE_CHANCE = 0.07;

// Top block index and soil kind of one column, or null for open sea.
function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  const wobble = fbm(cx * 0.11 + 3, cz * 0.11 - 7);
  const d = Math.hypot(cx, cz) * (0.88 + wobble * 0.24);
  const hill = Math.hypot(cx - HILL.x, cz - HILL.z);
  if (inRect(POND, x, z)) return { top: 0, kind: 'sand' };
  if (hill < HILL.r) return { top: inRect(CHANNEL, x, z) ? HILL.top - 1 : HILL.top, kind: 'hill' };
  if (inRect(POND_RIM, x, z)) return { top: 1, kind: 'grass' };
  if (d > ISLAND_R + 6) return null;
  if (d > ISLAND_R) return { top: Math.max(BOTTOM + 1, -1 - Math.floor((d - ISLAND_R) * 0.7)), kind: 'sand' };
  if (d > ISLAND_R - 2.2) return { top: 0, kind: 'sand' };
  if (hill < HILL.r + 1.4) return { top: HILL.top - 3, kind: 'hill' };
  if (inRect(PLOT, x, z)) return { top: 1, kind: 'grass' };
  return { top: wobble > 0.62 ? 2 : 1, kind: 'grass' };
}

function fillColumn(grid, x, z, { top, kind }, random) {
  for (let y = BOTTOM; y <= top; y++) {
    const depth = top - y;
    let id;
    if (kind === 'sand') id = depth < 3 ? B.sand : B.stone;
    else if (depth === 0) id = B.grass;
    else if (depth < (kind === 'hill' ? 2 : 3)) id = B.dirt;
    else id = B.stone;
    if (id === B.stone && y > 0 && random() < ORE_CHANCE) id = B.ore;
    grid.set(x, y, z, id);
  }
}

function plantTree(grid, x, ground, z, random) {
  const height = 3 + Math.floor(random() * 2);
  const crown = ground + height;
  for (let y = ground; y < crown; y++) grid.set(x, y, z, B.log);
  const leaf = (dx, dy, dz) => {
    if (!grid.get(x + dx, crown + dy, z + dz)) grid.set(x + dx, crown + dy, z + dz, B.leaves);
  };
  for (let dy = -2; dy <= 0; dy++) {
    const r = dy === 0 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const corner = Math.abs(dx) === r && Math.abs(dz) === r;
        if (!corner || random() < 0.35) leaf(dx, dy, dz);
      }
    }
  }
  leaf(0, 1, 0);
  leaf(1, 1, 0);
  leaf(0, 1, -1);
}

function islandMaterial() {
  const { map, glowMap } = atlasTextures();
  const material = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: glowMap,
    emissive: 0xffffff,
    emissiveIntensity: 1.6,
    vertexColors: true,
    roughness: 0.92,
  });
  return patchShader(material, 'island-sway', {
    vertexHead: 'attribute float sway;\nuniform float uTime;',
    vertex: {
      begin_vertex: 'transformed.xz += sway * vec2(sin(uTime * 1.6 + position.x * 0.6 + position.y), cos(uTime * 1.3 + position.z * 0.6)) * 0.07;',
    },
    uniforms: { uTime },
  });
}

/** The voxel island: one meshed terrain plus lookups the other parts use to stand on it. */
export function createIsland() {
  const grid = new VoxelGrid([-EXTENT, BOTTOM, -EXTENT], [EXTENT, 20, EXTENT]);
  const columns = new Map();
  const key = (x, z) => `${x},${z}`;
  const random = rng(7);

  for (let x = -EXTENT; x <= EXTENT; x++) {
    for (let z = -EXTENT; z <= EXTENT; z++) {
      const col = column(x, z);
      if (!col) continue;
      columns.set(key(x, z), col);
      fillColumn(grid, x, z, col, random);
    }
  }
  for (const [x, z] of TREES) {
    const col = columns.get(key(x, z));
    if (col && col.kind !== 'sand' && !inRect(PLOT, x, z)) plantTree(grid, x, col.top + 1, z, random);
  }

  const mesh = new THREE.Mesh(meshVoxels(grid, TYPES), islandMaterial());
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return {
    mesh,
    grid,
    column: (x, z) => columns.get(key(x, z)) ?? null,
    isLand(x, z) {
      const col = columns.get(key(x, z));
      return Boolean(col && col.top >= 0);
    },
    // Height of the ground surface under a world point.
    surface(x, z) {
      const col = columns.get(key(Math.floor(x), Math.floor(z)));
      return col ? col.top + 1 : 0;
    },
  };
}
