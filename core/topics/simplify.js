// Reducing fractions: divide top and bottom by a common divisor until nothing divides both.
// Slices that make one bigger piece join up while the numbers are small enough to draw.
import {
  rand, eq, unknown, frac, dividedFrac, replace, step, problem, numberAnswer, fractionAnswer, gcd, coprimeBelow,
} from './kit.js';
import { fraction, whole, randomShape } from './viz-spec.js';
import { cut, MAX_CUT_D } from './fractions.js';

// Common divisors taken in two moves, as a kid would: 24/36 is halved first, 45/60 starts with 5.
const TWO_MOVES = { 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 12: [2, 6], 15: [5, 3] };
const MAX_DIVISOR = 12;
// 15 is only reached in two moves (45/60), each within the times table.
const BIG_DIVISORS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15];
const BIG = { maxD: 10, minTotal: MAX_CUT_D + 2, maxTotal: 100 };
// Bottoms of the reduced fraction in the divisor topic.
const GCD_MAX_D = 8;
const NO_PICTURE = { type: 'none' };

const SIMPLIFY_PROMPT = { ru: 'Сократи дробь', en: 'Simplify' };
const GCD_PROMPT = { ru: 'Самый большой общий делитель', en: 'Biggest common divisor' };

// The picture of n/d with the filled slices coloured in turns of `run`, so the pieces that join
// stand out; undefined when the slices would be too thin to read.
function slices(shape, n, d, run = n) {
  if (d > MAX_CUT_D) return undefined;
  const parts = Array.from({ length: n / run }, (_, i) => [run, i % 2 ? 'b' : 'a']);
  return fraction(shape, whole(d, ...parts));
}

// The divisions from n/d down to lowest terms: [{ n, d, by }], n/d being what gets divided.
function movesFor(n, d) {
  const common = gcd(n, d);
  let top = n;
  let bottom = d;
  return (TWO_MOVES[common] ?? [common]).map((by) => {
    const move = { n: top, d: bottom, by };
    top /= by;
    bottom /= by;
    return move;
  });
}

// How a kid can tell that both numbers divide.
function whyDivides({ n, d, by }) {
  if (by === 2) return { ru: `${n} и ${d} чётные`, en: `${n} and ${d} are both even` };
  if (by === 5) return { ru: `${n} и ${d} кончаются на 0 или 5`, en: `${n} and ${d} end in 0 or 5` };
  if (by === 10) return { ru: `${n} и ${d} кончаются на 0`, en: `${n} and ${d} both end in 0` };
  return { ru: `${n} и ${d} делятся на ${by}`, en: `${by} goes into both ${n} and ${d}` };
}

function divideSay(move, again) {
  const why = whyDivides(move);
  return again
    ? { ru: `Ещё не всё: ${why.ru}. Делим на ${move.by}.`, en: `Not done yet: ${why.en}. Divide by ${move.by}.` }
    : { ru: `${why.ru}: делим верх и низ на ${move.by}.`, en: `${why.en}: divide top and bottom by ${move.by}.` };
}

function resultSay({ n, d, by }, last) {
  const calc = `${n} : ${by} = ${n / by}, ${d} : ${by} = ${d / by}.`;
  if (!last) return { ru: calc, en: calc };
  return {
    ru: `${calc} Больше ничего не делит оба числа — готово!`,
    en: `${calc} Nothing else divides both: done!`,
  };
}

// The two steps of each move: show the division, then its result.
function moveSteps(shape, original, moves) {
  const left = [original, eq()];
  const asked = [...left, unknown()];
  return moves.flatMap((move, i) => {
    const { n, d, by } = move;
    const divided = dividedFrac('r', n, d, by);
    const dividing = i === 0 ? replace(asked, ['q'], [divided]) : { tokens: [...left, divided] };
    return [
      step(dividing.tokens, divideSay(move, i > 0), { focus: ['r'], into: dividing.into, viz: slices(shape, n, d, by) }),
      step([...left, frac('r', n / by, d / by)], resultSay(move, i === moves.length - 1), {
        focus: ['r'],
        viz: slices(shape, n / by, d / by, d <= MAX_CUT_D ? 1 : n / by),
      }),
    ];
  });
}

function reduceProblem(n, d) {
  const shape = randomShape();
  const common = gcd(n, d);
  const original = frac('f', n, d);
  const shown = [original, eq(), unknown()];
  return problem({
    prompt: SIMPLIFY_PROMPT,
    tokens: shown,
    // Only lowest terms count (see checkAnswer).
    answer: { ...fractionAnswer(n / common, d / common), lowest: true },
    viz: slices(shape, n, d) ?? NO_PICTURE,
    steps: [
      step(shown, { ru: `Ищем число, на которое делятся и ${n}, и ${d}.`, en: `Find a number that divides both ${n} and ${d}.` }, { focus: ['f'] }),
      ...moveSteps(shape, original, movesFor(n, d)),
    ],
  });
}

// Up to 12 slices, so the pieces can be seen joining: 4/6 → 2/3.
function simplify() {
  const { d, k } = cut();
  return reduceProblem(coprimeBelow(d) * k, d * k);
}

// 24/36, 45/60: too many slices to draw until the numbers get small.
function simplifyBig() {
  let d;
  let common;
  do {
    d = rand(2, BIG.maxD);
    common = BIG_DIVISORS[rand(0, BIG_DIVISORS.length - 1)];
  } while (d * common < BIG.minTotal || d * common > BIG.maxTotal);
  return reduceProblem(coprimeBelow(d) * common, d * common);
}

function divisorSteps(shape, shown, n, d) {
  const common = gcd(n, d);
  const moves = movesFor(n, d);
  const lowest = frac('r', n / common, d / common);
  const together = [dividedFrac('f', n, d, common), eq(), lowest];
  const done = {
    ru: `Больше общих делителей нет: самое большое число — ${common}.`,
    en: `No common divisor is left: the biggest is ${common}.`,
  };
  const first = step(shown, { ru: `Ищем самое большое число, на которое делятся и ${n}, и ${d}.`, en: `Find the biggest number that divides both ${n} and ${d}.` }, {
    focus: ['f'],
  });
  const joined = slices(shape, n / common, d / common, d <= MAX_CUT_D ? 1 : n / common);
  if (moves.length === 1) {
    const why = whyDivides(moves[0]);
    return [
      first,
      step(shown, { ru: `${why.ru}: пробуем ${common}.`, en: `${why.en}: try ${common}.` }, { focus: ['f'], viz: slices(shape, n, d, common) }),
      step(together, done, { focus: ['f'], viz: joined }),
    ];
  }
  const inMoves = moves.map((move, i) => step(
    [dividedFrac('f', move.n, move.d, move.by), eq(), frac('r', move.n / move.by, move.d / move.by)],
    divideSay(move, i > 0),
    { focus: ['f', 'r'], viz: slices(shape, move.n / move.by, move.d / move.by, d <= MAX_CUT_D ? 1 : move.n / move.by) },
  ));
  const product = moves.map((move) => move.by).join(' × ');
  return [
    first,
    ...inMoves,
    step(together, {
      ru: `Всего поделили на ${product} = ${common}. ${done.ru}`,
      en: `Altogether we divided by ${product} = ${common}. ${done.en}`,
    }, { focus: ['f'] }),
  ];
}

// "На что сократить?": the answer is the greatest common divisor, 12/18 → 6.
function divisor() {
  let d;
  let common;
  do {
    d = rand(2, GCD_MAX_D);
    common = rand(2, MAX_DIVISOR);
  } while (d * common > BIG.maxTotal);
  const n = coprimeBelow(d) * common;
  const total = d * common;
  const shape = randomShape();
  const shown = [dividedFrac('f', n, total, '?')];
  return problem({
    prompt: GCD_PROMPT,
    tokens: shown,
    answer: { ...numberAnswer(common), divisor: true },
    full: `${common} → ${n}/${total} = ${n / common}/${d}`,
    viz: slices(shape, n, total) ?? NO_PICTURE,
    steps: divisorSteps(shape, shown, n, total),
  });
}

export const SIMPLIFY_TOPICS = [
  { id: 'frac-simplify', group: 'frac', sign: '⅔', name: { ru: 'Сократи дробь', en: 'Simplify' }, make: simplify },
  { id: 'frac-simplify-big', group: 'frac', sign: '¾', name: { ru: 'Сократи большие', en: 'Big simplify' }, make: simplifyBig },
  { id: 'frac-gcd', group: 'frac', sign: ':', name: { ru: 'На что сократить?', en: 'Biggest common divisor' }, make: divisor },
];
