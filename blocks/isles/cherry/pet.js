// Momiji the red panda, the garden's rabbits and mandarin ducks, and the hero's festival coat.

const C = {
  russet: 0xd0592a, deep: 0x8e3018, cream: 0xfff0dc, dark: 0x3a2018, black: 0x1c120e, white: 0xffffff,
  ring: 0xf2b27a, blush: 0xff8c8c,
};
const LEGS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const SIDES = [-1, 1];

export const MOMIJI = {
  scale: 1.6,
  center: 0.3,
  body: [
    { s: [0.58, 0.46, 0.5], p: [0, 0, 0], c: C.russet },
    { s: [0.5, 0.1, 0.46], p: [0, -0.2, 0], c: C.dark },
    { s: [0.52, 0.06, 0.52], p: [0, 0.2, 0], c: C.deep },
    // The face: pale brows, cheeks and muzzle with the dark tear stripes between them.
    ...SIDES.flatMap((x) => [
      { s: [0.1, 0.06, 0.02], p: [x * 0.13, 0.15, 0.255], c: C.cream },
      { s: [0.13, 0.15, 0.02], p: [x * 0.23, -0.04, 0.255], c: C.cream },
      { s: [0.04, 0.13, 0.022], p: [x * 0.16, -0.06, 0.257], c: C.deep },
      { s: [0.06, 0.035, 0.024], p: [x * 0.22, -0.06, 0.258], c: C.blush },
    ]),
    { s: [0.24, 0.15, 0.08], p: [0, -0.07, 0.275], c: C.cream },
    { s: [0.08, 0.055, 0.03], p: [0, -0.025, 0.325], c: C.black },
    { s: [0.07, 0.025, 0.02], p: [0, -0.105, 0.318], c: C.dark },
    ...LEGS.map(([x, z]) => ({ s: [0.15, 0.11, 0.17], p: [x * 0.18, -0.26, z * 0.15], c: C.black })),
  ],
  eyes: {
    at: [0, 0.055, 0.262],
    parts: SIDES.flatMap((x) => [
      { s: [0.085, 0.095, 0.02], p: [x * 0.12, 0, 0], c: C.black },
      { s: [0.032, 0.032, 0.022], p: [x * 0.12 - 0.015, 0.022, 0.002], c: C.white },
    ]),
  },
  // Big ears with white rims.
  top: {
    at: [0, 0.24, 0.02],
    parts: SIDES.flatMap((x) => [
      { s: [0.19, 0.18, 0.1], p: [x * 0.22, 0.06, 0], c: C.cream, r: [0, 0, x * -0.25] },
      { s: [0.11, 0.1, 0.11], p: [x * 0.21, 0.045, 0.006], c: C.deep, r: [0, 0, x * -0.25] },
    ]),
  },
  // A fat ringed tail that curls up beside the body, so it shows from the front.
  tail: {
    at: [0.12, -0.1, -0.22],
    parts: [
      { s: [0.2, 0.2, 0.2], p: [0.1, 0.0, -0.06], c: C.russet },
      { s: [0.23, 0.18, 0.23], p: [0.24, 0.08, -0.06], c: C.ring },
      { s: [0.24, 0.18, 0.24], p: [0.32, 0.23, -0.05], c: C.russet },
      { s: [0.22, 0.17, 0.22], p: [0.35, 0.39, -0.04], c: C.ring },
      { s: [0.18, 0.16, 0.18], p: [0.34, 0.53, -0.03], c: C.deep },
    ],
  },
};

const FUR = 0xfffaf4;

export const BUNNY = [
  { s: [0.46, 0.34, 0.54], p: [0, 0.28, -0.04], c: FUR },
  { s: [0.36, 0.32, 0.32], p: [0, 0.54, 0.2], c: FUR },
  ...SIDES.flatMap((x) => [
    { s: [0.11, 0.36, 0.07], p: [x * 0.1, 0.86, 0.15], c: FUR, r: [-0.15, 0, x * -0.12] },
    { s: [0.05, 0.26, 0.02], p: [x * 0.1, 0.86, 0.19], c: 0xffa8c4, r: [-0.15, 0, x * -0.12] },
    { s: [0.06, 0.08, 0.02], p: [x * 0.09, 0.57, 0.365], c: 0x2b1d16 },
    { s: [0.12, 0.11, 0.18], p: [x * 0.14, 0.06, 0.18], c: FUR },
    { s: [0.15, 0.2, 0.26], p: [x * 0.2, 0.16, -0.16], c: FUR },
  ]),
  { s: [0.06, 0.045, 0.02], p: [0, 0.49, 0.368], c: 0xff7aa8 },
  { s: [0.18, 0.18, 0.14], p: [0, 0.34, -0.36], c: 0xffffff },
];

// A mandarin drake: bright orange sails, a green crown and a red bill.
export const DUCK = [
  { s: [0.46, 0.26, 0.56], p: [0, 0.24, 0], c: 0x8a4a30 },
  { s: [0.4, 0.12, 0.4], p: [0, 0.14, 0.06], c: 0xf6ead8 },
  { s: [0.08, 0.28, 0.24], p: [-0.2, 0.44, -0.08], c: 0xff9a2c },
  { s: [0.08, 0.28, 0.24], p: [0.2, 0.44, -0.08], c: 0xff9a2c },
  { s: [0.3, 0.28, 0.28], p: [0, 0.52, 0.2], c: 0xe8742c },
  { s: [0.32, 0.12, 0.3], p: [0, 0.68, 0.18], c: 0x1f8a72 },
  { s: [0.31, 0.07, 0.04], p: [0, 0.59, 0.34], c: 0xfff4e4 },
  { s: [0.14, 0.08, 0.14], p: [0, 0.47, 0.39], c: 0xe0383c },
  { s: [0.05, 0.06, 0.02], p: [-0.08, 0.54, 0.345], c: 0x1c120e },
  { s: [0.05, 0.06, 0.02], p: [0.08, 0.54, 0.345], c: 0x1c120e },
  { s: [0.22, 0.14, 0.18], p: [0, 0.34, -0.32], c: 0x2c3a68 },
];

// An indigo festival coat with a white collar and gold sash, and a headband with a red sun.
export const OUTFIT = {
  colors: { hoodie: 0x2f52b8, hoodieDark: 0x20388a, hoodieLight: 0xffffff, pants: 0x2a3050, pack: 0xe8548a, packDark: 0xb83a6a, roll: 0xfff0dc },
  head: [
    { s: [0.67, 0.1, 0.63], p: [0, 0.615, -0.01], c: 0xffffff },
    { s: [0.1, 0.08, 0.02], p: [0, 0.615, 0.31], c: 0xe0383c },
    { s: [0.07, 0.2, 0.05], p: [-0.1, 0.52, -0.33], c: 0xffffff, r: [0, 0, 0.35] },
  ],
  torso: [
    { s: [0.64, 0.11, 0.42], p: [0, 0.1, 0], c: 0xffc83a },
    { s: [0.07, 0.34, 0.02], p: [-0.07, 0.34, 0.19], c: 0xffffff, r: [0, 0, 0.32] },
    { s: [0.07, 0.34, 0.02], p: [0.07, 0.34, 0.19], c: 0xffffff, r: [0, 0, -0.32] },
  ],
};
