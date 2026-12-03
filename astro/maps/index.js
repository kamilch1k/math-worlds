// Every body's maps, painted once and shared by all scenes.
import { MOON, MERCURY, MARS } from './rocky.js';
import { VENUS, JUPITER, SATURN, URANUS, NEPTUNE } from './gas.js';
import { earthMaps } from './earth.js';
import { GALAXY } from './galaxy.js';
import { OCEAN, GARDEN, GAS_TAN, ROCK_RUST, ROCK_GREY, ROCK_ICE, ROCK_NIGHT } from './exo.js';

const SMALL = { width: 512, height: 256 };

// Recipe and size of each plain map; Earth has its own layers.
const RECIPES = {
  mars: [MARS], jupiter: [JUPITER], saturn: [SATURN], moon: [MOON], venus: [VENUS],
  mercury: [MERCURY], neptune: [NEPTUNE, SMALL], uranus: [URANUS, SMALL],
  galaxy: [GALAXY, { width: 1024, height: 1024 }], ocean: [OCEAN], garden: [GARDEN], gastan: [GAS_TAN, SMALL],
  rust: [ROCK_RUST, SMALL], grey: [ROCK_GREY, SMALL], ice: [ROCK_ICE, SMALL], night: [ROCK_NIGHT, SMALL],
};
// The far worlds are painted only when a scene first needs them.
const AT_LOAD = ['mars', 'jupiter', 'saturn', 'moon', 'venus', 'mercury', 'neptune', 'uranus'];

export function createMaps(baker) {
  const cache = new Map();
  const earth = earthMaps(baker);

  function get(id, urgent = true) {
    if (!cache.has(id)) {
      const [recipe, size] = RECIPES[id];
      cache.set(id, baker.bake(recipe, { ...size, urgent }));
    }
    return cache.get(id);
  }

  for (const id of AT_LOAD) get(id, false);
  return { earth, get };
}
