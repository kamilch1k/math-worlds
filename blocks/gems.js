import * as THREE from 'three';
import { atlasTextures, blockGeometry } from './atlas.js';
import { glowByInstanceColor } from './materials.js';
import { MOTION } from './particles.js';
import { approach } from './shapes.js';
import { tunes } from './sounds.js';
import { GROUND_Y, ORE_CELL } from './layout.js';

const MAX_GEMS = 72;
const GEMS_PER_BURST = 6;
const SHAKE_TIME = 0.45;
const REGROW_TIME = 2.5;
const FLIGHT_TIME = 0.7;
const RING = { x: 0.5, y: GROUND_Y + 9, z: -2, radius: 5.8, spin: 0.35 };
const GOLDEN_ANGLE = 2.39996;
const COLORS = ['#4fe6ff', '#ff6ad5', '#ffe14d', '#7cff7a', '#b48cff'].map((hex) => new THREE.Color(hex));

/** The glowing ore block that bursts into gems on a streak of 3; the gems then circle above the house. */
export function createGems(scene, glow) {
  const { map, glowMap } = atlasTextures();
  const oreMaterial = new THREE.MeshStandardMaterial({ map, emissiveMap: glowMap, emissive: 0xffffff, emissiveIntensity: 2, roughness: 0.6 });
  const ore = new THREE.Mesh(blockGeometry('ore'), oreMaterial);
  const home = new THREE.Vector3(ORE_CELL.x + 0.5, GROUND_Y + 0.5, ORE_CELL.z + 0.5);
  ore.position.copy(home);
  ore.castShadow = true;

  const gemMaterial = glowByInstanceColor(new THREE.MeshStandardMaterial({ roughness: 0.2, flatShading: true }), 'gem-glow', 0.9);
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.32), gemMaterial, MAX_GEMS);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.setColorAt(0, COLORS[0]);
  mesh.count = 0;
  scene.add(ore, mesh);

  const gems = Array.from({ length: MAX_GEMS }, () => ({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), age: 0 }));
  const slot = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const unit = new THREE.Vector3(1, 1, 1);
  const state = { mode: 'idle', t: 0, pending: 0 };
  let count = 0;

  function slotPosition(i, time) {
    const angle = i * GOLDEN_ANGLE + time * RING.spin;
    const radius = RING.radius + (i % 3) * 0.7;
    return slot.set(
      RING.x + Math.cos(angle) * radius,
      RING.y + Math.floor(i / 12) * 0.8 + Math.sin(time * 1.6 + i) * 0.25,
      RING.z + Math.sin(angle) * radius,
    );
  }

  // Throws n gems up from a point; they fly to their places in the ring.
  function release(from, n) {
    for (let k = 0; k < n && count < MAX_GEMS; k++) {
      const gem = gems[count];
      const angle = Math.random() * Math.PI * 2;
      gem.pos.copy(from);
      gem.vel.set(Math.cos(angle) * 2.5, 6 + Math.random() * 3, Math.sin(angle) * 2.5);
      gem.age = 0;
      mesh.setColorAt(count, COLORS[count % COLORS.length]);
      count++;
    }
    mesh.count = count;
    mesh.instanceColor.needsUpdate = true;
    for (let i = 0; i < 24; i++) {
      const c = COLORS[i % COLORS.length];
      glow.emit(from.x, from.y, from.z, (Math.random() - 0.5) * 7, Math.random() * 6, (Math.random() - 0.5) * 7, c, 0.7, 0.14, MOTION.spark, 2);
    }
  }

  function updateOre(dt, time) {
    state.t += dt;
    oreMaterial.emissiveIntensity = 1.6 + Math.sin(time * 3) * 0.6;
    if (state.mode === 'shaking') {
      ore.position.set(home.x + Math.sin(time * 60) * 0.06, home.y, home.z + Math.cos(time * 53) * 0.06);
      ore.scale.setScalar(1 + state.t * 0.3);
      if (state.t >= SHAKE_TIME) {
        release(home, state.pending);
        state.mode = 'gone';
        state.t = 0;
        ore.visible = false;
      }
    } else if (state.mode === 'gone' && state.t >= REGROW_TIME) {
      state.mode = 'idle';
      ore.visible = true;
      ore.position.copy(home);
      ore.scale.setScalar(0.01);
    } else if (state.mode === 'idle') {
      ore.scale.setScalar(approach(ore.scale.x, 1, 8, dt));
    }
  }

  return {
    burst() {
      tunes.gems();
      if (state.mode === 'idle') {
        state.mode = 'shaking';
        state.t = 0;
        state.pending = GEMS_PER_BURST;
      } else {
        release(home, GEMS_PER_BURST);
      }
    },
    // A gift gem from the finished house's top, for right answers after the blueprint is done.
    bonus(from) {
      release(from, 1);
    },
    reset() {
      count = 0;
      mesh.count = 0;
    },
    update(dt, time) {
      updateOre(dt, time);
      for (let i = 0; i < count; i++) {
        const gem = gems[i];
        gem.age += dt;
        if (gem.age < FLIGHT_TIME) {
          gem.vel.y -= 9 * dt;
          gem.pos.addScaledVector(gem.vel, dt);
        } else {
          gem.pos.lerp(slotPosition(i, time), 1 - Math.exp(-4 * dt));
        }
        rotation.setFromAxisAngle(up, time * 2 + i);
        mesh.setMatrixAt(i, matrix.compose(gem.pos, rotation, unit));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
