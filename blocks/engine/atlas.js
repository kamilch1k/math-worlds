import * as THREE from 'three';
import { rng } from './random.js';

// 16x16 pixel tiles, each drawn in a 32px cell padded with its own wrap so mipmaps do not bleed.
const TILE = 16;
const CELL = 32;
const PAD = (CELL - TILE) / 2;
const COLS = 8;

function canvas(width, height) {
  const node = document.createElement('canvas');
  node.width = width;
  node.height = height;
  return node;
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

// What a tile painter draws with: set() colours a pixel, glow() makes it emit light, lit() does both.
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

// Each tile gets its own seed from its name, so adding a tile never repaints the others.
const seedOf = (name) => [...name].reduce((seed, c) => (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0, 17);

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

function paintAtlas(painters, width, height) {
  const color = canvas(width, height);
  const glow = canvas(width, height);
  const colorCtx = color.getContext('2d');
  const glowCtx = glow.getContext('2d');
  glowCtx.fillStyle = '#000';
  glowCtx.fillRect(0, 0, width, height);
  const tile = canvas(TILE, TILE);
  const tileGlow = canvas(TILE, TILE);
  const tileCtx = tile.getContext('2d');
  const tileGlowCtx = tileGlow.getContext('2d');
  Object.entries(painters).forEach(([name, paint], id) => {
    tileGlowCtx.fillStyle = '#000';
    tileGlowCtx.fillRect(0, 0, TILE, TILE);
    tileCtx.clearRect(0, 0, TILE, TILE);
    paint(makePen(tileCtx, tileGlowCtx, rng(seedOf(name))));
    blit(colorCtx, tile, id);
    blit(glowCtx, tileGlow, id);
  });
  return { color, glow };
}

/**
 * The texture atlas of one island, painted from { tileName: painter(pen) }.
 * map / glowMap are the colour atlas and its emissive twin (black except lit pixels).
 */
export function createAtlas(painters) {
  const names = Object.keys(painters);
  const width = COLS * CELL;
  const height = Math.ceil(names.length / COLS) * CELL;
  const { color, glow } = paintAtlas(painters, width, height);
  const map = pixelTexture(color);
  const tileTextures = new Map();

  function id(name) {
    const index = names.indexOf(name);
    if (index < 0) throw new Error(`Unknown tile '${name}'`);
    return index;
  }

  // [u0, vTop, u1, vBottom] of a tile; textures are not flipped, so v grows downwards.
  function tileRect(name) {
    const index = id(name);
    const x = (index % COLS) * CELL + PAD;
    const y = Math.floor(index / COLS) * CELL + PAD;
    return [x / width, y / height, (x + TILE) / width, (y + TILE) / height];
  }

  return {
    map,
    glowMap: pixelTexture(glow),
    id,
    tileRect,
    // GLSL: maps a tile id and a 0..1 face uv (v pointing up) into the atlas.
    glsl: `
vec2 atlasUv(float id, vec2 faceUv) {
  float i = floor(id + 0.5);
  vec2 cell = vec2(mod(i, ${COLS}.0), floor(i / ${COLS}.0));
  return (cell * ${CELL}.0 + ${PAD}.0 + vec2(faceUv.x, 1.0 - faceUv.y) * ${TILE}.0) / vec2(${width}.0, ${height}.0);
}`,
    // One tile as its own repeating texture, cut from the atlas once; v points up like plain geometry uvs.
    tileTexture(name) {
      if (!tileTextures.has(name)) {
        const index = id(name);
        const source = canvas(TILE, TILE);
        source.getContext('2d').drawImage(color, (index % COLS) * CELL + PAD, Math.floor(index / COLS) * CELL + PAD, TILE, TILE, 0, 0, TILE, TILE);
        const texture = pixelTexture(source);
        texture.flipY = true;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        tileTextures.set(name, texture);
      }
      return tileTextures.get(name);
    },
    // A unit cube whose faces show atlas tiles (use with `map`): side for the walls, top and bottom for the caps.
    blockGeometry(side, top = side, bottom = top) {
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const uv = geometry.attributes.uv;
      const faceTiles = [side, side, top, bottom, side, side];
      for (let i = 0; i < uv.count; i++) {
        const [u0, v0, u1, v1] = tileRect(faceTiles[Math.floor(i / 4)]);
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + (1 - uv.getY(i)) * (v1 - v0));
      }
      return geometry;
    },
  };
}
