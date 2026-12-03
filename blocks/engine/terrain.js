import * as THREE from 'three';
import { VoxelGrid, meshVoxels } from './voxels.js';
import { rng } from './random.js';
import { patchShader, uTime } from './materials.js';

export const inRect = (rect, x, z) => Boolean(rect) && x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1;

/** Cells the island must keep free: the build plot, the path and the spots of the hero, pet and treasure. */
export function reservedBy(layout, treasure) {
  const spots = [[layout.hero, 1.2], [layout.pet, 1.4]];
  if (treasure) spots.push([{ x: treasure.at[0] + 0.5, z: treasure.at[1] + 0.5 }, 1]);
  const { path } = layout;
  return (x, z) =>
    inRect(layout.busy, x, z) ||
    (path && x === path.x && z >= path.z0 && z <= path.z1 + 1) ||
    spots.some(([spot, r]) => Math.hypot(x + 0.5 - spot.x, z + 0.5 - spot.z) < r);
}

function terrainMaterial(atlas, glow) {
  const material = new THREE.MeshStandardMaterial({
    map: atlas.map,
    emissiveMap: atlas.glowMap,
    emissive: 0xffffff,
    emissiveIntensity: glow,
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

/**
 * The voxel island: one meshed terrain built from biome.terrain, plus the lookups the other parts
 * use to stand on it. A column is { top, bottom?, kind } in block cells, or null for open space.
 */
export function createTerrain(biome, atlas, reserved) {
  const { terrain, layout } = biome;
  const names = Object.keys(biome.blocks);
  const idOf = (name) => {
    const index = names.indexOf(name);
    if (index < 0) throw new Error(`Unknown block '${name}'`);
    return index + 1;
  };
  const [minX, minY, minZ] = terrain.min;
  const [maxX, maxY, maxZ] = terrain.max;
  const grid = new VoxelGrid(terrain.min, terrain.max);
  const columns = new Map();
  const key = (x, z) => `${x},${z}`;
  const random = rng(terrain.seed);

  for (let x = minX; x <= maxX; x++) {
    for (let z = minZ; z <= maxZ; z++) {
      const col = terrain.column(x, z);
      if (!col) continue;
      columns.set(key(x, z), col);
      for (let y = Math.max(minY, col.bottom ?? minY); y <= Math.min(maxY, col.top); y++) {
        grid.set(x, y, z, idOf(terrain.block(col, y, random, x, z)));
      }
    }
  }

  const world = {
    random,
    layout,
    reserved,
    column: (x, z) => columns.get(key(x, z)) ?? null,
    top: (x, z) => columns.get(key(x, z))?.top ?? null,
    get: (x, y, z) => names[grid.get(x, y, z) - 1] ?? null,
    set(x, y, z, name) {
      grid.set(x, y, z, name ? idOf(name) : 0);
    },
    // Sets a block only where there is air, so crowns never eat trunks or hills.
    fill(x, y, z, name) {
      if (!grid.get(x, y, z)) grid.set(x, y, z, idOf(name));
    },
  };
  terrain.features?.(world);

  const types = [null, ...names.map((name) => biome.blocks[name])];
  const mesh = new THREE.Mesh(meshVoxels(grid, types, atlas), terrainMaterial(atlas, terrain.glow));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const liquidY = biome.liquid.type === 'none' ? -Infinity : biome.liquid.y;

  return {
    mesh,
    grid,
    column: world.column,
    get: world.get,
    // True where ground stands above the liquid.
    isLand(x, z) {
      const col = world.column(x, z);
      return Boolean(col) && col.top + 1 > liquidY;
    },
    // Height of the ground surface under a world point (0 over open liquid or sky).
    surface(x, z) {
      const col = world.column(Math.floor(x), Math.floor(z));
      return col ? col.top + 1 : 0;
    },
  };
}
