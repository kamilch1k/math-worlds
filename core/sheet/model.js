// The fill-in times table (look, gaps, from memory): its settings, cells, checking, learned marks and best times.
// No DOM here, so tools/test-sheet.mjs can run it.
import { load, save } from '../store.js';
import { isBetter } from '../timing.js';

export const WHOLE = 'all';
export const STEPS = ['look', 'gaps', 'memory'];
export const LIMITS = [9, 10];
export const DEFAULT_SHEET = { table: 2, step: 'look', shuffle: false, limit: 9, fromOne: false };

export const numbersTo = (limit) => Array.from({ length: limit }, (_, i) => i + 1);

export function normalizeSheet(raw) {
  const limit = LIMITS.includes(raw?.limit) ? raw.limit : DEFAULT_SHEET.limit;
  const number = Number.isInteger(raw?.table) && raw.table >= 1 ? Math.min(raw.table, limit) : DEFAULT_SHEET.table;
  return {
    table: raw?.table === WHOLE ? WHOLE : number,
    step: STEPS.includes(raw?.step) ? raw.step : DEFAULT_SHEET.step,
    shuffle: Boolean(raw?.shuffle),
    limit,
    fromOne: Boolean(raw?.fromOne),
  };
}

export const loadSheet = () => normalizeSheet(load('sheet', DEFAULT_SHEET));

export function saveSheet(patch) {
  const next = normalizeSheet({ ...loadSheet(), ...patch });
  save('sheet', next);
  return next;
}

// The whole table keeps its staircase, and the look step is for reading in order.
export const canShuffle = ({ table, step }) => table !== WHOLE && step !== 'look';

function shuffled(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// A table picked in the menu starts at the look step; ×10 needs the longer sheet.
export const pickedPatch = (table, limit) => ({ table, step: 'look', limit: table > limit ? LIMITS[1] : limit });

// One table runs from ×1. The whole table is a staircase: a column starts at its square (the facts before it
// are in the earlier columns), or at ×1 when asked.
function column(a, { table, limit, fromOne }) {
  const first = table === WHOLE && !fromOne ? a - 1 : 0;
  return { table: a, cells: numbersTo(limit).slice(first).map((b) => ({ a, b })) };
}

function hiddenCells(count, step, random) {
  if (step === 'look') return new Set();
  const all = Array.from({ length: count }, (_, i) => i);
  return new Set(step === 'memory' ? all : shuffled(all, random).slice(0, Math.ceil(count / 2)));
}

/** One go at a sheet: a column per table shown, the same cells in reading order, and which of them are boxes. */
export function createRun(settings, random = Math.random) {
  const tables = settings.table === WHOLE ? numbersTo(settings.limit) : [settings.table];
  const columns = tables.map((a) => column(a, settings));
  if (settings.shuffle && canShuffle(settings)) columns[0].cells = shuffled(columns[0].cells, random);
  const cells = columns.flatMap((each) => each.cells);
  const hidden = hiddenCells(cells.length, settings.step, random);
  cells.forEach((cell, index) => {
    Object.assign(cell, { index, answer: cell.a * cell.b, hidden: hidden.has(index), typed: '', counted: false });
  });
  return { columns, cells, total: hidden.size, checked: false, peeked: false };
}

export const isRight = (cell) => /^\d{1,3}$/.test(cell.typed) && Number(cell.typed) === cell.answer;

export const score = (run) => run.cells.filter((cell) => cell.hidden && isRight(cell)).length;

/** Puts the typed text into a box. `first`: it just became right for the first time; `complete`: all are right. */
export function typeInto(run, index, text) {
  const cell = run.cells[index];
  cell.typed = text;
  const right = isRight(cell);
  const first = right && !cell.counted;
  if (right) cell.counted = true;
  return { right, first, complete: right && score(run) === run.total };
}

/** The next empty box after this one (going round to the top), or -1. */
export function nextEmpty(run, index) {
  const empty = (cell) => cell.hidden && cell.typed === '';
  const next = run.cells.slice(index + 1).find(empty) ?? run.cells.find(empty);
  return next ? next.index : -1;
}

/** The table after this one; after the last comes the whole table, and after that nothing. */
export function nextTable({ table, limit }) {
  if (table === WHOLE) return null;
  return table < limit ? table + 1 : WHOLE;
}

export const loadLearned = () => new Set(load('sheetLearned', []));

// The whole table from memory holds every single table too.
function markLearned({ table, limit }) {
  const learned = loadLearned();
  for (const each of table === WHOLE ? [WHOLE, ...numbersTo(limit)] : [table]) learned.add(each);
  save('sheetLearned', [...learned]);
}

// Sheets of another size or order keep their own times. '.x1' is a run from ×1, as every single table is.
export function timeKey(settings) {
  const { table, limit, fromOne, shuffle } = settings;
  const size = limit === DEFAULT_SHEET.limit ? '' : `.to${limit}`;
  const from = fromOne || table !== WHOLE ? '.x1' : '';
  const order = shuffle && canShuffle(settings) ? '.mix' : '';
  return `sheetTime.${table}${size}${from}${order}`;
}

export const bestTime = (settings) => load(timeKey(settings), null);

/**
 * Closes a sheet whose boxes are all right. Only a run from memory without peeking learns the table
 * and counts for its best time.
 */
export function completeRun(run, settings, seconds) {
  run.checked = true;
  const time = Math.round(seconds * 10) / 10;
  const previous = bestTime(settings);
  if (settings.step !== 'memory' || run.peeked) return { time, best: previous, newBest: false, learned: false };
  markLearned(settings);
  const newBest = isBetter('solve', time, previous);
  if (newBest) save(timeKey(settings), time);
  return { time, best: newBest ? time : previous, newBest, learned: true };
}
