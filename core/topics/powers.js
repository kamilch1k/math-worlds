// Powers: squares, cubes, powers of 2 and 10, finding the power or the base, the zero and one rules,
// the multiply and divide rules, and sums with powers. aⁿ is written with superscript digits.
import {
  PLUS, MINUS, TIMES, DIVIDE, rand, pick, num, op, eq, unknown, step, problem, numberAnswer, solved, calcSay,
} from './kit.js';
import { array } from './viz-spec.js';

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const NO_PICTURE = { type: 'none' };
// Largest value a power question asks for, so every answer fits the number pad comfortably.
const MAX_VALUE = 1024;
const SQUARE_MAX = 12;
const CUBE_BASES = [2, 3, 4, 5, 6, 10];
const ROOT_SQUARE_MAX = 15;
// Above this power the multiplications are shown as one running list.
const LONG_POWER = 3;
// Squares this big or smaller are drawn as a square of things.
const PICTURE_MAX = 10;
const squareViz = (a) => (a <= PICTURE_MAX ? array(a, a) : NO_PICTURE);

const sup = (n) => String(n).split('').map((digit) => SUPERSCRIPT[digit]).join('');
const powText = (a, n) => `${a}${sup(n)}`;
const power = (id, a, n) => num(id, powText(a, n));
const caret = (id) => op(id, '^');

// Every base and power whose value is at most MAX_VALUE, from the square up.
const POWERS = [];
for (let a = 2; a <= 10; a += 1) {
  for (let n = 2; a ** n <= MAX_VALUE; n += 1) POWERS.push([a, n]);
}

// "3 раза" / "5 раз": Russian times-count for 2..10.
const ruTimes = (n) => (n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? 'раза' : 'раз');

function meaning(a, n) {
  return {
    ru: `${powText(a, n)} — это ${a}, умноженное само на себя: ${n} множителей.`,
    en: `${powText(a, n)} means ${n} lots of ${a} multiplied together.`,
  };
}

// The explanation of aⁿ: the product written out, then one multiplication at a time.
function multiplySteps(a, n, shown) {
  const product = Array.from({ length: n }, (_, i) => [num(`m${i}`, a), op(`x${i}`, TIMES)]).flat().slice(0, -1);
  const steps = [step(shown, meaning(a, n), { focus: ['p'] })];
  steps.push(step([...product, eq(), unknown()], { ru: `Записываем ${a} ${n} ${ruTimes(n)}.`, en: `Write ${a} down ${n} times.` }));
  // Long powers go in one line of running values, so the explanation stays short.
  if (n > LONG_POWER) {
    const chain = Array.from({ length: n }, (_, i) => a ** (i + 1)).join(', ');
    steps.push(step([num('v', a ** n), eq(), unknown()], { ru: `Умножаем на ${a} снова и снова: ${chain}.`, en: `Keep multiplying by ${a}: ${chain}.` }, { focus: ['v'] }));
    return steps;
  }
  let value = a;
  for (let i = 1; i < n; i += 1) {
    const next = value * a;
    const rest = Array.from({ length: n - i - 1 }, (_, k) => [op(`y${k}`, TIMES), num(`n${k}`, a)]).flat();
    steps.push(step([num(`v${i}`, next), ...rest, eq(), unknown()], {
      ru: `${value} × ${a} = ${next}.`,
      en: `${value} × ${a} = ${next}.`,
    }, { focus: [`v${i}`] }));
    value = next;
  }
  return steps;
}

function powerOf(a, n, viz = NO_PICTURE) {
  const shown = [power('p', a, n), eq(), unknown()];
  const answer = numberAnswer(a ** n);
  const done = solved(shown, answer);
  const steps = multiplySteps(a, n, shown);
  steps.push(step(done.tokens, { ru: `Значит, ${powText(a, n)} = ${a ** n}.`, en: `So ${powText(a, n)} = ${a ** n}.` }, {
    focus: ['r'],
    into: done.into,
  }));
  return problem({ tokens: shown, answer, viz, steps });
}

function square() {
  const a = rand(2, SQUARE_MAX);
  // A square number is a square of a by a: the worlds stand it up as a real square of things.
  return powerOf(a, 2, squareViz(a));
}

const cube = () => powerOf(pick(CUBE_BASES), 3);
const anyPower = () => powerOf(...pick(POWERS));
const twoOrTen = () => (Math.random() < 0.6 ? powerOf(2, rand(2, 10)) : powerOf(10, rand(2, 5)));

// 2^? = 32: count how many times the base goes in.
function findPower() {
  const [a, n] = pick(POWERS.filter(([base]) => [2, 3, 4, 5, 10].includes(base)));
  const value = a ** n;
  const shown = [num('b', a), caret('c'), unknown(), eq(), num('v', value)];
  const chain = Array.from({ length: n }, (_, i) => a ** (i + 1)).join(', ');
  return problem({
    prompt: { ru: 'В какой степени?', en: 'To what power?' },
    tokens: shown,
    answer: numberAnswer(n),
    viz: NO_PICTURE,
    steps: [
      step(shown, { ru: `Умножаем ${a} на ${a}, пока не получим ${value}.`, en: `Keep multiplying by ${a} until you reach ${value}.` }, { focus: ['v'] }),
      step(shown, { ru: `${chain}: это ${n} множителей.`, en: `${chain}: that is ${n} lots of ${a}.` }, { focus: ['q'] }),
      step(solved(shown, numberAnswer(n)).tokens, { ru: `${powText(a, n)} = ${value}.`, en: `${powText(a, n)} = ${value}.` }, { focus: ['r'] }),
    ],
  });
}

// ?² = 49 or ?³ = 27: which number, multiplied by itself, makes it.
function findBase() {
  const cubed = Math.random() < 0.35;
  const n = cubed ? 3 : 2;
  const a = cubed ? pick(CUBE_BASES) : rand(2, ROOT_SQUARE_MAX);
  const value = a ** n;
  const shown = [unknown(), caret('c'), num('e', n), eq(), num('v', value)];
  const hint = cubed
    ? { ru: `Ищем число, которое три раза умножили само на себя и получили ${value}.`, en: `Find the number that, times itself three times, makes ${value}.` }
    : { ru: `Ищем число, которое умножили само на себя и получили ${value}.`, en: `Find the number that, times itself, makes ${value}.` };
  const check = cubed ? `${a} × ${a} × ${a} = ${value}` : `${a} × ${a} = ${value}`;
  return problem({
    prompt: { ru: 'Найди число', en: 'Find the number' },
    tokens: shown,
    answer: numberAnswer(a),
    viz: cubed ? NO_PICTURE : squareViz(a),
    steps: [
      step(shown, hint, { focus: ['v'] }),
      step(solved(shown, numberAnswer(a)).tokens, { ru: `${check}.`, en: `${check}.` }, { focus: ['r'] }),
    ],
  });
}

// a⁰, a¹, 1ⁿ and 0ⁿ: the rules worth knowing by heart.
const SPECIAL = [
  () => {
    const a = rand(2, 99);
    return [a, 0, 1, { ru: 'Любое число (кроме нуля) в нулевой степени равно 1.', en: 'Any number (except 0) to the power 0 is 1.' }];
  },
  () => {
    const a = rand(2, 99);
    return [a, 1, a, { ru: 'В первой степени число остаётся самим собой.', en: 'To the power 1, a number stays itself.' }];
  },
  () => [1, rand(2, 9), 1, { ru: 'Сколько ни умножай 1 на 1, будет 1.', en: 'However many 1s you multiply, you get 1.' }],
  () => [0, rand(2, 9), 0, { ru: 'Если среди множителей есть 0, всё произведение равно 0.', en: 'Multiply by 0 even once and you get 0.' }],
];

function special() {
  const [a, n, value, rule] = pick(SPECIAL)();
  const shown = [power('p', a, n), eq(), unknown()];
  const answer = numberAnswer(value);
  return problem({
    tokens: shown,
    answer,
    viz: NO_PICTURE,
    steps: [step(shown, rule, { focus: ['p'] }), step(solved(shown, answer).tokens, rule, { focus: ['r'] })],
  });
}

// 2³ × 2⁴ = 2^?, 3⁵ : 3² = 3^?, (2³)² = 2^?: the answer is the new power.
const RULES = [
  (a, m, n) => ({
    left: [power('p1', a, m), op('o', TIMES), power('p2', a, n)],
    value: m + n,
    say: { ru: `При умножении показатели складываются: ${m} + ${n} = ${m + n}.`, en: `Multiplying adds the powers: ${m} + ${n} = ${m + n}.` },
  }),
  (a, m, n) => ({
    left: [power('p1', a, m + n), op('o', DIVIDE), power('p2', a, n)],
    value: m,
    say: { ru: `При делении показатели вычитаются: ${m + n} − ${n} = ${m}.`, en: `Dividing takes the powers away: ${m + n} − ${n} = ${m}.` },
  }),
  (a, m, n) => ({
    left: [num('p1', `(${powText(a, m)})${sup(n)}`)],
    value: m * n,
    say: { ru: `Степень в степени: показатели умножаются, ${m} × ${n} = ${m * n}.`, en: `A power of a power multiplies the powers: ${m} × ${n} = ${m * n}.` },
  }),
];

function rules() {
  const a = rand(2, 9);
  const { left, value, say } = pick(RULES)(a, rand(2, 6), rand(2, 4));
  const shown = [...left, eq(), num('b', a), caret('c'), unknown()];
  const answer = numberAnswer(value);
  return problem({
    prompt: { ru: 'Найди степень', en: 'Find the power' },
    tokens: shown,
    answer,
    viz: NO_PICTURE,
    steps: [
      step(shown, { ru: `Показатель — сколько раз ${a} стоит множителем.`, en: `The power counts how many ${a}s are multiplied.` }, { focus: ['p1'] }),
      step(solved(shown, answer).tokens, say, { focus: ['r'] }),
    ],
  });
}

// 3² + 4² = ?, 6² − 5² = ?, 2⁴ × 3 = ?: work out the powers first, then the rest.
function withPowers() {
  const kind = pick([PLUS, MINUS, TIMES]);
  let a = rand(2, 10);
  let b = rand(2, 10);
  if (kind === MINUS && a < b) [a, b] = [b, a];
  if (kind === MINUS && a === b) a += 1;
  const n = kind === TIMES ? rand(2, 3) : 2;
  const first = a ** n;
  const second = kind === TIMES ? b : b ** 2;
  const right = kind === TIMES ? num('p2', b) : power('p2', b, 2);
  const value = kind === PLUS ? first + second : kind === MINUS ? first - second : first * second;
  const shown = [power('p1', a, n), op('o', kind), right, eq(), unknown()];
  const worked = [num('w1', first), op('o', kind), num('w2', second), eq(), unknown()];
  const answer = numberAnswer(value);
  return problem({
    tokens: shown,
    answer,
    viz: NO_PICTURE,
    steps: [
      step(shown, { ru: 'Сначала считаем степени.', en: 'Powers come first.' }, { focus: ['p1', 'p2'] }),
      step(worked, calcSay(kind === TIMES ? powText(a, n) : `${powText(a, n)} = ${first}, ${powText(b, 2)}`, kind === TIMES ? first : second), {
        focus: ['w1', 'w2'],
      }),
      step(solved(worked, answer).tokens, { ru: `${first} ${kind} ${second} = ${value}.`, en: `${first} ${kind} ${second} = ${value}.` }, { focus: ['r'] }),
    ],
  });
}

const MAKERS = [square, cube, anyPower, twoOrTen, findPower, findBase, special, rules, withPowers];

export const POWER_GROUP = { id: 'pow', sign: 'a²', name: { ru: 'Степени', en: 'Powers' } };

export const POWER_TOPICS = [
  { id: 'pow-square', group: 'pow', sign: 'a²', name: { ru: 'Квадраты', en: 'Squares' }, make: square },
  { id: 'pow-cube', group: 'pow', sign: 'a³', name: { ru: 'Кубы', en: 'Cubes' }, make: cube },
  { id: 'pow-two-ten', group: 'pow', sign: '2ⁿ', name: { ru: 'Степени 2 и 10', en: 'Powers of 2 and 10' }, make: twoOrTen },
  { id: 'pow-any', group: 'pow', sign: 'aⁿ', name: { ru: 'Любая степень', en: 'Any power' }, make: anyPower },
  { id: 'pow-find-power', group: 'pow', sign: 'a^?', name: { ru: 'Найди степень', en: 'Find the power' }, make: findPower },
  { id: 'pow-find-base', group: 'pow', sign: '?²', name: { ru: 'Найди число', en: 'Find the number' }, make: findBase },
  { id: 'pow-special', group: 'pow', sign: 'a⁰', name: { ru: 'Степени 0 и 1', en: 'Powers of 0 and 1' }, make: special },
  { id: 'pow-rules', group: 'pow', sign: 'aᵐⁿ', name: { ru: 'Правила степеней', en: 'Power rules' }, make: rules },
  { id: 'pow-calc', group: 'pow', sign: '+²', name: { ru: 'Примеры со степенями', en: 'Sums with powers' }, make: withPowers },
  { id: 'pow-mix', group: 'pow', sign: '±', name: { ru: 'Всё вперемешку', en: 'Mixed' }, make: () => pick(MAKERS)() },
];
