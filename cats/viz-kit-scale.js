import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COOL, WARM } from '../core/viz/scale-picture.js';
import { Kit, ball, toonMaterial, outlinedMesh } from './toon.js';
import { WOOD, WOOD_DARK, RIBBON, RIBBON_DARK, outline, plain } from './viz-kit-shapes.js';

// Cat Café bodies for the number line, the coordinate axes and the thermometer (core/CONTRACTS.md v4):
// a wooden shelf of little cubbies, rug stripes with a ribbon rosette at (0; 0), and a cream
// thermometer with a heart on top. Signs use core's cool / warm colours so every world agrees.
const col = (hex) => new THREE.Color(hex);
// Cubby backs are the sign colours softened this far towards white, so the shelf reads calm but signed.
const SOFT = 0.4;
const soft = (hex) => col(hex).lerp(col('#ffffff'), SOFT);
const SIGN = { '-1': col(COOL), 1: col(WARM) };
const SIGN_BACK = { '-1': soft(COOL), 0: col('#fff1d6'), 1: soft(WARM) };
const STRIPE = col('#fff4e8');
const HEART = col('#ff7d9c');
const CREAM = col('#ffe9c7');
const PAPER = col('#fffaf2');
const GLASS_BACK = col('#f4fbff');
const LINE_INK = col('#4b2b33');

const CELL = 0.92;
const SHELF = { width: 1.0, plank: 0.16, depth: 0.56, round: 0.04, back: 0.06, post: 0.07, ledge: 0.08 };
const RUG = { depth: 0.2, round: 0.06, stripe: 0.24, lift: 0.004 };
const ROSETTE = { radius: 0.5, depth: 0.24, ruffle: 0.08, centre: 0.32 };
const CELL_HEART = 0.42;
const CARD = { depth: 0.25, round: 0.3, front: -0.5, frame: 0.28, frameDepth: 0.2 };
const RIM = 0.04;
const CAP = { size: 0.95, depth: 0.3, gap: 0.12 };
// The heart outline below is drawn this many units wide.
const HEART_SPAN = 22;

const inside = toonMaterial({ side: THREE.DoubleSide });
const glass = new THREE.MeshToonMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false });
const cache = new Map();

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

// The classic two-lobed heart, point down, `size` wide, centred.
function heartGeometry(size, depth) {
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  const scale = size / HEART_SPAN;
  const geometry = new THREE.ExtrudeGeometry(s, { depth: depth / scale, bevelEnabled: false, curveSegments: 10 });
  return geometry.rotateZ(Math.PI).center().scale(scale, scale, scale);
}

const outlined = (geometry) => outlinedMesh(geometry, plain, outline);

// A cubby of the café shelf: the plank on top is the line, the back shows the sign's colour.
function shelfGeometry(sign) {
  return cached(`shelf:${sign}`, () => {
    const kit = new Kit();
    const top = CELL / 2 - SHELF.plank / 2;
    const inner = CELL - SHELF.plank - SHELF.ledge;
    const innerY = -CELL / 2 + SHELF.ledge + inner / 2;
    kit.add(new RoundedBoxGeometry(SHELF.width, SHELF.plank, SHELF.depth, 2, SHELF.round).translate(0, top, 0), { color: WOOD });
    kit.add(new THREE.BoxGeometry(CELL, inner, SHELF.back).translate(0, innerY, -SHELF.depth / 2 + SHELF.back), { color: SIGN_BACK[sign] });
    kit.add(new THREE.BoxGeometry(CELL, SHELF.ledge, SHELF.depth).translate(0, -CELL / 2 + SHELF.ledge / 2, 0), { color: WOOD_DARK });
    for (const side of [-1, 1]) {
      kit.add(new THREE.BoxGeometry(SHELF.post, inner, SHELF.depth).translate(side * (CELL - SHELF.post) / 2, innerY, 0), { color: WOOD_DARK });
    }
    if (sign === 0) kit.add(heartGeometry(CELL_HEART, SHELF.back).translate(0, innerY, -SHELF.depth / 2 + 2 * SHELF.back), { color: HEART });
    return kit.build();
  });
}

// A rug square in the sign's colour with a pale stripe running along its axis.
function rugGeometry(axis, sign) {
  return cached(`rug:${axis}:${sign}`, () => {
    const kit = new Kit();
    kit.add(new RoundedBoxGeometry(CELL, CELL, RUG.depth, 2, RUG.round), { color: SIGN[sign] });
    const [w, h] = axis === 'x' ? [CELL, RUG.stripe] : [RUG.stripe, CELL];
    kit.add(new THREE.BoxGeometry(w, h, 0.02).translate(0, 0, RUG.depth / 2 + RUG.lift), { color: STRIPE, outline: 0 });
    return kit.build();
  });
}

// A ribbon rosette: a gold ruffle round a cream middle where core writes the 0.
function rosetteGeometry() {
  return cached('rosette', () => {
    const kit = new Kit();
    const disc = (radius, depth) => new THREE.CylinderGeometry(radius, radius, depth, 32).rotateX(Math.PI / 2);
    kit.add(disc(ROSETTE.radius, ROSETTE.depth), { color: RIBBON });
    kit.add(new THREE.TorusGeometry(ROSETTE.radius, ROSETTE.ruffle, 8, 32).translate(0, 0, ROSETTE.depth / 4), { color: RIBBON_DARK });
    kit.add(disc(ROSETTE.centre, 0.04).translate(0, 0, ROSETTE.depth / 2), { color: STRIPE, outline: 0 });
    return kit.build();
  });
}

// The card in a cream frame, the tube's outline rails and bulb ring, and the heart cap.
function thermoFrame({ top, bulbY, tubeRadius, bulbRadius, board }) {
  const kit = new Kit();
  const width = board.maxX - board.minX;
  const height = board.maxY - board.minY;
  const x = (board.minX + board.maxX) / 2;
  const y = (board.minY + board.maxY) / 2;
  const cardZ = CARD.front - CARD.depth / 2;
  kit.add(new RoundedBoxGeometry(width, height, CARD.depth, 3, CARD.round).translate(x, y, cardZ), { color: PAPER });
  const outer = new RoundedBoxGeometry(width + 2 * CARD.frame, height + 2 * CARD.frame, CARD.frameDepth, 3, CARD.round + CARD.frame);
  kit.add(outer.translate(x, y, cardZ - CARD.depth / 2), { color: CREAM });
  const neck = Math.sqrt(bulbRadius ** 2 - tubeRadius ** 2);
  const rail = top - bulbY - neck;
  for (const side of [-1, 1]) {
    kit.add(new THREE.CylinderGeometry(RIM, RIM, rail, 8).translate(side * tubeRadius, bulbY + neck + rail / 2, 0), { color: LINE_INK, outline: 0 });
  }
  kit.add(new THREE.TorusGeometry(bulbRadius, RIM, 8, 40).translate(0, bulbY, 0), { color: LINE_INK, outline: 0 });
  kit.add(new THREE.TorusGeometry(tubeRadius, RIM, 8, 24, Math.PI).translate(0, top, 0), { color: LINE_INK, outline: 0 });
  kit.add(heartGeometry(CAP.size, CAP.depth).translate(0, top + tubeRadius + CAP.gap + CAP.size * 0.4, 0), { color: HEART });
  return kit.build();
}

// The back halves of the tube and bulb, open at the front, so the liquid shows on a pale glass.
function thermoInside({ top, bulbY, tubeRadius, bulbRadius }) {
  const kit = new Kit();
  const tube = new THREE.CylinderGeometry(tubeRadius, tubeRadius, top - bulbY, 24, 1, true, Math.PI / 2, Math.PI);
  kit.add(tube.translate(0, (top + bulbY) / 2, 0), { color: GLASS_BACK, outline: 0 });
  kit.add(new THREE.SphereGeometry(tubeRadius, 24, 8, Math.PI, Math.PI, 0, Math.PI / 2).translate(0, top, 0), { color: GLASS_BACK, outline: 0 });
  kit.add(new THREE.SphereGeometry(bulbRadius, 28, 20, Math.PI, Math.PI).translate(0, bulbY, 0), { color: GLASS_BACK, outline: 0 });
  return kit.build();
}

// The front glass: a faint sheen over the liquid.
function thermoGlass({ top, bulbY, tubeRadius, bulbRadius }) {
  const tube = new THREE.CylinderGeometry(tubeRadius, tubeRadius, top - bulbY, 24, 1, true).translate(0, (top + bulbY) / 2, 0);
  return [tube, ball(bulbRadius, 28, 20).translate(0, bulbY, 0)];
}

function buildThermometer(size) {
  const body = new THREE.Group();
  body.add(outlined(thermoFrame(size)), new THREE.Mesh(thermoInside(size), inside));
  for (const geometry of thermoGlass(size)) body.add(new THREE.Mesh(geometry, glass));
  return body;
}

/** The scale-picture hooks of the Cat Café vizKit. */
export const scaleHooks = {
  lineCell(n, sign) {
    return outlined(shelfGeometry(sign));
  },
  axisCell(axis, sign) {
    return outlined(sign === 0 ? rosetteGeometry() : rugGeometry(axis, sign));
  },
  origin() {
    return outlined(rosetteGeometry());
  },
  // Built once per size (the scale is always the same height) and copied; copies share geometry.
  thermometer(size) {
    return cached(`thermo:${JSON.stringify(size)}`, () => buildThermometer(size)).clone();
  },
};
