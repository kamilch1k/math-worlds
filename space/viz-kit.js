import * as THREE from 'three';
import { textTexture } from '../core/viz/kit-helpers.js';
import {
  star, constellation, planetSkin, planetCuts, fuelCell, fuelCasing, crate, CRATE_FRONT, deckPanel, miniRocket,
} from './viz-kit-shapes.js';
import { lineCasing, linePad, axisNeon, originNeon, gaugeBody, gaugeGlow, gaugeGlass } from './viz-kit-scales.js';

// Gold and sky-blue stars, a violet cargo crate, mint for "right"; dim is a pale lavender "empty".
const TINTS = {
  a: '#ffb020',
  b: '#38a4ff',
  x: '#9b6bff',
  good: '#2fd38f',
  dim: '#b6aedd',
};
// Filled pieces glow a little in their own colour; empty ones stay flat.
const GLOW = 0.28;
const PLANET_CORE = '#ffd98a';
const MARK = { height: 0.62, outline: '#5626d0', lift: 0.012 };
// A pale station-window panel: the core's numbers and lines are dark ink, so the tray stays light.
const BACKDROP = { colour: '#ddd7fa', opacity: 0.9 };
const ROLE_COLOURS = { beam: '#7d6ad6', stand: '#5b4aa8', pan: '#f6f3ff' };
// Axis cells are darker steel deck panels than the lavender floor, so the axes stand out; the origin
// panel is pale so core's dark 0 reads on it.
const STEEL = '#6d73a8';
const ORIGIN_PANEL = '#f3f0ff';

const tinted = new Map();

function tintMaterial(tint) {
  const key = TINTS[tint] ? tint : 'a';
  if (!tinted.has(key)) {
    const glow = key === 'dim' ? 0 : GLOW;
    tinted.set(key, new THREE.MeshStandardMaterial({
      color: TINTS[key], emissive: TINTS[key], emissiveIntensity: glow, vertexColors: true, roughness: 0.4, metalness: 0.1,
    }));
  }
  return tinted.get(key);
}

const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05 });
// Glowing parts (countdown pads, neon, lava) are unlit, so they keep their colour and bloom.
const glowing = new THREE.MeshBasicMaterial({ vertexColors: true });
const steel = new THREE.MeshStandardMaterial({ color: STEEL, vertexColors: true, roughness: 0.35, metalness: 0.15 });
const originPanel = new THREE.MeshStandardMaterial({ color: ORIGIN_PANEL, vertexColors: true, roughness: 0.4 });
const core = new THREE.MeshStandardMaterial({ color: PLANET_CORE, emissive: PLANET_CORE, emissiveIntensity: GLOW, vertexColors: true, roughness: 0.6 });

const roles = {
  ...Object.fromEntries(Object.entries(ROLE_COLOURS).map(([role, color]) => [role, new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1 })])),
  plate: new THREE.MeshBasicMaterial({ color: BACKDROP.colour, transparent: true, opacity: BACKDROP.opacity }),
  glass: new THREE.MeshStandardMaterial({ color: '#e3f6ff', roughness: 0.1, transparent: true, opacity: 0.4, depthWrite: false }),
};

const markTexture = textTexture('?', '#ffffff', MARK.outline);
const markMaterial = new THREE.MeshBasicMaterial({ map: markTexture, transparent: true, depthWrite: false });
const markGeometry = new THREE.PlaneGeometry((MARK.height * markTexture.image.width) / markTexture.image.height, MARK.height);

function group(...meshes) {
  const result = new THREE.Group();
  result.add(...meshes);
  return result;
}

function planetSlice(i, d, tint) {
  const skin = new THREE.Mesh(planetSkin(i, d), tintMaterial(tint));
  const cuts = planetCuts(i, d);
  if (!cuts) return skin;
  return group(skin, new THREE.Mesh(cuts, tint === 'dim' ? tintMaterial('dim') : core));
}

/**
 * Star Hop pictures: glowing stars, constellations of ten, planet and fuel-gauge fractions, a cargo crate,
 * deck panels, a mini rocket, a countdown ruler, neon axes on steel decks and a planet-temperature gauge.
 */
export const spaceVizKit = {
  tints: TINTS,
  unit(tint) {
    return new THREE.Mesh(star(), tintMaterial(tint));
  },
  ten(tint) {
    return new THREE.Mesh(constellation(), tintMaterial(tint));
  },
  slice(i, d, tint, shape) {
    if (shape !== 'bar') return planetSlice(i, d, tint);
    return group(new THREE.Mesh(fuelCell(i, d), tintMaterial(tint)), new THREE.Mesh(fuelCasing(i, d), paint));
  },
  mystery() {
    const mark = new THREE.Mesh(markGeometry, markMaterial);
    mark.position.z = CRATE_FRONT + MARK.lift;
    return group(new THREE.Mesh(crate(), tintMaterial('x')), mark);
  },
  tile(tint) {
    return new THREE.Mesh(deckPanel(), tintMaterial(tint));
  },
  marker() {
    return new THREE.Mesh(miniRocket(), paint);
  },
  material(role) {
    return roles[role];
  },
  lineCell(n, sign) {
    return group(new THREE.Mesh(lineCasing(sign === 0), paint), new THREE.Mesh(linePad(n), glowing));
  },
  axisCell(axis, sign) {
    return group(new THREE.Mesh(deckPanel(), steel), new THREE.Mesh(axisNeon(axis, sign), glowing));
  },
  origin() {
    return group(new THREE.Mesh(deckPanel(), originPanel), new THREE.Mesh(originNeon(), glowing));
  },
  thermometer(size) {
    return group(new THREE.Mesh(gaugeBody(size), paint), new THREE.Mesh(gaugeGlow(size), glowing), new THREE.Mesh(gaugeGlass(size), roles.glass));
  },
};
