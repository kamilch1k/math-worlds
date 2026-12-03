// The astronomy section: its menu group and topics. makeProblem in core/math.js adds `topic`.
import { pick } from '../kit.js';
import { makeSizes } from './sizes.js';
import { makeDistances } from './distances.js';
import { makeGravity } from './gravity.js';
import { makeYears } from './years.js';
import { makeLight } from './light.js';
import { makeTemps } from './temps.js';
import { EXOPLANETS } from './exoplanets.js';
import { DEEP_SPACE } from './deepspace.js';

// Every star system comes up as often as the others, however many questions it has.
const SYSTEM_MAKERS = Object.values({ ...EXOPLANETS, ...DEEP_SPACE });
const makeSystems = () => pick(pick(SYSTEM_MAKERS))();

export const ASTRO_GROUP = { id: 'astro', sign: '★', name: { ru: 'Астрономия', en: 'Astronomy' } };

const topic = (id, sign, ru, en, make) => ({
  id: `astro-${id}`, group: ASTRO_GROUP.id, sign, name: { ru, en }, make,
});

const SUBJECTS = [
  topic('sizes', '⌀', 'Размеры планет', 'Planet sizes', makeSizes),
  topic('distances', '↔', 'Расстояния', 'Distances', makeDistances),
  topic('gravity', '↥', 'Притяжение', 'Gravity', makeGravity),
  topic('years', '↻', 'Годы на планетах', 'Years on planets', makeYears),
  topic('light', '☀', 'Скорость света', 'Speed of light', makeLight),
  topic('temps', '°', 'Жара и холод', 'Hot and cold', makeTemps),
  topic('systems', '✦', 'Другие миры', 'Other worlds', makeSystems),
];

export const ASTRO_TOPICS = [
  ...SUBJECTS,
  topic('mix', '★', 'Всё о космосе', 'Space mix', () => pick(SUBJECTS).make()),
];
