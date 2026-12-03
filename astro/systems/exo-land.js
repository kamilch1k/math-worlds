// Standing under other suns: the red twilight by Proxima Centauri, and the double sunset on a
// moon of Kepler-16b. Nobody has seen these places: they are drawings.
import * as THREE from 'three';
import { createGround, scatterRocks } from '../surface/terrain.js';
import { skyDome } from '../surface/sky.js';
import { mountains, mesas } from '../surface/scenery.js';
import { createAstronaut } from '../surface/astronaut.js';
import { part, solid } from '../surface/parts.js';
import { planetMaterial, planetGeometry } from '../gfx/planet-material.js';
import { TEXT } from '../text.js';
import { seeded } from '../random.js';
import { RED, ORANGE, blankScene, addStar, glow } from './common.js';

const SKY_DISTANCE = 130;
const smooth = THREE.MathUtils.smoothstep;

// A light from `from`; shadow: whether it throws shadows.
export function sunLight(group, colour, strength, from, shadow = true) {
  const sun = new THREE.DirectionalLight(colour, strength);
  sun.position.set(...from);
  sun.castShadow = shadow;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
  group.add(sun);
}

// A few of the brightest stars, drawn inside a sky dome.
function dimStars(group, count, seed) {
  const random = seeded(seed);
  const positions = new Float32Array(count * 3);
  const way = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    way.set(random() - 0.5, 0.12 + random() * 0.45, -random() * 0.5 - 0.1).normalize().multiplyScalar(250).toArray(positions, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  group.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#ffe8e0', size: 1.6, sizeAttenuation: false, fog: false })));
}

export function proxima() {
  const scene = blankScene({ halfW: 3.2, halfH: 2.2, y: 1.7, pitch: 0.08, horizon: true });
  const { group } = scene;
  const frost = (x, z) => smooth(Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.sin(z * 0.27 + 1), 0.3, 0.7);
  const ground = createGround({
    colours: ['#3d2224', '#8a4a3c'], hills: 1, craters: 26, seed: 71, grain: { seed: 21, speckle: 60, pits: 24 },
    tint: (colour, x, z) => colour.lerp(new THREE.Color('#e0b4c0'), frost(x, z) * 0.75),
  });
  group.add(ground.mesh, scatterRocks(ground, { colour: '#4a2626', count: 260, size: 0.45, flat: 0.8, seed: 72 }));
  group.add(mountains({ colour: '#1c080c', horizon: '#8a2a1c', away: 52, tall: 13, seed: 73 }));
  const dome = skyDome({ top: '#07040f', horizon: '#8a2a1c', glow: '#6a1a08', rise: 2.2 });
  group.add(dome);
  dimStars(group, 90, 74);

  const star = addStar(scene, { ...RED, reach: 2.6, power: 1.35 }, 1);
  // The two big stars of the Alpha Centauri family, far from the little one.
  const twins = [['#fff3c0', 0.09, 0.77, 0.1], ['#ffb868', 0.063, 0.85, 0.15]].map(([colour, size, u, v]) => {
    const sprite = glow([[0, '#ffffff'], [0.18, colour], [0.45, 'rgba(255,200,120,0.18)'], [1, 'rgba(0,0,0,0)']], 1);
    sprite.material.fog = false;
    group.add(sprite);
    return { sprite, u, v, size };
  });
  const way = new THREE.Vector3();
  scene.hangs.push((hanger) => {
    hanger.place(star.group, 0.24, 0.24, SKY_DISTANCE, 0.16);
    for (const { sprite, u, v, size } of twins) {
      hanger.point(u, v, SKY_DISTANCE, sprite.position);
      sprite.scale.setScalar(hanger.span(size, SKY_DISTANCE));
    }
    dome.userData.setSun(hanger.direction(0.24, 0.24, way));
  });
  sunLight(group, '#ff7a50', 2.8, [-7, 4, 2]);
  group.add(new THREE.HemisphereLight('#7a3a6a', '#2a0c08', 1.1));
  scene.fog = ['#5a1a16', 20, 90];
  scene.bloom = 0.55;
  return scene;
}

export function kepler16(maps) {
  const scene = blankScene({ halfW: 3.2, halfH: 2.2, y: 1.7, pitch: 0.08, horizon: true });
  const { group } = scene;
  const dunes = (x, z) => (1 - Math.abs(Math.sin((x * 0.5 + z * 0.8 + Math.sin(x * 0.2) * 2.4) * 0.6))) ** 2
    * smooth(Math.hypot(x, z), 5, 11);
  const ground = createGround({
    colours: ['#a9682f', '#e8ae62'], hills: 0.5, seed: 81, grain: { seed: 23, speckle: 28, ripples: 20, repeat: 34 },
    shape: (y, x, z) => y + dunes(x, z) * 0.9,
  });
  group.add(ground.mesh, scatterRocks(ground, { colour: '#9a5a30', count: 80, size: 0.3, seed: 82 }));
  group.add(mesas(ground, { colour: '#8a4426', seed: 83, spots: [[-16, -30, 3.6, 6.5], [-24, -34, 2.4, 4.5], [13, -42, 6, 3.6], [24, -34, 3, 7]] }));
  const dome = skyDome({
    top: '#241d52', horizon: '#ff9a50', glow: '#ff8a30', rise: 2.1, bandColour: '#e0607a', bands: 0.5,
  });
  group.add(dome);
  dimStars(group, 60, 84);

  const big = addStar(scene, { ...ORANGE, reach: 2.2 }, 1);
  const small = addStar(scene, { ...RED, reach: 2.4 }, 1);
  const giantLight = { value: new THREE.Vector3(300, 40, -80) };
  const giant = new THREE.Mesh(planetGeometry(), planetMaterial({
    map: maps.get('gastan'), light: giantLight, base: '#c09a78', soft: 0.2, rim: '#8a5a40', fill: { value: 0.14 },
  }));
  giant.rotation.z = -0.35;
  group.add(giant);
  const way = new THREE.Vector3();
  scene.hangs.push((hanger) => {
    hanger.place(big.group, 0.64, 0.3, SKY_DISTANCE, 0.075);
    hanger.place(small.group, 0.82, 0.38, SKY_DISTANCE, 0.045);
    hanger.place(giant, 0.2, 0.2, SKY_DISTANCE * 1.2, 0.2);
    dome.userData.setSun(hanger.direction(0.7, 0.34, way));
  });
  scene.updates.push((dt) => { giant.rotation.y += dt * 0.02; });

  // Someone watching the two sunsets from a flat rock.
  const watcher = createAstronaut();
  watcher.group.position.set(-0.5, 0.18, 0.1);
  watcher.group.rotation.y = Math.PI - 0.5;
  part(group, new THREE.CylinderGeometry(0.75, 0.95, 0.24, 9), solid('#8a5232', { flatShading: true }), -0.5, 0.07, 0.1);
  group.add(watcher.group);
  scene.updates.push((dt, time) => watcher.update(dt, time));

  // Two suns, so everything throws two shadows.
  sunLight(group, '#ffc27a', 2, [6, 4, 3]);
  sunLight(group, '#ff7a5a', 1, [2, 3.5, 6]);
  group.add(new THREE.HemisphereLight('#a08ac8', '#6a3418', 1));
  scene.note = TEXT.moonDrawing;
  scene.fog = ['#e8884e', 28, 120];
  scene.bloom = 0.45;
  return scene;
}
