// The surface set: standing on a world with an astronaut, ready to jump, weigh or read the temperature.
import * as THREE from 'three';
import { createSceneCache } from '../scene-cache.js';
import { bodyName, parseValue } from '../text.js';
import { buildPlace } from './places.js';
import { createAstronaut } from './astronaut.js';
import { createActions } from './actions.js';
import { createHanger, createHangs, levelPitch, backFog } from './hang.js';

const HAS_DAY_AND_NIGHT = ['mercury', 'moon'];
// Over the giants the camera keeps looking down enough to see the storms on the cloud deck.
const DECK_PITCH = { wide: 0.2, least: 0.11 };
const GROUND_PITCH = 0.09;

// Mercury and the Moon freeze by night: a frost question about them is asked in the dark.
function placeKey({ body, action }, facts) {
  const given = facts.problem?.data?.[0]?.value;
  const frost = action === 'thermometer' && given !== undefined && parseValue(given) < 0;
  return frost && HAS_DAY_AND_NIGHT.includes(body) ? `${body}-night` : body;
}

export function createSurface(stage, maps) {
  const group = new THREE.Group();
  group.visible = false;
  stage.scene.add(group);
  const places = createSceneCache(group, (key) => buildPlace(key, { maps }));
  const astronaut = createAstronaut();
  group.add(astronaut.group);
  const actions = createActions(group, astronaut);
  const hangs = createHangs(createHanger(stage));
  let place = null;
  let shot = null;

  function show(spec, facts) {
    place = places.get(placeKey(spec, facts));
    hangs.set(place.hangs);
    const act = actions.start(spec, { facts, floating: place.floating });
    // The name of the world stood on lies on the ground.
    const name = { kind: 'name', at: (out) => out.set(act.shot.x, 0, 1.3), text: () => [bodyName(spec.body)] };
    const { x, y, halfH } = act.shot;
    shot = { target: new THREE.Vector3(x, y, 0), halfW: 2.5, halfH, yaw: 0 };
    const camera = () => Object.assign(shot, {
      pitch: place.floating ? Math.max(DECK_PITCH.least, levelPitch(stage, DECK_PITCH.wide)) : levelPitch(stage, GROUND_PITCH),
    });
    return { camera, labels: [name, ...place.labels, ...act.labels], bloom: place.bloom, fog: place.fog };
  }

  return {
    group,
    show,
    update(dt, time) {
      if (!place) return;
      for (const update of place.updates) update(dt, time);
      astronaut.update(dt, time);
      actions.update(dt, time);
    },
    // After the camera has moved: sky things find their places and the haze its distance.
    frame() {
      hangs.frame();
      backFog(stage, place.fog, shot.target);
    },
    cheer() {
      astronaut.cheer();
    },
    replay() {
      actions.replay();
    },
  };
}
