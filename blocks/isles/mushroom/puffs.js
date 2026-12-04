// Spore puffs: big glowing balls that drift above the forest and shine brighter at night, and the
// bursts the giant mushrooms blow out as a reward.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, approach, MOTION } from '../../engine/kit.js';
import { GIANTS } from './layout.js';

const COUNT = 18;
const DAY_LIGHT = 0.95;
const NIGHT_LIGHT = 1.9;
const COLORS = ['#8afff0', '#ffa8e4', '#fff2a0', '#a8b8ff'].map((hex) => new THREE.Color(hex));
const BURST = 22;
const BURST_GAP = 0.45;

// Three crossed boxes: a round puff of light from a few triangles.
function puffGeometry() {
  const boxes = [[1, 0.6, 0.6], [0.6, 1, 0.6], [0.6, 0.6, 1]].map((size) => new THREE.BoxGeometry(...size));
  return mergeGeometries(boxes);
}

// Floating spores keep to the back and the sides, so none hangs before the house.
function floaters() {
  const random = rng(41);
  return Array.from({ length: COUNT }, (_, i) => {
    const side = i % 3;
    const x = side === 0 ? -18 + random() * 8 : side === 1 ? 9 + random() * 9 : -9 + random() * 18;
    const z = side === 2 ? -16 + random() * 7 : -10 + random() * 14;
    return { x, y: 5 + random() * 8, z, size: 0.22 + random() * 0.3, phase: random() * 10 };
  });
}

// Where the tallest giant mushrooms blow their bursts from: just over each cap.
function vents(terrain) {
  return GIANTS.filter((g) => g.height >= 4).map(({ x, z, height }) => new THREE.Vector3(x + 0.5, terrain.surface(x, z) + height + 3, z + 0.5));
}

export function createPuffs({ scene, particles, terrain }) {
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(DAY_LIGHT) });
  const mesh = new THREE.InstancedMesh(puffGeometry(), material, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const list = floaters();
  list.forEach((_, i) => mesh.setColorAt(i, COLORS[i % COLORS.length]));
  scene.add(mesh);
  const tops = vents(terrain);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let light = DAY_LIGHT;
  let goal = DAY_LIGHT;
  let bursts = 0;
  let clock = 0;

  function burst() {
    for (const [index, top] of tops.entries()) {
      const color = COLORS[(index + bursts) % COLORS.length];
      for (let i = 0; i < BURST; i++) {
        const angle = (i / BURST) * Math.PI * 2;
        const speed = 2 + Math.random() * 2;
        particles.glow.emit(top.x, top.y + 0.4, top.z, Math.cos(angle) * speed, 2 + Math.random() * 3, Math.sin(angle) * speed,
          color, 1.8 + Math.random(), 0.16 + Math.random() * 0.14, MOTION.confetti, 1.8);
      }
    }
  }

  return {
    burst(times) {
      bursts = Math.max(bursts, times);
    },
    setNight(on) {
      goal = on ? NIGHT_LIGHT : DAY_LIGHT;
    },
    calm() {
      bursts = 0;
    },
    update(dt, time) {
      light = approach(light, goal, 1.2, dt);
      material.color.setScalar(light);
      list.forEach((puff, i) => {
        position.set(puff.x + Math.sin(time * 0.3 + puff.phase) * 0.8, puff.y + Math.sin(time * 0.7 + puff.phase * 2) * 0.6, puff.z);
        rotation.setFromAxisAngle(up, time * 0.4 + puff.phase);
        const breathe = puff.size * (1 + Math.sin(time * 1.8 + puff.phase) * 0.12);
        mesh.setMatrixAt(i, matrix.compose(position, rotation, scale.set(breathe, breathe, breathe)));
      });
      mesh.instanceMatrix.needsUpdate = true;
      clock -= dt;
      if (bursts > 0 && clock <= 0) {
        clock = BURST_GAP;
        burst();
        bursts -= 1;
      }
    },
  };
}
