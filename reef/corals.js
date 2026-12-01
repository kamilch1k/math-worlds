import * as THREE from 'three';
import { time, rng, shade, damp, TIME_PARS } from './util.js';
import { addCaustics } from './caustics.js';
import { CLUSTERS, heightAt, isFree } from './layout.js';
import { branchCoral, fanCoral, tubeSponge, anemone, brainCoral } from './coral-shapes.js';

const KINDS = [
  { make: () => branchCoral(5), weight: 3, size: 1.2, colors: ['#ff6fa8', '#ff8c42', '#b77dff', '#ff5d73'] },
  { make: () => branchCoral(9), weight: 2, size: 1.0, colors: ['#ffd166', '#ff7eb6', '#7ad7ff'] },
  { make: () => fanCoral(4), weight: 2, size: 1.3, colors: ['#ff4d6d', '#ffb347', '#c86bfa'] },
  { make: () => tubeSponge(8), weight: 2, size: 1.0, colors: ['#8a5cff', '#ff7ac8', '#3fd0c0'] },
  { make: () => anemone(12), weight: 3, size: 1.1, colors: ['#4ff0d0', '#ff9ecf', '#ffd166', '#a8f06a'] },
  { make: brainCoral, weight: 2, size: 1.0, colors: ['#c9d66b', '#f0a860', '#9fd3a0'] },
];
const GLOW = 1.1;
const GROW_RATE = 2.5;
const MAX_GROWTH = 1.7;

// Glowing tips that breathe, tentacles that sway, both from the aFx attribute.
function coralMaterial(glow) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true, side: THREE.DoubleSide });
  shade(material, {
    key: 'coral',
    uniforms: { uTime: time, uCoralGlow: glow },
    vertexPars: `${TIME_PARS}\nattribute vec2 aFx;\nvarying float vCoralGlow;\nvarying float vCoralPhase;`,
    vertex: `
      vec3 coralRoot = vec3(0.0);
      #ifdef USE_INSTANCING
        coralRoot = instanceMatrix[3].xyz;
      #endif
      vCoralPhase = coralRoot.x * 0.7 + coralRoot.z * 0.5;
      vCoralGlow = aFx.x;
      float coralBend = aFx.y * position.y;
      transformed.x += sin(uTime * 1.6 + vCoralPhase + position.y * 2.0) * 0.09 * coralBend;
      transformed.z += cos(uTime * 1.3 + vCoralPhase + position.y * 1.7) * 0.09 * coralBend;`,
    fragmentPars: `${TIME_PARS}\nuniform float uCoralGlow;\nvarying float vCoralGlow;\nvarying float vCoralPhase;`,
    fragment: `totalEmissiveRadiance += (diffuseColor.rgb * 0.8 + 0.2) * vCoralGlow * uCoralGlow * (0.7 + 0.3 * sin(uTime * 2.2 + vCoralPhase));`,
  });
  return addCaustics(material, 0.55);
}

function pickKind(random) {
  const total = KINDS.reduce((sum, kind) => sum + kind.weight, 0);
  let roll = random() * total;
  return KINDS.findIndex((kind) => (roll -= kind.weight) < 0);
}

// Places corals around each group's boulder, a couple on top of it.
function plan(rockTops) {
  const random = rng(31);
  const spots = [];
  CLUSTERS.forEach(([cx, cz, r, count], c) => {
    const top = rockTops[c];
    for (let i = 0; i < count; i++) {
      const kind = pickKind(random);
      const position = new THREE.Vector3();
      if (i < 2) {
        position.set(top.x + (random() - 0.5) * r * 0.4, top.y - 0.15, top.z + (random() - 0.5) * r * 0.4);
      } else {
        const angle = random() * Math.PI * 2;
        const dist = r * (0.45 + random() * 0.6);
        position.x = cx + Math.cos(angle) * dist;
        position.z = cz + Math.sin(angle) * dist;
        if (!isFree(position.x, position.z, 0.4)) continue;
        position.y = heightAt(position.x, position.z) - 0.05;
      }
      const scale = KINDS[kind].size * (0.75 + random() * 0.6) * (c === 0 ? 1.25 : 1);
      const quaternion = new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, random() * Math.PI * 2);
      const colors = KINDS[kind].colors;
      spots.push({ kind, position, quaternion, scale, color: colors[Math.floor(random() * colors.length)] });
    }
  });
  return spots;
}

/** Colourful corals that glow, sway and grow a little with every right answer. */
export function createCorals(scene, rockTops) {
  const glow = { value: GLOW };
  const material = coralMaterial(glow);
  const spots = plan(rockTops);
  const color = new THREE.Color();
  const meshes = KINDS.map((kind, k) => {
    const own = spots.filter((spot) => spot.kind === k);
    const mesh = new THREE.InstancedMesh(kind.make(), material, own.length);
    own.forEach((spot, i) => {
      spot.mesh = mesh;
      spot.index = i;
      mesh.setColorAt(i, color.set(spot.color));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  });

  const m = new THREE.Matrix4();
  const s = new THREE.Vector3();
  let growth = 1;
  let shown = 0;
  let target = 1;
  let flash = 0;

  function place() {
    for (const spot of spots) {
      s.setScalar(spot.scale * growth);
      spot.mesh.setMatrixAt(spot.index, m.compose(spot.position, spot.quaternion, s));
    }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    shown = growth;
  }

  return {
    // solved right answers so far; corals grow towards a cap.
    grow(solved) {
      target = Math.min(MAX_GROWTH, 1 + solved * 0.035);
      flash = 1;
    },
    reset() {
      target = 1;
    },
    update(dt) {
      growth = damp(growth, target, GROW_RATE, dt);
      if (Math.abs(growth - shown) > 0.001) place();
      flash = Math.max(0, flash - dt * 1.2);
      glow.value = GLOW * (0.85 + (growth - 1) * 0.8) + flash * 1.6;
    },
  };
}
