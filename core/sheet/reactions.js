// How the 3D world answers the fill-in times table, through the same hooks a round uses.
import { sfx } from '../sound.js';

// A whole table has up to 100 boxes, so the world answers at most about this many of one sheet.
export const REACTIONS_PER_SHEET = 15;
const POINTS = 10;
const TOPIC = { id: 'sheet', group: 'muldiv', sign: '×', name: { ru: 'Таблица умножения', en: 'Times table' } };

export const reactEvery = (boxes) => Math.max(1, Math.ceil(boxes / REACTIONS_PER_SHEET));

/**
 * enter(): the sheet screen opened. newSheet(): fresh boxes. right(problem, boxes) / wrong(problem) /
 * done(boxes, result): a box came out right, a check found mistakes, the sheet is all right.
 */
export function createSheetCheer(world) {
  // The world's round is live from onRoundStart until its celebration.
  let live = false;
  let solved = 0;
  let streak = 0;
  let rightBoxes = 0;

  function start() {
    if (live) return;
    live = true;
    solved = 0;
    streak = 0;
    world.onRoundStart?.({ topic: TOPIC });
  }

  return {
    enter() {
      live = false;
      start();
    },
    newSheet() {
      rightBoxes = 0;
    },
    right(problem, boxes) {
      rightBoxes += 1;
      sfx.correct(rightBoxes);
      if (rightBoxes % reactEvery(boxes)) return;
      start();
      solved += 1;
      streak += 1;
      world.onCorrect?.({ points: POINTS, streak, solved, problem });
    },
    wrong(problem) {
      sfx.wrong();
      start();
      streak = 0;
      world.onWrong?.({ tries: 1, revealed: true, problem });
    },
    done(boxes, { time, best, newBest }) {
      sfx.finish();
      start();
      live = false;
      world.onRoundEnd?.({
        solved: boxes,
        score: boxes * POINTS,
        bestStreak: boxes,
        newBest,
        time,
        best,
        timing: { mode: 'tasks', tasks: boxes, example: 0 },
      });
    },
  };
}
