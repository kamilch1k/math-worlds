// Where things sit on the island, in block cells (one block = one unit).
export const WATER_Y = 0.65;
export const GROUND_Y = 2;
export const ISLAND_R = 13;

// The flat-topped hill with the spring and the waterfall.
export const HILL = { x: -10, z: -4, r: 3.6, top: 6 };
export const CHANNEL = { x0: -11, x1: -10, z0: -4, z1: -1 };
export const POND = { x0: -11, x1: -9, z0: 0, z1: 2 };
export const POND_RIM = { x0: -12, x1: -8, z0: -1, z1: 3 };

// Flat ground for the house; BUSY is the part kept clear of grass and flowers.
export const PLOT = { x0: -5, x1: 7, z0: -6, z1: 6 };
export const BUSY = { x0: -5, x1: 7, z0: -6, z1: 1 };
export const BUILD_ORIGIN = { x: -3, y: GROUND_Y, z: -4 };

export const HERO_SPOT = { x: -2.7, z: 4.4 };
export const PET_HOME = { x: -4.2, z: 4.9 };
export const ORE_CELL = { x: 3, z: 3 };
export const PATH = { x: 0, z0: 1, z1: 6 };

export const inRect = (rect, x, z) => x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1;
