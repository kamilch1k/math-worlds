import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STEP, TEN } from '../core/viz/group-layout.js';
import { barGeometry, wedgeGeometry } from '../core/viz/kit-helpers.js';
import { box, material, mesh } from './art.js';

const tints = { a: '#cd4765', b: '#247c9a', x: '#8261bd', good: '#278263', dim: '#d9bbb0' };
const finishes = Object.fromEntries(Object.entries(tints).map(([tint, color]) => [tint, material(color, { roughness: 0.81 })]));
const finish = (tint) => finishes[tint] ?? finishes.a;
const print = material(0xffd1a2);
const frame = material(0x704b5d);
const tile = new RoundedBoxGeometry(0.92, 0.92, 0.2, 2, 0.07);
const roles = {
  beam: print,
  stand: frame,
  plate: new THREE.MeshBasicMaterial({ color: 0xffeddd, transparent: true, opacity: 0.67 }),
};

function ticketOutline() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.47, -0.38);
  shape.lineTo(0.47, -0.38);
  shape.lineTo(0.47, -0.115);
  shape.quadraticCurveTo(0.245, 0, 0.47, 0.115);
  shape.lineTo(0.47, 0.38);
  shape.lineTo(-0.47, 0.38);
  shape.lineTo(-0.47, 0.115);
  shape.quadraticCurveTo(-0.245, 0, -0.47, -0.115);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.17, bevelEnabled: true, bevelSize: 0.027, bevelThickness: 0.026, bevelSegments: 2, curveSegments: 7,
  });
  geometry.translate(0, 0, -0.085);
  return geometry;
}

const body = ticketOutline();

const perforations = mergeGeometries([-0.3, 0.3].flatMap((x) =>
  [-0.26, -0.13, 0, 0.13, 0.26].map((y) =>
    new THREE.BoxGeometry(0.023, 0.058, 0.019).translate(x, y, 0.09))));

function ticket(tint) {
  const group = new THREE.Group();
  mesh(group, body, finish(tint));
  mesh(group, perforations, print);
  return group;
}

export const fairVizKit = {
  tints,
  unit: ticket,
  ten(tint) {
    const group = new THREE.Group();
    box(group, frame, 0, 0, -0.16, TEN * STEP - 0.08, 0.24, 0.125);
    for (let i = 0; i < TEN; i++) {
      const item = ticket(tint);
      item.position.x = (i - (TEN - 1) / 2) * STEP;
      group.add(item);
    }
    return group;
  },
  slice(i, d, tint, shape) {
    const geometry = shape === 'bar' ? barGeometry(i, d) : wedgeGeometry(i, d);
    return new THREE.Mesh(geometry, finish(tint));
  },
  tile(tint) {
    return new THREE.Mesh(tile, finish(tint));
  },
  material(role) {
    return roles[role];
  },
};
