import * as THREE from 'three';
import { uTime } from './materials.js';
import { MOTION } from './particles.js';

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Pixel liquid for springs, pools and falls: 8 pixels per block, streaks run along the flow.
const fragmentShader = `
uniform float uTime, uFall, uLight, uBoost, uSpeed;
uniform vec3 uDeep, uBright, uFoam;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 px = floor(vUv * 8.0);
  float flow = floor(vUv.y * 8.0 + uTime * uSpeed * (uFall > 0.5 ? 14.0 : 1.5));
  float streak = hash(vec2(px.x, flow * 0.25));
  vec3 col = mix(uDeep, uBright, step(0.62, streak));
  col = mix(col, uFoam, step(0.9, streak));
  float foot = uFall * (1.0 - smoothstep(0.0, 0.9, vUv.y));
  col = mix(col, uFoam, step(0.45, foot + hash(px + floor(uTime * uSpeed * 10.0)) * 0.4));
  gl_FragColor = vec4(col * mix(uLight, 1.0, step(1.01, uBoost)) * uBoost, 0.88);
}`;

// A flat rectangle of still liquid over block cells x0..x1, z0..z1, uv counted in blocks.
function poolGeometry({ x0, x1, z0, z1, y }) {
  const width = x1 - x0 + 1;
  const depth = z1 - z0 + 1;
  const geometry = new THREE.PlaneGeometry(width, depth);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(x0 + width / 2, y, z0 + depth / 2);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * depth);
  return geometry;
}

// A falling sheet `width` wide from top to bottom, centred on at = [x, z], facing +z turned by yaw.
function fallGeometry({ at: [x, z], width, bottom, top, yaw = 0 }) {
  const height = top - bottom;
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * height);
  geometry.rotateY(yaw);
  geometry.translate(x, bottom + height / 2, z);
  return geometry;
}

function splashers(falls, splash, particles) {
  const colors = splash.colors.map((hex) => new THREE.Color(hex));
  const pool = splash.glow ? particles.glow : particles.lit;
  let debt = 0;
  return (dt) => {
    debt += dt * splash.rate * falls.length;
    for (; debt >= 1; debt -= 1) {
      const { at: [x, z], width, bottom, yaw = 0 } = falls[Math.floor(Math.random() * falls.length)];
      const across = (Math.random() - 0.5) * width;
      const out = 0.15 + Math.random() * 0.4;
      pool.emit(
        x + Math.cos(yaw) * across + Math.sin(yaw) * out,
        bottom + 0.2,
        z - Math.sin(yaw) * across + Math.cos(yaw) * out,
        (Math.random() - 0.5) * 1.6 + Math.sin(yaw) * 0.8,
        1.5 + Math.random() * 2,
        (Math.random() - 0.5) * 0.8 + Math.cos(yaw) * 0.8,
        colors[Math.floor(Math.random() * colors.length)],
        0.45 + Math.random() * 0.35,
        0.1 + Math.random() * 0.12,
        MOTION.splash,
        splash.glow ? 2 : 1,
      );
    }
  };
}

/**
 * Springs, pools and falls on the island (biome.flows): water, or lava when boost > 1 makes it glow.
 * { pools: [{ x0, x1, z0, z1, y }], falls: [{ at: [x, z], width, bottom, top, yaw }],
 *   colors: { deep, light, foam }, boost, speed, splash: { colors, rate, glow } }
 */
export function createFlows(scene, sky, particles, { pools = [], falls = [], colors, boost = 1, speed = 1, splash }) {
  const material = (fall) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime,
        uLight: sky.light,
        uFall: { value: fall },
        uBoost: { value: boost },
        uSpeed: { value: speed },
        uDeep: { value: new THREE.Color(colors.deep) },
        uBright: { value: new THREE.Color(colors.light) },
        uFoam: { value: new THREE.Color(colors.foam) },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });
  const still = material(0);
  const falling = material(1);
  for (const pool of pools) scene.add(new THREE.Mesh(poolGeometry(pool), still));
  for (const fall of falls) scene.add(new THREE.Mesh(fallGeometry(fall), falling));
  const splashing = splash && falls.length ? splashers(falls, splash, particles) : null;
  return {
    update(dt) {
      splashing?.(dt);
    },
  };
}
