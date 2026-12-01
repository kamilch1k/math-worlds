import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wedgeGeometry, barGeometry, sliceStartAngle } from '../core/viz/kit-helpers.js';
import { STEP, TEN } from '../core/viz/group-layout.js';
import { Kit, ball, shaped, toonMaterial, outlineMaterial } from './toon.js';

// Geometry for the Cat Café problem pictures, built once and shared. Parts painted WHITE (or a grey
// groove) take the colour of their tint material; the others keep the colours painted here.
const col = (hex) => new THREE.Color(hex);
const WHITE = col('#ffffff');
const GROOVE = col('#cfc3c8');
const STITCH = col('#b8a9a8');
export const WOOD = col('#c98a58');
export const WOOD_DARK = col('#9a5f3e');
const CRUST = col('#e9a95a');
const PEPPERONI = col('#c9303f');
const SPONGE = col('#f6d49c');
const JAM = col('#e86a5a');
const BERRY = col('#e8344a');
export const RIBBON = col('#ffd166');
export const RIBBON_DARK = col('#f2b544');
const FUR = col('#f39a4c');
const FUR_DARK = col('#cf6a2c');
const FUR_LIGHT = col('#fde6c8');
const NOSE = col('#ee8a8f');
const EYE = col('#241a2e');

const YARN = { radius: 0.46, grooves: 22, groove: 0.22, strand: 0.26, strandTube: 0.045 };
const YARN_AXES = [[1, 0.3, 0], [0, 1, 0.4], [0.5, -0.2, 1]].map((a) => new THREE.Vector3(...a).normalize());
const TRAY = { pad: 0.12, height: 1.04, depth: 0.14, round: 0.06, z: -0.5, inset: 0.1 };
const GIFT = { size: 1.1, round: 0.1, ribbon: 0.22, wrap: 1.13, loop: 0.17, loopTube: 0.06, knot: 0.09 };
const PIZZA = { radius: 1.6, crust: 0.42, topping: 1.33, toppingDepth: 0.14, pepperoni: 0.17, pepperoniDepth: 0.07, pepperoniSpread: 2.2, cut: 0.07 };
const CAKE = { length: 4.4, height: 1, sponge: 0.6, berry: 0.13 };
// Empty slices and cake pieces are thin pale plates pushed back, so filled ones stand out.
const EMPTY = { depth: 0.3, z: -0.16 };
const TILE = { size: 0.92, depth: 0.2, round: 0.06, stitch: 0.035, stitchIn: 0.12 };
const KITTEN = { body: [0.34, 0.36, 0.28], bodyY: 0.38, head: 0.3, headY: 0.92, ear: 0.12, earHeight: 0.22 };

const OUTLINE_WIDTH = 0.028;

// Shared by every Cat Café picture piece: the outline hull and the plain vertex-colour toon.
export const outline = outlineMaterial(OUTLINE_WIDTH);
export const plain = toonMaterial();

const cache = new Map();

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

function yarnPaint(p) {
  const n = p.clone().normalize();
  const groove = YARN_AXES.some((a, i) => Math.abs(Math.sin(n.dot(a) * YARN.grooves + i)) < YARN.groove);
  return groove ? GROOVE : WHITE;
}

/** A yarn ball about 1 across, with a loose strand curling over its front. */
export function yarnGeometry() {
  return cached('yarn', () => {
    const kit = new Kit();
    kit.add(ball(YARN.radius, 40, 28), { color: yarnPaint });
    const strand = new THREE.TorusGeometry(YARN.strand, YARN.strandTube, 8, 20, Math.PI * 1.1);
    kit.add(shaped(strand, { r: [0.5, 0.6, 0.3], p: [0.12, -0.1, YARN.radius * 0.72] }), { color: WHITE });
    return kit.build();
  });
}

/** The little wooden tray a row of ten yarn balls lies in (behind the balls, facing the camera). */
export function trayGeometry() {
  return cached('tray', () => {
    const kit = new Kit();
    const width = TEN * STEP + TRAY.pad;
    kit.add(new RoundedBoxGeometry(width, TRAY.height, TRAY.depth, 2, TRAY.round), { color: WOOD_DARK });
    const inner = new THREE.BoxGeometry(width - 2 * TRAY.inset, TRAY.height - 2 * TRAY.inset, 0.02);
    kit.add(inner.translate(0, 0, TRAY.depth / 2), { color: WOOD, outline: 0 });
    return kit.build().translate(0, 0, TRAY.z);
  });
}

/** The gift box body; the ribbon and bow are a separate fixed-colour part. */
export function giftGeometry() {
  return cached('gift', () => {
    const kit = new Kit();
    kit.add(new RoundedBoxGeometry(GIFT.size, GIFT.size, GIFT.size, 3, GIFT.round), { color: WHITE });
    return kit.build();
  });
}

// The ribbon wraps left-right over the top, so the box front stays free for the '?'.
export function bowGeometry() {
  return cached('bow', () => {
    const kit = new Kit();
    const half = GIFT.size / 2;
    kit.add(new THREE.BoxGeometry(GIFT.wrap, GIFT.wrap, GIFT.ribbon), { color: RIBBON });
    for (const side of [-1, 1]) {
      const loop = new THREE.TorusGeometry(GIFT.loop, GIFT.loopTube, 8, 18);
      kit.add(shaped(loop, { r: [0, 0, side * 0.5], s: [1.2, 0.8, 0.8], p: [side * GIFT.loop * 1.05, half + GIFT.loop * 0.7, 0] }), { color: RIBBON_DARK });
    }
    kit.add(ball(GIFT.knot, 12, 10).translate(0, half + GIFT.knot * 0.8, 0), { color: RIBBON });
    return kit.build();
  });
}

export const GIFT_FRONT = GIFT.size / 2;

// Slices sit a little further apart than the core gap, so each one keeps its own outline and kids can count them.
function cutApart(geometry, i, d) {
  if (d < 2) return geometry;
  const mid = sliceStartAngle(i, d) - Math.PI / d;
  return geometry.translate(Math.cos(mid) * PIZZA.cut, Math.sin(mid) * PIZZA.cut, 0);
}

// Discs sitting on the topping of slice i of d: fewer and smaller as slices get thin.
function pepperoniSpots(i, d) {
  const mid = sliceStartAngle(i, d) - Math.PI / d;
  const spots = d <= 1 ? [[0, 0], [0.75, 0.6], [0.75, 2.6], [0.75, 4.6]]
    : d <= 2 ? [[0.45, 0], [0.95, 0.5], [0.95, -0.5]]
      : d <= 4 ? [[0.55, 0], [1.0, 0.3], [1.0, -0.3]]
        : [[0.85, 0]];
  const size = Math.min(PIZZA.pepperoni, PIZZA.pepperoniSpread / d);
  return spots.map(([r, turn]) => ({ x: Math.cos(mid + turn) * r, y: Math.sin(mid + turn) * r, size }));
}

/** Slice i of d of a pizza: the crust and pepperoni (fixed colours); the topping comes from pizzaTopping. */
export function pizzaCrust(i, d) {
  return cached(`crust:${i}:${d}`, () => {
    const kit = new Kit();
    kit.add(wedgeGeometry(i, d, PIZZA.radius, PIZZA.crust).clone(), { color: CRUST });
    const front = PIZZA.crust / 2 + PIZZA.toppingDepth;
    for (const spot of pepperoniSpots(i, d)) {
      const disc = new THREE.CylinderGeometry(spot.size, spot.size, PIZZA.pepperoniDepth, 16);
      kit.add(shaped(disc, { r: [Math.PI / 2, 0, 0], p: [spot.x, spot.y, front] }), { color: PEPPERONI, outline: 0.5 });
    }
    return cutApart(kit.build(), i, d);
  });
}

/** The tinted cheese layer on top of slice i of d. */
export function pizzaTopping(i, d) {
  return cached(`topping:${i}:${d}`, () => {
    const kit = new Kit();
    const layer = wedgeGeometry(i, d, PIZZA.topping, PIZZA.toppingDepth * 2).clone();
    kit.add(layer.translate(0, 0, PIZZA.crust / 2), { color: WHITE, outline: 0.5 });
    return cutApart(kit.build(), i, d);
  });
}

/** Piece i of d of a layer cake bar: sponge and a berry (fixed colours); the icing comes from cakeIcing. */
export function cakeSponge(i, d) {
  return cached(`sponge:${i}:${d}`, () => {
    const kit = new Kit();
    const bottom = -CAKE.height / 2;
    const sponge = barGeometry(i, d, CAKE.length, CAKE.sponge).clone();
    kit.add(sponge.translate(0, bottom + CAKE.sponge / 2, 0), { color: (p) => (Math.abs(p.y - bottom - CAKE.sponge / 2) < 0.06 ? JAM : SPONGE) });
    const piece = CAKE.length / d;
    const berry = Math.min(CAKE.berry, piece * 0.25);
    const x = -CAKE.length / 2 + piece * (i + 0.5);
    kit.add(ball(berry, 12, 10).translate(x, CAKE.height / 2 + berry * 0.6, 0), { color: BERRY });
    return kit.build();
  });
}

/** The tinted icing on top of cake piece i of d. */
export function cakeIcing(i, d) {
  return cached(`icing:${i}:${d}`, () => {
    const kit = new Kit();
    const icing = CAKE.height - CAKE.sponge;
    kit.add(barGeometry(i, d, CAKE.length, icing).clone().translate(0, CAKE.height / 2 - icing / 2, 0), { color: WHITE });
    return kit.build();
  });
}

/** The pale plate left where slice i of d was (pizza or cake). */
export function emptySlice(i, d, shape) {
  return cached(`empty:${shape}:${i}:${d}`, () => {
    const kit = new Kit();
    const geometry = shape === 'bar' ? barGeometry(i, d, CAKE.length, CAKE.height) : wedgeGeometry(i, d, PIZZA.radius, PIZZA.crust);
    kit.add(geometry.clone().scale(1, 1, EMPTY.depth).translate(0, 0, EMPTY.z), { color: WHITE, outline: 0.4 });
    const plate = kit.build();
    return shape === 'bar' ? plate : cutApart(plate, i, d);
  });
}

/** A tablecloth square; filled ones get a stitched border, empty ones stay plain so big grids read calm. */
export function tileGeometry(stitched) {
  return cached(`tile:${stitched}`, () => {
    const kit = new Kit();
    kit.add(new RoundedBoxGeometry(TILE.size, TILE.size, TILE.depth, 2, TILE.round), { color: WHITE, outline: 0 });
    if (!stitched) return kit.build();
    const span = TILE.size - 2 * TILE.stitchIn;
    const z = TILE.depth / 2;
    for (const side of [-1, 1]) {
      kit.add(new THREE.BoxGeometry(span, TILE.stitch, 0.02).translate(0, side * span / 2, z), { color: STITCH, outline: 0 });
      kit.add(new THREE.BoxGeometry(TILE.stitch, span, 0.02).translate(side * span / 2, 0, z), { color: STITCH, outline: 0 });
    }
    return kit.build();
  });
}

function kittenFur(p) {
  if (p.z > 0.16 && p.y < KITTEN.headY - 0.02 && p.y > KITTEN.headY - 0.28) return FUR_LIGHT;
  if (p.y < KITTEN.bodyY && p.z > 0.12) return FUR_LIGHT;
  return Math.sin(p.y * 26) > 0.55 && p.z < 0.2 ? FUR_DARK : FUR;
}

/** A sitting ginger kitten facing the camera; its origin is between its front paws on the ground. */
export function kittenGeometry() {
  return cached('kitten', () => {
    const kit = new Kit();
    const { body, bodyY, head, headY, ear, earHeight } = KITTEN;
    kit.add(shaped(ball(1, 24, 16), { s: body, p: [0, bodyY, 0] }), { color: kittenFur });
    kit.add(ball(head, 24, 16).translate(0, headY, 0), { color: kittenFur });
    for (const side of [-1, 1]) {
      kit.add(shaped(new THREE.ConeGeometry(ear, earHeight, 12), { r: [0, 0, -side * 0.35], p: [side * 0.17, headY + head * 0.85, 0] }), { color: FUR });
      kit.add(shaped(ball(1, 10, 8), { s: [0.045, 0.06, 0.03], p: [side * 0.11, headY + 0.04, head * 0.9] }), { color: EYE, outline: 0 });
      kit.add(shaped(ball(1, 12, 8), { s: [0.1, 0.07, 0.12], p: [side * 0.13, 0.06, 0.2] }), { color: FUR_LIGHT });
    }
    kit.add(shaped(ball(1, 10, 8), { s: [0.04, 0.03, 0.03], p: [0, headY - 0.06, head * 0.98] }), { color: NOSE, outline: 0 });
    const tail = new THREE.TorusGeometry(0.24, 0.06, 8, 18, Math.PI * 1.1);
    kit.add(shaped(tail, { r: [0, 0, -0.3], p: [0.22, 0.2, -0.12] }), { color: FUR });
    return kit.build();
  });
}
