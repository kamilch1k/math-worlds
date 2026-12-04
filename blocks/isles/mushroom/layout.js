// Where things sit on the mushroom isle, in block cells (one block = one unit).

export const LAYOUT = {
  origin: { x: -5, y: 2, z: -4 },
  plot: { x0: -7, x1: 7, z0: -7, z1: 6 },
  busy: { x0: -6, x1: 7, z0: -6, z1: 1 },
  hero: { x: -3.4, z: 3.9 },
  pet: { x: -5.3, z: 5 },
  path: { x: 0, z0: 1, z1: 6 },
  focus: { x: 0.8, z: -1.5 },
};

// The coast is the union of these rounded lobes: [x, z, radius].
export const LOBES = [[0, 0, 10.5], [-9, -5, 7.5], [7, -7, 6.5], [10, 2, 5], [-10, 4, 4.5], [0, -9, 6.5]];

// Soft hummocks around the plot: [x, z, radius, extra height].
export const MOUNDS = [[-11, -7, 6, 2], [10, -8, 5, 2], [0, -12, 5, 1.6], [-12, 5, 3.5, 1.2], [12, 3, 3.5, 1.2]];

export const POOLS = [
  { x0: -11, x1: -9, z0: -1, z1: 2 },
  { x0: -10, x1: -8, z0: 0, z1: 1 },
  { x0: 9, x1: 11, z0: -2, z1: 0 },
];
const POOL_Y = 1.8;

export const FLOWS = {
  pools: POOLS.map((rect) => ({ ...rect, y: POOL_Y })),
  colors: { deep: '#18b8b0', light: '#52f0d4', foam: '#f2d8ff' },
  boost: 1.12,
  speed: 0.35,
};

// The giant mushrooms of the skyline: the great red one at the back left is the landmark.
export const GIANTS = [
  { x: -11, z: -7, height: 9, stem: 1.6, radius: 6.2, kind: 'red' },
  { x: 1, z: -12, height: 8, stem: 1, radius: 3.4, kind: 'blue' },
  { x: -4, z: -12, height: 5, stem: 0, radius: 2.3, kind: 'blue' },
  { x: 10, z: -8, height: 6, stem: 1, radius: 4.6, kind: 'brown' },
  { x: 6, z: -11, height: 4, stem: 0, radius: 2.4, kind: 'red' },
  { x: -13, z: 4, height: 3, stem: 0, radius: 2.3, kind: 'blue' },
  { x: -9, z: -11, height: 3, stem: 0, radius: 1.8, kind: 'brown' },
  { x: 13, z: -4, height: 2, stem: 0, radius: 2, kind: 'red' },
  { x: 11, z: 4, height: 1, stem: 0, radius: 1.2, kind: 'blue' },
  { x: -8, z: -3, height: 2, stem: 0, radius: 1.5, kind: 'brown' },
];

// Mushroom caps standing out of the lake, clear of the water in front where rafts float.
export const ISLETS = [
  { x: -17, z: -1, radius: 2.4, kind: 'red' },
  { x: -16, z: 9, radius: 1.6, kind: 'brown' },
  { x: 16, z: -4, radius: 2.2, kind: 'blue' },
  { x: 18, z: 4, radius: 1.5, kind: 'red' },
  { x: -15, z: -14, radius: 1.8, kind: 'blue' },
];
