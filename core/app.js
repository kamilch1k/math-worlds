import { createStage } from './stage.js';
import { createHud } from './hud.js';
import { Round } from './round.js';
import { topicById } from './math.js';
import { sfx } from './sound.js';

/**
 * Starts a world page. createWorld(stage) returns the world's hooks (all optional):
 *   update(dt, time), onMenu(), onRoundStart({ topic }), onCorrect(result),
 *   onWrong(result), onRoundEnd(stats)
 * See README.md for what each result carries.
 */
export async function boot(createWorld, meta) {
  const stage = createStage(meta.stage);
  const world = await createWorld(stage);
  let round = null;

  const hud = createHud(meta, {
    onStart: start,
    onAnswer: answer,
    onMenu() {
      round = null;
      hud.showMenu();
      world.onMenu?.();
    },
    onSafeArea: stage.setSafeArea,
  });
  const panel = hud.play;

  function start(topicId) {
    round = new Round(topicId);
    hud.startRound(topicId);
    panel.setProblem(round.problem);
    panel.setStats(round);
    world.onRoundStart?.({ topic: topicById(topicId) });
  }

  function answer(value) {
    if (!round || round.over) return;
    const result = round.answer(value);
    if (result.correct) {
      sfx.correct(result.streak);
      panel.showCorrect(result);
      world.onCorrect?.(result);
    } else {
      sfx.wrong();
      panel.showWrong(result);
      world.onWrong?.(result);
    }
    panel.setProblem(round.problem);
    panel.setStats(round);
  }

  function finish() {
    const stats = round.finish();
    sfx.finish();
    hud.showResult(stats);
    world.onRoundEnd?.(stats);
  }

  stage.onUpdate((dt, time) => {
    world.update?.(dt, time);
    if (!round || round.over) return;
    if (round.tick(dt)) finish();
    else panel.setStats(round);
  });

  world.onMenu?.();
  // Handle for tools/shoot.mjs and the browser console.
  window.mathWorld = { stage, world, hud, start, answer, finish, get round() { return round; } };
}
