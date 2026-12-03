// The worlds with ground to stand on, each with its own landscape, sky and light.
import * as THREE from 'three';
import { BODIES } from '../../core/topics/astro/data.js';
import { local } from '../../core/i18n.js';
import { createBody } from '../bodies.js';
import { createStar } from '../gfx/sun.js';
import { createGround, scatterRocks } from './terrain.js';
import { skyDome, cloudPuffs } from './sky.js';
import { lavaStream } from './liquid.js';
import { lander, venusLander, rover, helicopter } from './machines.js';
import { forest, flowers, grass, mountains, mesas, volcano, house, flag, footprints } from './scenery.js';
import { part, solid } from './parts.js';

const SKY_DISTANCE = 120;
const smooth = THREE.MathUtils.smoothstep;

// from: where the Sun's light and shadows come from.
export function lights(group, [colour, strength], [above, below, fill], from = [-6, 8, 5]) {
  const sun = new THREE.DirectionalLight(colour, strength);
  sun.position.set(...from);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
  group.add(sun, new THREE.HemisphereLight(above, below, fill));
}

function stand(place, ground, object, x, z, turn = 0, sink = 0) {
  object.position.set(x, ground.height(x, z) - sink, z);
  object.rotation.y = turn;
  place.group.add(object);
  return object;
}

function addClouds(place, options) {
  const clouds = cloudPuffs(options);
  place.group.add(clouds.group);
  place.updates.push((dt) => clouds.update(dt));
}

// Draws the Sun into the dome at a spot of the free picture.
function sunAt(place, dome, u, v) {
  const way = new THREE.Vector3();
  place.hangs.push((hanger) => dome.userData.setSun(hanger.direction(u, v, way)));
}

function moon(place, { maps }) {
  const ground = createGround({
    colours: ['#77756f', '#b4b1a9'], hills: 0.7, craters: 90, seed: 4,
    placed: [{ x: -5, z: -4.2, radius: 1.9 }, { x: 6.8, z: -9, radius: 3 }, { x: 3.4, z: 2.4, radius: 0.8 }, { x: -3, z: -15, radius: 4.5 }],
    grain: { seed: 3, speckle: 52, pits: 70 },
  });
  place.group.add(ground.mesh, scatterRocks(ground, { colour: '#96938d', count: 230 }));
  lights(place.group, ['#fff7e8', 3.3], ['#5a6b8c', '#34312e', 0.6], [-7, 6, 4]);
  stand(place, ground, lander(), 2.7, -4.4, -0.45);
  stand(place, ground, flag(), -2.9, -2.8, 0.25);
  place.group.add(footprints(ground, [2.2, -2.8], [0.55, -0.1]));

  const earth = createBody('earth', maps);
  earth.light.value.set(-400, 300, 300);
  earth.face(0);
  place.group.add(earth.root);
  place.updates.push(earth.update);
  place.hangs.push((hanger) => hanger.place(earth.root, 0.2, 0.17, SKY_DISTANCE, 0.11));
  place.labels.push({
    kind: 'small', optional: true, text: () => [local(BODIES.earth.name)],
    at: (out) => out.copy(earth.root.position).setY(earth.root.position.y - earth.root.scale.x * 1.15),
  });
}

// A long cliff crosses the plain: Mercury shrank as it cooled and its crust wrinkled.
const scarp = (x, z) => smooth(-z - 14 + Math.sin(x * 0.17) * 2.6 + Math.sin(x * 0.53), 0, 1.3);

function mercury(place) {
  const ground = createGround({
    colours: ['#6b5c50', '#b7a491'], hills: 0.55, craters: 130, seed: 9,
    placed: [{ x: -6.5, z: -6, radius: 2.6 }, { x: 5.5, z: -7.5, radius: 2.2 }, { x: -3.2, z: 1.8, radius: 0.8 }],
    grain: { seed: 6, speckle: 56, pits: 90 },
    shape: (y, x, z) => y + scarp(x, z) * 2.4,
    tint(colour, x, z) {
      const face = scarp(x, z);
      colour.multiplyScalar(1 - 0.45 * 4 * face * (1 - face));
    },
  });
  place.group.add(ground.mesh, scatterRocks(ground, { colour: '#86776a', count: 200, seed: 15 }));
  lights(place.group, ['#fff0d0', 4.2], ['#4a4a60', '#3a2e24', 0.5], [-8, 6, 3]);
  const sun = createStar();
  place.group.add(sun.group);
  place.updates.push((dt, time) => sun.update(time));
  place.hangs.push((hanger) => hanger.place(sun.group, 0.23, 0.17, SKY_DISTANCE, 0.13));
  place.bloom = 0.55;
}

// Two glowing rivers: one across the middle distance, one running past on the right.
const RIVERS = [
  { width: 2.7, path: (k) => [-22 + k * 44, -7.2 - Math.sin(k * 9) * 1.8 - k * 2] },
  { width: 1.15, path: (k) => [1.9 + Math.sin(k * 7) * 0.7 + k * 0.7, -8 + k * 13] },
];

function channelDepth(x, z) {
  let deepest = 0;
  for (const { width, path } of RIVERS) {
    for (let i = 0; i <= 80; i += 1) {
      const [px, pz] = path(i / 80);
      deepest = Math.max(deepest, 1 - smooth(Math.hypot(x - px, z - pz), width * 0.5, width * 1.1));
    }
  }
  return deepest;
}

function venus(place) {
  const ground = createGround({
    colours: ['#4c2d1a', '#a5672f'], hills: 0.75, craters: 4, seed: 12,
    grain: { seed: 8, speckle: 70, ripples: 10 },
    shape: (y, x, z) => THREE.MathUtils.lerp(y, -0.2, channelDepth(x, z)),
    tint(colour, x, z) {
      const near = channelDepth(x, z);
      if (near > 0) colour.lerp(new THREE.Color('#2a0c04'), near);
    },
  });
  place.group.add(ground.mesh, scatterRocks(ground, { colour: '#6e4426', count: 330, size: 0.55, flat: 0.26 }));
  for (const { width, path } of RIVERS) {
    const lava = lavaStream(ground, path, width);
    place.group.add(lava.mesh);
    place.updates.push((dt, time) => lava.update(time));
  }
  place.group.add(skyDome({
    top: '#a9561a', horizon: '#ffb446', glow: '#7a4a10', sun: [0.1, 0.7, -0.6], bandColour: '#ffdc8c', bands: 0.7,
  }));
  place.group.add(volcano(-15, -3, -38, 8), volcano(12, -4, -52, 10));
  stand(place, ground, venusLander(), -2.35, -2.1, 0.5, -0.06).scale.setScalar(0.85);
  addClouds(place, { colour: '#ffc060', count: 36, low: 8, high: 18, size: 24, near: 32, opacity: 0.75, speed: 0.5 });
  lights(place.group, ['#ffc87a', 2.4], ['#ffcc80', '#6a2c0a', 1.5], [-4, 9, 5]);
  place.fog = ['#e8922f', 16, 85];
  place.bloom = 0.4;
}

function mars(place) {
  const dunes = (x, z) => {
    const wave = Math.sin((x * 0.35 + z * 0.9 + Math.sin(x * 0.19) * 3) * 0.62);
    return (1 - Math.abs(wave)) ** 2 * 1.15 * smooth(Math.hypot(x, z), 5.5, 11);
  };
  const ground = createGround({
    colours: ['#a0461f', '#e58a48'], hills: 0.65, craters: 14, seed: 18,
    grain: { seed: 11, speckle: 38, ripples: 18, pits: 12, repeat: 34 },
    shape: (y, x, z) => y + dunes(x, z),
    tint: (colour, x, z) => colour.multiplyScalar(0.9 + dunes(x, z) * 0.22),
  });
  place.group.add(ground.mesh, scatterRocks(ground, { colour: '#7e3c22', count: 300 }));
  place.group.add(mesas(ground, {
    colour: '#9c4a28', spots: [[-20, -34, 5, 6], [-11, -44, 3.4, 4.4], [19, -38, 7, 5], [30, -26, 4, 7]],
  }));
  const dome = skyDome({
    top: '#80604f', horizon: '#e5ac78', glow: '#5f95e0', discColour: '#e8f3ff', disc: 0.00032, rise: 2.2,
  });
  place.group.add(dome);
  sunAt(place, dome, 0.09, 0.26);
  stand(place, ground, rover(), 2.55, -3.1, -0.55);
  const flyer = helicopter();
  place.group.add(flyer.group);
  place.updates.push((dt, time) => {
    flyer.group.position.set(-1.5 + Math.sin(time * 0.5) * 0.25, 2.5 + Math.sin(time * 1.3) * 0.12, -3.2);
    flyer.update(time);
  });
  lights(place.group, ['#ffe2c4', 2.5], ['#e8bb95', '#5a2812', 0.9]);
  place.fog = ['#dc9f70', 24, 105];
  place.bloom = 0.3;
}

const POND = { x: -5.6, z: -6.5, radius: 3.4 };
const HOUSE = { x: 4.4, z: -9 };
const near = (x, z, spot, radius) => Math.hypot(x - spot.x, z - spot.z) < radius;

function earth(place) {
  const hollow = (x, z) => 1 - smooth(Math.hypot(x - POND.x, z - POND.z), POND.radius * 0.8, POND.radius * 1.35);
  const ground = createGround({
    colours: ['#34842c', '#86c446'], hills: 0.85, seed: 15,
    grain: { seed: 13, speckle: 62 },
    // Level toward the camera, so no hill hides the astronaut from a low view.
    shape: (y, x, z) => THREE.MathUtils.lerp(y * (1 - 0.8 * smooth(z, 0, 4)), -0.35, hollow(x, z)),
    tint(colour, x, z) {
      const shore = hollow(x, z);
      if (shore > 0.2) colour.lerp(new THREE.Color('#cfb57a'), Math.min(1, (shore - 0.2) * 2));
    },
  });
  const avoid = (x, z) => near(x, z, POND, POND.radius + 1) || near(x, z, HOUSE, 3);
  place.group.add(ground.mesh, scatterRocks(ground, { colour: '#a8a89e', count: 50, size: 0.22 }));
  place.group.add(forest(ground, { avoid }), flowers(ground, { avoid }), grass(ground, { avoid }));
  place.group.add(mountains({ colour: '#46639a', horizon: '#c4e6ff', snow: '#ffffff', away: 46, tall: 10 }));
  const level = ground.height(POND.x, POND.z) + 0.22;
  const water = part(place.group, new THREE.CircleGeometry(POND.radius, 40).rotateX(-Math.PI / 2),
    solid('#4aa0d8', { roughness: 0.06, metalness: 0.2, emissive: '#0c3450' }), POND.x, level, POND.z);
  water.castShadow = false;
  for (let i = 0; i < 5; i += 1) {
    const leaf = part(place.group, new THREE.CircleGeometry(0.22, 14, 0.4, 5.6).rotateX(-Math.PI / 2), solid('#3f9a3a'),
      POND.x + Math.cos(i * 2.4) * (0.8 + i * 0.35), level + 0.01, POND.z + Math.sin(i * 2.4) * (0.6 + i * 0.25));
    leaf.castShadow = false;
  }
  stand(place, ground, house(), HOUSE.x, HOUSE.z, -0.4, 0.05);
  const dome = skyDome({ top: '#1769d6', horizon: '#c4e6ff', glow: '#fff0c0', discColour: '#fff6d8', disc: 0.0012 });
  place.group.add(dome);
  sunAt(place, dome, 0.82, 0.1);
  addClouds(place, { colour: '#ffffff', count: 22, low: 8, high: 17, size: 12, near: 30, speed: 0.4 });
  lights(place.group, ['#fff6df', 2.6], ['#bfe0ff', '#3c5a22', 1.1]);
  place.fog = ['#c4e2fa', 38, 150];
  place.bloom = 0.15;
}

export const ROCKY = { moon, mercury, venus, mars, earth };
