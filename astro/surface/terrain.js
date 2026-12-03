// Ground you can stand on: hills and craters that curve away to the horizon, strewn with rocks.
import * as THREE from 'three';
import { seeded } from '../random.js';
import { grainTexture } from './grain.js';

const SIZE = 150;
const SEGMENTS = 200;
const CURVE = 520;
// The middle stays level for the astronaut and the instruments.
const FLAT = { inner: 3.5, outer: 9 };

function valueNoise(random) {
  const table = Float32Array.from({ length: 256 }, () => random() * 2 - 1);
  const at = (x, z) => table[((x * 57 + z * 131) % 256 + 256) % 256];
  return (x, z) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = THREE.MathUtils.smoothstep(x - ix, 0, 1);
    const fz = THREE.MathUtils.smoothstep(z - iz, 0, 1);
    const near = at(ix, iz) + (at(ix + 1, iz) - at(ix, iz)) * fx;
    const far = at(ix, iz + 1) + (at(ix + 1, iz + 1) - at(ix, iz + 1)) * fx;
    return near + (far - near) * fz;
  };
}

function scatterCraters(count, random) {
  return Array.from({ length: count }, () => {
    const angle = random() * Math.PI * 2;
    const away = 5 + random() ** 1.4 * 55;
    return { x: Math.sin(angle) * away, z: Math.cos(angle) * away, radius: 0.6 + random() ** 3 * 6 };
  }).filter((c) => Math.hypot(c.x, c.z) > c.radius + FLAT.inner);
}

/**
 * craters: how many, or a list { x, z, radius } to put some where they are well seen.
 * shape(y, x, z) reshapes the height (dunes, cliffs, channels); tint(colour, x, z, y) recolours.
 * grain: options of grainTexture.
 */
export function createGround({ colours, hills = 1, craters = 0, placed = [], seed = 1, grain, shape, tint }) {
  const random = seeded(seed);
  const noise = valueNoise(random);
  const holes = [...placed, ...scatterCraters(craters, random)];
  const [low, high] = colours.map((c) => new THREE.Color(c));

  function height(x, z) {
    const away = Math.hypot(x, z);
    const rough = noise(x * 0.09, z * 0.09) * 1.6 + noise(x * 0.27, z * 0.27) * 0.45 + noise(x * 0.9, z * 0.9) * 0.1;
    let y = rough * hills * THREE.MathUtils.smoothstep(away, FLAT.inner, FLAT.outer) + noise(x * 2.3, z * 2.3) * 0.025;
    for (const hole of holes) {
      const d = Math.hypot(x - hole.x, z - hole.z) / hole.radius;
      if (d < 1.7) y += hole.radius * (d < 1 ? (d * d - 0.8) * 0.2 : 0.07 * Math.exp(-(d - 1) * 5));
    }
    if (shape) y = shape(y, x, z);
    return y - (away * away) / CURVE;
  }

  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const shades = new Float32Array(position.count * 3);
  const colour = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = height(x, z);
    position.setY(i, y);
    const patch = noise(x * 0.16 + 40, z * 0.16) * 0.7 + noise(x * 0.8, z * 0.8) * 0.3;
    colour.lerpColors(low, high, THREE.MathUtils.clamp(0.5 + patch, 0, 1));
    colour.multiplyScalar(0.92 + noise(x * 3.1, z * 3.1) * 0.12);
    for (const hole of holes) {
      // Fresh rims shine, floors are darker, so craters read from the astronaut's height.
      const d = Math.hypot(x - hole.x, z - hole.z) / hole.radius;
      if (d < 1.5) colour.multiplyScalar(d < 0.85 ? 0.8 : 1 + 0.28 * Math.exp(-((d - 1.05) ** 2) * 25));
    }
    tint?.(colour, x, z, y);
    colour.toArray(shades, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  geometry.computeVertexNormals();
  const texture = grainTexture(grain);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, map: texture, bumpMap: texture, bumpScale: 2.5,
  }));
  mesh.receiveShadow = true;
  return { mesh, height };
}

// A lumpy boulder: an icosahedron with every corner pushed in or out.
function boulder(random) {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const position = geometry.attributes.position;
  const pushed = new Map();
  const corner = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    corner.fromBufferAttribute(position, i);
    const key = corner.toArray().map((v) => v.toFixed(3)).join();
    if (!pushed.has(key)) pushed.set(key, 0.7 + random() * 0.55);
    corner.multiplyScalar(pushed.get(key));
    position.setXYZ(i, corner.x, corner.y, corner.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** count rocks of one colour lying on the ground, none on the astronaut's spot. */
export function scatterRocks(ground, { colour, count, size = 0.35, flat = 0.65, seed = 5 }) {
  const random = seeded(seed);
  const rocks = new THREE.InstancedMesh(
    boulder(random),
    new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true }),
    count,
  );
  const place = new THREE.Object3D();
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const away = 2.8 + random() ** 1.7 * 40;
    const x = Math.sin(angle) * away;
    const z = Math.cos(angle) * away;
    const scale = size * (0.15 + random() ** 3 * 1.5);
    place.position.set(x, ground.height(x, z) + scale * flat * 0.3, z);
    place.rotation.set(random() * 0.5, random() * 6, random() * 0.5);
    place.scale.set(scale * (0.8 + random() * 0.6), scale * flat, scale);
    place.updateMatrix();
    rocks.setMatrixAt(i, place.matrix);
  }
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  return rocks;
}
