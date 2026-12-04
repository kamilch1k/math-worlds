import * as THREE from 'three';
import { MOTION } from './particles.js';
import { createBlockInstances } from './block-instances.js';
import { createGhost } from './ghost.js';
import { createFlag } from './flag.js';
import { approach } from './shapes.js';

const DROP_HEIGHT = 6;
const DROP_TIME = 0.3;
const SETTLE_TIME = 0.5;
const STAGGER = 0.05;
// Large steps drop faster, so the last block never lags the next answer.
const MAX_STAGGER_TOTAL = 0.7;
const SMOKE_EVERY = 0.45;
const WOBBLE_TIME = 1.5;
const WOBBLE_SIZE = 0.8;
const PUFF_WHITE = new THREE.Color('#fff7e6');

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3();
const zAxis = new THREE.Vector3(0, 0, 1);

// Spreads the placements over the right answers: step k drops placements[floor(k n / answers) …).
function groupPlacements(placements, answers) {
  const steps = Math.min(answers, placements.length);
  return Array.from({ length: steps }, (_, k) =>
    placements.slice(Math.floor((k * placements.length) / steps), Math.floor(((k + 1) * placements.length) / steps)));
}

/**
 * The structure the kid builds (biome.structure): the blueprint ghost, drop animations, glow, smoke and flag.
 * events: { onPlaced(tag, centre), onDone() } fire as blocks land.
 */
export function createBuild({ scene, atlas, particles, blocks, structure, origin, tunes, events }) {
  const placements = structure.placements();
  const groups = groupPlacements(placements, structure.answers);
  const decor = structure.decor?.() ?? [];
  const planned = placements.flatMap((placement) => placement.blocks);
  const all = [...decor, ...planned];
  const [glowDay, glowNight] = structure.glow;

  const instances = createBlockInstances(atlas, blocks, origin, glowDay);
  const mesh = instances.mesh(all);
  const hover = instances.mesh([planned[0]]);
  hover.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ghost = createGhost(planned, instances.matrix);
  const flag = structure.flag ? createFlag(atlas, structure.flag, origin) : null;
  scene.add(mesh, hover, ghost.mesh);
  if (flag) scene.add(flag.mesh);

  // Slot ranges (in `all`) of every placement and of every answer step.
  const slotOf = new Map();
  let slot = decor.length;
  for (const placement of placements) {
    slotOf.set(placement, slot);
    slot += placement.blocks.length;
  }
  const ghostStarts = groups.map((group) => slotOf.get(group[0]) - decor.length);

  const smokeColor = new THREE.Color(structure.smoke?.color ?? '#d9d4cc');
  const drops = [];
  const wobble = { t: WOBBLE_TIME, anchor: new THREE.Vector3(), type: planned[0].type };
  const landedTags = new Set();
  let placed = 0;
  let height = 0;
  let glowGoal = glowDay;
  let smokeClock = 0;

  const centreOf = (list, out) => {
    out.set(0, 0, 0);
    for (const b of list) out.add(position.set(b.x + 0.5, b.y + 0.5, b.z + 0.5));
    return out.divideScalar(list.length).add(position.set(origin.x, origin.y, origin.z));
  };

  function reset() {
    drops.length = 0;
    landedTags.clear();
    placed = 0;
    height = 0;
    wobble.t = WOBBLE_TIME;
    decor.forEach((b, i) => mesh.setMatrixAt(i, instances.matrix(matrix, b)));
    for (let i = decor.length; i < all.length; i++) mesh.setMatrixAt(i, ZERO);
    mesh.instanceMatrix.needsUpdate = true;
    hover.setMatrixAt(0, ZERO);
    hover.instanceMatrix.needsUpdate = true;
    ghost.reset();
    ghost.markNext(ghostStarts, placed);
    flag?.lower();
  }
  reset();

  function puff(type, x, y, z) {
    const tint = new THREE.Color(instances.tint(type));
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 1.4;
      particles.emit(x, y, z, Math.cos(angle) * speed, 0.8 + Math.random(), Math.sin(angle) * speed,
        i % 2 ? PUFF_WHITE : tint, 0.5 + Math.random() * 0.3, 0.16 + Math.random() * 0.1, MOTION.puff);
    }
  }

  function land(drop) {
    const b = all[drop.slot];
    ghost.hide(drop.slot - decor.length);
    puff(b.type, origin.x + b.x + 0.5, origin.y + b.y + 0.05, origin.z + b.z + 0.5);
    height = Math.max(height, b.y + 1);
    const { placement } = drop;
    if (!placement) return;
    if (placement.tag) {
      landedTags.add(placement.tag);
      if (placement.tag === structure.flag?.after) flag.raise();
      events.onPlaced?.(placement.tag, centreOf(placement.blocks, new THREE.Vector3()));
    }
    if (placement === placements[placements.length - 1]) events.onDone?.();
  }

  function smoke(dt) {
    const config = structure.smoke;
    if (!config) return;
    smokeClock += dt;
    if (!landedTags.has(config.after) || smokeClock < SMOKE_EVERY) return;
    smokeClock = 0;
    const [x, y, z] = config.at;
    particles.emit(origin.x + x + 0.5, origin.y + y + 0.2, origin.z + z + 0.5,
      0.25 + Math.random() * 0.2, 0.7, (Math.random() - 0.5) * 0.2, smokeColor, 3.2, 0.3, MOTION.smoke);
  }

  function animateDrops(dt) {
    for (let i = 0; i < drops.length; i++) {
      const drop = drops[i];
      drop.t += dt;
      const b = all[drop.slot];
      if (drop.t < 0) continue;
      if (drop.t < DROP_TIME) {
        const q = drop.t / DROP_TIME;
        mesh.setMatrixAt(drop.slot, instances.matrix(matrix, b, 1.12, DROP_HEIGHT * (1 - q * q)));
        continue;
      }
      if (!drop.landed) {
        drop.landed = true;
        land(drop);
      }
      const s = drop.t - DROP_TIME;
      const settled = s >= SETTLE_TIME;
      const sy = settled ? 1 : 1 - 0.38 * Math.exp(-s * 9) * Math.cos(s * 24);
      mesh.setMatrixAt(drop.slot, instances.matrix(matrix, b, sy));
      if (settled) drops.splice(i--, 1);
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
      puff(wobble.type, wobble.anchor.x, wobble.anchor.y + 0.6, wobble.anchor.z);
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
    get done() {
      return placed >= groups.length;
    },
    // Drops the next step in; returns its centre, or null once everything is built.
    placeNext(out) {
      if (placed >= groups.length) return null;
      const group = groups[placed];
      const count = group.reduce((sum, placement) => sum + placement.blocks.length, 0);
      const stagger = Math.min(STAGGER, MAX_STAGGER_TOTAL / count);
      let order = 0;
      for (const placement of group) {
        placement.blocks.forEach((b, i) => {
          const last = i === placement.blocks.length - 1;
          drops.push({ slot: slotOf.get(placement) + i, t: -order++ * stagger, landed: false, placement: last ? placement : null });
        });
      }
      tunes.place(count, stagger, DROP_TIME);
      centreOf(group.flatMap((placement) => placement.blocks), out);
      placed++;
      ghost.markNext(ghostStarts, placed);
      return out;
    },
    wobble(anchor) {
      const next = placed < groups.length ? groups[placed][0].blocks[0] : planned[planned.length - 1];
      wobble.type = next.type;
      wobble.anchor.copy(anchor);
      wobble.t = 0;
      instances.setTiles(hover, 0, next.type);
      ghost.flash();
    },
    setNight(on) {
      glowGoal = on ? glowNight : glowDay;
    },
    setGhost(opacity) {
      ghost.setOpacity(opacity);
    },
    hideGhost(hidden) {
      ghost.mask(hidden);
    },
    update(dt) {
      animateDrops(dt);
      animateWobble(dt);
      ghost.update(dt);
      flag?.update(dt);
      instances.material.emissiveIntensity = approach(instances.material.emissiveIntensity, glowGoal, 1.5, dt);
      smoke(dt);
    },
  };
}
