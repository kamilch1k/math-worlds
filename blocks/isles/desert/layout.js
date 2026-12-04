// Where things sit in the desert, in block cells (one block = one unit; +z is towards the camera).

export const LAYOUT = {
  origin: { x: -5, y: 2, z: -6 },
  plot: { x0: -7, x1: 7, z0: -8, z1: 3 },
  busy: { x0: -6, x1: 6, z0: -7, z1: 2 },
  hero: { x: -3.2, z: 4.4 },
  pet: { x: -4.9, z: 4.9 },
  path: { x: 0, z0: 2, z1: 6 },
  focus: { x: 0.5, z: -2.5 },
};

// The layered mesa at the back left and the natural arch that leans on it.
export const MESA = { x: -13, z: -9 };
export const SPIRE = { x: -15, z: -4.5, r: 1.2, height: 9 };
export const ARCH = { x0: -10, x1: -4, z0: -13, z1: -12, top: 8 };

// The oasis pond, as rectangles of cells; its water stands at POND_Y.
export const POND = [
  { x0: -13, x1: -10, z0: 0, z1: 3 },
  { x0: -12, x1: -9, z0: -1, z1: -1 },
  { x0: -9, x1: -9, z0: 0, z1: 2 },
  { x0: -12, x1: -11, z0: 4, z1: 4 },
  { x0: -14, x1: -14, z0: 1, z1: 2 },
];
export const POND_Y = 1.78;

// The river that crosses the desert in front: straight where the rafts float, bending away at the sides.
// It is wide enough for ten shared rafts in a row, so the far bank never covers one.
export const RIVER = {
  middle: (x) => 26.2 + 5 * Math.sign(x) * Math.sin(Math.max(0, Math.abs(x) - 10) * 0.06),
  half: 11.5,
};

// The paved courtyard round the temple.
export const COURT = { x0: -6, x1: 6, z0: -7, z1: 2 };

// [x, z, trunk height, lean x, lean z] of every palm: the oasis grove, then loners across the river.
export const PALMS = [
  [-14.6, -1.4, 6.2, -0.5, -0.3],
  [-12.4, -3.2, 7.6, 0.35, -0.5],
  [-15, 4.4, 5, -0.7, 0.45],
  [-8.6, -4.6, 5.6, 0.7, -0.25],
  [-9.4, 5.6, 3.4, 0.5, 0.55],
  [-21, 40, 5.5, 0.4, -0.5],
  [-18, 41.5, 4.2, -0.5, -0.2],
  [17, 41, 5.8, -0.45, -0.35],
  [34, 43.5, 4.8, 0.5, -0.2],
  [-44, 38.5, 6, 0.3, -0.4],
];

// Saguaro cacti: [x, z, height, arm directions along x], near ones first, then far out on the sand.
export const CACTI = [
  [10.5, -7.5, 4.2, [-1, 1]],
  [13.5, -1.5, 3, [1]],
  [4.5, -12.5, 3.6, [1]],
  [14, -12, 2.6, [-1]],
  [12.5, 7.5, 1.4, []],
  [22, -22, 3.4, [-1, 1]],
  [27, -9, 2.6, [1]],
  [-24, -23, 4, [-1]],
  [31, 10, 3, [-1, 1]],
  [-30, 6, 2.8, [1]],
  [18, -34, 3.6, [-1]],
  [-12, -31, 3, [-1, 1]],
  [38, -30, 2.4, [1]],
  [-36, -36, 3.2, [-1]],
  [24, 43.5, 3, [1]],
  [-8, 44.5, 2.6, [-1, 1]],
];
