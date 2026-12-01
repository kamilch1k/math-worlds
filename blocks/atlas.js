import * as THREE from 'three';
import { rng } from './random.js';

// 16x16 pixel tiles, each drawn in a 32px cell padded with its own wrap so mipmaps do not bleed.
const TILE = 16;
const CELL = 32;
const PAD = (CELL - TILE) / 2;
const COLS = 8;
const ROWS = 4;
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;

const PAL = {
  grass: ['#5fb13c', '#6abf44', '#55a535', '#73c84c'],
  grassLight: ['#8fdc5e', '#9be66a'],
  grassDark: ['#478f2c', '#3f8228'],
  dirt: ['#8b5a34', '#7c4e2c', '#986640', '#6e4426'],
  stone: ['#8f9095', '#82838a', '#9c9ca2', '#76777e'],
  stoneDark: ['#5f6067', '#66676e'],
  sand: ['#f2dca2', '#ead08e', '#f7e5b4', '#e4c784'],
  sandDark: ['#d4b574', '#cdae6c'],
  bark: ['#6e4a2a', '#5d3d22', '#7d5733'],
  wood: ['#d9b27a', '#c49a62'],
  leaves: ['#3f9a3c', '#4aa845', '#368a34', '#55b44c'],
  leafLight: ['#76cf5e', '#6cc456'],
  leafDark: ['#2a6f2c', '#2f7a30'],
  planks: ['#c98f52', '#bb8246', '#d69c5e'],
  roof: ['#3f86a8', '#367897', '#4994b6'],
  brick: ['#b4503a', '#a54632', '#c25d44'],
  stoneBrick: ['#a3a4aa', '#95969d', '#adaeb4'],
  gold: ['#ffd447', '#f6c22e', '#ffe070'],
  gravel: ['#b0a28a', '#a1937b', '#bfb29b', '#93856e'],
  gems: ['#4fe6ff', '#ff6ad5', '#ffe14d', '#7cff7a'],
  crystal: ['#5fd3f5', '#4cc4ec', '#74def9'],
  amethyst: ['#a874ea', '#9a63e0', '#b585f0'],
  emerald: ['#46cf63', '#3bc057', '#55db70'],
  snow: ['#e3ebf4', '#dae4ef', '#eaf0f7'],
  snowDark: ['#c6d5e6', '#cfdcea'],
  ice: ['#9fd8f6', '#91cff2', '#acdff8'],
  clay: ['#f08a3c', '#e57f33', '#f5964a'],
};

// The '?' on the mystery block, 6 x 8 pixels.
const QUESTION = [
  '.####.',
  '##..##',
  '....##',
  '...##.',
  '..##..',
  '..##..',
  '......',
  '..##..',
];
const QUESTION_AT = { x: 5, y: 4 };

function cracks(p, count) {
  for (let i = 0; i < count; i++) {
    let x = p.int(16);
    let y = p.int(16);
    for (let s = 0; s < 4; s++) {
      p.set(x, y, p.pick(PAL.stoneDark));
      x += p.int(3) - 1;
      y += 1;
    }
  }
}

function pane(p, x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const top = (y - y0) / (y1 - y0) < 0.5;
      const shine = x - x0 + (y - y0) === 2;
      p.set(x, y, shine ? '#ffffff' : top ? '#c4ecff' : '#93cdf0');
      p.glow(x, y, top ? '#ffe7a8' : '#ffbf5a');
    }
  }
}

function door(p, upper) {
  p.each((x, y) => {
    const frame = x === 0 || x === 15 || (upper ? y === 0 : y === 15);
    const seam = x % 4 === 0;
    p.set(x, y, frame ? '#5a3820' : seam ? '#6e4527' : (x >> 2) % 2 ? '#9a6236' : '#8c5830');
  });
  if (upper) {
    pane(p, 3, 3, 6, 7);
    pane(p, 9, 3, 12, 7);
  } else {
    p.set(12, 5, '#ffe070');
    p.set(12, 6, '#d6a12a');
  }
}

function gemCluster(p, color) {
  const x = 2 + p.int(11);
  const y = 2 + p.int(11);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) {
    if (p.r() < 0.8) p.lit(x + dx, y + dy, color);
  }
  p.lit(x, y, '#ffffff');
}

// A shiny block: light top-left rim, dark bottom-right rim and a glint (gold and the gem blocks).
function polished(p, tones, light, dark, shine) {
  p.fill(tones);
  p.each((x, y) => {
    if (x === 15 || y === 15) p.set(x, y, dark);
    else if (x === 0 || y === 0) p.set(x, y, light);
  });
  for (let i = 0; i < 4; i++) p.set(3 + i, 3, shine);
  p.set(3, 4, shine);
}

// Gem blocks differ in pattern as well as colour: a diamond, a framed square or diagonal facets.
function facets(p, inside, colour) {
  p.each((x, y) => {
    if (x > 0 && x < 15 && y > 0 && y < 15 && inside(x, y)) p.set(x, y, colour);
  });
}

// White '?' with a dark outline one pixel wide all round.
function questionMark(p) {
  const pixels = QUESTION.flatMap((row, dy) => [...row].flatMap((c, dx) => (c === '#' ? [[QUESTION_AT.x + dx, QUESTION_AT.y + dy]] : [])));
  for (const [x, y] of pixels) {
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) p.set(x + ox, y + oy, '#3b1a6e');
  }
  for (const [x, y] of pixels) p.set(x, y, '#ffffff');
}

const PAINTERS = {
  grassTop(p) {
    p.fill(PAL.grass);
    p.speckle(PAL.grassLight, 14);
    p.speckle(PAL.grassDark, 12);
  },
  grassSide(p) {
    p.fill(PAL.dirt);
    p.speckle(PAL.stoneDark, 4);
    for (let x = 0; x < 16; x++) {
      const depth = 3 + p.int(3);
      for (let y = 0; y < depth; y++) p.set(x, y, p.pick(PAL.grass));
      if (p.r() < 0.5) p.set(x, depth, p.pick(PAL.grassDark));
    }
  },
  dirt(p) {
    p.fill(PAL.dirt);
    p.speckle(PAL.stoneDark, 6);
  },
  stone(p) {
    p.fill(PAL.stone);
    cracks(p, 4);
  },
  sand(p) {
    p.fill(PAL.sand);
    p.speckle(PAL.sandDark, 12);
  },
  logSide(p) {
    p.each((x, y) => p.set(x, y, p.r() < 0.12 ? PAL.bark[1] : PAL.bark[[0, 2, 0, 1][x % 4]]));
  },
  logTop(p) {
    p.each((x, y) => {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      p.set(x, y, d > 6.5 ? p.pick(PAL.bark) : PAL.wood[Math.floor(d) % 2]);
    });
  },
  leaves(p) {
    p.fill(PAL.leaves);
    p.speckle(PAL.leafLight, 20);
    p.speckle(PAL.leafDark, 16);
  },
  planks(p) {
    for (let row = 0; row < 4; row++) {
      const tone = p.pick(PAL.planks);
      const seam = (row * 7 + 3) % 16;
      for (let y = row * 4; y < row * 4 + 4; y++) {
        for (let x = 0; x < 16; x++) {
          const edge = y % 4 === 3 || x === seam;
          p.set(x, y, edge ? '#7d5130' : p.r() < 0.1 ? '#b37840' : tone);
        }
      }
    }
  },
  cobble(p) {
    const seeds = Array.from({ length: 9 }, () => [p.r() * 16, p.r() * 16, p.pick(PAL.stone)]);
    p.each((x, y) => {
      let nearest = 99;
      let second = 99;
      let tone = PAL.stone[0];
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
      p.set(x, y, second - nearest < 1.1 ? '#5a5b61' : tone);
    });
  },
  glass(p) {
    p.each((x, y) => p.set(x, y, y < 2 ? '#a06a3c' : '#8a5a32'));
    pane(p, 2, 2, 6, 6);
    pane(p, 9, 2, 13, 6);
    pane(p, 2, 9, 6, 13);
    pane(p, 9, 9, 13, 13);
  },
  // Overlapping slate shingles: light top edge, dark gap below, rounded corners.
  roof(p) {
    p.each((x, y) => {
      const row = y >> 2;
      const sx = (x + (row % 2) * 2) & 15;
      const inRow = y % 4;
      const corner = inRow === 3 && (sx % 4 === 0 || sx % 4 === 3);
      const base = PAL.roof[((sx >> 2) + row) % 3];
      p.set(x, y, inRow === 3 && !corner ? '#24526a' : corner ? '#2c5f7a' : inRow === 0 ? '#6fb3d2' : base);
    });
  },
  brick(p) {
    p.each((x, y) => {
      const row = y >> 2;
      const bx = x + (row % 2) * 4;
      const mortar = y % 4 === 3 || bx % 8 === 7;
      p.set(x, y, mortar ? '#d8c6aa' : PAL.brick[((bx >> 3) + row) % 3]);
    });
  },
  stoneBrick(p) {
    p.each((x, y) => {
      const row = y >> 3;
      const bx = x + (row % 2) * 4;
      const mortar = y % 8 === 7 || bx % 8 === 7;
      p.set(x, y, mortar ? '#64656c' : y % 8 === 0 ? '#c0c1c6' : PAL.stoneBrick[((bx >> 3) + row) % 3]);
    });
  },
  ore(p) {
    PAINTERS.stone(p);
    PAL.gems.forEach((color) => gemCluster(p, color));
  },
  lantern(p) {
    p.each((x, y) => {
      const cap = y < 3 || y > 13;
      const bar = x < 3 || x > 12;
      if (cap || bar) {
        p.set(x, y, cap ? '#4a403a' : '#2e2926');
        return;
      }
      const d = Math.hypot(x - 7.5, y - 8.5) / 6;
      p.lit(x, y, d < 0.35 ? '#fff6c8' : d < 0.75 ? '#ffd36b' : '#ff9a3c');
    });
  },
  doorLow(p) {
    door(p, false);
  },
  doorHigh(p) {
    door(p, true);
  },
  gold(p) {
    polished(p, PAL.gold, '#fff1a8', '#c98f1c', '#fffbe0');
  },
  gravel(p) {
    p.fill(PAL.gravel);
    p.speckle(PAL.stoneDark, 6);
  },
  crystal(p) {
    polished(p, PAL.crystal, '#d4f6ff', '#1f86b8', '#ffffff');
    facets(p, (x, y) => Math.abs(x - 7.5) + Math.abs(y - 7.5) === 6, '#2a9fd0');
  },
  emerald(p) {
    polished(p, PAL.emerald, '#c4f7c9', '#1f8a3a', '#f2fff0');
    facets(p, (x, y) => Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) === 4.5, '#2aa548');
  },
  amethyst(p) {
    polished(p, PAL.amethyst, '#ead8ff', '#5a2d99', '#ffffff');
    facets(p, (x, y) => (x + y) % 6 === 0, '#8a52d4');
  },
  question(p) {
    PAINTERS.amethyst(p);
    questionMark(p);
  },
  snow(p) {
    polished(p, PAL.snow, '#ffffff', '#a9bdd6', '#ffffff');
    p.speckle(PAL.snowDark, 14);
  },
  // The scale pictures' blocks: ice below zero, warm clay above, gold set in stone at zero, and glass.
  ice(p) {
    polished(p, PAL.ice, '#e4f6ff', '#5fa8d8', '#ffffff');
    for (const [x0, y0] of [[2, 9], [8, 3], [10, 11]]) {
      for (let s = 0; s < 4; s++) p.set(x0 + s, y0 - s, '#e8f8ff');
    }
  },
  clay(p) {
    p.fill(PAL.clay);
    p.each((x, y) => {
      if (y % 5 === 4) p.set(x, y, '#c9642a');
      else if (x === 0 || x === 15 || y === 0 || y === 15) p.set(x, y, '#d06d2c');
    });
  },
  // A gold plate set in a stone frame, so zero stands out from both neighbours.
  zeroStone(p) {
    p.each((x, y) => {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (d > 5.5) p.set(x, y, d === 7.5 ? '#5f6067' : p.pick(PAL.stoneBrick));
      else if (d === 5.5) p.set(x, y, '#4a4b52');
      else if (x + y < 9) p.set(x, y, '#ffe070');
      else if (x + y > 21) p.set(x, y, '#d6a12a');
      else p.set(x, y, p.pick(PAL.gold));
    });
    for (let i = 0; i < 3; i++) p.set(4 + i, 4, '#fffbe0');
  },
  glassPane(p) {
    p.each((x, y) => {
      const rim = x === 0 || y === 0 || x === 15 || y === 15;
      const shine = (x + y === 6 || x + y === 8) && x > 1 && y > 1;
      p.set(x, y, rim ? 'rgba(236, 250, 255, 0.95)' : shine ? 'rgba(255, 255, 255, 0.7)' : 'rgba(200, 236, 255, 0.12)');
    });
  },
};

export const TILES = Object.fromEntries(Object.keys(PAINTERS).map((name, i) => [name, i]));

// GLSL: maps a tile id and a 0..1 face uv (v pointing up) into the atlas.
export const ATLAS_GLSL = `
vec2 atlasUv(float id, vec2 faceUv) {
  float i = floor(id + 0.5);
  vec2 cell = vec2(mod(i, ${COLS}.0), floor(i / ${COLS}.0));
  return (cell * ${CELL}.0 + ${PAD}.0 + vec2(faceUv.x, 1.0 - faceUv.y) * ${TILE}.0) / vec2(${WIDTH}.0, ${HEIGHT}.0);
}`;

// [u0, vTop, u1, vBottom] of a tile; textures are not flipped, so v grows downwards.
export function tileRect(id) {
  const x = (id % COLS) * CELL + PAD;
  const y = Math.floor(id / COLS) * CELL + PAD;
  return [x / WIDTH, y / HEIGHT, (x + TILE) / WIDTH, (y + TILE) / HEIGHT];
}

function canvas(width, height) {
  const node = document.createElement('canvas');
  node.width = width;
  node.height = height;
  return node;
}

function makePen(ctx, glowCtx, random) {
  const pen = {
    r: random,
    int: (n) => Math.floor(random() * n),
    pick: (list) => list[Math.floor(random() * list.length)],
    set(x, y, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x & 15, y & 15, 1, 1);
    },
    glow(x, y, color) {
      glowCtx.fillStyle = color;
      glowCtx.fillRect(x & 15, y & 15, 1, 1);
    },
    lit(x, y, color) {
      pen.set(x, y, color);
      pen.glow(x, y, color);
    },
    each(fn) {
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) fn(x, y);
    },
    fill(list) {
      pen.each((x, y) => pen.set(x, y, pen.pick(list)));
    },
    speckle(list, count) {
      for (let i = 0; i < count; i++) pen.set(pen.int(16), pen.int(16), pen.pick(list));
    },
  };
  return pen;
}

function blit(ctx, source, id) {
  const x = (id % COLS) * CELL;
  const y = Math.floor(id / COLS) * CELL;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, CELL, CELL);
  ctx.clip();
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) ctx.drawImage(source, x + PAD + dx * TILE, y + PAD + dy * TILE);
  }
  ctx.restore();
}

export function pixelTexture(source) {
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

let textures = null;
const tileTextures = new Map();

// The colour atlas and its glow twin (black except ore, lantern and window pixels).
export function atlasTextures() {
  if (textures) return textures;
  const color = canvas(WIDTH, HEIGHT);
  const glow = canvas(WIDTH, HEIGHT);
  const colorCtx = color.getContext('2d');
  const glowCtx = glow.getContext('2d');
  glowCtx.fillStyle = '#000';
  glowCtx.fillRect(0, 0, WIDTH, HEIGHT);
  const tile = canvas(TILE, TILE);
  const tileGlow = canvas(TILE, TILE);
  const tileCtx = tile.getContext('2d');
  const tileGlowCtx = tileGlow.getContext('2d');
  Object.values(PAINTERS).forEach((paint, id) => {
    tileGlowCtx.fillStyle = '#000';
    tileGlowCtx.fillRect(0, 0, TILE, TILE);
    tileCtx.clearRect(0, 0, TILE, TILE);
    paint(makePen(tileCtx, tileGlowCtx, rng(id * 7919 + 13)));
    blit(colorCtx, tile, id);
    blit(glowCtx, tileGlow, id);
  });
  textures = { map: pixelTexture(color), glowMap: pixelTexture(glow) };
  return textures;
}

// One tile as its own repeating texture, cut from the atlas once; v points up like plain geometry uvs.
export function tileTexture(name) {
  if (!tileTextures.has(name)) {
    const id = TILES[name];
    const source = canvas(TILE, TILE);
    source.getContext('2d').drawImage(atlasTextures().map.image, (id % COLS) * CELL + PAD, Math.floor(id / COLS) * CELL + PAD, TILE, TILE, 0, 0, TILE, TILE);
    const texture = pixelTexture(source);
    texture.flipY = true;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    tileTextures.set(name, texture);
  }
  return tileTextures.get(name);
}

// A unit cube whose faces show atlas tiles: side for the walls, top and bottom for the caps.
export function blockGeometry(side, top = side, bottom = top) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const uv = geometry.attributes.uv;
  const faceTiles = [side, side, top, bottom, side, side];
  for (let i = 0; i < uv.count; i++) {
    const [u0, v0, u1, v1] = tileRect(TILES[faceTiles[Math.floor(i / 4)]]);
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + (1 - uv.getY(i)) * (v1 - v0));
  }
  return geometry;
}
