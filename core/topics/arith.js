// Adding, taking away, times tables and dividing: the first ten topics (their ids hold best scores).
import {
  PLUS, MINUS, TIMES, DIVIDE, rand, pick, apply, num, op, eq, unknown,
  replace, solved, step, calcSay, moveSay, problem, numberAnswer,
} from './kit.js';
import { count, take, factViz, balance, pan } from './viz-spec.js';

const TEN = 10;
const SMALL_MAX = 10;
const BIG_MAX = 100;
const TABLE_MIN = 2;
const TABLE_MAX = 9;

const TENS_FIRST = { ru: 'Сначала десятки, потом единицы.', en: 'Tens first, then ones.' };
const MISSING_PROMPT = { ru: 'Какое число пропущено?', en: 'Which number is missing?' };
const MISSING_INTRO = {
  ru: 'Неизвестное слагаемое: из суммы вычитаем известное слагаемое.',
  en: 'A missing part: take the known part away from the total.',
};

const factLine = (a, sign, b) => [num('a', a), op('o1', sign), num('b', b), eq(), unknown()];

function fact(a, sign, b, steps = null) {
  return problem({
    tokens: factLine(a, sign, b),
    answer: numberAnswer(apply(sign, a, b)),
    viz: factViz(a, sign, b),
    steps,
  });
}

// a ± b = a ± p ± q = m ± q = r: crossing a ten ("переход через десяток") or tens then ones.
function splitSteps(a, sign, b, p, intro) {
  const q = b - p;
  const m = apply(sign, a, p);
  const r = apply(sign, m, q);
  const shown = factLine(a, sign, b);
  const split = replace(shown, ['b'], [num('b1', p), op('o2', sign), num('b2', q)]);
  const merged = replace(split.tokens, ['a', 'o1', 'b1'], [num('m', m)]);
  const done = solved(merged.tokens, numberAnswer(r));
  const adding = sign === PLUS;
  return [
    step(shown, intro, { focus: ['a'] }),
    step(split.tokens, { ru: `Разложим ${b} на ${p} и ${q}.`, en: `Split ${b} into ${p} and ${q}.` }, {
      focus: ['b1', 'b2'],
      into: split.into,
      viz: adding ? count([a, 'a'], [p, 'b'], [q, 'b']) : take(a, p),
    }),
    step(merged.tokens, calcSay(`${a} ${sign} ${p}`, m), {
      focus: ['m'],
      into: merged.into,
      viz: adding ? count([m, 'good'], [q, 'b']) : take(m, q),
    }),
    step(done.tokens, calcSay(`${m} ${sign} ${q}`, r), {
      focus: ['r'],
      into: done.into,
      viz: count([r, 'good']),
    }),
  ];
}

// Which method explains this sum, if any: tens then ones, or getting to the next round ten.
function placeSteps(a, sign, b) {
  if (b > TEN && b % TEN && a >= TEN) return splitSteps(a, sign, b, b - (b % TEN), TENS_FIRST);
  const ones = a % TEN;
  const toTen = sign === PLUS ? TEN - ones : ones;
  if (b >= TEN || !ones || b <= toTen) return null;
  const ten = apply(sign, a, toTen);
  return splitSteps(a, sign, b, toTen, { ru: `Сначала дойдём до ${ten}.`, en: `First get to ${ten}.` });
}

const explained = (a, sign, b) => fact(a, sign, b, placeSteps(a, sign, b));

function addWithin(max, withSteps) {
  const a = rand(0, max);
  const b = rand(0, max - a);
  return withSteps ? explained(a, PLUS, b) : fact(a, PLUS, b);
}

function subWithin(max, withSteps) {
  const a = rand(1, max);
  const b = rand(0, a);
  return withSteps ? explained(a, MINUS, b) : fact(a, MINUS, b);
}

function addCrossTen() {
  const a = rand(2, 9);
  return explained(a, PLUS, rand(TEN + 1 - a, 9));
}

function subCrossTen() {
  const a = rand(TEN + 1, 18);
  return explained(a, MINUS, rand(a - 9, 9));
}

// a + ? = c, solved by moving a across '=': ? = c − a.
function missing() {
  const a = rand(1, SMALL_MAX);
  const x = rand(1, SMALL_MAX);
  const c = a + x;
  const shown = [num('a', a), op('o1', PLUS), unknown(), eq(), num('c', c)];
  // 'a' keeps its id and gains the minus, so it flips sign at the top of its arc over '='.
  const moved = [unknown(), eq(), num('c', c), num('a', a, MINUS)];
  const done = replace(moved, ['c', 'a'], [num('r', x)]);
  return problem({
    prompt: MISSING_PROMPT,
    tokens: shown,
    answer: numberAnswer(x),
    viz: balance(pan(1, a), pan(0, c)),
    steps: [
      step(shown, MISSING_INTRO, { focus: ['q'] }),
      step(moved, moveSay(a, PLUS, MINUS), { focus: ['a'], viz: balance(pan(1, 0), pan(0, x)) }),
      step(done.tokens, calcSay(`${c} − ${a}`, x), {
        focus: ['r'],
        into: done.into,
        viz: balance(pan(1, 0), pan(0, x), x),
      }),
    ],
  });
}

const times = () => fact(rand(TABLE_MIN, TABLE_MAX), TIMES, rand(TABLE_MIN, TABLE_MAX));

function divide() {
  const b = rand(TABLE_MIN, TABLE_MAX);
  return fact(b * rand(TABLE_MIN, TABLE_MAX), DIVIDE, b);
}

export const ARITH_TOPICS = [
  { id: 'add10', group: 'count', sign: '+', name: { ru: 'Сложение до 10', en: 'Adding to 10' }, make: () => addWithin(SMALL_MAX, false) },
  { id: 'sub10', group: 'count', sign: '−', name: { ru: 'Вычитание до 10', en: 'Taking away to 10' }, make: () => subWithin(SMALL_MAX, false) },
  { id: 'add20', group: 'count', sign: '+', name: { ru: 'Сложение через 10', en: 'Adding past 10' }, make: addCrossTen },
  { id: 'sub20', group: 'count', sign: '−', name: { ru: 'Вычитание через 10', en: 'Taking away past 10' }, make: subCrossTen },
  { id: 'add100', group: 'count', sign: '+', name: { ru: 'Сложение до 100', en: 'Adding to 100' }, make: () => addWithin(BIG_MAX, true) },
  { id: 'sub100', group: 'count', sign: '−', name: { ru: 'Вычитание до 100', en: 'Taking away to 100' }, make: () => subWithin(BIG_MAX, true) },
  { id: 'missing', group: 'count', sign: '?', name: { ru: 'Найди число', en: 'Missing number' }, make: missing },
  { id: 'times', group: 'muldiv', sign: '×', name: { ru: 'Умножение вперемешку', en: 'Times, mixed' }, make: times },
  { id: 'divide', group: 'muldiv', sign: '÷', name: { ru: 'Деление', en: 'Dividing' }, make: divide },
  { id: 'mix', group: 'muldiv', sign: '±', name: { ru: 'Всё вперемешку', en: 'Mixed' }, make: () => pick([addCrossTen, subCrossTen, times, divide])() },
];
