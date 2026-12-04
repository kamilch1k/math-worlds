// How the maths looks on the isle: the floating pictures, and the real things on the ground
// (stalk and cap walls, compost fields, mushroom-slab floors, bark rafts, spore baskets, dew glass).
import { SNAIL_RIDER, SPORELING } from './folk.js';

export const VIZ = {
  floor: 'tanSlab',
  floorGlow: 0.2,
  positive: 'capUnit',
  warm: 'capUnit',
  card: 'stalkUnit',
  frame: 'barkPlank',
  cap: 'pebble',
  roles: { beam: '#6a3a68', pan: '#fbeed6', stand: '#7a5a8a', plate: '#fff8f0' },
};

export const REAL = {
  soil: 'compost',
  sand: 'paleSpore',
  edge: 'pebble',
  wall: ['stalkUnit', 'capUnit'],
  floor: ['redSlab', 'tanSlab'],
  plank: ['barkPlank'],
  pontoon: 'stalkSide',
  frame: 'plainWood',
  pane: 'dewPane',
  crate: 'sporeCrate',
  rowShade: [1.12, 0.78],
  mortar: '#341c44',
  pallet: '#6a4278',
  // The story says wheat, so the ears stay golden against the dark compost.
  wheat: ['#b8964a', '#ffd447', '#ffab3a'],
  cropGlow: 0.12,
  sprout: '#46dc9a',
  flowers: ['#ff5a6a', '#4fd8ff', '#ffd447', '#ff8ae0'],
  heart: '#fff6a0',
  sack: '#e8d0f0',
  seed: '#8a4a9a',
  mark: '#6affd0',
  sail: '#fff0f6',
  friends: [SNAIL_RIDER, SPORELING],
};
