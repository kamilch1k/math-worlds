// Checks for the fraction-reducing topics, used by tools/test-math.mjs. Common divisors are found by
// trying every number, so nothing here leans on the gcd the topics use.
import { checkAnswer, canSimplifyMore } from '../core/math.js';

const MAX_SLICES = 12;
const BIG_TOTAL = { min: 14, max: 100 };
// The biggest common divisor of a problem; one division never goes past MAX_MOVE.
const MAX_COMMON = { 'frac-simplify': 6, 'frac-simplify-big': 15, 'frac-gcd': 12 };
const MAX_MOVE = 12;

export const SIMPLIFY_IDS = new Set(Object.keys(MAX_COMMON));

function biggestDivisor(n, d) {
  let best = 1;
  for (let k = 2; k <= Math.min(n, d); k += 1) if (n % k === 0 && d % k === 0) best = k;
  return best;
}

const sameValue = (n, d, p, q) => n * q === p * d;

// Typed answers: only lowest terms count; other equal fractions are a hint, not a miss.
function checkTyping(problem, n, d, common, fine) {
  const top = n / common;
  const bottom = d / common;
  const exact = `${top}/${bottom}`;
  fine(checkAnswer(problem, exact) && !canSimplifyMore(problem, exact), `lowest terms ${exact} not accepted`);
  const unreduced = [`${n}/${d}`, `${top * 2}/${bottom * 2}`, `${top * 7}/${bottom * 7}`];
  for (let k = 2; k < common; k += 1) if (common % k === 0) unreduced.push(`${n / k}/${d / k}`);
  for (const input of unreduced) {
    fine(!checkAnswer(problem, input), `unreduced ${input} accepted`);
    fine(canSimplifyMore(problem, input), `no "simplify more" for ${input}`);
  }
  for (const input of [`${top + 1}/${bottom}`, `${n}/${d + 1}`, `${top}`, `${bottom}/${top}`, `${top}/`, `${top}/0`, '0/0', '']) {
    fine(!checkAnswer(problem, input) && !canSimplifyMore(problem, input), `wrong input "${input}" not a plain miss`);
  }
}

// Every divided fraction divides evenly, the divisions chain down to lowest terms, and every
// picture shows the same value as the fraction asked about.
function checkMoves(problem, n, d, common, fine) {
  const moves = [];
  for (const step of problem.steps) {
    for (const token of step.tokens.filter((t) => t.by !== undefined && t.by !== '?')) {
      const [top, bottom] = token.frac;
      fine(top % token.by === 0 && bottom % token.by === 0, `${top}/${bottom} does not divide by ${token.by}`);
      fine(sameValue(top, bottom, n, d), `${top}/${bottom} is not ${n}/${d}`);
      if (token.by <= MAX_MOVE && !moves.some((move) => move.top === top)) moves.push({ top, bottom, by: token.by });
    }
  }
  // The divisor topic ends on the whole divisor at once; the moves before it make it up.
  if (problem.topic === 'frac-gcd' && moves.length > 1 && moves.at(-1).top === n) moves.pop();
  let top = n;
  let bottom = d;
  for (const move of moves) {
    fine(move.top === top && move.bottom === bottom, `division of ${move.top}/${move.bottom} does not follow ${top}/${bottom}`);
    top /= move.by;
    bottom /= move.by;
  }
  fine(moves.length >= 1 && moves.length <= 2, `${moves.length} divisions`);
  fine(top === n / common && bottom === d / common, `divisions end on ${top}/${bottom}`);
  fine(biggestDivisor(top, bottom) === 1, `${top}/${bottom} can still be divided`);
}

function checkPictures(problem, n, d, fine) {
  fine((problem.viz.type === 'fraction') === d <= MAX_SLICES, 'picture only when the slices stay readable');
  const specs = [problem.viz, ...problem.steps.map((step) => step.viz)].filter((spec) => spec?.type === 'fraction');
  for (const spec of specs) {
    const [w] = spec.wholes;
    const filled = w.parts.reduce((sum, part) => sum + part.n, 0);
    fine(spec.wholes.length === 1 && sameValue(filled, w.d, n, d), `picture ${filled}/${w.d} is not ${n}/${d}`);
  }
}

export function checkSimplify(problem, fine) {
  const [n, d] = problem.tokens[0].frac;
  const common = biggestDivisor(n, d);
  const { answer, topic } = problem;
  fine(n > 0 && n < d, 'not a proper fraction');
  fine(common > 1 && common <= MAX_COMMON[topic], `common divisor ${common} out of range`);
  if (topic === 'frac-simplify') fine(d <= MAX_SLICES, 'small fraction too big');
  if (topic === 'frac-simplify-big') fine(d >= BIG_TOTAL.min && d <= BIG_TOTAL.max, 'big fraction out of range');
  if (topic === 'frac-gcd') {
    fine(answer.value === common, `answer ${answer.value} is not the biggest common divisor ${common}`);
    for (let k = 1; k < common; k += 1) fine(!checkAnswer(problem, String(k)), `smaller number ${k} accepted`);
  } else {
    fine(answer.lowest === true, 'answer must ask for lowest terms');
    fine(sameValue(answer.n, answer.d, n, d), 'answer value differs');
    fine(biggestDivisor(answer.n, answer.d) === 1, 'answer is not in lowest terms');
    checkTyping(problem, n, d, common, fine);
  }
  checkMoves(problem, n, d, common, fine);
  checkPictures(problem, n, d, fine);
}
