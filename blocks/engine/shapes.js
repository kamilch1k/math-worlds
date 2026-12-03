import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
// Unlit and pushed past white, so glowing parts (g: true) shine in the dark and bloom.
const glowing = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.6, 1.6, 1.6) });

function mergedBoxes(parts, material) {
  const color = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pieces = parts.map(({ s, p, c, r = [0, 0, 0] }) => {
    const piece = unitBox.clone();
    piece.deleteAttribute('uv');
    rotation.setFromEuler(euler.set(r[0], r[1], r[2]));
    piece.applyMatrix4(matrix.compose(new THREE.Vector3(...p), rotation, new THREE.Vector3(...s)));
    color.setHex(c);
    const colors = new Float32Array(piece.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    piece.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return piece;
  });
  const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
  mesh.castShadow = true;
  return mesh;
}

/**
 * A group of coloured boxes merged into one mesh (plus one for glowing parts).
 * parts: { s: [w, h, d], p: [x, y, z], c: 0xrrggbb, r?: [rx, ry, rz], g?: true }
 */
export function boxModel(parts) {
  const group = new THREE.Group();
  const lit = parts.filter((part) => !part.g);
  const glow = parts.filter((part) => part.g);
  if (lit.length) group.add(mergedBoxes(lit, solid));
  if (glow.length) group.add(mergedBoxes(glow, glowing));
  return group;
}

// A pivot group placed at a joint, holding its merged parts.
export function joint(parent, position, parts) {
  const group = new THREE.Group();
  group.position.set(...position);
  if (parts) group.add(boxModel(parts));
  parent.add(group);
  return group;
}

// Damped approach used by every animated value: moves current toward goal at a rate per second.
export function approach(current, goal, rate, dt) {
  return current + (goal - current) * (1 - Math.exp(-rate * dt));
}

// Same as approach, but for angles: always turns the short way round.
export function approachAngle(current, goal, rate, dt) {
  const delta = Math.atan2(Math.sin(goal - current), Math.cos(goal - current));
  return current + delta * (1 - Math.exp(-rate * dt));
}
