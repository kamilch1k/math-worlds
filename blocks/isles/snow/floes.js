// Ice floes bobbing round the island, some with penguins or a seal pup riding them.
import * as THREE from 'three';
import { boxModel, rng } from '../../engine/kit.js';
import { PENGUIN, SEAL_PUP } from './animals.js';

// [x, z, radius]. None in the front: that water belongs to the rafts.
export const FLOES = [
  [-18, 6, 2.6], [-20.5, -4, 1.8], [-16, -14, 2.2], [-4, -20, 2.8], [11, -19, 2], [20, -8, 2.6],
  [19, 7, 1.6], [-21, 15, 1.7], [-26, -13, 2], [24, -22, 2.4],
];
const THICK = 0.5;
const FREEBOARD = 0.24;
// Which floes carry riders: [floe, [model, dx, dz] list].
const RIDERS = [
  [0, [[PENGUIN, -0.7, -0.4], [PENGUIN, 0.5, 0.1], [PENGUIN, 1.1, -0.9]]],
  [6, [[SEAL_PUP, 0, 0]]],
];
const RIDER_SIZE = 1.3;

// The unit cells of every floe: a ragged disc around its middle.
function cellsOf(random) {
  return FLOES.flatMap(([x, z, radius], floe) => {
    const cells = [];
    const reach = Math.ceil(radius);
    for (let i = -reach; i <= reach; i++) {
      for (let k = -reach; k <= reach; k++) {
        if (Math.hypot(i, k) <= radius * (0.8 + random() * 0.35)) cells.push({ floe, x: x + i, z: z + k, rise: random() < 0.15 ? 0.18 : 0 });
      }
    }
    return cells;
  });
}

const bob = (floe, time) => Math.sin(time * 0.9 + floe * 1.9) * 0.07;

export function createFloes({ scene, atlas, biome }) {
  const water = biome.liquid.y;
  const cells = cellsOf(rng(77));
  const material = new THREE.MeshStandardMaterial({ map: atlas.map, roughness: 0.75 });
  const mesh = new THREE.InstancedMesh(atlas.blockGeometry('glacier', 'floeTop'), material, cells.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const riders = RIDERS.map(([floe, list]) => {
    const parts = list.flatMap(([model, dx, dz]) => model.map((part) => ({
      ...part, p: [part.p[0] + dx / RIDER_SIZE, part.p[1], part.p[2] + dz / RIDER_SIZE],
    })));
    const node = boxModel(parts);
    node.scale.setScalar(RIDER_SIZE);
    node.position.set(FLOES[floe][0], 0, FLOES[floe][1]);
    node.rotation.y = 0.5;
    for (const child of node.children) child.castShadow = false;
    scene.add(node);
    return { node, floe };
  });

  const matrix = new THREE.Matrix4();

  return {
    update(dt, time) {
      cells.forEach((cell, i) => {
        const height = THICK + cell.rise;
        const y = water + FREEBOARD + cell.rise + bob(cell.floe, time) - height / 2;
        mesh.setMatrixAt(i, matrix.makeScale(1, height, 1).setPosition(cell.x, y, cell.z));
      });
      mesh.instanceMatrix.needsUpdate = true;
      for (const { node, floe } of riders) node.position.y = water + FREEBOARD + 0.18 + bob(floe, time);
    },
  };
}
