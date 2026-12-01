import { makeProblem, checkAnswer } from './math.js';
import { load, save } from './store.js';

export const ROUND_SECONDS = 90;
const BASE_POINTS = 10;
const STREAK_BONUS = 2;
const MAX_BONUS = 20;
// After this many wrong tries the answer is shown and the next example comes.
const TRIES = 2;

export function bestScore(topicId) {
  return load(`best.${topicId}`, 0);
}

export class Round {
  constructor(topicId) {
    this.topicId = topicId;
    this.timeLeft = ROUND_SECONDS;
    this.solved = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.tries = 0;
    this.over = false;
    // The explanation pauses the clock while it plays.
    this.paused = false;
    this.problem = makeProblem(topicId);
  }

  // Returns true on the frame the time runs out.
  tick(dt) {
    if (this.over || this.paused) return false;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft > 0) return false;
    this.over = true;
    return true;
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
    this.streak = 0;
    this.tries += 1;
    const revealed = this.tries >= TRIES;
    if (revealed) this.next();
    return { correct: false, tries: this.tries, revealed, problem };
  }

  // Gives up on the current example (the help button): no points, the streak resets.
  skip() {
    const problem = this.problem;
    this.streak = 0;
    this.next();
    return problem;
  }

  next() {
    this.tries = 0;
    this.problem = makeProblem(this.topicId, this.problem);
  }

  // Saves the score if it beats the topic record; returns whether it did.
  finish() {
    this.over = true;
    const isBest = this.score > bestScore(this.topicId);
    if (isBest) save(`best.${this.topicId}`, this.score);
    return { solved: this.solved, score: this.score, bestStreak: this.bestStreak, newBest: isBest };
  }
}
