// Every field a biome may leave out, with the value it then gets (see BIOMES.md).
import { COMMON_TILES, COMMON_BLOCKS } from './tiles-common.js';

const REQUIRED = ['name', 'subtitle', 'terrain', 'liquid', 'structure', 'pet', 'treasure'];

const DEFAULTS = {
  stage: { fov: 40, exposure: 1, bloom: { strength: 0.5, radius: 0.5, threshold: 0.92 } },
  hud: {
    '--ink': '#3a2814',
    '--muted': '#7a6248',
    '--card': 'rgba(255, 246, 226, 0.86)',
    '--card-edge': 'rgba(255, 233, 190, 0.95)',
    '--card-shadow': '0 6px 0 rgba(120, 80, 30, 0.25), 0 18px 40px rgba(60, 30, 0, 0.25)',
    '--accent': '#4caf3f',
    '--accent-ink': '#ffffff',
    '--accent-shade': '#2f7f2a',
    '--key': '#fffaf0',
    '--key-ink': '#3a2814',
    '--key-shade': '#e2c99a',
    '--good': '#3a9a2e',
    '--bad': '#d9573b',
    '--time': 'linear-gradient(90deg, #8fd14f, #ffc94a)',
    '--page': '#ffd29c',
  },
  textures: COMMON_TILES,
  blocks: COMMON_BLOCKS,
  terrain: { min: [-26, -5, -26], max: [26, 20, 26], seed: 7, glow: 1.6 },
  layout: {
    origin: { x: -3, y: 2, z: -4 },
    ground: 2,
    plot: { x0: -5, x1: 7, z0: -6, z1: 6 },
    busy: { x0: -5, x1: 7, z0: -6, z1: 1 },
    hero: { x: -2.7, z: 4.4 },
    pet: { x: -4.2, z: 4.9 },
    path: null,
    focus: { x: 0.8, z: -0.6 },
  },
  camera: {
    menu: { center: [-0.5, 4, -0.5], radius: 14, el: 0.24, az: 0.9, spin: 0.06 },
    play: { az: 0.38, el: 0.42, radius: 9.5, perHeight: 0.25 },
    result: { el: 0.3, frame: 1.08, spin: 0.2 },
  },
  sky: {
    sunDir: [-0.55, 0.42, 0.72],
    discSize: 0.045,
    fog: [140, 360],
    duskAmount: 0.8,
    day: {
      zenith: '#4a86e0', band: '#f6a8a4', horizon: '#ffcf8f', glow: '#ff9d52', disc: '#fff3c8',
      sun: '#ffd9a6', sunPower: 3.1, sky: '#b4cfff', ground: '#7c6a45', skyPower: 1.25, light: 1, stars: 0,
    },
    evening: {
      zenith: '#26306e', band: '#c0638a', horizon: '#ff9f78', glow: '#ff6a40', disc: '#ffc088',
      sun: '#ffa070', sunPower: 1.7, sky: '#8a98dc', ground: '#5a4448', skyPower: 0.85, light: 0.68, stars: 0,
    },
    clouds: { count: 16, color: '#ffffff', emissive: '#ffd2a8', glow: 0.5, height: [13, 25] },
  },
  structure: {
    answers: 20,
    glow: [0.25, 2.6],
    sound: { f: 210, step: 18, to: 110, type: 'triangle', gain: 0.14 },
    smoke: null,
    flag: null,
  },
  plants: null,
  flows: null,
  ambient: [],
  hero: {},
  fireworks: ['#ff5a7a', '#ffd447', '#4fe6ff', '#7cff7a', '#c77dff', '#ff9f43'],
  viz: {
    floor: 'stone', floorGlow: 0.3, positive: 'sand', warm: 'clay', card: 'sand', frame: 'planks', cap: 'stoneBrick',
    roles: { beam: '#8a5a32', pan: '#f4e2bb', stand: '#8f9095', plate: '#fff7e8' },
  },
  // Streak rewards; game is the object BIOMES.md describes.
  streak(streak, game) {
    if (streak % 10 === 0) {
      game.rainbow();
      game.fireworks(6);
    } else if (streak % 5 === 0) {
      game.fireworks(3);
    }
    if (streak % 5 === 3) game.treasure();
  },
  extras: null,
};

const isPlain = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

// Objects merge key by key; anything else the biome gives (arrays, functions, null) replaces the default.
function merge(base, over) {
  if (over === undefined) return base;
  if (!isPlain(base) || !isPlain(over)) return over;
  const out = { ...base };
  for (const [key, value] of Object.entries(over)) out[key] = merge(base[key], value);
  return out;
}

/** The biome with every default filled in. */
export function resolveBiome(biome) {
  const missing = REQUIRED.filter((key) => !biome?.[key]);
  if (missing.length) throw new Error(`Biome is missing: ${missing.join(', ')}`);
  const resolved = merge(DEFAULTS, biome);
  // The island's own layout object gets the defaults too: its terrain and extras may import it, and it
  // must be the same thing as game.layout.
  if (biome.layout) resolved.layout = Object.assign(biome.layout, resolved.layout);
  return resolved;
}
