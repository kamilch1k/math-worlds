// Observatory: a real-looking solar system in 3D. The menu is an explore mode; each question sets up
// its scene (problem.scene): the solar system, the surface of a world, or a far star system.
import * as THREE from 'three';
import { el, replayClass } from '../core/dom.js';
import { ASTRO_GROUP } from '../core/topics/astro/index.js';
import { createBaker } from './gfx/baker.js';
import { createSky } from './gfx/sky.js';
import { createMaps } from './maps/index.js';
import { createSolar } from './solar/index.js';
import { createSurface } from './surface/index.js';
import { createSystems } from './systems/index.js';
import { createRig } from './camera.js';
import { createLabels } from './labels.js';
import { createFactCard } from './fact-card.js';
import { createPointer } from './pointer.js';
import { createFx } from './fx.js';
import { factGate } from './text.js';
import { sounds } from './sounds.js';

export const META = {
  title: { ru: 'Обсерватория', en: 'Observatory' },
  subtitle: { ru: 'Задачки про настоящие планеты и звёзды!', en: 'Puzzles about real planets and stars!' },
  groups: [ASTRO_GROUP.id],
  stage: { fov: 40, exposure: 1, bloom: { strength: 0.75, radius: 0.55, threshold: 0.9 } },
};

// How long the rocket's visit is watched before the next question's scene comes in.
const CHEER_SECONDS = 1;
const FLIGHT_SECONDS = 1.6;
const FALLBACK_SCENE = { kind: 'orbits', bodies: ['earth'] };

export async function createWorld(stage) {
  const { scene, camera } = stage;
  camera.near = 0.05;
  camera.far = 2000;
  camera.updateProjectionMatrix();

  const fade = el('div', 'astro-fade');
  document.body.append(fade);
  const baker = createBaker(stage.renderer);
  const maps = createMaps(baker);
  const sky = createSky(stage, baker);
  const solar = createSolar(stage, maps);
  const surface = createSurface(stage, maps);
  const systems = createSystems(stage, maps);
  const rig = createRig(stage);
  const labels = createLabels(stage);
  const fx = createFx(stage);
  const card = createFactCard(stage, { onPick: lookAt, onBack: () => lookAt(null) });

  let exploring = true;
  let active = null;
  let facts = factGate(null);
  let current = null;
  let pending = null;
  let hold = 0;
  // An explanation has started and its last step, which writes the answer, has not run yet.
  let untold = false;

  const setFor = (kind) => (kind === 'surface' ? surface : kind === 'system' ? systems : solar);

  function present(spec, problem) {
    const next = setFor(spec.kind);
    // Flying works inside the solar system; any other change of place goes through a short dark blink.
    const flies = next === solar && active === solar;
    if (active && !flies) replayClass(fade, 'out');
    for (const set of [solar, surface, systems]) set.group.visible = set === next;
    active = next;
    facts = factGate(problem);
    solar.clearGlow();
    const view = next.show(spec, facts, flies);
    rig.go(view.camera, flies ? FLIGHT_SECONDS : 0);
    labels.set(view.labels);
    stage.bloomPass.strength = view.bloom;
    scene.fog = view.fog ? new THREE.Fog(...view.fog) : null;
  }

  // Explore mode: one body close up with its fact card, or (null) the whole system.
  function lookAt(id) {
    if (id) sounds.pick();
    card.select(id);
    present(id ? { kind: 'focus', body: id } : { kind: 'explore' }, null);
  }

  function startPlaying() {
    exploring = false;
    card.open(false);
  }

  function showProblem(problem) {
    pending = null;
    current = problem;
    present(problem.scene ?? FALLBACK_SCENE, problem);
  }

  // Writes the answer in the scene and lets it be seen before the next one comes in.
  function tell() {
    untold = false;
    facts.reveal();
    hold = CHEER_SECONDS;
  }

  rig.setInsets(() => card.insets());
  createPointer(stage.renderer.domElement, {
    onDrag: rig.drag,
    onZoom: rig.zoom,
    onTap(x, y) {
      if (!exploring || active !== solar) return;
      const id = solar.pick(x, y);
      if (id) lookAt(id);
    },
  });
  present({ kind: 'explore' }, null);

  return {
    // Maps still to be painted (screenshot checks wait for 0).
    get pending() {
      return baker.pending;
    },
    update(dt, time) {
      baker.update();
      hold = Math.max(0, hold - dt);
      if (pending && !hold) showProblem(pending);
      active.update(dt, time, rig.yaw);
      rig.update(dt, time);
      active.frame?.();
      sky.update();
      fx.update(dt);
      labels.update();
    },
    onMenu() {
      pending = null;
      current = null;
      exploring = true;
      fx.clear();
      card.open(true);
      card.select(null);
      present({ kind: 'explore' }, null);
    },
    // Only leaves explore mode: the scene itself comes with onProblem.
    onRoundStart() {
      startPlaying();
      fx.clear();
      hold = 0;
      untold = false;
    },
    onProblem(problem) {
      startPlaying();
      // The explanation was closed early: its answer is still due.
      if (untold) tell();
      if (hold) pending = problem;
      else showProblem(problem);
    },
    onExplainStep(step, index, problem) {
      if (problem !== current) showProblem(problem);
      const last = index === problem.steps.length - 1;
      if (index === 0 || last) active.replay?.();
      if (active === solar) solar.glow(index > 0 ? 0.6 : 0);
      untold = !last;
      if (last) {
        facts.reveal();
        fx.party(1);
      }
    },
    onCorrect() {
      tell();
      fx.flyBy();
      sounds.visit();
      surface.cheer();
    },
    // The scene keeps its secrets even after a second miss: the explanation tells them.
    onWrong() {
      fx.comet();
      sounds.comet();
    },
    onRoundEnd() {
      pending = null;
      current = null;
      present({ kind: 'explore' }, null);
      fx.party();
      fx.flyBy();
      sounds.party();
    },
  };
}
