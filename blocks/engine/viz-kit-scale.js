import * as THREE from 'three';

// Cube Isle bodies for the number line, the coordinate axes and the thermometer (core/CONTRACTS.md v4):
// ice below zero, warm blocks above, gold set in stone at zero, and a column of glass blocks.
const CELL = 0.92;
const SLAB = 0.34;
// The origin block stands a little prouder than the axis slabs, like a marker stone on the map.
const ORIGIN_DEPTH = 0.5;
const signBlocks = (viz) => ({
  line: { '-1': ['ice', 'snow', 'ice'], 0: ['zeroStone'], 1: [viz.positive] },
  axis: { '-1': ['ice'], 1: [viz.warm] },
});
const CARD = { depth: 0.3, front: -0.5, tile: 1.6 };
const FRAME = { width: 0.32, depth: 0.42 };
const CAP = { width: 1.12, height: 0.38 };
// Column blocks are about this tall; the count rounds so whole blocks fill the tube.
const COLUMN_BLOCK = 0.9;
const BULB_FILL = 0.95;

const glassGeometry = new THREE.BoxGeometry(1, 1, 1);

// A box whose faces repeat a tile every `tile` units (tileTexture repeats).
function tiledBox(width, height, depth, tile) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / tile, (uv.getY(i) * height) / tile);
  return geometry;
}

function boxAt(geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

// A frame around the card, centred on its edges so it never covers the scale.
function frame(board, z, material) {
  const width = board.maxX - board.minX + FRAME.width;
  const height = board.maxY - board.minY + FRAME.width;
  const midX = (board.minX + board.maxX) / 2;
  const midY = (board.minY + board.maxY) / 2;
  const across = tiledBox(width, FRAME.width, FRAME.depth, FRAME.width);
  const up = tiledBox(FRAME.width, height - 2 * FRAME.width, FRAME.depth, FRAME.width);
  return [
    boxAt(across, material, midX, board.maxY, z),
    boxAt(across, material, midX, board.minY, z),
    boxAt(up, material, board.minX, midY, z),
    boxAt(up, material, board.maxX, midY, z),
  ];
}

/** The scale-picture hooks of Cube Isle's vizKit. */
export function createScaleHooks(atlas, viz) {
  const atlasMaterial = new THREE.MeshStandardMaterial({ map: atlas.map, roughness: 0.8 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    map: atlas.tileTexture('glassPane'), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.1,
  });
  const cardMaterial = new THREE.MeshStandardMaterial({ map: atlas.tileTexture(viz.card), roughness: 0.9 });
  const frameMaterial = new THREE.MeshStandardMaterial({ map: atlas.tileTexture(viz.frame), roughness: 0.85 });
  const SIGNS = signBlocks(viz);
  const blocks = new Map();
  const bodies = new Map();

  // One atlas block (side, top, bottom tiles) of the given size, built once per kind.
  function block(tiles, width, height, depth) {
    const key = `${tiles.join('/')}:${width}:${height}:${depth}`;
    if (!blocks.has(key)) blocks.set(key, atlas.blockGeometry(...tiles).scale(width, height, depth));
    return new THREE.Mesh(blocks.get(key), atlasMaterial);
  }

  function buildThermometer({ top, bulbY, tubeRadius, bulbRadius, board }) {
    const body = new THREE.Group();
    const cardZ = CARD.front - CARD.depth / 2;
    const card = tiledBox(board.maxX - board.minX, board.maxY - board.minY, CARD.depth, CARD.tile);
    body.add(boxAt(card, cardMaterial, (board.minX + board.maxX) / 2, (board.minY + board.maxY) / 2, cardZ), ...frame(board, cardZ, frameMaterial));
    const bulbSide = 2 * bulbRadius * BULB_FILL;
    const bulb = boxAt(glassGeometry, glassMaterial, 0, bulbY, 0);
    bulb.scale.setScalar(bulbSide);
    const bottom = bulbY + bulbSide / 2;
    const count = Math.max(1, Math.round((top - bottom) / COLUMN_BLOCK));
    const height = (top - bottom) / count;
    for (let i = 0; i < count; i++) {
      const glass = boxAt(glassGeometry, glassMaterial, 0, bottom + height * (i + 0.5), 0);
      glass.scale.set(2 * tubeRadius, height, 2 * tubeRadius);
      body.add(glass);
    }
    const cap = block([viz.cap], CAP.width, CAP.height, CAP.width);
    cap.position.y = top + CAP.height / 2;
    body.add(bulb, cap);
    return body;
  }

  return {
    lineCell(n, sign) {
      return block(SIGNS.line[sign], CELL, CELL, CELL);
    },
    axisCell(axis, sign) {
      return block(SIGNS.axis[sign] ?? SIGNS.line[0], CELL, CELL, SLAB);
    },
    origin() {
      return block(SIGNS.line[0], CELL, CELL, ORIGIN_DEPTH);
    },
    // Built once per size (the scale is always the same height) and copied; copies share geometry.
    thermometer(size) {
      const key = JSON.stringify(size);
      if (!bodies.has(key)) bodies.set(key, buildThermometer(size));
      return bodies.get(key).clone();
    },
  };
}
