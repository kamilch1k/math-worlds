import { createStage } from './stage.js';
import { createHud } from './hud.js';
import { Round } from './round.js';
import { topicById } from './math.js';
import { sfx } from './sound.js';
import { createViz } from './viz/viz.js';
import { createPictures } from './pictures.js';
import { createSheetCheer } from './sheet/reactions.js';

/**
 * Starts a world page. createWorld(stage) returns the world's hooks (all optional):
 *   update(dt, time), onMenu(), onRoundStart({ topic }), onProblem(problem), onExplainStep(step, index, problem),
 *   onCorrect(result), onWrong(result), onRoundEnd(stats); world.vizKit themes the floating problem pictures and
 *   world.real shows problems as objects in the world instead. meta.groups names the topic groups of the menu.
 * See README.md and core/CONTRACTS.md for what each result carries.
 */
export async function boot(createWorld, meta) {
  const stage = createStage(meta.stage);
  const world = await createWorld(stage);
  const viz = createViz(stage, world.vizKit);
  const pictures = createPictures(world, viz);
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
    onExplainStep(step, index) {
      world.onExplainStep?.(step, index, explained);
      pictures.step(explained, index);
    },
    onExplainClose: resume,
    onMenu() {
      round = null;
      pictures.clear();
      hud.showMenu();
      world.onMenu?.();
    },
    onSafeArea: stage.setSafeArea,
    onSheet: openSheet,
    onSheetFact: pictures.fact,
    sheetCheer,
  });
  const panel = hud.play;

  function nextProblem() {
    world.onProblem?.(round.problem);
    panel.setProblem(round.problem, pictures.show(round.problem));
    panel.setStats(round);
  }

  function start(topicId) {
    round = new Round(topicId);
    hud.startRound(topicId);
    world.onRoundStart?.({ topic: topicById(topicId) });
    nextProblem();
  }

  function openSheet(table) {
    round = null;
    pictures.clear();
    hud.openSheet(table, sheetCheer.enter);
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
    if (paused) pictures.hide();
    else pictures.restore(round.problem);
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
    if (result.revealed) pictures.reveal(result.problem);
    else pictures.wrong();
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
    pictures.solved(result.problem);
    world.onCorrect?.(result);
    advance(result.problem);
  }

  function finish() {
    const stats = round.finish();
    sfx.finish();
    pictures.clear();
    hud.showResult(stats);
    world.onRoundEnd?.(stats);
  }

  stage.onUpdate((dt, time, clockDt) => {
    world.update?.(dt, time);
    pictures.update(dt);
    if (!round || round.over) return;
    const event = round.tick(clockDt);
    if (event?.type === 'end') finish();
    else if (event?.type === 'expired') missed(event.result);
    else if (!round.paused) panel.setStats(round);
  });

  world.onMenu?.();
  // Handle for tools/shoot.mjs and the browser console.
  window.mathWorld = { stage, world, hud, viz, pictures, start, answer, finish, openSheet, get round() { return round; } };
}
