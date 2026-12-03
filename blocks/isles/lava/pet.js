// Coaly: a warm basalt cube with glowing seams, big eyes and a flame tuft.
const C = {
  body: 0x4a3a46, belly: 0x6b5260, feet: 0x2e232c, ember: 0xff7a1a, yellow: 0xffc23a,
  white: 0xffffff, eye: 0x1c1016, blush: 0xff6a5a,
};
const FEET = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const glow = (s, p, c, r) => ({ s, p, c, r, g: true });

export const COALY = {
  scale: 1.6,
  center: 0.3,
  body: [
    { s: [0.52, 0.46, 0.5], p: [0, 0, 0], c: C.body },
    { s: [0.32, 0.14, 0.02], p: [0, -0.12, 0.251], c: C.belly },
    ...FEET.map(([sx, sz]) => ({ s: [0.13, 0.09, 0.15], p: [sx * 0.15, -0.26, sz * 0.14], c: C.feet })),
    glow([0.535, 0.03, 0.12], [0, 0.1, -0.1], C.ember),
    glow([0.03, 0.2, 0.515], [-0.256, -0.06, 0], C.ember),
    glow([0.03, 0.16, 0.12], [0.256, -0.02, 0.06], C.yellow),
    glow([0.16, 0.03, 0.02], [-0.14, 0.19, 0.251], C.ember),
    glow([0.03, 0.1, 0.02], [-0.07, 0.15, 0.251], C.ember),
    glow([0.1, 0.03, 0.02], [0.18, -0.18, 0.251], C.yellow),
    glow([0.09, 0.035, 0.02], [0, -0.07, 0.252], C.yellow),
    { s: [0.07, 0.04, 0.02], p: [-0.18, -0.05, 0.252], c: C.blush },
    { s: [0.07, 0.04, 0.02], p: [0.18, -0.05, 0.252], c: C.blush },
  ],
  eyes: {
    at: [0, 0.05, 0.252],
    parts: [
      { s: [0.13, 0.14, 0.02], p: [-0.11, 0, 0], c: C.white },
      { s: [0.13, 0.14, 0.02], p: [0.11, 0, 0], c: C.white },
      { s: [0.07, 0.09, 0.022], p: [-0.1, -0.01, 0.003], c: C.eye },
      { s: [0.07, 0.09, 0.022], p: [0.1, -0.01, 0.003], c: C.eye },
      { s: [0.03, 0.03, 0.024], p: [-0.12, 0.025, 0.004], c: C.white },
      { s: [0.03, 0.03, 0.024], p: [0.08, 0.025, 0.004], c: C.white },
    ],
  },
  top: {
    at: [0, 0.23, 0],
    parts: [
      glow([0.18, 0.12, 0.12], [0, 0.06, 0], C.ember),
      glow([0.1, 0.14, 0.08], [0.02, 0.16, 0], C.yellow, [0, 0, -0.3]),
      glow([0.07, 0.1, 0.07], [-0.1, 0.13, 0], C.ember, [0, 0, 0.5]),
      glow([0.05, 0.07, 0.05], [0.06, 0.26, 0], C.ember),
    ],
  },
  tail: { at: [0, -0.08, -0.25], parts: [glow([0.1, 0.1, 0.1], [0, 0, -0.05], C.ember)] },
};

// The explorer's lava gear: a teal jacket that stands out against the rock and a yellow helmet.
export const OUTFIT = {
  colors: { hoodie: 0x27b3b0, hoodieDark: 0x178a8a, hoodieLight: 0x6ee0d8, pack: 0x8a5ad0, packDark: 0x6a3ab0 },
  head: [
    { s: [0.68, 0.2, 0.64], p: [0, 0.69, -0.01], c: 0xffd23a },
    { s: [0.74, 0.07, 0.74], p: [0, 0.6, 0], c: 0xf2b414 },
    { s: [0.16, 0.1, 0.05], p: [0, 0.69, 0.32], c: 0xfff6c8, g: true },
  ],
};
