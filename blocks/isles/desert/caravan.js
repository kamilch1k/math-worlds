// A caravan crossing the dunes behind the temple: a guide in a blue robe leading pack camels.
import * as THREE from 'three';
import { boxModel, approach } from '../../engine/kit.js';
import { CAMEL_BODY, PACK, LEG, HIPS, LEG_TOP } from './camel.js';
import { heightAt } from './horizon.js';

const CAMELS = 5;
const SCALE = 1.7;
const SPACING = 3.8;
const SPEED = 0.9;
// The road runs from one side to the other and starts again out of sight.
const HALF_WAY = 52;
const road = (x) => -25 + 3 * Math.sin(x * 0.09);

const GUIDE = [
  { s: [0.42, 0.62, 0.3], p: [0, 0.5, 0], c: 0x2f62c4 },
  { s: [0.46, 0.1, 0.34], p: [0, 0.22, 0], c: 0xffd447 },
  { s: [0.3, 0.28, 0.28], p: [0, 0.96, 0], c: 0xd59a6a },
  { s: [0.38, 0.16, 0.36], p: [0, 1.14, -0.01], c: 0xfff6e4 },
  { s: [0.32, 0.4, 0.08], p: [0, 0.94, -0.17], c: 0xfff6e4 },
  { s: [0.07, 1.4, 0.07], p: [0.32, 0.72, 0.06], c: 0x6e4420 },
  { s: [0.14, 0.2, 0.2], p: [-0.12, 0.1, 0], c: 0x5a3418 },
  { s: [0.14, 0.2, 0.2], p: [0.12, 0.1, 0], c: 0x5a3418 },
];

const matrix = new THREE.Matrix4();
const leg = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const scale = new THREE.Vector3(SCALE, SCALE, SCALE);

// The merged boxes of a model, repeated once for every camel.
function herd(scene, mesh, count) {
  const instances = new THREE.InstancedMesh(mesh.geometry, mesh.material, count);
  instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instances.frustumCulled = false;
  scene.add(instances);
  return instances;
}

export function createCaravan(scene) {
  const [body, lamp] = boxModel([...CAMEL_BODY, ...PACK]).children;
  const bodies = herd(scene, body, CAMELS);
  const lamps = herd(scene, lamp, CAMELS);
  // Each leg hangs from its hip at the origin, so it can swing.
  const legs = herd(scene, boxModel([{ ...LEG, p: [0, -LEG.s[1] / 2, 0] }]).children[0], CAMELS * HIPS.length);
  const guide = boxModel(GUIDE);
  guide.scale.setScalar(SCALE);
  scene.add(guide);

  // Where along the road each walker is, and its eased height.
  const walkers = Array.from({ length: CAMELS + 1 }, (_, i) => ({ back: i * SPACING, y: null }));
  let travelled = 22;

  // Walkers go towards -x, so those further back sit further to +x.
  function step(walker, dt) {
    const x = HALF_WAY - ((((travelled - walker.back) % (HALF_WAY * 2)) + HALF_WAY * 2) % (HALF_WAY * 2));
    const z = road(x);
    const ground = heightAt(x, z);
    walker.y = walker.y === null || Math.abs(walker.y - ground) > 6 ? ground : approach(walker.y, ground, 5, dt);
    walker.heading = Math.atan2(-1, road(x - 0.5) - road(x + 0.5));
    return position.set(x, walker.y, z);
  }

  return {
    update(dt, time) {
      travelled += dt * SPEED;
      step(walkers[0], dt);
      guide.position.copy(position);
      guide.position.y += Math.abs(Math.sin(time * 5)) * 0.1;
      guide.rotation.y = walkers[0].heading;
      for (let i = 0; i < CAMELS; i++) {
        const walker = walkers[i + 1];
        step(walker, dt);
        const gait = time * 4 + i * 1.7;
        position.y += Math.abs(Math.sin(gait)) * 0.08;
        euler.set(Math.sin(gait * 2) * 0.03, walker.heading, 0);
        matrix.compose(position, rotation.setFromEuler(euler), scale);
        bodies.setMatrixAt(i, matrix);
        lamps.setMatrixAt(i, matrix);
        HIPS.forEach(([x, z], k) => {
          // Diagonal legs move together.
          leg.makeRotationX(Math.sin(gait + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.42).setPosition(x, LEG_TOP, z);
          legs.setMatrixAt(i * HIPS.length + k, leg.premultiply(matrix));
        });
      }
      bodies.instanceMatrix.needsUpdate = true;
      lamps.instanceMatrix.needsUpdate = true;
      legs.instanceMatrix.needsUpdate = true;
    },
  };
}
