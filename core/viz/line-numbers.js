import { inkFor, signedText, textWidth, LABEL_STEPS } from './scale-picture.js';

// Which numbers a number line writes under itself, how big, and in which of two rows.
// A number is at least this share of the line's length (plus LINE_EXTRA) tall, so it still reads
// when a phone shrinks a long line; when every number cannot be that big, only every 2nd or 5th is written.
const MIN_SHARE = 1 / 16;
const LINE_EXTRA = 3;
// The widest number takes this share of the room between two written numbers, up to MAX_SIZE.
const FILL = 0.8;
const MAX_SIZE = 2;
const ZERO_GROW = 1.2;
const ROWS = 2;
// Space kept between two numbers in a row, as a share of their size.
const GAP_SHARE = 0.3;

export function numberLayout(min, max) {
  const widest = Math.max(textWidth(signedText(min)), textWidth(signedText(max)));
  const sizeFor = (step) => Math.min(MAX_SIZE, (FILL * step) / widest);
  const wanted = (max - min + LINE_EXTRA) * MIN_SHARE;
  const step = LABEL_STEPS.find((s) => sizeFor(s) >= wanted) ?? LABEL_STEPS[LABEL_STEPS.length - 1];
  return { step, size: sizeFor(step), rows: ROWS, zeroGrow: ZERO_GROW };
}

function overlaps(row, from, to, gap) {
  return row.some(([a, b]) => from < b + gap && to > a - gap);
}

/**
 * Labels for syncLabels: the marker, hop ends and 0 always (in the first row they fit, else the
 * second), then every `step` where it fits in the first row. `top` is the first row's centre line.
 */
export function numberEntries(spec, layout, top) {
  const { min, max, zero = true } = spec;
  const keys = new Set([spec.marker, ...(spec.hops ?? []).flatMap((hop) => [hop.from, hop.to])]);
  if (zero && min <= 0 && max >= 0) keys.add(0);
  const regular = [];
  for (let n = Math.ceil(min / layout.step) * layout.step; n <= max; n += layout.step) if (!keys.has(n)) regular.push(n);
  const rows = Array.from({ length: layout.rows }, () => []);
  const entries = [];
  const put = (n, key) => {
    const size = zero && n === 0 ? layout.size * layout.zeroGrow : layout.size;
    const half = (textWidth(signedText(n)) * size) / 2;
    const free = rows.findIndex((row) => !overlaps(row, n - half, n + half, GAP_SHARE * size));
    if (free < 0 && !key) return;
    const row = free < 0 ? rows.length - 1 : free;
    if (!key && row > 0) return;
    rows[row].push([n - half, n + half]);
    entries.push({ text: signedText(n), colour: inkFor(n), x: n, y: top - size / 2 - row * layout.size, size });
  };
  [...keys].filter((n) => n >= min && n <= max).sort((a, b) => a - b).forEach((n) => put(n, true));
  regular.forEach((n) => put(n, false));
  return entries;
}
