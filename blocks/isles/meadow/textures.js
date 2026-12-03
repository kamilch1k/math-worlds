import { speckled, coveredSide, ore, cracked } from '../../engine/kit.js';

const GRASS = ['#5fb13c', '#6abf44', '#55a535', '#73c84c'];
const GRASS_LIGHT = ['#8fdc5e', '#9be66a'];
const GRASS_DARK = ['#478f2c', '#3f8228'];
const DIRT = ['#8b5a34', '#7c4e2c', '#986640', '#6e4426'];

// Tiles added to the engine's common ones.
export const TEXTURES = {
  grassTop: speckled(GRASS, [[GRASS_LIGHT, 14], [GRASS_DARK, 12]]),
  grassSide: coveredSide(DIRT, GRASS, GRASS_DARK, ['#5f6067', '#66676e']),
  ore: ore(cracked(['#8f9095', '#82838a', '#9c9ca2', '#76777e'], ['#5f6067', '#66676e']), ['#4fe6ff', '#ff6ad5', '#ffe14d', '#7cff7a']),
};

// Block kinds added to the engine's common ones (dirt, stone, sand, log, leaves, planks, roof…).
export const BLOCKS = {
  grass: { top: 'grassTop', side: 'grassSide', bottom: 'dirt', tint: '#5fb13c' },
  ore: { all: 'ore', tint: '#8f9095' },
};
