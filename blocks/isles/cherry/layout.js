// Where things sit in the blossom garden, in block cells (one block = one unit).

// The walled island: overlapping ovals { x, z, rx, rz }, so the shore bends in and out.
export const SHORES = [
  { x: 0, z: -1, rx: 11.5, rz: 10 },
  { x: -9, z: 0.5, rx: 6.8, rz: 7 },
  { x: 8, z: -6, rx: 6.5, rz: 6.5 },
  { x: 1, z: 3, rx: 9, rz: 6.6 },
];

// The rock spire at the back left that carries the great cherry, and the ledge its water leaves from.
export const SPIRE = { x: -10.5, z: -7.4, r: 3.3, top: 8 };
export const SPRING = { x0: -11, x1: -10, z0: -6, z1: -5 };

// The koi pond with its inlet under the waterfall, as rects of cells.
export const POND = [
  { x0: -12, x1: -8, z0: -1, z1: 4 },
  { x0: -13, x1: -13, z0: 0, z1: 3 },
  { x0: -7, x1: -7, z0: 0, z1: 3 },
  { x0: -11, x1: -10, z0: -4, z1: -2 },
];
export const POND_Y = 1.78;
export const POND_MIDDLE = { x: -9.5, z: 1.5 };
export const SPRING_Y = SPIRE.top + 0.8;

// The red bridge crosses the pond from side to side.
export const BRIDGE = { x0: -13.7, x1: -5.7, z: 1.9, width: 1.5, rise: 1.35 };

// The raked gravel garden the pagoda stands in.
export const GARDEN = { x0: -5, x1: 7, z0: -6, z1: 2 };

// The raised bamboo terrace at the back right.
export const GROVE = { x: 10.5, z: -7.5, r: 3.8 };

// Lone rock pillars in the sea: [x, z, radius, top].
export const ISLETS = [
  [-20.5, -8, 2, 7],
  [-15.5, -19, 2.4, 10],
  [3, -21, 1.8, 4],
  [18, -15, 2.2, 7],
  [-22, 9, 1.4, 2],
];

export const TORII = { x: -18.6, z: 3.5 };

export const LAYOUT = {
  origin: { x: -4, y: 2, z: -4 },
  plot: { x0: -6, x1: 7, z0: -6, z1: 6 },
  busy: { x0: -5, x1: 6, z0: -4, z1: 2 },
  hero: { x: -2.6, z: 4.8 },
  pet: { x: -4.3, z: 5.4 },
  path: { x: 0, z0: 3, z1: 8 },
  focus: { x: 0.5, z: -0.6 },
};

export const FLOWS = {
  pools: [...POND.map((rect) => ({ ...rect, y: POND_Y })), { ...SPRING, y: SPRING_Y }],
  falls: [{ at: [SPRING.x0 + 1, SPRING.z1 + 1.06], width: 2, bottom: POND_Y, top: SPRING_Y }],
  colors: { deep: '#1f7f8c', light: '#3fa6a8', foam: '#d8fbf4' },
  speed: 0.55,
  splash: { colors: ['#ffffff', '#d8fbf4', '#ffd9ea'], rate: 22 },
};
