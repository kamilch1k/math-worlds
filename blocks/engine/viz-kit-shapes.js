import * as THREE from 'three';
import { sliceStartAngle } from '../../core/viz/kit-helpers.js';
import { joint } from './shapes.js';

const RADIUS = 1.6;
// The round whole is one 16 x 16 pixel tile, so its rim steps on the same 0.2 grid as its pixels.
const PIXEL = (2 * RADIUS) / 16;
const RIM_SAMPLES = 256;
const SLICE_DEPTH = 0.5;
const BAR = { length: 4.4, height: 1, depth: 0.6 };
// Gap on each side of a cut, so the slices count apart.
const GAP = 0.07;

const geometries = new Map();

function cached(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}

const snap = (v) => Math.round(v / PIXEL) * PIXEL;
const rimPoint = (a) => new THREE.Vector2(snap(Math.cos(a) * RADIUS), snap(Math.sin(a) * RADIUS));
const along = (a, length) => new THREE.Vector2(Math.cos(a) * length, Math.sin(a) * length);
// How far clockwise from a0 the point lies, 0..2π.
const turned = (a0, p) => (((a0 - Math.atan2(p.y, p.x)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

// The rim from angle a0 clockwise to a1 as a pixel staircase.
function pixelRim(a0, a1) {
  const steps = Math.ceil((RIM_SAMPLES * (a0 - a1)) / (2 * Math.PI));
  const points = [];
  let last = null;
  for (let s = 0; s <= steps; s++) {
    const p = rimPoint(a0 - ((a0 - a1) * s) / steps);
    if (last?.equals(p)) continue;
    if (last && p.x !== last.x && p.y !== last.y) {
      // The stair corner nearer the centre keeps the rim inside the circle.
      const a = new THREE.Vector2(p.x, last.y);
      const b = new THREE.Vector2(last.x, p.y);
      points.push(a.lengthSq() < b.lengthSq() ? a : b);
    }
    points.push(p);
    last = p;
  }
  return points;
}

// Slice i of d as a flat pixel outline in whole coordinates.
function wedgeOutline(i, d) {
  const span = (2 * Math.PI) / d;
  const a0 = sliceStartAngle(i, d);
  if (d === 1) return pixelRim(a0, a0 - 2 * Math.PI);
  const rim = pixelRim(a0, a0 - span).filter((p) => {
    const t = turned(a0, p);
    return t > 0 && t < span;
  });
  return [new THREE.Vector2(0, 0), along(a0, rim[0].length()), ...rim, along(a0 - span, rim[rim.length - 1].length())];
}

// The whole maps onto one tile, so a gold whole looks like one big gold block cut up.
function wedgeGeometry(i, d) {
  return cached(`wedge:${i}:${d}`, () => {
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(wedgeOutline(i, d)), { depth: SLICE_DEPTH, bevelEnabled: false, curveSegments: 1 });
    const uv = geometry.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / (2 * RADIUS) + 0.5, uv.getY(k) / (2 * RADIUS) + 0.5);
    const mid = sliceStartAngle(i, d) - Math.PI / d;
    const gap = d > 1 ? GAP : 0;
    geometry.translate(Math.cos(mid) * gap, Math.sin(mid) * gap, -SLICE_DEPTH / 2);
    return geometry;
  });
}

// Each piece of a strip is one whole block, rims and all, so the pieces count at a glance.
function barGeometry(i, d) {
  return cached(`bar:${i}:${d}`, () => {
    const piece = BAR.length / d;
    const geometry = new THREE.BoxGeometry(piece - (d > 1 ? 2 * GAP : 0), BAR.height, BAR.depth);
    geometry.translate(-BAR.length / 2 + piece * (i + 0.5), 0, 0);
    return geometry;
  });
}

/** Slice i of d: a cut of one big pixel block (round) or one block of a strip (bar). */
export function sliceMesh(i, d, shape, material) {
  return new THREE.Mesh(shape === 'bar' ? barGeometry(i, d) : wedgeGeometry(i, d), material);
}

// A small copy of the island's explorer kid, feet at the origin, about 1.3 tall.
const KID_TURN = 0.35;
function buildKid(HERO) {
  const root = new THREE.Group();
  const body = joint(root, [0, 0, 0], [
    { s: [0.2, 0.34, 0.24], p: [-0.12, 0.2, 0], c: HERO.pants },
    { s: [0.2, 0.34, 0.24], p: [0.12, 0.2, 0], c: HERO.pants },
    { s: [0.22, 0.1, 0.28], p: [-0.12, 0.05, 0.02], c: HERO.shoes },
    { s: [0.22, 0.1, 0.28], p: [0.12, 0.05, 0.02], c: HERO.shoes },
    { s: [0.52, 0.42, 0.32], p: [0, 0.58, 0], c: HERO.hoodie },
    { s: [0.54, 0.07, 0.34], p: [0, 0.39, 0], c: HERO.hoodieDark },
    { s: [0.15, 0.38, 0.18], p: [-0.34, 0.58, 0], c: HERO.hoodie },
    { s: [0.15, 0.38, 0.18], p: [0.34, 0.58, 0], c: HERO.hoodie },
    { s: [0.13, 0.1, 0.15], p: [-0.34, 0.35, 0], c: HERO.skin },
    { s: [0.13, 0.1, 0.15], p: [0.34, 0.35, 0], c: HERO.skin },
    { s: [0.42, 0.36, 0.16], p: [0, 0.6, -0.24], c: HERO.pack },
    { s: [0.5, 0.46, 0.46], p: [0, 1.03, 0], c: HERO.skin },
    { s: [0.54, 0.13, 0.5], p: [0, 1.28, -0.01], c: HERO.hair },
    { s: [0.54, 0.34, 0.1], p: [0, 1.1, -0.23], c: HERO.hairDark },
    { s: [0.07, 0.1, 0.02], p: [-0.11, 1.03, 0.235], c: HERO.eye },
    { s: [0.07, 0.1, 0.02], p: [0.11, 1.03, 0.235], c: HERO.eye },
    { s: [0.12, 0.03, 0.02], p: [0, 0.91, 0.235], c: HERO.mouth },
    { s: [0.5, 0.05, 0.04], p: [0, 1.2, 0.24], c: HERO.strap },
    { s: [0.13, 0.08, 0.04], p: [-0.12, 1.2, 0.25], c: HERO.lens },
    { s: [0.13, 0.08, 0.04], p: [0.12, 1.2, 0.25], c: HERO.lens },
  ]);
  body.rotation.y = KID_TURN;
  return root;
}

/** The walker: the explorer kid, built once and copied (copies share geometry and material). */
export function createKidMarker(heroColors) {
  let kid = null;
  return () => {
    kid ??= buildKid(heroColors);
    return kid.clone();
  };
}
