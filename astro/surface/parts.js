// Small helpers for building things out of simple shapes.
import * as THREE from 'three';

export const solid = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

export const glowing = (color, strength = 0.6, extra = {}) => solid(color, { emissive: color, emissiveIntensity: strength, ...extra });

export function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

const UP = new THREE.Vector3(0, 1, 0);

/** A round rod from a to b ([x, y, z] each). */
export function rod(parent, a, b, radius, material) {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const mesh = part(parent, new THREE.CylinderGeometry(radius, radius, way.length(), 7), material);
  mesh.position.copy(from).addScaledVector(way, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, way.normalize());
  return mesh;
}

/** A canvas texture the scene cache may free with its scene. */
export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  draw(g, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData.owned = true;
  return texture;
}
