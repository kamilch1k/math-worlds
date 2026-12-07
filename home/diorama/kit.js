// Small building blocks for the home page dioramas: cached materials, boxes, and the round plinth
// every diorama stands on. Units: a plinth is PLINTH_RADIUS wide, scenes stay within about 2 high.
import * as THREE from 'three';

export const PLINTH_RADIUS = 1.5;
export const TOP = 0.34;

const materials = new Map();

/** A shared standard material for a colour; `glow` makes it emissive in its own colour. */
export function mat(color, { glow = 0, rough = 0.75, metal = 0, opacity = 1 } = {}) {
  const key = `${color}|${glow}|${rough}|${metal}|${opacity}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: metal,
      emissive: glow ? color : 0x000000,
      emissiveIntensity: glow,
      transparent: opacity < 1,
      opacity,
    }));
  }
  return materials.get(key);
}

const BOX = new THREE.BoxGeometry(1, 1, 1);

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A box by its size and the centre of its base. */
export function box(parent, color, x, y, z, w, h, d, options) {
  const mesh = add(parent, BOX, mat(color, options), x, y + h / 2, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

export const sphere = (parent, color, r, x, y, z, options) =>
  add(parent, new THREE.SphereGeometry(r, 20, 14), mat(color, options), x, y, z);

export const cylinder = (parent, color, rTop, rBottom, h, x, y, z, options) =>
  add(parent, new THREE.CylinderGeometry(rTop, rBottom, h, 28), mat(color, options), x, y + h / 2, z);

export const cone = (parent, color, r, h, x, y, z, options) =>
  add(parent, new THREE.ConeGeometry(r, h, 24), mat(color, options), x, y + h / 2, z);

/** The stand: a two-step round plinth with a glowing rim in the world's colour. */
export function plinth(group, accent, top) {
  cylinder(group, 0x2b2540, PLINTH_RADIUS + 0.12, PLINTH_RADIUS + 0.2, 0.2, 0, 0, 0, { rough: 0.6 });
  const rim = add(group, new THREE.TorusGeometry(PLINTH_RADIUS + 0.06, 0.035, 8, 64), mat(accent, { glow: 1.4 }), 0, 0.21, 0);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = false;
  cylinder(group, top, PLINTH_RADIUS, PLINTH_RADIUS, 0.14, 0, 0.2, 0, { rough: 0.9 });
}

/** A deterministic random source, so every visit builds the same scene. */
export function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
