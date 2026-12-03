// Planet surfaces, cloud layers and the glowing air round them, all lit from one point (the Sun).
import * as THREE from 'three';

const VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vEast;
varying vec3 vCentre;
varying vec3 vAxis;
varying float vRadius;
void main() {
  vUv = uv;
  mat3 turn = mat3(modelMatrix);
  vNormal = turn * normal;
  vEast = turn * vec3(position.z, 0.0, -position.x + 1e-5);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vCentre = modelMatrix[3].xyz;
  vAxis = normalize(turn[1]);
  vRadius = length(turn[0]);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const SURFACE = /* glsl */ `
uniform sampler2D uMap;
uniform float uReady;
uniform vec3 uBase;
uniform vec3 uLight;
uniform float uFill;
uniform vec2 uTexel;
uniform float uBump;
uniform float uSoft;
uniform vec3 uRim;
uniform float uGlow;
#ifdef NIGHT
uniform sampler2D uNight;
#endif
#ifdef RINGED
uniform sampler2D uRing;
#endif
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vEast;
varying vec3 vCentre;
varying vec3 vAxis;
varying float vRadius;

void main() {
  vec4 tex = texture2D(uMap, vUv);
  vec3 colour = mix(uBase, tex.rgb, uReady);
  vec3 smoothN = normalize(vNormal);
  vec3 n = smoothN;
  if (uBump * uReady > 0.0) {
    vec3 east = normalize(vEast);
    vec3 north = cross(n, east);
    float dx = texture2D(uMap, vUv + vec2(uTexel.x, 0.0)).a - texture2D(uMap, vUv - vec2(uTexel.x, 0.0)).a;
    float dy = texture2D(uMap, vUv + vec2(0.0, uTexel.y)).a - texture2D(uMap, vUv - vec2(0.0, uTexel.y)).a;
    n = normalize(n - uBump * (dx * east + dy * north));
  }
  vec3 toLight = normalize(uLight - vWorld);
  vec3 toEye = normalize(cameraPosition - vWorld);
  float facing = dot(smoothN, toLight);
  float lit = clamp((dot(n, toLight) + uSoft) / (1.0 + uSoft), 0.0, 1.0) * smoothstep(-0.2, 0.1, facing);
  float day = smoothstep(-0.12, 0.28, facing);
  float shade = 1.0;
#ifdef RINGED
  // The shadow the rings drop on the clouds.
  float slope = dot(toLight, vAxis);
  float along = dot(vCentre - vWorld, vAxis) / slope;
  if (along > 0.0) {
    float r = length(vWorld + toLight * along - vCentre) / vRadius;
    shade -= texture2D(uRing, vec2((r - 1.2) / 1.2, 0.5)).a * 0.8;
  }
#endif
  vec3 result = colour * (lit * 1.35 * shade + uFill);
#ifdef OCEAN
  float glint = max(dot(smoothN, normalize(toLight + toEye)), 0.0);
  result += vec3(1.0, 0.9, 0.7) * (pow(glint, 160.0) * 0.7 + pow(glint, 18.0) * 0.08) * tex.a * uReady * day;
#endif
#ifdef NIGHT
  result += texture2D(uNight, vUv).rgb * (1.0 - day) * 1.5;
#endif
  float limb = pow(1.0 - clamp(dot(smoothN, toEye), 0.0, 1.0), 2.6);
  result += uRim * limb * (day * 1.1 + 0.04);
  result += vec3(0.4, 0.85, 1.0) * uGlow * pow(limb, 0.7);
  gl_FragColor = vec4(result, 1.0);
}
`;

const CLOUDS = /* glsl */ `
uniform sampler2D uMap;
uniform float uReady;
uniform vec3 uLight;
uniform float uFill;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  float cover = texture2D(uMap, vUv).a * uReady;
  vec3 toLight = normalize(uLight - vWorld);
  float facing = dot(normalize(vNormal), toLight);
  float lit = max(facing, 0.0) * 1.35 + uFill;
  vec3 dusk = mix(vec3(1.0, 0.6, 0.4), vec3(1.0), smoothstep(0.0, 0.35, facing));
  gl_FragColor = vec4(dusk * lit, cover * 0.92);
}
`;

// The air is brightest where the line of sight grazes the ground, and fades outwards.
const AIR = /* glsl */ `
uniform vec3 uColour;
uniform vec3 uLight;
uniform float uThickness;
varying vec3 vWorld;
varying vec3 vCentre;
varying float vRadius;
void main() {
  vec3 ray = normalize(vWorld - cameraPosition);
  vec3 closest = cameraPosition + ray * dot(vCentre - cameraPosition, ray);
  float ground = vRadius / (1.0 + uThickness);
  float height = (length(closest - vCentre) - ground) / (vRadius - ground);
  float glow = pow(clamp(1.0 - height, 0.0, 1.0), 2.2) * step(-0.05, height);
  float day = smoothstep(-0.3, 0.5, dot(normalize(closest - vCentre), normalize(uLight - vCentre)));
  gl_FragColor = vec4(uColour * glow * (day + 0.04), 1.0);
}
`;

const sphere = new THREE.SphereGeometry(1, 96, 64);
export const planetGeometry = () => sphere;
export const NIGHT_FILL = 0.04;

/** map: a baked { texture, ready }. light: a shared { value: Vector3 }, the point the light comes from. */
export function planetMaterial({ map, light, fill = { value: NIGHT_FILL }, base, bump = 0, soft = 0.04, rim, night, ocean, ring }) {
  const size = map.texture.image;
  const defines = {};
  if (night) defines.NIGHT = '';
  if (ocean) defines.OCEAN = '';
  if (ring) defines.RINGED = '';
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: SURFACE,
    defines,
    uniforms: {
      uMap: { value: map.texture },
      uReady: map.ready,
      uBase: { value: new THREE.Color(base) },
      uLight: light,
      uFill: fill,
      uTexel: { value: new THREE.Vector2(1 / size.width, 1 / size.height) },
      uBump: { value: bump },
      uSoft: { value: soft },
      uRim: { value: new THREE.Color(rim ?? '#000000') },
      uGlow: { value: 0 },
      uNight: { value: night ?? null },
      uRing: { value: ring ?? null },
    },
  });
}

export function cloudLayer(map, light, fill) {
  const mesh = new THREE.Mesh(sphere, new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: CLOUDS,
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: map.texture }, uReady: map.ready, uLight: light, uFill: fill },
  }));
  mesh.scale.setScalar(1.012);
  return mesh;
}

export function airShell(colour, light, thickness = 0.07) {
  const mesh = new THREE.Mesh(sphere, new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: AIR,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColour: { value: new THREE.Color(colour) }, uLight: light, uThickness: { value: thickness } },
  }));
  mesh.scale.setScalar(1 + thickness);
  return mesh;
}
