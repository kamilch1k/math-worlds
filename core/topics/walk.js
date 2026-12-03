// a ± b as a walk along a scale: a number line, a thermometer or a grid axis. Adding goes one
// way, taking away the other, and a walk that passes 0 stops there first ("3 шага до нуля и ещё 4").
import { PLUS, MINUS, apply, num, op, eq, unknown, replace, lineText, step, problem } from './kit.js';
import { signedText, signedNum, signedAnswer } from './notation.js';

const SPAN_STEP = 5;
const MIN_SPAN = 5;
const HOP_TINTS = ['a', 'b'];
export const GRID_RANGE = 5;

/** a ± b = ?, with a negative b in brackets. */
export const walkLine = (a, sign, b) => [signedNum('a', a), op('o1', sign), signedNum('b', b, true), eq(), unknown()];

const answered = (tokens, value) => replace(tokens, ['q'], [signedNum('r', value)]);

/**
 * The steps that walk from `a sign b = ?` (b > 0) to the answer. talk = { unit(n), move?(n), dir: { +, − }, at(value) }
 * words the walk (move: the form after «идём на», when it differs from unit); picture(path) draws it,
 * path being every number stood on so far, from a.
 */
function walkSteps(a, sign, b, talk, picture) {
  const moved = talk.move ?? talk.unit;
  const r = apply(sign, a, b);
  const line = walkLine(a, sign, b);
  const [A, R] = [signedText(a), signedText(r)];
  const dir = talk.dir[sign];
  const at = talk.at(R);
  if (!a || !r || Math.sign(a) === Math.sign(r)) {
    const done = answered(line, r);
    return [step(done.tokens, {
      ru: `От ${A} идём на ${moved(b).ru} ${dir.ru} — ${at.ru}.`,
      en: `From ${A} go ${talk.unit(b).en} ${dir.en}: ${at.en}.`,
    }, { focus: ['r'], into: done.into, viz: picture([a, r]) })];
  }
  const p = Math.abs(a);
  const q = b - p;
  const split = replace(line, ['b'], [num('b1', p), op('o2', sign), num('b2', q)]);
  const zero = replace(split.tokens, ['a', 'o1', 'b1'], [num('z', 0)]);
  const done = answered(zero.tokens, r);
  const atZero = talk.at(0);
  return [
    step(split.tokens, {
      ru: `От ${A} идём на ${moved(b).ru} ${dir.ru}: ${talk.unit(p).ru} до нуля и ещё ${q}.`,
      en: `From ${A} go ${talk.unit(b).en} ${dir.en}: ${talk.unit(p).en} to zero, then ${q} more.`,
    }, { focus: ['b1', 'b2'], into: split.into }),
    step(zero.tokens, {
      ru: `${A} ${sign} ${p} = 0 — ${atZero.ru}.`,
      en: `${A} ${sign} ${p} = 0: ${atZero.en}.`,
    }, { focus: ['z'], into: zero.into, viz: picture([a, 0]) }),
    step(done.tokens, {
      ru: `Потом ещё ${moved(q).ru} ${dir.ru} — ${at.ru}.`,
      en: `Then ${talk.unit(q).en} ${dir.en}: ${at.en}.`,
    }, { focus: ['r'], into: done.into, viz: picture([a, 0, r]) }),
  ];
}

/**
 * A walk problem a ± b (b > 0). It opens on the line `a ± b = ?` with the `intro` sentence, unless
 * `lead` gives other opening steps (a bracketed negative is rewritten there first).
 */
export function walkProblem({
  prompt = null, a, sign, b, intro, lead = [step(walkLine(a, sign, b), intro, { focus: ['o1'] })], talk, picture,
}) {
  const r = apply(sign, a, b);
  const shown = lead[0].tokens;
  return problem({
    prompt,
    tokens: shown,
    answer: signedAnswer(r),
    full: lineText(answered(shown, r).tokens),
    viz: picture([a]),
    steps: [...lead, ...walkSteps(a, sign, b, talk, picture)],
  });
}

/** The narrowest line around the numbers in steps of 5, always showing −5..5. */
export function span(...values) {
  return {
    min: Math.min(-MIN_SPAN, Math.floor(Math.min(...values) / SPAN_STEP) * SPAN_STEP),
    max: Math.max(MIN_SPAN, Math.ceil(Math.max(...values) / SPAN_STEP) * SPAN_STEP),
  };
}

/** Number line: the marker stands at the end of the path, each move is a hop. */
export const linePicture = ({ min, max }) => (path) => ({
  type: 'line',
  min,
  max,
  marker: path.at(-1),
  hops: path.slice(1).map((to, i) => ({ from: path[i], to, tint: HOP_TINTS[i] })),
  zero: true,
});

/** Thermometer: the liquid rises or falls from the last stop to the new one. */
export const thermoPicture = ({ min, max }) => (path) => (path.length > 1
  ? { type: 'thermo', min, max, value: path.at(-1), from: path.at(-2) }
  : { type: 'thermo', min, max, value: path[0] });

/** Coordinate grid with points and a walker at the end of its path ([x, y] cells). */
export function coordsPicture(points, path) {
  const [x, y] = path.at(-1);
  return { type: 'coords', range: GRID_RANGE, points, walker: { x, y }, path };
}

export const DIRECTIONS = {
  line: { [PLUS]: { ru: 'вправо', en: 'right' }, [MINUS]: { ru: 'влево', en: 'left' } },
  height: { [PLUS]: { ru: 'вверх', en: 'up' }, [MINUS]: { ru: 'вниз', en: 'down' } },
};
