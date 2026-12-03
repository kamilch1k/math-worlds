import { makeProblem, checkAnswer, canSimplifyMore, topicById } from './math.js';
import { load, save } from './store.js';
import { loadTiming, roundTiming, recordKey, isBetter } from './timing.js';

const BASE_POINTS = 10;
const STREAK_BONUS = 2;
const MAX_BONUS = 20;
// After this many wrong tries the answer is shown and the next example comes.
const TRIES = 2;
// A countdown turns red for its last seconds (a short one for its last third).
const LOW_SECONDS = 10;
// Share of the per-example time left when its bar turns red.
const LOW_EXAMPLE = 0.3;

/** The record of a topic under the given settings (a score, or seconds for solve-N), or null. */
export function bestRecord(topicId, timing = loadTiming()) {
  return load(recordKey(topicId, roundTiming(topicById(topicId), timing)), null);
}

/** One round: its clocks and score. `timing` is the settings shape of core/timing.js. */
export class Round {
  constructor(topicId, timing = loadTiming()) {
    this.topicId = topicId;
    this.timing = roundTiming(topicById(topicId), timing);
    this.index = 0;
    this.elapsed = 0;
    this.exampleLeft = this.timing.example;
    this.solved = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.tries = 0;
    this.over = false;
    // An example was given up (its answer shown or swapped for another).
    this.gaveUp = false;
    // The pause button and the explanation stop every clock.
    this.paused = false;
    this.problem = makeProblem(topicId);
  }

  // Countdown only.
  get timeLeft() {
    return Math.max(0, this.timing.seconds - this.elapsed);
  }

  // Time ran out, or the set number of examples is done. An endless round only ends by finish().
  get done() {
    const { mode, count, tasks } = this.timing;
    if (mode === 'countdown') return this.timeLeft === 0;
    if (mode === 'solve') return this.solved >= count;
    return mode === 'tasks' && this.index >= tasks;
  }

  get low() {
    const { mode, seconds } = this.timing;
    return mode === 'countdown' && this.timeLeft <= Math.min(LOW_SECONDS, seconds / 3);
  }

  get exampleLow() {
    return Boolean(this.timing.example) && this.exampleRemaining() <= LOW_EXAMPLE;
  }

  // Advances the clocks. Returns null, { type: 'end' }, or { type: 'expired', result } when the
  // example's own time ran out: it counted as missed and the round has moved to the next one.
  tick(dt) {
    if (this.over || this.paused) return null;
    if (!this.done && this.timing.mode !== 'tasks') this.elapsed += dt;
    if (this.done) {
      this.over = true;
      return { type: 'end' };
    }
    if (!this.timing.example) return null;
    this.exampleLeft -= dt;
    return this.exampleLeft > 0 ? null : { type: 'expired', result: this.expire() };
  }

  // What the bar on the play card shows: 1 at the start, 0 at the end; null when there is no end.
  remaining() {
    const { mode, seconds, count, tasks } = this.timing;
    if (mode === 'countdown') return this.timeLeft / seconds;
    if (mode === 'solve') return 1 - this.solved / count;
    return mode === 'tasks' ? 1 - this.index / tasks : null;
  }

  // The same for the per-example bar; null without a per-example timer.
  exampleRemaining() {
    const { example } = this.timing;
    return example ? Math.max(0, this.exampleLeft) / example : null;
  }

  // Whole seconds on the clock: left in a countdown, elapsed otherwise; null when learning (no clock).
  clockSeconds() {
    if (this.timing.mode === 'tasks') return null;
    return this.timing.mode === 'countdown' ? Math.ceil(this.timeLeft) : Math.floor(this.elapsed);
  }

  answer(value) {
    const problem = this.problem;
    if (checkAnswer(problem, value)) {
      this.streak += 1;
      this.solved += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const points = BASE_POINTS + Math.min(this.streak * STREAK_BONUS, MAX_BONUS);
      this.score += points;
      this.next();
      return { correct: true, points, streak: this.streak, solved: this.solved, problem };
    }
    // Right but not reduced to the end: no miss, the same example goes on.
    if (canSimplifyMore(problem, value)) return { correct: false, unreduced: true, problem };
    this.streak = 0;
    this.tries += 1;
    const revealed = this.tries >= TRIES;
    if (revealed) this.skip();
    return { correct: false, tries: this.tries, revealed, problem };
  }

  // Gives up on the current example (help button, second miss, its time ran out): no points, the streak resets.
  skip() {
    const problem = this.problem;
    this.gaveUp = true;
    this.streak = 0;
    this.next();
    return problem;
  }

  // A miss by the clock: shaped like the wrong answer that reveals.
  expire() {
    const tries = this.tries + 1;
    return { correct: false, tries, revealed: true, timedOut: true, problem: this.skip() };
  }

  next() {
    this.tries = 0;
    this.index += 1;
    this.exampleLeft = this.timing.example;
    this.problem = makeProblem(this.topicId, this.problem, this.index);
  }

  // Saves the result if it beats the record for these settings.
  finish() {
    this.over = true;
    const { mode } = this.timing;
    const time = Math.round(this.elapsed * 10) / 10;
    const value = mode === 'solve' ? time : this.score;
    const key = recordKey(this.topicId, this.timing);
    const previous = load(key, null);
    // A solve-N time only counts once all N are solved, and with none given up: that skips a hard one for free.
    const unranked = mode === 'solve' && this.gaveUp;
    const newBest = (mode !== 'solve' || this.done) && !unranked && isBetter(mode, value, previous);
    if (newBest) save(key, value);
    return {
      solved: this.solved,
      score: this.score,
      bestStreak: this.bestStreak,
      newBest,
      time,
      best: newBest ? value : previous,
      timing: this.timing,
      unranked,
    };
  }
}
