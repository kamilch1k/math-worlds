import * as THREE from 'three';
import { atlasTextures, ATLAS_GLSL, TILES } from './atlas.js';
import { patchShader } from './materials.js';
import { MOTION } from './particles.js';
import { BLOCKS, makeBlueprint, makeDecor, CHIMNEY_TOP } from './blueprint.js';
import { createGhost } from './ghost.js';
import { createFlag } from './flag.js';
import { BUILD_ORIGIN } from './layout.js';
import { tunes } from './sounds.js';
import { approach } from './shapes.js';

const DROP_HEIGHT = 6;
const DROP_TIME = 0.3;
const SETTLE_TIME = 0.5;
const STAGGER = 0.05;
const GLOW_DAY = 0.25;
const GLOW_NIGHT = 2.6;
const SMOKE_EVERY = 0.45;
const WOBBLE_TIME = 1.5;
const WOBBLE_SIZE = 0.8;
const PUFF_WHITE = new THREE.Color('#fff7e6');
const SMOKE = new THREE.Color('#d9d4cc');
const TINTS = Object.fromEntries(Object.entries(BLOCKS).map(([name, def]) => [name, new THREE.Color(def.tint)]));

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3();
const zAxis = new THREE.Vector3(0, 0, 1);

// Matrix of a block at its cell, squashed (sy) around its bottom and lifted.
function blockMatrix(out, b, sy = 1, lift = 0) {
  const [w, h, d] = BLOCKS[b.type].size ?? [1, 1, 1];
  const off = b.off ?? [0, 0, 0];
  const sxz = 1 / Math.sqrt(sy);
  position.set(BUILD_ORIGIN.x + b.x + 0.5 + off[0], BUILD_ORIGIN.y + b.y + (h * sy) / 2 + off[1] + lift, BUILD_ORIGIN.z + b.z + 0.5 + off[2]);
  return out.compose(position, rotation.identity(), scale.set(w * sxz, h * sy, d * sxz));
}

function blockMaterial() {
  const { map, glowMap } = atlasTextures();
  const material = new THREE.MeshStandardMaterial({ map, emissiveMap: glowMap, emissive: 0xffffff, emissiveIntensity: GLOW_DAY, roughness: 0.85 });
  return patchShader(material, 'build-blocks', {
    vertexHead: `attribute vec3 aTiles;\n${ATLAS_GLSL}`,
    vertex: {
      uv_vertex: [
        'float tileId = normal.y > 0.5 ? aTiles.y : normal.y < -0.5 ? aTiles.z : aTiles.x;',
        'vMapUv = atlasUv(tileId, uv);',
        'vEmissiveMapUv = vMapUv;',
      ].join('\n'),
    },
  });
}

function setTiles(attribute, i, type) {
  const def = BLOCKS[type];
  const top = def.top ?? def.side;
  attribute.setXYZ(i, TILES[def.side], TILES[top], TILES[def.bottom ?? top]);
}

// Instanced blocks sharing the atlas material; each instance picks its own tiles.
function blockInstances(material, list) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const tiles = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
  list.forEach((b, i) => setTiles(tiles, i, b.type));
  geometry.setAttribute('aTiles', tiles);
  const mesh = new THREE.InstancedMesh(geometry, material, list.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** The house the kid builds: placed blocks, the blueprint ghost, drop animations, glow and smoke. */
export function createBuild(scene, lit) {
  const steps = makeBlueprint();
  const decor = makeDecor();
  const planned = steps.flatMap((step) => step.blocks);
  const all = [...decor, ...planned];
  const material = blockMaterial();
  const mesh = blockInstances(material, all);
  const hover = blockInstances(material, [planned[0]]);
  hover.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ghost = createGhost(planned, blockMatrix);
  const flag = createFlag();
  scene.add(mesh, hover, ghost.mesh, flag.mesh);

  const chimneyStep = steps.findIndex((step) => step.tag === 'chimney');
  const flagStep = steps.findIndex((step) => step.tag === 'flag');
  const firstOf = [];
  let index = decor.length;
  steps.forEach((step) => {
    firstOf.push(index);
    index += step.blocks.length;
  });
  const ghostStarts = firstOf.map((slot) => slot - decor.length);

  const drops = [];
  const wobble = { t: WOBBLE_TIME, anchor: new THREE.Vector3(), block: planned[0] };
  let placed = 0;
  let height = 0;
  let glowGoal = GLOW_DAY;
  let smokeClock = 0;

  function hideAll() {
    decor.forEach((b, i) => mesh.setMatrixAt(i, blockMatrix(matrix, b)));
    for (let i = decor.length; i < all.length; i++) mesh.setMatrixAt(i, ZERO);
    mesh.instanceMatrix.needsUpdate = true;
    hover.setMatrixAt(0, ZERO);
    hover.instanceMatrix.needsUpdate = true;
  }

  function reset() {
    drops.length = 0;
    placed = 0;
    height = 0;
    wobble.t = WOBBLE_TIME;
    hideAll();
    ghost.reset();
    markNext();
    flag.lower();
  }
  reset();

  function puff(type, x, y, z) {
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 1.4;
      lit.emit(x, y, z, Math.cos(angle) * speed, 0.8 + Math.random(), Math.sin(angle) * speed,
        i % 2 ? PUFF_WHITE : TINTS[type], 0.5 + Math.random() * 0.3, 0.16 + Math.random() * 0.1, MOTION.puff);
    }
  }

  function land(drop) {
    const b = all[drop.slot];
    ghost.hide(drop.slot - decor.length);
    puff(b.type, BUILD_ORIGIN.x + b.x + 0.5, BUILD_ORIGIN.y + b.y + 0.05, BUILD_ORIGIN.z + b.z + 0.5);
    height = Math.max(height, b.y + 1);
    if (drop.slot === firstOf[flagStep] + steps[flagStep].blocks.length - 1) flag.raise();
  }

  function chimneyTop(out) {
    return out.set(BUILD_ORIGIN.x + CHIMNEY_TOP.x + 0.5, BUILD_ORIGIN.y + CHIMNEY_TOP.y + 0.2, BUILD_ORIGIN.z + CHIMNEY_TOP.z + 0.5);
  }

  function smoke(dt) {
    smokeClock += dt;
    if (placed <= chimneyStep || smokeClock < SMOKE_EVERY) return;
    smokeClock = 0;
    chimneyTop(position);
    lit.emit(position.x, position.y, position.z, 0.25 + Math.random() * 0.2, 0.7, (Math.random() - 0.5) * 0.2, SMOKE, 3.2, 0.3, MOTION.smoke);
  }

  function markNext() {
    ghost.markNext(ghostStarts, placed);
  }

  function animateDrops(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.t += dt;
      const b = all[drop.slot];
      if (drop.t < 0) continue;
      if (drop.t < DROP_TIME) {
        const q = drop.t / DROP_TIME;
        mesh.setMatrixAt(drop.slot, blockMatrix(matrix, b, 1.12, DROP_HEIGHT * (1 - q * q)));
        continue;
      }
      if (!drop.landed) {
        drop.landed = true;
        land(drop);
      }
      const s = drop.t - DROP_TIME;
      const settled = s >= SETTLE_TIME;
      const sy = settled ? 1 : 1 - 0.38 * Math.exp(-s * 9) * Math.cos(s * 24);
      mesh.setMatrixAt(drop.slot, blockMatrix(matrix, b, sy));
      if (settled) drops.splice(i, 1);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // The next block teeters on the hero's head, then poofs away: not yet!
  function animateWobble(dt) {
    if (wobble.t >= WOBBLE_TIME) return;
    wobble.t += dt;
    const p = Math.min(1, wobble.t / WOBBLE_TIME);
    if (p >= 1) {
      hover.setMatrixAt(0, ZERO);
      puff(wobble.block.type, wobble.anchor.x, wobble.anchor.y + 0.6, wobble.anchor.z);
    } else {
      const bounce = Math.abs(Math.sin(wobble.t * 9)) * 0.25 * (1 - p);
      const size = WOBBLE_SIZE * Math.min(1, p * 8) * (p > 0.8 ? (1 - p) / 0.2 : 1);
      position.copy(wobble.anchor);
      position.y += 0.5 + bounce;
      rotation.setFromAxisAngle(zAxis, Math.sin(wobble.t * 11) * 0.45 * (1 - p * 0.5));
      hover.setMatrixAt(0, matrix.compose(position, rotation, scale.set(size, size, size)));
    }
    hover.instanceMatrix.needsUpdate = true;
  }

  return {
    reset,
    get height() {
      return height;
    },
    // Drops the next step in; returns its centre, or null once everything is built.
    placeNext(out) {
      if (placed >= steps.length) return null;
      const step = steps[placed];
      const first = firstOf[placed];
      step.blocks.forEach((b, i) => drops.push({ slot: first + i, t: -i * STAGGER, landed: false }));
      tunes.place(step.blocks.length, STAGGER, DROP_TIME);
      out.set(0, 0, 0);
      step.blocks.forEach((b) => out.add(position.set(b.x + 0.5, b.y + 0.5, b.z + 0.5)));
      out.divideScalar(step.blocks.length).add(position.set(BUILD_ORIGIN.x, BUILD_ORIGIN.y, BUILD_ORIGIN.z));
      placed++;
      markNext();
      return out;
    },
    wobble(anchor) {
      const next = placed < steps.length ? steps[placed].blocks[0] : steps[steps.length - 1].blocks[0];
      wobble.block = next;
      wobble.anchor.copy(anchor);
      wobble.t = 0;
      setTiles(hover.geometry.attributes.aTiles, 0, next.type);
      hover.geometry.attributes.aTiles.needsUpdate = true;
      ghost.flash();
    },
    setNight(on) {
      glowGoal = on ? GLOW_NIGHT : GLOW_DAY;
    },
    setGhost(opacity) {
      ghost.setOpacity(opacity);
    },
    update(dt) {
      animateDrops(dt);
      animateWobble(dt);
      ghost.update(dt);
      flag.update(dt);
      material.emissiveIntensity = approach(material.emissiveIntensity, glowGoal, 1.5, dt);
      smoke(dt);
    },
  };
}
