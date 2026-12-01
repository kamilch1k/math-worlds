import * as THREE from 'three';
import { uTime } from './materials.js';
import { MOTION } from './particles.js';
import { WATER_Y, HILL, CHANNEL, POND } from './layout.js';

const SHORE_CELLS = 64;
const SHORE_MAX = 8;
const SEA_SIZE = 700;
const POND_Y = 1.8;
const CHANNEL_Y = HILL.top + 0.8;
const SPLASH_RATE = 30;
const SPLASH_COLORS = [new THREE.Color('#ffffff'), new THREE.Color('#d8f4ff'), new THREE.Color('#a8e4ff')];

const seaVertex = `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const seaFragment = `
uniform float uTime, uLight, uFogNear, uFogFar;
uniform sampler2D uShore;
uniform vec3 uSun, uSunColor, uSky, uFogColor, uDeep, uShallow, uFoam;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec2 slope(vec2 p, vec2 dir, float freq, float speed, float amp) {
  return dir * cos(dot(p, dir) * freq + uTime * speed) * amp;
}

void main() {
  vec2 p = vWorld.xz;
  vec2 g = slope(p, vec2(0.8, 0.6), 0.9, 1.3, 0.9)
    + slope(p, vec2(-0.5, 0.85), 1.7, 1.9, 0.5)
    + slope(p, vec2(0.2, -0.98), 3.1, 2.6, 0.25)
    + slope(p, vec2(-0.9, -0.3), 5.3, 3.4, 0.12);
  float dist = distance(cameraPosition, vWorld);
  // Ripples calm down with distance, so the far sea does not turn into stripes.
  float calm = exp(-dist / 55.0);
  vec3 n = normalize(vec3(-g.x * 0.12 * calm, 1.0, -g.y * 0.12 * calm));
  vec3 view = normalize(cameraPosition - vWorld);

  // Shore distance is read at quarter-block steps so the foam stays pixel-blocky.
  vec2 cell = floor(p * 4.0) / 4.0 + 0.125;
  float shore = texture2D(uShore, (cell + ${SHORE_CELLS / 2}.0) / ${SHORE_CELLS}.0).r * ${SHORE_MAX}.0;
  float shallow = smoothstep(5.0, 0.6, shore);
  vec3 col = mix(uDeep, uShallow, shallow) * uLight;
  float fresnel = pow(1.0 - max(dot(n, view), 0.0), 3.0);
  col = mix(col, uSky, fresnel * 0.6);
  float facing = max(dot(n, normalize(uSun + view)), 0.0);
  col += uSunColor * pow(facing, 240.0) * 3.5;
  float twinkle = step(0.94, hash(floor(p * 3.0) + floor(uTime * 4.0)));
  col += uSunColor * twinkle * pow(facing, 30.0) * 2.5 * calm;

  float band = sin(shore * 3.4 - uTime * 1.8) * 0.5 + 0.5;
  float foam = clamp(step(shore, 0.55) + step(0.66, band) * smoothstep(1.9, 0.8, shore), 0.0, 1.0);
  col = mix(col, uFoam * uLight, foam * 0.9);
  float alpha = max(mix(0.94, 0.72, shallow), foam);

  float fog = smoothstep(uFogNear, uFogFar, dist);
  gl_FragColor = vec4(mix(col, uFogColor, fog), mix(alpha, 1.0, fog));
}`;

const flowVertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Pixel water for the spring, pond and falls: 8 pixels per block, streaks run along the flow.
const flowFragment = `
uniform float uTime, uFall, uLight;
uniform vec3 uDeep, uLightCol, uFoam;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 px = floor(vUv * 8.0);
  float flow = uFall > 0.5 ? floor(vUv.y * 8.0 + uTime * 14.0) : floor(vUv.y * 8.0 + uTime * 1.5);
  float streak = hash(vec2(px.x, flow * 0.25));
  vec3 col = mix(uDeep, uLightCol, step(0.62, streak));
  col = mix(col, uFoam, step(0.9, streak));
  float foot = uFall * (1.0 - smoothstep(0.0, 0.9, vUv.y));
  col = mix(col, uFoam, step(0.45, foot + hash(px + floor(uTime * 10.0)) * 0.4));
  gl_FragColor = vec4(col * uLight, 0.86);
}`;

function shoreTexture(island) {
  const n = SHORE_CELLS;
  const half = n / 2;
  const land = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) land[j * n + i] = island.isLand(i - half, j - half) ? 1 : 0;
  const data = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let best = SHORE_MAX;
      for (let dj = -SHORE_MAX; dj <= SHORE_MAX && best > 0; dj++) {
        for (let di = -SHORE_MAX; di <= SHORE_MAX; di++) {
          const x = i + di;
          const y = j + dj;
          if (x >= 0 && y >= 0 && x < n && y < n && land[y * n + x]) best = Math.min(best, Math.hypot(di, dj));
        }
      }
      data[j * n + i] = Math.round((best / SHORE_MAX) * 255);
    }
  }
  const texture = new THREE.DataTexture(data, n, n, THREE.RedFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// A flat rectangle of still water over block cells x0..x1, z0..z1, uv counted in blocks.
function surface(x0, x1, z0, z1, y) {
  const width = x1 - x0 + 1;
  const depth = z1 - z0 + 1;
  const geometry = new THREE.PlaneGeometry(width, depth);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(x0 + width / 2, y, z0 + depth / 2);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * depth);
  return geometry;
}

/** Sea around the island, the spring on the hill, its waterfall and the pond below. */
export function createWater(stage, island, sky, particles) {
  const { scene } = stage;
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: {
        uTime,
        uLight: sky.light,
        uShore: { value: shoreTexture(island) },
        uSun: { value: sky.sunDir },
        uSunColor: { value: sky.sunColor },
        uSky: { value: sky.horizon },
        uFogColor: { value: scene.fog.color },
        uFogNear: { value: scene.fog.near },
        uFogFar: { value: scene.fog.far },
        uDeep: { value: new THREE.Color('#1b6f8f') },
        uShallow: { value: new THREE.Color('#38c9c4') },
        uFoam: { value: new THREE.Color('#fffaf0') },
      },
      vertexShader: seaVertex,
      fragmentShader: seaFragment,
      transparent: true,
      depthWrite: false,
    }),
  );
  sea.position.y = WATER_Y;
  sea.renderOrder = 1;

  const flowUniforms = (fall) => ({
    uTime,
    uLight: sky.light,
    uFall: { value: fall },
    uDeep: { value: new THREE.Color('#2e8fd0') },
    uLightCol: { value: new THREE.Color('#5fc8f0') },
    uFoam: { value: new THREE.Color('#e8fbff') },
  });
  const flowMaterial = (fall) =>
    new THREE.ShaderMaterial({ uniforms: flowUniforms(fall), vertexShader: flowVertex, fragmentShader: flowFragment, transparent: true });

  const still = flowMaterial(0);
  const pond = new THREE.Mesh(surface(POND.x0, POND.x1, POND.z0, POND.z1, POND_Y), still);
  const spring = new THREE.Mesh(surface(CHANNEL.x0, CHANNEL.x1, CHANNEL.z0, CHANNEL.z1, CHANNEL_Y), still);

  const fallWidth = CHANNEL.x1 - CHANNEL.x0 + 1;
  const fallHeight = CHANNEL_Y - POND_Y;
  const fallGeometry = new THREE.PlaneGeometry(fallWidth, fallHeight);
  const fallUv = fallGeometry.attributes.uv;
  for (let i = 0; i < fallUv.count; i++) fallUv.setXY(i, fallUv.getX(i) * fallWidth, fallUv.getY(i) * fallHeight);
  const fall = new THREE.Mesh(fallGeometry, flowMaterial(1));
  fall.position.set(CHANNEL.x0 + fallWidth / 2, POND_Y + fallHeight / 2, CHANNEL.z1 + 1.06);

  scene.add(sea, pond, spring, fall);

  let splashDebt = 0;
  return {
    update(dt) {
      splashDebt += dt * SPLASH_RATE;
      while (splashDebt >= 1) {
        splashDebt -= 1;
        const color = SPLASH_COLORS[Math.floor(Math.random() * SPLASH_COLORS.length)];
        particles.emit(
          CHANNEL.x0 + Math.random() * fallWidth,
          POND_Y + 0.05,
          CHANNEL.z1 + 1.2 + Math.random() * 0.4,
          (Math.random() - 0.5) * 1.6,
          1.5 + Math.random() * 2,
          0.4 + Math.random() * 1.2,
          color,
          0.45 + Math.random() * 0.35,
          0.1 + Math.random() * 0.12,
          MOTION.splash,
        );
      }
    },
  };
}
