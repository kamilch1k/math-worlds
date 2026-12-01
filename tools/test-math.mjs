// Checks every topic against core/CONTRACTS.md: node tools/test-math.mjs (no dependencies).
// Answers are recomputed independently by parsing each line's text and evaluating it exactly.
import { GROUPS, TOPICS, topicById, makeProblem, checkAnswer } from '../core/math.js';

const RUNS = 300;
const MAX_OBJECTS = 100;
const MAX_SLICES = 12;
const MIN_STEPS = 2;
const MAX_STEPS = 5;
const ROLES = new Set(['num', 'op', 'eq', 'x', 'q', 'coef', 'frac', 'paren']);
const TINTS = new Set(['a', 'b', 'x', 'good', 'dim']);
const SHAPES = new Set(['round', 'bar']);
const LEGACY_IDS = ['add10', 'sub10', 'add20', 'sub20', 'add100', 'sub100', 'missing', 'times', 'divide', 'mix'];
const PLAIN_FACTS = new Set(['add10', 'sub10', 'times', 'divide', 'mix', 'add100', 'sub100']);
const FRACTION_ANSWERS = new Set(['frac-read', 'frac-add', 'frac-sub', 'frac-add-diff']);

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
};
const PRECEDENCE = { '+': 1, '−': 1, '×': 2, ':': 2, '/': 3 };
const same = (p, q) => p.n === q.n && p.d === q.d;

// Shunting-yard over one side of a line; 'x' and '?' are the unknown, '3x' is 3 × x.
function evaluate(text, unknown) {
  const parts = text.match(/\d+|[x?()+−×:/]/g) ?? [];
  const values = [];
  const ops = [];
  const reduce = () => {
    const sign = ops.pop();
    const right = values.pop();
    values.push(ARITH[sign](values.pop(), right));
  };
  const pushOp = (sign) => {
    while (ops.length && ops.at(-1) !== '(' && PRECEDENCE[ops.at(-1)] >= PRECEDENCE[sign]) reduce();
    ops.push(sign);
  };
  let afterValue = false;
  for (const part of parts) {
    const isValue = /\d/.test(part) || part === 'x' || part === '?';
    if (isValue && afterValue) pushOp('×');
    if (/\d/.test(part)) values.push(rational(Number(part)));
    else if (part === 'x' || part === '?') values.push(unknown);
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

// Whole-line text without spaces, built here from tokens on its own.
const squash = (tokens) => tokens.map((t) => (t.role === 'frac' ? t.frac.join('/') : t.text)).join('').replace(/\s+/g, '');

function lineHolds(tokens, answer) {
  const text = squash(tokens);
  if (!text.includes('=')) return true;
  const [left, right] = text.split('=');
  const value = answerValue(answer);
  const l = evaluate(left, value);
  const r = evaluate(right, value);
  return Boolean(l && r && same(l, r));
}

function checkTokens(tokens, context) {
  const ids = tokens.map((t) => t.id);
  check(new Set(ids).size === ids.length, 'token ids repeat in a line', context);
  for (const token of tokens) {
    check(ROLES.has(token.role), `bad role ${token.role}`, context);
    if (token.role === 'frac') {
      check(token.frac.length === 2 && token.frac.every((v) => v === '?' || (Number.isInteger(v) && v >= 0)), 'bad fraction token', context);
    } else {
      check(typeof token.text === 'string' && token.text.length > 0, 'token without text', context);
    }
    if (token.role === 'num') {
      const value = Number(token.text.replace(/^[+−×:]\s*/, ''));
      check(Number.isInteger(value) && value >= 0, 'number token is not a whole number', context);
    }
  }
}

const tinted = (list) => list.every((g) => Number.isInteger(g.n) && g.n > 0 && TINTS.has(g.tint));

function checkViz(spec, answer, context) {
  const fine = (ok, what) => check(ok, `viz ${spec.type}: ${what}`, { spec, ...context });
  switch (spec.type) {
    case 'count':
      fine(tinted(spec.groups), 'groups');
      fine(spec.groups.reduce((sum, g) => sum + g.n, 0) <= MAX_OBJECTS, 'too many objects');
      break;
    case 'take':
      fine(Number.isInteger(spec.n) && spec.n <= MAX_OBJECTS && spec.remove >= 0 && spec.remove <= spec.n, 'counts');
      break;
    case 'array':
      fine(spec.rows >= 1 && spec.cols >= 1 && spec.rows * spec.cols <= MAX_OBJECTS, 'size');
      break;
    case 'share':
      fine(spec.n <= MAX_OBJECTS && spec.groups >= 1 && spec.n % spec.groups === 0, 'uneven share');
      fine(spec.pick === undefined || (spec.pick >= 0 && spec.pick < spec.groups), 'pick');
      break;
    case 'fraction':
      fine(SHAPES.has(spec.shape) && spec.wholes.length > 0, 'shape');
      for (const w of spec.wholes) {
        fine(Number.isInteger(w.d) && w.d >= 2 && w.d <= MAX_SLICES && tinted(w.parts), 'whole');
        fine(w.parts.reduce((sum, p) => sum + p.n, 0) <= w.d, 'more parts than slices');
      }
      break;
    case 'balance': {
      const x = answer.value;
      const side = (p) => p.x * x + p.units - (p.minus ?? 0);
      const counts = [spec.left, spec.right].flatMap((p) => [p.x, p.units, p.minus ?? 0]);
      fine(counts.every((n) => Number.isInteger(n) && n >= 0 && n <= MAX_OBJECTS), 'pan counts');
      fine(side(spec.left) === side(spec.right), 'scales are not level');
      fine(spec.xValue === undefined || spec.xValue === x, 'xValue is not the answer');
      break;
    }
    case 'none':
      break;
    default:
      fine(false, 'unknown type');
  }
}

// The '?' box may stay in the last line ('? = 7'), but no fraction is left half unknown.
function answerShown(tokens, answer) {
  if (tokens.some((t) => t.frac && t.frac.includes('?'))) return false;
  if (answer.kind === 'fraction') return tokens.some((t) => t.frac && t.frac[0] === answer.n && t.frac[1] === answer.d);
  const text = String(answer.value);
  return tokens.some((t) => (t.role === 'num' && t.text === text) || (t.frac && t.frac.includes(answer.value)));
}

function checkSteps(problem, context) {
  const { steps } = problem;
  check(steps === null || (steps.length >= MIN_STEPS && steps.length <= MAX_STEPS), 'step count', context);
  if (!steps) return;
  check(JSON.stringify(steps[0].tokens) === JSON.stringify(problem.tokens), 'first step is not the shown problem', context);
  check(answerShown(steps.at(-1).tokens, problem.answer), 'last step does not show the answer', { ...context, last: squash(steps.at(-1).tokens) });
  steps.forEach((s, i) => {
    const where = { ...context, step: i, line: squash(s.tokens) };
    checkTokens(s.tokens, where);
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
    yes(String(answer.value));
    no(String(answer.value + 1));
    no(`${answer.value * 2}/2`);
  } else {
    yes(`${answer.n}/${answer.d}`);
    yes(`${answer.n * 2}/${answer.d * 2}`);
    if (answer.n % answer.d === 0) yes(String(answer.n / answer.d));
    no(`${answer.n + 1}/${answer.d}`);
    no(`${answer.n}/`);
    no(`${answer.n}/0`);
  }
  no('');
  no('/');
}

function checkProblem(topic, problem) {
  const context = { topic: topic.id, text: problem.text };
  const { answer } = problem;
  check(problem.topic === topic.id, 'problem.topic is wrong', context);
  check(problem.prompt === null || Boolean(problem.prompt.ru && problem.prompt.en), 'prompt needs ru and en', context);
  check(squash(problem.tokens) === problem.text.replace(/\s+/g, ''), 'text does not match tokens', context);
  check(typeof problem.full === 'string' && !problem.full.includes('?'), 'full line', { ...context, full: problem.full });
  checkTokens(problem.tokens, context);
  if (answer.kind === 'number') {
    check(Number.isInteger(answer.value) && answer.value >= 0, 'number answer is not whole', context);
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
  checkViz(problem.viz, answer, context);
  check(PLAIN_FACTS.has(topic.id) || problem.steps !== null, 'topic needs steps', context);
  checkSteps(problem, context);
  checkAnswers(problem, context);
}

check(new Set(TOPICS.map((t) => t.id)).size === TOPICS.length, 'topic ids repeat', {});
for (const id of LEGACY_IDS) check(topicById(id).id === id, `legacy topic ${id} missing`, {});
for (const topic of TOPICS) {
  check(GROUPS.some((g) => g.id === topic.group), 'topic group missing', { id: topic.id });
  check(Boolean(topic.sign && topic.name.ru && topic.name.en), 'topic sign or name', { id: topic.id });
  let previous;
  for (let run = 0; run < RUNS; run += 1) {
    const problem = makeProblem(topic.id, previous);
    check(!previous || problem.text !== previous.text || problem.full !== previous.full, 'same problem twice in a row', { id: topic.id });
    checkProblem(topic, problem);
    previous = problem;
  }
}

if (failures.length) {
  console.log(`FAIL (${failures.length}${failures.length === 40 ? '+' : ''})\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`ok: ${TOPICS.length} topics × ${RUNS} problems in ${GROUPS.length} groups`);
