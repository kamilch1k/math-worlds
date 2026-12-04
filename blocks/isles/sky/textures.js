// Sky tiles and blocks: the isles, the castle, the airship and the maths things.
import { speckled, coveredSide, cracked, ore, bark, leafy, shinglesOf, windowOf, bricksOf } from '../../engine/kit.js';
import { SHIP_TILES, SHIP_BLOCKS } from './ship-tiles.js';
import { MATHS_TILES } from './maths-tiles.js';

const GRASS = ['#6fd069', '#7bd973', '#63c562', '#86e07c'];
const GRASS_DARK = ['#4cab55', '#45a050'];
const DIRT = ['#c98d6a', '#bd8160', '#d59a76', '#b17656'];
const ROCK = ['#c3bbe4', '#b8afdc', '#cec7ec', '#ada3d2'];
const ROCK_CRACK = ['#8f87ba', '#968ec0'];

const TERRAIN_TILES = {
  skyGrassTop: speckled(GRASS, [[['#a9ee93', '#b8f2a0'], 16], [GRASS_DARK, 10], [['#ffffff'], 2]]),
  skyGrassSide: coveredSide(DIRT, GRASS, GRASS_DARK, ['#8b82b6']),
  skyDirt: speckled(DIRT, [[['#a49ccc'], 7]]),
  skyRock: cracked(ROCK, ROCK_CRACK),
  deepRock: cracked(['#a79cd4', '#9d92ca', '#b1a7dc'], ['#7a70a8', '#8177ae']),
  sunOre: ore(cracked(ROCK, ROCK_CRACK), ['#ffd447', '#6ff0ff', '#ff9ad8', '#ffd447']),
  puff: speckled(['#f2f6ff', '#e9f0fd', '#f8faff'], [[['#d8e4fa'], 14]]),
  marble: bricksOf(['#eef0f8', '#e4e7f3', '#f5f6fc'], '#b9bdd6', { height: 8, shine: '#ffffff' }),
  castleRoof: shinglesOf(['#7a68d8', '#6d5bca', '#8676e2'], { gap: '#41358c', corner: '#52459e', edge: '#a99cf2' }),
  castleWindow: windowOf('#c9cce0', '#e4e7f3', ['#ffe7a8', '#ffbf5a']),
  castleDoor: bricksOf(['#8a5a8c', '#7e5080'], '#4c2f52', { height: 8, shine: '#a574a6' }),
  silverLog: bark(['#d9d3e8', '#b9b1d0', '#e8e3f2']),
  blossom: leafy(['#ff9fc6', '#ffadd0', '#f78fba', '#ffbada'], ['#ffd9ea', '#ffffff'], ['#e46fa2', '#ea7cab']),
  mintLeaves: leafy(['#4fd0bd', '#5adac6', '#45c3b1', '#66e2cd'], ['#a8f4e2', '#c2f8ea'], ['#2f9f94', '#37ab9e']),
};

export const TEXTURES = { ...TERRAIN_TILES, ...SHIP_TILES, ...MATHS_TILES };

export const BLOCKS = {
  skyGrass: { top: 'skyGrassTop', side: 'skyGrassSide', bottom: 'skyDirt', tint: '#6fd069' },
  skyDirt: { all: 'skyDirt', tint: '#c98d6a' },
  skyRock: { all: 'skyRock', tint: '#c3bbe4' },
  deepRock: { all: 'deepRock', tint: '#a79cd4' },
  sunOre: { all: 'sunOre', tint: '#c3bbe4' },
  puff: { all: 'puff', tint: '#f2f6ff' },
  marble: { all: 'marble', tint: '#e4e7f3' },
  castleRoof: { all: 'castleRoof', tint: '#7a68d8' },
  castleWindow: { side: 'castleWindow', top: 'marble', tint: '#e4e7f3' },
  castleDoor: { all: 'castleDoor', tint: '#8a5a8c' },
  silverLog: { side: 'silverLog', top: 'logTop', tint: '#d9d3e8' },
  blossom: { all: 'blossom', sway: 1, tint: '#ff9fc6' },
  mintLeaves: { all: 'mintLeaves', sway: 1, tint: '#4fd0bd' },
  ...SHIP_BLOCKS,
};
