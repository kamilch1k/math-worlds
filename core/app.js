import { createStage } from './stage.js';
import { createHud } from './hud.js';
import { Round } from './round.js';
import { topicById } from './math.js';
import { sfx } from './sound.js';
import { createViz } from './viz/viz.js';
import { createSheetCheer } from './sheet/reactions.js';

/**
 * Starts a world page. createWorld(stage) returns the world's hooks (all optional):
 *   update(dt, time), onMenu(), onRoundStart({ topic }), onCorrect(result),
 *   onWrong(result), onRoundEnd(stats); and world.vizKit themes the 3D problem pictures.
 * See README.md and core/CONTRACTS.md for what each result carries.
 */
export async function boot(createWorld, meta) {
  const stage = createStage(meta.stage);
  const world = await createWorld(stage);
  const viz = createViz(stage, world.vizKit);
  const sheetCheer = createSheetCheer(world);
  let round = null;
  let explained = null;

  const hud = createHud(meta, {
    onStart: start,
    onAnswer: answer,
    onHelp() {
      if (!round || round.over) return;
      explain(round.skip());
    },
    onPause: setPaused,
    onFinish: finish,
    // A step without its own picture keeps the latest one before it, so jumping to a step still shows it.
    onExplainStep(step, index) {
      viz.morph(explained.steps.slice(0, index + 1).findLast((s) => s.viz)?.viz ?? explained.viz);
    },
    onExplainClose: resume,
    onMenu() {
      round = null;
      viz.clear();
      hud.showMenu();
      world.onMenu?.();
    },
    onSafeArea: stage.setSafeArea,
    onSheet: openSheet,
    sheetCheer,
  });
  const panel = hud.play;

  function nextProblem() {
    panel.setProblem(round.problem);
    panel.setStats(round);
    viz.show(round.problem);
  }

  function start(topicId) {
    round = new Round(topicId);
    hud.startRound(topicId);
    nextProblem();
    world.onRoundStart?.({ topic: topicById(topicId) });
  }

  function openSheet(table) {
    round = null;
    viz.clear();
    hud.openSheet(table);
    sheetCheer.enter();
  }

  // Opens the step-by-step card for a problem the round has already moved past; the clocks wait.
  function explain(problem, timedOut) {
    explained = problem;
    round.paused = true;
    hud.openExplain(problem, timedOut);
  }

  function resume() {
    round.paused = false;
    panel.reset();
    hud.show('play');
    nextProblem();
  }

  // The pause button: the example and its picture are hidden while the clocks stand.
  function setPaused(paused) {
    if (!round || round.over || round.paused === paused) return;
    round.paused = paused;
    panel.setPaused(paused);
    if (paused) viz.clear();
    else viz.show(round.problem);
  }

  function advance(previous) {
    if (round.problem !== previous) nextProblem();
    else panel.setStats(round);
  }

  // A wrong answer, or an example whose time ran out. A revealed answer with steps opens the explanation.
  function missed(result) {
    sfx.wrong();
    world.onWrong?.(result);
    if (result.revealed && result.problem.steps) {
      explain(result.problem, result.timedOut);
      return;
    }
    panel.showWrong(result);
    if (result.revealed) viz.reveal(result.problem);
    else viz.wrong();
    advance(result.problem);
  }

  function answer(value) {
    if (!round || round.over || round.paused) return;
    const result = round.answer(value);
    if (result.unreduced) {
      panel.showUnreduced(value);
      return;
    }
    if (!result.correct) {
      missed(result);
      return;
    }
    sfx.correct(result.streak);
    panel.showCorrect(result);
    viz.solved(result.problem);
    world.onCorrect?.(result);
    advance(result.problem);
  }

  function finish() {
    const stats = round.finish();
    sfx.finish();
    viz.clear();
    hud.showResult(stats);
    world.onRoundEnd?.(stats);
  }

  stage.onUpdate((dt, time, clockDt) => {
    world.update?.(dt, time);
    if (!round || round.over) return;
    const event = round.tick(clockDt);
    if (event?.type === 'end') finish();
    else if (event?.type === 'expired') missed(event.result);
    else if (!round.paused) panel.setStats(round);
  });

  world.onMenu?.();
  // Handle for tools/shoot.mjs and the browser console.
  window.mathWorld = { stage, world, hud, viz, start, answer, finish, openSheet, get round() { return round; } };
}
