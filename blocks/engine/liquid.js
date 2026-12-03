import { createWaterSea } from './sea-water.js';
import { createLavaSea } from './sea-lava.js';
import { createCloudFloor } from './cloud-floor.js';

const LIQUIDS = { water: createWaterSea, lava: createLavaSea, none: createCloudFloor };

/** What surrounds the island (biome.liquid.type): a water sea, a lava sea, or clouds far below. */
export function createLiquid(scene, terrain, sky, config) {
  const create = LIQUIDS[config.type];
  if (!create) throw new Error(`Unknown liquid '${config.type}'`);
  return create(scene, terrain, sky, config) ?? { update() {} };
}
