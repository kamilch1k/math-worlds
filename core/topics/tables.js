// Times tables one number at a time, as in Math Rush: learn (in order, no clock) and practice (the usual rush).
// Their ids carry the numbers: 'learn-6', 'table-2-3-7'.
import { TIMES, PLUS, rand, pick, coin, num, op, eq, unknown, replace, solved, step, calcSay, problem, numberAnswer } from './kit.js';
import { array } from './viz-spec.js';

export const TABLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MAX_FACTOR = 10;
// Learning goes through the table in order once, then once more in random order.
export const LEARN_TASKS = MAX_FACTOR * 2;
const LEARN_ID = /^learn-(\d+)$/;
const PRACTICE_ID = /^table-(\d+(?:-\d+)*)$/;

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
  const times = { ru: `${shown[0].text} × ${shown[2].text} — это ${k} ${timesWord(k)} по ${n}.`, en: `${shown[0].text} × ${shown[2].text} is ${k} groups of ${n}.` };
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

function practiceTopic(numbers) {
  return {
    id: `table-${numbers.join('-')}`,
    group: 'muldiv',
    sign: '×',
    name: { ru: `Таблица на ${numbers.join(', ')}`, en: `Times tables: ${numbers.join(', ')}` },
    make: () => tableFact(pick(numbers), rand(1, MAX_FACTOR), coin()),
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
  return numbers.every(isTableNumber) ? practiceTopic(numbers) : null;
}
