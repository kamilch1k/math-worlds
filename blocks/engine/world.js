import * as THREE from 'three';
import { createAtlas } from './atlas.js';
import { createSky } from './sky.js';
import { createClouds } from './clouds.js';
import { createTerrain, reservedBy } from './terrain.js';
import { createPlants } from './plants.js';
import { createLiquid } from './liquid.js';
import { createFlows } from './flows.js';
import { createParticles, MOTION } from './particles.js';
import { createAmbient } from './ambient.js';
import { createBuild } from './build.js';
import { createGems } from './gems.js';
import { createRainbow } from './rainbow.js';
import { createEffects } from './effects.js';
import { createHero, HERO_COLORS } from './hero.js';
import { createCubePet } from './pet.js';
import { createDirector } from './camera.js';
import { createTunes } from './sounds.js';
import { createVizKit } from './viz-kit.js';
import { createReal } from './real/index.js';
import { uTime } from './materials.js';

const WAVE_EVERY = 9;
const FINISH_GEMS = 6;

// Everything that stands still or only drifts: sky, ground, liquid and particles.
function createScenery(stage, biome, atlas) {
  const { scene, camera } = stage;
  const sky = createSky(stage, biome.sky);
  const clouds = biome.sky.clouds ? createClouds(scene, camera, biome.sky.clouds) : null;
  const reserved = reservedBy(biome.layout, biome.treasure);
  const terrain = createTerrain(biome, atlas, reserved);
  scene.add(terrain.mesh);
  const plants = biome.plants ? createPlants(terrain, biome.plants, reserved) : null;
  if (plants) scene.add(plants);
  const particles = {
    lit: createParticles(scene, { max: 900, lit: true }),
    glow: createParticles(scene, { max: 1400, lit: false }),
  };
  const liquid = createLiquid(scene, terrain, sky, biome.liquid);
  const flows = biome.flows ? createFlows(scene, sky, particles, biome.flows) : null;
  const ambient = createAmbient(particles, biome.ambient);
  const parts = [sky, clouds, liquid, flows, ambient, particles.lit, particles.glow].filter(Boolean);
  return { sky, terrain, plants, particles, ambient, parts };
}

/**
 * Cube Isle on one biome (isles/<id>/index.js, see BIOMES.md): every right answer adds to a structure.
 * Returns the world hooks core boot() expects; multiplication, division and area problems stand
 * in the scene as real things (real/).
 */
export async function createIsleWorld(stage, biome) {
  const { scene, camera } = stage;
  const { layout, structure } = biome;
  const atlas = createAtlas(biome.textures);
  const { sky, terrain, plants, particles, ambient, parts } = createScenery(stage, biome, atlas);
  const tunes = createTunes(structure.sound);
  const view = () => camera.position;
  const area = new THREE.Vector3(layout.focus.x, layout.ground, layout.focus.z);
  const launchY = biome.liquid.type === 'none' ? 0 : biome.liquid.y + 0.5;

  const director = createDirector(camera, biome.camera);
  const effects = createEffects({
    scene, glow: particles.glow, area, launchY, azimuth: biome.camera.play.az,
    fireworkColors: biome.fireworks, tunes, onBoom: () => director.nudge(0.5),
  });
  const [oreX, oreZ] = biome.treasure.at;
  const gems = createGems({
    scene, glow: particles.glow, atlas, tunes, treasure: biome.treasure,
    block: biome.blocks[biome.treasure.block],
    home: new THREE.Vector3(oreX + 0.5, terrain.surface(oreX, oreZ) + 0.5, oreZ + 0.5),
    ring: { x: area.x - 0.3, y: layout.ground + 9, z: area.z - 1.4, radius: 5.8 },
  });
  const rainbow = createRainbow(scene, particles.glow, area, camera, launchY - 0.8);
  const hero = createHero(scene, { x: layout.hero.x, y: terrain.surface(layout.hero.x, layout.hero.z), z: layout.hero.z }, view, biome.hero);
  const petContext = { scene, home: layout.pet, ground: terrain.surface, view, particles };
  const pet = typeof biome.pet === 'function' ? biome.pet(petContext) : createCubePet(petContext, biome.pet);

  let extras = {};
  const flagTop = () => {
    const [x, y, z] = structure.flag.at;
    return new THREE.Vector3(layout.origin.x + x + 0.5, layout.origin.y + y + structure.flag.height, layout.origin.z + z + 0.5);
  };
  const crown = () => (structure.flag ? flagTop() : new THREE.Vector3(area.x, layout.origin.y + build.height + 1, area.z));

  const build = createBuild({
    scene, atlas, particles: particles.lit, blocks: biome.blocks, structure, origin: layout.origin, tunes,
    events: {
      onPlaced: (tag, centre) => extras.onPlaced?.(tag, centre),
      onDone() {
        tunes.fanfare();
        effects.fireworks(4);
        effects.confetti(80);
        gems.bonus(crown(), FINISH_GEMS);
        extras.onBuildDone?.();
      },
    },
  });

  // What extras() and streak() receive.
  const game = {
    THREE, stage, scene, camera, biome, atlas, terrain, layout, sky, particles, build, tunes, area, MOTION, view,
    fireworks: (count) => effects.fireworks(count),
    confetti: (count) => effects.confetti(count),
    treasure: () => gems.burst(),
    rainbow() {
      rainbow.show();
      tunes.rainbow();
    },
    shake: (amount) => director.nudge(amount),
  };
  if (biome.extras) extras = (await biome.extras(game)) ?? {};
  const real = createReal({ scene, camera, atlas, terrain, plants, biome, director, particles: particles.lit, area, build, treasure: gems });

  const focus = new THREE.Vector3();
  const stepCentre = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const updaters = [...parts, build, gems, rainbow, effects, hero, pet, director];
  let playing = false;
  let waveClock = 0;

  // Keeps the whole structure in frame as it grows taller.
  function frameBuild() {
    const height = Math.max(4, build.height);
    focus.set(area.x, layout.ground + height * 0.45, area.z);
    director.focus(focus, biome.camera.play.radius + height * biome.camera.play.perHeight);
  }

  function setEvening(on) {
    sky.setDusk(on ? biome.sky.duskAmount : 0);
    build.setNight(on);
    ambient.setEvening(on);
    hero.setParty(on);
    pet.setParty(on);
    if (on) tunes.lightsOn();
    effects.hideBubble();
  }

  // A right answer adds to the structure; the hero, the pet and the island answer to it.
  function grow(result) {
    const step = build.placeNext(stepCentre);
    hero.celebrate(result.solved - 1, step);
    pet.cheer(result.streak);
    // Once everything is built, each right answer still brings a gift gem.
    if (!step) gems.bonus(crown());
    biome.streak(result.streak, game);
    frameBuild();
    director.nudge(0.25);
    extras.onCorrect?.(result);
  }

  return {
    real: { make: real.make },
    vizKit: createVizKit(atlas, biome.viz, { ...HERO_COLORS, ...biome.hero.colors }),
    update(dt, time) {
      uTime.value = time;
      for (const part of updaters) part.update(dt, time);
      // After the director, so number boards face where the camera now is.
      real.update(dt);
      extras.update?.(dt, time);
      if (playing) return;
      waveClock += dt;
      if (waveClock > WAVE_EVERY) {
        waveClock = 0;
        hero.wave();
      }
    },
    onMenu() {
      playing = false;
      real.drop();
      setEvening(false);
      build.setGhost(0);
      director.setMode('menu');
      extras.onMenu?.();
    },
    onRoundStart(info) {
      playing = true;
      real.drop();
      setEvening(false);
      build.reset();
      build.setGhost(1);
      gems.reset();
      rainbow.hide();
      director.setMode('play');
      frameBuild();
      extras.onRoundStart?.(info);
    },
    onCorrect(result) {
      real.afterArrival(() => grow(result));
    },
    onWrong(result) {
      hero.headTop(spot);
      build.wobble(spot);
      tunes.boing();
      hero.scratch();
      pet.puzzled();
      effects.puzzled(spot);
      extras.onWrong?.(result);
    },
    onRoundEnd(stats) {
      playing = false;
      real.flush();
      setEvening(true);
      build.setGhost(0);
      effects.confetti();
      effects.fireworks(3);
      director.setMode('result');
      frameBuild();
      extras.onRoundEnd?.(stats);
    },
  };
}
