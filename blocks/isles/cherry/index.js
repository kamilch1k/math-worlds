// Blossom isle: a walled spring garden with a great cherry on a rock spire, a koi pond with a red
// bridge, stone lanterns, a far snowy mountain, and a three-tier pagoda to build.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, FLOWS } from './layout.js';
import { structure } from './blueprint.js';
import { MOMIJI, OUTFIT } from './pet.js';
import { REAL, VIZ } from './maths.js';
import { SKY, HUD, CAMERA, AMBIENT } from './mood.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Остров сакуры', en: 'Blossom Isle' },
  subtitle: { ru: 'Решай примеры и строй пагоду среди сакур!', en: 'Solve sums to build a pagoda among the blossoms!' },
  stage: { exposure: 0.96, bloom: { strength: 0.42, radius: 0.5, threshold: 0.98 } },
  hud: HUD,
  camera: CAMERA,
  sky: SKY,
  ambient: AMBIENT,
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep: '#2a6c9c', shallow: '#57bcc0', foam: '#fff0f5' } },
  flows: FLOWS,
  structure,
  treasure: { at: [3, 4], block: 'jadeOre', colors: ['#4dffc0', '#ff8cbc', '#ffd447', '#a98bff', '#ffffff'] },
  pet: MOMIJI,
  hero: OUTFIT,
  fireworks: ['#ff8cbc', '#ffffff', '#ffd447', '#ff5a4a', '#a98bff', '#4dffc0'],
  viz: VIZ,
  real: REAL,
  // A petal whirl and a leaping golden carp every fifth answer; a rainbow over it all every tenth.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.petalWhirl();
      game.koiLeap();
      game.rainbow();
      game.fireworks(3);
    } else if (streak % 5 === 0) {
      game.petalWhirl();
      game.koiLeap();
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
