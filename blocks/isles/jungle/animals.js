// Box models of the jungle animals, all facing +z with their feet at y = 0.

const sides = [-1, 1];
const eyes = (x, y, z) => sides.flatMap((side) => [
  { s: [0.07, 0.08, 0.02], p: [side * x, y, z], c: 0xffffff },
  { s: [0.04, 0.05, 0.02], p: [side * x, y - 0.005, z + 0.012], c: 0x1c120a },
]);
const feet = (color) => sides.map((side) => ({ s: [0.1, 0.1, 0.14], p: [side * 0.1, 0.05, 0.02], c: color }));

// A bird without its wings: body, head and tail, with the beak the caller gives.
const bird = ({ body, belly, head, cheek, tail, tailTip }, beak) => [
  { s: [0.34, 0.42, 0.36], p: [0, 0.31, 0], c: body },
  { s: [0.24, 0.3, 0.04], p: [0, 0.29, 0.18], c: belly },
  { s: [0.32, 0.3, 0.3], p: [0, 0.66, 0.04], c: head },
  ...sides.map((side) => ({ s: [0.11, 0.15, 0.1], p: [side * 0.12, 0.68, 0.17], c: cheek })),
  ...eyes(0.1, 0.7, 0.225),
  ...beak,
  { s: [0.16, 0.1, 0.42], p: [0, 0.14, -0.32], c: tail, r: [-0.5, 0, 0] },
  { s: [0.11, 0.07, 0.26], p: [0, -0.01, -0.56], c: tailTip, r: [-0.5, 0, 0] },
  ...feet(0x5a5048),
];

export const MACAW = bird(
  { body: 0xe8301e, belly: 0xff7a30, head: 0xe8301e, cheek: 0xfff4e0, tail: 0xe8301e, tailTip: 0x1f66d8 },
  [
    { s: [0.13, 0.15, 0.17], p: [0, 0.62, 0.27], c: 0xffd860 },
    { s: [0.11, 0.1, 0.08], p: [0, 0.52, 0.33], c: 0x2a241e },
    { s: [0.08, 0.12, 0.2], p: [0, 0.87, -0.02], c: 0xffd42e, r: [0.5, 0, 0] },
  ],
);

export const TOUCAN = bird(
  { body: 0x1c1a24, belly: 0xffe14d, head: 0x1c1a24, cheek: 0xfff0a8, tail: 0x1c1a24, tailTip: 0xe8302c },
  [
    { s: [0.15, 0.17, 0.3], p: [0, 0.62, 0.34], c: 0xff9a1a },
    { s: [0.152, 0.06, 0.3], p: [0, 0.69, 0.34], c: 0xffd42e },
    { s: [0.13, 0.12, 0.13], p: [0, 0.6, 0.55], c: 0xe8302c },
  ],
);

// One wing, hinged at the shoulder: `side` is -1 or 1, and the colours run from shoulder to tip.
export const wing = (side, [shoulder, middle, tip]) => [
  { s: [0.2, 0.07, 0.34], p: [side * 0.1, 0, 0], c: shoulder },
  { s: [0.22, 0.05, 0.3], p: [side * 0.3, 0, -0.03], c: middle },
  { s: [0.2, 0.035, 0.22], p: [side * 0.5, 0, -0.08], c: tip },
];
export const MACAW_WING = [0xe8301e, 0xffc41a, 0x1f66d8];
export const TOUCAN_WING = [0x1c1a24, 0x2a2836, 0x1c1a24];

// Wings folded against the sides, for a bird that rides a raft.
const folded = (color, tip) => sides.flatMap((side) => [
  { s: [0.06, 0.3, 0.3], p: [side * 0.2, 0.32, -0.02], c: color },
  { s: [0.05, 0.14, 0.2], p: [side * 0.2, 0.16, -0.16], c: tip },
]);
export const PARROT_RIDER = [...MACAW, ...folded(0xffc41a, 0x1f66d8)];

export const TREE_FROG = [
  { s: [0.46, 0.24, 0.42], p: [0, 0.2, 0], c: 0x4fd83a },
  { s: [0.34, 0.1, 0.04], p: [0, 0.15, 0.21], c: 0xfff0a8 },
  ...sides.flatMap((side) => [
    { s: [0.16, 0.15, 0.14], p: [side * 0.13, 0.38, 0.1], c: 0x4fd83a },
    { s: [0.1, 0.1, 0.02], p: [side * 0.13, 0.39, 0.175], c: 0xe8302c },
    { s: [0.04, 0.06, 0.02], p: [side * 0.13, 0.39, 0.188], c: 0x1c120a },
    { s: [0.14, 0.1, 0.24], p: [side * 0.26, 0.13, -0.08], c: 0x2f9ad8 },
    { s: [0.12, 0.06, 0.12], p: [side * 0.19, 0.03, 0.2], c: 0xff8a2a },
    { s: [0.12, 0.06, 0.12], p: [side * 0.27, 0.03, 0.05], c: 0xff8a2a },
  ]),
  { s: [0.2, 0.025, 0.02], p: [0, 0.24, 0.212], c: 0x1f6a1a },
];

const FUR = 0xb4783c;
const FUR_DARK = 0x8a5628;

export const CAPYBARA = [
  { s: [0.56, 0.44, 0.84], p: [0, 0.42, -0.06], c: FUR },
  { s: [0.4, 0.36, 0.4], p: [0, 0.62, 0.46], c: FUR },
  { s: [0.34, 0.22, 0.16], p: [0, 0.55, 0.7], c: FUR_DARK },
  { s: [0.14, 0.05, 0.02], p: [0, 0.58, 0.785], c: 0x3a2414 },
  ...sides.flatMap((side) => [
    { s: [0.04, 0.07, 0.07], p: [side * 0.21, 0.69, 0.52], c: 0x1c120a },
    { s: [0.1, 0.11, 0.08], p: [side * 0.15, 0.84, 0.34], c: FUR_DARK },
    { s: [0.15, 0.22, 0.17], p: [side * 0.18, 0.11, 0.22], c: FUR_DARK },
    { s: [0.15, 0.22, 0.17], p: [side * 0.18, 0.11, -0.34], c: FUR_DARK },
  ]),
  // A little green bird's leaf it carries on its head.
  { s: [0.22, 0.04, 0.14], p: [0.02, 0.82, 0.5], c: 0x68c43c, r: [0, 0.6, 0.2] },
];
