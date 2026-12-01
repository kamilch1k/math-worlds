import * as THREE from 'three';

// Where the reef's pieces stand. The camera looks from +z towards the origin.
export const CLAM = new THREE.Vector3(1.6, 0, 4.6);
export const CHEST = new THREE.Vector3(-3.6, 0, 1.6);
export const PUFFER_HOME = new THREE.Vector3(-1.5, 1.4, 5.4);
export const SCHOOL_HOME = new THREE.Vector3(0.2, 3.8, 2);

// Coral and rock groups: x, z, radius, how many corals.
export const CLUSTERS = [
  [0, -6, 3.2, 16],
  [-8, -3, 2.6, 11],
  [8.5, -3.5, 2.8, 12],
  [-7.5, 4.2, 1.6, 6],
  [6.2, 3, 1.8, 7],
  [-15, -10, 3, 8],
  [15, -11, 3, 8],
  [3, -13, 3, 9],
];

// Open sand kept clear for the clam, the chest and the space in front of the camera.
const KEEP_OUT = [
  [CLAM.x, CLAM.z, 1.6],
  [CHEST.x, CHEST.z, 1.9],
  [0, 8, 4.5],
];

export function isFree(x, z, margin = 0) {
  return KEEP_OUT.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r + margin);
}

// Gentle dunes, rising into slopes far away so the reef sits in a hollow.
export function heightAt(x, z) {
  const dune = 0.22 * Math.sin(x * 0.31 + Math.cos(z * 0.17) * 2) + 0.15 * Math.cos(z * 0.43 + x * 0.12);
  const r = Math.hypot(x * 0.75, z + 5);
  const rise = Math.max(0, r - 20) ** 1.5 * 0.12;
  return dune + rise;
}
