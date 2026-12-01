import * as THREE from 'three';
import { createStreakPool } from './streaks.js';
import { NOISE_GLSL } from './noise.js';
import { ROCKET_POINTS } from './rocket.js';
import { glowPalette } from './particles.js';
import { damp, rand, pickOf } from './motion.js';

// Streak rewards: 3 in a row gives a comet tail, 5 warp lines, 10 a shooting-star shower and an aurora.
export const STREAK_LEVELS = { tail: 3, warp: 5, shower: 10 };
const FADE_RATE = 2.5;
const TAIL_LENGTH = 4.6;
const TAIL_SPARKS = glowPalette(['#7ff6ff', '#b69bff', '#ffffff'], 1.5);
const WARP_COUNT = 160;
const WARP_BOX = { x: 34, y: 11, near: -3, far: -26 };
const WARP_TINTS = glowPalette(['#ffffff', '#7ff6ff', '#b69bff', '#ff9ad5'], 1.3);
const SHOWER_COUNT = 18;
const SHOWER_EVERY = 0.2;
const SHOWER_LIFE = 1.2;
const SHOWER_SPEED = 15;
const SHOWER_DIR = new THREE.Vector2(-0.86, -0.5).normalize();
const SHOWER_TINTS = glowPalette(['#ffffff', '#ffe27a', '#7ff6ff', '#ff9ad5'], 2);

const TAIL_VERTEX = /* glsl */ `
uniform float uTime;
varying float vS;
varying float vY;
void main() {
  float s = position.x + 0.5;
  float w = mix(0.95, 0.08, pow(s, 0.7));
  vec3 p = vec3(-s * ${TAIL_LENGTH.toFixed(2)}, position.y * w + sin(s * 7.0 - uTime * 6.0) * 0.22 * s, sin(s * 5.0 - uTime * 4.0) * 0.15 * s);
  vS = s;
  vY = position.y * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const TAIL_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying float vS;
varying float vY;
void main() {
  vec3 c = mix(vec3(0.5, 1.0, 1.0) * 1.6, vec3(0.6, 0.35, 1.0) * 1.3, smoothstep(0.0, 0.5, vS));
  c = mix(c, vec3(1.0, 0.4, 0.8), smoothstep(0.5, 1.0, vS));
  float a = uOpacity * pow(1.0 - vS, 1.3) * pow(1.0 - vY * vY, 1.5) * (0.75 + 0.25 * sin(vS * 40.0 - uTime * 18.0));
  gl_FragColor = vec4(c * a, 1.0);
}`;

const AURORA_VERTEX = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += sin(p.x * 0.25 + uTime * 0.4) * 2.0;
  p.y += sin(p.x * 0.18 - uTime * 0.3) * 1.2;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

// Patchy vertical curtains from stretched noise: a soft teal hem that fades out below, violet tips above.
const AURORA_FRAGMENT = /* glsl */ `
${NOISE_GLSL}
uniform float uTime;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float hemY = 0.28 + 0.05 * sin(vUv.x * 22.0 + uTime * 0.8);
  float above = vUv.y - hemY;
  float rays = smoothstep(0.4, 0.8, fbm3(vec3(vUv.x * 30.0, vUv.y * 0.6, uTime * 0.2)));
  float patches = smoothstep(0.35, 0.65, fbm3(vec3(vUv.x * 3.0, 0.0, uTime * 0.05)));
  float curtain = above > 0.0 ? exp(-above * 3.2) : exp(-above * above * 160.0);
  float hem = exp(-above * above * 900.0);
  float edge = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x) * smoothstep(1.0, 0.7, vUv.y);
  vec3 c = mix(vec3(0.15, 1.0, 0.65), vec3(0.2, 0.75, 1.0), smoothstep(0.0, 0.25, above));
  c = mix(c, vec3(0.85, 0.35, 1.0), smoothstep(0.2, 0.6, above));
  float a = uOpacity * patches * (curtain * (0.25 + rays * 0.6) + hem * 0.3) * edge;
  gl_FragColor = vec4(c * a, 1.0);
}`;

function additive(uniforms, vertexShader, fragmentShader, side = THREE.FrontSide) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
}

const nozzle = new THREE.Vector3();

export function createStreakFx(scene, rocket, particles) {
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 1), additive({ uTime: { value: 0 }, uOpacity: { value: 0 } }, TAIL_VERTEX, TAIL_FRAGMENT, THREE.DoubleSide));
  tail.position.copy(ROCKET_POINTS.nozzle).x -= 0.25;
  tail.frustumCulled = false;
  rocket.body.add(tail);

  const aurora = new THREE.Mesh(new THREE.PlaneGeometry(56, 9, 90, 1), additive({ uTime: { value: 0 }, uOpacity: { value: 0 } }, AURORA_VERTEX, AURORA_FRAGMENT, THREE.DoubleSide));
  aurora.position.set(1, 7.5, -26);
  aurora.rotation.x = -0.12;
  scene.add(aurora);

  const warp = createStreakPool(scene, WARP_COUNT, 0.05);
  const warpPos = new Float32Array(WARP_COUNT * 3);
  for (let i = 0; i < WARP_COUNT; i++) {
    warpPos[i * 3] = rand(-WARP_BOX.x, WARP_BOX.x);
    warpPos[i * 3 + 1] = rand(-WARP_BOX.y, WARP_BOX.y);
    warpPos[i * 3 + 2] = rand(WARP_BOX.far, WARP_BOX.near);
  }

  const shower = createStreakPool(scene, SHOWER_COUNT, 0.09);
  const showerPos = new Float32Array(SHOWER_COUNT * 3);
  const showerLife = new Float32Array(SHOWER_COUNT);
  let showerClock = 0;
  let nextShower = 0;

  const level = { tail: 0, warp: 0, shower: 0 };
  const target = { tail: 0, warp: 0, shower: 0 };

  function updateWarp(dt, speed) {
    warp.mesh.visible = level.warp > 0.01;
    if (!warp.mesh.visible) return;
    const length = 0.6 + speed * 0.09;
    for (let i = 0; i < WARP_COUNT; i++) {
      const k = i * 3;
      warpPos[k] -= speed * dt * 1.4;
      if (warpPos[k] < -WARP_BOX.x) warpPos[k] += WARP_BOX.x * 2;
      warp.set(i, warpPos[k], warpPos[k + 1], warpPos[k + 2], -1, 0, length, level.warp * 0.6, WARP_TINTS[i % WARP_TINTS.length]);
    }
    warp.commit();
  }

  function spawnShootingStar(i) {
    showerLife[i] = SHOWER_LIFE;
    showerPos[i * 3] = rand(-2, 16);
    showerPos[i * 3 + 1] = rand(4, 9);
    showerPos[i * 3 + 2] = rand(-14, -5);
  }

  function updateShower(dt) {
    showerClock += dt;
    if (target.shower > 0 && showerClock >= nextShower) {
      nextShower = showerClock + SHOWER_EVERY * rand(0.5, 1.5);
      const free = showerLife.findIndex((life) => life <= 0);
      if (free >= 0) spawnShootingStar(free);
    }
    for (let i = 0; i < SHOWER_COUNT; i++) {
      const k = i * 3;
      showerLife[i] -= dt;
      showerPos[k] += SHOWER_DIR.x * SHOWER_SPEED * dt;
      showerPos[k + 1] += SHOWER_DIR.y * SHOWER_SPEED * dt;
      const t = Math.max(0, showerLife[i]) / SHOWER_LIFE;
      shower.set(i, showerPos[k], showerPos[k + 1], showerPos[k + 2], SHOWER_DIR.x, SHOWER_DIR.y, 3.2, Math.sin(t * Math.PI), SHOWER_TINTS[i % SHOWER_TINTS.length]);
    }
    shower.commit();
  }

  function emitTailSparks() {
    if (level.tail < 0.3 || Math.random() > level.tail * 0.7) return;
    rocket.pointToWorld(nozzle, ROCKET_POINTS.nozzle);
    particles.emit(nozzle.x - rand(0.2, 2.5), nozzle.y + rand(-0.4, 0.4), nozzle.z + rand(-0.3, 0.3),
      rand(-3, -1), rand(-0.4, 0.4), rand(-0.3, 0.3), rand(0.4, 0.8), rand(0.12, 0.24), pickOf(TAIL_SPARKS), 1.5);
  }

  return {
    get warpLevel() {
      return level.warp;
    },
    setStreak(streak) {
      target.tail = streak >= STREAK_LEVELS.tail ? 1 : 0;
      target.warp = streak >= STREAK_LEVELS.warp ? 1 : 0;
      target.shower = streak >= STREAK_LEVELS.shower ? 1 : 0;
    },
    // Round-end party: shooting stars and aurora, no tail or warp.
    celebrate() {
      target.tail = 0;
      target.warp = 0;
      target.shower = 1;
    },
    reset() {
      for (const key in level) {
        level[key] = 0;
        target[key] = 0;
      }
      showerLife.fill(0);
    },
    update(dt, time, speed) {
      const k = damp(dt, FADE_RATE);
      for (const key in level) level[key] += (target[key] - level[key]) * k;
      tail.visible = level.tail > 0.01;
      tail.material.uniforms.uTime.value = time;
      tail.material.uniforms.uOpacity.value = level.tail;
      aurora.visible = level.shower > 0.01;
      aurora.material.uniforms.uTime.value = time;
      aurora.material.uniforms.uOpacity.value = level.shower;
      emitTailSparks();
      updateWarp(dt, speed);
      updateShower(dt);
    },
  };
}
