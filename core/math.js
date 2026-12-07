// The topic registry: menu groups, topics, problem making and answer checking.
// Problem, token, step and picture shapes are in core/CONTRACTS.md.
import { ARITH_TOPICS } from './topics/arith.js';
import { FRACTION_TOPICS } from './topics/fractions.js';
import { SIMPLIFY_TOPICS } from './topics/simplify.js';
import { EQUATION_TOPICS } from './topics/equations.js';
import { EXPRESSION_TOPICS } from './topics/expressions.js';
import { GEOMETRY_TOPICS } from './topics/geometry.js';
import { NEGATIVE_TOPICS } from './topics/negatives.js';
import { tableTopic } from './topics/tables.js';
import { ASTRO_GROUP, ASTRO_TOPICS } from './topics/astro/index.js';
import { POWER_GROUP, POWER_TOPICS } from './topics/powers.js';

export const GROUPS = [
  { id: 'count', sign: '+', name: { ru: 'Сложение и вычитание', en: 'Adding & taking away' } },
  { id: 'muldiv', sign: '×', name: { ru: 'Умножение и деление', en: 'Times & dividing' } },
  POWER_GROUP,
  { id: 'frac', sign: '½', name: { ru: 'Дроби', en: 'Fractions' } },
  { id: 'eq', sign: 'x', name: { ru: 'Уравнения', en: 'Equations' } },
  { id: 'expr', sign: '( )', name: { ru: 'Порядок действий', en: 'Order of operations' } },
  { id: 'geo', sign: '▭', name: { ru: 'Геометрия', en: 'Geometry' } },
  { id: 'neg', sign: '−', name: { ru: 'Отрицательные числа', en: 'Negative numbers' } },
];

// Ids are stable: best scores are saved under them.
export const TOPICS = [
  ...ARITH_TOPICS, ...FRACTION_TOPICS, ...SIMPLIFY_TOPICS, ...EQUATION_TOPICS, ...EXPRESSION_TOPICS,
  ...GEOMETRY_TOPICS, ...NEGATIVE_TOPICS, ...POWER_TOPICS,
];

// GROUPS and TOPICS are the maths every world lists; a page lists these only when its meta.groups names them.
const ALL_GROUPS = [...GROUPS, ASTRO_GROUP];
const ALL_TOPICS = [...TOPICS, ...ASTRO_TOPICS];

/** The groups of a page's menu: the named ones in that order, or the maths groups. */
export const menuGroups = (ids) => (ids ? ids.map((id) => ALL_GROUPS.find((group) => group.id === id)) : GROUPS);

export const topicsIn = (groupId) => ALL_TOPICS.filter((topic) => topic.group === groupId);

export function topicById(id) {
  return ALL_TOPICS.find((topic) => topic.id === id) ?? tableTopic(id) ?? TOPICS[0];
}

// Never gives the same example twice in a row ('?/?' pictures differ only in their answer).
// index counts the examples of the round, for topics that go in order (learning a table).
export function makeProblem(topicId, previous, index = 0) {
  const topic = topicById(topicId);
  let next;
  do {
    next = { topic: topic.id, ...topic.make(index) };
  } while (previous && next.text === previous.text && next.full === previous.full);
  return next;
}

// A whole number may start with '−' or '-'; only signed answers accept it.
const WHOLE_INPUT = /^([−-]?)(\d+)$/;
const FRACTION_INPUT = /^(\d+)\/(\d+)$/;

function parseInput(input) {
  const text = String(input).replace(/\s+/g, '');
  const whole = WHOLE_INPUT.exec(text);
  if (whole) {
    const negative = Boolean(whole[1]);
    return { n: negative ? -Number(whole[2]) : Number(whole[2]), d: 1, whole: true, negative };
  }
  const match = FRACTION_INPUT.exec(text);
  return match ? { n: Number(match[1]), d: Number(match[2]), whole: false, negative: false } : null;
}

const sameValue = (value, answer) => value.n * answer.d === answer.n * value.d;

/**
 * Number answers must match exactly; fractions match by value (6/8 for 3/4, 1 for 4/4),
 * except a `lowest` answer, which only counts fully reduced.
 */
export function checkAnswer(problem, input) {
  const value = parseInput(input);
  const { answer } = problem;
  if (!value || value.d === 0 || (value.negative && !answer.signed)) return false;
  if (answer.kind === 'number') return value.whole && value.n === answer.value;
  if (answer.lowest) return value.n === answer.n && value.d === answer.d;
  return sameValue(value, answer);
}

/** The right value for a `lowest` answer that can still be reduced (6/9 for 2/3): not a miss. */
export function canSimplifyMore(problem, input) {
  const value = parseInput(input);
  const { answer } = problem;
  return Boolean(answer.lowest && value && value.d !== 0 && sameValue(value, answer)) && !checkAnswer(problem, input);
}
