// Where things sit in the sky, in block cells: one big floating isle and three small ones around it.

export const MAIN = { x: 0.5, z: -0.5, r: 11 };
export const CASTLE = { x: -17, z: -12, r: 5.4, top: 4 };
export const GROVE = { x: 14, z: -15, r: 3.8, top: 3 };
export const PERCH = { x: -17, z: 4, r: 3.2, top: -2 };

// Two streams run to the front edge of their isle and fall into the clouds.
export const STREAM = { x0: -8, x1: -7, z0: -1, z1: 6 };
export const CASTLE_STREAM = { x0: -20, x1: -19, z0: -11, z1: -8 };

export const CLOUD_Y = -17;
const FALL_FOOT = -15;
const STREAM_Y = 1.8;
const CASTLE_STREAM_Y = CASTLE.top + 0.8;

// Rope bridges, deck ends in world units.
export const BRIDGES = [
  { from: [-7.7, 2, -6.6], to: [-13.2, 5, -10.4] },
  { from: [7.4, 2, -7.6], to: [11.9, 4, -13] },
  { from: [-9.7, 2, 2.8], to: [-14.6, -1, 3.9] },
];

export const LAYOUT = {
  origin: { x: -4, y: 2, z: -4 },
  plot: { x0: -6, x1: 8, z0: -6, z1: 6 },
  busy: { x0: -5, x1: 8, z0: -5, z1: 1 },
  path: { x: 1, z0: 1, z1: 6 },
  focus: { x: 1.5, z: -1.5 },
};

const fallOf = (stream, top) => ({
  at: [stream.x0 + 1, stream.z1 + 1.06],
  width: stream.x1 - stream.x0 + 1,
  bottom: FALL_FOOT,
  top,
});

export const FLOWS = {
  pools: [
    { ...STREAM, y: STREAM_Y },
    { ...CASTLE_STREAM, y: CASTLE_STREAM_Y },
  ],
  falls: [fallOf(STREAM, STREAM_Y), fallOf(CASTLE_STREAM, CASTLE_STREAM_Y)],
  colors: { deep: '#3fa4ec', light: '#8fdcff', foam: '#ffffff' },
  speed: 1.1,
  splash: { colors: ['#ffffff', '#e4f4ff', '#bfe6ff'], rate: 12 },
};
