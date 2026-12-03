// Geometry on squared paper: perimeter, area, the area of an L-shape and a missing side.
// Lengths are in grid cells; the picture is a 'shape' spec (core/CONTRACTS.md).
import {
  PLUS, MINUS, TIMES, DIVIDE, rand, coin, num, op, eq, unknown, paren,
  replace, sideOf, step, calcSay, moveSay, problem, numberAnswer,
} from './kit.js';
import { WORDS, counted, letter } from './notation.js';

const SIDE_MIN = 2;
const PERIMETER_SIDE_MAX = 12;
const AREA_SIDE_MAX = 9;
const PART_WIDTH_MAX = 8;
const PART_HEIGHT_MAX = 4;
const SQUARE_CHANCE = 0.25;

const rect = (x, y, w, h, tint = 'a') => ({ x, y, w, h, tint });

// fill: cells coloured so far; trace: part of the border walked (0..1); ask: the side labelled '?'.
function shape(show, rects, extra = {}) {
  const set = Object.entries(extra).filter(([, value]) => value !== undefined);
  return { type: 'shape', rects, show, labels: true, ...Object.fromEntries(set) };
}

// A side pair where a square comes up now and then.
function sides(max) {
  const a = rand(SIDE_MIN, max);
  return [a, Math.random() < SQUARE_CHANCE ? a : rand(SIDE_MIN, max)];
}

// The right side of a 'P = …' or 'S = …' line becomes the answer.
const result = (tokens, value) => replace(tokens, sideOf(tokens, false).map((t) => t.id), [num('r', value)]);

// 'an 8 by 4', 'an 11 by 2': the article follows how the number is said (eight, eleven, eighteen).
const an = (n) => (/^8|^1[18]$/.test(`${n}`) ? 'an' : 'a');

function figurePrompt(what, a, b) {
  if (a === b) return { ru: `Найди ${what.ru} квадрата со стороной ${a}.`, en: `Find the ${what.en} of a square with side ${a}.` };
  return { ru: `Найди ${what.ru} прямоугольника со сторонами ${a} и ${b}.`, en: `Find the ${what.en} of ${an(a)} ${a} by ${b} rectangle.` };
}

// P = a + b + a + b, then the shortcut 2 × (a + b), or 4 × a for a square.
function perimeter() {
  const [a, b] = sides(PERIMETER_SIDE_MAX);
  const square = a === b;
  const p = 2 * (a + b);
  const figure = [rect(0, 0, a, b)];
  const shown = [letter('P', 'P'), eq(), unknown()];
  const added = replace(shown, ['q'], [
    num('s1', a), op('o1', PLUS), num('s2', b), op('o2', PLUS), num('s3', a), op('o3', PLUS), num('s4', b),
  ]);
  const shortcut = replace(added.tokens, sideOf(added.tokens, false).map((t) => t.id), square
    ? [num('k', 4), op('o4', TIMES), num('s1', a)]
    : [num('k', 2), op('o4', TIMES), paren('p1', '('), num('s1', a), op('o1', PLUS), num('s2', b), paren('p2', ')')]);
  const done = result(shortcut.tokens, p);
  return problem({
    prompt: figurePrompt({ ru: 'периметр', en: 'perimeter' }, a, b),
    tokens: shown,
    answer: numberAnswer(p),
    viz: shape('perimeter', figure, { trace: 0 }),
    steps: [
      step(shown, { ru: 'Периметр — это сумма длин всех сторон.', en: 'The perimeter is all the sides added up.' }, { focus: ['P'] }),
      step(added.tokens, { ru: `Обойдём фигуру по краю: ${a} + ${b} + ${a} + ${b}.`, en: `Walk round the edge: ${a} + ${b} + ${a} + ${b}.` }, {
        focus: ['s1', 's2', 's3', 's4'],
        into: added.into,
        viz: shape('perimeter', figure, { trace: 1 }),
      }),
      step(shortcut.tokens, square
        ? { ru: 'У квадрата все стороны равны: P = 4 × a.', en: 'A square has four equal sides: P = 4 × a.' }
        : { ru: 'Противоположные стороны равны, поэтому P = 2 × (a + b).', en: 'Opposite sides are equal, so P = 2 × (a + b).' }, {
        focus: ['k'],
        into: shortcut.into,
      }),
      step(done.tokens, calcSay(square ? `4 × ${a}` : `2 × (${a} + ${b}) = 2 × ${a + b}`, p), { focus: ['r'], into: done.into }),
    ],
  });
}

// Count the cells in one row, then the rows: S = a × b.
function area() {
  const [a, b] = sides(AREA_SIDE_MAX);
  const s = a * b;
  const figure = [rect(0, 0, a, b)];
  const shown = [letter('S', 'S'), eq(), unknown()];
  const rows = replace(shown, ['q'], [num('a', a), op('o1', TIMES), num('b', b)]);
  const done = result(rows.tokens, s);
  return problem({
    prompt: figurePrompt({ ru: 'площадь', en: 'area' }, a, b),
    tokens: shown,
    answer: numberAnswer(s),
    viz: shape('area', figure, { fill: 0 }),
    steps: [
      step(shown, { ru: 'Площадь — сколько клеток-квадратиков внутри фигуры.', en: 'The area is how many unit squares fit inside.' }, { focus: ['S'] }),
      step(shown, { ru: `В одном ряду ${counted(a, WORDS.cell).ru}.`, en: `One row has ${counted(a, WORDS.cell).en}.` }, {
        viz: shape('area', figure, { fill: a }),
      }),
      step(rows.tokens, { ru: `Таких рядов ${b}: S = ${a} × ${b}.`, en: `There are ${b} rows: S = ${a} × ${b}.` }, {
        focus: ['a', 'b'],
        into: rows.into,
        viz: shape('area', figure, { fill: s }),
      }),
      step(done.tokens, calcSay(`${a} × ${b}`, s), { focus: ['r'], into: done.into }),
    ],
  });
}

// An L-shape: a wide rectangle with a narrower one on top, flush left or right.
function areaOfShape() {
  const w1 = rand(SIDE_MIN + 1, PART_WIDTH_MAX);
  const h1 = rand(SIDE_MIN, PART_HEIGHT_MAX);
  const w2 = rand(SIDE_MIN, w1 - 1);
  const h2 = rand(SIDE_MIN, PART_HEIGHT_MAX);
  const [s1, s2] = [w1 * h1, w2 * h2];
  const figure = [rect(0, 0, w1, h1, 'a'), rect(coin() ? 0 : w1 - w2, h1, w2, h2, 'b')];
  const shown = [letter('S', 'S'), eq(), unknown()];
  const parts = replace(shown, ['q'], [
    num('w1', w1), op('t1', TIMES), num('h1', h1), op('o1', PLUS), num('w2', w2), op('t2', TIMES), num('h2', h2),
  ]);
  const first = replace(parts.tokens, ['w1', 't1', 'h1'], [num('m1', s1)]);
  const second = replace(first.tokens, ['w2', 't2', 'h2'], [num('m2', s2)]);
  const done = result(second.tokens, s1 + s2);
  return problem({
    prompt: {
      ru: `Найди площадь фигуры из двух прямоугольников: ${w1} × ${h1} и ${w2} × ${h2}.`,
      en: `Find the area of the shape made of ${an(w1)} ${w1} × ${h1} and ${an(w2)} ${w2} × ${h2} rectangle.`,
    },
    tokens: shown,
    answer: numberAnswer(s1 + s2),
    viz: shape('area', figure, { fill: 0 }),
    steps: [
      step(shown, { ru: 'Разрежем фигуру на два прямоугольника.', en: 'Cut the shape into two rectangles.' }, { focus: ['S'] }),
      step(parts.tokens, { ru: 'Площадь каждого: длину умножаем на ширину.', en: 'Each one is length times width.' }, {
        focus: ['w1', 'h1', 'w2', 'h2'],
        into: parts.into,
        viz: shape('area', figure, { fill: s1 }),
      }),
      step(second.tokens, { ru: `${w1} × ${h1} = ${s1}, ${w2} × ${h2} = ${s2}.`, en: `${w1} × ${h1} = ${s1}, ${w2} × ${h2} = ${s2}.` }, {
        focus: ['m1', 'm2'],
        into: { ...first.into, ...second.into },
        viz: shape('area', figure, { fill: s1 + s2 }),
      }),
      step(done.tokens, calcSay(`${s1} + ${s2}`, s1 + s2), { focus: ['r'], into: done.into }),
    ],
  });
}

// S = a × b, so b = S : a: the known side crosses '=' as a division.
function sideFromArea() {
  const a = rand(SIDE_MIN, AREA_SIDE_MAX);
  const b = rand(SIDE_MIN, AREA_SIDE_MAX);
  const s = a * b;
  const figure = [rect(0, 0, a, b)];
  const shown = [num('k', a), op('o1', TIMES), unknown(), eq(), num('s', s)];
  const moved = [unknown(), eq(), num('s', s), num('k', a, DIVIDE)];
  const done = replace(moved, ['s', 'k'], [num('r', b)]);
  return problem({
    prompt: { ru: `Площадь прямоугольника S = ${s}, сторона a = ${a}. Найди сторону b.`, en: `A rectangle has area S = ${s} and side a = ${a}. Find side b.` },
    tokens: shown,
    answer: numberAnswer(b),
    viz: shape('area', figure, { fill: 0, ask: 'h' }),
    steps: [
      step(shown, { ru: 'S = a × b, значит b — неизвестный множитель.', en: 'S = a × b, so b is a missing factor.' }, { focus: ['q'] }),
      step(moved, moveSay(a, TIMES, DIVIDE), { focus: ['k'] }),
      step(done.tokens, calcSay(`${s} : ${a}`, b), { focus: ['r'], into: done.into, viz: shape('area', figure, { fill: s, ask: 'h' }) }),
    ],
  });
}

// P = 2 × (a + b): halve P, then take a away.
function sideFromPerimeter() {
  const a = rand(SIDE_MIN, PERIMETER_SIDE_MAX);
  const b = rand(SIDE_MIN, PERIMETER_SIDE_MAX);
  const p = 2 * (a + b);
  const half = a + b;
  const figure = [rect(0, 0, a, b)];
  const shown = [num('t', 2), op('o1', TIMES), paren('p1', '('), num('a', a), op('o2', PLUS), unknown(), paren('p2', ')'), eq(), num('p', p)];
  const moved = [num('a', a), op('o2', PLUS), unknown(), eq(), num('p', p), num('t', 2, DIVIDE)];
  const halved = replace(moved, ['p', 't'], [num('h', half)]);
  const back = [unknown(), eq(), num('h', half), num('a', a, MINUS)];
  const done = replace(back, ['h', 'a'], [num('r', b)]);
  return problem({
    prompt: { ru: `Периметр прямоугольника P = ${p}, сторона a = ${a}. Найди сторону b.`, en: `A rectangle has perimeter P = ${p} and side a = ${a}. Find side b.` },
    tokens: shown,
    answer: numberAnswer(b),
    viz: shape('perimeter', figure, { trace: 0, ask: 'h' }),
    steps: [
      step(shown, { ru: 'Периметр P = 2 × (a + b), сторона b неизвестна.', en: 'The perimeter is P = 2 × (a + b); side b is missing.' }, { focus: ['q'] }),
      step(moved, moveSay(2, TIMES, DIVIDE), { focus: ['t'] }),
      step(halved.tokens, { ru: `${p} : 2 = ${half} — это две соседние стороны вместе.`, en: `${p} : 2 = ${half}: two neighbouring sides together.` }, {
        focus: ['h'],
        into: halved.into,
        viz: shape('perimeter', figure, { trace: 0.5, ask: 'h' }),
      }),
      step(back, moveSay(a, PLUS, MINUS), { focus: ['a'] }),
      step(done.tokens, calcSay(`${half} − ${a}`, b), { focus: ['r'], into: done.into, viz: shape('perimeter', figure, { trace: 1, ask: 'h' }) }),
    ],
  });
}

export const GEOMETRY_TOPICS = [
  { id: 'perimeter', group: 'geo', sign: 'P', name: { ru: 'Периметр', en: 'Perimeter' }, make: perimeter },
  { id: 'area', group: 'geo', sign: 'S', name: { ru: 'Площадь', en: 'Area' }, make: area },
  { id: 'area-shape', group: 'geo', sign: 'S+S', name: { ru: 'Площадь фигуры', en: 'Area of a shape' }, make: areaOfShape },
  { id: 'side', group: 'geo', sign: 'b?', name: { ru: 'Найди сторону', en: 'Missing side' }, make: () => (coin() ? sideFromArea() : sideFromPerimeter()) },
];
