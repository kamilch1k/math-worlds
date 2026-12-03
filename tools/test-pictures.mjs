// Checks the real-object pictures (core/pictures.js), which problems may use them, and the groups a page
// lists: node tools/test-pictures.mjs (no dependencies).
import assert from 'node:assert/strict';
import { canBeReal, createPictures } from '../core/pictures.js';
import { GROUPS, TOPICS, menuGroups, topicsIn, topicById, makeProblem } from '../core/math.js';
import { tableProblem } from '../core/topics/tables.js';

const RUNS = 400;
const PAYOFF = 2;
const ALWAYS_REAL = [
  'times', 'divide', 'area', 'area-shape', 'learn-1', 'learn-7', 'table-2-9', 'table-1-10-missing',
  'table-4-divide', 'table-2-3-mix',
];
const NEVER_REAL = ['add10', 'sub100', 'perimeter', 'order', 'brackets', 'eq1', 'eq3', 'eq5', 'frac-read', 'neg-line', 'astro-mix'];

const problems = (id) => Array.from({ length: RUNS }, (_, i) => makeProblem(id, undefined, i % 20));

// A world and a tray that write down what they are told, in one shared log.
function stand({ payoff = PAYOFF, decline = false } = {}) {
  const log = [];
  const handleFor = (name) => ({
    story: { ru: name, en: name },
    show: () => log.push(`${name}.show`),
    step: (spec, step, index) => log.push(`${name}.step ${index} ${spec.type} ${spec.rows}`),
    solved: () => (log.push(`${name}.solved`), payoff),
    wrong: () => log.push(`${name}.wrong`),
    reveal: () => (log.push(`${name}.reveal`), payoff),
    clear: () => log.push(`${name}.clear`),
  });
  const world = { real: { make: (problem) => (decline ? null : handleFor(problem.name)) } };
  const viz = Object.fromEntries(['show', 'solved', 'wrong', 'reveal', 'morph', 'clear', 'dismiss']
    .map((call) => [call, () => log.push(`tray.${call}`)]));
  const pictures = createPictures(world, viz);
  const taken = () => log.splice(0).filter((line) => line !== 'tray.clear' && line !== 'tray.dismiss');
  return { world, pictures, taken };
}

const fact = (name, n, k) => ({ ...tableProblem(n, k), name });

const tests = {
  'every multiplication, table, division and area problem can be a real object'() {
    for (const id of ALWAYS_REAL) assert.ok(problems(id).every(canBeReal), id);
  },

  'other problems keep the floating picture'() {
    for (const id of NEVER_REAL) assert.ok(!problems(id).some(canBeReal), id);
  },

  'a real object holds the answer'() {
    for (const problem of [...problems('times'), ...problems('table-1-10-mix'), ...problems('divide')]) {
      const { viz, answer } = problem;
      const size = viz.type === 'array' ? viz.rows * viz.cols : viz.n / viz.groups;
      assert.equal(size, answer.value, problem.text);
    }
  },

  'a world without world.real, or one that declines, keeps the tray'() {
    const plain = stand();
    plain.world.real = undefined;
    for (const { pictures, taken } of [plain, stand({ decline: true })]) {
      const problem = fact('a', 3, 4);
      assert.equal(pictures.show(problem), null);
      pictures.wrong();
      pictures.solved(problem);
      pictures.hide();
      pictures.restore(problem);
      assert.deepEqual(taken(), ['tray.show', 'tray.wrong', 'tray.solved', 'tray.show']);
    }
  },

  'a handle replaces the tray, and the next waits for its payoff'() {
    const { pictures, taken } = stand();
    assert.deepEqual(pictures.show(fact('a', 3, 4)), { ru: 'a', en: 'a' });
    pictures.wrong();
    pictures.solved();
    assert.equal(pictures.show(fact('b', 2, 5)).en, 'b');
    assert.deepEqual(taken(), ['a.show', 'a.wrong', 'a.solved']);
    pictures.update(PAYOFF - 0.1);
    assert.deepEqual(taken(), []);
    pictures.update(0.2);
    assert.deepEqual(taken(), ['a.clear', 'b.show']);
  },

  'the card can wait for a right answer payoff, or cut it short'() {
    const { pictures, taken } = stand();
    pictures.show(fact('a', 3, 4));
    assert.equal(pictures.solved(), true);
    assert.equal(pictures.playing, true);
    pictures.update(PAYOFF + 0.1);
    assert.equal(pictures.playing, false);
    pictures.show(fact('b', 2, 5));
    pictures.solved();
    pictures.cut();
    assert.equal(pictures.playing, false);
    pictures.show(fact('c', 2, 6));
    assert.deepEqual(taken(), ['a.show', 'a.solved', 'a.clear', 'b.show', 'b.solved', 'b.clear', 'c.show']);
    const plain = stand({ decline: true });
    plain.pictures.show(fact('d', 2, 2));
    assert.equal(plain.pictures.solved(), false, 'the tray picture does not hold the card');
  },

  'an object answered before it came in never shows; a wrong answer brings it in'() {
    const { pictures, taken } = stand();
    pictures.show(fact('a', 3, 4));
    pictures.solved();
    pictures.show(fact('b', 2, 5));
    pictures.solved();
    pictures.show(fact('c', 2, 6));
    taken();
    pictures.wrong();
    assert.deepEqual(taken(), ['a.clear', 'c.show', 'c.wrong']);
  },

  'explanation steps drive the handle with the latest spec'() {
    const { pictures, taken } = stand();
    const problem = fact('a', 6, 4);
    pictures.show(problem);
    taken();
    for (let i = 0; i < problem.steps.length; i += 1) pictures.step(problem, i);
    assert.deepEqual(taken(), ['a.step 0 array 4', 'a.step 1 array 3', 'a.step 2 array 4']);
    pictures.show(fact('b', 2, 2));
    assert.deepEqual(taken(), ['a.clear', 'b.show']);
  },

  'pause, quit and round end take the object down'() {
    const { pictures, taken } = stand();
    const problem = fact('a', 3, 4);
    pictures.show(problem);
    pictures.hide();
    pictures.restore(problem);
    pictures.clear();
    assert.deepEqual(taken(), ['a.show', 'a.clear', 'a.show', 'a.clear']);
    pictures.show(problem);
    pictures.reveal(problem);
    pictures.clear();
    pictures.update(PAYOFF * 2);
    assert.deepEqual(taken(), ['a.show', 'a.reveal', 'a.clear']);
  },

  'the sheet shows one object per focused fact and never the tray'() {
    const { world, pictures, taken } = stand();
    pictures.fact(fact('a', 3, 4));
    pictures.fact(fact('a', 3, 4));
    pictures.fact(fact('b', 3, 5));
    pictures.fact(null);
    assert.deepEqual(taken(), ['a.show', 'a.clear', 'b.show', 'b.clear']);
    world.real = undefined;
    pictures.fact(fact('c', 3, 6));
    assert.deepEqual(taken(), []);
  },

  'only a page that asks for astronomy lists it'() {
    assert.ok(!menuGroups().some((group) => group.id === 'astro'));
    assert.equal(menuGroups(), GROUPS);
    assert.ok(!TOPICS.some((topic) => topic.group === 'astro'));
    assert.deepEqual(menuGroups(['astro', 'muldiv']).map((group) => group.id), ['astro', 'muldiv']);
    assert.ok(topicsIn('astro').length > 0);
    for (const topic of topicsIn('astro')) assert.equal(topicById(topic.id), topic);
    assert.equal(topicById('learn-3').group, 'muldiv');
  },
};

for (const [name, test] of Object.entries(tests)) {
  try {
    test();
  } catch (error) {
    console.error(`FAIL: ${name}\n${error.message}`);
    process.exit(1);
  }
}
console.log(`ok: ${Object.keys(tests).length} real-picture and group checks`);
