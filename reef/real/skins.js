// What one counted unit looks like for each kind of real object, and how it moves.
//
// A skin: { bed, band, lift, shadow?, parts: [{ geometry(count), material, rest, lit, ownGeometry? }], pose(o, part, s) }.
// pose() moves the dummy `o` (already at the unit's spot) for one part; s = { time, phase, lit 0..1,
// joy: seconds into this unit's celebration or negative, grow 0..1 }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp01, smooth, easeOutBack } from '../util.js';
import { shellGeometry } from '../clam.js';
import { anemone } from '../coral-shapes.js';
import { CAMERA_TILT } from './framing.js';

const TAU = Math.PI * 2;
const arc = (x) => Math.sin(Math.PI * clamp01(x));

const paint = (options) => new THREE.MeshStandardMaterial({ roughness: 0.5, fog: false, ...options });
const white = paint({});
const glossy = paint({ roughness: 0.2, emissive: '#6a5a70' });
const ribbed = paint({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
const soft = paint({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: '#2a1030' });

// A scallop fan with light and dark ribs, hinge at -back and the edge towards +z.
function fanGeometry(flip, centred) {
  const geometry = shellGeometry(flip);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getX(i), pos.getZ(i));
    const reach = Math.hypot(pos.getX(i), pos.getZ(i));
    const shade = reach < 0.1 || Math.cos(a * 14) > 0 ? 1 : 0.62;
    colors.fill(shade, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (centred) geometry.translate(0, 0, -0.48);
  return geometry;
}

const shared = (geometry) => () => geometry;
const flower = anemone(5);
const pearl = new THREE.SphereGeometry(0.155, 16, 12);

// Eases a unit's celebration over `seconds`.
const joyOver = (s, seconds) => clamp01(s.joy / seconds);

function shells() {
  return {
    bed: 'sand',
    band: '#e7c58a',
    lift: 0.07,
    parts: [{ geometry: shared(fanGeometry(1, true)), material: ribbed, rest: ['#ff7f66', '#ff5f9a', '#b86bff'], lit: '#ffb300' }],
    pose(o, part, s) {
      const k = joyOver(s, 0.7);
      o.position.y += arc(k) * 0.7;
      o.rotation.y = smooth(k) * TAU;
      o.scale.set(0.35, 0.55, 0.55).multiplyScalar(s.grow);
    },
  };
}

function pearls() {
  const lidAngle = 2.1;
  return {
    bed: 'sand',
    band: '#cdb8e4',
    lift: 0.14,
    parts: [
      { geometry: shared(fanGeometry(-1, true)), material: soft, rest: '#7d55d6', lit: '#e8912a' },
      { geometry: shared(fanGeometry(1, false)), material: soft, rest: '#9a6fe8', lit: '#ffb43a' },
      { geometry: shared(pearl), material: glossy, rest: '#fff6fb', lit: '#ffe34a' },
    ],
    pose(o, part, s) {
      const k = joyOver(s, 0.8);
      if (part === 2) {
        o.position.y += 0.03 + arc(k) * 0.75;
        o.scale.setScalar(s.grow * (1 + arc(k) * 0.35));
        return;
      }
      if (part === 1) {
        o.position.z -= 0.23;
        // Snaps shut and opens again while the pearl is out.
        o.rotation.x = -lidAngle + arc(joyOver(s, 0.35)) * 0.9;
        o.scale.set(0.3, 0.3, 0.25).multiplyScalar(s.grow);
        return;
      }
      o.scale.set(0.34, 0.45, 0.5).multiplyScalar(s.grow);
    },
  };
}

function anemoneParts(rest, lit = '#ffe23a') {
  return { geometry: shared(flower), material: soft, rest, lit };
}

function swayBloom(o, s, size) {
  const bloom = s.joy < 0 ? 0 : easeOutBack(s.joy / 0.6);
  o.scale.setScalar(size * (1 + bloom * 0.35));
  o.rotation.y = s.phase + bloom * 1.5;
  o.rotation.z = Math.sin(s.time * 1.8 + s.phase) * 0.07;
}

function garden() {
  return {
    bed: 'soil',
    band: '#a5744f',
    lift: 0.02,
    parts: [anemoneParts(['#ff7cc0', '#ff9a63', '#d690ff'])],
    pose(o, part, s) {
      swayBloom(o, s, 0.46 * s.grow);
    },
  };
}

// The reef's own round yellow fish, side on to the camera, heading right.
function fish(species) {
  const kind = species.find((one) => one.id === 'puffy');
  return {
    bed: 'lagoon',
    band: '#2e7f99',
    lift: 0.4,
    // Under a swimming fish a shadow reads as a second one.
    shadow: false,
    parts: [{
      geometry(count) {
        const geometry = kind.geometry.clone();
        const swim = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) swim.set([i * 1.7, 9 + (i % 5)], i * 2);
        geometry.setAttribute('aSwim', new THREE.InstancedBufferAttribute(swim, 2));
        return geometry;
      },
      ownGeometry: true,
      material: kind.material,
      rest: new THREE.Color(1.5, 1.1, 0.55),
      lit: new THREE.Color(2.2, 0.8, 0.3),
    }],
    pose(o, part, s) {
      const away = Math.max(0, s.joy);
      o.position.x += away * away * 4.5;
      o.position.y += Math.sin(s.time * 2.2 + s.phase) * 0.04 + away * away * 0.7;
      o.position.z += Math.sin(away * 6 + s.phase) * Math.min(away, 1) * 0.35;
      o.rotation.set(-CAMERA_TILT, Math.PI / 2, 0);
      o.scale.setScalar(0.78 * s.grow);
    },
  };
}

function flip(o, s) {
  const k = joyOver(s, 0.7);
  o.position.y += arc(k) * 0.45;
  o.rotation.x = smooth(k) * TAU;
  o.scale.setScalar(s.grow);
}

function tiles(width, depth) {
  return {
    bed: 'stone',
    lift: 0.07,
    parts: [{
      geometry: shared(new RoundedBoxGeometry(width, 0.14, depth, 2, 0.05)),
      material: white,
      rest: ['#2fc4c0', '#35b0d8', '#46d1ad'],
      lit: '#ffb21f',
    }],
    pose(o, part, s) {
      flip(o, s);
    },
  };
}

// Squares of soil; a marked one grows an anemone.
function bed() {
  return {
    bed: 'stone',
    lift: 0.05,
    parts: [
      { geometry: shared(new RoundedBoxGeometry(0.68, 0.1, 0.68, 2, 0.04)), material: white, rest: ['#8b5a3e', '#9a6747'], lit: '#e9a13a' },
      // Pink on the gold square, so a marked square still shows what grew in it.
      anemoneParts('#ff2f8f', '#ff2f8f'),
    ],
    pose(o, part, s) {
      if (part === 0) {
        o.scale.setScalar(s.grow);
        return;
      }
      o.position.y += 0.03;
      swayBloom(o, s, 0.38 * Math.max(0.001, easeOutBack(s.lit)));
    },
  };
}

/** species: the school's built fish species, one of which swims in formation. */
export function createSkins(species) {
  const mosaic = { ...tiles(0.64, 0.56), band: '#a9c9c2' };
  return { shells: shells(), pearls: pearls(), garden: garden(), fish: fish(species), mosaic, floor: tiles(0.69, 0.69), bed: bed() };
}
