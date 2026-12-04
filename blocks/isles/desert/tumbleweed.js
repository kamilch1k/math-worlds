// Tumbleweeds bouncing downwind behind the temple and along the river bank.
import * as THREE from 'three';
import { boxModel, rng, MOTION } from '../../engine/kit.js';
import { heightAt } from './horizon.js';

const TWIGS = 22;
const RADIUS = 0.62;
// [z of its lane, start x, speed]. Lanes miss the temple and the terrace the maths objects use.
const LANES = [[-10.5, -6, 2.6], [-17, 9, 3.4], [6, 13, 2], [-21, -20, 4], [1.5, 9, 1.7]];
const FROM = -34;
const TO = 34;
// The near lanes only run on the right of the temple.
const NEAR_FROM = 8;

const SAND = new THREE.Color('#f0c27c');
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const axis = new THREE.Vector3(0.25, 0.1, -1).normalize();
const scale = new THREE.Vector3();

// A ball of crossed dry twigs.
function twigs() {
  const random = rng(53);
  const angle = () => (random() - 0.5) * Math.PI * 2;
  return Array.from({ length: TWIGS }, (_, i) => ({
    s: [RADIUS * (1.3 + random() * 0.7), 0.07, 0.07],
    p: [(random() - 0.5) * 0.5, (random() - 0.5) * 0.5, (random() - 0.5) * 0.5],
    c: [0xb98a48, 0x8e6630, 0xd2a862][i % 3],
    r: [angle(), angle(), angle()],
  }));
}

export function createTumbleweeds(scene, particles, terrain) {
  const model = boxModel(twigs()).children[0];
  const mesh = new THREE.InstancedMesh(model.geometry, model.material, LANES.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);

  const weeds = LANES.map(([z, x, speed], i) => ({
    x, z, speed, from: z > -3 ? NEAR_FROM : FROM, phase: i * 1.9, size: 0.8 + (i % 3) * 0.18, y: null, hop: 0,
  }));
  const groundAt = (x, z) => (terrain.column(Math.floor(x), Math.floor(z)) ? terrain.surface(x, z) : heightAt(x, z));

  return {
    update(dt, time) {
      weeds.forEach((weed, i) => {
        weed.x += weed.speed * dt;
        if (weed.x > TO) {
          weed.x = weed.from;
          weed.y = null;
        }
        const ground = groundAt(weed.x, weed.z);
        // It rides up a step at once but falls softly off one.
        weed.y = weed.y === null ? ground : Math.max(ground, weed.y - dt * 5);
        const bounce = Math.abs(Math.sin(time * 2.7 + weed.phase));
        const height = bounce * bounce * 0.9;
        if (height < 0.05 && weed.hop >= 0.05) {
          particles.lit.emit(weed.x, weed.y + 0.1, weed.z, -0.6, 0.8, 0, SAND, 0.6, 0.18, MOTION.puff);
        }
        weed.hop = height;
        position.set(weed.x, weed.y + weed.size * RADIUS + height, weed.z);
        rotation.setFromAxisAngle(axis, (weed.x / (RADIUS * weed.size)) + weed.phase);
        mesh.setMatrixAt(i, matrix.compose(position, rotation, scale.setScalar(weed.size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
