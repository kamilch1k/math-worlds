import * as THREE from 'three';
import { createSky } from './sky.js';
import { createClouds } from './clouds.js';
import { createIsland } from './island.js';
import { createPlants } from './plants.js';
import { createWater } from './water.js';
import { createParticles } from './particles.js';
import { createBuild } from './build.js';
import { createGems } from './gems.js';
import { createRainbow } from './rainbow.js';
import { createEffects } from './effects.js';
import { createHero } from './hero.js';
import { createPet } from './pet.js';
import { createDirector } from './camera.js';
import { uTime } from './materials.js';
import { tunes } from './sounds.js';
import { vizKit } from './viz-kit.js';
import { FLAG_POLE } from './blueprint.js';
import { BUILD_ORIGIN, GROUND_Y, HERO_SPOT, PET_HOME } from './layout.js';

export const META = {
  title: { ru: 'Кубоостров', en: 'Cube Isle' },
  subtitle: { ru: 'Решай примеры и строй дом на острове!', en: 'Solve sums to build a house on the island!' },
  stage: { fov: 40, exposure: 1, bloom: { strength: 0.5, radius: 0.5, threshold: 0.92 } },
};

// Middle of the house, tower and front yard, where the camera looks while playing.
const BUILD_AREA = new THREE.Vector3(0.8, GROUND_Y, -0.6);
const PLANT_RANGE = 20;
const WAVE_EVERY = 9;

/** Cube Isle: a voxel island at golden hour where every right answer adds to a house. */
export function createWorld(stage) {
  const { scene, camera } = stage;
  const sky = createSky(stage);
  const clouds = createClouds(scene);
  const island = createIsland();
  scene.add(island.mesh, createPlants(island, PLANT_RANGE));
  const lit = createParticles(scene, { max: 900, lit: true });
  const glow = createParticles(scene, { max: 1400, lit: false });
  const water = createWater(stage, island, sky, lit);
  const build = createBuild(scene, lit);
  const gems = createGems(scene, glow);
  const rainbow = createRainbow(scene, glow, BUILD_AREA, camera);
  const director = createDirector(camera);
  const effects = createEffects(scene, glow, BUILD_AREA, () => director.nudge(0.5));
  const view = () => camera.position;
  const hero = createHero(scene, { x: HERO_SPOT.x, y: GROUND_Y, z: HERO_SPOT.z }, view);
  const pet = createPet(scene, PET_HOME, island.surface, view);

  const focus = new THREE.Vector3();
  const stepCenter = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const updaters = [sky, clouds, water, build, gems, rainbow, effects, hero, pet, lit, glow, director];
  let playing = false;
  let waveClock = 0;

  // Keeps the whole build in frame as it grows taller.
  function frameBuild() {
    const height = Math.max(4, build.height);
    focus.set(BUILD_AREA.x, GROUND_Y + height * 0.45, BUILD_AREA.z);
    director.focus(focus, 9.5 + height * 0.25);
  }

  function calm() {
    sky.setDusk(0);
    build.setNight(false);
    hero.setParty(false);
    pet.setParty(false);
    effects.calm();
  }

  function streakReaction(streak) {
    if (streak % 10 === 0) {
      rainbow.show();
      tunes.rainbow();
      effects.fireworks(6);
    } else if (streak % 5 === 0) {
      effects.fireworks(3);
    }
    if (streak % 5 === 3) gems.burst();
  }

  return {
    vizKit,
    update(dt, time) {
      uTime.value = time;
      for (const part of updaters) part.update(dt, time);
      if (playing) return;
      waveClock += dt;
      if (waveClock > WAVE_EVERY) {
        waveClock = 0;
        hero.wave();
      }
    },
    onMenu() {
      playing = false;
      calm();
      build.setGhost(0);
      director.setMode('menu');
    },
    onRoundStart() {
      playing = true;
      calm();
      build.reset();
      build.setGhost(1);
      gems.reset();
      rainbow.hide();
      director.setMode('play');
      frameBuild();
    },
    onCorrect(result) {
      const step = build.placeNext(stepCenter);
      hero.celebrate(result.solved - 1, step);
      pet.cheer(result.streak);
      if (!step) gems.bonus(spot.set(BUILD_ORIGIN.x + FLAG_POLE.x + 0.5, BUILD_ORIGIN.y + FLAG_POLE.y + FLAG_POLE.height, BUILD_ORIGIN.z + FLAG_POLE.z + 0.5));
      streakReaction(result.streak);
      frameBuild();
      director.nudge(0.25);
    },
    onWrong() {
      hero.headTop(spot);
      build.wobble(spot);
      tunes.boing();
      hero.scratch();
      pet.puzzled();
      effects.puzzled(spot);
    },
    onRoundEnd() {
      playing = false;
      sky.setDusk(0.8);
      build.setNight(true);
      build.setGhost(0);
      tunes.lightsOn();
      hero.setParty(true);
      pet.setParty(true);
      effects.celebrate();
      effects.fireworks(3);
      director.setMode('result');
      frameBuild();
    },
  };
}
