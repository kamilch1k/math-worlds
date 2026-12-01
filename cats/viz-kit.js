import * as THREE from 'three';
import { textTexture } from '../core/viz/kit-helpers.js';
import { STEP, TEN } from '../core/viz/group-layout.js';
import { toonMaterial, outlineMaterial, outlinedMesh, gradientMap } from './toon.js';
import {
  yarnGeometry, trayGeometry, giftGeometry, bowGeometry, GIFT_FRONT, pizzaCrust, pizzaTopping,
  cakeSponge, cakeIcing, emptySlice, tileGeometry, kittenGeometry,
} from './viz-kit-shapes.js';

// Café colours, kept far apart so a, b and x never mix up; dim is a pale cream "empty".
const TINTS = {
  a: '#ff7f6b',
  b: '#45aef0',
  x: '#a57cf0',
  good: '#3fbf74',
  dim: '#e6d2c2',
};
const OUTLINE_WIDTH = 0.028;
const MARK = { height: 0.9, outline: '#6b3fc4', lift: 0.012 };
const BACKDROP = { colour: '#fff4e8', opacity: 0.88 };
const ROLE_COLOURS = { beam: '#b06f4b', stand: '#9a5f3e', pan: '#f3d9bf' };

const outline = outlineMaterial(OUTLINE_WIDTH);
const plain = toonMaterial();
const tinted = new Map();

function tintMaterial(tint) {
  const key = TINTS[tint] ? tint : 'a';
  if (!tinted.has(key)) tinted.set(key, toonMaterial({ color: TINTS[key] }));
  return tinted.get(key);
}

const piece = (geometry, material) => outlinedMesh(geometry, material, outline);

function layered(fixed, tintPart, tint) {
  const group = new THREE.Group();
  group.add(piece(fixed, plain), piece(tintPart, tintMaterial(tint)));
  return group;
}

const roles = {
  ...Object.fromEntries(Object.entries(ROLE_COLOURS).map(([role, color]) => [role, new THREE.MeshToonMaterial({ color, gradientMap })])),
  plate: new THREE.MeshBasicMaterial({ color: BACKDROP.colour, transparent: true, opacity: BACKDROP.opacity }),
};

const markTexture = textTexture('?', '#ffffff', MARK.outline);
const markMaterial = new THREE.MeshBasicMaterial({ map: markTexture, transparent: true, depthWrite: false });
const markGeometry = new THREE.PlaneGeometry((MARK.height * markTexture.image.width) / markTexture.image.height, MARK.height);

/** Cat Café pictures: yarn balls, a wooden tray of ten, pizza and cake fractions, gift boxes, tablecloth squares, a kitten. */
export const catsVizKit = {
  tints: TINTS,
  unit(tint) {
    return piece(yarnGeometry(), tintMaterial(tint));
  },
  ten(tint) {
    const rod = new THREE.Group();
    rod.add(piece(trayGeometry(), plain));
    for (let i = 0; i < TEN; i++) {
      const ball = piece(yarnGeometry(), tintMaterial(tint));
      ball.position.x = (i - (TEN - 1) / 2) * STEP;
      rod.add(ball);
    }
    return rod;
  },
  slice(i, d, tint, shape) {
    if (tint === 'dim') return piece(emptySlice(i, d, shape), tintMaterial('dim'));
    if (shape === 'bar') return layered(cakeSponge(i, d), cakeIcing(i, d), tint);
    return layered(pizzaCrust(i, d), pizzaTopping(i, d), tint);
  },
  mystery() {
    const box = layered(bowGeometry(), giftGeometry(), 'x');
    const mark = new THREE.Mesh(markGeometry, markMaterial);
    mark.position.z = GIFT_FRONT + MARK.lift;
    box.add(mark);
    return box;
  },
  tile(tint) {
    return new THREE.Mesh(tileGeometry(tint !== 'dim'), tintMaterial(tint));
  },
  marker() {
    return piece(kittenGeometry(), plain);
  },
  material(role) {
    return roles[role];
  },
};
