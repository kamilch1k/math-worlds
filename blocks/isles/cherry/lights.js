// Evening light: the flames in the stone lanterns, the warm pools they throw on the ground and
// the paper sky lanterns that rise over the garden at round end.
import * as THREE from 'three';
import { rng } from '../../engine/kit.js';
import { createSwarm } from './swarm.js';
import { LANTERNS, LANTERN_GLOW } from './scenery.js';

const FLAME = new THREE.Color('#ffb648');
const POOL_SIZE = 3.6;
const SKY_COUNT = 34;
const SKY_TOP = 24;
const SKY_COLORS = ['#ffb040', '#ff7a4a', '#ffd070', '#ff8aa8'];

// A round soft spot for the light a lantern throws.
function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255, 190, 90, 1)');
  gradient.addColorStop(0.45, 'rgba(255, 140, 70, 0.4)');
  gradient.addColorStop(1, 'rgba(255, 120, 70, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createLights(scene) {
  const flameMaterial = new THREE.MeshBasicMaterial();
  const flames = createSwarm(scene, LANTERNS.length, { material: flameMaterial });
  const poolMaterial = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pools = createSwarm(scene, LANTERNS.length, { material: poolMaterial, geometry: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) });
  LANTERNS.forEach(([x, z], i) => {
    flames.put(i, x, 2 + LANTERN_GLOW, z, 0.34, 0.36, 0.34);
    pools.put(i, x, 2.12, z, POOL_SIZE, 1, POOL_SIZE);
  });

  const skyMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5) });
  const paper = createSwarm(scene, SKY_COUNT * 2, { material: skyMaterial });
  const random = rng(71);
  const risers = Array.from({ length: SKY_COUNT }, (_, i) => {
    paper.paint(i * 2, SKY_COLORS[i % SKY_COLORS.length]);
    paper.paint(i * 2 + 1, '#fff2c0');
    // They set off from behind and beside the pagoda, never right in front of it.
    const angle = Math.PI * (0.55 + random() * 0.9);
    const radius = 7 + random() * 13;
    return {
      x: Math.sin(angle) * radius * 1.2 + (random() - 0.5) * 6,
      z: Math.cos(angle) * radius,
      height: 3 + random() * SKY_TOP,
      speed: 0.7 + random() * 0.7,
      phase: random() * 9,
      size: 0.55 + random() * 0.35,
    };
  });
  let rising = false;
  let clock = 0;

  function drawRisers(time) {
    paper.mesh.visible = rising;
    if (!rising) return;
    risers.forEach((lantern, i) => {
      const y = 2 + ((lantern.height + clock * lantern.speed) % SKY_TOP);
      const x = lantern.x + Math.sin(time * 0.5 + lantern.phase) * 0.6;
      // They grow as they set off, one after another.
      const grow = Math.min(1, Math.max(0, clock * 1.2 - lantern.phase * 0.2));
      const size = lantern.size * grow * Math.min(1, (SKY_TOP + 2 - y) / 4);
      paper.put(i * 2, x, y, lantern.z, size, size * 1.15, size, lantern.phase);
      paper.put(i * 2 + 1, x, y - size * 0.62, lantern.z, size * 0.55, size * 0.16, size * 0.55, lantern.phase);
    });
  }

  return {
    release() {
      rising = true;
      clock = 0;
    },
    clear() {
      rising = false;
    },
    // night: 0 by day, 1 in the full evening.
    update(dt, time, night) {
      clock += dt;
      const flicker = 1 + Math.sin(time * 9) * 0.04 + Math.sin(time * 23) * 0.03;
      flameMaterial.color.copy(FLAME).multiplyScalar((0.85 + night * 1.5) * flicker);
      poolMaterial.opacity = night * 0.75 * flicker;
      pools.mesh.visible = night > 0.02;
      drawRisers(time);
    },
  };
}
