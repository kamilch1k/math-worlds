import * as THREE from 'three';

// Per-particle floats: position, velocity, colour, age, life, size, the motion preset values and a sway phase.
const STRIDE = 18;
const SPIN_AXIS = new THREE.Vector3(1, 1, 0.3).normalize();

/**
 * Motion presets, shared objects so emitting never allocates.
 * gravity pulls down (negative floats up), drag slows, grow scales the cube over its life,
 * sway (optional) drifts it side to side, like falling leaves.
 */
export const MOTION = {
  puff: { gravity: 5, drag: 3, spin: 6, grow: 0 },
  splash: { gravity: 9, drag: 0.6, spin: 4, grow: 0 },
  smoke: { gravity: -0.35, drag: 0.4, spin: 1.2, grow: 1.6 },
  spark: { gravity: 4, drag: 1.4, spin: 8, grow: 0 },
  trail: { gravity: 1, drag: 2, spin: 3, grow: 0 },
  firefly: { gravity: -0.08, drag: 0.2, spin: 2, grow: 0 },
  confetti: { gravity: 2.4, drag: 2.2, spin: 9, grow: 0 },
};

/**
 * A pool of little cubes in one instanced draw.
 * lit cubes take the scene light (dust, smoke, confetti); glow cubes are unlit and bloom (sparks, fireworks).
 */
export function createParticles(scene, { max, lit }) {
  const material = lit ? new THREE.MeshLambertMaterial() : new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color());
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);

  const data = new Float32Array(max * STRIDE);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  let alive = 0;

  function emit(x, y, z, vx, vy, vz, color, life, size, motion, boost = 1) {
    if (alive >= max) return;
    const o = alive * STRIDE;
    data[o] = x;
    data[o + 1] = y;
    data[o + 2] = z;
    data[o + 3] = vx;
    data[o + 4] = vy;
    data[o + 5] = vz;
    data[o + 6] = color.r * boost;
    data[o + 7] = color.g * boost;
    data[o + 8] = color.b * boost;
    data[o + 9] = 0;
    data[o + 10] = life;
    data[o + 11] = size;
    data[o + 12] = motion.gravity;
    data[o + 13] = motion.drag;
    data[o + 14] = motion.spin * (Math.random() < 0.5 ? -1 : 1);
    data[o + 15] = motion.grow;
    data[o + 16] = motion.sway ?? 0;
    data[o + 17] = Math.random() * Math.PI * 2;
    alive++;
  }

  function update(dt) {
    const matrices = mesh.instanceMatrix.array;
    const colors = mesh.instanceColor.array;
    for (let i = 0; i < alive; i++) {
      const o = i * STRIDE;
      data[o + 9] += dt;
      if (data[o + 9] >= data[o + 10]) {
        alive--;
        data.copyWithin(o, alive * STRIDE, alive * STRIDE + STRIDE);
        i--;
        continue;
      }
      const damp = Math.exp(-data[o + 13] * dt);
      data[o + 3] *= damp;
      data[o + 4] = data[o + 4] * damp - data[o + 12] * dt;
      data[o + 5] *= damp;
      data[o] += data[o + 3] * dt;
      data[o + 1] += data[o + 4] * dt;
      data[o + 2] += data[o + 5] * dt;
      const age = data[o + 9];
      if (data[o + 16]) {
        data[o] += Math.sin(age * 2.2 + data[o + 17]) * data[o + 16] * dt;
        data[o + 2] += Math.cos(age * 1.7 + data[o + 17]) * data[o + 16] * dt;
      }
      const q = age / data[o + 10];
      const fade = q > 0.65 ? (1 - q) / 0.35 : 1;
      const size = data[o + 11] * Math.min(1, age * 14) * fade * (1 + data[o + 15] * q);
      rotation.setFromAxisAngle(SPIN_AXIS, data[o + 14] * age);
      matrix.compose(position.set(data[o], data[o + 1], data[o + 2]), rotation, scale.set(size, size, size));
      matrix.toArray(matrices, i * 16);
      colors[i * 3] = data[o + 6];
      colors[i * 3 + 1] = data[o + 7];
      colors[i * 3 + 2] = data[o + 8];
    }
    mesh.count = alive;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }

  return {
    emit,
    update,
    clear() {
      alive = 0;
      mesh.count = 0;
    },
  };
}
