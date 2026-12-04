// Jungle: a river island under giant trees, with a tiered waterfall cliff, huge leaves and flowers,
// and a treehouse village with ladders and a rope bridge to build up in the canopy.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, FLOWS } from './layout.js';
import { structure } from './blueprint.js';
import { MONKEY, OUTFIT } from './pet.js';
import { MATH_TEXTURES, REAL, VIZ } from './maths.js';
import { STAGE, HUD, CAMERA, SKY, AMBIENT } from './mood.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Остров джунглей', en: 'Jungle Isle' },
  subtitle: { ru: 'Решай примеры и строй домики на деревьях!', en: 'Solve sums to build treehouses in the jungle!' },
  stage: STAGE,
  hud: HUD,
  camera: CAMERA,
  sky: SKY,
  ambient: AMBIENT,
  textures: { ...TEXTURES, ...MATH_TEXTURES },
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep: '#0c5c54', shallow: '#2cb494', foam: '#c4ecdc' } },
  flows: FLOWS,
  structure,
  treasure: { at: [3, 4], block: 'amberOre', colors: ['#ffb81a', '#2ee6a0', '#ff5a8a', '#3fb4ff', '#c9a4ff'] },
  pet: MONKEY,
  hero: OUTFIT,
  fireworks: ['#ffd42e', '#ff3d8a', '#2ee6a0', '#3fb4ff', '#ff8a1a', '#b47aff'],
  viz: VIZ,
  real: REAL,
  // Butterflies burst from the flowers and the macaw loops the village every 5th answer.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.bloom();
      game.rainbow();
      game.fireworks(5);
    } else if (streak % 5 === 0) {
      game.bloom();
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
