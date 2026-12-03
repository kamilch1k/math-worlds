// The far-away set: other star systems and the other things the "other worlds" questions visit.
import * as THREE from 'three';
import { local } from '../../core/i18n.js';
import { SYSTEMS } from '../../core/topics/astro/data.js';
import { createSceneCache } from '../scene-cache.js';
import { createHanger, createHangs, levelPitch } from '../surface/hang.js';
import { trappist, kepler186 } from './stars.js';
import { hotBlue } from './storm.js';
import { betelgeuse, rogue } from './deep.js';
import { milkyWay } from './galaxy.js';
import { proxima, kepler16 } from './exo-land.js';
import { cancri, k218 } from './exo-sea.js';
import { alienOcean } from './ocean.js';

// How far back the camera stands from a system scene on a wide screen.
const WIDE_DISTANCE = 12;

const BUILDERS = {
  trappist1: trappist,
  proxima,
  kepler16,
  cancri55e: cancri,
  k218b: k218,
  kepler186f: kepler186,
  hd189733b: hotBlue,
  rogue,
  betelgeuse,
  milkyway: milkyWay,
  alienocean: alienOcean,
};

export function createSystems(stage, maps) {
  const group = new THREE.Group();
  group.visible = false;
  stage.scene.add(group);
  const scenes = createSceneCache(group, (id) => BUILDERS[id](maps));
  const hanger = createHanger(stage);
  const hangs = createHangs(hanger);
  let current = null;
  let shot = null;

  // The name stays at the top of the picture and the note about drawings at the bottom.
  const pinned = (kind, v, text, over) => ({ kind, over, text, at: (out) => hanger.point(0.5, v, 10, out) });

  return {
    group,
    show({ system }) {
      current = scenes.get(system);
      hangs.set(current.hangs);
      const { halfW, halfH, y, z, pitch, horizon } = current.view;
      shot = { target: new THREE.Vector3(0, y, z), halfW, halfH, yaw: 0, pitch };
      const camera = horizon ? () => Object.assign(shot, { pitch: levelPitch(stage, pitch) }) : () => shot;
      const labels = [
        pinned('big', 0.02, () => [local(SYSTEMS[system].name)], false),
        pinned('note', 0.99, () => [local(current.note)], true),
        ...current.labels,
      ];
      return { camera, labels, bloom: current.bloom, fog: current.fog };
    },
    update(dt, time) {
      for (const update of current?.updates ?? []) update(dt, time);
    },
    frame() {
      hangs.frame();
      const { fog } = stage.scene;
      if (!fog || !current.fog) return;
      // On a phone the camera stands much farther back, so the haze moves back with it.
      const back = Math.max(0, stage.camera.position.distanceTo(shot.target) - WIDE_DISTANCE);
      fog.near = current.fog[1] + back;
      fog.far = current.fog[2] + back;
    },
  };
}
