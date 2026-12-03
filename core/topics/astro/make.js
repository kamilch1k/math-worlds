// Builds an astronomy problem (core/CONTRACTS.md plus story, data, unit and scene) from one
// calculation such as [250, '−', 4, '×', 60]. The steps do one action each.
import {
  TIMES, DIVIDE, apply, num, op, eq, unknown, replace, solved, step, calcSay, lineText, numberAnswer, pick,
} from '../kit.js';
import { BODIES } from './data.js';
import { countUnit } from './words.js';

const LAST_LINE = 5; // a, sign, b, '=', '?'

const calcTokens = (calc) => calc.map((part, i) => (typeof part === 'number' ? num(`t${i}`, part) : op(`t${i}`, part)));

// Where the next action is: the first × or :, otherwise the first + or −.
function nextSign(tokens) {
  const first = tokens.findIndex((token) => token.text === TIMES || token.text === DIVIDE);
  return first >= 0 ? first : tokens.findIndex((token) => token.role === 'op');
}

function action(tokens) {
  const at = nextSign(tokens);
  const [a, sign, b] = tokens.slice(at - 1, at + 2);
  return {
    ids: [a.id, sign.id, b.id],
    shown: `${a.text} ${sign.text} ${b.text}`,
    value: apply(sign.text, Number(a.text), Number(b.text)),
  };
}

const join = (first, second) => (second ? { ru: `${first.ru} ${second.ru}`, en: `${first.en} ${second.en}` } : first);

// say: what to do, told with the first line. wrap(value): the answer in words, told with the last.
function calcSteps(tokens, say, wrap) {
  let line = [...tokens, eq(), unknown()];
  const steps = [step(line, say, { focus: tokens.filter((t) => t.role === 'num').map((t) => t.id) })];
  for (let i = 1; line.length > LAST_LINE; i += 1) {
    const { ids, shown, value } = action(line);
    const merged = replace(line, ids, [num(`m${i}`, value)]);
    line = merged.tokens;
    steps.push(step(line, calcSay(shown, value), { focus: [`m${i}`], into: merged.into }));
  }
  const { shown, value } = action(line);
  const done = solved(line, numberAnswer(value));
  steps.push(step(done.tokens, join(calcSay(shown, value), wrap?.(value)), { focus: ['r'], into: done.into }));
  return { steps, value };
}

export const row = (label, value, unit) => ({ label, value: String(value), unit });

export const bodyRow = (id, value, unit) => row(BODIES[id].name, value, unit);

export function astroProblem({ prompt, story = null, data = null, unit = null, calc, say, wrap, scene }) {
  const tokens = calcTokens(calc);
  const { steps, value } = calcSteps(tokens, say, wrap);
  const facts = (data ?? []).map((fact) => `${fact.label.en} ${fact.value}`).join(', ');
  return {
    prompt,
    story,
    data,
    unit,
    // The unit after the solved line: unlike `unit`, it may agree with the answer.
    solvedUnit: unit?.noun ? countUnit(value, unit.noun) : unit,
    tokens: [unknown()],
    text: [story?.en, prompt.en, facts].filter(Boolean).join(' '),
    answer: numberAnswer(value),
    full: lineText([...tokens, eq(), num('r', value)]),
    viz: { type: 'none' },
    steps,
    scene,
  };
}

// Two different items of a list.
export function pickTwo(list) {
  const first = pick(list);
  return [first, pick(list.filter((item) => item !== first))];
}

// Two bodies whose field differs, the bigger one first.
export function pickBigSmall(ids, field) {
  const [a, b] = pickTwo(ids);
  return BODIES[a][field] > BODIES[b][field] ? [a, b] : [b, a];
}

export const makeFrom = (makers) => () => pick(makers)();
