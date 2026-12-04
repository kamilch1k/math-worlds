// How the maths looks in the garden: the floating pictures, and the real things on the ground
// (lacquer and plaster walls, tatami floors, rice fields, bamboo rafts, tea chests, paper windows).
import { BUNNY, DUCK } from './pet.js';

export const VIZ = {
  floor: 'curbTop',
  floorGlow: 0.2,
  card: 'plasterUnit',
  frame: 'pillar',
  cap: 'curbTop',
  roles: { beam: '#8c2c22', pan: '#ffeef3', stand: '#7e838e', plate: '#fff7fa' },
};

export const REAL = {
  ground: { top: 'mossTop', side: 'mossSide', bottom: 'dirt' },
  under: 'embankment',
  edge: 'curbTop',
  soil: 'gardenSoil',
  sand: 'whiteGravel',
  wall: ['lacquerUnit', 'plasterUnit'],
  floor: ['tatami'],
  plank: ['bambooBoard'],
  pontoon: 'bambooPole',
  frame: 'plainLacquer',
  pane: 'washi',
  crate: 'teaChest',
  rowShade: [1.1, 0.8],
  mortar: '#4a2018',
  pallet: '#7a3626',
  wheat: ['#98b436', '#ffd23f', '#ffab24'],
  sprout: '#58c83e',
  flowers: ['#ff4f96', '#fff6fa', '#9c7cff', '#ff4a3c'],
  heart: '#ffd447',
  sack: '#f4d8c4',
  seed: '#7a3626',
  mark: '#ff6aa6',
  sail: '#fff2f6',
  friends: [BUNNY, DUCK],
};
