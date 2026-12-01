// Builders for the 3D picture specs (VizSpec in core/CONTRACTS.md). Groups and parts are
// written as [n, tint] pairs; empty ones are dropped so the picture has no blank gaps.
import { PLUS, MINUS, TIMES } from './kit.js';

const SHAPES = ['round', 'round', 'bar'];

const tinted = (pairs) => pairs.filter(([n]) => n > 0).map(([n, tint]) => ({ n, tint }));

export const count = (...groups) => ({ type: 'count', groups: tinted(groups) });
export const take = (n, remove) => ({ type: 'take', n, remove });
export const array = (rows, cols) => ({ type: 'array', rows, cols });

export const share = (n, groups, pick) => (pick === undefined
  ? { type: 'share', n, groups }
  : { type: 'share', n, groups, pick });

// The picture of one action a ± × : b.
export function factViz(a, sign, b) {
  if (sign === PLUS) return count([a, 'a'], [b, 'b']);
  if (sign === MINUS) return take(a, b);
  if (sign === TIMES) return array(a, b);
  return share(a, b);
}

export const randomShape = () => SHAPES[Math.floor(Math.random() * SHAPES.length)];
export const whole = (d, ...parts) => ({ d, parts: tinted(parts) });
export const fraction = (shape, ...wholes) => ({ type: 'fraction', wholes, shape });

// `minus` (extension): units taken away from a pan, as in x − 3; drawn as missing units.
export const pan = (x, units, minus = 0) => (minus ? { x, units, minus } : { x, units });

export const balance = (left, right, xValue) => (xValue === undefined
  ? { type: 'balance', left, right }
  : { type: 'balance', left, right, xValue });
