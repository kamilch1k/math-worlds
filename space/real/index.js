// Star Hop's real objects (world.real, core/CONTRACTS.md): picks what a problem is made of, builds it
// when shown and keeps it standing in front of the camera.
import * as THREE from 'three';
import { ArrayThing } from './array.js';
import { AreaThing } from './area.js';
import { ShareThing } from './share.js';
import { createDock } from './dock.js';
import { storyOf } from './words.js';
import { sounds } from '../sounds.js';
import { damp } from '../motion.js';

// Taken in turn, so one kind of problem keeps changing what it is made of.
const SKINS = {
  array: ['crates', 'solar', 'seats', 'fleet'],
  shape: ['pad', 'garden'],
  share: ['crystals', 'aliens'],
};
const THINGS = { array: ArrayThing, shape: AreaThing, share: ShareThing };
// Where the rocket waits, small, while an object stands: peeking in on the left, or off a narrow screen.
const ASIDE = { scale: 0.55, wideX: 80, narrowX: -140, up: 66, wide: 860 };

export function createReal(stage, { rig, particles, rocket, labels }) {
  const { scene, view } = stage;
  const dock = createDock(stage, rig);
  const turns = { array: 0, shape: 0, share: 0 };
  const shown = new Set();
  const deps = { particles, rocket, sounds };
  const aside = new THREE.Vector3();
  const home = new THREE.Vector3();
  let away = 0;

  function make(problem) {
    const spec = problem.viz;
    const kinds = SKINS[spec.type];
    // The fill-in sheet changes facts all the time, so it keeps to one kind.
    const skin = problem.topic === 'sheet' ? kinds[0] : kinds[turns[spec.type]++ % kinds.length];
    let thing = null;

    return {
      story: storyOf(skin, spec),
      show() {
        thing = new THINGS[spec.type](skin, spec, problem, deps);
        thing.build();
        dock.place(thing);
        scene.add(thing.root);
        shown.add(thing);
      },
      step(state, step, index) {
        thing.explain(state, index === problem.steps.length - 1);
      },
      wrong() {
        thing.wiggle();
        thing.hint();
      },
      solved: () => thing.solved(),
      reveal: () => thing.reveal(),
      clear() {
        shown.delete(thing);
        thing.dispose();
      },
    };
  }

  return {
    make,
    update(dt) {
      for (const thing of shown) {
        dock.place(thing, dt);
        thing.update(dt);
      }
      labels.makeWay(shown.size ? view.freeHeight : null);
      rig.steady(shown.size > 0);
    },
    /** Eases the rocket between its flying place `base` and its waiting place; no `base`: it is busy elsewhere. */
    steer(dt, base) {
      away += ((shown.size ? 1 : 0) - away) * damp(dt, 3);
      if (!base) return;
      const x = view.width >= ASIDE.wide ? ASIDE.wideX : ASIDE.narrowX;
      dock.point(aside, x, view.freeHeight - ASIDE.up, 1);
      home.set(...base).lerp(aside, away);
      rocket.setHome(home.x, home.y, home.z);
      rocket.group.scale.setScalar(1 + (ASIDE.scale - 1) * away);
    },
  };
}
