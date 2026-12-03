// Times tables one number at a time, as in Math Rush: learn (in order, no clock) and practice (the usual rush).
// Their ids carry the numbers and the question type: 'learn-6', 'table-2-3-7', 'table-2-3-divide'.
import { TIMES, PLUS, DIVIDE, rand, pick, coin, num, op, eq, unknown, replace, solved, step, calcSay, problem, numberAnswer } from './kit.js';
import { array, share } from './viz-spec.js';

export const TABLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// 3 × 4 = ?, 3 × ? = 12, 12 : 3 = ?, or all three. 'product' has no suffix in ids, so its old records count.
export const QUESTION_KINDS = ['product', 'missing', 'divide', 'mix'];
const SINGLE_KINDS = ['product', 'missing', 'divide'];
const KIND_NAMES = {
  missing: { ru: 'пропущенный множитель', en: 'missing factor' },
  divide: { ru: 'деление', en: 'dividing' },
  mix: { ru: 'вперемешку', en: 'mixed' },
};
const MAX_FACTOR = 10;
// Learning goes through the table in order once, then once more in random order.
export const LEARN_TASKS = MAX_FACTOR * 2;
const LEARN_ID = /^learn-(\d+)$/;
const PRACTICE_ID = /^table-(\d+(?:-\d+)*)(?:-(missing|divide|mix))?$/;

const factLine = (a, b) => [num('a', a), op('o1', TIMES), num('b', b), eq(), unknown()];

// 1 раз, 2–4 раза, 5–10 раз.
const timesWord = (k) => (k >= 2 && k <= 4 ? 'раза' : 'раз');

// The second pass of learning goes through the table again in a fresh random order.
let secondPass = [];

function shuffledFactors() {
  const order = Array.from({ length: MAX_FACTOR }, (_, i) => i + 1);
  for (let i = order.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function learnFactor(index) {
  if (index < MAX_FACTOR) return index + 1;
  if (index === MAX_FACTOR || !secondPass.length) secondPass = shuffledFactors();
  return secondPass[(index - MAX_FACTOR) % MAX_FACTOR];
}

// n × k is n × (k − 1) and one more group of n: the way the table is built row by row.
function tableSteps(shown, n, k) {
  const answer = numberAnswer(n * k);
  const times = { ru: `${shown[0].text} × ${shown[2].text} — это ${k} ${timesWord(k)} по ${n}.`, en: `${shown[0].text} × ${shown[2].text} is ${k} ${k === 1 ? 'group' : 'groups'} of ${n}.` };
  if (k === 1) {
    const done = solved(shown, answer);
    return [
      step(shown, times, { focus: ['a', 'b'] }),
      step(done.tokens, calcSay(`${n} × 1`, n), { focus: ['r'], into: done.into }),
    ];
  }
  const before = n * (k - 1);
  const grown = replace(shown, ['a', 'o1', 'b'], [num('p', before), op('o2', PLUS), num('n', n)]);
  const done = solved(grown.tokens, answer);
  return [
    step(shown, times, { focus: ['a', 'b'], viz: array(k, n) }),
    step(grown.tokens, { ru: `${n} × ${k - 1} = ${before}, и ещё одна группа по ${n}.`, en: `${n} × ${k - 1} = ${before}, plus one more group of ${n}.` }, {
      focus: ['n'],
      into: grown.into,
      viz: array(k - 1, n),
    }),
    step(done.tokens, calcSay(`${before} + ${n}`, n * k), { focus: ['r'], into: done.into, viz: array(k, n) }),
  ];
}

// One fact of table n; swapped shows k × n, so both orders get practised.
function tableFact(n, k, swapped) {
  const shown = swapped ? factLine(k, n) : factLine(n, k);
  return problem({ tokens: shown, answer: numberAnswer(n * k), viz: array(k, n), steps: tableSteps(shown, n, k) });
}

/** The plain problem for n × k, as the fill-in sheet hands it to the world. */
export const tableProblem = (n, k) => tableFact(n, k, false);

// n × ? = p: the missing factor is the product divided by the known one.
function missingFact(n, k) {
  const p = n * k;
  const shown = [num('a', n), op('o1', TIMES), unknown(), eq(), num('c', p)];
  // 'a' keeps its id and gains the division sign, so it flips at the top of its arc over '='.
  const moved = [unknown(), eq(), num('c', p), num('a', n, DIVIDE)];
  const done = replace(moved, ['c', 'a'], [num('r', k)]);
  return problem({
    tokens: shown,
    answer: numberAnswer(k),
    viz: share(p, n),
    steps: [
      step(shown, { ru: `Сколько раз взять ${n}, чтобы получить ${p}?`, en: `How many ${n}s make ${p}?` }, { focus: ['q'] }),
      step(moved, { ru: 'Неизвестный множитель: произведение делим на известный.', en: 'A missing factor: divide the product by the other one.' }, { focus: ['a'] }),
      step(done.tokens, calcSay(`${p} : ${n}`, k), { focus: ['r'], into: done.into, viz: share(p, n, 0) }),
    ],
  });
}

// p : n is read off the table: which number times n gives p?
function divideFact(n, k) {
  const p = n * k;
  const shown = [num('a', p), op('o1', DIVIDE), num('b', n), eq(), unknown()];
  const asTimes = [num('b', n), op('o2', TIMES), unknown(), eq(), num('a', p)];
  const done = solved(asTimes, numberAnswer(k));
  return problem({
    tokens: shown,
    answer: numberAnswer(k),
    viz: share(p, n),
    steps: [
      step(shown, { ru: `Делим ${p} на ${n}.`, en: `Divide ${p} by ${n}.` }, { focus: ['b'] }),
      step(asTimes, { ru: `Вспомним таблицу: ${n} умножить на сколько будет ${p}?`, en: `Think of the table: ${n} times what is ${p}?` }, { focus: ['q'] }),
      step(done.tokens, { ru: `${n} × ${k} = ${p}, значит ${p} : ${n} = ${k}.`, en: `${n} × ${k} = ${p}, so ${p} : ${n} = ${k}.` }, {
        focus: ['r'],
        into: done.into,
        viz: share(p, n, 0),
      }),
    ],
  });
}

const FACTS = { product: (n, k) => tableFact(n, k, coin()), missing: missingFact, divide: divideFact };

function learnTopic(n) {
  return {
    id: `learn-${n}`,
    group: 'muldiv',
    sign: '×',
    name: { ru: `Учим таблицу на ${n}`, en: `Learn the ${n} times table` },
    tasks: LEARN_TASKS,
    make: (index) => tableFact(n, learnFactor(index), false),
  };
}

export const practiceId = (numbers, kind) => `table-${numbers.join('-')}${kind === 'product' ? '' : `-${kind}`}`;

function practiceTopic(numbers, kind) {
  const suffix = (lang) => (KIND_NAMES[kind] ? `, ${KIND_NAMES[kind][lang]}` : '');
  return {
    id: practiceId(numbers, kind),
    group: 'muldiv',
    sign: '×',
    name: { ru: `Таблица на ${numbers.join(', ')}${suffix('ru')}`, en: `Times tables: ${numbers.join(', ')}${suffix('en')}` },
    make: () => FACTS[kind === 'mix' ? pick(SINGLE_KINDS) : kind](pick(numbers), rand(1, MAX_FACTOR)),
  };
}

const isTableNumber = (n) => TABLE_NUMBERS.includes(n);

/** The topic for a learn-/table- id, or null when the id is not one of them. */
export function tableTopic(id) {
  const learn = LEARN_ID.exec(id);
  if (learn && isTableNumber(Number(learn[1]))) return learnTopic(Number(learn[1]));
  const practice = PRACTICE_ID.exec(id);
  if (!practice) return null;
  const numbers = practice[1].split('-').map(Number);
  return numbers.every(isTableNumber) ? practiceTopic(numbers, practice[2] ?? 'product') : null;
}
