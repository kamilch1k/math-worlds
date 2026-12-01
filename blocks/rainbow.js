import * as THREE from 'three';
import { MOTION } from './particles.js';
import { WATER_Y } from './layout.js';

// Thin bands on a wide arch: its feet land beside the house and its top just clears the roof in the play view.
const CELL = 0.5;
const INNER = 20;
const BANDS = ['#ff5a5a', '#ff9f43', '#ffe14d', '#6ee06e', '#4dc3ff', '#6a7bff', '#c77dff'].map((hex) => new THREE.Color(hex));
const REVEAL_TIME = 1.6;
const BEHIND = 5;
const FEET_Y = WATER_Y - 0.3;
const GLOW = 1.35;

/** A pixel rainbow built cell by cell on a streak of 10; it always arches behind the house as seen from the camera. */
export function createRainbow(scene, glow, center, camera) {
  const cells = [];
  const outer = INNER + BANDS.length;
  for (let i = -outer; i < outer; i++) {
    for (let j = 0; j < outer; j++) {
      const r = Math.hypot(i + 0.5, j + 0.5);
      const band = Math.floor(r - INNER);
      if (band < 0 || band >= BANDS.length) continue;
      cells.push({
        x: (i + 0.5) * CELL,
        y: (j + 0.5) * CELL,
        color: BANDS[BANDS.length - 1 - band],
        sweep: 1 - Math.atan2(j + 0.5, i + 0.5) / Math.PI,
      });
    }
  }

  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, CELL, CELL), material, cells.length);
  cells.forEach((cell, i) => mesh.setColorAt(i, cell.color.clone().multiplyScalar(GLOW)));
  mesh.frustumCulled = false;
  // After the sea (renderOrder 1), which writes no depth and would otherwise paint over the arch.
  mesh.renderOrder = 3;
  const group = new THREE.Group();
  group.visible = false;
  group.add(mesh);
  scene.add(group);

  const matrix = new THREE.Matrix4();
  const world = new THREE.Vector3();
  let reveal = REVEAL_TIME;

  function layout(progress) {
    cells.forEach((cell, i) => {
      const s = THREE.MathUtils.clamp((progress - cell.sweep) * 6, 0, 1);
      matrix.makeScale(s, s, s).setPosition(cell.x, cell.y, 0);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  function faceCamera() {
    const az = Math.atan2(camera.position.x - center.x, camera.position.z - center.z);
    group.rotation.y = az;
    group.position.set(center.x - Math.sin(az) * BEHIND, FEET_Y, center.z - Math.cos(az) * BEHIND);
  }

  return {
    show() {
      if (group.visible) {
        for (let k = 0; k < 40; k++) {
          const cell = cells[Math.floor(Math.random() * cells.length)];
          world.set(cell.x, cell.y, 0.4);
          group.localToWorld(world);
          glow.emit(world.x, world.y, world.z, 0, 0.6, 0, cell.color, 1.2, 0.2, MOTION.firefly, 2);
        }
        return;
      }
      group.visible = true;
      reveal = 0;
      layout(0);
    },
    hide() {
      group.visible = false;
      reveal = REVEAL_TIME;
    },
    update(dt) {
      if (!group.visible) return;
      faceCamera();
      if (reveal >= REVEAL_TIME) return;
      reveal = Math.min(REVEAL_TIME, reveal + dt);
      layout((reveal / REVEAL_TIME) * 1.2);
    },
  };
}
