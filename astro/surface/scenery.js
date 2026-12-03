// What grows and stands in the landscapes: trees, flowers, mountains, a house, a flag,
// footprints, mesas and volcanoes.
import * as THREE from 'three';
import { seeded } from '../random.js';
import { part, rod, solid, glowing, canvasTexture } from './parts.js';

// count copies of one shape; setup(i, item, random) places item and may return a colour.
function scatter(geometry, material, count, setup, seed) {
  const random = seeded(seed);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const item = new THREE.Object3D();
  const colour = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    item.rotation.set(0, 0, 0);
    item.scale.setScalar(1);
    const tint = setup(i, item, random);
    item.updateMatrix();
    mesh.setMatrixAt(i, item.matrix);
    if (tint) mesh.setColorAt(i, colour.set(tint));
  }
  mesh.castShadow = true;
  return mesh;
}

// Somewhere on the far side of the astronaut, between near and far.
function behind(random, near, far, spread = 3.6) {
  const angle = Math.PI + (random() - 0.5) * spread;
  const away = near + random() * (far - near);
  return [Math.sin(angle) * away, Math.cos(angle) * away];
}

export function forest(ground, { avoid = () => false } = {}) {
  const group = new THREE.Group();
  const bark = solid('#6d4326', { roughness: 1 });
  const leaves = solid('#ffffff', { roughness: 1, flatShading: true });
  const kinds = [
    { crown: new THREE.IcosahedronGeometry(0.72, 1).translate(0, 1.4, 0), hue: 0.27, count: 55, seed: 33 },
    { crown: new THREE.ConeGeometry(0.62, 1.9, 9).translate(0, 1.7, 0), hue: 0.37, count: 65, seed: 34 },
  ];
  for (const { crown, hue, count, seed } of kinds) {
    const spots = [];
    const random = seeded(seed);
    while (spots.length < count) {
      const [x, z] = behind(random, 9, 40);
      if (!avoid(x, z)) spots.push([x, z, 0.55 + random() * 0.75, random()]);
    }
    const place = (i, item) => {
      const [x, z, size] = spots[i];
      item.position.set(x, ground.height(x, z) - 0.06, z);
      item.scale.setScalar(size);
    };
    group.add(
      scatter(new THREE.CylinderGeometry(0.09, 0.14, 1, 7).translate(0, 0.5, 0), bark, count, place, seed),
      scatter(crown, leaves, count, (i, item) => {
        place(i, item);
        return new THREE.Color().setHSL(hue + spots[i][3] * 0.07, 0.55, 0.2 + spots[i][3] * 0.14);
      }, seed),
    );
  }
  return group;
}

export function flowers(ground, { avoid = () => false } = {}) {
  const tints = ['#ffffff', '#ffe14a', '#ff7f9c', '#c58cff', '#ffa94a'];
  const random = seeded(52);
  // Patches of one colour each.
  const patches = Array.from({ length: 46 }, () => {
    const angle = random() * Math.PI * 2;
    const away = 2.4 + random() ** 1.4 * 14;
    return { x: Math.sin(angle) * away, z: Math.cos(angle) * away, tint: tints[Math.floor(random() * tints.length)] };
  }).filter(({ x, z }) => !avoid(x, z));
  const mesh = scatter(new THREE.IcosahedronGeometry(0.048, 0), solid('#ffffff', { emissive: '#222222' }), patches.length * 14, (i, item, roll) => {
    const patch = patches[Math.floor(i / 14)];
    const x = patch.x + (roll() - 0.5) * 1.1;
    const z = patch.z + (roll() - 0.5) * 1.1;
    item.position.set(x, ground.height(x, z) + 0.12 + roll() * 0.05, z);
    return patch.tint;
  }, 51);
  mesh.castShadow = false;
  return mesh;
}

/** Tufts of grass blades. */
export function grass(ground, { avoid = () => false } = {}) {
  const blade = new THREE.ConeGeometry(0.02, 0.14, 3).translate(0, 0.07, 0);
  const mesh = scatter(blade, solid('#ffffff', { roughness: 1 }), 2400, (i, item, roll) => {
    let x;
    let z;
    do {
      const angle = roll() * Math.PI * 2;
      const away = 1.2 + roll() * 15;
      x = Math.sin(angle) * away;
      z = Math.cos(angle) * away;
    } while (avoid(x, z));
    item.position.set(x, ground.height(x, z) - 0.02, z);
    item.rotation.set((roll() - 0.5) * 0.6, roll() * 6, (roll() - 0.5) * 0.6);
    item.scale.setScalar(0.5 + roll());
    return new THREE.Color().setHSL(0.24 + roll() * 0.06, 0.62, 0.36 + roll() * 0.18);
  }, 53);
  mesh.castShadow = false;
  return mesh;
}

// Sharp-cornered noise: straight slopes between random heights.
function crags(random, steps) {
  const heights = Array.from({ length: steps + 2 }, () => random());
  return (k) => {
    const at = k * steps;
    const i = Math.floor(at);
    return heights[i] + (heights[i + 1] - heights[i]) * (at - i);
  };
}

const RIDGE_COLUMNS = 240;
const RIDGE_ARC = 4.4;

// One range seen edge on. haze: how far its colours have faded into the horizon, 0..1.
function ridge({ away, tall, colour, horizon, haze, snow, seed }) {
  const random = seeded(seed);
  const [wide, middle, fine] = [crags(random, 9), crags(random, 23), crags(random, 61)];
  const fade = (base, share) => new THREE.Color(base).lerp(new THREE.Color(horizon), share);
  const foot = fade(colour, haze + 0.35);
  const rock = fade(colour, haze);
  const cap = fade(snow ?? colour, haze * 0.6);
  const ground = -(away * away) / 520 - 0.6;
  const points = [];
  const shades = [];
  for (let i = 0; i <= RIDGE_COLUMNS; i += 1) {
    const k = i / RIDGE_COLUMNS;
    const angle = Math.PI + (k - 0.5) * RIDGE_ARC;
    const [x, z] = [Math.sin(angle) * away, Math.cos(angle) * away];
    const high = tall * (0.1 + 0.9 * (wide(k) * 0.65 + middle(k) * 0.27 + fine(k) * 0.08) ** 2);
    const line = snow ? Math.min(high, tall * (0.4 + fine(k) * 0.18)) : high;
    // Slopes that face one way are a little lighter, which gives the range its folds.
    const light = middle(k + 0.01) > middle(k) ? 1.12 : 0.9;
    for (const [y, shade] of [[-4, foot], [line, rock], [line, cap], [high, cap]]) {
      points.push(x, ground + y, z);
      shades.push(shade.r * light, shade.g * light, shade.b * light);
    }
  }
  const faces = [];
  for (let i = 0; i < RIDGE_COLUMNS; i += 1) {
    for (const row of [0, 2]) {
      const a = i * 4 + row;
      faces.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  geometry.setIndex(faces);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
}

/** Two far ranges, the farther one paler; horizon: the sky's colour there; snow: colour of their caps. */
export function mountains({ colour, horizon, snow = null, away = 62, tall = 11, seed = 8 }) {
  const group = new THREE.Group();
  group.add(
    ridge({ away, tall: tall * 0.7, colour, horizon, haze: 0.08, snow, seed }),
    ridge({ away: away * 1.2, tall: tall * 1.15, colour, horizon, haze: 0.42, snow, seed: seed + 1 }),
  );
  return group;
}

/** Flat-topped hills of layered rock. */
export function mesas(ground, { colour, spots, seed = 61 }) {
  const group = new THREE.Group();
  const random = seeded(seed);
  const rock = solid(colour, { roughness: 1, flatShading: true });
  const band = solid(new THREE.Color(colour).multiplyScalar(0.7), { roughness: 1, flatShading: true });
  for (const [x, z, radius, height] of spots) {
    let y = ground.height(x, z) - 0.4;
    for (let layer = 0; layer < 3; layer += 1) {
      const tall = height * (layer === 1 ? 0.2 : 0.42);
      const low = radius * (1.25 - layer * 0.2);
      part(group, new THREE.CylinderGeometry(low * 0.82, low, tall, 11), layer === 1 ? band : rock, x, y + tall / 2, z)
        .rotation.y = random() * 6;
      y += tall;
    }
  }
  return group;
}

/** A broad, gullied volcano with a glowing crater and lava running down its face. */
export function volcano(x, y, z, height) {
  const group = new THREE.Group();
  const random = seeded(Math.round(height * 10));
  // Radius at height k (0 foot, 1 rim): steep at the top, spreading wide below.
  const radiusAt = (k) => height * (0.3 + 2.2 * (1 - k) ** 2.2);
  const cone = new THREE.CylinderGeometry(1, 1, height, 28, 10, true);
  const position = cone.attributes.position;
  const gully = Array.from({ length: 29 }, () => 0.84 + random() * 0.3);
  for (let i = 0; i < position.count; i += 1) {
    const k = position.getY(i) / height + 0.5;
    const column = (i % 29) % 28;
    const radius = radiusAt(k) * (gully[column] + (random() - 0.5) * 0.07);
    position.setXYZ(i, position.getX(i) * radius, k * height, position.getZ(i) * radius);
  }
  cone.computeVertexNormals();
  part(group, cone, solid('#4a2413', { flatShading: true, roughness: 1 }));
  part(group, new THREE.CircleGeometry(height * 0.3, 28).rotateX(-Math.PI / 2), glowing('#ff6a10', 3), 0, height * 0.97, 0);
  const lava = glowing('#ff4a08', 1.6);
  for (const lean of [-0.35, 0.3]) {
    const points = [1, 0.86, 0.72, 0.58, 0.46].map((k, i) => {
      const angle = lean + Math.sin(i * 2.3 + lean * 7) * 0.12;
      const radius = radiusAt(k) * 1.04;
      return new THREE.Vector3(Math.sin(angle) * radius, k * height, Math.cos(angle) * radius);
    });
    part(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, height * 0.022, 6), lava);
  }
  group.position.set(x, y, z);
  return group;
}

export function house() {
  const group = new THREE.Group();
  part(group, new THREE.BoxGeometry(2, 1.3, 1.5), solid('#f4e3c4'), 0, 0.65, 0);
  part(group, new THREE.ConeGeometry(1.7, 0.95, 4).rotateY(Math.PI / 4), solid('#c8442e', { flatShading: true }), 0, 1.77, 0);
  part(group, new THREE.BoxGeometry(0.42, 0.7, 0.05), solid('#7a4a28'), -0.35, 0.35, 0.76);
  for (const x of [0.25, 0.72]) part(group, new THREE.BoxGeometry(0.32, 0.32, 0.05), glowing('#ffe38a', 0.5), x, 0.74, 0.76);
  part(group, new THREE.BoxGeometry(0.24, 0.6, 0.24), solid('#9a5a40'), 0.6, 1.9, 0);
  return group;
}

/** A flag held out by a rod, because there is no wind to fly it. */
export function flag() {
  const group = new THREE.Group();
  const pole = solid('#d8dbe2', { metalness: 0.7, roughness: 0.3 });
  rod(group, [0, 0, 0], [0, 1.9, 0], 0.025, pole);
  rod(group, [0, 1.86, 0], [0.95, 1.86, 0], 0.015, pole);
  const cloth = canvasTexture(256, 160, (g, w, h) => {
    g.fillStyle = '#2f5fd0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd76a';
    g.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 22 : 52;
      g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
    }
    g.fill();
  });
  const sheet = new THREE.PlaneGeometry(0.92, 0.58, 12, 1);
  const position = sheet.attributes.position;
  for (let i = 0; i < position.count; i += 1) position.setZ(i, Math.sin(position.getX(i) * 14) * 0.035);
  sheet.computeVertexNormals();
  part(group, sheet, new THREE.MeshStandardMaterial({ map: cloth, side: THREE.DoubleSide, roughness: 0.9 }), 0.48, 1.56, 0);
  return group;
}

/** Boot prints walking from one point of the ground to another. */
export function footprints(ground, from, to, count = 22) {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const turn = Math.atan2(dx, dz);
  const mesh = scatter(new THREE.CircleGeometry(0.1, 10).rotateX(-Math.PI / 2).scale(0.8, 1, 1.5), solid('#4c4a48', { roughness: 1 }), count, (i, item) => {
    const k = i / (count - 1);
    const side = i % 2 ? 0.14 : -0.14;
    const x = from[0] + dx * k + Math.cos(turn) * side;
    const z = from[1] + dz * k - Math.sin(turn) * side;
    item.position.set(x, ground.height(x, z) + 0.02, z);
    item.rotation.y = turn;
  }, 3);
  mesh.castShadow = false;
  return mesh;
}
