import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cached, painted, merged } from './viz-kit-shapes.js';
import { rng } from './util.js';

// Bodies for the Deep Reef scale pictures (core v4 hooks): a depth gauge of water cells with the
// sea surface at 0, rope rows on sand tiles for the coordinate axes, and a diver's brass thermometer.
// Like the other reef pieces, every part carries vertex colours for the shared flat-shaded material.
const BRASS = new THREE.Color('#d6a640');
const BRASS_DARK = new THREE.Color('#8f6a24');
const FOAM = new THREE.Color('#ffffff');
// Water by depth: sunlit near the top, darkening the deeper a cell is (fully dark `span` cells down).
const WATER = { sun: '#c9f6ff', shallow: '#74d4ef', surface: '#2fa3df', deep: '#0b2a66', span: 10 };
const CELL = { width: 0.92, height: 1, depth: 0.5 };
const RAIL = { width: 0.08, tick: 0.2, tickHeight: 0.05, zeroTick: 0.34, zeroHeight: 0.1 };
const WAVE = { amplitude: 0.1, waves: 1.5, foam: 0.12, points: 24 };
const BUBBLE = { count: 2, radius: [0.04, 0.08], seed: 17 };
const RAY = { width: 0.1, tilt: 0.5, shade: 0.12 };
// Axis cells: sand tiles tinted by sign with a twisted rope along the axis; a rope ring at the origin.
const TILE = { size: 0.92, depth: 0.2, round: 0.06 };
const SAND = { cool: '#cfe4ef', warm: '#f7dcc0', origin: '#efe5c9' };
const ROPE = { cool: '#2f74d0', warm: '#e2683a', hemp: '#b98a4e', strand: 0.05, twist: 0.035, turns: 3, points: 48 };
const RING = { radius: 0.33, tube: 0.05 };
// The thermometer: a cream dial face in a brass frame, the glass tube in a brass channel with a cap,
// and a porthole ring round the bulb. Everything but the glass stays behind z = -0.45.
const DIAL = { rim: 0.22, round: 0.3, depth: 0.3, z: -0.66, face: '#f7f0dc', faceDepth: 0.04, faceZ: -0.49 };
const SCREW = { radius: 0.09, depth: 0.04, inset: 0.11, z: -0.47 };
const GLASS = { gap: 0.05 };
const CHANNEL = { gap: 0.14, thickness: 0.06 };
const CAP = { height: 0.32, grow: 0.12, dome: 0.12 };
const PORTHOLE = { gap: 0.1, tube: 0.09, bolts: 8, bolt: 0.06 };
const COLLAR = { grow: 0.1, tube: 0.07 };

const colour = (hex) => new THREE.Color(hex);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** The water colour of the gauge cell for whole number n. */
function waterColour(n) {
  if (n > 0) return colour(WATER.shallow).lerp(colour(WATER.sun), Math.min(1, n / WATER.span));
  return colour(WATER.surface).lerp(colour(WATER.deep), Math.min(1, -n / WATER.span));
}

// A flat band between two curves bottom(x) and top(x) across the cell, extruded to the cell's depth.
function band(bottom, top) {
  const half = CELL.width / 2;
  const shape = new THREE.Shape();
  for (let i = 0; i <= WAVE.points; i++) {
    const x = -half + (CELL.width * i) / WAVE.points;
    if (i === 0) shape.moveTo(x, bottom(x));
    else shape.lineTo(x, bottom(x));
  }
  for (let i = WAVE.points; i >= 0; i--) {
    const x = -half + (CELL.width * i) / WAVE.points;
    shape.lineTo(x, top(x));
  }
  return new THREE.ExtrudeGeometry(shape, { depth: CELL.depth, bevelEnabled: false }).translate(0, 0, -CELL.depth / 2);
}

// The brass gauge rail on the left edge of a cell, with a tick pointing at the cell's number.
function rail(zero) {
  const left = -CELL.width / 2 + RAIL.width / 2;
  const depth = CELL.depth + 0.04;
  const tick = zero ? RAIL.zeroTick : RAIL.tick;
  const tickHeight = zero ? RAIL.zeroHeight : RAIL.tickHeight;
  return [
    painted(box(RAIL.width, CELL.height, depth, left, 0, 0), BRASS),
    painted(box(tick, tickHeight, 0.04, -CELL.width / 2 + tick / 2, 0, CELL.depth / 2 + 0.02), BRASS_DARK),
  ];
}

// Seeded bubbles on the front of a deep cell, so each depth always shows the same ones.
function bubbles(n) {
  const random = rng(BUBBLE.seed + n * 7);
  const list = [];
  for (let i = 0; i < BUBBLE.count; i++) {
    const r = BUBBLE.radius[0] + random() * (BUBBLE.radius[1] - BUBBLE.radius[0]);
    const x = (random() - 0.3) * CELL.width * 0.6;
    const y = (random() - 0.5) * CELL.height * 0.7;
    list.push(painted(new THREE.SphereGeometry(r, 8, 6).translate(x, y, CELL.depth / 2), FOAM));
  }
  return list;
}

// A slanting shaft of sunlight across a sunlit cell.
function ray(water) {
  const light = water.clone().lerp(FOAM, 0.5 + RAY.shade);
  const shaft = new THREE.BoxGeometry(RAY.width, CELL.height * 1.1, 0.02).rotateZ(-RAY.tilt).translate(0.1, 0, CELL.depth / 2 + 0.01);
  return painted(shaft, light);
}

/** The gauge cell for whole number n: sunlit water above 0, darker water below, the wavy surface at 0. */
export function lineCellGeometry(n) {
  return cached(`gauge:${n}`, () => {
    const half = CELL.height / 2;
    if (n === 0) {
      const wave = (x) => WAVE.amplitude * Math.sin((x / CELL.width) * WAVE.waves * Math.PI * 2);
      return merged([
        painted(band(() => -half, wave), colour(WATER.surface)),
        painted(band(wave, (x) => wave(x) + WAVE.foam), FOAM),
        painted(band((x) => wave(x) + WAVE.foam, () => half), colour(WATER.shallow)),
        rail(true),
      ]);
    }
    const water = waterColour(n);
    const body = painted(box(CELL.width, CELL.height, CELL.depth, 0, 0, 0), water);
    return merged([body, rail(false), n < 0 ? bubbles(n) : ray(water)]);
  });
}

// A two-strand twisted rope from -length / 2 to length / 2 along x, lying on the tile's front.
function rope(length, tint) {
  const strands = [0, Math.PI].map((phase) => {
    const points = [];
    for (let i = 0; i <= ROPE.points; i++) {
      const t = i / ROPE.points;
      const a = phase + t * ROPE.turns * Math.PI * 2;
      points.push(new THREE.Vector3((t - 0.5) * length, Math.cos(a) * ROPE.twist, Math.sin(a) * ROPE.twist));
    }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), ROPE.points, ROPE.strand, 6);
    return painted(tube.translate(0, 0, TILE.depth / 2 + ROPE.strand), tint, true);
  });
  return strands;
}

const tile = (sand) => painted(new RoundedBoxGeometry(TILE.size, TILE.size, TILE.depth, 2, TILE.round), colour(sand));

/** An axis cell: a sand tile, pale blue below zero and peach above, with a dyed rope along the axis. */
export function axisCellGeometry(axis, sign) {
  return cached(`axis:${axis}:${sign}`, () => {
    const cool = sign < 0;
    const geometry = merged([tile(cool ? SAND.cool : SAND.warm), rope(TILE.size, colour(cool ? ROPE.cool : ROPE.warm))]);
    return axis === 'y' ? geometry.rotateZ(Math.PI / 2) : geometry;
  });
}

/** The origin: a sand tile with a hemp rope ring, its middle left clear for the 0. */
export function originGeometry() {
  return cached('origin', () => {
    const ring = new THREE.TorusGeometry(RING.radius, RING.tube, 8, 32).translate(0, 0, TILE.depth / 2 + RING.tube);
    return merged([tile(SAND.origin), painted(ring, colour(ROPE.hemp), true)]);
  });
}

// The dial: a brass frame round a cream face, with a screw in each corner.
function dial(board) {
  const width = board.maxX - board.minX;
  const height = board.maxY - board.minY;
  const cx = (board.minX + board.maxX) / 2;
  const cy = (board.minY + board.maxY) / 2;
  const frame = new RoundedBoxGeometry(width, height, DIAL.depth, 2, DIAL.round).translate(cx, cy, DIAL.z);
  const face = box(width - 2 * DIAL.rim, height - 2 * DIAL.rim, DIAL.faceDepth, cx, cy, DIAL.faceZ);
  const parts = [painted(frame, BRASS), painted(face, colour(DIAL.face))];
  const screw = new THREE.CylinderGeometry(SCREW.radius, SCREW.radius, SCREW.depth, 10).rotateX(Math.PI / 2);
  const dx = width / 2 - SCREW.inset;
  const dy = height / 2 - SCREW.inset;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push(painted(screw.clone().translate(cx + sx * dx, cy + sy * dy, SCREW.z), BRASS_DARK));
  return parts;
}

// The brass parts round the glass: a channel behind the tube, a cap on top, a collar at the neck
// and a bolted porthole ring round the bulb.
function fittings({ top, bulbY, tubeRadius, bulbRadius }) {
  const length = top - bulbY;
  const channelRadius = tubeRadius + CHANNEL.gap;
  const channel = new THREE.CylinderGeometry(channelRadius, channelRadius, length, 20, 1, true, Math.PI / 2, Math.PI)
    .translate(0, bulbY + length / 2, 0);
  const capRadius = tubeRadius + CAP.grow;
  const cap = new THREE.CylinderGeometry(capRadius, capRadius, CAP.height, 20).translate(0, top + CAP.height / 2, 0);
  const dome = new THREE.SphereGeometry(capRadius, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, CAP.dome / capRadius, 1)
    .translate(0, top + CAP.height, 0);
  const neckY = bulbY + Math.sqrt(bulbRadius * bulbRadius - tubeRadius * tubeRadius);
  const collar = new THREE.TorusGeometry(tubeRadius + COLLAR.grow, COLLAR.tube, 8, 24).rotateX(Math.PI / 2).translate(0, neckY, 0);
  const portRadius = bulbRadius + PORTHOLE.gap;
  const porthole = new THREE.TorusGeometry(portRadius, PORTHOLE.tube, 8, 40).translate(0, bulbY, 0);
  const parts = [channel, cap, dome, collar, porthole].map((g) => painted(g, BRASS));
  for (let i = 0; i < PORTHOLE.bolts; i++) {
    const a = (i / PORTHOLE.bolts) * Math.PI * 2;
    const bolt = new THREE.SphereGeometry(PORTHOLE.bolt, 6, 4).translate(Math.cos(a) * portRadius, bulbY + Math.sin(a) * portRadius, PORTHOLE.tube);
    parts.push(painted(bolt, BRASS_DARK));
  }
  return parts;
}

const sizeKey = (size) => JSON.stringify(size);

/** The brass dial, frame and fittings of the diver's thermometer, for core's size. */
export function thermoBodyGeometry(size) {
  return cached(`thermo:${sizeKey(size)}`, () => merged([dial(size.board), fittings(size)]));
}

/** The see-through tube and bulb, a little wider than core's liquid. */
export function thermoGlassGeometry(size) {
  const { top, bulbY, tubeRadius, bulbRadius } = size;
  return cached(`glass:${sizeKey(size)}`, () => {
    const tube = new THREE.CylinderGeometry(tubeRadius + GLASS.gap, tubeRadius + GLASS.gap, top - bulbY, 24, 1, true).translate(0, (top + bulbY) / 2, 0);
    const bulb = new THREE.SphereGeometry(bulbRadius + GLASS.gap, 28, 20).translate(0, bulbY, 0);
    return mergeGeometries([tube, bulb]);
  });
}
