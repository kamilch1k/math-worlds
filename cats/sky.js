import * as THREE from 'three';

const SKY_Z = -9;
const SKY_SIZE = [30, 14];
const SKY_CENTER_Y = 4;

// Sunset seen through the window: gradient, low sun, drifting clouds, two rows of city with lit windows.
const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vPos;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
  void main() {
    float y = vPos.y;
    vec3 col = mix(lin(vec3(1.0, 0.78, 0.52)), lin(vec3(1.0, 0.6, 0.62)), smoothstep(1.0, 3.6, y));
    col = mix(col, lin(vec3(0.55, 0.5, 0.86)), smoothstep(3.4, 7.5, y));
    vec2 sun = vec2(1.4, 2.0);
    float d = length(vPos - sun);
    col += lin(vec3(1.0, 0.82, 0.55)) * (smoothstep(0.62, 0.58, d) * 1.2 + exp(-d * 1.4) * 0.35);
    float c = fbm(vec2(vPos.x * 0.35 + uTime * 0.012, vPos.y * 1.1));
    float band = smoothstep(2.4, 3.4, y) * (1.0 - smoothstep(5.0, 6.5, y));
    float cloud = smoothstep(0.5, 0.68, c) * band;
    vec3 cloudCol = mix(lin(vec3(1.0, 0.7, 0.74)), lin(vec3(1.0, 0.9, 0.8)), smoothstep(0.55, 0.8, c));
    col = mix(col, cloudCol, cloud * 0.85);
    float fx = vPos.x * 1.6;
    float far = 1.35 + hash(floor(fx)) * 0.9;
    if (y < far) col = mix(col, lin(vec3(0.86, 0.6, 0.74)), 0.8);
    float nx = vPos.x * 0.9 + 0.3;
    float id = floor(nx);
    float edge = fract(nx);
    float near = 1.1 + hash(id + 7.0) * 1.0 + step(0.8, hash(id + 3.0)) * 0.5;
    if (y < near && edge > 0.06 && edge < 0.94) {
      col = lin(vec3(0.5, 0.33, 0.52));
      vec2 g = vec2(edge * 5.0, y * 5.0);
      vec2 cell = floor(g);
      vec2 f = fract(g);
      float win = step(0.3, f.x) * step(f.x, 0.7) * step(0.3, f.y) * step(f.y, 0.75);
      float lit = step(0.55, hash2(cell + id * 13.1));
      float flicker = 0.8 + 0.2 * sin(uTime * 0.7 + hash2(cell) * 40.0);
      col = mix(col, lin(vec3(1.0, 0.86, 0.52)) * 1.5 * flicker, win * lit * step(y, near - 0.15));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

const SKY_VERTEX = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = (modelMatrix * vec4(position, 1.0)).xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Soft warm beam: brightest near the window, fading toward the floor and at its edges.
const SHAFT_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
    float fade = smoothstep(0.0, 0.7, vUv.y) * (0.85 + 0.15 * sin(uTime * 0.6 + vUv.x * 6.0));
    gl_FragColor = vec4(vec3(1.0, 0.7, 0.45) * edge * fade * 0.08, 1.0);
  }
`;

const SHAFT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function addShafts(scene, uniforms) {
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SHAFT_VERTEX,
    fragmentShader: SHAFT_FRAGMENT,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [x, w] of [[-1.2, 1.7], [0.9, 2.2]]) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(w, 6.5), material);
    shaft.position.set(x + 0.6, 2.2, -3.4);
    shaft.rotation.set(-1.0, 0.18, 0.12);
    scene.add(shaft);
  }
}

/** The view through the window plus light beams falling into the room. */
export function addSky(scene) {
  const uniforms = { uTime: { value: 0 } };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(...SKY_SIZE),
    new THREE.ShaderMaterial({ uniforms, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT }),
  );
  sky.position.set(0, SKY_CENTER_Y, SKY_Z);
  scene.add(sky);
  addShafts(scene, uniforms);
  return {
    update(time) {
      uniforms.uTime.value = time;
    },
  };
}
