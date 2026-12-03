// Negative numbers, always explained as a walk past zero: on a number line, on a thermometer
// and along the axes of a blocky coordinate grid.
import { PLUS, MINUS, rand, pick, coin, apply, eq, unknown, replace, lineText, step, problem } from './kit.js';
import { WORDS, counted, letter, signedText, signedNum, signedAnswer } from './notation.js';
import { walkLine, walkProblem, span, linePicture, thermoPicture, coordsPicture, DIRECTIONS, GRID_RANGE } from './walk.js';

const LINE_LIMIT = 10;
const OPS_LIMIT = 20;
const TEMP_LIMIT = 20;
// Biggest change of temperature in one story; keeps the weather believable.
const TEMP_CHANGE_MAX = 15;

const LINE_INTRO = { ru: 'Плюс — шагаем вправо, минус — влево.', en: 'Plus means step right, minus means step left.' };

const LINE_TALK = {
  unit: (n) => counted(n, WORDS.step),
  dir: DIRECTIONS.line,
  at: (value) => ({ ru: `мы в точке ${value}`, en: `we are at ${value}` }),
};

const THERMO_TALK = {
  unit: (n) => counted(n, WORDS.degree),
  dir: DIRECTIONS.height,
  at: (value) => ({ ru: `стало ${value}°`, en: `it is ${value}°` }),
};

const randomSign = () => (coin() ? PLUS : MINUS);

// a ± b with every number inside ±limit, a not 0 (no walk to make) and at least one of a and the answer below zero.
function negativeSum(limit) {
  for (;;) {
    const a = rand(-limit, limit);
    const sign = randomSign();
    const b = rand(1, limit);
    const r = apply(sign, a, b);
    if (a !== 0 && Math.abs(r) <= limit && (a < 0 || r < 0)) return { a, sign, b };
  }
}

const onLine = (walk, range) => walkProblem({ intro: LINE_INTRO, ...walk, talk: LINE_TALK, picture: linePicture(range) });

const numberLine = () => onLine(negativeSum(LINE_LIMIT), { min: -LINE_LIMIT, max: LINE_LIMIT });

const WEATHER = {
  [PLUS]: {
    word: { ru: 'потеплело', en: 'warmer' },
    intro: { ru: 'Потеплело — столбик поднимается, прибавляем.', en: 'Warmer: the liquid goes up, so we add.' },
    scenes: [
      { before: { ru: 'Утром', en: 'In the morning' }, after: { ru: 'Днём', en: 'By midday' } },
      { before: { ru: 'Ночью', en: 'At night' }, after: { ru: 'Утром', en: 'By morning' } },
    ],
  },
  [MINUS]: {
    word: { ru: 'похолодало', en: 'colder' },
    intro: { ru: 'Похолодало — столбик опускается, вычитаем.', en: 'Colder: the liquid goes down, so we take away.' },
    scenes: [
      { before: { ru: 'Днём', en: 'At midday' }, after: { ru: 'Вечером', en: 'By evening' } },
      { before: { ru: 'Вечером', en: 'In the evening' }, after: { ru: 'Ночью', en: 'By night' } },
    ],
  },
};

// The temperature always passes 0°, from frost to warm or back.
function temperature() {
  const warmer = coin();
  const below = -rand(1, TEMP_CHANGE_MAX - 1);
  const above = rand(1, TEMP_CHANGE_MAX + below);
  const [a, r] = warmer ? [below, above] : [-below, -above];
  const sign = warmer ? PLUS : MINUS;
  const b = Math.abs(r - a);
  const { word, intro, scenes } = WEATHER[sign];
  const { before, after } = pick(scenes);
  const A = signedText(a);
  return walkProblem({
    prompt: {
      ru: `${before.ru} было ${A}°. ${after.ru} ${word.ru} на ${b}°. Сколько градусов стало?`,
      en: `${before.en} it was ${A}°. ${after.en} it got ${b}° ${word.en}. What is the temperature now?`,
    },
    intro,
    a,
    sign,
    b,
    talk: THERMO_TALK,
    picture: thermoPicture({ min: -TEMP_LIMIT, max: TEMP_LIMIT }),
  });
}

const AXES = {
  x: { dir: DIRECTIONS.line, intro: { ru: 'Вправо — прибавляем, влево — вычитаем.', en: 'Right means add, left means take away.' } },
  y: { dir: DIRECTIONS.height, intro: { ru: 'Вверх — прибавляем, вниз — вычитаем.', en: 'Up means add, down means take away.' } },
};
const ORIGIN = [0, 0];

const point = (axis, value) => (axis === 'x' ? [value, 0] : [0, value]);
const cellsTo = (value) => counted(Math.abs(value), WORDS.cell);
const towards = (axis, value) => AXES[axis].dir[value < 0 ? MINUS : PLUS];

// "Какая координата x у сундука?": walk from (0; 0) along x, then along y.
function chest() {
  let x;
  let y;
  do {
    x = rand(-GRID_RANGE, GRID_RANGE);
    y = rand(-GRID_RANGE, GRID_RANGE);
  } while (!x || !y || (x > 0 && y > 0));
  const axis = coin() ? 'x' : 'y';
  const value = axis === 'x' ? x : y;
  const [X, Y] = [signedText(x), signedText(y)];
  const shown = [letter('v', axis), eq(), unknown()];
  const done = replace(shown, ['q'], [signedNum('r', value)]);
  const points = [{ x, y, tint: 'a' }];
  const alongX = { ru: `По оси x: ${cellsTo(x).ru} ${towards('x', x).ru} — x = ${X}.`, en: `Along the x axis: ${cellsTo(x).en} ${towards('x', x).en}, so x = ${X}.` };
  return problem({
    prompt: { ru: `Какая координата ${axis} у сундука?`, en: `What is the chest’s ${axis} coordinate?` },
    tokens: shown,
    answer: signedAnswer(value),
    full: lineText(done.tokens),
    viz: { type: 'coords', range: GRID_RANGE, points },
    steps: [
      step(shown, { ru: 'Идём к сундуку из начала координат — точки (0; 0).', en: 'Walk to the chest from the origin, the point (0, 0).' }, {
        viz: coordsPicture(points, [ORIGIN]),
      }),
      step(axis === 'x' ? done.tokens : shown, alongX, {
        focus: axis === 'x' ? ['r'] : undefined,
        into: axis === 'x' ? done.into : undefined,
        viz: coordsPicture(points, [ORIGIN, [x, 0]]),
      }),
      step(done.tokens, {
        ru: `Потом по оси y: ${cellsTo(y).ru} ${towards('y', y).ru} — y = ${Y}. Сундук в точке (${X}; ${Y}).`,
        en: `Then along the y axis: ${cellsTo(y).en} ${towards('y', y).en}, so y = ${Y}. The chest is at (${X}, ${Y}).`,
      }, {
        focus: axis === 'y' ? ['r'] : undefined,
        into: axis === 'y' ? done.into : undefined,
        viz: coordsPicture(points, [ORIGIN, [x, 0], [x, y]]),
      }),
    ],
  });
}

// "Стоишь в точке x = −3 и проходишь 5 клеток вправо": a walk along one axis.
function walker() {
  const axis = coin() ? 'x' : 'y';
  const { a, sign, b } = negativeSum(GRID_RANGE);
  const { dir, intro } = AXES[axis];
  const cellsMoved = (n) => counted(n, WORDS.cellTo);
  const cells = cellsMoved(b);
  const A = signedText(a);
  return walkProblem({
    prompt: {
      ru: `Стоишь в точке ${axis} = ${A} и проходишь ${cells.ru} ${dir[sign].ru}. Какая теперь координата ${axis}?`,
      en: `You stand at ${axis} = ${A} and walk ${cells.en} ${dir[sign].en}. What is your ${axis} now?`,
    },
    intro,
    a,
    sign,
    b,
    talk: {
      unit: (n) => counted(n, WORDS.cell),
      move: cellsMoved,
      dir,
      at: (value) => ({ ru: `мы в точке ${axis} = ${value}`, en: `we are at ${axis} = ${value}` }),
    },
    picture: (path) => coordsPicture([], path.map((value) => point(axis, value))),
  });
}

// A negative after a sign is rewritten first, keyed by the sign it is written with.
const REWRITE = {
  [PLUS]: (b) => ({
    ru: `Прибавить отрицательное число — значит вычесть: + (−${b}) = − ${b}.`,
    en: `Adding a negative number is taking away: + (−${b}) = − ${b}.`,
  }),
  [MINUS]: (b) => ({
    ru: `Минус на минус даёт плюс: − (−${b}) = + ${b}. Вычесть — идти влево, а вычесть отрицательное — развернуться и идти вправо.`,
    en: `Minus a minus is a plus: − (−${b}) = + ${b}. Taking away walks left; taking away a negative turns round and walks right.`,
  }),
};

// Level 2: two negatives (−6 − 5), a bracketed negative (−4 + (−3), 5 − (−2)), or a walk past zero.
function operations() {
  const { a, sign, b } = negativeSum(OPS_LIMIT);
  const range = span(a, apply(sign, a, b));
  if (coin()) return onLine({ a, sign, b }, range);
  // The same walk, written with the opposite sign and the number negative, in brackets.
  const written = sign === PLUS ? MINUS : PLUS;
  const lead = [
    step(walkLine(a, written, -b), { ru: `Число −${b} в скобках отрицательное.`, en: `The number −${b} in brackets is negative.` }, { focus: ['b'] }),
    step(walkLine(a, sign, b), REWRITE[written](b), { focus: ['o1', 'b'] }),
  ];
  return onLine({ a, sign, b, lead }, range);
}

export const NEGATIVE_TOPICS = [
  { id: 'neg-line', group: 'neg', sign: '−', name: { ru: 'Числовая прямая', en: 'Number line' }, make: numberLine },
  { id: 'neg-temp', group: 'neg', sign: '°', name: { ru: 'Температура', en: 'Temperature' }, make: temperature },
  { id: 'neg-coords', group: 'neg', sign: 'xy', name: { ru: 'Координаты', en: 'Coordinates' }, make: () => (coin() ? chest() : walker()) },
  { id: 'neg-ops', group: 'neg', sign: '±', name: { ru: 'Действия с минусом', en: 'Sums with negatives' }, make: operations },
];
