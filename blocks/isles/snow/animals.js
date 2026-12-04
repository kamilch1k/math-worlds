// Box models of the snow isle's creatures, facing +z with feet at y = 0 unless noted.
const NAVY = 0x23324f;
const BELLY = 0xf6f9ff;
const ORANGE = 0xff9a1f;
const EYE = 0x10131c;
const SEAL = 0x8b9bb4;
const SEAL_DARK = 0x6a7893;

/** A penguin's flipper hanging from its shoulder; side -1 is the left one. */
export const flipper = (side) => [
  { s: [0.08, 0.34, 0.2], p: [side * 0.04, -0.17, 0], c: NAVY },
  { s: [0.07, 0.1, 0.14], p: [side * 0.05, -0.36, 0], c: NAVY },
];

export const PENGUIN_BODY = [
  { s: [0.54, 0.56, 0.46], p: [0, 0.38, 0], c: NAVY },
  { s: [0.42, 0.48, 0.06], p: [0, 0.34, 0.225], c: BELLY },
  { s: [0.5, 0.36, 0.44], p: [0, 0.84, 0], c: NAVY },
  { s: [0.17, 0.2, 0.03], p: [-0.1, 0.84, 0.222], c: BELLY },
  { s: [0.17, 0.2, 0.03], p: [0.1, 0.84, 0.222], c: BELLY },
  { s: [0.3, 0.09, 0.02], p: [0, 0.73, 0.23], c: BELLY },
  { s: [0.16, 0.08, 0.16], p: [0, 0.76, 0.28], c: ORANGE },
  { s: [0.07, 0.04, 0.02], p: [-0.18, 0.76, 0.24], c: 0xff9aa8 },
  { s: [0.07, 0.04, 0.02], p: [0.18, 0.76, 0.24], c: 0xff9aa8 },
  { s: [0.16, 0.08, 0.26], p: [-0.14, 0.05, 0.1], c: ORANGE },
  { s: [0.16, 0.08, 0.26], p: [0.14, 0.05, 0.1], c: ORANGE },
  { s: [0.2, 0.1, 0.18], p: [0, 0.18, -0.26], c: NAVY },
];

// Eyes about their own middle, so a blink squashes them in place.
export const PENGUIN_EYES_AT = [0, 0.86, 0.245];
export const PENGUIN_EYES = [-1, 1].flatMap((side) => [
  { s: [0.075, 0.09, 0.02], p: [side * 0.1, 0, 0], c: EYE },
  { s: [0.03, 0.03, 0.022], p: [side * 0.1 - 0.012, 0.022, 0.002], c: 0xffffff },
]);

// A whole penguin that stands still: raft passengers and the ones on the floes.
export const PENGUIN = [
  ...PENGUIN_BODY,
  ...PENGUIN_EYES.map((part) => ({ ...part, p: part.p.map((v, i) => v + PENGUIN_EYES_AT[i]) })),
  ...[-1, 1].flatMap((side) => flipper(side).map((part) => ({ ...part, p: [part.p[0] + side * 0.27, part.p[1] + 0.62, part.p[2]] }))),
];

export const SEAL_PUP = [
  { s: [0.52, 0.34, 0.6], p: [0, 0.18, -0.06], c: SEAL },
  { s: [0.36, 0.22, 0.3], p: [0, 0.13, -0.46], c: SEAL },
  { s: [0.5, 0.06, 0.2], p: [0, 0.05, -0.66], c: SEAL_DARK },
  { s: [0.46, 0.42, 0.38], p: [0, 0.42, 0.22], c: SEAL },
  { s: [0.24, 0.15, 0.08], p: [0, 0.35, 0.43], c: 0xdfe6f2 },
  { s: [0.09, 0.07, 0.03], p: [0, 0.4, 0.475], c: EYE },
  { s: [0.08, 0.1, 0.02], p: [-0.12, 0.5, 0.415], c: EYE },
  { s: [0.08, 0.1, 0.02], p: [0.12, 0.5, 0.415], c: EYE },
  { s: [0.16, 0.06, 0.24], p: [-0.3, 0.05, 0.14], c: SEAL_DARK },
  { s: [0.16, 0.06, 0.24], p: [0.3, 0.05, 0.14], c: SEAL_DARK },
];
