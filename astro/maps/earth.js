// Earth: land from the outlines, coasts roughened and coloured by climate on the GPU, a cloud layer
// and the city lights of the night side.
import * as THREE from 'three';
import { LAND, LAKES, DESERTS, MOUNTAINS, CITIES } from './earth-outlines.js';
import { seeded } from '../random.js';

const WIDTH = 1024;
const HEIGHT = 512;

const x = (lon) => ((lon + 180) / 360) * WIDTH;
const y = (lat) => ((90 - lat) / 180) * HEIGHT;

function blackCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, WIDTH, HEIGHT);
  return { canvas, g };
}

function mapTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

// Outlines past 180° are drawn a second time on the far left, where they come back round.
function polygon(g, points, colour) {
  g.fillStyle = colour;
  for (const shift of [0, -360]) {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(x(points[i] + shift), y(points[i + 1]));
    g.closePath();
    g.fill();
  }
}

function softOval(g, [lon, lat, halfLon, halfLat], rgb) {
  g.save();
  g.translate(x(lon), y(lat));
  g.scale((halfLon / 360) * WIDTH, (halfLat / 180) * HEIGHT);
  const fade = g.createRadialGradient(0, 0, 0.2, 0, 0, 1.25);
  fade.addColorStop(0, `rgba(${rgb},1)`);
  fade.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fade;
  g.fillRect(-1.3, -1.3, 2.6, 2.6);
  g.restore();
}

// Red: land. Green: desert. Blue: mountains.
function landMask() {
  const { canvas, g } = blackCanvas();
  for (const points of LAND) polygon(g, points, '#f00');
  g.globalCompositeOperation = 'lighter';
  for (const desert of DESERTS) softOval(g, desert, '0,255,0');
  for (const range of MOUNTAINS) softOval(g, range, '0,0,255');
  g.globalCompositeOperation = 'source-over';
  for (const points of LAKES) polygon(g, points, '#000');
  return mapTexture(canvas);
}

function cityLights() {
  const { canvas, g } = blackCanvas();
  const random = seeded(7);
  const dot = (lat, lon, radius, alpha) => {
    g.fillStyle = `rgba(255,${170 + Math.floor(random() * 60)},90,${alpha})`;
    g.beginPath();
    g.arc(x(lon), y(lat), radius, 0, Math.PI * 2);
    g.fill();
  };
  g.globalCompositeOperation = 'lighter';
  for (const [lat, lon] of CITIES) {
    dot(lat, lon, 2.6, 0.55);
    dot(lat, lon, 1.2, 1);
    for (let i = 0; i < 22; i += 1) {
      const spread = random() ** 2 * 7;
      const angle = random() * Math.PI * 2;
      dot(lat + Math.sin(angle) * spread * 0.7, lon + Math.cos(angle) * spread, 0.6 + random() * 0.7, 0.35);
    }
  }
  const texture = mapTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Alpha marks water, which glints under the Sun.
const SURFACE = /* glsl */ `
uniform sampler2D uMask;

vec3 maskAt(vec3 q) {
  vec2 uv = vec2(lonOf(q) / 360.0 + 0.5, latOf(q) / 180.0 + 0.5);
  return textureLod(uMask, uv, 0.0).rgb;
}

vec4 paint(vec3 p, vec2 uv) {
  vec3 warp = vec3(fbm(p * 11.0, 4), fbm(p * 11.0 + 31.0, 4), fbm(p * 11.0 + 57.0, 4));
  vec3 q = normalize(p + warp * 0.02);
  vec3 mask = maskAt(q);
  float land = smoothstep(0.4, 0.6, mask.r + noise(p * 60.0) * 0.22);
  float lat = latOf(p) + fbm(p * 5.0, 3) * 8.0;
  float far = abs(lat);

  // Shallow water follows the coasts.
  float shore = 0.0;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.047;
    shore += maskAt(normalize(q + vec3(cos(a), sin(a), cos(a + 2.1)) * 0.022)).r;
  }
  shore /= 6.0;
  vec3 sea = mix(vec3(0.015, 0.11, 0.29), vec3(0.03, 0.21, 0.44), 0.5 + fbm(p * 3.0, 4));
  sea = mix(sea, vec3(0.06, 0.42, 0.55), smoothstep(0.05, 0.45, shore) * 0.7);

  float patches = fbm(p * 14.0, 5);
  vec3 ground = mix(vec3(0.2, 0.37, 0.12), vec3(0.42, 0.46, 0.2), smoothstep(-0.15, 0.3, patches));
  float jungle = max(max(spot(q, -4.0, -62.0, 14.0), spot(q, 1.0, 21.0, 11.0)), max(spot(q, 1.0, 113.0, 16.0), spot(q, 15.0, 101.0, 8.0)));
  ground = mix(ground, vec3(0.06, 0.26, 0.09), jungle);
  ground = mix(ground, vec3(0.12, 0.27, 0.16), smoothstep(47.0, 56.0, far));
  ground = mix(ground, vec3(0.45, 0.42, 0.32), smoothstep(62.0, 70.0, far));
  float dry = clamp(mask.g * 1.5 + patches * 0.4 - 0.1, 0.0, 1.0);
  ground = mix(ground, mix(vec3(0.86, 0.69, 0.43), vec3(0.68, 0.45, 0.26), smoothstep(-0.2, 0.35, fbm(p * 23.0, 4))), dry);
  float high = clamp(mask.b * 1.3 + fbm(p * 40.0, 4) * 0.8 - 0.35, 0.0, 1.0);
  ground = mix(ground, vec3(0.43, 0.34, 0.26), high);
  ground = mix(ground, vec3(0.93), smoothstep(0.78, 0.98, high + fbm(p * 70.0, 3) * 0.5));
  ground *= 0.92 + noise(p * 120.0) * 0.25;

  // Ice: Greenland, Antarctica, the far north and the frozen Arctic sea.
  float ice = max(spot(q, 74.0, -40.0, 12.0), smoothstep(71.0, 76.0, far));
  ice = max(ice, step(lat, -62.0));
  ground = mix(ground, vec3(0.91, 0.94, 0.97), ice);
  float floes = smoothstep(77.0, 83.0, far + fbm(p * 18.0, 4) * 9.0);
  sea = mix(sea, vec3(0.86, 0.91, 0.95), floes);

  return vec4(mix(sea, ground, land), (1.0 - land) * (1.0 - floes));
}
`;

// Alpha is how thick the cloud is.
const CLOUDS = /* glsl */ `
// Winds p round a storm centre.
vec3 swirl(vec3 p, float lat, float lon, float size, float turn) {
  vec3 centre = place(lat, lon);
  float pull = turn * (1.0 - smoothstep(0.0, size, arc(p, lat, lon)));
  return p * cos(pull) + cross(centre, p) * sin(pull) + centre * dot(centre, p) * (1.0 - cos(pull));
}

vec4 paint(vec3 p, vec2 uv) {
  vec3 q = swirl(p, 48.0, -35.0, 24.0, 3.2);
  q = swirl(q, -50.0, 60.0, 28.0, -3.0);
  q = swirl(q, 45.0, 160.0, 22.0, 2.8);
  q = swirl(q, -45.0, -120.0, 26.0, -2.8);
  q = swirl(q, 16.0, 130.0, 12.0, 4.0);
  vec3 warp = vec3(fbm(q * 3.0, 4), fbm(q * 3.0 + 11.0, 4), fbm(q * 3.0 + 23.0, 4));
  float n = fbm(vec3(q.x, q.y * 2.4, q.z) * 3.4 + warp * 1.4, 7);
  float lat = abs(latOf(p));
  float belt = 0.14 * exp(-pow((lat - 6.0) / 8.0, 2.0)) + 0.16 * exp(-pow((lat - 52.0) / 14.0, 2.0))
    - 0.12 * exp(-pow((lat - 24.0) / 9.0, 2.0));
  float cover = smoothstep(0.04, 0.6, n + belt);
  return vec4(vec3(1.0), cover * (0.82 + 0.18 * noise(q * 40.0)));
}
`;

export function earthMaps(baker) {
  return {
    surface: baker.bake(SURFACE, { width: 1536, height: 768, uniforms: { uMask: { value: landMask() } } }),
    clouds: baker.bake(CLOUDS),
    night: cityLights(),
  };
}
