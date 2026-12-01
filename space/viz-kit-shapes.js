import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barGeometry, sliceStartAngle } from '../core/viz/kit-helpers.js';
import { STEP, TEN } from '../core/viz/group-layout.js';
import { makeStarGeometry, makeLathe } from './shapes.js';

// Geometry for the Star Hop problem pictures, built once and shared. Every piece carries vertex
// colours: on tinted pieces they are grey shades that multiply the tint, on fixed pieces real colours.
const WHITE = '#ffffff';
const HULL = '#f7f3ff';
const CORAL = '#ff4f7b';
const CYAN = '#2ee6ff';
const VIOLET = '#8a5cff';
const GOLD = '#ffc94d';
const METAL = '#6a5a9e';
const CASING = '#3b3170';

const STAR = { outer: 0.52, inner: 0.25, depth: 0.2 };
const CONSTELLATION = { height: 0.26, depth: 0.12, z: -0.2, shade: 0.5 };
// A planet whole is a flattened ball (a moon pie) facing the camera, cut like an orange.
const PLANET = { radius: 1.6, flat: 0.45, gap: 0.06, arc: 48, rows: 24, cutPoints: 16 };
const BANDS = { frequency: 3.4, phase: 0.6, depth: 0.3 };
const FUEL = { length: 4.4, cell: 0.74, casing: 1.06, casingDepth: 0.36, casingZ: -0.2, front: 0.3, shine: 0.08, shineY: 0.2, shineInset: 0.16 };
const CRATE = { size: 1.15, round: 0.14, strap: 0.12, strapY: 0.43, strapGrow: 0.04, strapShade: 0.6, hatch: 0.33, hatchShade: 0.25 };
export const CRATE_FRONT = CRATE.size / 2 + CRATE.strapGrow / 2;
const DECK = { size: 0.92, depth: 0.2, round: 0.05, rim: 0.78, plate: 0.72, plateDepth: 0.06, rivet: 0.04, rivetAt: 0.39, rivetShade: 0.55 };
// The mini rocket stands on its origin, nose up, about 1.3 tall.
const ROCKET = {
  body: [[0, 0.16], [0.22, 0.17], [0.28, 0.36], [0.29, 0.6], [0.25, 0.84]],
  nose: [[0.25, 0.84], [0.2, 1.0], [0.12, 1.17], [0, 1.3]],
  nozzle: [[0.1, 0.18], [0.13, 0.08], [0.17, 0]],
  fin: [[0.2, 0.5], [0.46, 0.14], [0.46, 0], [0.24, 0.16]],
  finDepth: 0.05,
  finAngles: [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6],
  window: { radius: 0.11, depth: 0.06, y: 0.6, z: 0.27, frame: 0.025 },
  band: { radius: 0.285, tube: 0.03, y: 0.36 },
};

const cache = new Map();

export function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

// A copy of `geometry` with a colour on every vertex: one colour, or colour(x, y, z) per vertex.
export function painted(geometry, colour) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const position = g.attributes.position;
  const colours = new Float32Array(position.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    if (typeof colour === 'function') c.copy(colour(position.getX(i), position.getY(i), position.getZ(i)));
    else c.set(colour);
    c.toArray(colours, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

export const grey = (shade) => new THREE.Color(shade, shade, shade);
export const moved = (geometry, x, y, z) => geometry.clone().translate(x, y, z);
export const merged = (parts) => mergeGeometries(parts.map(([geometry, colour]) => painted(geometry, colour)));

const starGeometry = () => cached('star', () => makeStarGeometry(STAR.outer, STAR.inner, STAR.depth));

/** A puffy five-point star about 1 across. */
export function star() {
  return cached('unit', () => painted(starGeometry(), WHITE));
}

/** Ten stars in a row joined by a constellation line, as one piece. */
export function constellation() {
  return cached('ten', () => {
    const half = ((TEN - 1) * STEP) / 2;
    const line = new THREE.BoxGeometry(2 * half, CONSTELLATION.height, CONSTELLATION.depth);
    const parts = [[moved(line, 0, 0, CONSTELLATION.z), grey(CONSTELLATION.shade)]];
    for (let i = 0; i < TEN; i++) parts.push([moved(starGeometry(), i * STEP - half, 0, 0), WHITE]);
    return merged(parts);
  });
}

// Slice i of d of a planet: its in-plane angles and the outward push that opens the cuts.
function planetSpan(i, d) {
  const span = (2 * Math.PI) / d;
  const start = sliceStartAngle(i, d);
  const mid = start - span / 2;
  const gap = d > 1 ? PLANET.gap : 0;
  return { span, start, dx: Math.cos(mid) * gap, dy: Math.sin(mid) * gap };
}

const band = (x, y) => grey(1 - BANDS.depth * (0.5 + 0.5 * Math.sin(y * BANDS.frequency + BANDS.phase)));

/** The striped outer skin of slice i of d of a planet, in whole coordinates. */
export function planetSkin(i, d) {
  return cached(`skin:${i}:${d}`, () => {
    const { span, start, dx, dy } = planetSpan(i, d);
    // The sphere's pole is turned to face the camera; its angle phi is the in-plane angle plus PI.
    const columns = Math.max(3, Math.ceil(PLANET.arc / d));
    const sphere = new THREE.SphereGeometry(PLANET.radius, columns, PLANET.rows, start - span + Math.PI, span);
    sphere.rotateX(Math.PI / 2).scale(1, 1, PLANET.flat).translate(dx, dy, 0);
    return painted(sphere, band);
  });
}

// One cut face: the half-ellipse where the ball is cut at `angle`, drawn from both sides.
function cutFace(angle, dx, dy) {
  const points = [];
  for (let p = 0; p <= PLANET.cutPoints; p++) {
    const t = -Math.PI / 2 + (Math.PI * p) / PLANET.cutPoints;
    const rho = PLANET.radius * Math.cos(t);
    points.push([dx + rho * Math.cos(angle), dy + rho * Math.sin(angle), PLANET.radius * PLANET.flat * Math.sin(t)]);
  }
  const vertices = [];
  for (let p = 0; p < PLANET.cutPoints; p++) {
    const a = points[p];
    const b = points[p + 1];
    vertices.push(dx, dy, 0, ...a, ...b, dx, dy, 0, ...b, ...a);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** The two cut faces of slice i of d (none for a whole planet); they take their material's colour. */
export function planetCuts(i, d) {
  if (d < 2) return null;
  return cached(`cuts:${i}:${d}`, () => {
    const { span, start, dx, dy } = planetSpan(i, d);
    return merged([[cutFace(start, dx, dy), WHITE], [cutFace(start - span, dx, dy), WHITE]]);
  });
}

/** Cell i of d of the fuel gauge strip, in whole coordinates. */
export function fuelCell(i, d) {
  return cached(`cell:${i}:${d}`, () => painted(barGeometry(i, d, FUEL.length, FUEL.cell), WHITE));
}

/** The dark gauge casing behind cell i of d, with a glass shine across the cell's top. */
export function fuelCasing(i, d) {
  return cached(`casing:${i}:${d}`, () => {
    const piece = FUEL.length / d;
    const x = -FUEL.length / 2 + piece * (i + 0.5);
    const casing = new THREE.BoxGeometry(piece, FUEL.casing, FUEL.casingDepth);
    const shine = new THREE.BoxGeometry(Math.max(0.05, piece - FUEL.shineInset * 2), FUEL.shine, 0.02);
    return merged([[moved(casing, x, 0, FUEL.casingZ), CASING], [moved(shine, x, FUEL.shineY, FUEL.front + 0.01), WHITE]]);
  });
}

/** A cargo crate with two straps and a dark hatch on its front, for the '?' mark. */
export function crate() {
  return cached('crate', () => {
    const body = new RoundedBoxGeometry(CRATE.size, CRATE.size, CRATE.size, 3, CRATE.round);
    const wrap = CRATE.size + CRATE.strapGrow;
    const strap = new THREE.BoxGeometry(wrap, CRATE.strap, wrap);
    const hatch = new THREE.CylinderGeometry(CRATE.hatch, CRATE.hatch, CRATE.strapGrow, 32).rotateX(Math.PI / 2);
    return merged([
      [body, WHITE],
      [moved(strap, 0, CRATE.strapY, 0), grey(CRATE.strapShade)],
      [moved(strap, 0, -CRATE.strapY, 0), grey(CRATE.strapShade)],
      [moved(hatch, 0, 0, CRATE.size / 2), grey(CRATE.hatchShade)],
    ]);
  });
}

/** A riveted metal deck panel, about 0.92 square and 0.2 thick. */
export function deckPanel() {
  return cached('deck', () => {
    const front = DECK.depth / 2;
    const parts = [
      [new RoundedBoxGeometry(DECK.size, DECK.size, DECK.depth, 2, DECK.round), grey(DECK.rim)],
      [moved(new RoundedBoxGeometry(DECK.plate, DECK.plate, DECK.plateDepth, 1, 0.02), 0, 0, front), WHITE],
    ];
    const rivet = new THREE.CylinderGeometry(DECK.rivet, DECK.rivet, DECK.rivet, 8).rotateX(Math.PI / 2);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push([moved(rivet, sx * DECK.rivetAt, sy * DECK.rivetAt, front), grey(DECK.rivetShade)]);
    return merged(parts);
  });
}

function finGeometry() {
  const shape = new THREE.Shape(ROCKET.fin.map(([u, v]) => new THREE.Vector2(u, v)));
  return new THREE.ExtrudeGeometry(shape, { depth: ROCKET.finDepth, bevelEnabled: false }).translate(0, 0, -ROCKET.finDepth / 2);
}

/** A little rocket standing on its origin, in the colours of the big one. */
export function miniRocket() {
  return cached('rocket', () => {
    const { window: port, band: stripe } = ROCKET;
    const fin = finGeometry();
    const glass = new THREE.CylinderGeometry(port.radius, port.radius, port.depth, 20).rotateX(Math.PI / 2);
    const frame = new THREE.TorusGeometry(port.radius, port.frame, 8, 20);
    const ring = new THREE.TorusGeometry(stripe.radius, stripe.tube, 8, 32).rotateX(Math.PI / 2);
    return merged([
      [makeLathe(ROCKET.body, 32, 12), HULL],
      [makeLathe(ROCKET.nose, 32, 12), CORAL],
      [makeLathe(ROCKET.nozzle, 20, 4), METAL],
      ...ROCKET.finAngles.map((angle) => [fin.clone().rotateY(angle), CORAL]),
      [moved(glass, 0, port.y, port.z), CYAN],
      [moved(frame, 0, port.y, port.z + port.depth / 2), GOLD],
      [moved(ring, 0, stripe.y, 0), VIOLET],
    ]);
  });
}
