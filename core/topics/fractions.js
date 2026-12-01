// Fractions shown as a pizza, cog or shell (or a strip) cut into equal slices.
import {
  PLUS, MINUS, TIMES, DIVIDE, rand, coin, num, op, eq, unknown, frac,
  replace, solved, step, problem, numberAnswer, fractionAnswer,
} from './kit.js';
import { count, share, fraction, whole, randomShape } from './viz-spec.js';

const MAX_D = 10;
const MAX_SMALL_D = 5;
const MAX_CUT_D = 12;
const MAX_OF_TOTAL = 50;

const READ_PROMPT = { ru: 'Какая часть закрашена?', en: 'What part is coloured?' };
const EQUAL_PROMPT = { ru: 'Найди числитель', en: 'Find the top number' };
const SAME_SIZE = {
  ru: 'Знаменатели одинаковые — части одного размера.',
  en: 'The bottoms are the same, so the pieces are the same size.',
};

function topsSay(n1, sign, n2, n, d) {
  const verb = sign === PLUS ? { ru: 'Складываем', en: 'Add' } : { ru: 'Вычитаем', en: 'Take away' };
  return {
    ru: `${verb.ru} числители: ${n1} ${sign} ${n2} = ${n}, знаменатель ${d} не меняется.`,
    en: `${verb.en} the tops: ${n1} ${sign} ${n2} = ${n}; the bottom stays ${d}.`,
  };
}

// A sum that fills a whole (7/7) ends with one more line: 7/7 = 1.
function wholeSteps(tokens, n, d) {
  if (n !== d) return [];
  const line = [...tokens, { id: 'eq2', text: '=', role: 'eq' }, num('w', 1)];
  return [step(line, {
    ru: `${d}/${d} = 1: все части вместе — одно целое.`,
    en: `${d}/${d} = 1: all the pieces together make one whole.`,
  }, { focus: ['w'] })];
}

// A smaller denominator and how many times it fits into the bigger one (2 → 8 is k = 4).
function cut() {
  const d = rand(2, MAX_SMALL_D);
  const k = rand(2, Math.floor(MAX_CUT_D / d));
  return { d, k, big: d * k };
}

function read() {
  const d = rand(2, MAX_D);
  const n = rand(1, d - 1);
  const asked = [frac('f0', '?', '?')];
  const bottom = replace(asked, ['f0'], [frac('f1', '?', d)]);
  const done = replace(bottom.tokens, ['f1'], [frac('f2', n, d)]);
  return problem({
    prompt: READ_PROMPT,
    tokens: asked,
    answer: fractionAnswer(n, d),
    viz: fraction(randomShape(), whole(d, [n, 'a'])),
    steps: [
      step(asked, { ru: 'Сосчитаем все части, потом закрашенные.', en: 'Count all the pieces, then the coloured ones.' }),
      step(bottom.tokens, { ru: `Знаменатель ${d}: столько всего равных частей.`, en: `The bottom is ${d}: that many equal pieces in all.` }, {
        focus: ['f1'],
        into: bottom.into,
      }),
      step(done.tokens, { ru: `Числитель ${n}: столько частей закрашено.`, en: `The top is ${n}: that many are coloured.` }, {
        focus: ['f2'],
        into: done.into,
      }),
    ],
  });
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// n/d of a number: split it into d equal parts, then take n of them. n/d is always in lowest terms.
function partOf() {
  const d = rand(2, MAX_D);
  let n;
  do {
    n = rand(1, d - 1);
  } while (gcd(n, d) !== 1);
  const unit = rand(1, Math.floor(MAX_OF_TOTAL / d));
  const total = d * unit;
  const value = n * unit;
  const shown = [frac('f', n, d), op('o1', TIMES), num('t', total), eq(), unknown()];
  const onePart = [num('t', total), op('o2', DIVIDE), num('dd', d), eq(), num('u', unit)];
  const steps = [
    step(shown, { ru: `Делим ${total} на ${d} поровну.`, en: `Share ${total} equally into ${d}.` }, { focus: ['t'] }),
    step(onePart, { ru: `Одна часть: ${total} : ${d} = ${unit}.`, en: `One part: ${total} : ${d} = ${unit}.` }, {
      focus: ['u'],
      into: { f: 'dd', q: 'u' },
      viz: share(total, d, 0),
    }),
  ];
  if (n > 1) {
    const taken = [num('u2', unit), op('o3', TIMES), num('nn', n), eq(), num('r', value)];
    const groups = Array.from({ length: n }, () => [unit, 'good']);
    steps.push(step(taken, { ru: `Числитель ${n}: ${unit} × ${n} = ${value}.`, en: `The top is ${n}: ${unit} × ${n} = ${value}.` }, {
      focus: ['r'],
      into: { u: 'u2' },
      viz: count(...groups),
    }));
  }
  return problem({
    prompt: { ru: `Сколько будет ${n}/${d} от ${total}?`, en: `What is ${n}/${d} of ${total}?` },
    tokens: shown,
    answer: numberAnswer(value),
    viz: share(total, d),
    steps,
  });
}

// 1/2 = ?/8: cut every slice into k, so the top grows k times too.
function equal() {
  const { d, k, big } = cut();
  const n = rand(1, d - 1);
  const shape = randomShape();
  const shown = [frac('f1', n, d), eq(), frac('f2', '?', big)];
  const done = replace(shown, ['f2'], [frac('f3', n * k, big)]);
  return problem({
    prompt: EQUAL_PROMPT,
    tokens: shown,
    answer: numberAnswer(n * k),
    viz: fraction(shape, whole(d, [n, 'a'])),
    steps: [
      step(shown, { ru: `Сравним знаменатели: ${d} и ${big}.`, en: `Compare the bottoms: ${d} and ${big}.` }, { focus: ['f1', 'f2'] }),
      step(shown, { ru: `Режем каждую часть на ${k}: ${d} × ${k} = ${big}.`, en: `Cut each piece into ${k}: ${d} × ${k} = ${big}.` }, {
        viz: fraction(shape, whole(big, [n * k, 'a'])),
      }),
      step(done.tokens, { ru: `Числитель тоже умножаем на ${k}: ${n} × ${k} = ${n * k}.`, en: `Multiply the top by ${k} too: ${n} × ${k} = ${n * k}.` }, {
        focus: ['f3'],
        into: done.into,
      }),
    ],
  });
}

function sameBottom(n1, sign, n2, d) {
  const n = sign === PLUS ? n1 + n2 : n1 - n2;
  const shape = randomShape();
  const shown = [frac('f1', n1, d), op('o1', sign), frac('f2', n2, d), eq(), unknown()];
  const answer = fractionAnswer(n, d);
  const done = solved(shown, answer);
  const adding = sign === PLUS;
  return problem({
    tokens: shown,
    answer,
    // Taking away: the slices that will go are blue, as in the counting pictures.
    viz: adding ? fraction(shape, whole(d, [n1, 'a']), whole(d, [n2, 'b'])) : fraction(shape, whole(d, [n, 'a'], [n2, 'b'])),
    steps: [
      step(shown, SAME_SIZE, { focus: ['f1', 'f2'] }),
      step(done.tokens, topsSay(n1, sign, n2, n, d), {
        focus: ['r'],
        into: done.into,
        viz: fraction(shape, adding ? whole(d, [n1, 'a'], [n2, 'b']) : whole(d, [n, 'a'], [n2, 'dim'])),
      }),
      ...wholeSteps(done.tokens, n, d),
    ],
  });
}

function add() {
  const d = rand(2, MAX_D);
  const n1 = rand(1, d - 1);
  return sameBottom(n1, PLUS, rand(1, d - n1), d);
}

function sub() {
  const d = rand(2, MAX_D);
  const n1 = rand(2, d);
  return sameBottom(n1, MINUS, rand(1, n1 - 1), d);
}

// 1/2 + 1/4: re-slice the bigger pieces so both fractions count the same pieces.
function addDifferent() {
  const { d, k, big } = cut();
  const n1 = rand(1, d - 1);
  const n2 = rand(1, big - n1 * k);
  const smallFirst = coin();
  const ordered = (small, large) => (smallFirst ? [small, large] : [large, small]);
  const shape = randomShape();
  const [first, second] = ordered(frac('f1', n1, d), frac('f2', n2, big));
  const shown = [first, op('o1', PLUS), second, eq(), unknown()];
  const resliced = replace(shown, ['f1'], [frac('g1', n1 * k, big)]);
  const answer = fractionAnswer(n1 * k + n2, big);
  const done = solved(resliced.tokens, answer);
  const [left, right] = ordered([n1 * k, 'a'], [n2, 'b']);
  return problem({
    tokens: shown,
    answer,
    viz: fraction(shape, ...ordered(whole(d, [n1, 'a']), whole(big, [n2, 'b']))),
    steps: [
      step(shown, { ru: `Знаменатели разные: приведём обе дроби к знаменателю ${big}.`, en: `Different bottoms: make both of them ${big}.` }, {
        focus: ['f1', 'f2'],
      }),
      step(resliced.tokens, { ru: `Режем каждую часть на ${k}: ${n1}/${d} = ${n1 * k}/${big}.`, en: `Cut each piece into ${k}: ${n1}/${d} = ${n1 * k}/${big}.` }, {
        focus: ['g1'],
        into: resliced.into,
        viz: fraction(shape, ...ordered(whole(big, [n1 * k, 'a']), whole(big, [n2, 'b']))),
      }),
      step(done.tokens, topsSay(left[0], PLUS, right[0], answer.n, big), {
        focus: ['r'],
        into: done.into,
        viz: fraction(shape, whole(big, left, right)),
      }),
      ...wholeSteps(done.tokens, answer.n, big),
    ],
  });
}

export const FRACTION_TOPICS = [
  { id: 'frac-read', group: 'frac', sign: '½', name: { ru: 'Какая часть?', en: 'Which part?' }, make: read },
  { id: 'frac-of', group: 'frac', sign: '½', name: { ru: 'Часть от числа', en: 'Part of a number' }, make: partOf },
  { id: 'frac-equal', group: 'frac', sign: '½', name: { ru: 'Равные дроби', en: 'Equal fractions' }, make: equal },
  { id: 'frac-add', group: 'frac', sign: '+', name: { ru: 'Сложение дробей', en: 'Adding fractions' }, make: add },
  { id: 'frac-sub', group: 'frac', sign: '−', name: { ru: 'Вычитание дробей', en: 'Taking away fractions' }, make: sub },
  { id: 'frac-add-diff', group: 'frac', sign: '+', name: { ru: 'Разные знаменатели', en: 'Different bottoms' }, make: addDifferent },
];
