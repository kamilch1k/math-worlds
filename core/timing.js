// Round timer settings: their choices and limits, reading typed values, and which record each setting keeps.
// No DOM here, so tools/test-round.mjs can run it.
import { load, save } from './store.js';

export const MODES = ['countdown', 'solve', 'endless'];

// Preset chips and the limits of a custom value. `steps` are [from value, step size] for the − and + buttons.
export const CHOICES = {
  seconds: { presets: [30, 60, 90, 120, 180, 300], min: 10, max: 1800, steps: [[0, 5], [60, 15], [300, 60]] },
  count: { presets: [10, 20, 30, 50], min: 1, max: 200, steps: [[0, 1], [10, 5]] },
  // 0 is "no per-example timer".
  example: { presets: [0, 5, 10, 15, 30], min: 3, max: 120, steps: [[0, 1], [10, 5]] },
};

export const DEFAULT_TIMING = { mode: 'countdown', seconds: 90, count: 20, example: 0 };

function bounded(key, value) {
  const number = Math.round(Number(value ?? DEFAULT_TIMING[key]));
  if (!Number.isFinite(number)) return DEFAULT_TIMING[key];
  if (key === 'example' && number <= 0) return 0;
  const { min, max } = CHOICES[key];
  return Math.min(max, Math.max(min, number));
}

export function normalizeTiming(raw) {
  return {
    mode: MODES.includes(raw?.mode) ? raw.mode : DEFAULT_TIMING.mode,
    seconds: bounded('seconds', raw?.seconds),
    count: bounded('count', raw?.count),
    example: bounded('example', raw?.example),
  };
}

export function loadTiming() {
  return normalizeTiming(load('timing', DEFAULT_TIMING));
}

export function saveTiming(patch) {
  const next = normalizeTiming({ ...loadTiming(), ...patch });
  save('timing', next);
  return next;
}

/** The timing a round of this topic really uses: learning a table has a set number of examples and no clock. */
export function roundTiming(topic, timing) {
  return topic.tasks ? { mode: 'tasks', tasks: topic.tasks, example: 0 } : { ...timing };
}

/** The next value up (direction 1) or down (-1) from `value`, on a round number. */
export function stepValue(key, value, direction) {
  // Below its smallest limit the per-example timer is off.
  if (key === 'example' && direction < 0 && value <= CHOICES.example.min) return 0;
  const [, size] = CHOICES[key].steps.findLast(([from]) => from <= (direction > 0 ? value : value - 1)) ?? CHOICES[key].steps[0];
  const next = direction > 0 ? (Math.floor(value / size) + 1) * size : (Math.ceil(value / size) - 1) * size;
  return bounded(key, Math.max(CHOICES[key].min, next));
}

// '2:30' (or '2.30' from a phone keypad without a colon) is minutes and seconds; a plain number is seconds.
const CLOCK_INPUT = /^(\d+)(?:[:.,](\d{1,2}))?$/;
const COUNT_INPUT = /^\d+$/;

/** A typed custom value, or null when it is not a number. saveTiming keeps it inside the limits. */
export function parseValue(key, text) {
  const typed = String(text).trim();
  if (key !== 'seconds') return COUNT_INPUT.test(typed) ? Number(typed) : null;
  const match = CLOCK_INPUT.exec(typed);
  if (!match) return null;
  return match[2] === undefined ? Number(match[1]) : Number(match[1]) * 60 + Number(match[2]);
}

/** m:ss, or m:ss.t for solve-N times. */
export function formatClock(seconds, tenths = false) {
  const units = tenths ? Math.round(seconds * 10) : Math.floor(seconds) * 10;
  const rest = (units % 600) / 10;
  const shown = tenths ? rest.toFixed(1).padStart(4, '0') : String(rest).padStart(2, '0');
  return `${Math.floor(units / 600)}:${shown}`;
}

/**
 * Where the record for a topic under these settings is stored. The default (90 s countdown, no per-example
 * timer) and learning keep `best.<topic>`, so records from before the settings existed still count.
 */
export function recordKey(topicId, { mode, seconds, count, example }) {
  const suffix = {
    countdown: seconds === DEFAULT_TIMING.seconds ? '' : `.t${seconds}`,
    solve: `.n${count}`,
    endless: '.free',
    tasks: '',
  }[mode];
  return `best.${topicId}${suffix}${example ? `.e${example}` : ''}`;
}

/** Records are highest scores, except solve-N, where the record is the fastest time. */
export function isBetter(mode, value, previous) {
  if (mode === 'solve') return previous === null || value < previous;
  return value > (previous ?? 0);
}
