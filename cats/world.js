import * as THREE from 'three';
import { buildRoom } from './room.js';
import { addSky } from './sky.js';
import { addSign } from './sign.js';
import { Cat } from './cat.js';
import { Cast } from './cast.js';
import { Flock } from './butterflies.js';
import { Toys } from './toys.js';
import { createFx } from './fx.js';
import { CameraRig } from './cameraRig.js';
import { catSounds } from './sounds.js';
import { pounce, hop, tilt, groom, yawn } from './catActions.js';
import { catsVizKit } from './viz-kit.js';
import { createReal } from './real/index.js';

export const META = {
  title: { ru: 'Котокафе', en: 'Cat Café' },
  subtitle: { ru: 'Решай примеры — и в кафе придут новые котята!', en: 'Solve sums and new kittens move into the café!' },
  stage: { fov: 38, exposure: 0.95, bloom: { strength: 0.45, radius: 0.55, threshold: 0.92 } },
};

const MAIN_SCALE = 1.15;
const KITTEN_EVERY = 3;
const TOY_ORDER = ['yarn', 'fish', 'butterfly', 'mouse'];
const MENU_FLIGHT = { center: new THREE.Vector3(0.3, 2.0, 1.1), amp: new THREE.Vector3(1.3, 0.35, 0.45) };
const MENU_ROUTINE = [['watch', 5], ['groom', 3.6], ['watch', 4.5], ['yawn', 2.3]];
const SNORE_EVERY = 0.7;
const PURR_EVERY = 2.6;
const PURRS = 3;

function addLights(scene) {
  scene.add(new THREE.HemisphereLight('#ffe4cc', '#9a6252', 1.5));
  const fill = new THREE.DirectionalLight('#ffd6c2', 1.3);
  fill.position.set(4, 7, 9);
  scene.add(fill);
  const sun = new THREE.DirectionalLight('#ffb07a', 2.6);
  sun.position.set(2, 4.6, -12.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
}

/** Cat Café: a cosy room at sunset where a tabby catches toys and kittens move in. */
export function createWorld(stage) {
  const { scene, camera } = stage;
  scene.background = new THREE.Color('#2b1b26');
  addLights(scene);
  const layout = buildRoom(scene);
  const sky = addSky(scene);
  const sign = addSign(scene, META.title);
  const flock = new Flock(scene);
  const fx = createFx(scene, layout);
  const toys = new Toys(scene, flock, layout.basket, {
    onTrail: fx.trail,
    onLand(pos) {
      fx.sparkles(pos, 6, 1.2);
      catSounds.pop();
    },
  });
  const main = new Cat('tabby', MAIN_SCALE);
  main.placeAt(layout.mainSpot);
  scene.add(main.group);
  const cast = new Cast(scene, layout, fx);
  const rig = new CameraRig(camera);
  const real = createReal(scene, { fx, rig });
  const head = new THREE.Vector3();

  let mode = 'menu';
  let catches = 0;
  let partyQueued = null;
  let menuBird = null;
  let routine = 0;
  let routineLeft = 0;
  let snoreTimer = 0;
  let purrTimer = 0;
  let purrs = 0;

  function resetCafe() {
    cast.leaveAll();
    toys.clear();
    flock.reset();
    fx.clear();
    layout.bulbs.setRainbow(false);
    main.target.sleep = 0;
    main.play(null);
    main.placeAt(layout.mainSpot);
    menuBird = null;
    partyQueued = null;
  }

  function catchToy({ streak }) {
    toys.releaseAll();
    const kind = TOY_ORDER[catches % TOY_ORDER.length];
    const side = catches % 2 ? -1 : 1;
    catches += 1;
    const golden = streak >= 3 && streak % 3 === 0;
    const { toy, reach, low, watch } = toys.launch(kind, main, side, golden);
    main.play(pounce({
      reach,
      low,
      watch,
      onCatch() {
        toys.catchToy(toy);
        fx.sparkles(toy.pos, golden ? 26 : 12, golden ? 2.4 : 1.6);
        fx.hearts(main, 3 + Math.min(streak, 6), 1 + Math.min(streak, 10) * 0.05);
        catSounds.meow();
      },
      onRelease: () => toys.release(toy),
    }));
    if (golden) catSounds.chime();
  }

  function party(big) {
    cast.hopAll({
      spin: big,
      onHop(kitten, n) {
        fx.hearts(kitten, 2);
        catSounds.boing(n);
      },
    });
    partyQueued = { spin: big };
    if (big) {
      fx.confetti(main.home);
      catSounds.fanfare();
    }
  }

  function runRoutine(dt) {
    if (main.busy) return;
    main.look = menuBird?.pos ?? null;
    routineLeft -= dt;
    if (routineLeft > 0) return;
    routine = (routine + 1) % MENU_ROUTINE.length;
    const [step, seconds] = MENU_ROUTINE[routine];
    routineLeft = seconds;
    if (step === 'groom') main.play(groom(seconds));
    if (step === 'yawn') main.play(yawn());
  }

  function snooze(dt) {
    snoreTimer -= dt;
    if (snoreTimer <= 0) {
      snoreTimer = SNORE_EVERY;
      const sleepers = [main, ...cast.all].filter((cat) => cat.p.sleep > 0.8);
      if (sleepers.length) fx.snore(sleepers[Math.floor(Math.random() * sleepers.length)]);
    }
    purrTimer -= dt;
    if (purrTimer <= 0 && purrs < PURRS) {
      purrTimer = PURR_EVERY;
      purrs += 1;
      catSounds.purr();
    }
  }

  return {
    vizKit: catsVizKit,
    real,

    onMenu() {
      mode = 'menu';
      resetCafe();
      menuBird = flock.add();
      menuBird.pos.copy(MENU_FLIGHT.center);
      flock.wander(menuBird, MENU_FLIGHT);
      routine = 0;
      routineLeft = MENU_ROUTINE[0][1];
      rig.setMode('menu');
    },

    onRoundStart() {
      mode = 'play';
      resetCafe();
      catches = 0;
      rig.setMode('play');
      rig.setCrowd(0);
    },

    onCorrect(result) {
      catchToy(result);
      if (result.solved % KITTEN_EVERY === 0 && cast.addKitten()) rig.setCrowd(cast.count / layout.slots.length);
      if (result.streak % 5 === 0) party(result.streak % 10 === 0);
      layout.bulbs.setRainbow(result.streak >= 10);
    },

    onWrong() {
      toys.releaseAll();
      main.play(tilt());
      fx.bubble.show();
      catSounds.mrr();
      layout.bulbs.setRainbow(false);
      const idle = cast.all.filter((kitten) => !kitten.busy);
      if (idle.length) idle[Math.floor(Math.random() * idle.length)].play(tilt(1.3));
    },

    onRoundEnd() {
      mode = 'end';
      toys.releaseAll();
      layout.bulbs.setRainbow(false);
      main.play(null);
      main.target.sleep = 1;
      cast.gather(main.home);
      fx.confetti(main.home, 90);
      fx.sparkles(main.headPosition(head), 30, 2.2);
      snoreTimer = 1.2;
      purrTimer = 0.8;
      purrs = 0;
      rig.setMode('end');
    },

    update(dt, time) {
      if (mode === 'menu') runRoutine(dt);
      if (mode === 'end') snooze(dt);
      if (partyQueued && !main.busy) {
        main.play(hop({ count: 2, height: 0.45, spin: partyQueued.spin, onHop: () => fx.hearts(main, 4, 1.3) }));
        partyQueued = null;
      }
      rig.update(dt);
      sky.update(time);
      sign.rotation.z = 0.025 * Math.sin(time * 0.8);
      layout.bulbs.update(dt, time);
      flock.update(dt, time);
      main.update(dt, time);
      cast.update(dt, time);
      toys.update(dt);
      real.update(dt);
      fx.update(dt, camera);
      fx.bubble.update(dt, main.headPosition(head));
    },
  };
}
