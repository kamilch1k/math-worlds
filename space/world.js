import { createLighting } from './lighting.js';
import { createSky } from './sky.js';
import { createParticles, glowPalette } from './particles.js';
import { createRocket } from './rocket.js';
import { createJourney } from './journey.js';
import { createStreakFx, STREAK_LEVELS } from './streak-fx.js';
import { createMishaps } from './mishaps.js';
import { createFinale } from './finale.js';
import { createCameraRig } from './camera-rig.js';
import { createLabels, TOASTS } from './labels.js';
import { sounds } from './sounds.js';
import { spaceVizKit } from './viz-kit.js';
import { createReal } from './real/index.js';

export const META = {
  title: { ru: 'Звёздный рейс', en: 'Star Hop' },
  subtitle: { ru: 'Решай примеры и лети к новым планетам!', en: 'Solve sums and fly to new planets!' },
  stage: { fov: 40, exposure: 1, bloom: { strength: 0.7, radius: 0.5, threshold: 0.85 } },
};

// Cruising speed of the starfield per screen, plus what a boost and warp add on top.
const SPEED = { menu: 1.6, play: 3.2, end: 0.5 };
const BOOST_SPEED = 26;
const WARP_SPEED = 9;
const HOME = { menu: [-0.9, -0.1, 0.4], play: [-2.4, -0.4, 0], end: [-2.4, -0.4, 0] };
const MILESTONES = [
  [STREAK_LEVELS.tail, TOASTS.comet],
  [STREAK_LEVELS.warp, TOASTS.warp],
  [STREAK_LEVELS.shower, TOASTS.shower],
];
const CONFETTI = glowPalette(['#ff9ad5', '#ffe27a', '#7ff6ff', '#b69bff', '#9dffb0']);
const GESTURES = ['cheer', 'wave'];

export async function createWorld(stage) {
  const { scene, camera, renderer } = stage;
  createLighting(scene, renderer);
  const sky = createSky(stage);
  const particles = createParticles(scene, renderer, camera);
  const rocket = createRocket(particles);
  scene.add(rocket.group);
  const journey = createJourney(scene, particles, rocket);
  const fx = createStreakFx(scene, rocket, particles);
  const mishaps = createMishaps(scene, rocket, particles);
  const finale = createFinale(scene, rocket, particles);
  const rig = createCameraRig(camera);
  const labels = createLabels();
  const real = createReal(stage, { rig, particles, rocket, labels });
  let mode = 'menu';

  journey.onArrive = (planet, at) => {
    rocket.roll();
    rocket.pose('cheer', 1.6);
    sounds.arrive();
    particles.burst('confetti', at, CONFETTI, 120, 5, 0.34, 1.6);
    rig.shake(0.35);
    labels.toast(TOASTS.newPlanet, planet.name);
    labels.setCounts(journey.trail.count, journey.visitedCount);
  };
  journey.onStarLanded = (count) => labels.setCounts(count, journey.visitedCount);

  function enter(next) {
    mode = next;
    rig.setShot(next);
    rocket.setHome(...HOME[next]);
  }

  function clearRound() {
    finale.stop();
    fx.reset();
    mishaps.reset();
    particles.clear();
    labels.hideToast();
  }

  return {
    vizKit: spaceVizKit,
    real,
    update(dt, time) {
      real.update(dt);
      // The rocket steps aside while a real object stands.
      real.steer(dt, mode === 'play' ? HOME.play : null);
      const speed = SPEED[mode] + rocket.boostLevel * BOOST_SPEED + fx.warpLevel * WARP_SPEED;
      sky.update(dt, time, speed);
      rocket.update(dt, time);
      journey.update(dt, time);
      fx.update(dt, time, speed);
      mishaps.update(dt, time);
      finale.update(dt, time);
      particles.update(dt);
      rig.update(dt, time);
    },
    onMenu() {
      clearRound();
      journey.showcase();
      labels.showChip(false);
      enter('menu');
    },
    onRoundStart() {
      clearRound();
      journey.reset();
      labels.setCounts(0, 0);
      labels.showChip(true);
      enter('play');
    },
    onCorrect(result) {
      rocket.boost();
      rocket.pose(GESTURES[result.solved % GESTURES.length], 1.1);
      journey.collect();
      fx.setStreak(result.streak);
      sounds.boost();
      rig.shake(0.12);
      const milestone = MILESTONES.find(([streak]) => streak === result.streak);
      if (milestone) {
        labels.toast(milestone[1]);
        sounds.milestone(milestone[0]);
      }
    },
    onWrong() {
      mishaps.bonk();
      fx.setStreak(0);
      rig.shake(0.2);
    },
    onRoundEnd(stats) {
      const planet = journey.finale();
      enter('end');
      fx.celebrate();
      finale.start(stats, planet);
      labels.setCounts(stats.solved, journey.visitedCount);
      labels.toast(TOASTS.landed, planet?.name);
    },
  };
}
