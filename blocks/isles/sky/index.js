// Sky island: floating isles over a sea of clouds, waterfalls, a sky castle, and an airship to build.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, FLOWS, CLOUD_Y } from './layout.js';
import { structure } from './blueprint.js';
import { FLUFF, SHEEP, OUTFIT } from './pet.js';
import { extras } from './extras.js';

export default {
  name: { ru: 'Небесные острова', en: 'Sky Isles' },
  subtitle: { ru: 'Решай примеры и строй дирижабль над облаками!', en: 'Solve sums to build an airship above the clouds!' },
  stage: { bloom: { strength: 0.35, radius: 0.5, threshold: 0.97 } },
  hud: {
    '--ink': '#1d2f5c',
    '--muted': '#5a6a98',
    '--card': 'rgba(240, 247, 255, 0.9)',
    '--card-edge': 'rgba(190, 220, 255, 0.95)',
    '--card-shadow': '0 6px 0 rgba(40, 80, 150, 0.25), 0 18px 40px rgba(10, 30, 80, 0.28)',
    '--accent': '#2f7fe6',
    '--accent-shade': '#1c56ac',
    '--key': '#ffffff',
    '--key-ink': '#1d2f5c',
    '--key-shade': '#bcd4f4',
    '--good': '#238a4c',
    '--bad': '#d3503e',
    '--time': 'linear-gradient(90deg, #5fc8ff, #ffd447)',
    '--page': '#bfe0ff',
  },
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'none', y: CLOUD_Y, color: '#eef4ff', emissive: '#8fa8e0', glow: 0.3 },
  flows: FLOWS,
  camera: {
    menu: { center: [-3, 3, -3], radius: 16.5, el: 0.24, az: 0.55, spin: 0.05 },
  },
  sky: {
    sunDir: [-0.35, 0.62, 0.7],
    fog: [210, 470],
    day: {
      zenith: '#1f55c8', band: '#4f9cf4', horizon: '#86c4fa', glow: '#fff2c4', disc: '#fffbe4',
      sun: '#fff0d8', sunPower: 2.7, sky: '#cfe4ff', ground: '#d4c4f0', skyPower: 1.4,
    },
    evening: {
      zenith: '#171d5e', band: '#6a55b0', horizon: '#ffa0b4', glow: '#ff7ab0', disc: '#ffd0e0',
      sun: '#ffc0c0', sunPower: 2, sky: '#aca8f6', ground: '#a484c4', skyPower: 1.2, light: 0.8, stars: 1,
    },
    clouds: { count: 22, color: '#ffffff', emissive: '#b8ccf4', glow: 0.4, height: [-9, 15] },
  },
  ambient: [
    // Wisps of cloud blown past on the wind.
    { type: 'dust', rate: 5, size: 0.13, colors: ['#ffffff', '#e4efff'], box: [[-20, 2, -14], [6, 12, 12]], speed: [3, 0.1, 0] },
    { type: 'petals', rate: 3, when: 'day' },
    { type: 'fireflies', rate: 12, when: 'evening', colors: ['#fff2a0', '#a8d8ff'], box: [[-14, 2, -12], [12, 13, 8]] },
  ],
  structure,
  treasure: { at: [4, 3], block: 'sunOre', colors: ['#ffd447', '#6ff0ff', '#ff9ad8', '#7ee08a', '#c79aff'] },
  pet: FLUFF,
  hero: OUTFIT,
  fireworks: ['#ffd447', '#6ff0ff', '#ff6a8a', '#c79aff', '#7ee08a', '#ffffff'],
  viz: {
    floor: 'cloudSide', positive: 'sunTile', warm: 'dawnBrick', card: 'cloudTop', frame: 'skyPlank', cap: 'marble',
    roles: { beam: '#8a5a3c', pan: '#fff0cc', stand: '#9aa0c8', plate: '#f4f8ff' },
  },
  // What the maths objects are made of (engine/real): they stand on a cloud of their own.
  real: {
    ground: { top: 'cloudTop', side: 'cloudSide' },
    under: 'cloudSide',
    edge: 'marble',
    soil: 'peat',
    sand: 'cloudSand',
    wall: ['dawnBrick'],
    floor: ['skyTile', 'sunTile'],
    plank: ['skyPlank'],
    pontoon: 'cloudTop',
    frame: 'brass',
    pane: 'skyGlass',
    crate: 'basket',
    rowShade: [1.12, 0.78],
    mortar: '#3c3466',
    pallet: '#6a5a96',
    sprout: '#25a86e',
    flowers: ['#ff5a86', '#ffd447', '#6f80ff', '#ff9a3c'],
    sack: '#7fc8ff',
    seed: '#e0861f',
    mark: '#ffd447',
    sail: '#fff6e4',
    friends: [SHEEP],
  },
  // Streaks send up balloons.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.rainbow();
      game.releaseBalloons();
      game.fireworks(4);
    } else if (streak % 5 === 0) {
      game.releaseBalloons();
      game.fireworks(2);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras,
};
