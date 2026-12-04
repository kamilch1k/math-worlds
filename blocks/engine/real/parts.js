// The data a real object is made of: boxes ("pieces"), and groups of pieces that move and light together.
import * as THREE from 'three';

const MOVE_TIME = 0.45;

/** Pieces of one row, one plot or one counted thing. */
export function createGroup() {
  return {
    lit: 0,
    litGoal: 0,
    dim: 0,
    dimGoal: 0,
    offset: new THREE.Vector3(),
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    moveAt: 0,
    moveTime: 0,
    arc: 0,
    hopAt: -Infinity,
  };
}

export function resetGroup(group) {
  Object.assign(group, { lit: 0, litGoal: 0, dim: 0, dimGoal: 0, moveTime: 0, arc: 0, hopAt: -Infinity });
  group.offset.set(0, 0, 0);
  group.to.set(0, 0, 0);
}

export function moveGroup(group, x, y, z, at, { arc = 0, time = MOVE_TIME } = {}) {
  group.from.copy(group.offset);
  group.to.set(x, y, z);
  group.moveAt = at;
  group.moveTime = time;
  group.arc = arc;
}

const smooth = (k) => k * k * (3 - 2 * k);

export function updateGroup(group, time, dt) {
  const blend = Math.min(1, dt * 12);
  group.lit += (group.litGoal - group.lit) * blend;
  group.dim += (group.dimGoal - group.dim) * blend;
  if (!group.moveTime || time < group.moveAt) return;
  const k = Math.min(1, (time - group.moveAt) / group.moveTime);
  group.offset.lerpVectors(group.from, group.to, smooth(k));
  group.offset.y += group.arc * Math.sin(Math.PI * k);
  if (k === 1) group.moveTime = 0;
}

/**
 * Collects pieces in object coordinates. Tiles are atlas tile names, one for all faces or { side, top, bottom }.
 * box(x, y, z, w, h, d, tile, extra): (x, y, z) is the middle of the box's bottom face;
 * extra: { tint: [r, g, b], glow, group, born: seconds until it pops in, part: its role in the payoff,
 * shape: a mesh.js shape other than 'box' (w, h and d then scale it) }.
 */
export function createPieces(atlas) {
  const list = [];
  const ids = new Map();
  function tileIds(tile) {
    if (!ids.has(tile)) {
      const { side, top = side, bottom = side } = typeof tile === 'string' ? { side: tile } : tile;
      ids.set(tile, [side, top, bottom].map(atlas.id));
    }
    return ids.get(tile);
  }
  return {
    list,
    box(x, y, z, w, h, d, tile, { tint = [1, 1, 1], glow = 0, group = null, born = 0, part = '', shape = 'box' } = {}) {
      const piece = { x, y, z, w, h, d, ids: tileIds(tile), tint, glow, group, born, part, shape, flyAt: Infinity };
      list.push(piece);
      return piece;
    },
  };
}

const colors = new Map();

/** A CSS colour as tint multipliers for the plain white tile. */
export function tintOf(css) {
  if (!colors.has(css)) {
    const color = new THREE.Color(css);
    colors.set(css, [color.r, color.g, color.b]);
  }
  return colors.get(css);
}

export const shade = (value) => [value, value, value];
