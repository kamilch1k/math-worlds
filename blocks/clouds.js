import * as THREE from 'three';
import { rng } from './random.js';

const COUNT = 16;
const WRAP = 150;

/** Flat blocky clouds drifting across the sky, one instanced draw. */
export function createClouds(scene) {
  const random = rng(5);
  const clouds = [];
  const puffs = [];
  for (let c = 0; c < COUNT; c++) {
    // Low clouds keep to lanes north and south of the island so they never drift through the house.
    const lane = (c % 2 ? 1 : -1) * (40 + random() * 80);
    clouds.push({ x: (random() * 2 - 1) * WRAP, y: 13 + random() * 12, z: lane, speed: 0.7 + random() * 0.8 });
    const parts = 3 + Math.floor(random() * 4);
    for (let i = 0; i < parts; i++) {
      puffs.push({
        cloud: c,
        offset: new THREE.Vector3(Math.round((random() - 0.5) * 10), Math.round(random() * 1.5), Math.round((random() - 0.5) * 6)),
        size: new THREE.Vector3(4 + Math.round(random() * 7), 1.5 + Math.round(random() * 1.5), 3 + Math.round(random() * 5)),
      });
    }
  }

  const material = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffd2a8, emissiveIntensity: 0.5 });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, puffs.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const still = new THREE.Quaternion();

  function place() {
    puffs.forEach((puff, i) => {
      const cloud = clouds[puff.cloud];
      position.set(cloud.x, cloud.y, cloud.z).add(puff.offset);
      mesh.setMatrixAt(i, matrix.compose(position, still, puff.size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  place();

  return {
    update(dt) {
      for (const cloud of clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > WRAP) cloud.x -= WRAP * 2;
      }
      place();
    },
  };
}
