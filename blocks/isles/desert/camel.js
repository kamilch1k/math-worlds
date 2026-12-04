// A blocky camel in box parts, facing +z with its feet at y 0: the walkers of the caravan and,
// as a calf, a passenger on the rafts.
const HIDE = 0xd89a52;
const LIGHT = 0xeab46e;
const DARK = 0x9a6430;
const EYE = 0x24140c;

export const LEG = { s: [0.13, 0.5, 0.13], c: DARK };
export const HIPS = [[-0.17, 0.25], [0.17, 0.25], [-0.17, -0.3], [0.17, -0.3]];
export const LEG_TOP = 0.52;

// Everything but the legs.
export const CAMEL_BODY = [
  { s: [0.5, 0.4, 0.84], p: [0, 0.7, -0.03], c: HIDE },
  { s: [0.4, 0.26, 0.36], p: [0, 0.99, -0.08], c: LIGHT },
  { s: [0.24, 0.16, 0.2], p: [0, 1.17, -0.08], c: HIDE },
  { s: [0.2, 0.4, 0.2], p: [0, 0.9, 0.46], c: HIDE, r: [0.45, 0, 0] },
  { s: [0.2, 0.36, 0.18], p: [0, 1.16, 0.58], c: HIDE },
  { s: [0.3, 0.26, 0.36], p: [0, 1.38, 0.68], c: LIGHT },
  { s: [0.22, 0.14, 0.16], p: [0, 1.31, 0.9], c: LIGHT },
  { s: [0.16, 0.04, 0.02], p: [0, 1.28, 0.985], c: DARK },
  { s: [0.08, 0.13, 0.07], p: [-0.13, 1.56, 0.6], c: DARK },
  { s: [0.08, 0.13, 0.07], p: [0.13, 1.56, 0.6], c: DARK },
  { s: [0.02, 0.08, 0.08], p: [-0.156, 1.43, 0.74], c: EYE },
  { s: [0.02, 0.08, 0.08], p: [0.156, 1.43, 0.74], c: EYE },
  { s: [0.09, 0.34, 0.09], p: [0, 0.66, -0.52], c: DARK, r: [0.35, 0, 0] },
];

// A pack camel: a striped saddle cloth, rolled carpets, jars and a little lamp that shines at night.
export const PACK = [
  { s: [0.56, 0.16, 0.54], p: [0, 0.93, -0.07], c: 0xc43c46 },
  { s: [0.58, 0.05, 0.56], p: [0, 0.93, -0.07], c: 0xffd447 },
  { s: [0.6, 0.18, 0.18], p: [0, 1.1, -0.34], c: 0x1fa9a4 },
  { s: [0.18, 0.28, 0.26], p: [-0.36, 0.76, -0.12], c: 0x8a4a9a },
  { s: [0.18, 0.28, 0.26], p: [0.36, 0.76, -0.12], c: 0x2f78c4 },
  { s: [0.12, 0.14, 0.12], p: [0.33, 0.52, 0.2], c: 0xffd98a, g: true },
];

export const CALF = [
  ...CAMEL_BODY,
  ...HIPS.map(([x, z]) => ({ ...LEG, p: [x, LEG_TOP - LEG.s[1] / 2, z] })),
];
