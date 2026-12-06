import { terrain, LAYOUT, FLOWS } from './terrain.js';
import { TEXTURES, BLOCKS, PLANTS } from './materials.js';
import { structure } from './blueprint.js';
import { extras, PIP } from './life.js';

export default {
  name: { en: 'Harvest Isle', ru: 'Остров урожая' },
  subtitle: { en: 'Solve maths problems to build a working windmill.', ru: 'Решай примеры и построй ветряную мельницу.' },
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  flows: FLOWS,
  liquid: { type: 'none', y: -14, color: '#f8e4c9', emissive: '#e2a69c', glow: 0.29 },
  camera: {
    menu: { center: [-3, 2, -0.5], radius: 15.2, el: 0.32, az: -0.49, spin: 0.038 },
    play: { az: -0.36, el: 0.36, radius: 10.7, perHeight: 0.3 },
  },
  sky: {
    sunDir: [-0.62, 0.47, 0.62],
    fog: [158, 365],
    day: {
      zenith: '#397d9b', band: '#90c6ba', horizon: '#e2c5a6', glow: '#ffc07b', disc: '#fff3c5',
      sun: '#ffdfb2', sunPower: 3.05, sky: '#e6ede0', ground: '#b88e67', skyPower: 1.22,
    },
    evening: {
      zenith: '#36336a', band: '#a06282', horizon: '#f5ae82', glow: '#f06545', disc: '#ffb079',
      sun: '#ffc181', sunPower: 1.8, sky: '#c1aacb', ground: '#977b72', skyPower: 0.96, light: 0.76, stars: 0.66,
    },
    clouds: { count: 16, color: '#fff4de', emissive: '#edb0a1', glow: 0.34, height: [-10, -3] },
  },
  hud: {
    '--ink': '#36261c',
    '--muted': '#735743',
    '--accent': '#207962',
    '--accent-shade': '#115445',
    '--card': 'rgba(255, 243, 219, 0.92)',
    '--card-edge': '#ffe2b6',
    '--time': 'linear-gradient(90deg, #5cbc94, #e9ac55)',
    '--page': '#edc8ab',
  },
  ambient: [
    { type: 'dust', rate: 7, size: 0.085, colors: ['#fff3bc', '#edba67'], box: [[-15, 4, -8], [7, 11, 7]], speed: [0.75, 0.15, 0.18] },
    { type: 'fireflies', when: 'evening', rate: 9, colors: ['#fff0a6', '#facb73'], box: [[-13, 3, -8], [9, 9, 8]] },
  ],
  structure,
  treasure: { at: [4, 4], block: 'harvestHay', colors: ['#ffd368', '#73dfc0', '#f8947a', '#fff1a6'] },
  pet: PIP,
  hero: { colors: { hoodie: 0x32897d, hoodieDark: 0x246053, hoodieLight: 0x63c1ae, pack: 0xce7658, packDark: 0x92513b } },
  fireworks: ['#fcd784', '#ffd997', '#88f1ca', '#ff8a62', '#ffffff'],
  viz: { floor: 'farmTurf', positive: 'harvestHay', frame: 'harvestTimber', cap: 'harvestLime' },
  real: { openingArray: 'field', wheat: ['#9aab36', '#ffe06e', '#efa947'], rowShade: [1.12, 0.8], soil: 'farmFurrows' },
  extras,
};
