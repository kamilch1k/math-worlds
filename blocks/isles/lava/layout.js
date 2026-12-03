// Where things sit on the lava island, in block cells (one block = one unit).

// The volcano at the back left: crater and channel share one lava pool that falls into the basin.
export const VOLCANO = { x: -10, z: -5 };
export const CRATER = { x0: -11, x1: -10, z0: -6, z1: -3 };
export const BASIN = { x0: -12, x1: -9, z0: -2, z1: 0 };
export const BASIN_RIM = { x0: -13, x1: -8, z0: -2, z1: 1 };

export const CRATER_Y = 8.8;
const BASIN_Y = 1.8;

export const LAYOUT = {
  origin: { x: -4, y: 2, z: -4 },
  plot: { x0: -6, x1: 8, z0: -6, z1: 6 },
  busy: { x0: -5, x1: 7, z0: -5, z1: 1 },
  path: { x: 1, z0: 1, z1: 6 },
  focus: { x: 1, z: -1 },
};

export const FLOWS = {
  pools: [
    { ...BASIN, y: BASIN_Y },
    { ...CRATER, y: CRATER_Y },
  ],
  falls: [{ at: [CRATER.x0 + 1, CRATER.z1 + 1.06], width: 2, bottom: BASIN_Y, top: CRATER_Y }],
  colors: { deep: '#d23a08', light: '#ff8a14', foam: '#ffd447' },
  boost: 1.5,
  speed: 0.3,
  splash: { colors: ['#ffb02e', '#ff5a1a', '#ffe14d'], rate: 14, glow: true },
};
