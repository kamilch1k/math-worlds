// Checks the round clocks, timer settings and records (core/round.js, core/timing.js):
// node tools/test-round.mjs (no dependencies).
import assert from 'node:assert/strict';
import { Round, bestRecord } from '../core/round.js';
import {
  DEFAULT_TIMING, normalizeTiming, loadTiming, saveTiming, stepValue, parseValue, formatClock, recordKey, isBetter,
} from '../core/timing.js';

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)) },
});
const stored = (key) => JSON.parse(storage.get(`mathworlds.${key}`) ?? 'null');

const timing = (patch) => ({ ...DEFAULT_TIMING, ...patch });
const right = (round) => {
  const { answer } = round.problem;
  return round.answer(answer.kind === 'fraction' ? `${answer.n}/${answer.d}` : String(answer.value));
};
const wrong = (round) => round.answer('9999');

const tests = {
  'settings are kept inside their limits'() {
    assert.deepEqual(normalizeTiming(undefined), DEFAULT_TIMING);
    assert.deepEqual(normalizeTiming({ mode: 'nope', seconds: 'x', count: null, example: -3 }), DEFAULT_TIMING);
    assert.deepEqual(normalizeTiming({ mode: 'solve', seconds: 2, count: 999, example: 1 }), { mode: 'solve', seconds: 10, count: 200, example: 3 });
    assert.equal(normalizeTiming({ seconds: 99999 }).seconds, 1800);
    assert.equal(normalizeTiming({ example: 600 }).example, 120);
  },

  'settings are remembered'() {
    assert.deepEqual(loadTiming(), DEFAULT_TIMING);
    saveTiming({ mode: 'solve', count: 30 });
    saveTiming({ example: 10 });
    assert.deepEqual(loadTiming(), timing({ mode: 'solve', count: 30, example: 10 }));
    assert.deepEqual(new Round('add10').timing, loadTiming());
  },

  'typed and stepped custom values'() {
    assert.equal(parseValue('seconds', '2:30'), 150);
    assert.equal(parseValue('seconds', ' 4.00 '), 240);
    assert.equal(parseValue('seconds', '45'), 45);
    assert.equal(parseValue('seconds', 'abc'), null);
    assert.equal(parseValue('count', '25'), 25);
    assert.equal(parseValue('count', '2:30'), null);
    assert.equal(parseValue('example', ''), null);
    assert.equal(stepValue('seconds', 90, 1), 105);
    assert.equal(stepValue('seconds', 60, -1), 55);
    assert.equal(stepValue('seconds', 10, -1), 10);
    assert.equal(stepValue('seconds', 1800, 1), 1800);
    assert.equal(stepValue('count', 20, 1), 25);
    assert.equal(stepValue('count', 10, -1), 9);
    assert.equal(stepValue('count', 1, -1), 1);
    assert.equal(stepValue('example', 0, 1), 3);
    assert.equal(stepValue('example', 15, -1), 10);
    assert.equal(stepValue('example', 4, -1), 3);
    assert.equal(stepValue('example', 3, -1), 0, 'below the smallest limit is off');
    assert.equal(stepValue('example', 0, -1), 0);
  },

  'a solve-N run with an example given up keeps no record'() {
    const solve = timing({ mode: 'solve', count: 2, example: 3 });
    const giveUps = [(round) => round.skip(), (round) => [wrong(round), wrong(round)], (round) => round.tick(4)];
    for (const giveUp of giveUps) {
      storage.clear();
      const round = new Round('add10', solve);
      giveUp(round);
      right(round);
      right(round);
      const stats = round.finish();
      assert.deepEqual([stats.newBest, stats.unranked, stats.best], [false, true, null]);
      assert.equal(bestRecord('add10', solve), null);
    }
    const clean = new Round('add10', solve);
    wrong(clean);
    right(clean);
    right(clean);
    assert.equal(clean.finish().newBest, true, 'one miss that was put right still counts');
    // Scores are not affected: giving up earns no points there.
    const countdown = new Round('add10', timing({}));
    countdown.skip();
    right(countdown);
    assert.equal(countdown.finish().newBest, true);
  },

  'clock text'() {
    assert.equal(formatClock(90), '1:30');
    assert.equal(formatClock(5.9), '0:05');
    assert.equal(formatClock(1800), '30:00');
    assert.equal(formatClock(83.4, true), '1:23.4');
    assert.equal(formatClock(59.96, true), '1:00.0');
    assert.equal(formatClock(7, true), '0:07.0');
  },

  'every setting has its own record, the default keeps the old key'() {
    assert.equal(recordKey('add10', DEFAULT_TIMING), 'best.add10');
    assert.equal(recordKey('add10', timing({ count: 50 })), 'best.add10');
    assert.equal(recordKey('learn-3', { mode: 'tasks', example: 0 }), 'best.learn-3');
    const settings = [
      {}, { seconds: 60 }, { example: 10 }, { seconds: 60, example: 10 }, { mode: 'solve' }, { mode: 'solve', count: 10 },
      { mode: 'solve', example: 5 }, { mode: 'endless' }, { mode: 'endless', example: 5 },
    ];
    const keys = settings.map((patch) => recordKey('add10', timing(patch)));
    assert.equal(new Set(keys).size, settings.length, keys.join(' '));
    assert.ok(isBetter('solve', 30, null) && isBetter('solve', 29, 30) && !isBetter('solve', 31, 30));
    assert.ok(isBetter('countdown', 12, null) && !isBetter('countdown', 0, null) && !isBetter('endless', 12, 12));
  },

  'countdown runs out, and pause stops it'() {
    const round = new Round('add10', timing({}));
    assert.equal(round.clockSeconds(), 90);
    assert.equal(round.exampleRemaining(), null);
    assert.equal(round.tick(30), null);
    assert.equal(round.clockSeconds(), 60);
    assert.ok(Math.abs(round.remaining() - 2 / 3) < 1e-9);
    round.paused = true;
    assert.equal(round.tick(500), null);
    assert.equal(round.timeLeft, 60);
    round.paused = false;
    assert.equal(round.low, false);
    round.tick(50.5);
    assert.equal(round.low, true);
    assert.equal(round.clockSeconds(), 10);
    assert.deepEqual(round.tick(10), { type: 'end' });
    assert.equal(round.timeLeft, 0);
    assert.equal(round.tick(1), null);
  },

  'a short countdown turns red for its last third'() {
    const round = new Round('add10', timing({ seconds: 12 }));
    round.tick(7);
    assert.equal(round.low, false);
    round.tick(1.5);
    assert.equal(round.low, true);
  },

  'default records survive and others are kept apart'() {
    storage.set('mathworlds.best.add10', '500');
    const normal = new Round('add10', timing({}));
    right(normal);
    const first = normal.finish();
    assert.equal(first.newBest, false);
    assert.equal(first.best, 500);
    assert.equal(bestRecord('add10', timing({})), 500);
    const short = new Round('add10', timing({ seconds: 30 }));
    right(short);
    const second = short.finish();
    assert.equal(second.newBest, true);
    assert.equal(second.best, short.score);
    assert.equal(stored('best.add10.t30'), short.score);
    assert.equal(stored('best.add10'), 500);
    assert.equal(bestRecord('add10', timing({ seconds: 60 })), null);
    const empty = new Round('add10', timing({ seconds: 60 })).finish();
    assert.equal(empty.newBest, false);
    assert.equal(empty.best, null);
  },

  'solve N counts up until N answers are right; the record is the fastest time'() {
    const settings = timing({ mode: 'solve', count: 3 });
    const play = (secondsEach) => {
      const round = new Round('add10', settings);
      for (let i = 0; i < 3; i += 1) {
        assert.equal(round.tick(secondsEach), null);
        wrong(round);
        right(round);
      }
      return round;
    };
    const round = play(10);
    assert.equal(round.remaining(), 0);
    assert.deepEqual(round.tick(7), { type: 'end' });
    assert.equal(round.elapsed, 30, 'the clock stops with the Nth right answer');
    const slow = round.finish();
    assert.equal(slow.time, 30);
    assert.equal(slow.newBest, true);
    const fast = play(5);
    fast.tick(0.1);
    assert.equal(fast.finish().best, 15);
    const slower = play(20);
    slower.tick(0.1);
    const result = slower.finish();
    assert.equal(result.newBest, false);
    assert.equal(result.best, 15);
    assert.equal(bestRecord('add10', settings), 15);
  },

  'solve N misses do not count and a given-up round keeps no time'() {
    const settings = timing({ mode: 'solve', count: 2 });
    const round = new Round('sub10', settings);
    right(round);
    wrong(round);
    wrong(round);
    round.skip();
    assert.equal(round.tick(1), null);
    assert.equal(round.solved, 1);
    assert.equal(round.clockSeconds(), 1);
    assert.equal(round.finish().newBest, false);
    assert.equal(bestRecord('sub10', settings), null);
  },

  'no timer goes on until finish'() {
    const settings = timing({ mode: 'endless' });
    const round = new Round('add10', settings);
    for (let i = 0; i < 60; i += 1) right(round);
    assert.equal(round.tick(3600), null);
    assert.equal(round.clockSeconds(), 3600);
    assert.equal(round.remaining(), null);
    assert.equal(round.low, false);
    const result = round.finish();
    assert.equal(result.newBest, true);
    assert.equal(stored('best.add10.free'), round.score);
  },

  'a per-example timer runs out as a miss'() {
    const round = new Round('add10', timing({ example: 5 }));
    right(round);
    right(round);
    assert.equal(round.streak, 2);
    const problem = round.problem;
    assert.equal(round.tick(3), null);
    assert.equal(round.exampleLow, false);
    wrong(round);
    assert.equal(round.tick(1), null);
    assert.equal(round.exampleLow, true, 'a first miss does not restart the example clock');
    const event = round.tick(1.5);
    assert.equal(event.type, 'expired');
    assert.deepEqual(event.result, { correct: false, tries: 2, revealed: true, timedOut: true, problem });
    assert.notEqual(round.problem, problem);
    assert.equal(round.streak, 0);
    assert.equal(round.solved, 2);
    assert.equal(round.exampleRemaining(), 1);
    assert.equal(round.tries, 0);
  },

  'the example clock restarts on each example and stops on pause'() {
    const round = new Round('add10', timing({ mode: 'endless', example: 10 }));
    round.tick(8);
    right(round);
    assert.equal(round.exampleRemaining(), 1);
    round.tick(4);
    round.paused = true;
    assert.equal(round.tick(100), null);
    assert.equal(round.exampleRemaining(), 0.6);
    assert.equal(round.elapsed, 12);
    round.paused = false;
    round.skip();
    assert.equal(round.exampleRemaining(), 1);
  },

  'the end of the round comes before an example running out'() {
    const round = new Round('add10', timing({ seconds: 10, example: 10 }));
    assert.deepEqual(round.tick(10), { type: 'end' });
  },

  'a fraction that can be reduced further is not a miss'() {
    const round = new Round('frac-simplify', timing({ mode: 'endless', example: 10 }));
    right(round);
    const problem = round.problem;
    const [n, d] = problem.tokens[0].frac;
    round.tick(4);
    assert.deepEqual(round.answer(`${n}/${d}`), { correct: false, unreduced: true, problem });
    assert.deepEqual(round.answer(`${n}/${d}`), { correct: false, unreduced: true, problem });
    assert.equal(round.problem, problem);
    assert.equal(round.tries, 0);
    assert.equal(round.streak, 1);
    assert.equal(round.exampleRemaining(), 0.6, 'the example clock runs on');
    assert.equal(wrong(round).tries, 1);
    assert.equal(right(round).correct, true);
  },

  'learning a table has its examples and no clock, whatever the settings'() {
    const round = new Round('learn-3', timing({ mode: 'solve', count: 5, example: 5 }));
    assert.equal(round.timing.mode, 'tasks');
    assert.equal(round.clockSeconds(), null);
    assert.equal(round.exampleRemaining(), null);
    assert.equal(round.tick(10000), null);
    for (let i = 0; i < 20; i += 1) {
      assert.equal(round.tick(1), null);
      right(round);
    }
    assert.equal(round.remaining(), 0);
    assert.deepEqual(round.tick(1), { type: 'end' });
    assert.equal(round.elapsed, 0);
    round.finish();
    assert.equal(stored('best.learn-3'), round.score);
    assert.equal(bestRecord('learn-3', timing({ mode: 'solve' })), round.score);
  },
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  storage.clear();
  try {
    test();
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}\n    ${error.message}`);
  }
}
if (failed) process.exit(1);
console.log(`ok: ${Object.keys(tests).length} round and timer checks`);
