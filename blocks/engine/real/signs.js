import * as THREE from 'three';
import { patchShader } from '../materials.js';

const COLS = 4;
const ROWS = 8;
const CELL_W = 192;
const CELL_H = 96;
const FONT = '900 66px Rubik, "Arial Rounded MT Bold", system-ui, sans-serif';
const EDGE = 8;
const STYLES = {
  row: { board: '#fff6df', edge: '#8a5a32', ink: '#2e1a06' },
  total: { board: '#ffd447', edge: '#8a4e12', ink: '#2e1a06' },
  side: { board: '#f0cf94', edge: '#6e4526', ink: '#2e1a06' },
  ask: { board: '#7b52e0', edge: '#ffffff', ink: '#ffffff' },
};

const matrix = new THREE.Matrix4();
const scale = new THREE.Vector3();

function drawBoard(ctx, x, y, text, { board, edge, ink }) {
  ctx.clearRect(x, y, CELL_W, CELL_H);
  ctx.font = FONT;
  const width = Math.min(CELL_W - 4, Math.max(CELL_H - 4, ctx.measureText(text).width + 44));
  const left = x + (CELL_W - width) / 2;
  ctx.fillStyle = edge;
  ctx.fillRect(left, y + 2, width, CELL_H - 4);
  ctx.fillStyle = board;
  ctx.fillRect(left + EDGE, y + 2 + EDGE, width - 2 * EDGE, CELL_H - 4 - 2 * EDGE);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + CELL_W / 2, y + CELL_H / 2 + 4);
}

/**
 * Little number boards standing in the world, all in one draw that turns them to the camera.
 * Each frame: begin(), put() every board, end(). One height unit of a board is two units wide.
 */
export function createSigns() {
  const max = COLS * ROWS;
  const canvas = document.createElement('canvas');
  canvas.width = COLS * CELL_W;
  canvas.height = ROWS * CELL_H;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const geometry = new THREE.PlaneGeometry(CELL_W / CELL_H, 1);
  const cells = new Float32Array(max * 2);
  for (let i = 0; i < max; i++) cells.set([i % COLS, ROWS - 1 - Math.floor(i / COLS)], i * 2);
  geometry.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
  // A little grey so the white boards stay under the bloom threshold.
  const material = new THREE.MeshBasicMaterial({ map, color: 0xdddddd, transparent: true, depthTest: false, depthWrite: false, fog: false });
  patchShader(material, 'real-signs', {
    vertexHead: 'attribute vec2 aCell;',
    vertex: { uv_vertex: `vMapUv = (uv + aCell) / vec2(${COLS}.0, ${ROWS}.0);` },
  });
  const mesh = new THREE.InstancedMesh(geometry, material, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  mesh.count = 0;

  const drawn = new Array(max).fill('');
  let used = 0;

  return {
    mesh,
    begin() {
      used = 0;
    },
    put(position, quaternion, height, text, style) {
      if (used >= max) return;
      const key = `${style}:${text}`;
      if (drawn[used] !== key) {
        drawn[used] = key;
        drawBoard(ctx, (used % COLS) * CELL_W, Math.floor(used / COLS) * CELL_H, text, STYLES[style]);
        map.needsUpdate = true;
      }
      mesh.setMatrixAt(used, matrix.compose(position, quaternion, scale.set(height, height, height)));
      used++;
    },
    end() {
      mesh.count = used;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
