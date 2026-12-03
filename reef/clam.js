import * as THREE from 'three';
import { damp, glowTexture } from './util.js';
import { addCaustics } from './caustics.js';
import { CLAM, heightAt } from './layout.js';

const SHELL_RADIUS = 0.95;
const RIBS = 9;
const REST_OPEN = 0.18;
const WIDE_OPEN = 1.05;
const OPEN_TIME = 1.1;
const PEARL_IDLE = 0.6;
const PEARL_FLASH = 4;

// Fan-shaped ribbed half shell, hinge at the origin, opening towards +z.
export function shellGeometry(flip) {
  const fanSteps = 18;
  const radialSteps = 6;
  const positions = [];
  const point = (a, r) => {
    const rib = 0.05 * Math.abs(Math.sin(a * RIBS * 1.6)) * r;
    const dome = 0.32 * Math.sqrt(Math.max(0, 1 - r * r * 0.85)) * r + rib;
    return [Math.sin(a) * r * SHELL_RADIUS, flip * dome * SHELL_RADIUS, Math.cos(a) * r * SHELL_RADIUS];
  };
  for (let i = 0; i < fanSteps; i++) {
    const a0 = -1.3 + (2.6 * i) / fanSteps;
    const a1 = -1.3 + (2.6 * (i + 1)) / fanSteps;
    for (let j = 0; j < radialSteps; j++) {
      const r0 = j / radialSteps;
      const r1 = (j + 1) / radialSteps;
      positions.push(...point(a0, r0), ...point(a0, r1), ...point(a1, r1));
      positions.push(...point(a0, r0), ...point(a1, r1), ...point(a1, r0));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A big clam with a glowing pearl. Every right answer it opens wide and a fish swims out. */
export function createClam(scene) {
  const root = new THREE.Group();
  root.position.set(CLAM.x, heightAt(CLAM.x, CLAM.z) + 0.05, CLAM.z);
  root.rotation.y = -0.15;
  const shellMaterial = new THREE.MeshStandardMaterial({ color: '#d98bd0', roughness: 0.4, metalness: 0.1, flatShading: true, side: THREE.DoubleSide });
  addCaustics(shellMaterial, 0.5);
  const bottom = new THREE.Mesh(shellGeometry(-1), shellMaterial);
  const lid = new THREE.Group();
  const top = new THREE.Mesh(shellGeometry(1), shellMaterial);
  bottom.position.y = 0.3;
  lid.position.y = 0.3;
  lid.add(top);
  bottom.castShadow = true;
  top.castShadow = true;

  const pearlMaterial = new THREE.MeshStandardMaterial({ color: '#fff4fb', emissive: '#ffd6f2', emissiveIntensity: PEARL_IDLE, roughness: 0.15, metalness: 0.2 });
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), pearlMaterial);
  pearl.position.set(0, 0.42, 0.42);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffd9f5', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 }));
  halo.scale.setScalar(1.4);
  halo.position.copy(pearl.position);
  const light = new THREE.PointLight('#ffd6f5', 0, 7, 2);
  light.position.set(0, 1.2, 0.6);
  root.add(bottom, lid, pearl, halo, light);
  scene.add(root);

  let timer = OPEN_TIME;
  let open = REST_OPEN;
  let flash = 0;
  const mouth = new THREE.Vector3();

  return {
    // World point the new fish starts from.
    get mouth() {
      return pearl.getWorldPosition(mouth);
    },
    pop() {
      timer = 0;
      flash = 1;
    },
    update(dt, t) {
      timer += dt;
      const wide = timer < OPEN_TIME * 0.75;
      open = damp(open, wide ? WIDE_OPEN : REST_OPEN + Math.sin(t * 0.8) * 0.06, wide ? 14 : 4, dt);
      lid.rotation.x = -open;
      flash = Math.max(0, flash - dt * 1.4);
      pearlMaterial.emissiveIntensity = PEARL_IDLE + Math.sin(t * 2) * 0.15 + flash * PEARL_FLASH;
      halo.material.opacity = 0.35 + flash * 0.65;
      halo.scale.setScalar(1.4 + flash * 1.6);
      light.intensity = flash * 10;
    },
  };
}
