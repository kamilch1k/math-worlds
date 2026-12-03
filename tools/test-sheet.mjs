// Checks the fill-in times table (core/sheet/model.js, reactions.js) and the table question types:
// node tools/test-sheet.mjs (no dependencies).
import assert from 'node:assert/strict';
import {
  WHOLE, DEFAULT_SHEET, normalizeSheet, loadSheet, saveSheet, canShuffle, createRun, isRight, score,
  typeInto, nextEmpty, nextTable, loadLearned, timeKey, bestTime, completeRun,
} from '../core/sheet/model.js';
import { createSheetCheer, reactEvery, REACTIONS_PER_SHEET } from '../core/sheet/reactions.js';
import { topicById, makeProblem } from '../core/math.js';
import { QUESTION_KINDS, practiceId } from '../core/topics/tables.js';
import { Round } from '../core/round.js';

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)) },
});

const sheet = (patch) => ({ ...DEFAULT_SHEET, ...patch });
const facts = (run) => run.cells.map((cell) => `${cell.a}x${cell.b}`);
const fill = (run) => run.cells.filter((cell) => cell.hidden).map((cell) => typeInto(run, cell.index, String(cell.answer)));
const RUNS = 200;

const tests = {
  'a table starts at its square, or at ×1, and goes to 9 or 10'() {
    assert.deepEqual(facts(createRun(sheet({ table: 7 }))), ['7x7', '7x8', '7x9']);
    assert.deepEqual(facts(createRun(sheet({ table: 7, limit: 10 }))), ['7x7', '7x8', '7x9', '7x10']);
    assert.equal(createRun(sheet({ table: 7, fromOne: true })).cells.length, 9);
    assert.equal(createRun(sheet({ table: 3, fromOne: true, limit: 10 })).cells[0].b, 1);
  },

  'the whole table is a staircase of one column per number'() {
    const run = createRun(sheet({ table: WHOLE }));
    assert.deepEqual(run.columns.map((column) => column.cells.length), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
    assert.deepEqual(run.columns.map((column) => column.cells[0].b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.equal(createRun(sheet({ table: WHOLE, limit: 10 })).cells.length, 55);
    assert.equal(createRun(sheet({ table: WHOLE, fromOne: true })).cells.length, 81);
    assert.equal(createRun(sheet({ table: WHOLE, fromOne: true, limit: 10 })).cells.length, 100);
    assert.deepEqual(run.cells.map((cell) => cell.index), [...run.cells.keys()]);
  },

  'look hides nothing, gaps half of the boxes, memory all of them'() {
    for (const table of [1, 2, 5, 9, WHOLE]) {
      const cells = createRun(sheet({ table })).cells.length;
      assert.equal(createRun(sheet({ table, step: 'look' })).total, 0);
      assert.equal(createRun(sheet({ table, step: 'memory' })).total, cells);
      const gaps = createRun(sheet({ table, step: 'gaps' }));
      assert.equal(gaps.total, Math.ceil(cells / 2));
      assert.equal(gaps.cells.filter((cell) => cell.hidden).length, gaps.total);
    }
  },

  'shuffling mixes one table that has boxes, and keeps its facts'() {
    assert.equal(canShuffle(sheet({ step: 'look' })), false);
    assert.equal(canShuffle(sheet({ table: WHOLE, step: 'memory' })), false);
    const ordered = facts(createRun(sheet({ table: 1, step: 'memory' })));
    let mixed = 0;
    for (let i = 0; i < RUNS; i += 1) {
      const run = createRun(sheet({ table: 1, step: 'memory', shuffle: true }));
      assert.deepEqual(facts(run).sort(), [...ordered].sort());
      if (facts(run).join() !== ordered.join()) mixed += 1;
    }
    assert.ok(mixed > RUNS / 2);
    assert.deepEqual(facts(createRun(sheet({ table: 1, step: 'look', shuffle: true }))), ordered);
  },

  'typing scores a box once, moves to the next empty one and completes the sheet'() {
    const run = createRun(sheet({ table: 6, step: 'memory' }));
    assert.deepEqual(typeInto(run, 0, '3'), { right: false, first: false, complete: false });
    assert.deepEqual(typeInto(run, 0, '36'), { right: true, first: true, complete: false });
    assert.equal(typeInto(run, 0, '36').first, false);
    assert.equal(score(run), 1);
    assert.equal(nextEmpty(run, 0), 1);
    typeInto(run, 1, '99');
    assert.equal(nextEmpty(run, 0), 2, 'a filled box, even a wrong one, is not empty');
    assert.equal(nextEmpty(run, 3), 2, 'goes round to the top');
    typeInto(run, 2, '48');
    assert.equal(typeInto(run, 3, '54').complete, false, 'one box is still wrong');
    assert.equal(nextEmpty(run, 3), -1);
    assert.equal(typeInto(run, 1, '42').complete, true);
    assert.equal(score(run), 4);
    for (const typed of ['', 'x', '36a', '0036']) assert.equal(isRight({ typed, answer: 36 }), false, typed);
  },

  'after the last table comes the whole one'() {
    assert.equal(nextTable(sheet({ table: 3 })), 4);
    assert.equal(nextTable(sheet({ table: 9 })), WHOLE);
    assert.equal(nextTable(sheet({ table: 9, limit: 10 })), 10);
    assert.equal(nextTable(sheet({ table: WHOLE })), null);
  },

  'sheet settings are checked and remembered'() {
    assert.deepEqual(normalizeSheet(undefined), DEFAULT_SHEET);
    assert.deepEqual(normalizeSheet({ table: 'x', step: 'no', limit: 12 }), DEFAULT_SHEET);
    assert.equal(normalizeSheet({ table: 10 }).table, 9, 'no table 10 in a table up to 9');
    saveSheet({ table: 10, limit: 10, step: 'memory' });
    assert.deepEqual(loadSheet(), sheet({ table: 10, limit: 10, step: 'memory' }));
    saveSheet({ limit: 9 });
    assert.equal(loadSheet().table, 9);
  },

  'only a full sheet from memory without peeking learns a table and keeps a time'() {
    storage.clear();
    const gaps = sheet({ table: 4, step: 'gaps' });
    assert.equal(completeRun(createRun(gaps), gaps, 5).learned, false);
    const memory = sheet({ table: 4, step: 'memory' });
    const peeked = createRun(memory);
    peeked.peeked = true;
    assert.equal(completeRun(peeked, memory, 3).learned, false);
    assert.equal(bestTime(memory), null);
    assert.equal(loadLearned().size, 0);

    const run = createRun(memory);
    fill(run);
    assert.deepEqual(completeRun(run, memory, 12.34), { time: 12.3, best: 12.3, newBest: true, learned: true });
    assert.equal(run.checked, true);
    assert.deepEqual([...loadLearned()], [4]);
    assert.equal(completeRun(createRun(memory), memory, 20).newBest, false);
    assert.equal(bestTime(memory), 12.3);
    assert.equal(completeRun(createRun(memory), memory, 9).newBest, true);
    assert.equal(bestTime(memory), 9);
  },

  'times are kept per table and per size of sheet'() {
    const keys = [sheet({ table: 3 }), sheet({ table: 4 }), sheet({ table: 3, limit: 10 }),
      sheet({ table: 3, fromOne: true }), sheet({ table: WHOLE })].map(timeKey);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(timeKey(sheet({ table: 3, shuffle: true })), timeKey(sheet({ table: 3 })));
  },

  'the whole table from memory learns every table'() {
    storage.clear();
    const whole = sheet({ table: WHOLE, step: 'memory' });
    completeRun(createRun(whole), whole, 60);
    assert.deepEqual([...loadLearned()], [WHOLE, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  },

  'the world answers every box of a short sheet and only some of a long one'() {
    for (let boxes = 1; boxes <= 100; boxes += 1) {
      const calls = [];
      const hook = (name) => (value) => calls.push([name, value]);
      const cheer = createSheetCheer({
        onRoundStart: hook('start'), onCorrect: hook('correct'), onWrong: hook('wrong'), onRoundEnd: hook('end'),
      });
      cheer.enter();
      cheer.newSheet();
      for (let i = 0; i < boxes; i += 1) cheer.right({ full: '' }, boxes);
      cheer.done(boxes, { time: 1, best: 1, newBest: true });
      const names = calls.map(([name]) => name);
      assert.equal(names[0], 'start');
      assert.equal(names.at(-1), 'end');
      const reactions = names.filter((name) => name === 'correct').length;
      assert.equal(reactions, Math.floor(boxes / reactEvery(boxes)));
      assert.ok(reactions >= 1 && reactions <= REACTIONS_PER_SHEET, `${boxes} boxes: ${reactions}`);
      if (boxes <= REACTIONS_PER_SHEET) assert.equal(reactions, boxes);
      assert.equal(calls.at(-1)[1].solved, boxes);
    }
  },

  'after the celebration the next sheet starts a new world round'() {
    const calls = [];
    const cheer = createSheetCheer({
      onRoundStart: () => calls.push('start'),
      onCorrect: ({ solved }) => calls.push(`correct ${solved}`),
      onWrong: () => calls.push('wrong'),
      onRoundEnd: () => calls.push('end'),
    });
    cheer.enter();
    cheer.newSheet();
    cheer.right({}, 2);
    cheer.newSheet();
    cheer.wrong({});
    cheer.right({}, 2);
    cheer.done(2, { time: 1, best: null, newBest: false });
    cheer.newSheet();
    cheer.right({}, 2);
    assert.deepEqual(calls, ['start', 'correct 1', 'wrong', 'correct 2', 'end', 'start', 'correct 1']);
  },

  'question types ask for the product, the missing factor or the quotient'() {
    const shapes = { product: /^(\d+) × (\d+) = \?$/, missing: /^3 × \? = (\d+)$/, divide: /^(\d+) : 3 = \?$/ };
    const answers = { product: ([a, b]) => a * b, missing: ([p]) => p / 3, divide: ([p]) => p / 3 };
    for (const kind of QUESTION_KINDS) {
      const seen = new Set();
      for (let i = 0; i < RUNS; i += 1) {
        const problem = makeProblem(practiceId([3], kind));
        const shape = Object.keys(shapes).find((name) => shapes[name].test(problem.text));
        assert.ok(shape, `${kind}: ${problem.text}`);
        const numbers = shapes[shape].exec(problem.text).slice(1).map(Number);
        assert.equal(problem.answer.value, answers[shape](numbers), problem.text);
        assert.ok(shape !== 'product' || numbers.includes(3), problem.text);
        seen.add(shape);
      }
      assert.deepEqual([...seen].sort(), kind === 'mix' ? Object.keys(shapes).sort() : [kind]);
    }
  },

  'the product keeps the old topic ids and records'() {
    storage.clear();
    assert.equal(practiceId([2, 3], 'product'), 'table-2-3');
    assert.equal(topicById('table-2-3').id, 'table-2-3');
    assert.equal(practiceId([2, 3], 'divide'), 'table-2-3-divide');
    for (const kind of QUESTION_KINDS) assert.equal(topicById(practiceId([7], kind)).id, practiceId([7], kind));
    assert.notEqual(topicById('table-7-nope').id, 'table-7-nope');
    storage.set('mathworlds.best.table-2-3', '120');
    const round = new Round('table-2-3');
    assert.equal(round.finish().best, 120);
    assert.equal(new Round('table-2-3-divide').finish().best, null);
  },
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try {
    storage.clear();
    test();
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}\n    ${error.message}`);
  }
}
if (failed) process.exit(1);
console.log(`ok: ${Object.keys(tests).length} fill-in table and question type tests`);
