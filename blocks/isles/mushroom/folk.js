// The little people of the isle as boxes, feet at y = 0, facing +z, and the hero's mushroom hat.

const SIDES = [-1, 1];
const eyes = (x, y, z) => SIDES.map((side) => ({ s: [0.06, 0.09, 0.02], p: [side * x, y, z], c: 0x2a1430 }));

// A walking mushroom child: stalk body, little feet and a big dotted cap.
const sporeling = (capColor, dotColor) => [
  { s: [0.34, 0.34, 0.3], p: [0, 0.25, 0], c: 0xfbeed6 },
  ...SIDES.map((side) => ({ s: [0.12, 0.1, 0.18], p: [side * 0.1, 0.05, 0.03], c: 0xd8b890 })),
  ...eyes(0.08, 0.29, 0.155),
  { s: [0.08, 0.03, 0.02], p: [0, 0.18, 0.155], c: 0xd0607a },
  { s: [0.74, 0.18, 0.68], p: [0, 0.51, 0], c: capColor },
  { s: [0.52, 0.15, 0.48], p: [0, 0.66, 0], c: capColor },
  { s: [0.14, 0.03, 0.14], p: [0.1, 0.745, 0.08], c: dotColor },
  { s: [0.12, 0.1, 0.02], p: [-0.18, 0.52, 0.345], c: dotColor },
  { s: [0.02, 0.1, 0.12], p: [0.375, 0.52, -0.1], c: dotColor },
];

export const SPORELING = sporeling(0xe2463c, 0xffffff);
export const BLUE_SPORELING = sporeling(0x2a98e0, 0xcffaff);
export const PINK_SPORELING = sporeling(0xd860c8, 0xffe8fa);

// A baby snail for the rafts.
export const SNAIL_RIDER = [
  { s: [0.28, 0.16, 0.7], p: [0, 0.08, 0.04], c: 0xc8e86a },
  { s: [0.26, 0.28, 0.2], p: [0, 0.28, 0.3], c: 0xd8f47a },
  ...SIDES.flatMap((side) => [
    { s: [0.05, 0.2, 0.05], p: [side * 0.08, 0.5, 0.32], c: 0xb8d85a },
    { s: [0.11, 0.11, 0.1], p: [side * 0.08, 0.63, 0.32], c: 0xffffff },
    { s: [0.055, 0.065, 0.02], p: [side * 0.08, 0.63, 0.375], c: 0x2a1430 },
  ]),
  { s: [0.34, 0.44, 0.44], p: [0, 0.38, -0.12], c: 0xe06ab8 },
  { s: [0.37, 0.26, 0.26], p: [0, 0.38, -0.12], c: 0xffb0dc },
  { s: [0.39, 0.1, 0.1], p: [0, 0.38, -0.12], c: 0x9a3a8a },
];

// A frog for the lake, facing +x as leapers do.
export const FROG = [
  { s: [0.5, 0.28, 0.4], p: [0, 0, 0], c: 0x5ad86a },
  { s: [0.28, 0.2, 0.34], p: [0.28, 0.08, 0], c: 0x7ae87a },
  ...SIDES.flatMap((side) => [
    { s: [0.12, 0.13, 0.12], p: [0.3, 0.22, side * 0.13], c: 0xffffff },
    { s: [0.04, 0.07, 0.06], p: [0.37, 0.23, side * 0.13], c: 0x2a1430 },
    { s: [0.3, 0.09, 0.12], p: [-0.28, -0.12, side * 0.24], c: 0x3aa850 },
  ]),
  { s: [0.4, 0.04, 0.3], p: [0.02, -0.15, 0], c: 0xfff2a8 },
];

// A moss-green smock and a red toadstool hat that stand out against the purple ground.
export const OUTFIT = {
  colors: { hoodie: 0x34c47a, hoodieDark: 0x1f8a58, hoodieLight: 0xd8ffe4, pants: 0x5a3a6a, pack: 0xffc23a, packDark: 0xd8901a },
  head: [
    { s: [0.92, 0.14, 0.88], p: [0, 0.66, -0.02], c: 0xe2463c },
    { s: [0.68, 0.16, 0.64], p: [0, 0.8, -0.02], c: 0xe2463c },
    { s: [0.36, 0.1, 0.34], p: [0, 0.92, -0.02], c: 0xe2463c },
    { s: [0.16, 0.03, 0.16], p: [0.04, 0.98, 0.02], c: 0xffffff },
    { s: [0.14, 0.1, 0.02], p: [-0.2, 0.67, 0.425], c: 0xffffff },
    { s: [0.12, 0.1, 0.02], p: [0.18, 0.8, 0.305], c: 0xffffff },
    { s: [0.02, 0.1, 0.16], p: [0.465, 0.66, 0.1], c: 0xffffff },
    { s: [0.02, 0.1, 0.16], p: [-0.465, 0.66, -0.15], c: 0xffffff },
  ],
};
