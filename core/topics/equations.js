// Equations, solved by moving terms across '=' ("перенос через знак равно") on a pan balance:
// whatever leaves one pan leaves the other too, so the scales stay level.
import {
  PLUS, MINUS, TIMES, DIVIDE, rand, coin, num, eq, ex, coef,
  replace, sideOf, step, calcSay, moveSay, problem, numberAnswer,
} from './kit.js';
import { array, share, balance, pan } from './viz-spec.js';

const MAX_X = 20;
const MAX_TERM = 20;
const MAX_COEF = 9;
const MAX_TWO_STEP_COEF = 5;
const MAX_TWO_STEP_X = 10;
const MAX_SIDES_X = 9;
const MAX_SIDES_TERM = 15;
const MAX_QUOTIENT = 10;

const FIND_X = { ru: 'Найди x', en: 'Find x' };

const ROLE = {
  addend: { ru: 'неизвестное слагаемое', en: 'the missing part' },
  minuend: { ru: 'неизвестное уменьшаемое', en: 'the number we took from' },
  factor: { ru: 'неизвестный множитель', en: 'a missing factor' },
  dividend: { ru: 'неизвестное делимое', en: 'the number being divided' },
};

const introSay = (role) => ({
  ru: `x — ${role.ru}, оставим его слева одного.`,
  en: `x is ${role.en}; leave it alone on the left.`,
});

const answerSay = (calc, value) => ({
  ru: `${calc} = ${value}, значит x = ${value}.`,
  en: `${calc} = ${value}, so x = ${value}.`,
});

// The scales once x is alone: the box opens and shows its value.
const opened = (value, xOnLeft = true) => (xOnLeft
  ? balance(pan(1, 0), pan(0, value), value)
  : balance(pan(0, value), pan(1, 0), value));

const level = (value) => balance(pan(1, 0), pan(0, value));

function collapseSide(tokens, left, token) {
  return replace(tokens, sideOf(tokens, left).map((t) => t.id), [token]);
}

function equation(tokens, value, viz, steps) {
  return problem({ prompt: FIND_X, tokens, answer: numberAnswer(value), full: `x = ${value}`, viz, steps });
}

// shown → one term crosses '=' → x = answer.
function oneMove({ value, shown, moved, movedId, intro, move, calc, start, after }) {
  const done = collapseSide(moved, false, num('r', value));
  return equation(shown, value, start, [
    step(shown, intro, { focus: [movedId] }),
    step(moved, move, { focus: [movedId], viz: after }),
    step(done.tokens, answerSay(calc, value), { focus: ['r'], into: done.into, viz: opened(value) }),
  ]);
}

// [a, x, =, s] → [x, =, s, ': a'] → [x, =, answer]: the multiplier crosses as a division.
function coefSteps(a, sId, s, value) {
  const line = [ex('x'), eq(), num(sId, s), num('k', a, DIVIDE)];
  const done = collapseSide(line, false, num('r', value));
  return [
    step(line, moveSay(a, TIMES, DIVIDE), { focus: ['k'], viz: level(value) }),
    step(done.tokens, answerSay(`${s} : ${a}`, value), { focus: ['r'], into: done.into, viz: opened(value) }),
  ];
}

function xPlus() {
  const x = rand(1, MAX_X);
  const a = rand(1, MAX_TERM);
  const b = x + a;
  const left = coin() ? [ex('x'), num('a', a, PLUS)] : [num('a', a), ex('x', PLUS)];
  return oneMove({
    value: x,
    shown: [...left, eq(), num('b', b)],
    moved: [ex('x'), eq(), num('b', b), num('a', a, MINUS)],
    movedId: 'a',
    intro: introSay(ROLE.addend),
    move: moveSay(a, PLUS, MINUS),
    calc: `${b} − ${a}`,
    start: balance(pan(1, a), pan(0, b)),
    after: level(x),
  });
}

function xMinus() {
  const x = rand(2, MAX_X);
  const a = rand(1, x - 1);
  const b = x - a;
  return oneMove({
    value: x,
    shown: [ex('x'), num('a', a, MINUS), eq(), num('b', b)],
    moved: [ex('x'), eq(), num('b', b), num('a', a, PLUS)],
    movedId: 'a',
    intro: introSay(ROLE.minuend),
    move: moveSay(a, MINUS, PLUS),
    calc: `${b} + ${a}`,
    start: balance(pan(1, 0, a), pan(0, b)),
    after: level(x),
  });
}

// a − x = b: x goes right, b goes left, so a − b = x.
function minusX() {
  const x = rand(1, MAX_X);
  const b = rand(1, MAX_TERM);
  const a = x + b;
  const shown = [num('a', a), ex('x', MINUS), eq(), num('b', b)];
  const xRight = [num('a', a), eq(), num('b', b), ex('x', PLUS)];
  const bLeft = [num('a', a), num('b', b, MINUS), eq(), ex('x')];
  const done = collapseSide(bLeft, true, num('r', x));
  return equation(shown, x, balance(pan(0, a), pan(1, b)), [
    step(shown, { ru: 'x — неизвестное вычитаемое, перенесём его вправо.', en: 'x is the number taken away; move it to the right.' }, {
      focus: ['x'],
    }),
    step(xRight, moveSay('x', MINUS, PLUS), { focus: ['x'] }),
    step(bLeft, moveSay(b, PLUS, MINUS), { focus: ['b'], viz: balance(pan(0, x), pan(1, 0)) }),
    step(done.tokens, answerSay(`${a} − ${b}`, x), { focus: ['r'], into: done.into, viz: opened(x, false) }),
  ]);
}

function timesX() {
  const a = rand(2, MAX_COEF);
  const x = rand(1, MAX_QUOTIENT);
  const shown = [coef('k', a), ex('x'), eq(), num('b', a * x)];
  return equation(shown, x, balance(pan(a, 0), pan(0, a * x)), [
    step(shown, introSay(ROLE.factor), { focus: ['k'] }),
    ...coefSteps(a, 'b', a * x, x),
  ]);
}

// x : a = b: the divisor crosses as a multiplication, x = b × a.
function xDivided() {
  const a = rand(2, MAX_TWO_STEP_COEF);
  const b = rand(2, MAX_QUOTIENT);
  const x = a * b;
  return oneMove({
    value: x,
    shown: [ex('x'), num('k', a, DIVIDE), eq(), num('b', b)],
    moved: [ex('x'), eq(), num('b', b), num('k', a, TIMES)],
    movedId: 'k',
    intro: introSay(ROLE.dividend),
    move: moveSay(a, DIVIDE, TIMES),
    calc: `${b} × ${a}`,
    start: share(x, a, 0),
    after: array(a, b),
  });
}

// ax ± b = c: move b, work out the right side, then move the multiplier.
function twoSteps() {
  const a = rand(2, MAX_TWO_STEP_COEF);
  const x = rand(1, MAX_TWO_STEP_X);
  const ax = a * x;
  const plus = coin();
  const b = plus ? rand(1, MAX_TERM) : rand(1, ax - 1);
  const c = plus ? ax + b : ax - b;
  const [from, to] = plus ? [PLUS, MINUS] : [MINUS, PLUS];
  const shown = [coef('k', a), ex('x'), num('b', b, from), eq(), num('c', c)];
  const moved = [coef('k', a), ex('x'), eq(), num('c', c), num('b', b, to)];
  const merged = collapseSide(moved, false, num('s', ax));
  const start = plus ? balance(pan(a, b), pan(0, c)) : balance(pan(a, 0, b), pan(0, c));
  return equation(shown, x, start, [
    step(shown, { ru: `Сначала перенесём ${b}, потом множитель ${a}.`, en: `First move the ${b}, then the ${a}.` }, { focus: ['b'] }),
    step(moved, moveSay(b, from, to), { focus: ['b'], viz: balance(pan(a, 0), pan(0, ax)) }),
    step(merged.tokens, calcSay(`${c} ${to} ${b}`, ax), { focus: ['s'], into: merged.into }),
    ...coefSteps(a, 's', ax, x),
  ]);
}

// A term with x: '3x' is a coefficient and an x, a lone 'x' carries the sign itself.
const xTerm = (kId, xId, value, sign) => (value === 1
  ? [ex(xId, sign)]
  : [coef(kId, value, sign), ex(xId)]);

const xText = (value) => (value === 1 ? 'x' : `${value}x`);

// ax + b = cx + d with a > c: x's to the left, numbers to the right, then divide.
function bothSides() {
  const c = rand(1, 4);
  const m = rand(2, 3);
  const a = c + m;
  const x = rand(1, MAX_SIDES_X);
  const b = rand(1, MAX_SIDES_TERM);
  const s = m * x;
  const d = s + b;
  const right = xTerm('kc', 'xc', c, '');
  const shown = [coef('ka', a), ex('x'), num('b', b, PLUS), eq(), ...right, num('d', d, PLUS)];
  const moved = [coef('ka', a), ex('x'), ...xTerm('kc', 'xc', c, MINUS), eq(), num('d', d), num('b', b, MINUS)];
  const left = replace(moved, sideOf(moved, true).map((t) => t.id), [coef('k', m), ex('x')]);
  const both = collapseSide(left.tokens, false, num('s', s));
  const movedIds = [...right.map((t) => t.id), 'b'];
  return equation(shown, x, balance(pan(a, b), pan(c, d)), [
    step(shown, { ru: 'Соберём иксы слева, а числа справа.', en: 'Put the x’s on the left and the numbers on the right.' }, {
      focus: movedIds,
    }),
    step(moved, {
      ru: `Переносим ${xText(c)} и ${b} через знак «=» — их знаки меняются.`,
      en: `Move ${xText(c)} and ${b} across the “=”: their signs flip.`,
    }, { focus: movedIds, viz: balance(pan(m, 0), pan(0, s)) }),
    step(both.tokens, {
      ru: `${a}x − ${xText(c)} = ${m}x и ${d} − ${b} = ${s}.`,
      en: `${a}x − ${xText(c)} = ${m}x and ${d} − ${b} = ${s}.`,
    }, { focus: ['k', 's'], into: { ...left.into, ...both.into } }),
    ...coefSteps(m, 's', s, x),
  ]);
}

export const EQUATION_TOPICS = [
  { id: 'eq1', group: 'eq', sign: 'x', name: { ru: 'x + 5 = 12', en: 'x + 5 = 12' }, make: xPlus },
  { id: 'eq2', group: 'eq', sign: 'x', name: { ru: 'x − 3 = 5', en: 'x − 3 = 5' }, make: () => (coin() ? xMinus() : minusX()) },
  { id: 'eq3', group: 'eq', sign: 'x', name: { ru: 'Множитель', en: 'Multiplier' }, make: () => (coin() ? timesX() : xDivided()) },
  { id: 'eq4', group: 'eq', sign: 'x', name: { ru: 'В два шага', en: 'Two steps' }, make: twoSteps },
  { id: 'eq5', group: 'eq', sign: 'x', name: { ru: 'x с двух сторон', en: 'x on both sides' }, make: bothSides },
];
