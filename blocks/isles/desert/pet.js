// Fenny: a little fennec fox with enormous ears and a fluffy tail. Pale fur, so it stands out on sand.
const C = {
  fur: 0xfff0d0, back: 0xf0c486, ear: 0xe9a862, pink: 0xffa8a0, nose: 0x2a1a14,
  eye: 0x24160e, white: 0xffffff, paw: 0xfffaf0, tip: 0x7a4a22,
};
const PAWS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

const ear = (side) => [
  { s: [0.2, 0.34, 0.07], p: [side * 0.19, 0.18, 0], c: C.ear, r: [0, 0, side * -0.36] },
  { s: [0.11, 0.24, 0.02], p: [side * 0.19, 0.16, 0.042], c: C.pink, r: [0, 0, side * -0.36] },
  { s: [0.12, 0.14, 0.06], p: [side * 0.27, 0.38, 0], c: C.ear, r: [0, 0, side * -0.36] },
];

export const FENNEC = {
  scale: 1.55,
  center: 0.3,
  body: [
    { s: [0.5, 0.4, 0.42], p: [0, 0.02, 0.04], c: C.fur },
    { s: [0.52, 0.12, 0.36], p: [0, 0.18, 0], c: C.back },
    { s: [0.42, 0.28, 0.34], p: [0, -0.07, -0.24], c: C.back },
    { s: [0.22, 0.14, 0.14], p: [0, -0.07, 0.29], c: C.paw },
    { s: [0.08, 0.06, 0.03], p: [0, -0.02, 0.365], c: C.nose },
    { s: [0.07, 0.04, 0.02], p: [-0.18, -0.05, 0.252], c: C.pink },
    { s: [0.07, 0.04, 0.02], p: [0.18, -0.05, 0.252], c: C.pink },
    ...PAWS.map(([sx, sz]) => ({ s: [0.13, 0.12, 0.14], p: [sx * 0.15, -0.24, sz * 0.18 - 0.08], c: C.paw })),
  ],
  eyes: {
    at: [0, 0.07, 0.253],
    parts: [
      { s: [0.08, 0.11, 0.02], p: [-0.11, 0, 0], c: C.eye },
      { s: [0.08, 0.11, 0.02], p: [0.11, 0, 0], c: C.eye },
      { s: [0.03, 0.03, 0.022], p: [-0.125, 0.025, 0.002], c: C.white },
      { s: [0.03, 0.03, 0.022], p: [0.095, 0.025, 0.002], c: C.white },
    ],
  },
  top: { at: [0, 0.2, 0.02], parts: [...ear(-1), ...ear(1)] },
  tail: {
    at: [0, -0.06, -0.4],
    parts: [
      { s: [0.18, 0.18, 0.28], p: [0, 0.04, -0.1], c: C.back, r: [0.45, 0, 0] },
      { s: [0.22, 0.22, 0.18], p: [0, 0.18, -0.26], c: C.fur, r: [0.8, 0, 0] },
      { s: [0.12, 0.12, 0.1], p: [0, 0.29, -0.34], c: C.tip, r: [0.8, 0, 0] },
    ],
  },
};

// The explorer dressed for the desert: a turquoise robe and a white head cloth with a red band.
export const OUTFIT = {
  colors: { hoodie: 0x1fa9b5, hoodieDark: 0x127f8e, hoodieLight: 0x6fdfe4, pack: 0xc4463c, packDark: 0x96302c, pants: 0xf4ead2 },
  head: [
    { s: [0.68, 0.17, 0.64], p: [0, 0.66, -0.01], c: 0xfffaee },
    { s: [0.7, 0.07, 0.66], p: [0, 0.57, -0.01], c: 0xd8433a },
    { s: [0.68, 0.5, 0.1], p: [0, 0.3, -0.32], c: 0xfffaee },
    { s: [0.08, 0.34, 0.34], p: [-0.34, 0.34, -0.1], c: 0xfffaee },
    { s: [0.08, 0.34, 0.34], p: [0.34, 0.34, -0.1], c: 0xfffaee },
  ],
};
