import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wedgeGeometry, barGeometry, textTexture } from './kit-helpers.js';
import { STEP, TEN } from './group-layout.js';

const TINTS = {
  a: '#ff7a66',
  b: '#4fb3ff',
  x: '#9a6bff',
  good: '#34c77b',
  dim: '#dfe4ee',
};
const UNIT_SIZE = 0.9;
const UNIT_ROUND = 0.22;
const BOX_SIZE = 1.15;
const BOX_ROUND = 0.16;
const MARK_HEIGHT = 0.95;
const MARK_OUTLINE = '#5a35c9';
const RADIUS = 1.6;
const SLICE_HEIGHT = 0.42;
const BAR_LENGTH = 4.4;
const BAR_HEIGHT = 1;
const ROD_BAR = { height: 0.16, depth: 0.5 };

const unitGeometry = new RoundedBoxGeometry(UNIT_SIZE, UNIT_SIZE, UNIT_SIZE, 3, UNIT_ROUND);
const boxGeometry = new RoundedBoxGeometry(BOX_SIZE, BOX_SIZE, BOX_SIZE, 3, BOX_ROUND);
const rodBarGeometry = new THREE.BoxGeometry(TEN * STEP, ROD_BAR.height, ROD_BAR.depth);
const materials = new Map();

function tintMaterial(tint) {
  if (!materials.has(tint)) {
    materials.set(tint, new THREE.MeshStandardMaterial({ color: TINTS[tint] ?? TINTS.a, roughness: 0.55, metalness: 0 }));
  }
  return materials.get(tint);
}

const roleMaterials = {
  beam: new THREE.MeshStandardMaterial({ color: '#8d95ab', roughness: 0.5 }),
  pan: new THREE.MeshStandardMaterial({ color: '#f3f5fa', roughness: 0.6 }),
  stand: new THREE.MeshStandardMaterial({ color: '#7a8297', roughness: 0.5 }),
  plate: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.62 }),
};

const markTexture = textTexture('?', '#ffffff', MARK_OUTLINE);
const markMaterial = new THREE.MeshBasicMaterial({ map: markTexture, transparent: true, depthWrite: false });
const markGeometry = new THREE.PlaneGeometry((MARK_HEIGHT * markTexture.image.width) / markTexture.image.height, MARK_HEIGHT);

/** The plain kit used when a world has no vizKit (and for anything a world kit leaves out). */
export const defaultKit = {
  tints: TINTS,
  unit(tint) {
    return new THREE.Mesh(unitGeometry, tintMaterial(tint));
  },
  ten(tint) {
    const rod = new THREE.Group();
    for (let i = 0; i < TEN; i++) {
      const unit = new THREE.Mesh(unitGeometry, tintMaterial(tint));
      unit.position.x = (i - (TEN - 1) / 2) * STEP;
      rod.add(unit);
    }
    const bar = new THREE.Mesh(rodBarGeometry, roleMaterials.stand);
    bar.position.z = -UNIT_SIZE / 2;
    rod.add(bar);
    return rod;
  },
  slice(i, d, tint, shape) {
    const geometry = shape === 'bar' ? barGeometry(i, d, BAR_LENGTH, BAR_HEIGHT) : wedgeGeometry(i, d, RADIUS, SLICE_HEIGHT);
    return new THREE.Mesh(geometry, tintMaterial(tint));
  },
  mystery() {
    const box = new THREE.Mesh(boxGeometry, tintMaterial('x'));
    const mark = new THREE.Mesh(markGeometry, markMaterial);
    mark.position.z = BOX_SIZE / 2 + 0.01;
    box.add(mark);
    return box;
  },
  material(role) {
    return roleMaterials[role];
  },
};
