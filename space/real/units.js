// The things that get counted: one builder per unit, about 0.8 of a cell. In the object's frame x is
// right, y is up the screen and +z stands out of the deck towards the camera.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cached, painted, merged, moved, grey, crate, deckPanel } from '../viz-kit-shapes.js';
import { makeLathe } from '../shapes.js';

const WHITE = '#ffffff';
const SILVER = '#d9def5';
const SOIL = '#8a5a44';
const LEAF = '#4fe08a';
const INK = '#171033';
const FLOWERS = ['#ff7ac4', '#ffe25a', '#8fe9ff'];
const REST_GLOW = 0.16;
const LIT_GLOW = 0.42;

const materials = new Map();

function material(key, make) {
  if (!materials.has(key)) materials.set(key, make());
  return materials.get(key);
}

/** A tinted surface over the grey shades of a geometry; `lit` makes it shine. */
function tinted(colour, lit = false) {
  return material(`${colour}:${lit}`, () => new THREE.MeshStandardMaterial({
    color: colour, emissive: colour, emissiveIntensity: lit ? LIT_GLOW : REST_GLOW, vertexColors: true, roughness: 0.45, metalness: 0.1,
  }));
}

export const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15 });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
const glass = new THREE.MeshStandardMaterial({ color: '#bff3ff', roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false });

const box = (w, h, d, radius = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2));
const ball = (radius, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(radius, 16, 12).scale(sx, sy, sz).translate(x, y, z);

function mesh(geometry, surface, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, surface);
  result.position.set(x, y, z);
  return result;
}

// A unit is a group; the meshes listed in userData.tinted change material with setTint.
function unit(body, ...rest) {
  const group = new THREE.Group();
  group.add(body, ...rest);
  group.userData.tinted = body;
  return group;
}

export function setTint(object, colour, lit = false) {
  object.userData.tinted.material = tinted(colour, lit);
}

function cargoCrate() {
  const body = mesh(crate(), paint, 0, 0, 0.28);
  body.scale.set(0.68, 0.68, 0.48);
  return unit(body);
}

// Six solar cells in a silver frame.
function solarPanel() {
  const cells = cached('real:cells', () => {
    const cell = box(0.22, 0.31, 0.05, 0.02);
    const parts = [];
    for (const x of [-0.25, 0, 0.25]) for (const y of [-0.17, 0.17]) parts.push([moved(cell, x, y, 0), y > 0 ? WHITE : grey(0.8)]);
    return merged(parts);
  });
  const frame = cached('real:frame', () => painted(box(0.86, 0.8, 0.08, 0.04), SILVER));
  return unit(mesh(cells, paint, 0, 0, 0.18), mesh(frame, paint, 0, 0, 0.12));
}

function seat() {
  const geometry = cached('real:seat', () => {
    const arm = box(0.12, 0.5, 0.3);
    return merged([
      [moved(box(0.56, 0.48, 0.2, 0.08), 0, -0.1, 0.12), WHITE],
      [moved(box(0.62, 0.18, 0.62, 0.09), 0, 0.24, 0.32), grey(0.92)],
      [moved(arm, -0.33, -0.06, 0.16), grey(0.55)],
      [moved(arm, 0.33, -0.06, 0.16), grey(0.55)],
    ]);
  });
  return unit(mesh(geometry, paint));
}

function wingShape() {
  const shape = new THREE.Shape([[0, 0.18], [0.4, -0.25], [0.4, -0.36], [0, -0.22], [-0.4, -0.36], [-0.4, -0.25]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
}

// A little ship, nose up the screen, with a glowing engine.
function ship() {
  const wings = cached('real:wings', () => painted(wingShape(), WHITE));
  const hull = cached('real:hull', () => {
    const body = makeLathe([[0, -0.3], [0.15, -0.29], [0.18, -0.05], [0.13, 0.2], [0, 0.42]], 16, 10);
    return merged([[moved(body, 0, 0, 0.12), SILVER], [ball(0.08, 0, 0.06, 0.27, 1, 1.3, 0.7), '#2b4bd0']]);
  });
  const flame = cached('real:flame', () => painted(ball(0.09, 0, -0.38, 0.1, 1, 1.4, 1), '#ffd36b'));
  return unit(mesh(wings, paint, 0, 0, 0.04), mesh(hull, paint), mesh(flame, glow));
}

function tile() {
  return unit(mesh(deckPanel(), paint, 0, 0, 0.1));
}

function bed() {
  const soil = cached('real:soil', () => painted(box(0.7, 0.7, 0.08, 0.03), SOIL));
  const rim = cached('real:rim', () => painted(box(0.92, 0.92, 0.14, 0.05), WHITE));
  return unit(mesh(rim, paint, 0, 0, 0.07), mesh(soil, paint, 0, 0, 0.13));
}

/** A sprout with a flower, standing on a bed. */
export function plant(i) {
  const colour = FLOWERS[i % FLOWERS.length];
  const geometry = cached(`real:plant:${colour}`, () => merged([
    [moved(new THREE.CylinderGeometry(0.035, 0.045, 0.34, 8), 0, 0.12, 0), LEAF],
    [ball(0.12, -0.13, 0.08, 0, 1, 0.5, 0.6), LEAF],
    [ball(0.12, 0.13, 0.14, 0, 1, 0.5, 0.6), LEAF],
    [ball(0.15, 0, 0.34, 0.02), colour],
    [ball(0.065, 0, 0.34, 0.17), '#fff6c9'],
  ]));
  return mesh(geometry, paint, 0, -0.1, 0.3);
}

function crystal() {
  const geometry = cached('real:crystal', () => painted(new THREE.OctahedronGeometry(0.28).scale(0.95, 1.2, 0.95), WHITE));
  const body = mesh(geometry, paint, 0, 0, 0.26);
  body.rotation.y = 0.6;
  return unit(body);
}

export function alien() {
  const skin = cached('real:alien', () => merged([
    [ball(0.23, 0, -0.04, 0, 1, 1.1, 0.8), WHITE],
    [moved(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6), 0, 0.26, 0), grey(0.7)],
    [ball(0.06, 0, 0.35, 0), WHITE],
  ]));
  const face = cached('real:face', () => merged([
    ...[-0.085, 0.085].flatMap((x) => [[ball(0.075, x, 0.03, 0.16), WHITE], [ball(0.037, x, 0.025, 0.23), INK]]),
    [ball(0.05, 0, -0.11, 0.175, 1.3, 0.5, 0.4), INK],
  ]));
  const group = unit(mesh(skin, paint, 0, 0, 0.24), mesh(face, paint, 0, 0, 0.24));
  setTint(group, '#6ee86a');
  return group;
}

// A flat piece cut from an outline: `draw` writes the path into the shape.
function cutOut(draw, depth) {
  const shape = new THREE.Shape();
  draw(shape);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -depth / 2);
}

function hullOutline(shape) {
  shape.moveTo(-0.84, -0.84);
  shape.lineTo(0.84, -0.84);
  shape.bezierCurveTo(1.04, -0.2, 1.04, 0.4, 0.84, 0.76);
  shape.bezierCurveTo(0.55, 1.12, 0.2, 1.2, 0, 1.52);
  shape.bezierCurveTo(-0.2, 1.2, -0.55, 1.12, -0.84, 0.76);
  shape.bezierCurveTo(-1.04, 0.4, -1.04, -0.2, -0.84, -0.84);
}

function noseOutline(shape) {
  shape.moveTo(-0.68, 0.92);
  shape.quadraticCurveTo(-0.2, 1.17, 0, 1.52);
  shape.quadraticCurveTo(0.2, 1.17, 0.68, 0.92);
  shape.quadraticCurveTo(0, 0.8, -0.68, 0.92);
}

const finOutline = (side) => (shape) => {
  shape.moveTo(side * 0.86, -0.2);
  shape.quadraticCurveTo(side * 1.14, -0.55, side * 1.14, -1.08);
  shape.lineTo(side * 0.78, -0.84);
};

/** A cut-open cargo rocket whose bay (about 1.8 × 1.4 around the origin) holds the shared things. */
export function cargoRocket() {
  const hull = cached('real:rocket', () => merged([
    [cutOut(hullOutline, 0.12), '#e9e4ff'],
    [moved(box(1.72, 1.42, 0.04, 0.02), 0, 0, 0.07), '#2c2170'],
    [moved(cutOut(noseOutline, 0.04), 0, 0, 0.07), '#ff4f7b'],
    [cutOut(finOutline(-1), 0.1), '#ff4f7b'],
    [cutOut(finOutline(1), 0.1), '#ff4f7b'],
    [moved(box(0.9, 0.18, 0.14), 0, -0.9, 0), '#8a5cff'],
  ]));
  const flame = cached('real:thrust', () => painted(ball(0.18, 0, -1.12, 0, 1.3, 1.15, 0.6), '#ffb347'));
  const group = new THREE.Group();
  group.add(mesh(hull, paint), mesh(flame, glow));
  return group;
}

/** A flying saucer whose glass dome (about 1.8 × 1.1 above its rim) holds the shared aliens. */
export function saucer() {
  const disc = cached('real:disc', () => {
    const lights = [-0.7, -0.35, 0, 0.35, 0.7].map((x) => [ball(0.065, x, -0.66, 0.34 - Math.abs(x) * 0.16), '#ffe27a']);
    return merged([
      [ball(1.02, 0, -0.66, 0, 1, 0.24, 0.34), '#b9b3e8'],
      [ball(0.62, 0, -0.84, 0, 1, 0.24, 0.4), '#6a5a9e'],
      ...lights,
    ]);
  });
  const dome = cached('real:dome', () => new THREE.SphereGeometry(0.96, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.4, 0.5));
  const back = cached('real:domeback', () => painted(new THREE.CircleGeometry(0.96, 28, 0, Math.PI).scale(1, 1.4, 1), '#2c2170'));
  const group = new THREE.Group();
  group.add(mesh(back, paint, 0, -0.62, -0.05), mesh(disc, paint), mesh(dome, glass, 0, -0.62, 0));
  return group;
}

export const UNITS = { crates: cargoCrate, solar: solarPanel, seats: seat, fleet: ship, pad: tile, garden: bed, crystals: crystal, aliens: alien };

// Two row tints in turn, so rows stay apart to the eye.
export const ROW_TINTS = {
  crates: ['#ff9f2e', '#2fa4ff'],
  solar: ['#2f6dff', '#9a52ff'],
  seats: ['#ff5f86', '#1fd0c4'],
  fleet: ['#ff5f86', '#2ee6ff'],
};
// Area cells: unmarked, then marked in the first and in the second rectangle.
export const CELL_TINTS = {
  pad: { dim: '#585ea6', a: '#d98a00', b: '#0f9fd0' },
  garden: { dim: '#5d5690', a: '#2fa83a', b: '#d9a400' },
};
export const SHARE_TINTS = { crystals: ['#37e6ff', '#ffe25a'], aliens: ['#6ee86a', '#ffe25a'] };
