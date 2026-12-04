// Fluff, a cloud lamb who floats after the hero, her cloud sheep friends, and the pilot's outfit.
const C = {
  fleece: 0xf6f9ff, shade: 0xcfdcf8, face: 0x8f9ad0, horn: 0xffd447,
  eye: 0x1f2438, white: 0xffffff, blush: 0xff9ab8,
};
const LEGS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export const FLUFF = {
  scale: 1.5,
  center: 0.3,
  motion: 'float',
  hover: 0.25,
  body: [
    { s: [0.52, 0.36, 0.5], p: [0, 0, -0.02], c: C.fleece },
    { s: [0.34, 0.14, 0.34], p: [-0.06, 0.2, -0.06], c: C.fleece },
    { s: [0.18, 0.26, 0.34], p: [-0.3, -0.02, -0.05], c: C.shade },
    { s: [0.18, 0.26, 0.34], p: [0.3, -0.02, -0.05], c: C.shade },
    { s: [0.3, 0.3, 0.12], p: [0, -0.01, 0.26], c: C.face },
    { s: [0.34, 0.1, 0.16], p: [0, 0.18, 0.25], c: C.fleece },
    { s: [0.07, 0.1, 0.08], p: [-0.19, 0.12, 0.25], c: C.horn },
    { s: [0.07, 0.1, 0.08], p: [0.19, 0.12, 0.25], c: C.horn },
    { s: [0.05, 0.035, 0.02], p: [-0.11, -0.07, 0.322], c: C.blush },
    { s: [0.05, 0.035, 0.02], p: [0.11, -0.07, 0.322], c: C.blush },
    ...LEGS.map(([x, z]) => ({ s: [0.1, 0.12, 0.1], p: [x * 0.15, -0.23, z * 0.13], c: C.face })),
  ],
  eyes: {
    at: [0, 0.02, 0.322],
    parts: [
      { s: [0.07, 0.09, 0.02], p: [-0.07, 0, 0], c: C.eye },
      { s: [0.07, 0.09, 0.02], p: [0.07, 0, 0], c: C.eye },
      { s: [0.025, 0.025, 0.022], p: [-0.083, 0.02, 0.002], c: C.white },
      { s: [0.025, 0.025, 0.022], p: [0.057, 0.02, 0.002], c: C.white },
    ],
  },
  top: { at: [0, 0.28, -0.04], parts: [{ s: [0.18, 0.16, 0.18], p: [0.05, 0.04, 0], c: C.fleece }] },
  tail: { at: [0, 0, -0.28], parts: [{ s: [0.18, 0.18, 0.16], p: [0, 0, -0.05], c: C.shade }] },
};

/** A cloud sheep standing on y = 0 and facing +z, under one block wide. */
export const SHEEP = [
  { s: [0.64, 0.42, 0.72], p: [0, 0.48, 0], c: C.fleece },
  { s: [0.46, 0.18, 0.5], p: [0, 0.76, -0.05], c: C.fleece },
  { s: [0.8, 0.26, 0.4], p: [0, 0.46, -0.06], c: C.shade },
  { s: [0.34, 0.32, 0.26], p: [0, 0.68, 0.44], c: C.face },
  { s: [0.38, 0.14, 0.2], p: [0, 0.88, 0.4], c: C.fleece },
  { s: [0.06, 0.08, 0.02], p: [-0.08, 0.72, 0.58], c: C.eye },
  { s: [0.06, 0.08, 0.02], p: [0.08, 0.72, 0.58], c: C.eye },
  ...LEGS.map(([x, z]) => ({ s: [0.12, 0.28, 0.12], p: [x * 0.18, 0.14, z * 0.22], c: C.face })),
];

const LEATHER = 0x8a4e2c;
const SCARF = 0xffd447;

export const OUTFIT = {
  colors: { hoodie: 0xd8484f, hoodieDark: 0xb0333f, hoodieLight: 0xf47078, pack: 0x4a76c8, packDark: 0x35589c },
  head: [
    { s: [0.66, 0.16, 0.62], p: [0, 0.62, -0.01], c: LEATHER },
    { s: [0.08, 0.3, 0.26], p: [-0.33, 0.28, -0.03], c: LEATHER },
    { s: [0.08, 0.3, 0.26], p: [0.33, 0.28, -0.03], c: LEATHER },
  ],
  torso: [
    { s: [0.5, 0.13, 0.46], p: [0, 0.54, 0], c: SCARF },
    { s: [0.12, 0.28, 0.05], p: [0.17, 0.38, 0.21], c: SCARF },
    { s: [0.13, 0.1, 0.34], p: [-0.2, 0.55, -0.34], c: SCARF, r: [-0.3, -0.2, 0] },
  ],
};
