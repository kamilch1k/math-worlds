// Snow isle: an ice shelf in a dark polar sea, with a log cabin, an igloo and a snowman to build.
import { TEXTURES } from './textures.js';
import { BLOCKS } from './blocks.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT } from './layout.js';
import { structure } from './blueprint.js';
import { createPenguin, OUTFIT } from './pet.js';
import { PENGUIN, SEAL_PUP } from './animals.js';
import { REAL, VIZ } from './maths.js';
import { SKY, HUD, CAMERA, AMBIENT } from './mood.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Снежный остров', en: 'Snow Isle' },
  subtitle: { ru: 'Решай примеры и строй избушку среди снегов!', en: 'Solve sums to build a cabin in the snow!' },
  stage: { exposure: 1.03, bloom: { strength: 0.35, radius: 0.5, threshold: 1.02 } },
  hud: HUD,
  camera: CAMERA,
  sky: SKY,
  ambient: AMBIENT,
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep: '#0d3a66', shallow: '#2f9fc4', foam: '#eefaff' } },
  structure,
  treasure: { at: [2, 6], block: 'frostOre', colors: ['#7dfcc8', '#8fe6ff', '#c9a4ff', '#ffffff', '#ff8fc8'] },
  pet: createPenguin,
  hero: OUTFIT,
  fireworks: ['#7dfcc8', '#6fd8ff', '#c9a4ff', '#ffffff', '#ff8fc8', '#ffe14d'],
  viz: VIZ,
  real: { ...REAL, friends: [PENGUIN, SEAL_PUP] },
  // Snow whirls and the bear every 5th answer; a rainbow over it all every 10th.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.whirl();
      game.rainbow();
      game.fireworks(6);
    } else if (streak % 5 === 0) {
      game.whirl();
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
