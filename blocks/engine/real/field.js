import { flatGrid } from './grid.js';
import { shade, tintOf } from './parts.js';

const PITCH_X = 1.22;
const PITCH_Z = 1.42;
const TIER = 0.44;
const GRASS = { side: 'farmTurfSide', top: 'farmTurf', bottom: 'farmLoam' };
const BUILT = -1;
const surface = (row) => Math.floor(row / 2) * TIER;

function bed(palette, { pieces, group, r, c, x, z, born }) {
  const y = surface(r) + 0.035;
  const tone = shade(r % 2 ? 0.88 : 1.08);
  pieces.box(x, y, z, 1.04, 0.12, 1.06, 'farmFurrows', { group, born, tint: tone, part: 'base' });
  const height = 0.95 + ((r * 7 + c * 3) % 5) * 0.035;
  pieces.box(x, y + 0.12, z, 1, height, 1, 'plain', {
    shape: 'sheaf', group, born, glow: palette.cropGlow, part: 'crop',
  });
}

// In plan the rear and front narrow to headlands. The terraces swing out into irregular rock ledges below.
function landform(layout, rows, cols) {
  const { add, width, depth, born } = layout;
  const start = -width / 2;
  const waterX = start - PITCH_X * 0.5;
  const pathX = width / 2 + PITCH_X * 0.5;
  const bank = (c) => start + (c + 0.5) * PITCH_X;
  const zAt = (r) => depth / 2 - (r + 0.5) * PITCH_Z;

  for (let r = 0; r < rows; r++) {
    const z = zAt(r);
    const y = surface(r);
    const depthHere = 0.68 + ((r * 7 + 1) % 5) * 0.14;
    const cut = r % 4 === 1 ? 0.13 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = bank(c);
      const edge = c === -1 || c === cols;
      const top = c === -1 ? 'farmLoam' : c === cols ? 'bigPlank' : GRASS;
      add.box(x, y - 0.34, z, PITCH_X, 0.34, PITCH_Z, top, { born, tint: shade((c + r) % 3 === 0 ? 0.92 : 1) });
      if (!edge && r !== 0 && r !== rows - 1) continue;
      add.box(x - cut * Math.sign(x), y - depthHere - 0.34, z, PITCH_X + cut, depthHere, PITCH_Z, 'farmLoam', { born });
      add.box(x - 0.13 * Math.sign(x), y - depthHere - 1.15, z, PITCH_X * 0.86, 0.84, PITCH_Z * 0.96, 'farmRock', { born });
    }

    add.box(waterX, y + 0.012, z, 0.56, 0.16, PITCH_Z, 'farmWater', { born, shape: 'quad' });
    if (r && r % 2 === 0) {
      add.box(waterX, y - TIER, z + PITCH_Z / 2 - 0.025, 0.56, TIER + 0.022, 0.075, 'farmWater', { born });
    }
    if (r % 3 === 0 || r === rows - 1) {
      const x = pathX + 0.58;
      add.box(x, y, z, 0.12, 0.4, 0.12, 'logSide', { born });
      add.box(x, y + 0.38, z, 0.2, 0.22, 0.2, 'lantern', { born, glow: 0.12 });
    }
  }

  // Irregular buttresses and a tapered core make a visible silhouette from the water or clouds below.
  for (const [fraction, reach, rockHeight, widthScale] of [[-0.34, 0.5, 2.7, 0.77], [0.17, 0.43, 2.35, 0.9], [0.42, 0.26, 2.15, 0.64]]) {
    const x = fraction * width;
    const z = depth * reach;
    const rockWidth = Math.min(1.5, width * widthScale + 0.15);
    add.box(x, -rockHeight, z, rockWidth, rockHeight - 0.95, 1.16, 'farmRock', { born });
    add.box(x - 0.14, -rockHeight - 0.44, z - 0.25, rockWidth * 0.62, 0.65, 0.75, 'farmRock', { born, tint: shade(0.8) });
  }

  // Low grass headlands frame the rows and give the irrigation a separate inlet and outlet.
  for (const [z, y] of [[depth / 2 + 0.23, 0], [-depth / 2 - 0.23, surface(rows - 1)]]) {
    for (let c = 0; c < cols; c++) {
      const h = (c === 0 || c === cols - 1) && cols > 2 ? 0.34 : 0.48;
      add.box(bank(c), y - 0.38, z - 0.04 * Math.sign(z), PITCH_X, 0.38, h, GRASS, { born });
    }
    add.box(waterX, y - 0.38, z, 0.58, 0.48, 0.44, 'farmWater', { born });
  }

  // Two pixel-bright highlights below the pour suggest spray at the bottom of the cliff.
  for (const [dx, dy, w] of [[-0.21, -0.79, 0.18], [0.14, -1.19, 0.13]]) {
    add.box(waterX + dx, dy, depth / 2 + 0.48, w, 0.22, 0.055, 'plain', { born: BUILT, tint: tintOf('#a6f2e5') });
  }
}

export function buildField(rig, rows, cols, { frame = { rows, cols }, seen } = {}) {
  const layout = flatGrid(rig, rows, cols, { pitchX: PITCH_X, pitchZ: PITCH_Z, frame, seen }, (spot) => bed(rig.palette, spot));
  landform(layout, frame.rows, frame.cols);
  const { width, depth, rowSign } = layout;
  return {
    ...layout,
    view: 'field',
    use: 'harvest',
    box: { x0: -width / 2 - 1.35, x1: width / 2 + 1.55, y0: -1.9, y1: surface(frame.rows - 1) + 1.18, z0: -depth / 2 - 0.62, z1: depth / 2 + 0.55 },
    ground: { x0: -width / 2 - 1.25, x1: width / 2 + 1.3, z0: -depth / 2 - 0.48, z1: depth / 2 + 0.48 },
    rowSign: (r) => [width / 2 + 0.66, surface(r) + 0.78, rowSign(r)[2]],
    hop: [0, 0.38, 0],
    apart: [0, 0.29, -0.6],
  };
}
