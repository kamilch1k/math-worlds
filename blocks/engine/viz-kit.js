import * as THREE from 'three';
import { STEP, TEN } from '../../core/viz/group-layout.js';
import { sliceMesh, createKidMarker } from './viz-kit-shapes.js';
import { createScaleHooks } from './viz-kit-scale.js';

// Each tint is its own block from the island's atlas: gold, crystal, amethyst, emerald, and snow for empty.
const BLOCKS = {
  a: 'gold',
  b: 'crystal',
  x: 'amethyst',
  good: 'emerald',
  dim: 'snow',
};
// Colours for arcs and labels, a shade deeper than the blocks so they read on the pale backdrop.
const TINTS = {
  a: '#f0a81c',
  b: '#27aee0',
  x: '#9a5ae6',
  good: '#36b64e',
  dim: '#dfe6ee',
};
const UNIT_SIZE = 0.82;
const BOX_SIZE = 1.15;
// Blocks lean back a little so their tops show, like blocks on the island.
const TILT = 0.35;
const ROD_BAR = { height: 0.22, depth: 0.4 };
const TILE = { size: 0.92, depth: 0.2 };

const unitGeometry = new THREE.BoxGeometry(UNIT_SIZE, UNIT_SIZE, UNIT_SIZE);
const boxGeometry = new THREE.BoxGeometry(BOX_SIZE, BOX_SIZE, BOX_SIZE);
const rodBarGeometry = new THREE.BoxGeometry(TEN * STEP - STEP + UNIT_SIZE, ROD_BAR.height, ROD_BAR.depth);
const tileGeometry = new THREE.BoxGeometry(TILE.size, TILE.size, TILE.depth);

// Materials of the balance scales and the backdrop plate, from the biome's viz colours.
function roleMaterialsOf({ beam, pan, stand, plate }) {
  return {
    beam: new THREE.MeshStandardMaterial({ color: beam, roughness: 0.8 }),
    pan: new THREE.MeshStandardMaterial({ color: pan, roughness: 0.85 }),
    stand: new THREE.MeshStandardMaterial({ color: stand, roughness: 0.85 }),
    plate: new THREE.MeshBasicMaterial({ color: plate, transparent: true, opacity: 0.86 }),
  };
}

// A kit piece leaning back by TILT inside a holder, since core places and moves the holder.
function leaning(...parts) {
  const holder = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.x = TILT;
  body.add(...parts);
  holder.add(body);
  return holder;
}

/**
 * Cube Isle's pieces for the 3D problem pictures (see core/CONTRACTS.md), themed by biome.viz:
 * the floor tile, the scale picture blocks and the scale colours; the walker wears the hero's clothes.
 */
export function createVizKit(atlas, viz, heroColors) {
  const blockMaterials = new Map();
  function blockMaterial(name) {
    if (!blockMaterials.has(name)) blockMaterials.set(name, new THREE.MeshStandardMaterial({ map: atlas.tileTexture(name), roughness: 0.7 }));
    return blockMaterials.get(name);
  }
  const tintMaterial = (tint) => blockMaterial(BLOCKS[tint] ?? BLOCKS.a);
  // The grid floor (empty area cells, the coordinate map) is the island's ground, lit up a little
  // so the axes and numbers on it stay easy to read.
  const floorTexture = atlas.tileTexture(viz.floor);
  const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, emissive: '#ffffff', emissiveMap: floorTexture, emissiveIntensity: viz.floorGlow, roughness: 0.9 });
  const roleMaterials = roleMaterialsOf(viz.roles);

  return {
    tints: TINTS,
    unit(tint) {
      return leaning(new THREE.Mesh(unitGeometry, tintMaterial(tint)));
    },
    // Ten blocks threaded on a log, spaced like loose units so a broken rod lines up with them.
    ten(tint) {
      const blocks = [];
      for (let i = 0; i < TEN; i++) {
        const block = new THREE.Mesh(unitGeometry, tintMaterial(tint));
        block.position.x = (i - (TEN - 1) / 2) * STEP;
        blocks.push(block);
      }
      return leaning(...blocks, new THREE.Mesh(rodBarGeometry, roleMaterials.beam));
    },
    slice(i, d, tint, shape) {
      return sliceMesh(i, d, shape, tintMaterial(tint));
    },
    mystery() {
      const side = blockMaterial('question');
      const cap = blockMaterial(BLOCKS.x);
      return leaning(new THREE.Mesh(boxGeometry, [side, side, cap, cap, side, side]));
    },
    tile(tint) {
      return new THREE.Mesh(tileGeometry, tint === 'dim' ? floorMaterial : tintMaterial(tint));
    },
    marker: createKidMarker(heroColors),
    material(role) {
      return roleMaterials[role];
    },
    ...createScaleHooks(atlas, viz),
  };
}
