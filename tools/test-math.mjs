// Checks every topic against core/CONTRACTS.md: node tools/test-math.mjs (no dependencies).
// Answers are recomputed independently by parsing each line's text and evaluating it exactly.
import { GROUPS, TOPICS, topicById, makeProblem, checkAnswer } from '../core/math.js';
import { checkVizSpec, cellCount } from './viz-spec-checks.mjs';
import { checkSimplify, SIMPLIFY_IDS } from './simplify-checks.mjs';
import { TABLE_NUMBERS, LEARN_TASKS } from '../core/topics/tables.js';

const RUNS = 300;
const MIN_STEPS = 2;
const MAX_STEPS = 5;
const ROLES = new Set(['num', 'op', 'eq', 'x', 'q', 'coef', 'frac', 'paren']);
const LEGACY_IDS = ['add10', 'sub10', 'add20', 'sub20', 'add100', 'sub100', 'missing', 'times', 'divide', 'mix'];
const PLAIN_FACTS = new Set(['add10', 'sub10', 'times', 'divide', 'mix', 'add100', 'sub100']);
const FRACTION_ANSWERS = new Set(['frac-read', 'frac-add', 'frac-sub', 'frac-add-diff', 'frac-simplify', 'frac-simplify-big']);
const SIGNED_GROUP = 'neg';
// A number token: an optional own sign ('− 5'), then the number; signed topics also write −4 and (−4).
const NUMBER_TEXT = /^(?:[+−×:] )?(?:\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*|\(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+\)[⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/;
const SIGNED_TEXT = /^(?:[+−×:] )?(?:−?\d+|\(−\d+\))$/;
// What the geometry picture measures, and where a walk picture stands at the end.
const MEASURED = {
  perimeter: (spec) => 2 * (spec.rects[0].w + spec.rects[0].h),
  area: cellCount,
  'area-shape': cellCount,
  side: (spec) => spec.rects[0][spec.ask],
};
const STANDS_AT = {
  line: (spec) => [spec.marker],
  thermo: (spec) => [spec.value],
  coords: (spec) => [spec.walker.x, spec.walker.y],
};

// Wording that has slipped before: '1 clam' after a verb of motion, '1 groups', 'a 8 by 4'.
const BAD_WORDING = [/(?:на|проходишь|ещё) 1 клетка (?:вправо|влево|вверх|вниз)/, /(?<!\d)1 groups/, /\ba (?:8\d*|11|18)\b/];

const failures = [];
function check(ok, message, context) {
  if (!ok && failures.length < 40) failures.push(`${message}\n    ${JSON.stringify(context)}`);
}

// Exact rational numbers, kept reduced.
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
function rational(n, d = 1) {
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}
const ARITH = {
  '+': (p, q) => rational(p.n * q.d + q.n * p.d, p.d * q.d),
  '−': (p, q) => rational(p.n * q.d - q.n * p.d, p.d * q.d),
  '×': (p, q) => rational(p.n * q.n, p.d * q.d),
  ':': (p, q) => rational(p.n * q.d, p.d * q.n),
  '/': (p, q) => rational(p.n * q.d, p.d * q.n),
  '^': (p, q) => rational(p.n ** q.n, p.d ** q.n),
};
const PRECEDENCE = { '+': 1, '−': 1, '×': 2, ':': 2, '/': 3, '^': 4 };
// 2³ is 2^3: superscript digits become a power sign and plain digits.
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const unsuper = (text) => text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => `^${[...run].map((c) => SUPERSCRIPT.indexOf(c)).join('')}`);
const same = (p, q) => p.n === q.n && p.d === q.d;

// Shunting-yard over one side of a line; '?' and the letters x, y, P, S are the unknown, '3x' is 3 × x,
// and a '−' with no value before it is a negative sign (−4, (−3)).
const UNKNOWN = /^[xyPS?]$/;
function evaluate(text, unknown) {
  const parts = unsuper(text).match(/\d+|[xyPS?()+−×:/^]/g) ?? [];
  const values = [];
  const ops = [];
  const reduce = () => {
    const sign = ops.pop();
    const right = values.pop();
    values.push(ARITH[sign](values.pop(), right));
  };
  const pushOp = (sign) => {
    // '^' groups to the right; the others to the left.
    while (ops.length && ops.at(-1) !== '(' && PRECEDENCE[ops.at(-1)] >= PRECEDENCE[sign] + (sign === '^' ? 1 : 0)) reduce();
    ops.push(sign);
  };
  let afterValue = false;
  for (const part of parts) {
    const isValue = /\d/.test(part) || UNKNOWN.test(part);
    if (isValue && afterValue) pushOp('×');
    if (part === '−' && !afterValue) values.push(rational(0));
    if (/\d/.test(part)) values.push(rational(Number(part)));
    else if (UNKNOWN.test(part)) values.push(unknown);
    else if (part === '(') ops.push(part);
    else if (part === ')') {
      while (ops.at(-1) !== '(') reduce();
      ops.pop();
    } else pushOp(part);
    afterValue = isValue || part === ')';
  }
  while (ops.length) reduce();
  return values.length === 1 ? values[0] : null;
}

const answerValue = (answer) => (answer.kind === 'number' ? rational(answer.value) : rational(answer.n, answer.d));

// Whole-line text without spaces, built here from tokens on its own. A fraction being reduced
// (`by`) is (12:6)/(18:6).
function tokenText(token) {
  if (token.role !== 'frac') return token.text;
  return (token.by === undefined ? token.frac : token.frac.map((part) => `(${part}:${token.by})`)).join('/');
}
const squash = (tokens) => tokens.map(tokenText).join('').replace(/\s+/g, '');

function lineHolds(tokens, answer) {
  const text = squash(tokens);
  if (!text.includes('=')) return true;
  const [left, right] = text.split('=');
  const value = answerValue(answer);
  const l = evaluate(left, value);
  const r = evaluate(right, value);
  return Boolean(l && r && same(l, r));
}

function checkTokens(tokens, context, signed) {
  const ids = tokens.map((t) => t.id);
  check(new Set(ids).size === ids.length, 'token ids repeat in a line', context);
  tokens.forEach((token, i) => {
    check(ROLES.has(token.role), `bad role ${token.role}`, context);
    if (token.role === 'frac') {
      check(token.frac.length === 2 && token.frac.every((v) => v === '?' || (Number.isInteger(v) && v >= 0)), 'bad fraction token', context);
      check(token.by === undefined || token.by === '?' || (Number.isInteger(token.by) && token.by > 1), 'bad divisor', context);
    } else {
      check(typeof token.text === 'string' && token.text.length > 0, 'token without text', context);
    }
    if (token.role === 'num') {
      check((signed ? SIGNED_TEXT : NUMBER_TEXT).test(token.text), `bad number token "${token.text}"`, context);
      const afterSign = tokens[i - 1]?.role === 'op';
      // (2³)² is a power of a power; other brackets around a number only follow a sign.
      check(!token.text.startsWith('(') || afterSign || /^\(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]+\)/.test(token.text), 'bracketed number not after a sign', context);
      check(!token.text.startsWith('−') || !afterSign, 'negative number after a sign needs brackets', context);
    }
  });
}

function checkViz(spec, answer, context) {
  checkVizSpec(spec, answer, (ok, what) => check(ok, `viz ${spec.type}: ${what}`, { spec, ...context }));
}

// Written the way the play card writes it: −4 with U+2212.
const shown = (value) => (value < 0 ? `−${-value}` : String(value));

// The '?' box may stay in the last line ('? = 7'), but no fraction is left half unknown.
function answerShown(tokens, answer) {
  if (tokens.some((t) => t.frac && t.frac.includes('?'))) return false;
  if (answer.kind === 'fraction') return tokens.some((t) => t.frac && t.frac[0] === answer.n && t.frac[1] === answer.d);
  const text = shown(answer.value);
  return tokens.some((t) => (t.role === 'num' && t.text === text) || t.by === answer.value || t.frac?.includes(answer.value));
}

function checkSteps(problem, context, signed) {
  const { steps } = problem;
  check(steps === null || (steps.length >= MIN_STEPS && steps.length <= MAX_STEPS), 'step count', context);
  if (!steps) return;
  check(JSON.stringify(steps[0].tokens) === JSON.stringify(problem.tokens), 'first step is not the shown problem', context);
  check(answerShown(steps.at(-1).tokens, problem.answer), 'last step does not show the answer', { ...context, last: squash(steps.at(-1).tokens) });
  steps.forEach((s, i) => {
    const where = { ...context, step: i, line: squash(s.tokens) };
    checkTokens(s.tokens, where, signed);
    check(lineHolds(s.tokens, problem.answer), 'step line is not true', where);
    check(Boolean(s.say?.ru && s.say?.en), 'step without ru/en say', where);
    const ids = new Set(s.tokens.map((t) => t.id));
    for (const id of s.focus ?? []) check(ids.has(id), `focus ${id} missing`, where);
    const before = new Set(i > 0 ? steps[i - 1].tokens.map((t) => t.id) : []);
    for (const [from, to] of Object.entries(s.into ?? {})) {
      check(before.has(from) && !ids.has(from), `into source ${from} is not a gone token`, where);
      check(ids.has(to), `into target ${to} missing`, where);
    }
    if (s.viz) checkViz(s.viz, problem.answer, where);
  });
}

function checkAnswers(problem, context) {
  const { answer } = problem;
  const yes = (input) => check(checkAnswer(problem, input), `rejects right input "${input}"`, context);
  const no = (input) => check(!checkAnswer(problem, input), `accepts wrong input "${input}"`, context);
  if (answer.kind === 'number') {
    const v = answer.value;
    yes(shown(v));
    if (v < 0) yes(`-${-v}`);
    if (v > 0 || !answer.signed) {
      no(`−${v}`);
      no(`-${v}`);
    }
    no(String(answer.value + 1));
    no(`${answer.value * 2}/2`);
  } else {
    yes(`${answer.n}/${answer.d}`);
    // Only a `lowest` answer refuses an equal fraction (checked by simplify-checks.mjs).
    if (!answer.lowest) yes(`${answer.n * 2}/${answer.d * 2}`);
    if (answer.n % answer.d === 0) yes(String(answer.n / answer.d));
    no(`${answer.n + 1}/${answer.d}`);
    no(`${answer.n}/`);
    no(`${answer.n}/0`);
  }
  no('');
  no('/');
}

// The picture holds the answer: geometry measures it, a walk ends on it.
function checkPictureAnswer(topic, problem, context) {
  const { answer, viz, steps } = problem;
  if (MEASURED[topic.id]) check(MEASURED[topic.id](viz) === answer.value, 'picture does not measure the answer', { ...context, viz });
  if (topic.group !== SIGNED_GROUP) return;
  const last = steps.at(-1).viz;
  check(STANDS_AT[last.type]?.(last).includes(answer.value), 'walk does not end on the answer', { ...context, last });
  const negative = answer.value < 0 || /−\d/.test(problem.text) || viz.points?.some((p) => p.x < 0 || p.y < 0);
  check(negative, 'no negative number in the problem', context);
  check(last.type !== 'line' || !problem.text.startsWith('0 '), 'a walk on the line starts at 0', context);
}

function checkProblem(topic, problem) {
  const context = { topic: topic.id, text: problem.text };
  const { answer } = problem;
  const signed = topic.group === SIGNED_GROUP;
  check(problem.topic === topic.id, 'problem.topic is wrong', context);
  check(problem.prompt === null || Boolean(problem.prompt.ru && problem.prompt.en), 'prompt needs ru and en', context);
  check(squash(problem.tokens) === problem.text.replace(/\s+/g, ''), 'text does not match tokens', context);
  check(typeof problem.full === 'string' && !problem.full.includes('?'), 'full line', { ...context, full: problem.full });
  check(!/-/.test(problem.text + problem.full), 'ASCII hyphen instead of −', { ...context, full: problem.full });
  checkTokens(problem.tokens, context, signed);
  check(signed === (answer.signed === true), 'only negative-number topics have signed answers', context);
  if (answer.kind === 'number') {
    check(Number.isInteger(answer.value) && (signed || answer.value >= 0), 'number answer is not whole', context);
    if (topic.group === 'eq') check(answer.value > 0, 'equation answer is not positive', context);
  } else {
    check(Number.isInteger(answer.n) && Number.isInteger(answer.d) && answer.n > 0 && answer.d > 0 && answer.n <= answer.d, 'fraction answer', context);
  }
  check(FRACTION_ANSWERS.has(topic.id) === (answer.kind === 'fraction'), 'answer kind', context);
  check(lineHolds(problem.tokens, answer), 'answer does not solve the problem', { ...context, answer });
  if (topic.id === 'frac-read') {
    const [w] = problem.viz.wholes;
    check(same(rational(w.parts[0].n, w.d), answerValue(answer)), 'coloured part is not the answer', context);
  }
  if (topic.id === 'frac-of') check(gcd(...problem.tokens[0].frac) === 1, 'fraction is not in lowest terms', context);
  checkViz(problem.viz, answer, context);
  if (SIMPLIFY_IDS.has(topic.id)) checkSimplify(problem, (ok, what) => check(ok, what, context));
  else check(!answer.lowest, 'only reducing asks for lowest terms', context);
  check(PLAIN_FACTS.has(topic.id) || problem.steps !== null, 'topic needs steps', context);
  checkSteps(problem, context, signed);
  const said = [problem.prompt, ...(problem.steps ?? []).map((s) => s.say)].flatMap((line) => (line ? [line.ru, line.en] : []));
  const slip = said.find((line) => BAD_WORDING.some((pattern) => pattern.test(line)));
  check(!slip, 'wrong wording', { ...context, slip });
  if (problem.steps) checkPictureAnswer(topic, problem, context);
  checkAnswers(problem, context);
}

check(new Set(TOPICS.map((t) => t.id)).size === TOPICS.length, 'topic ids repeat', {});
for (const id of LEGACY_IDS) check(topicById(id).id === id, `legacy topic ${id} missing`, {});
// Times tables live outside TOPICS: one learn topic per number and practice sets of any numbers.
const TABLE_IDS = [...TABLE_NUMBERS.map((n) => `learn-${n}`), ...TABLE_NUMBERS.map((n) => `table-${n}`), 'table-2-3-7', 'table-1-10',
  'table-1-missing', 'table-10-missing', 'table-1-divide', 'table-4-9-divide', 'table-2-10-mix'];
for (const id of ['learn-0', 'learn-11', 'table-', 'table-3-12', 'table-3-product', 'table-12-mix']) check(topicById(id).id !== id, `bad table id ${id} accepted`, {});

function runTopic(topic) {
  check(GROUPS.some((g) => g.id === topic.group), 'topic group missing', { id: topic.id });
  check(Boolean(topic.sign && topic.name.ru && topic.name.en), 'topic sign or name', { id: topic.id });
  let previous;
  for (let run = 0; run < RUNS; run += 1) {
    // A learning round restarts after its last task, so the index wraps like a new round.
    const index = topic.tasks ? run % topic.tasks : run;
    if (topic.tasks && index === 0) previous = undefined;
    const problem = makeProblem(topic.id, previous, index);
    check(!previous || problem.text !== previous.text || problem.full !== previous.full, 'same problem twice in a row', { id: topic.id });
    checkProblem(topic, problem);
    previous = problem;
  }
}

function checkLearnOrder(n) {
  const factors = Array.from({ length: LEARN_TASKS }, (_, index) => makeProblem(`learn-${n}`, undefined, index).answer.value / n);
  const inOrder = factors.slice(0, LEARN_TASKS / 2).every((k, i) => k === i + 1);
  const second = [...factors.slice(LEARN_TASKS / 2)].sort((a, b) => a - b);
  check(inOrder && second.every((k, i) => k === i + 1), 'learning is not 1..10 in order, then 1..10 shuffled', { n, factors });
}

for (const topic of TOPICS) runTopic(topic);
for (const id of TABLE_IDS) runTopic(topicById(id));
TABLE_NUMBERS.forEach(checkLearnOrder);

if (failures.length) {
  console.log(`FAIL (${failures.length}${failures.length === 40 ? '+' : ''})\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`ok: ${TOPICS.length} topics and ${TABLE_IDS.length} times-table topics × ${RUNS} problems in ${GROUPS.length} groups`);
