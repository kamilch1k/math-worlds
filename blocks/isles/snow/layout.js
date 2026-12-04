// Where things sit on the snow isle, in block cells (one block = one unit).

// The pointed mountain at the back left, a lower shoulder behind the build and a ridge to the right.
export const PEAKS = [
  { x: -9.5, z: -7.5, height: 13, slope: 1.75 },
  { x: -3, z: -11.5, height: 8, slope: 1.9 },
  { x: 10.5, z: -8.5, height: 5, slope: 1.3 },
];
// The frozen waterfall: a ribbon of ice down the front of the mountain, into the pond.
export const ICEFALL = { x0: -10, x1: -9, z0: -8, z1: -3 };
export const STREAM = { x0: -10, x1: -9, z0: -2, z1: 1 };
export const POND = { x: -9.5, z: 2.5, r: 3.1 };
export const ISLAND_R = 13.6;

export const LAYOUT = {
  origin: { x: -4, y: 2, z: -4 },
  plot: { x0: -6, x1: 8, z0: -6, z1: 6 },
  busy: { x0: -7, x1: 9, z0: -5, z1: 3 },
  hero: { x: -2.6, z: 4.6 },
  pet: { x: -4.3, z: 5.6 },
  path: { x: -1, z0: 1, z1: 6 },
  focus: { x: 0.8, z: -0.6 },
};
