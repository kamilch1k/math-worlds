import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wedgeGeometry, barGeometry } from '../core/viz/kit-helpers.js';
import { STEP, TEN } from '../core/viz/group-layout.js';
import { fishGeometry, tails } from './fish-shape.js';
import { rng } from './util.js';

// Geometry for the Deep Reef problem pictures. Every piece carries its colours as vertex colours,
// so one flat-shaded material draws them all, as the reef's own fish are drawn.
const WHITE = new THREE.Color('#ffffff');
const INK = new THREE.Color('#12203a');
// fishGeometry paints fins and tails in these greys so the painter can tell them from the body.
const FIN_MARK = 0.5;
const TAIL_MARK = 0.25;
const FISH = {
  length: 1, body: 0.78, height: 0.56, width: 0.26, peak: 0.85, tail: tails.forked(0.1, 0.55),
  dorsal: [0.25, 0.7, 0.12, 0.03], anal: [0.5, 0.72, 0.08, 0.02], pectoral: 0.12,
  finColor: [FIN_MARK, FIN_MARK, FIN_MARK], tailColor: [TAIL_MARK, TAIL_MARK, TAIL_MARK],
};
const EYE = { z: 0.37, y: 0.06, flank: 0.06, white: 0.085, pupil: 0.05, pupilOut: 0.05 };
const SHADE = { belly: -0.07, bellyLight: 0.5, fin: 0.68, edge: 0.78, dot: 0.55, pit: 0.72 };
const KELP = { colour: '#3f9a78', height: 0.16, depth: 0.3, z: -0.32 };
// The marker: a yellow fish with navy bands on a navy pin whose tip is the point.
const MARKER = { body: '#ffc93a', band: '#203a8f', bands: [[0.2, 0.3], [-0.06, 0.05]], y: 0.86, size: 1.15 };
const PIN = { radius: 0.12, height: 0.52 };
// Sand dollar: five petals of pores on the front of each round whole.
const DOLLAR = { radius: 1.6, height: 0.42, petals: 5, pores: [0.42, 0.62, 0.82, 1.02], spread: 0.2, pore: 0.075 };
// Pores sit on a jittered grid, seeded per piece so a piece always looks the same.
const CORAL = { length: 4.4, height: 1, pit: [0.03, 0.055], spacing: 0.17, margin: 0.08, jitter: 0.08, seedStep: 31 };
// Empty slices and bar pieces are thin plates pushed back, so filled ones stand out.
const EMPTY = { depth: 0.3, z: -0.16 };
// The closed clam (mystery): a ribbed fan seen from above, hinge at the bottom.
const CLAM = { radius: 0.92, spread: 0.8, hingeY: -0.5, front: 0.34, back: 0.2, ribs: 9, rib: 0.035, scallop: 0.025, fan: 36, rings: 7 };
const EARS = { width: 0.56, height: 0.18, depth: 0.24, y: -0.5 };
export const MARK_SPOT = { y: CLAM.hingeY + CLAM.radius * 0.56, z: CLAM.front + 0.04 };

const cache = new Map();

export function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

const shaded = (colour, k) => colour.clone().multiplyScalar(k);
const lighter = (colour, k) => colour.clone().lerp(WHITE, k);

/**
 * A non-indexed copy of `geometry` with only position, normal and a colour per face, chosen by
 * paint(point, normal, mark): mark is the face's old red channel (fins and tails are marked grey).
 * The point is the face centre, or each corner when `smooth` is set (soft colour borders).
 */
export function painted(geometry, paint, smooth = false) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const old = g.attributes.color;
  for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const normals = g.attributes.normal;
  const colours = new Float32Array(pos.count * 3);
  const centre = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    centre.set(0, 0, 0);
    for (let k = 0; k < 3; k++) centre.add(v.fromBufferAttribute(pos, i + k));
    centre.divideScalar(3);
    normal.fromBufferAttribute(normals, i);
    const mark = old ? old.getX(i) : 1;
    for (let k = 0; k < 3; k++) {
      const point = smooth ? v.fromBufferAttribute(pos, i + k) : centre;
      const colour = typeof paint === 'function' ? paint(point, normal, mark) : paint;
      colour.toArray(colours, (i + k) * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

export const merged = (parts) => mergeGeometries(parts.flat());

function ball(radius, colour, x, y, z, squash = 1) {
  return painted(new THREE.SphereGeometry(radius, 10, 8).scale(1, 1, squash).translate(x, y, z), colour);
}

// Eyes on both flanks, in the fish's own frame (nose along +z).
function eyes() {
  return [-1, 1].flatMap((side) => [
    ball(EYE.white, WHITE, side * EYE.flank, EYE.y, EYE.z),
    ball(EYE.pupil, INK, side * (EYE.flank + EYE.pupilOut), EYE.y, EYE.z + 0.01),
  ]);
}

// A fish facing right (+x), body painted by bodyColour(point), fins and tail by finColour.
function fish(bodyColour, finColour, smooth) {
  const body = painted(fishGeometry(FISH).geometry, (c, n, mark) => (mark < 1 ? finColour : bodyColour(c)), smooth);
  return merged([body, eyes()]).rotateY(Math.PI / 2);
}

/** A small fish in `colour`, about 1 long, facing right: light belly, darker fins. */
export function fishUnitGeometry(key, colour) {
  return cached(`fish:${key}`, () => {
    const belly = lighter(colour, SHADE.bellyLight);
    return fish((c) => (c.y < SHADE.belly ? belly : colour), shaded(colour, SHADE.fin), true);
  });
}

/** Ten fish in a row along a kelp strand: a little school. */
export function schoolGeometry(key, colour) {
  return cached(`school:${key}`, () => {
    const length = (TEN - 1) * STEP + 1;
    const kelp = painted(new THREE.BoxGeometry(length, KELP.height, KELP.depth).translate(0, 0, KELP.z), new THREE.Color(KELP.colour));
    const fishes = [];
    for (let i = 0; i < TEN; i++) fishes.push(fishUnitGeometry(key, colour).clone().translate((i - (TEN - 1) / 2) * STEP, 0, 0));
    return merged([kelp, fishes]);
  });
}

/** The walker / hopper: a banded yellow fish on a pin; the origin is the pin's tip. */
export function markerGeometry() {
  return cached('marker', () => {
    const body = new THREE.Color(MARKER.body);
    const band = new THREE.Color(MARKER.band);
    const inBand = (z) => MARKER.bands.some(([from, to]) => z > from && z < to);
    const swimmer = fish((c) => (inBand(c.z) ? band : body), band).scale(MARKER.size, MARKER.size, MARKER.size).translate(0, MARKER.y, 0);
    const pin = painted(new THREE.ConeGeometry(PIN.radius, PIN.height, 12).rotateZ(Math.PI).translate(0, PIN.height / 2, 0), band);
    return merged([swimmer, pin]);
  });
}

// Which slice of d a point of the whole at angle `a` falls in (slices run clockwise from 12 o'clock).
function sliceAt(a, d) {
  const turn = Math.PI * 2;
  return Math.floor((((Math.PI / 2 - a) % turn) + turn) % turn / (turn / d));
}

// The pores of a sand dollar's five petals, in whole coordinates.
const PORES = (() => {
  const pores = [];
  for (let p = 0; p < DOLLAR.petals; p++) {
    const a = Math.PI / 2 + (p * Math.PI * 2) / DOLLAR.petals;
    for (const r of DOLLAR.pores) {
      const open = DOLLAR.spread * Math.sin((Math.PI * (r - 0.3)) / 0.85);
      for (const side of [-1, 1]) pores.push({ a: a + (side * open) / r, r });
    }
  }
  return pores;
})();

// Front faces in the tint, sides and bevels a shade darker so each slice keeps its edge.
const faced = (colour) => {
  const edge = shaded(colour, SHADE.edge);
  return (c, n) => (n.z > 0.7 ? colour : edge);
};

/** Slice i of d of a sand dollar in `colour`, with the pores of its petals that fall in this slice. */
export function dollarSlice(key, i, d, colour) {
  return cached(`dollar:${key}:${i}:${d}`, () => {
    const base = painted(wedgeGeometry(i, d, DOLLAR.radius, DOLLAR.height), faced(colour));
    const pore = lighter(colour, SHADE.dot);
    const front = DOLLAR.height / 2;
    const pores = PORES.filter((p) => sliceAt(p.a, d) === i)
      .map((p) => ball(DOLLAR.pore, pore, Math.cos(p.a) * p.r, Math.sin(p.a) * p.r, front, 0.4));
    return merged([base, pores]);
  });
}

/** Piece i of d of a coral bar in `colour`, its front pitted with small dark pores. */
export function coralPiece(key, i, d, colour) {
  return cached(`coral:${key}:${i}:${d}`, () => {
    const base = painted(barGeometry(i, d, CORAL.length, CORAL.height), faced(colour));
    base.computeBoundingBox();
    const { min, max } = base.boundingBox;
    const pit = shaded(colour, SHADE.pit);
    const random = rng(i * CORAL.seedStep + d);
    const width = max.x - min.x - 2 * CORAL.margin;
    const height = max.y - min.y - 2 * CORAL.margin;
    const cols = Math.max(1, Math.round(width / CORAL.spacing));
    const rows = Math.round(height / CORAL.spacing);
    const pits = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = min.x + CORAL.margin + (width * (col + 0.5)) / cols + (random() - 0.5) * CORAL.jitter;
        const y = min.y + CORAL.margin + (height * (row + 0.5)) / rows + (random() - 0.5) * CORAL.jitter;
        const size = CORAL.pit[0] + random() * (CORAL.pit[1] - CORAL.pit[0]);
        pits.push(ball(size, pit, x, y, max.z, 0.5));
      }
    }
    return merged([base, pits]);
  });
}

/** The pale plate left where a slice or bar piece was. */
export function emptyPiece(key, i, d, shape, colour) {
  return cached(`empty:${key}:${shape}:${i}:${d}`, () => {
    const geometry = shape === 'bar' ? barGeometry(i, d, CORAL.length, CORAL.height) : wedgeGeometry(i, d, DOLLAR.radius, DOLLAR.height);
    return painted(geometry.clone().scale(1, 1, EMPTY.depth).translate(0, 0, EMPTY.z), faced(colour));
  });
}

// A point on one half of the clam: fan angle a (0 is straight up), r from hinge (0) to rim (1).
function clamPoint(a, r, side) {
  const rim = CLAM.radius * (1 + CLAM.scallop * Math.cos(a * CLAM.ribs * 2.2));
  const swell = Math.sqrt(Math.max(0, 1 - r * r));
  const rib = CLAM.rib * Math.abs(Math.sin((a / CLAM.spread) * CLAM.ribs * Math.PI / 2)) * r;
  const depth = side > 0 ? CLAM.front : CLAM.back;
  return [Math.sin(a) * r * rim, CLAM.hingeY + Math.cos(a) * r * rim, side * swell * (2 * depth * r + rib)];
}

function clamHalf(side, colour) {
  const positions = [];
  for (let i = 0; i < CLAM.fan; i++) {
    const a0 = -CLAM.spread + (2 * CLAM.spread * i) / CLAM.fan;
    const a1 = -CLAM.spread + (2 * CLAM.spread * (i + 1)) / CLAM.fan;
    for (let j = 0; j < CLAM.rings; j++) {
      const r0 = j / CLAM.rings;
      const r1 = (j + 1) / CLAM.rings;
      const quad = [clamPoint(a0, r0, side), clamPoint(a0, r1, side), clamPoint(a1, r1, side), clamPoint(a1, r0, side)];
      const order = side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      for (const k of order) positions.push(...quad[k]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const groove = shaded(colour, SHADE.edge);
  const ribWidth = (2 * CLAM.spread) / CLAM.ribs;
  return painted(geometry, (c) => (Math.floor((Math.atan2(c.x, c.y - CLAM.hingeY) + CLAM.spread) / ribWidth) % 2 ? groove : colour));
}

/** A closed clam seen from above: two ribbed halves and the hinge ears. */
export function clamGeometry(colour) {
  return cached('clam', () => {
    const ears = painted(new THREE.BoxGeometry(EARS.width, EARS.height, EARS.depth).translate(0, EARS.y, 0), shaded(colour, SHADE.fin));
    return merged([clamHalf(1, colour), clamHalf(-1, colour), ears]);
  });
}
