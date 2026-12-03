import { el } from './dom.js';

// Smallest font a line may shrink to before it is allowed to overflow.
const MIN_FONT_PX = 16;
// A term's own sign ('− x'), drawn upright even when the term is styled.
const SIGNED = /^([+−]) (.+)$/;
const PAREN_CLASS = { '(': 'open', ')': 'close' };
// A number with an optional bracket, minus and degree unit: '−3', '(−3)', '−5°', '−12 °C', or a lone typed '−'.
const NUMBER = /^(\(?)([−-]?)(\d[\d.,]*)?( ?°C?)?(\)?)$/;

/** Text of a token or fraction part; negative numbers get a real minus sign and quiet brackets. */
function textNode(text, className) {
  const node = el('span', className);
  const number = NUMBER.exec(text);
  if (!number || !(number[2] || number[3])) {
    node.textContent = text;
    return node;
  }
  const [, open, minus, digits = '', unit, close] = number;
  if (open) node.append(el('span', 'tok-bracket', open));
  if (minus) node.append(el('span', 'tok-neg', '−'));
  node.append(digits);
  if (unit) node.append(el('span', 'tok-unit', unit.trim()));
  if (close) node.append(el('span', 'tok-bracket', close));
  return node;
}

// '?' is the unknown, '' a part the kid has not typed yet: both show as a dashed box.
function part(value) {
  const text = String(value);
  if (text === '?' || text === '') return el('span', 'tok-box', text);
  return textNode(text, 'frac-part');
}

// A part of a fraction that is being reduced: '12 : 6'.
function dividedPart(value, by) {
  const node = el('span', 'frac-by');
  const divisor = el('span', 'tok-by', ':');
  divisor.append(part(by));
  node.append(part(value), divisor);
  return node;
}

function fraction([n, d], by) {
  const node = el('span', 'frac');
  const side = (value) => (by === undefined ? part(value) : dividedPart(value, by));
  node.append(side(n), el('span', 'frac-bar'), side(d));
  return node;
}

/** Builds the visible content of a token (number, sign, stacked fraction, '?' box). */
export function tokenContent(token) {
  if (token.frac) return fraction(token.frac, token.by);
  if (token.role === 'q') return part('?');
  const signed = SIGNED.exec(token.text);
  if (!signed) return textNode(token.text, 'tok-text');
  const node = textNode(signed[2], 'tok-text');
  node.prepend(el('span', 'tok-sign', signed[1]), ' ');
  return node;
}

/** A line that is just the '?' box, as word problems have: their question is in words. */
export const isOnlyUnknown = (tokens) => tokens.length === 1 && tokens[0].role === 'q';

// Two tokens look the same when their content is the same; the explanation cross-fades the rest.
export function sameLook(a, b) {
  return a.text === b.text && String(a.frac) === String(b.frac) && a.by === b.by && a.role === b.role;
}

/** One token: a span with its role as a class and an inner span the explanation animates. */
export function tokenNode(token) {
  const node = el('span', `tok ${token.role}`);
  if (token.role === 'paren') node.classList.add(PAREN_CLASS[token.text]);
  node.dataset.id = token.id;
  const inner = el('span', 'tok-in');
  inner.append(tokenContent(token));
  node.append(inner);
  return node;
}

/** Replaces the line's content with the tokens; returns a Map of id -> node. */
export function renderTokens(row, tokens) {
  const nodes = new Map();
  row.replaceChildren(...tokens.map((token) => {
    const node = tokenNode(token);
    nodes.set(token.id, node);
    return node;
  }));
  return nodes;
}

/** A row of tokens inside a box that centres it; the row is what gets measured. */
export function tokenLine(className) {
  const box = el('div', className);
  const row = el('div', 'toks');
  box.append(row);
  return { box, row };
}

// Font size (px) at which the row fits the box, starting from the CSS size and only shrinking.
export function fittingFont(box, row) {
  box.style.fontSize = '';
  const cssSize = parseFloat(getComputedStyle(box).fontSize);
  const room = box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) * 2;
  const width = row.getBoundingClientRect().width;
  if (!width || width <= room) return cssSize;
  return Math.max(MIN_FONT_PX, Math.floor(cssSize * room / width));
}

/** Shrinks the box's font until its row fits (no-op while hidden). */
export function fitLine(box, row) {
  if (!box.clientWidth) return;
  box.style.fontSize = `${fittingFont(box, row)}px`;
}
