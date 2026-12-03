// Tile painter factories: each returns a painter(pen) for the atlas. Palettes are arrays of CSS colours.

/** Random tones with optional speckle layers [[tones, count], …]. */
export const speckled = (tones, layers = []) => (p) => {
  p.fill(tones);
  for (const [colors, count] of layers) p.speckle(colors, count);
};

/** The side of a covered soil block: `top` hanging 3–5 pixels over `soil`. */
export const coveredSide = (soil, top, fringe, flecks = []) => (p) => {
  p.fill(soil);
  if (flecks.length) p.speckle(flecks, 4);
  for (let x = 0; x < 16; x++) {
    const depth = 3 + p.int(3);
    for (let y = 0; y < depth; y++) p.set(x, y, p.pick(top));
    if (p.r() < 0.5) p.set(x, depth, p.pick(fringe));
  }
};

/** Rock with a few jagged cracks. */
export const cracked = (tones, cracks, count = 4) => (p) => {
  p.fill(tones);
  for (let i = 0; i < count; i++) {
    let x = p.int(16);
    let y = p.int(16);
    for (let s = 0; s < 4; s++) {
      p.set(x, y, p.pick(cracks));
      x += p.int(3) - 1;
      y += 1;
    }
  }
};

/** Rock with glowing seams: glow colours show at full brightness in the dark. */
export const glowCracks = (tones, glows, count = 3) => (p) => {
  p.fill(tones);
  for (let i = 0; i < count; i++) {
    let x = p.int(16);
    let y = p.int(16);
    for (let s = 0; s < 7; s++) {
      p.lit(x, y, p.pick(glows));
      if (p.r() < 0.5) x += p.r() < 0.5 ? -1 : 1;
      else y += 1;
    }
  }
};

/** Bark: vertical stripes of three tones. */
export const bark = (tones) => (p) => {
  p.each((x, y) => p.set(x, y, p.r() < 0.12 ? tones[1] : tones[[0, 2, 0, 1][x % 4] % tones.length]));
};

/** A cut log: bark rim around rings of wood. */
export const rings = (rim, wood) => (p) => {
  p.each((x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    p.set(x, y, d > 6.5 ? p.pick(rim) : wood[Math.floor(d) % wood.length]);
  });
};

export const leafy = (tones, light, dark) => speckled(tones, [[light, 20], [dark, 16]]);

/** Four horizontal boards with a seam in each. */
export const planksOf = (tones, seam, knot) => (p) => {
  for (let row = 0; row < 4; row++) {
    const tone = p.pick(tones);
    const joint = (row * 7 + 3) % 16;
    for (let y = row * 4; y < row * 4 + 4; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = y % 4 === 3 || x === joint;
        p.set(x, y, edge ? seam : p.r() < 0.1 ? knot : tone);
      }
    }
  }
};

/** Round stones with dark gaps. */
export const cobbleOf = (tones, gap) => (p) => {
  const seeds = Array.from({ length: 9 }, () => [p.r() * 16, p.r() * 16, p.pick(tones)]);
  p.each((x, y) => {
    let nearest = 99;
    let second = 99;
    let tone = tones[0];
    for (const [sx, sy, color] of seeds) {
      const dx = Math.min(Math.abs(x - sx), 16 - Math.abs(x - sx));
      const dy = Math.min(Math.abs(y - sy), 16 - Math.abs(y - sy));
      const d = Math.hypot(dx, dy);
      if (d < nearest) {
        second = nearest;
        nearest = d;
        tone = color;
      } else if (d < second) {
        second = d;
      }
    }
    p.set(x, y, second - nearest < 1.1 ? gap : tone);
  });
};

/** Bricks in running bond; height 4 for house bricks, 8 for big stone blocks (shine lights their top row). */
export const bricksOf = (tones, mortar, { height = 4, shine = null } = {}) => (p) => {
  p.each((x, y) => {
    const row = Math.floor(y / height);
    const bx = x + (row % 2) * 4;
    const joint = y % height === height - 1 || bx % 8 === 7;
    const lit = shine && y % height === 0;
    p.set(x, y, joint ? mortar : lit ? shine : tones[((bx >> 3) + row) % tones.length]);
  });
};

/** Overlapping shingles: light top edge, dark gap below, rounded corners. */
export const shinglesOf = (tones, { gap, corner, edge }) => (p) => {
  p.each((x, y) => {
    const row = y >> 2;
    const sx = (x + (row % 2) * 2) & 15;
    const inRow = y % 4;
    const rounded = inRow === 3 && (sx % 4 === 0 || sx % 4 === 3);
    const base = tones[((sx >> 2) + row) % tones.length];
    p.set(x, y, inRow === 3 && !rounded ? gap : rounded ? corner : inRow === 0 ? edge : base);
  });
};

/** A shiny block: light top-left rim, dark bottom-right rim and a glint. */
export const polished = (tones, light, dark, shine = '#ffffff') => (p) => {
  p.fill(tones);
  p.each((x, y) => {
    if (x === 15 || y === 15) p.set(x, y, dark);
    else if (x === 0 || y === 0) p.set(x, y, light);
  });
  for (let i = 0; i < 4; i++) p.set(3 + i, 3, shine);
  p.set(3, 4, shine);
};

/** A pattern drawn inside the rim of another painter: inside(x, y) picks the pixels. */
export const patterned = (base, inside, colour) => (p) => {
  base(p);
  p.each((x, y) => {
    if (x > 0 && x < 15 && y > 0 && y < 15 && inside(x, y)) p.set(x, y, colour);
  });
};

/** Glowing crystal clusters set into another painter's rock. */
export const ore = (base, colors) => (p) => {
  base(p);
  for (const color of colors) {
    const x = 2 + p.int(11);
    const y = 2 + p.int(11);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) {
      if (p.r() < 0.8) p.lit(x + dx, y + dy, color);
    }
    p.lit(x, y, '#ffffff');
  }
};

/** A window pane inside x0..x1, y0..y1 that glows warm at night. */
export function pane(p, x0, y0, x1, y1, glows = ['#ffe7a8', '#ffbf5a']) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const top = (y - y0) / (y1 - y0) < 0.5;
      const shine = x - x0 + (y - y0) === 2;
      p.set(x, y, shine ? '#ffffff' : top ? '#c4ecff' : '#93cdf0');
      p.glow(x, y, top ? glows[0] : glows[1]);
    }
  }
}

/** A four-pane window in a wooden (or any) frame. */
export const windowOf = (frame, frameTop, glows) => (p) => {
  p.each((x, y) => p.set(x, y, y < 2 ? frameTop : frame));
  for (const [x, y] of [[2, 2], [9, 2], [2, 9], [9, 9]]) pane(p, x, y, x + 4, y + 4, glows);
};

/** Half of a two-block door: `upper` gets little windows, the lower one a knob. */
export const doorHalf = (upper, [dark, seam, light, mid]) => (p) => {
  p.each((x, y) => {
    const frame = x === 0 || x === 15 || (upper ? y === 0 : y === 15);
    p.set(x, y, frame ? dark : x % 4 === 0 ? seam : (x >> 2) % 2 ? light : mid);
  });
  if (upper) {
    pane(p, 3, 3, 6, 7);
    pane(p, 9, 3, 12, 7);
  } else {
    p.set(12, 5, '#ffe070');
    p.set(12, 6, '#d6a12a');
  }
};

/** A lantern: dark cage around a glowing core of three colours (centre to edge). */
export const lanternOf = (cap, bar, [core, middle, rim]) => (p) => {
  p.each((x, y) => {
    const isCap = y < 3 || y > 13;
    if (isCap || x < 3 || x > 12) {
      p.set(x, y, isCap ? cap : bar);
      return;
    }
    const d = Math.hypot(x - 7.5, y - 8.5) / 6;
    p.lit(x, y, d < 0.35 ? core : d < 0.75 ? middle : rim);
  });
};
