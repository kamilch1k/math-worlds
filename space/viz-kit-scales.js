import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cached, merged, moved, grey } from './viz-kit-shapes.js';

// Bodies for the Star Hop scale pictures (core v4 hooks): a launch countdown ruler of glowing cells,
// neon grid lines on metal deck panels, and a planet-temperature gauge from icy blue to lava red.
// Lit parts (casings, panels, the gauge card) and glowing parts (pads, neon, lava) are separate
// geometries, each drawn with one shared material.
const CASING = '#2b2556';
const CASING_ZERO = '#5a4310';
const RIM = '#8f86d6';
// Countdown cells glow cooler the further below zero and hotter the further above (fully at `span`).
const GLOW = { coolNear: '#8fe6ff', coolFar: '#2f63ff', hotNear: '#ffcf4a', hotFar: '#ff3a24', zero: '#fff6c8', span: 10 };
const CELL = { size: 0.92, depth: 0.5, round: 0.08, pad: 0.66, padDepth: 0.06, padRound: 0.04, rim: 0.03 };
// The launch cell's dark chevron points up, the way the rocket goes.
const CHEVRON = { width: 0.36, height: 0.22, thickness: 0.09, depth: 0.03, colour: '#3a2a08' };
// Axis neon: a bright core line on a dark groove across the deck panel; a neon ring on the origin.
const DECK_FRONT = 0.13;
const NEON = { cool: '#4fdcff', warm: '#ff7a3a', origin: '#ffe27a', width: 0.1, depth: 0.05, groove: 0.2, grooveShade: 0.25 };
const RING = { radius: 0.34, tube: 0.045 };
// The gauge: a pale card in a frame that runs from ice at the bottom to lava at the top, ice
// crystals on its bottom edge and lava drops on its top edge. The card stays behind z = -0.45.
const GAUGE = { ice: '#68ccff', mid: '#c7bfff', lava: '#ff4a1c', face: '#f1eeff', rim: 0.24, round: 0.3, depth: 0.3, z: -0.66, faceDepth: 0.04, faceZ: -0.49 };
const CRYSTALS = [[-2.75, 0.7, 0.2], [-2.35, 1.05, 0.25], [-1.9, 0.6, 0.17], [3.55, 0.75, 0.2], [4.0, 1.1, 0.26], [4.5, 0.6, 0.17]];
const CRYSTAL_COLOURS = ['#bdf0ff', '#7fd8ff'];
const DROPS = [[-2.6, 0.32], [-1.4, 0.22], [1.2, 0.28], [2.6, 0.36], [4.2, 0.24]];
const LAVA = { colours: ['#ff6a1a', '#ffb12e'], stretch: 1.5, z: -0.38 };
const GLASS = { gap: 0.05 };
const CAP = { height: 0.3, grow: 0.12, colour: '#6a5a9e' };
// The bulb wears a tilted ring, so it reads as a ringed planet.
// It is squashed front to back so its far side stays in front of the card.
const PLANET_RING = { grow: 0.55, tube: 0.07, tilt: 1.15, squash: 0.35, colour: '#ffc94d' };

const colour = (hex) => new THREE.Color(hex);
const lerped = (from, to, k) => colour(from).lerp(colour(to), Math.min(1, k));

function glowColour(n) {
  if (n === 0) return colour(GLOW.zero);
  return n < 0 ? lerped(GLOW.coolNear, GLOW.coolFar, -n / GLOW.span) : lerped(GLOW.hotNear, GLOW.hotFar, n / GLOW.span);
}

/** The dark ruler casing of a countdown cell (gold-brown for the launch cell at 0). */
export function lineCasing(zero) {
  return cached(`casing:${zero}`, () => {
    const front = CELL.depth / 2;
    const rim = new RoundedBoxGeometry(CELL.pad + 2 * CELL.rim, CELL.pad + 2 * CELL.rim, CELL.padDepth, 1, CELL.padRound);
    return merged([
      [new RoundedBoxGeometry(CELL.size, CELL.size, CELL.depth, 2, CELL.round), zero ? CASING_ZERO : CASING],
      [moved(rim, 0, 0, front), RIM],
    ]);
  });
}

// The chevron on the launch pad: two bars meeting at the top.
function chevron(front) {
  const half = CHEVRON.width / 2;
  const length = Math.hypot(half, CHEVRON.height);
  const angle = Math.atan2(CHEVRON.height, half);
  const bar = new THREE.BoxGeometry(length, CHEVRON.thickness, CHEVRON.depth);
  return [-1, 1].map((side) => [
    bar.clone().rotateZ(side * -angle).translate((side * half) / 2, 0, front),
    CHEVRON.colour,
  ]);
}

/** The glowing pad of the cell for whole number n: cool below 0, hot above, white-gold with a chevron at 0. */
export function linePad(n) {
  return cached(`pad:${n}`, () => {
    const front = CELL.depth / 2 + CELL.padDepth / 2;
    const pad = [moved(new RoundedBoxGeometry(CELL.pad, CELL.pad, CELL.padDepth, 1, CELL.padRound), 0, 0, front), glowColour(n)];
    return merged(n === 0 ? [pad, ...chevron(front + CELL.padDepth / 2)] : [pad]);
  });
}

/** The neon line across an axis panel, on a dark groove; along x, or turned for y. */
export function axisNeon(axis, sign) {
  return cached(`neon:${axis}:${sign}`, () => {
    const groove = new THREE.BoxGeometry(CELL.size, NEON.groove, NEON.depth);
    const line = new THREE.BoxGeometry(CELL.size, NEON.width, NEON.depth);
    const geometry = merged([
      [moved(groove, 0, 0, DECK_FRONT), grey(NEON.grooveShade)],
      [moved(line, 0, 0, DECK_FRONT + NEON.depth / 2), sign < 0 ? NEON.cool : NEON.warm],
    ]);
    return axis === 'y' ? geometry.rotateZ(Math.PI / 2) : geometry;
  });
}

/** The neon ring on the origin panel, its middle left clear for the 0. */
export function originNeon() {
  return cached('neon:origin', () => merged([[new THREE.TorusGeometry(RING.radius, RING.tube, 8, 32).translate(0, 0, DECK_FRONT + RING.tube), NEON.origin]]));
}

const sizeKey = (size) => JSON.stringify(size);

// Ice at the bottom, lavender in the middle, lava at the top.
function gradient(minY, maxY) {
  return (x, y) => {
    const k = (y - minY) / (maxY - minY);
    return k < 0.5 ? lerped(GAUGE.ice, GAUGE.mid, k * 2) : lerped(GAUGE.mid, GAUGE.lava, (k - 0.5) * 2);
  };
}

function crystals(board) {
  return CRYSTALS.map(([x, height, radius], i) => {
    const spike = new THREE.ConeGeometry(radius, height, 5).translate(x, board.minY + GAUGE.rim / 2 + height / 2, GAUGE.faceZ + radius);
    return [spike, CRYSTAL_COLOURS[i % CRYSTAL_COLOURS.length]];
  });
}

/** The gauge card, its ice-to-lava frame, the ice crystals and the metal cap on the tube. */
export function gaugeBody(size) {
  return cached(`gauge:${sizeKey(size)}`, () => {
    const { board, top, tubeRadius } = size;
    const width = board.maxX - board.minX;
    const height = board.maxY - board.minY;
    const cx = (board.minX + board.maxX) / 2;
    const cy = (board.minY + board.maxY) / 2;
    const frame = new RoundedBoxGeometry(width, height, GAUGE.depth, 2, GAUGE.round).translate(cx, cy, GAUGE.z);
    const face = new THREE.BoxGeometry(width - 2 * GAUGE.rim, height - 2 * GAUGE.rim, GAUGE.faceDepth).translate(cx, cy, GAUGE.faceZ);
    const capRadius = tubeRadius + CAP.grow;
    const cap = new THREE.CylinderGeometry(capRadius * 0.8, capRadius, CAP.height, 20).translate(0, top + CAP.height / 2, 0);
    return merged([[frame, gradient(board.minY, board.maxY)], [face, GAUGE.face], [cap, CAP.colour], ...crystals(board)]);
  });
}

/** The glowing parts of the gauge: lava drops hanging from the top edge and the bulb's planet ring. */
export function gaugeGlow(size) {
  return cached(`gauge-glow:${sizeKey(size)}`, () => {
    const { board, bulbY, bulbRadius } = size;
    const lava = DROPS.map(([x, radius], i) => {
      const drop = new THREE.SphereGeometry(radius, 12, 8).scale(1, LAVA.stretch, 1);
      return [drop.translate(x, board.maxY - GAUGE.rim / 2 - radius * 0.6, LAVA.z), LAVA.colours[i % LAVA.colours.length]];
    });
    const ring = new THREE.TorusGeometry(bulbRadius + PLANET_RING.grow, PLANET_RING.tube, 8, 48).rotateX(PLANET_RING.tilt)
      .scale(1, 1, PLANET_RING.squash).translate(0, bulbY, 0);
    return merged([...lava, [ring, PLANET_RING.colour]]);
  });
}

/** The see-through tube and bulb, a little wider than core's liquid. */
export function gaugeGlass(size) {
  const { top, bulbY, tubeRadius, bulbRadius } = size;
  return cached(`gauge-glass:${sizeKey(size)}`, () => {
    const tube = new THREE.CylinderGeometry(tubeRadius + GLASS.gap, tubeRadius + GLASS.gap, top - bulbY, 24, 1, true).translate(0, (top + bulbY) / 2, 0);
    const bulb = new THREE.SphereGeometry(bulbRadius + GLASS.gap, 28, 20).translate(0, bulbY, 0);
    return mergeGeometries([tube, bulb]);
  });
}
