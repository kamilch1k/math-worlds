// Meadow: the home island at golden hour, with a spring, trees, lambs and a house to build.
import { TEXTURES, BLOCKS } from './textures.js';
import { terrain } from './terrain.js';
import { PLANTS } from './plants.js';
import { LAYOUT, FLOWS } from './layout.js';
import { structure } from './blueprint.js';
import { SPRIG } from './pet.js';
import { extras, LAMB } from './extras.js';

export default {
  name: { ru: 'Кубоостров', en: 'Cube Isle' },
  subtitle: { ru: 'Решай примеры и строй дом на острове!', en: 'Solve sums to build a house on the island!' },
  textures: TEXTURES,
  blocks: BLOCKS,
  terrain,
  layout: LAYOUT,
  plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep: '#15689c', shallow: '#36cbc4', foam: '#fffaf0' } },
  flows: FLOWS,
  ambient: [
    { type: 'leaves', when: 'day' },
    { type: 'fireflies', when: 'evening' },
  ],
  structure,
  treasure: { at: [3, 3], block: 'ore', colors: ['#4fe6ff', '#ff6ad5', '#ffe14d', '#7cff7a', '#b48cff'] },
  pet: SPRIG,
  viz: { floor: 'grassTop' },
  real: { friends: [LAMB] },
  extras,
};
