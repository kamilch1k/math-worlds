import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Four soft light bands: shadow side stays warm and readable instead of going black.
const TOON_STEPS = [120, 178, 226, 255];
const OUTLINE_COLOR = 0x4b2b33;
const KEEP_ATTRIBUTES = new Set(['position', 'normal']);

function makeGradient() {
  const texture = new THREE.DataTexture(new Uint8Array(TOON_STEPS), TOON_STEPS.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export const gradientMap = makeGradient();

/** Toon material driven by vertex colours; the `glow` attribute adds self-light (eye shine, bulbs). */
export function toonMaterial(params = {}) {
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap, ...params });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  material.customProgramCacheKey = () => 'cats-toon-glow';
  return material;
}

/** Inverted-hull outline: back faces pushed out along smoothed normals. */
export function outlineMaterial(width, color = OUTLINE_COLOR) {
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.outlineWidth = { value: width };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 outlineNormal;\nattribute float outline;\nuniform float outlineWidth;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += outlineNormal * outlineWidth * outline;');
  };
  material.customProgramCacheKey = () => 'cats-outline';
  return material;
}

const placeMatrix = new THREE.Matrix4();
const placeQuat = new THREE.Quaternion();
const placeEuler = new THREE.Euler();
const placePos = new THREE.Vector3();
const placeScale = new THREE.Vector3();

/** Scales, rotates (XYZ radians) and moves a geometry in place. */
export function shaped(geometry, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  placeScale.set(...(Array.isArray(s) ? s : [s, s, s]));
  placeQuat.setFromEuler(placeEuler.set(...r));
  placeMatrix.compose(placePos.set(...p), placeQuat, placeScale);
  return geometry.applyMatrix4(placeMatrix);
}

export const ball = (radius = 1, w = 24, h = 16) => new THREE.SphereGeometry(radius, w, h);

// Corners share one averaged normal so the hull stays closed on boxes.
function smoothNormals(geometry) {
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const sums = new Map();
  const keys = [];
  for (let i = 0; i < position.count; i++) {
    const key = `${position.getX(i).toFixed(4)}|${position.getY(i).toFixed(4)}|${position.getZ(i).toFixed(4)}`;
    keys.push(key);
    const sum = sums.get(key) ?? sums.set(key, new THREE.Vector3()).get(key);
    sum.x += normal.getX(i);
    sum.y += normal.getY(i);
    sum.z += normal.getZ(i);
  }
  const out = new Float32Array(position.count * 3);
  keys.forEach((key, i) => {
    const n = sums.get(key).normalize();
    out.set([n.x, n.y, n.z], i * 3);
  });
  return out;
}

const vertex = new THREE.Vector3();
const vertexNormal = new THREE.Vector3();

/**
 * Collects coloured parts into one merged geometry (one draw call plus its outline).
 * color: THREE.Color or (position, normal) => THREE.Color.
 * Skinned kits also bind each part to a bone, or use skin(position) => [i0, i1, w0, w1].
 */
export class Kit {
  constructor(skinned = false) {
    this.skinned = skinned;
    this.parts = [];
  }

  add(geometry, { color, glow = 0, outline = 1, bone = 0, skin = null }) {
    if (!geometry.index) geometry.setIndex([...Array(geometry.attributes.position.count).keys()]);
    for (const name of Object.keys(geometry.attributes)) {
      if (!KEEP_ATTRIBUTES.has(name)) geometry.deleteAttribute(name);
    }
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const skinIndex = new Uint16Array(count * 4);
    const skinWeight = new Float32Array(count * 4);
    const paint = typeof color === 'function' ? color : () => color;
    for (let i = 0; i < count; i++) {
      vertex.fromBufferAttribute(geometry.attributes.position, i);
      vertexNormal.fromBufferAttribute(geometry.attributes.normal, i);
      const c = paint(vertex, vertexNormal);
      colors.set([c.r, c.g, c.b], i * 3);
      const [i0, i1, w0, w1] = skin ? skin(vertex) : [bone, 0, 1, 0];
      skinIndex.set([i0, i1, 0, 0], i * 4);
      skinWeight.set([w0, w1, 0, 0], i * 4);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(count).fill(glow), 1));
    geometry.setAttribute('outline', new THREE.BufferAttribute(new Float32Array(count).fill(outline), 1));
    geometry.setAttribute('outlineNormal', new THREE.BufferAttribute(smoothNormals(geometry), 3));
    if (this.skinned) {
      geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
      geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
    }
    this.parts.push(geometry);
    return geometry;
  }

  build() {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts = [];
    merged.computeBoundingSphere();
    return merged;
  }
}

/** A toon mesh with its outline hull as a child, both sharing one geometry. */
export function outlinedMesh(geometry, material, outline, MeshType = THREE.Mesh, count) {
  const mesh = new MeshType(geometry, material, count);
  const hull = new MeshType(geometry, outline, count);
  if (count !== undefined) hull.instanceMatrix = mesh.instanceMatrix;
  mesh.add(hull);
  return mesh;
}
