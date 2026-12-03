// Lava island: dark basalt in a glowing sea, a volcano, and an obsidian portal fortress to build.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, FLOWS } from './layout.js';
import { structure } from './blueprint.js';
import { COALY, OUTFIT } from './pet.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Остров лавы', en: 'Lava Isle' },
  subtitle: { ru: 'Решай примеры и строй крепость с порталом!', en: 'Solve sums to build a portal fortress!' },
  stage: { bloom: { strength: 0.45, radius: 0.5, threshold: 0.95 } },
  hud: {
    '--ink': '#3a1a14',
    '--muted': '#8a5648',
    '--card': 'rgba(255, 238, 228, 0.9)',
    '--card-edge': 'rgba(255, 190, 150, 0.95)',
    '--card-shadow': '0 6px 0 rgba(90, 20, 10, 0.35), 0 18px 40px rgba(30, 0, 0, 0.4)',
    '--accent': '#e8561f',
    '--accent-shade': '#a8340c',
    '--key': '#fff8f3',
    '--key-ink': '#3a1a14',
    '--key-shade': '#efc2a8',
    '--good': '#2f8f3a',
    '--bad': '#c8301a',
    '--time': 'linear-gradient(90deg, #ffc23a, #ff4d1a)',
    '--page': '#5a1c14',
  },
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'lava', y: 0.65, colors: { crust: '#451008', hot: '#d83a08', bright: '#ffa51a' } },
  flows: FLOWS,
  sky: {
    sunDir: [-0.5, 0.5, 0.7],
    fog: [170, 400],
    day: {
      zenith: '#34214f', band: '#a8465e', horizon: '#ff9a5c', glow: '#ff6a2a', disc: '#ffd08a',
      sun: '#ffd2b0', sunPower: 3.1, sky: '#c4b0ff', ground: '#ff7a3a', skyPower: 1.35,
    },
    evening: {
      zenith: '#0c0820', band: '#3b1f4e', horizon: '#a83a2c', glow: '#ff4a1a', disc: '#ff8a5a',
      sun: '#ff9a7a', sunPower: 1.5, sky: '#6e60b8', ground: '#c8501a', skyPower: 1, light: 0.8, stars: 1,
    },
    clouds: { count: 12, color: '#7a5260', emissive: '#8a2a1a', glow: 0.35, height: [16, 28] },
  },
  ambient: [
    { type: 'embers' },
    { type: 'ash', when: 'day' },
    { type: 'embers', when: 'evening', rate: 10, box: [[-9, 3, -9], [11, 6, 7]] },
  ],
  structure,
  treasure: { at: [4, 3], block: 'magmaOre', colors: ['#ffb02e', '#ff5a1a', '#ffe14d', '#ff6ad5', '#b48cff'] },
  pet: COALY,
  hero: OUTFIT,
  fireworks: ['#ff5a1a', '#ffb02e', '#ffe14d', '#ff6ad5', '#b48cff'],
  viz: {
    floor: 'tuff', positive: 'emberBrick', warm: 'emberBrick', card: 'tuff', frame: 'blackBrick', cap: 'obsidian',
    roles: { beam: '#5a2a30', pan: '#f0d2bc', stand: '#6b5a66', plate: '#fff0e6' },
  },
  // What the maths objects are made of (engine/real).
  real: {
    soil: 'emberSoil',
    sand: 'cinder',
    edge: 'blackBrick',
    wall: ['obsidian'],
    floor: ['bigBrick', 'bigStone'],
    pontoon: 'stone',
    frame: 'blackBrick',
    pane: 'emberPane',
    rowShade: [1.6, 0.8],
    mortar: '#0d0810',
    pallet: '#3a2228',
    wheat: ['#8a3a1a', '#ffc23a', '#ff6a1a'],
    cropGlow: 0.25,
    sprout: '#ffa22e',
    flowers: ['#ff4d1a', '#ffc23a', '#c77dff', '#4fe0d0'],
    friends: [],
  },
  // Streaks wake the volcano (game.erupt comes from extras).
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.erupt(3);
      game.fireworks(4);
    } else if (streak % 5 === 0) {
      game.erupt(1);
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
