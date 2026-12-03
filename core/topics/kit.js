// Shared builders for the topic modules: random numbers, tokens, explanation steps and the
// problem object, all in the shapes core/CONTRACTS.md describes.

export const PLUS = '+';
export const MINUS = '−';
export const TIMES = '×';
export const DIVIDE = ':';

const APPLY = {
  [PLUS]: (a, b) => a + b,
  [MINUS]: (a, b) => a - b,
  [TIMES]: (a, b) => a * b,
  [DIVIDE]: (a, b) => a / b,
};

const SIGN_WORD = {
  [PLUS]: { ru: 'плюс', en: 'plus' },
  [MINUS]: { ru: 'минус', en: 'minus' },
  [TIMES]: { ru: 'умножение', en: 'times' },
  [DIVIDE]: { ru: 'деление', en: 'divide' },
};

export const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const coin = () => Math.random() < 0.5;
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** A random top for the bottom d that makes a fraction in lowest terms. */
export function coprimeBelow(d) {
  let n;
  do {
    n = rand(1, d - 1);
  } while (gcd(n, d) !== 1);
  return n;
}
export const apply = (sign, a, b) => APPLY[sign](a, b);

// A term carries its own sign in equations ('+ 5'); the first term on a side has none.
const signed = (sign, text) => (sign ? `${sign} ${text}` : `${text}`);

export const num = (id, value, sign = '') => ({ id, text: signed(sign, value), role: 'num' });
export const op = (id, text) => ({ id, text, role: 'op' });
export const eq = () => ({ id: 'eq', text: '=', role: 'eq' });
export const unknown = () => ({ id: 'q', text: '?', role: 'q' });
export const ex = (id, sign = '') => ({ id, text: signed(sign, 'x'), role: 'x' });
export const coef = (id, value, sign = '') => ({ id, text: signed(sign, value), role: 'coef' });
export const frac = (id, n, d) => ({ id, frac: [n, d], role: 'frac' });
// Top and bottom both divided by `by` (a number or '?'): (12 : 6) over (18 : 6).
export const dividedFrac = (id, n, d, by) => ({ ...frac(id, n, d), by });
export const paren = (id, text) => ({ id, text, role: 'paren' });

export const numberAnswer = (value) => ({ kind: 'number', value });
export const fractionAnswer = (n, d) => ({ kind: 'fraction', n, d });

const ANSWER_ID = 'r';

const answerToken = (answer) => (answer.kind === 'number'
  ? num(ANSWER_ID, answer.value)
  : frac(ANSWER_ID, answer.n, answer.d));

function tokenText(token) {
  if (token.role !== 'frac') return token.text;
  const parts = token.by === undefined ? token.frac : token.frac.map((part) => `(${part} ${DIVIDE} ${token.by})`);
  return parts.join('/');
}

// No space after a coefficient ('3x') or an opening bracket, none before a closing one.
const tight = (before, after) => before.role === 'coef' || before.text === '(' || after.text === ')';

export function lineText(tokens) {
  return tokens.map((token, i) => (i > 0 && !tight(tokens[i - 1], token) ? ' ' : '') + tokenText(token)).join('');
}

export const sideOf = (tokens, left) => {
  const at = tokens.findIndex((token) => token.role === 'eq');
  return left ? tokens.slice(0, at) : tokens.slice(at + 1);
};

// Swaps the run of tokens with these ids for the inserted ones. Every removed token flies into
// the first inserted one, which is the merge animation of the explanation player.
export function replace(tokens, ids, inserted) {
  const at = tokens.findIndex((token) => ids.includes(token.id));
  const rest = tokens.filter((token) => !ids.includes(token.id));
  const kept = new Set(inserted.map((token) => token.id));
  rest.splice(at, 0, ...inserted);
  const into = Object.fromEntries(ids.filter((id) => !kept.has(id)).map((id) => [id, inserted[0].id]));
  return { tokens: rest, into };
}

/** Puts the answer in place of the '?' box. */
export const solved = (tokens, answer) => replace(tokens, ['q'], [answerToken(answer)]);

// The answer written into the problem line: the '?' box, or the '?' parts of a fraction.
function fillAnswer(tokens, answer) {
  const parts = answer.kind === 'number' ? [answer.value, answer.value] : [answer.n, answer.d];
  return tokens.map((token) => {
    if (token.role === 'q') return answerToken(answer);
    if (token.role !== 'frac') return token;
    return { ...token, frac: token.frac.map((value, i) => (value === '?' ? parts[i] : value)) };
  });
}

export function step(tokens, say, extra = {}) {
  const defined = Object.entries(extra).filter(([, value]) => value !== undefined);
  return { tokens, say, ...Object.fromEntries(defined) };
}

export const calcSay = (calc, value) => ({ ru: `${calc} = ${value}.`, en: `${calc} = ${value}.` });

/** "Перенос через знак равно": the term crosses '=' and its sign turns into the opposite one. */
export function moveSay(what, from, to) {
  return {
    ru: `Переносим ${what} через знак «=» — ${SIGN_WORD[from].ru} меняется на ${SIGN_WORD[to].ru}.`,
    en: `Move ${what} across the “=”: ${SIGN_WORD[from].en} turns into ${SIGN_WORD[to].en}.`,
  };
}

export function problem({ prompt = null, tokens, answer, full, viz, steps = null }) {
  return {
    prompt,
    tokens,
    text: lineText(tokens),
    answer,
    full: full ?? lineText(fillAnswer(tokens, answer)),
    viz,
    steps,
  };
}
