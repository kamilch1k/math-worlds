// Division as things in the world: a stock of n things and g empty places (furrows, flower beds,
// rafts) to deal them into. The layout never shows how many belong in one place.
import { createGroup, createPieces, shade, tintOf } from './parts.js';
import { floats } from './raft.js';

const SLOT = { x: 0.86, z: 0.82 };
const PILE_PITCH = 0.7;
const PLOT_GAP = 0.46;
const PILE_GAP = 1.5;
const SIGN_ROOM = 1.6;
// A place has room for LINE things in a line, more take further lines. Stock widths to try: never the
// number of places or of things in one, which would give the answer away.
const SHAPES = [
  { line: 10, pileWidths: [10, 8, 7, 9, 6] },
  { line: 5, pileWidths: [5, 4, 6, 3, 7] },
];
// How much of its depth a thing on the ground keeps on screen.
const DEPTH_SEEN = 0.9;
const TOP = 0.12;

function sack({ pieces, group, born, x, y, z }, palette) {
  pieces.box(x, y, z, 0.48, 0.34, 0.48, 'plain', { group, born, tint: tintOf(palette.sack), part: 'unit' });
  pieces.box(x, y + 0.34, z, 0.2, 0.14, 0.2, 'plain', { group, born, tint: tintOf(palette.seed), part: 'unit' });
  const tint = tintOf(palette.sprout);
  pieces.box(x, y + 0.48, z, 0.09, 0.3, 0.09, 'plain', { group, tint, part: 'bloom' });
  pieces.box(x, y + 0.72, z, 0.46, 0.08, 0.18, 'plain', { group, tint, part: 'bloom' });
}

function seedling({ pieces, group, born, x, y, z, i }, palette) {
  const petals = tintOf(palette.flowers[i % palette.flowers.length]);
  pieces.box(x, y, z, 0.44, 0.2, 0.44, 'dirt', { group, born, part: 'unit' });
  pieces.box(x, y + 0.2, z, 0.09, 0.24, 0.09, 'plain', { group, born, tint: tintOf(palette.sprout), part: 'unit' });
  pieces.box(x, y + 0.42, z, 0.3, 0.2, 0.3, 'plain', { group, born, tint: petals, part: 'unit' });
  pieces.box(x, y + 0.52, z, 0.58, 0.14, 0.58, 'plain', { group, tint: petals, glow: palette.cropGlow, part: 'bloom' });
  pieces.box(x, y + 0.66, z, 0.2, 0.08, 0.2, 'plain', { group, tint: tintOf(palette.heart), part: 'bloom' });
}

function plank({ pieces, group, born, x, y, z }, palette) {
  pieces.box(x, y, z, 0.64, 0.24, 0.7, palette.plank[0], { group, born, part: 'unit' });
}

const THEMES = {
  seeds: { item: sack, use: 'bloom', view: 'flat' },
  flowers: { item: seedling, use: 'bloom', view: 'flat' },
  planks: { item: plank, use: 'sail', view: 'water' },
};

// Soil for a place or the stock on land; on water, floats with a dark deck.
function base(pieces, palette, theme, { x, z, width, depth, group = null, tile, tone = 1 }) {
  if (theme.view === 'water') floats(pieces, palette, { x, z, width, depth, group, deck: palette.pallet });
  else pieces.box(x, 0, z, width, TOP, depth, tile, { group, born: 0.05, tint: shade(tone) });
}

// Sizes of the stock and the places with `line` things to a line.
function measure(n, count, { line, pileWidths }) {
  const per = n / count;
  const cap = Math.min(line, n);
  const lines = Math.max(1, Math.ceil(per / line));
  const pileWide = Math.min(n, pileWidths.find((w) => w !== count && w !== per));
  const pileLines = Math.ceil(n / pileWide);
  const pileW = pileWide * PILE_PITCH;
  const pileD = pileLines * PILE_PITCH;
  const plotW = cap * SLOT.x + 0.2;
  const plotD = lines * SLOT.z;
  const plotsD = count * plotD + (count - 1) * PLOT_GAP;
  const width = pileW + PILE_GAP + plotW + SIGN_ROOM;
  const depth = Math.max(pileD + 0.4, plotsD);
  return { line, per, lines, pileWide, pileW, pileD, plotW, plotD, plotsD, width, depth };
}

// The shape that draws the things biggest in the free part of the screen.
function fitted(n, count, room) {
  const scale = ({ width, depth }) => Math.min(room.width / width, room.height / (depth * DEPTH_SEEN));
  return SHAPES.map((shape) => measure(n, count, shape)).reduce((best, next) => (scale(next) > scale(best) ? next : best));
}

export function shareLayout(rig, id, n, count) {
  const theme = THEMES[id];
  const { palette } = rig;
  const pieces = createPieces(rig.atlas);
  const { line, per, lines, pileWide, pileW, pileD, plotW, plotD, plotsD, width, depth } = fitted(n, count, rig.room());
  const left = -width / 2;
  const plotLeft = left + pileW + PILE_GAP;
  // Places are numbered from the one nearest the camera.
  const plotZ = (p) => plotsD / 2 - plotD / 2 - p * (plotD + PLOT_GAP);
  const top = theme.view === 'water' ? 0.16 : TOP;

  const pile = createGroup();
  base(pieces, palette, theme, { x: left + pileW / 2, z: 0, width: pileW + 0.3, depth: pileD + 0.3, tile: palette.frame, tone: 0.8 });

  const plots = Array.from({ length: count }, (_, p) => {
    const group = createGroup();
    base(pieces, palette, theme, { x: plotLeft + plotW / 2, z: plotZ(p), width: plotW, depth: plotD, group, tile: palette.soil, tone: p % 2 ? 0.8 : 1 });
    return group;
  });

  const items = Array.from({ length: n }, (_, i) => {
    const group = createGroup();
    // Dealt one to each place in turn; the stock empties from its far end.
    const plot = i % count;
    const slot = Math.floor(i / count);
    const at = n - 1 - i;
    const x = left + PILE_PITCH / 2 + (at % pileWide) * PILE_PITCH;
    const z = -pileD / 2 + PILE_PITCH / 2 + Math.floor(at / pileWide) * PILE_PITCH;
    theme.item({ pieces, group, born: 0.15 + (i / n) * 0.4, x, y: top, z, i: plot }, palette);
    const to = {
      x: plotLeft + 0.1 + SLOT.x * ((slot % line) + 0.5),
      z: plotZ(plot) - plotD / 2 + SLOT.z * (Math.floor(slot / line) + 0.5),
    };
    return { group, plot, slot, delta: [to.x - x, 0, to.z - z] };
  });

  const reach = depth / 2;
  return {
    add: pieces,
    pieces: pieces.list,
    groups: [pile, ...plots, ...items.map((item) => item.group)],
    pile,
    plots,
    items,
    per,
    view: theme.view,
    use: theme.use,
    box: { x0: left, x1: left + width, y0: 0, y1: 0.9, z0: -reach, z1: reach },
    ground: theme.view === 'water' ? null : { x0: left - 0.5, x1: left + width + 0.2, z0: -reach - 0.5, z1: reach + 0.5 },
    signSize: Math.min(1, (plotD + PLOT_GAP) * 0.72),
    plotSign: (p) => [plotLeft + plotW + 0.78, 0.6, plotZ(p)],
    hop: [0, 0.55, 0],
  };
}
