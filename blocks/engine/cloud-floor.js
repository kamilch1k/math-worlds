import * as THREE from 'three';
import { rng } from './random.js';

const COUNT = 260;
const SPREAD = 160;

/**
 * For islands that float in the sky: a drifting sea of blocky clouds far below.
 * config: { type: 'none', y (cloud height), color, emissive, glow }.
 */
export function createCloudFloor(scene, terrain, sky, { y, color, emissive, glow }) {
  const random = rng(11);
  const puffs = Array.from({ length: COUNT }, () => ({
    x: (random() * 2 - 1) * SPREAD,
    y: y + random() * 3,
    z: (random() * 2 - 1) * SPREAD,
    size: new THREE.Vector3(7 + Math.round(random() * 12), 1 + Math.round(random() * 2), 6 + Math.round(random() * 10)),
    speed: 0.5 + random() * 0.8,
  }));
  const material = new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: glow });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const still = new THREE.Quaternion();

  function update(dt) {
    puffs.forEach((puff, i) => {
      puff.x += puff.speed * dt;
      if (puff.x > SPREAD) puff.x -= SPREAD * 2;
      mesh.setMatrixAt(i, matrix.compose(position.set(puff.x, puff.y, puff.z), still, puff.size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { update };
}
