// The big reward: a ring of little glowing mushrooms springs up around the house and hops.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOTION } from '../../engine/kit.js';

const COUNT = 22;
const RADIUS = { x: 7.6, z: 6.6 };
const STAY = 9;
const STAGGER = 0.07;
const GROW = 0.45;
const COLORS = ['#ff6ab8', '#5ae8ff', '#fff07a', '#8affb0'].map((hex) => new THREE.Color(hex));

function toadstoolGeometry() {
  const box = (w, h, d, y) => new THREE.BoxGeometry(w, h, d).translate(0, y, 0);
  return mergeGeometries([box(0.18, 0.42, 0.18, 0.21), box(0.72, 0.18, 0.72, 0.5), box(0.46, 0.14, 0.46, 0.66)]);
}

const outBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

export function createFairyRing({ scene, particles, terrain, area }) {
  const mesh = new THREE.InstancedMesh(toadstoolGeometry(), new THREE.MeshBasicMaterial(), COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const spots = Array.from({ length: COUNT }, (_, i) => {
    const angle = (i / COUNT) * Math.PI * 2;
    const x = area.x + Math.sin(angle) * RADIUS.x;
    const z = area.z + Math.cos(angle) * RADIUS.z;
    mesh.setColorAt(i, COLORS[i % COLORS.length]);
    return new THREE.Vector3(x, terrain.surface(x, z), z);
  });
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  let age = Infinity;
  let sprouted = 0;

  function sparkle(at, color) {
    for (let i = 0; i < 5; i++) {
      particles.glow.emit(at.x, at.y + 0.5, at.z, (Math.random() - 0.5) * 1.6, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 1.6,
        color, 0.8, 0.11, MOTION.spark, 2);
    }
  }

  return {
    sprout() {
      age = 0;
      sprouted = 0;
      mesh.visible = true;
    },
    clear() {
      age = Infinity;
      mesh.visible = false;
    },
    update(dt) {
      if (!mesh.visible) return;
      age += dt;
      for (; sprouted < COUNT && sprouted * STAGGER <= age; sprouted++) sparkle(spots[sprouted], COLORS[sprouted % COLORS.length]);
      spots.forEach((spot, i) => {
        const grown = THREE.MathUtils.clamp((age - i * STAGGER) / GROW, 0, 1);
        const gone = THREE.MathUtils.clamp(age - STAY - i * STAGGER, 0, 1);
        const size = grown ? outBack(grown) * (1 - gone) : 0;
        position.copy(spot);
        position.y += Math.max(0, Math.sin(age * 6 - i * 0.6)) * 0.25 * (1 - gone);
        mesh.setMatrixAt(i, matrix.compose(position, rotation, scale.set(size, size, size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (age > STAY + COUNT * STAGGER + 1) mesh.visible = false;
    },
  };
}
