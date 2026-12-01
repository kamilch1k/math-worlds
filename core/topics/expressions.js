// Order of operations: × and : before + and −, brackets before everything.
import {
  PLUS, MINUS, TIMES, DIVIDE, rand, pick, apply, num, op, eq, unknown, paren,
  replace, solved, sideOf, lineText, step, calcSay, problem, numberAnswer,
} from './kit.js';
import { count, take, factViz } from './viz-spec.js';

const TABLE_MIN = 2;
const TABLE_MAX = 9;
const MAX_ADDEND = 20;
const MAX_INNER = 10;
// The second action's picture may not need more counters than a picture can hold.
const MAX_OBJECTS = 100;

const ACTION = {
  [PLUS]: { ru: 'сложение', en: 'add' },
  [MINUS]: { ru: 'вычитание', en: 'subtract' },
  [TIMES]: { ru: 'умножение', en: 'multiply' },
  [DIVIDE]: { ru: 'деление', en: 'divide' },
};
const BRACKETS_FIRST = { ru: 'Сначала действие в скобках.', en: 'Brackets first.' };

// shown → the first action becomes one number (the picture moves on to the second action) → the answer.
function twoActions({ shown, group, intro, viz }) {
  const inner = shown.filter((t) => group.includes(t.id) && t.role !== 'paren');
  const [x, sign, y] = inner.map((t) => t.text);
  const p = apply(sign, Number(x), Number(y));
  const mid = replace(shown, group, [num('p', p)]);
  const rest = sideOf(mid.tokens, true);
  const [first, second, third] = rest.map((t) => (t.role === 'op' ? t.text : Number(t.text)));
  const r = apply(second, first, third);
  const answer = numberAnswer(r);
  const done = solved(mid.tokens, answer);
  return problem({
    tokens: shown,
    answer,
    viz,
    steps: [
      step(shown, intro, { focus: group }),
      step(mid.tokens, calcSay(lineText(inner), p), { focus: ['p'], into: mid.into, viz: factViz(first, second, third) }),
      step(done.tokens, calcSay(lineText(rest), r), { focus: ['r'], into: done.into }),
    ],
  });
}

// Each form is [a, first sign, b, second sign, c] with the ×/: pair at index 0 or 1.
const ORDER_FORMS = [
  () => {
    const b = rand(TABLE_MIN, TABLE_MAX);
    const c = rand(TABLE_MIN, TABLE_MAX);
    return [rand(1, Math.min(MAX_ADDEND, MAX_OBJECTS - b * c)), PLUS, b, TIMES, c];
  },
  () => {
    const a = rand(TABLE_MIN, TABLE_MAX);
    const b = rand(TABLE_MIN, TABLE_MAX);
    return [a, TIMES, b, MINUS, rand(1, Math.min(MAX_ADDEND, a * b - 1))];
  },
  () => {
    const c = rand(TABLE_MIN, TABLE_MAX);
    const q = rand(TABLE_MIN, TABLE_MAX);
    return [q + rand(1, MAX_ADDEND), MINUS, c * q, DIVIDE, c];
  },
];

function order() {
  const [a, s1, b, s2, c] = pick(ORDER_FORMS)();
  const firstPair = s1 === TIMES || s1 === DIVIDE;
  const [hi, lo] = firstPair ? [s1, s2] : [s2, s1];
  const [x, y] = firstPair ? [a, b] : [b, c];
  return twoActions({
    shown: [num('a', a), op('o1', s1), num('b', b), op('o2', s2), num('c', c), eq(), unknown()],
    group: firstPair ? ['a', 'o1', 'b'] : ['b', 'o2', 'c'],
    intro: {
      ru: `Сначала ${ACTION[hi].ru}, потом ${ACTION[lo].ru}.`,
      en: `First ${ACTION[hi].en}, then ${ACTION[lo].en}.`,
    },
    viz: factViz(x, hi, y),
  });
}

const GROUP_IDS = ['p1', 'a', 'o1', 'b', 'p2'];

const bracketed = (a, sign, b) => [paren('p1', '('), num('a', a), op('o1', sign), num('b', b), paren('p2', ')')];

// (a + b) × c
function sumTimes() {
  const a = rand(1, MAX_INNER - 1);
  const b = rand(1, MAX_INNER - a);
  const c = rand(TABLE_MIN, TABLE_MAX);
  return twoActions({
    shown: [...bracketed(a, PLUS, b), op('o2', TIMES), num('c', c), eq(), unknown()],
    group: GROUP_IDS,
    intro: BRACKETS_FIRST,
    viz: count([a, 'a'], [b, 'b']),
  });
}

// c × (a − b)
function timesDifference() {
  const c = rand(TABLE_MIN, TABLE_MAX);
  const b = rand(1, MAX_INNER);
  const a = b + rand(TABLE_MIN, MAX_INNER);
  return twoActions({
    shown: [num('c', c), op('o2', TIMES), ...bracketed(a, MINUS, b), eq(), unknown()],
    group: GROUP_IDS,
    intro: BRACKETS_FIRST,
    viz: take(a, b),
  });
}

export const EXPRESSION_TOPICS = [
  { id: 'order', group: 'expr', sign: '×', name: { ru: 'Сначала × и :', en: '× and ÷ first' }, make: order },
  { id: 'brackets', group: 'expr', sign: '( )', name: { ru: 'Скобки', en: 'Brackets' }, make: () => pick([sumTimes, timesDifference])() },
];
