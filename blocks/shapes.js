import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });

/**
 * One mesh merged from coloured boxes, for the characters' body parts.
 * parts: { s: [w, h, d], p: [x, y, z], c: 0xrrggbb, r?: [rx, ry, rz] }
 */
function boxModel(parts) {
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
