// Where things sit in the jungle, in block cells (one block = one unit; +z is towards the camera).

export const LAYOUT = {
  origin: { x: -6, y: 2, z: -5 },
  plot: { x0: -7, x1: 7, z0: -7, z1: 6 },
  busy: { x0: -7, x1: 7, z0: -6, z1: 0 },
  hero: { x: -3.4, z: 3.6 },
  pet: { x: -5.5, z: 4.6 },
  path: { x: -1, z0: 0, z1: 6 },
  focus: { x: 0, z: -2.4 },
};

// The tiered cliff at the back left: an upper plateau, a shelf below it, and the notch the water takes.
export const CLIFF = { x0: -18, x1: -9, z0: -16, z1: -9, top: 11 };
export const SHELF = { x0: -17, x1: -9, z0: -8, z1: -6, top: 6 };
// A lone karst needle on the left, between the river and the open water.
export const NEEDLE = { x: -17, z: -2, r: 2.2, top: 9 };

// Water, as rectangles of cells with the height its surface stands at.
const GROUND_WATER = 1.72;
export const WATER = {
  source: { x0: -13, x1: -12, z0: -14, z1: -9, y: CLIFF.top - 0.22 },
  shelf: { x0: -13, x1: -12, z0: -8, z1: -6, y: SHELF.top - 0.22 },
  river: { x0: -13, x1: -10, z0: -5, z1: 4, y: GROUND_WATER },
  mouth: { x0: -11, x1: -9, z0: 5, z1: 11, y: GROUND_WATER },
};

const fall = ({ x0, x1 }, z, bottom, top) => ({ at: [(x0 + x1 + 1) / 2, z + 0.06], width: x1 - x0 + 1, bottom, top });

export const FLOWS = {
  pools: Object.values(WATER),
  falls: [
    fall(WATER.source, CLIFF.z1 + 1, WATER.shelf.y, WATER.source.y),
    fall(WATER.shelf, SHELF.z1 + 1, WATER.river.y, WATER.shelf.y),
    fall(WATER.mouth, WATER.mouth.z1 + 1, 0.65, WATER.mouth.y),
  ],
  colors: { deep: '#12928c', light: '#38c8b0', foam: '#eafff6' },
  splash: { colors: ['#ffffff', '#d2fff2', '#9fe8dc'], rate: 22 },
};
