// Desert: golden dunes to the horizon, a palm oasis, a sandstone mesa, a river for the rafts and
// a stepped temple with a golden capstone to build, under a starry violet evening.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, POND, POND_Y } from './layout.js';
import { structure } from './blueprint.js';
import { FENNEC, OUTFIT } from './pet.js';
import { CALF } from './camel.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Остров пустыни', en: 'Desert Isle' },
  subtitle: { ru: 'Решай примеры и строй храм в песках!', en: 'Solve sums to build a temple in the sands!' },
  stage: { exposure: 0.95, bloom: { strength: 0.42, radius: 0.5, threshold: 0.95 } },
  hud: {
    '--ink': '#3d2210',
    '--muted': '#8a6040',
    '--card': 'rgba(255, 240, 208, 0.9)',
    '--card-edge': 'rgba(255, 214, 150, 0.95)',
    '--card-shadow': '0 6px 0 rgba(140, 78, 24, 0.3), 0 18px 40px rgba(60, 24, 0, 0.3)',
    '--accent': '#12908e',
    '--accent-shade': '#0a625f',
    '--key': '#fffaee',
    '--key-ink': '#3d2210',
    '--key-shade': '#e8c486',
    '--good': '#2c8a3c',
    '--bad': '#c4402a',
    '--time': 'linear-gradient(90deg, #1fc0b4, #ffc23a)',
    '--page': '#f0b870',
  },
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep: '#117089', shallow: '#35c9ba', foam: '#f4e4bc' } },
  flows: { pools: POND.map((rect) => ({ ...rect, y: POND_Y })), colors: { deep: '#14a2a8', light: '#4fd8c8', foam: '#d8fff2' }, speed: 0.4 },
  camera: {
    menu: { center: [-1, 4, 1], radius: 15.5, el: 0.33, az: 0.5, spin: 0.05 },
    result: { el: 0.17, frame: 1.2, spin: 0.14 },
  },
  sky: {
    sunDir: [-0.62, 0.46, 0.55],
    discSize: 0.04,
    fog: [150, 390],
    duskAmount: 0.96,
    day: {
      zenith: '#2b74d0', band: '#8cc4ea', horizon: '#ffe3b4', glow: '#ffb25a', disc: '#fff6d8',
      sun: '#ffe4b6', sunPower: 2.5, sky: '#d4e2ff', ground: '#e8a868', skyPower: 1.35,
    },
    evening: {
      zenith: '#0e0830', band: '#2e1866', horizon: '#8a4294', glow: '#ff7a6a', disc: '#ffe8f4',
      sun: '#8a7cff', sunPower: 2.1, sky: '#6c74ff', ground: '#a45cc8', skyPower: 1.75, light: 0.7, stars: 1,
    },
    clouds: null,
  },
  ambient: [
    { type: 'dust', rate: 10, colors: ['#ffe2a8', '#f2c276'], box: [[-20, 2.2, -14], [6, 5, 8]] },
    { type: 'fireflies', when: 'evening', rate: 8, box: [[-14, 2.2, -3], [-7, 5, 6]] },
  ],
  structure,
  treasure: { at: [4, 3], block: 'scarabOre', colors: ['#2ee6d0', '#ff5a8a', '#ffd447', '#8a7dff', '#7cff7a'] },
  pet: FENNEC,
  hero: OUTFIT,
  fireworks: ['#ffd447', '#2ee6d0', '#ff5a8a', '#b48cff', '#ff9f43'],
  viz: {
    floor: 'court', positive: 'bigTerra', warm: 'bigTerra', card: 'bigSandstone', frame: 'palmWood', cap: 'terraStone',
    roles: { beam: '#8a5228', pan: '#f8dfae', stand: '#c4663c', plate: '#fff4dc' },
  },
  // What the maths objects are made of (engine/real): cut stone, watered earth, reeds and palm wood.
  real: {
    soil: 'oasisSoil',
    sand: 'redSoil',
    edge: 'terraStone',
    wall: ['bigSandstone', 'bigTerra'],
    floor: ['mosaicTurq', 'mosaicTerra'],
    plank: ['palmPlank'],
    pontoon: 'reeds',
    frame: { side: 'palmWood', top: 'palmEnd', bottom: 'palmEnd' },
    pane: 'lapis',
    crate: 'basket',
    rowShade: [1.16, 0.74],
    mortar: '#80482a',
    pallet: '#8a5228',
    sprout: '#6cd24a',
    flowers: ['#ff4f8e', '#ffd447', '#2ee6d0', '#ff8a3c'],
    sack: '#f2d29a',
    seed: '#9a4a24',
    mark: '#2ee6d0',
    sail: '#fff2d4',
    friends: [CALF],
  },
  // A sand whirl every fifth answer; every tenth the capstone lights a pillar into the sky.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.sunPillar(6);
      game.sandWhirl();
      game.fireworks(5);
    } else if (streak % 5 === 0) {
      game.sandWhirl();
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
