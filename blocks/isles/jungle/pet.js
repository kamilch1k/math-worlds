// Kiwi, a little monkey with big round ears and a curly tail, and the explorer's jungle clothes.
const C = {
  fur: 0xa0602e, furDark: 0x744018, face: 0xffd6a4, inner: 0xff9c8a, eye: 0x241408,
  white: 0xffffff, mouth: 0x7a3420, flower: 0xff4f9a, heart: 0xffe14d,
};

const sides = [-1, 1];
// The tail rises behind in steps and curls in at its tip.
const TAIL = [[0, 0, -0.05], [0, 0.02, -0.17], [0, 0.12, -0.24], [0, 0.25, -0.25], [0, 0.36, -0.21], [0, 0.38, -0.11], [0, 0.29, -0.09]];

export const MONKEY = {
  scale: 1.55,
  center: 0.48,
  body: [
    // Head, with the pale heart-shaped face on its front.
    { s: [0.5, 0.42, 0.42], p: [0, 0.07, 0], c: C.fur },
    { s: [0.18, 0.24, 0.02], p: [-0.1, 0.1, 0.215], c: C.face },
    { s: [0.18, 0.24, 0.02], p: [0.1, 0.1, 0.215], c: C.face },
    { s: [0.34, 0.16, 0.06], p: [0, -0.04, 0.22], c: C.face },
    { s: [0.07, 0.035, 0.02], p: [0, 0.015, 0.255], c: C.furDark },
    { s: [0.14, 0.03, 0.02], p: [0, -0.07, 0.255], c: C.mouth },
    ...sides.flatMap((side) => [
      { s: [0.12, 0.2, 0.08], p: [side * 0.31, 0.1, 0], c: C.fur },
      { s: [0.06, 0.12, 0.02], p: [side * 0.32, 0.1, 0.045], c: C.inner },
      // Arm, hand, leg and foot.
      { s: [0.09, 0.26, 0.1], p: [side * 0.19, -0.27, 0.06], c: C.furDark, r: [-0.2, 0, side * 0.2] },
      { s: [0.11, 0.07, 0.12], p: [side * 0.22, -0.4, 0.1], c: C.face },
      { s: [0.13, 0.1, 0.16], p: [side * 0.11, -0.4, 0], c: C.furDark },
      { s: [0.13, 0.05, 0.2], p: [side * 0.11, -0.455, 0.05], c: C.face },
    ]),
    // Little body and belly.
    { s: [0.32, 0.28, 0.28], p: [0, -0.26, -0.02], c: C.fur },
    { s: [0.2, 0.2, 0.02], p: [0, -0.27, 0.125], c: C.face },
  ],
  eyes: {
    at: [0, 0.11, 0.228],
    parts: sides.flatMap((side) => [
      { s: [0.08, 0.11, 0.02], p: [side * 0.095, 0, 0], c: C.eye },
      { s: [0.03, 0.03, 0.022], p: [side * 0.095 - 0.018, 0.028, 0.002], c: C.white },
    ]),
  },
  // A tuft of hair with a flower tucked into it.
  top: {
    at: [0, 0.28, 0],
    parts: [
      { s: [0.1, 0.1, 0.1], p: [0, 0.03, 0], c: C.furDark, r: [0, 0, 0.5] },
      { s: [0.17, 0.05, 0.08], p: [0.15, 0.04, 0.05], c: C.flower },
      { s: [0.08, 0.05, 0.17], p: [0.15, 0.04, 0.05], c: C.flower },
      { s: [0.06, 0.07, 0.06], p: [0.15, 0.05, 0.05], c: C.heart },
    ],
  },
  tail: {
    at: [0, -0.33, -0.15],
    parts: TAIL.map((p, i) => ({ s: [0.09, 0.14 - i * 0.006, 0.1], p, c: i === TAIL.length - 1 ? C.face : C.furDark })),
  },
};

const HAT = { straw: 0xd9bd7a, shade: 0xb8985a, band: 0xd83a2a };

// A wide-brimmed explorer hat and a red neckerchief over a bright shirt.
export const OUTFIT = {
  colors: { hoodie: 0xff8c1a, hoodieDark: 0xd8660c, hoodieLight: 0xffb04a, pants: 0x8a7240, pack: 0x2f7ad0, packDark: 0x23589c },
  head: [
    { s: [0.92, 0.08, 0.88], p: [0, 0.6, -0.01], c: HAT.straw },
    { s: [0.66, 0.1, 0.62], p: [0, 0.68, -0.01], c: HAT.band },
    { s: [0.6, 0.18, 0.56], p: [0, 0.8, -0.01], c: HAT.straw },
    { s: [0.4, 0.07, 0.38], p: [0, 0.92, -0.01], c: HAT.shade },
    { s: [0.1, 0.24, 0.04], p: [0.3, 0.84, 0.24], c: 0x2fc4a0, r: [0, 0, -0.5] },
  ],
  torso: [
    { s: [0.64, 0.12, 0.42], p: [0, 0.52, 0], c: 0xd83a2a },
    { s: [0.18, 0.18, 0.05], p: [0, 0.4, 0.2], c: 0xd83a2a, r: [0, 0, 0.785] },
  ],
};
