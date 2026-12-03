// Draws any number of counted units with one skin, one InstancedMesh per part.
import * as THREE from 'three';
import { clamp01 } from '../util.js';

const LIGHT_TIME = 0.25;
const GROW_TIME = 0.3;
const HOP = 0.22;
const DIM = 0.55;

const dummy = new THREE.Object3D();
const color = new THREE.Color();
const lit = new THREE.Color();

/** A unit's state; x, y, z are around the thing's origin and may be moved by its owner every frame. */
export function unit(x, z, appearAt = 0, delay = 0) {
  return { x, y: 0, z, appearAt, delay, litAt: Infinity, dim: false };
}

/** Is the unit marked (its light has come on) at this time? */
export const isLit = (one, time) => time >= one.litAt;

export function createUnits(thing, skin, units) {
  const meshes = skin.parts.map((part) => {
    const mesh = thing.instances(part.geometry(units.length), part.material, units.length);
    mesh.castShadow = skin.shadow ?? true;
    mesh.userData.ownGeometry = part.ownGeometry;
    return mesh;
  });

  return {
    update(time, joy) {
      units.forEach((one, i) => {
        const state = {
          time,
          phase: i * 1.7,
          lit: clamp01((time - one.litAt) / LIGHT_TIME),
          joy: joy - one.delay,
          grow: Math.max(0.001, clamp01((time - one.appearAt) / GROW_TIME)),
        };
        meshes.forEach((mesh, p) => {
          const part = skin.parts[p];
          dummy.position.set(one.x, skin.lift + one.y + Math.sin(Math.PI * state.lit) * HOP, one.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);
          skin.pose(dummy, p, state);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          color.set(Array.isArray(part.rest) ? part.rest[i % part.rest.length] : part.rest);
          color.lerp(lit.set(part.lit), state.lit);
          if (one.dim) color.multiplyScalar(DIM);
          mesh.setColorAt(i, color);
        });
      });
      for (const mesh of meshes) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
