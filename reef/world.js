import * as THREE from 'three';
import { time } from './util.js';
import { causticBoost } from './caustics.js';
import { createWater, FOG_DENSITY } from './water.js';
import { createSeabed } from './seabed.js';
import { createKelp } from './kelp.js';
import { createCorals } from './corals.js';
import { createParticles } from './particles.js';
import { createSchool } from './school.js';
import { createClam } from './clam.js';
import { createChest } from './chest.js';
import { createPuffer } from './puffer.js';
import { createTurtle } from './turtle.js';
import { createWhale } from './whale.js';
import { createJellies } from './jellies.js';
import { createDirector } from './director.js';
import { reefSounds } from './sounds.js';
import { reefVizKit } from './viz-kit.js';
import { createReal } from './real/index.js';
import { CLAM, heightAt } from './layout.js';

export const REEF_META = {
  title: { ru: 'Подводный мир', en: 'Deep Reef' },
  subtitle: { ru: 'Решай примеры, и в твою стаю приплывут новые рыбки!', en: 'Solve sums and new fish join your school!' },
  stage: { fov: 48, exposure: 0.95, bloom: { strength: 0.65, radius: 0.55, threshold: 0.88 } },
};

const VENTS = [[CLAM.x + 0.8, CLAM.z - 0.6], [-6, -2], [7, -3], [0, -6.5], [-12, -6], [13, -8], [3, -12], [-5, 3.5]];
const SPARKLE_EVERY = 0.5;

/** Deep Reef: every right answer hatches a fish from the pearl clam, and the school grows. */
export function createReef(stage) {
  const { scene, camera, renderer } = stage;
  const water = createWater(scene, camera);
  const { rockTops } = createSeabed(scene);
  createKelp(scene);
  const corals = createCorals(scene, rockTops);
  const vents = VENTS.map(([x, z]) => new THREE.Vector3(x, heightAt(x, z), z));
  const particles = createParticles(scene, renderer, vents, FOG_DENSITY);
  const school = createSchool(scene);
  const clam = createClam(scene);
  const chest = createChest(scene);
  const puffer = createPuffer(scene, particles);
  const turtle = createTurtle(scene);
  const whale = createWhale(scene);
  const jellies = createJellies(scene, FOG_DENSITY);
  const director = createDirector(camera);
  const real = createReal(scene, { director, particles, sounds: reefSounds, species: school.species });

  let now = 0;
  let lastSpecies = 0;
  let celebrating = false;
  let sparkleClock = 0;

  function hatch() {
    let k = lastSpecies;
    while (k === lastSpecies) k = 1 + Math.floor(Math.random() * (school.species.length - 1));
    lastSpecies = k;
    const mouth = clam.mouth;
    school.hatch(k, mouth);
    clam.pop();
    particles.burst(mouth, 22, { sparkle: true, color: '#ffe3f6', speed: 2.4, size: 0.22 });
    particles.burst(mouth, 12, { speed: 1.2, size: 0.12 });
    reefSounds.hatch();
  }

  // Streak 3 brings the turtle, 5 lights the jellies, 10 calls the whale; then it repeats.
  function streakEvent(streak) {
    if (streak % 10 === 0) {
      whale.swim();
      reefSounds.whale();
    } else if (streak % 5 === 0) {
      jellies.lightUp();
      reefSounds.jellies();
    } else if (streak % 10 === 3) {
      turtle.swim();
      reefSounds.turtle();
    }
  }

  function calm() {
    celebrating = false;
    chest.close();
    school.roam();
  }

  return {
    vizKit: reefVizKit,
    real,
    update(dt, t) {
      now = t;
      time.value = t;
      const whaleNear = whale.presence;
      water.setBoost(1 + whaleNear * 1.8);
      causticBoost.value = 1 + whaleNear * 0.9;
      director.setLift(whaleNear);
      director.update(dt, t);
      real.update(dt);
      water.update(dt);
      particles.update();
      corals.update(dt);
      school.update(dt, t);
      clam.update(dt, t);
      chest.update(dt, t);
      puffer.update(dt, t);
      turtle.update(dt, t);
      whale.update(dt, t);
      jellies.update(dt, t);
      if (celebrating && (sparkleClock -= dt) < 0) {
        sparkleClock = SPARKLE_EVERY;
        particles.burst(chest.top, 10, { sparkle: true, color: '#ffd36b', speed: 1.6, size: 0.2 });
      }
    },
    onMenu() {
      calm();
      director.menu();
    },
    onRoundStart() {
      calm();
      school.reset();
      corals.reset();
      director.play();
    },
    onCorrect(result) {
      hatch();
      corals.grow(result.solved);
      streakEvent(result.streak);
    },
    onWrong() {
      puffer.puff();
      reefSounds.puff();
    },
    onRoundEnd() {
      celebrating = true;
      chest.open();
      particles.burst(chest.top, 40, { sparkle: true, color: '#ffd36b', speed: 3, size: 0.26, delay: 0.4 });
      school.circle(chest.top);
      director.celebrate(chest.top, now);
      reefSounds.treasure();
    },
  };
}
