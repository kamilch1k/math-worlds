// Where things sit on the meadow, in block cells (one block = one unit).

// The flat-topped hill with the spring and the waterfall, and the pond below it.
export const HILL = { x: -10, z: -4, r: 3.6, top: 6 };
export const CHANNEL = { x0: -11, x1: -10, z0: -4, z1: -1 };
export const POND = { x0: -11, x1: -9, z0: 0, z1: 2 };
export const POND_RIM = { x0: -12, x1: -8, z0: -1, z1: 3 };

const POND_Y = 1.8;
const SPRING_Y = HILL.top + 0.8;

// The engine's default spots suit the meadow; only the path to the door is its own.
export const LAYOUT = {
  plot: { x0: -5, x1: 7, z0: -6, z1: 6 },
  path: { x: 0, z0: 1, z1: 6 },
};

export const FLOWS = {
  pools: [
    { ...POND, y: POND_Y },
    { ...CHANNEL, y: SPRING_Y },
  ],
  falls: [{ at: [CHANNEL.x0 + 1, CHANNEL.z1 + 1.06], width: CHANNEL.x1 - CHANNEL.x0 + 1, bottom: POND_Y, top: SPRING_Y }],
  colors: { deep: '#2e8fd0', light: '#5fc8f0', foam: '#e8fbff' },
  splash: { colors: ['#ffffff', '#d8f4ff', '#a8e4ff'], rate: 30 },
};
