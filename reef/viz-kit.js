import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { textTexture } from '../core/viz/kit-helpers.js';
import { canvasTexture, rng } from './util.js';
import {
  fishUnitGeometry, schoolGeometry, markerGeometry, dollarSlice, coralPiece, emptyPiece, clamGeometry, MARK_SPOT,
} from './viz-kit-shapes.js';
import { lineCellGeometry, axisCellGeometry, originGeometry, thermoBodyGeometry, thermoGlassGeometry } from './viz-kit-scales.js';

// Reef colours: coral, sea blue, clam violet, sea green, and pale sand for "empty".
const TINTS = {
  a: '#ff6f52',
  b: '#2b9ff0',
  x: '#9b5cf0',
  good: '#1fbf7a',
  dim: '#efe5c9',
};
const MARK = { height: 0.72, outline: '#5a2fb8' };
const TILE = { size: 0.92, depth: 0.2, round: 0.06 };
// Sand grain on the tiles: sparse dark and light specks over white, tinted by the tile colour.
const GRAIN = { size: 64, specks: 260, seed: 11, dark: 'rgba(120,95,60,0.16)', light: 'rgba(255,255,255,0.7)' };

const colours = Object.fromEntries(Object.entries(TINTS).map(([tint, hex]) => [tint, new THREE.Color(hex)]));
const keyOf = (tint) => (TINTS[tint] ? tint : 'a');

// Every vertex-coloured piece shares one flat-shaded material, like the reef's fish.
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.45, metalness: 0.05, side: THREE.DoubleSide });

const grain = canvasTexture(GRAIN.size, GRAIN.size, (ctx, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const random = rng(GRAIN.seed);
  for (let i = 0; i < GRAIN.specks; i++) {
    ctx.fillStyle = random() > 0.5 ? GRAIN.light : GRAIN.dark;
    ctx.fillRect(random() * w, random() * h, 1 + random(), 1 + random());
  }
});
const tileGeometry = new RoundedBoxGeometry(TILE.size, TILE.size, TILE.depth, 2, TILE.round);
const tileMaterials = new Map();

function tileMaterial(tint) {
  const key = keyOf(tint);
  if (!tileMaterials.has(key)) tileMaterials.set(key, new THREE.MeshStandardMaterial({ color: TINTS[key], map: grain, roughness: 0.85 }));
  return tileMaterials.get(key);
}

const roles = {
  beam: new THREE.MeshStandardMaterial({ color: '#d4a24c', roughness: 0.45, metalness: 0.35 }),
  stand: new THREE.MeshStandardMaterial({ color: '#4f938c', roughness: 0.6, metalness: 0.2 }),
  pan: new THREE.MeshStandardMaterial({ color: '#f8ede6', roughness: 0.35 }),
  plate: new THREE.MeshBasicMaterial({ color: '#e2f7f4', transparent: true, opacity: 0.86 }),
  glass: new THREE.MeshStandardMaterial({ color: '#dcfaff', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }),
};

const markTexture = textTexture('?', '#ffffff', MARK.outline);
const markMaterial = new THREE.MeshBasicMaterial({ map: markTexture, transparent: true, depthWrite: false });
const markGeometry = new THREE.PlaneGeometry((MARK.height * markTexture.image.width) / markTexture.image.height, MARK.height);

const mesh = (geometry) => new THREE.Mesh(geometry, painted);

/**
 * Deep Reef pictures: fish, a school of ten on kelp, sand dollar and coral bar fractions, a closed clam,
 * sand tiles, a banded fish marker, a standing depth gauge, rope axes and a diver's brass thermometer.
 */
export const reefVizKit = {
  tints: TINTS,
  unit(tint) {
    const key = keyOf(tint);
    return mesh(fishUnitGeometry(key, colours[key]));
  },
  ten(tint) {
    const key = keyOf(tint);
    return mesh(schoolGeometry(key, colours[key]));
  },
  slice(i, d, tint, shape) {
    const key = keyOf(tint);
    if (key === 'dim') return mesh(emptyPiece(key, i, d, shape, colours.dim));
    return mesh(shape === 'bar' ? coralPiece(key, i, d, colours[key]) : dollarSlice(key, i, d, colours[key]));
  },
  mystery() {
    const clam = mesh(clamGeometry(colours.x));
    const mark = new THREE.Mesh(markGeometry, markMaterial);
    mark.position.set(0, MARK_SPOT.y, MARK_SPOT.z);
    clam.add(mark);
    return clam;
  },
  tile(tint) {
    return new THREE.Mesh(tileGeometry, tileMaterial(tint));
  },
  marker() {
    return mesh(markerGeometry());
  },
  material(role) {
    return roles[role];
  },
  lineLayout: 'vertical',
  lineCell(n) {
    return mesh(lineCellGeometry(n));
  },
  axisCell(axis, sign) {
    return mesh(axisCellGeometry(axis, sign));
  },
  origin() {
    return mesh(originGeometry());
  },
  thermometer(size) {
    const body = new THREE.Group();
    body.add(mesh(thermoBodyGeometry(size)), new THREE.Mesh(thermoGlassGeometry(size), roles.glass));
    return body;
  },
};
