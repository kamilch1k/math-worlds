// Hot-air balloons: big ones drifting far behind the isles and a reward bunch of little ones that rise
// from the island. All share one instanced draw; the instance colour dyes the white envelope.
import * as THREE from 'three';
import { boxModel } from '../../engine/kit.js';

const DRIFTERS = [
  { at: [-42, 3, -40], size: 2.5, color: '#ff6a7a' },
  { at: [-12, 4, -56], size: 2.8, color: '#ffc23a' },
  { at: [34, 2, -48], size: 2.6, color: '#7ac4ff' },
  { at: [-24, -4, 15], size: 1.3, color: '#b48cff' },
];
const BUNCH = 18;
const LIFE = 6;
const LITTLE = 0.42;
const COLORS = ['#ff6a7a', '#ffc23a', '#7ac4ff', '#7ee08a', '#c79aff', '#ff9a4a'];

const ENVELOPE = 0xffffff;
const BAND = 0x8c8c8c;
const SHAPE = [
  { s: [0.7, 0.5, 0.7], p: [0, 0.25, 0], c: 0xb98048 },
  { s: [0.82, 0.12, 0.82], p: [0, 0.52, 0], c: 0x80522a },
  ...[-0.3, 0.3].flatMap((x) => [-0.3, 0.3].map((z) => ({ s: [0.06, 0.8, 0.06], p: [x, 0.95, z], c: 0x80522a }))),
  { s: [1.1, 0.4, 1.1], p: [0, 1.5, 0], c: BAND },
  { s: [1.9, 0.5, 1.9], p: [0, 1.95, 0], c: ENVELOPE },
  { s: [2.5, 0.9, 2.5], p: [0, 2.65, 0], c: ENVELOPE },
  { s: [0.55, 0.92, 2.56], p: [0, 2.65, 0], c: BAND },
  { s: [2.56, 0.92, 0.55], p: [0, 2.65, 0], c: BAND },
  { s: [2.1, 0.5, 2.1], p: [0, 3.35, 0], c: ENVELOPE },
  { s: [1.3, 0.3, 1.3], p: [0, 3.75, 0], c: BAND },
];

export function createBalloons(game) {
  const model = boxModel(SHAPE).children[0];
  const mesh = new THREE.InstancedMesh(model.geometry, model.material, DRIFTERS.length + BUNCH);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const color = new THREE.Color();
  for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, color.set(DRIFTERS[i]?.color ?? COLORS[i % COLORS.length]));
  game.scene.add(mesh);

  const little = Array.from({ length: BUNCH }, () => ({ age: LIFE, x: 0, z: 0, speed: 0, phase: 0 }));
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const still = new THREE.Quaternion();

  function put(i, x, y, z, size) {
    mesh.setMatrixAt(i, matrix.compose(position.set(x, y, z), still, scale.set(size, size, size)));
  }

  return {
    // A bunch of little balloons lifts off around the build.
    release() {
      little.forEach((balloon, i) => {
        const angle = (i / BUNCH) * Math.PI * 2 + Math.random() * 0.4;
        const radius = 5 + Math.random() * 4;
        balloon.x = game.area.x + Math.cos(angle) * radius;
        balloon.z = game.area.z + Math.sin(angle) * radius * 0.7;
        balloon.speed = 2 + Math.random() * 1.6;
        balloon.phase = Math.random() * 6;
        balloon.age = -Math.random() * 0.8;
      });
    },
    clear() {
      for (const balloon of little) balloon.age = LIFE;
    },
    update(dt, time) {
      DRIFTERS.forEach(({ at: [x, y, z], size }, i) => {
        put(i, x + Math.sin(time * 0.07 + i * 2) * 3, y + Math.sin(time * 0.4 + i * 1.7) * 0.8, z, size);
      });
      little.forEach((balloon, i) => {
        balloon.age = Math.min(LIFE, balloon.age + dt);
        const flying = balloon.age > 0 && balloon.age < LIFE;
        const size = flying ? LITTLE * Math.min(1, balloon.age * 3, (LIFE - balloon.age) * 2) : 0;
        const sway = Math.sin(time * 2 + balloon.phase) * 0.4;
        put(DRIFTERS.length + i, balloon.x + sway, game.layout.ground + Math.max(0, balloon.age) * balloon.speed, balloon.z, size);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
