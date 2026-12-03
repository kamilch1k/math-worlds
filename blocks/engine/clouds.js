import * as THREE from 'three';
import { rng } from './random.js';

const WRAP = 150;
// Puffs nearer to the camera than this share of the way to the island shrink away: clouds are
// backdrop only and never loom in front as big white slabs.
const GONE = 0.8;

/** Flat blocky clouds drifting across the sky, one instanced draw (biome.sky.clouds). */
export function createClouds(scene, camera, { count, color, emissive, glow, height: [low, high] }) {
  const random = rng(5);
  const clouds = [];
  const puffs = [];
  for (let c = 0; c < count; c++) {
    // Clouds keep to lanes north and south of the island so they never drift through the build.
    const lane = (c % 2 ? 1 : -1) * (40 + random() * 80);
    clouds.push({ x: (random() * 2 - 1) * WRAP, y: low + random() * (high - low), z: lane, speed: 0.7 + random() * 0.8 });
    const parts = 3 + Math.floor(random() * 4);
    for (let i = 0; i < parts; i++) {
      puffs.push({
        cloud: c,
        offset: new THREE.Vector3(Math.round((random() - 0.5) * 10), Math.round(random() * 1.5), Math.round((random() - 0.5) * 6)),
        size: new THREE.Vector3(4 + Math.round(random() * 7), 1.5 + Math.round(random() * 1.5), 3 + Math.round(random() * 5)),
      });
    }
  }

  const material = new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: glow });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, puffs.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const still = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  function place() {
    const island = camera.position.length();
    puffs.forEach((puff, i) => {
      const cloud = clouds[puff.cloud];
      position.set(cloud.x, cloud.y, cloud.z).add(puff.offset);
      scale.copy(puff.size).multiplyScalar(THREE.MathUtils.smoothstep(position.distanceTo(camera.position), island * GONE, island * (2 - GONE)));
      mesh.setMatrixAt(i, matrix.compose(position, still, scale));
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
