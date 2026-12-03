// A stand-in for core/app.js to look at the astro world: a plain box takes the HUD's place.
// demo.show(sceneSpec, problem?), demo.ask(topicId, kind?), demo.solve(), demo.explain(i), demo.menu().
import { createStage } from '../../core/stage.js';
import { setLang } from '../../core/i18n.js';
import { ASTRO_TOPICS } from '../../core/topics/astro/index.js';
import { createWorld, META } from '../../astro/world.js';

const WIDE_SCREEN = 860;

const stage = createStage(META.stage);
const world = await createWorld(stage);
stage.onUpdate((dt, time) => world.update(dt, time));
world.onMenu();

const box = document.createElement('div');
box.className = 'card';
document.body.append(box);

function layout() {
  const wide = window.innerWidth >= WIDE_SCREEN;
  const side = wide
    ? 'right:18px;top:74px;width:380px;height:calc(100% - 92px)'
    : 'left:10px;right:10px;bottom:10px;height:58%';
  box.style.cssText = `position:fixed;padding:18px;overflow:auto;${side}`;
  stage.setSafeArea(wide ? { right: 404, bottom: 0 } : { right: 0, bottom: Math.round(window.innerHeight * 0.58) + 24 });
}
window.addEventListener('resize', layout);
layout();

let problem = null;

function describe() {
  if (!problem) {
    box.textContent = '';
    return;
  }
  const facts = (problem.data ?? []).map((fact) => `${fact.label.ru}: ${fact.value} ${fact.unit.ru}`).join('; ');
  box.textContent = [problem.story?.ru, problem.prompt.ru, facts].filter(Boolean).join(' — ');
}

window.demo = {
  stage,
  world,
  get problem() {
    return problem;
  },
  show(spec, given = null) {
    problem = given;
    describe();
    world.onRoundStart({});
    world.onProblem(given ? { ...given, scene: spec } : { scene: spec, data: null, answer: { value: -1 }, steps: [] });
  },
  // A real problem from a topic; kind and body narrow down which scene to wait for.
  ask(topicId, kind = null, match = null) {
    const topic = ASTRO_TOPICS.find((item) => item.id === topicId);
    let next = topic.make();
    for (let i = 0; i < 500 && kind; i += 1, next = topic.make()) {
      const scene = JSON.stringify(next.scene);
      if (next.scene.kind === kind && (!match || scene.includes(match))) break;
    }
    problem = next;
    describe();
    world.onRoundStart({});
    world.onProblem(problem);
    return { scene: problem.scene, answer: problem.answer.value, data: problem.data?.map((fact) => fact.value) };
  },
  solve() {
    world.onCorrect({ streak: 1, solved: 1, problem });
  },
  miss() {
    world.onWrong({ revealed: false, problem });
  },
  explain(index) {
    world.onExplainStep(problem.steps[index], index, problem);
  },
  finish() {
    world.onRoundEnd({ solved: 5 });
  },
  menu() {
    problem = null;
    describe();
    world.onMenu();
  },
  lang: setLang,
  // Waits until every map is painted, then runs the world forward.
  async settle(seconds = 3) {
    while (world.pending) await new Promise((resolve) => setTimeout(resolve, 100));
    stage.advance(seconds, 1 / 30);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return 'settled';
  },
};
