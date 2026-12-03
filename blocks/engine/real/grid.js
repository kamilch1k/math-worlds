// The common frame of a rows x cols object: where its cells are, its row groups, row boards and camera box.
import { createGroup, createPieces } from './parts.js';

const POP_STEP = 0.035;
const SIGN_OUT = 0.82;
const SIGN_ROOM = 1.55;
// How far rows still to be added stand from the rest; the camera box leaves this much room.
const APART = 0.6;

function shared(rig, rows, cols, { pitchX, pitchY }, cell) {
  const pieces = createPieces(rig.atlas);
  const groups = Array.from({ length: rows }, createGroup);
  const width = cols * pitchX;
  const x = (c) => (c - (cols - 1) / 2) * pitchX;
  const place = (build) => {
    groups.forEach((group, r) => {
      for (let c = 0; c < cols; c++) build({ pieces, group, r, c, x: x(c), born: 0.15 + (r + c * 0.4) * POP_STEP, tone: rig.palette.rowShade[r % 2] });
    });
  };
  place(cell);
  return { pieces, groups, width, depth: rows * pitchY };
}

/** Rows lie on the ground, the first one nearest the camera. cell({ pieces, group, r, c, x, z, born, tone }). */
export function flatGrid(rig, rows, cols, { pitchX = 1.1, pitchZ = 1.32 }, cell) {
  const z = (r) => ((rows - 1) / 2 - r) * pitchZ;
  const { pieces, groups, width, depth } = shared(rig, rows, cols, { pitchX, pitchY: pitchZ }, (spot) => cell({ ...spot, z: z(spot.r) }));
  return {
    add: pieces,
    pieces: pieces.list,
    groups,
    rows: groups,
    width,
    depth,
    view: 'flat',
    box: { x0: -width / 2 - 0.15, x1: width / 2 + SIGN_ROOM, y0: 0, y1: 0.9, z0: -depth / 2 - APART, z1: depth / 2 },
    ground: { x0: -width / 2 - 0.6, x1: width / 2 + SIGN_ROOM + 0.2, z0: -depth / 2 - 0.5, z1: depth / 2 + 0.5 },
    // Rows on the ground look closer together than they are, so their boards stay small.
    signSize: Math.min(1, pitchZ * 0.72),
    rowSign: (r) => [width / 2 + SIGN_OUT, 0.6, z(r)],
    hop: [0, 0.55, 0],
    apart: [0, 0, -APART],
  };
}

/** Rows stand on each other, the first one at the bottom. cell({ pieces, group, r, c, x, y, born, tone }). */
export function uprightGrid(rig, rows, cols, { pitchX = 1.08, pitchY = 1.1 }, cell) {
  const y = (r) => r * pitchY;
  const { pieces, groups, width, depth: height } = shared(rig, rows, cols, { pitchX, pitchY }, (spot) => cell({ ...spot, y: y(spot.r) }));
  return {
    add: pieces,
    pieces: pieces.list,
    groups,
    rows: groups,
    width,
    height,
    view: 'upright',
    box: { x0: -width / 2 - 0.2, x1: width / 2 + SIGN_ROOM, y0: -0.1, y1: height + APART, z0: -0.5, z1: 0.7 },
    ground: { x0: -width / 2 - 0.8, x1: width / 2 + SIGN_ROOM + 0.4, z0: -1.4, z1: 1.6 },
    signSize: Math.min(0.98, pitchY * 0.86),
    rowSign: (r) => [width / 2 + SIGN_OUT, y(r) + 0.55, 0.45],
    hop: [0, 0, 0.6],
    apart: [0, APART, 0],
  };
}
