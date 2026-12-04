// Mushroom isle: purple hummocks and spore pools under giant red, brown and glowing blue
// mushrooms, a pet glow snail, and a cosy mushroom house with a round door to build.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, FLOWS } from './layout.js';
import { structure } from './blueprint.js';
import { createSnail } from './pet.js';
import { OUTFIT } from './folk.js';
import { REAL, VIZ } from './maths.js';
import { STAGE, HUD, CAMERA, SKY, AMBIENT } from './mood.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Грибной остров', en: 'Mushroom Isle' },
  subtitle: { ru: 'Решай примеры и строй домик-гриб!', en: 'Solve sums to build a mushroom house!' },
  stage: STAGE,
  hud: HUD,
  camera: CAMERA,
  sky: SKY,
  ambient: AMBIENT,
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep: '#2a2468', shallow: '#3cb4ac', foam: '#e4d4ff' } },
  flows: FLOWS,
  structure,
  treasure: { at: [4, 3], block: 'sporeOre', colors: ['#6affe0', '#ff8ae0', '#ffe066', '#8ab4ff', '#ffffff'] },
  pet: createSnail,
  hero: OUTFIT,
  fireworks: ['#6affe0', '#ff6ab8', '#ffe066', '#8ab4ff', '#ff6a5a'],
  viz: VIZ,
  real: REAL,
  // Every fifth answer the giant mushrooms blow spores; every tenth a fairy ring springs up too.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.sporeBurst(4);
      game.fairyRing();
      game.rainbow();
      game.fireworks(3);
    } else if (streak % 5 === 0) {
      game.sporeBurst(2);
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
