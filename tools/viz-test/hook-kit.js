// A sample kit for the core v4 body hooks (core/CONTRACTS.md), so viz-test can show them:
// open tools/viz-test/?hooks, or ?hooks=vertical for a standing number line.
import * as THREE from 'three';

const CELL = 0.92;
const SIGN_COLOURS = { '-1': '#bfe3ff', 0: '#ffd23f', 1: '#f1c27d' };
const AXIS_DEPTH = 0.2;
const LINE_DEPTH = 0.6;
const GLASS = { radius: 0.06 };
const CARD = { colour: '#c98b4f', depth: 0.25, z: -0.62 };

const materials = new Map();
function material(colour) {
  if (!materials.has(colour)) materials.set(colour, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7 }));
  return materials.get(colour);
}

const lineGeometry = new THREE.BoxGeometry(CELL, CELL, LINE_DEPTH);
const axisGeometry = new THREE.BoxGeometry(CELL, CELL, AXIS_DEPTH);
const glass = new THREE.MeshStandardMaterial({ color: '#e6fbff', roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false });

function thermometer({ top, bulbY, tubeRadius, bulbRadius, board }) {
  const body = new THREE.Group();
  const card = new THREE.Mesh(new THREE.BoxGeometry(board.maxX - board.minX, board.maxY - board.minY, CARD.depth), material(CARD.colour));
  card.position.set((board.minX + board.maxX) / 2, (board.minY + board.maxY) / 2, CARD.z);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(tubeRadius + GLASS.radius, tubeRadius + GLASS.radius, top - bulbY, 20), glass);
  tube.position.y = (top + bulbY) / 2;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(bulbRadius + GLASS.radius, 24, 16), glass);
  bulb.position.y = bulbY;
  body.add(card, tube, bulb);
  return body;
}

export function hookKit(layout) {
  return {
    lineLayout: layout,
    lineCell: (n, sign) => new THREE.Mesh(lineGeometry, material(SIGN_COLOURS[sign])),
    axisCell: (axis, sign) => new THREE.Mesh(axisGeometry, material(SIGN_COLOURS[sign])),
    origin: () => new THREE.Mesh(axisGeometry, material(SIGN_COLOURS[0])),
    thermometer,
  };
}
