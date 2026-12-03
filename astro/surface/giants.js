// Above the clouds of the giant planets: each has its own belts, sky, rings, moons and weather.
import * as THREE from 'three';
import { planetMaterial, planetGeometry } from '../gfx/planet-material.js';
import { saturnProfile, uranusProfile } from '../gfx/rings.js';
import { glowSprite, glowTexture } from '../solar/overlays.js';
import { skyDome, cloudPuffs } from './sky.js';
import { cloudDeck } from './cloud-deck.js';
import { platform } from './machines.js';
import { lights } from './rocky.js';

const SKY_DISTANCE = 150;

// moons: [map, u, v, size]. ring: { profile, u, v, size, turn, lean, shine } with (u, v) its top.
// sun: [u, v] in the picture and the disc's size.
const GIANTS = {
  jupiter: {
    sky: { top: '#3a2c2a', horizon: '#e0bb8a', bandColour: '#a8643a', bands: 0.75, glow: '#604830' },
    deck: {
      low: '#8a4e2c', mid: '#c98e5a', high: '#f4e2c0', haze: '#e0bb8a', speed: 0.7, belts: 0.24, streaks: 0.25,
      streakColour: '#fff1da', storm: { x: -3.5, z: -15, radius: 6.5, colour: '#b5381c' },
    },
    puffs: ['#f6e3c4', '#c98e64'],
    moons: [['rust', 0.19, 0.14, 0.045], ['ice', 0.36, 0.07, 0.028]],
    lightning: true,
  },
  saturn: {
    sky: { top: '#0d0e26', horizon: '#d9bc7e', bandColour: '#b8925a', bands: 0.4, glow: '#504020', rise: 3.4 },
    deck: { low: '#b8955a', mid: '#dfc282', high: '#fbeec4', haze: '#efd9a4', speed: 0.8, belts: 0.3, streaks: 0.2, streakColour: '#fff8e0' },
    puffs: ['#fbedc4', '#d3b274'],
    ring: { profile: saturnProfile, u: 0.45, v: 0.05, size: 0.58, turn: 0, lean: -0.2, shine: 1.7 },
    moons: [['gastan', 0.84, 0.2, 0.04]],
  },
  uranus: {
    sky: { top: '#06242f', horizon: '#8fd8d6', bandColour: '#c8f6f2', bands: 0.25, glow: '#305050', rise: 3 },
    deck: { low: '#58aeb8', mid: '#7fcdd0', high: '#bdeeea', haze: '#a9e6e2', speed: 0.45, belts: 0.12, streaks: 0.12 },
    puffs: ['#e0fcf9', '#8fd6d8'],
    // Uranus lies on its side, so its thin rings stand almost upright in the sky.
    ring: { profile: uranusProfile, u: 0.76, v: 0.05, size: 0.5, turn: 1.1, lean: 0.14, shine: 2.6 },
    moons: [['grey', 0.16, 0.15, 0.04]],
    sun: [0.3, 0.2, 0.00012],
  },
  neptune: {
    sky: { top: '#030a30', horizon: '#2f68d8', bandColour: '#6fa4f4', bands: 0.45, glow: '#203060' },
    deck: {
      low: '#0b2270', mid: '#1c47b8', high: '#3e7ae0', haze: '#2f68d8', speed: 3.2, belts: 0.2, streaks: 0.85,
      streakColour: '#e8f4ff', storm: { x: -7, z: -17, radius: 6, colour: '#04092a' },
    },
    puffs: ['#d6e6ff', '#5a8ae0'],
    moons: [['ice', 0.18, 0.15, 0.055]],
    sun: [0.8, 0.12, 0.00008],
    gusts: true,
  },
};

const RING_VERTEX = /* glsl */ `
varying float vDistance;
void main() {
  vDistance = length(position.xy);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const RING_FRAGMENT = /* glsl */ `
uniform sampler2D uRing;
uniform float uShine;
varying float vDistance;
void main() {
  vec4 ring = texture2D(uRing, vec2((vDistance - 1.2) / 1.2, 0.5));
  gl_FragColor = vec4(ring.rgb * uShine, min(1.0, ring.a * uShine));
}
`;

// The rings from inside: a great arch standing over the horizon.
function ringArch(place, { profile, u, v, size, turn, lean, shine }) {
  const texture = profile();
  texture.userData.owned = true;
  const mesh = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.4, 220, 1), new THREE.ShaderMaterial({
    vertexShader: RING_VERTEX,
    fragmentShader: RING_FRAGMENT,
    uniforms: { uRing: { value: texture }, uShine: { value: shine } },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  }));
  mesh.rotation.set(0, turn, lean);
  place.group.add(mesh);
  place.hangs.push((hanger) => {
    const scale = hanger.span(size, SKY_DISTANCE);
    mesh.scale.setScalar(scale);
    hanger.point(u, v, SKY_DISTANCE, mesh.position);
    mesh.position.y -= scale * 2.35;
  });
}

function moons(place, maps, list) {
  for (const [kind, u, v, size] of list) {
    const light = { value: new THREE.Vector3(-300, 200, 200) };
    const ball = new THREE.Mesh(planetGeometry(), planetMaterial({
      map: maps.get(kind), light, base: '#a09080', bump: 0.6, fill: { value: 0.12 },
    }));
    place.group.add(ball);
    place.hangs.push((hanger) => hanger.place(ball, u, v, SKY_DISTANCE, size));
  }
}

// Flashes deep in Jupiter's storm clouds.
function lightning(place) {
  const flash = glowSprite(glowTexture([[0, '#ffffff'], [0.15, 'rgba(200,215,255,0.9)'], [1, 'rgba(0,0,0,0)']]), 9);
  flash.material.map.userData.owned = true;
  place.group.add(flash);
  place.updates.push((dt, time) => {
    const strike = Math.floor(time / 1.7);
    const age = time - strike * 1.7;
    flash.material.opacity = age < 0.35 ? Math.abs(Math.sin(age * 26)) : 0;
    flash.position.set(((strike * 53) % 23) - 11, -2.4, -14 - ((strike * 31) % 17));
  });
}

// Wisps racing past the deck: the fastest winds of all.
function gusts(place) {
  const wisps = cloudPuffs({ colour: '#eaf4ff', count: 16, low: -1.8, high: 4.5, size: 9, near: 11, far: 44, seed: 71, opacity: 0.8, speed: 7 });
  for (const sprite of wisps.group.children) sprite.scale.y *= 0.3;
  place.group.add(wisps.group);
  place.updates.push((dt) => wisps.update(dt));
}

export function giant(id, place, { maps }) {
  const spec = GIANTS[id];
  const dome = skyDome({ rise: 2, ...spec.sky, disc: spec.sun?.[2] ?? 0, discColour: '#fff8e0' });
  const deck = cloudDeck(spec.deck);
  const deckUnder = platform();
  place.group.add(dome, deck.mesh, deckUnder.group);
  place.updates.push((dt, time) => {
    deck.update(time);
    deckUnder.update(time);
  });
  if (spec.sun) {
    const way = new THREE.Vector3();
    place.hangs.push((hanger) => dome.userData.setSun(hanger.direction(spec.sun[0], spec.sun[1], way)));
  }
  spec.puffs.forEach((colour, i) => {
    const puffs = cloudPuffs({
      colour, count: 16, low: -3.2, high: -1.4 + i, size: 11 - i * 3, near: 14 + i * 9, far: 70, seed: 40 + i * 5, opacity: 0.75,
      speed: spec.deck.speed,
    });
    place.group.add(puffs.group);
    place.updates.push((dt) => puffs.update(dt));
  });
  if (spec.ring) ringArch(place, spec.ring);
  moons(place, maps, spec.moons);
  if (spec.lightning) lightning(place);
  if (spec.gusts) gusts(place);
  lights(place.group, ['#fff1d8', 2.2], [spec.sky.horizon, spec.sky.top, 1.1]);
  place.bloom = 0.25;
  place.floating = true;
}

export const isGiant = (id) => id in GIANTS;
