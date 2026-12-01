import * as THREE from 'three';

const SUN_DIR = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();
const SHADOW_SIZE = 2048;
const SHADOW_REACH = 21;
const DUSK_SPEED = 0.6;

// Golden hour, and the warmer dusk the round-end shot fades into.
const DAY = {
  zenith: '#4a86e0', band: '#f6a8a4', horizon: '#ffcf8f', glow: '#ff9d52', disc: '#fff3c8',
  sun: '#ffd9a6', sunPower: 3.1, sky: '#b4cfff', ground: '#7c6a45', skyPower: 1.25, light: 1,
};
const DUSK = {
  zenith: '#26306e', band: '#c0638a', horizon: '#ff9f78', glow: '#ff6a40', disc: '#ffc088',
  sun: '#ffa070', sunPower: 1.7, sky: '#8a98dc', ground: '#5a4448', skyPower: 0.85, light: 0.68,
};

const vertexShader = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = `
uniform vec3 uZenith, uBand, uHorizon, uGlow, uDisc, uSun;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uBand, smoothstep(0.0, 0.16, h));
  col = mix(col, uZenith, smoothstep(0.1, 0.55, h));
  float s = max(dot(d, uSun), 0.0);
  col += uGlow * (pow(s, 8.0) * 0.6 + s * s * 0.15) * smoothstep(-0.2, 0.15, d.y);
  // A square sun, drawn in the sun's own tangent plane.
  vec3 right = normalize(cross(uSun, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, uSun);
  vec2 q = vec2(dot(d, right), dot(d, up));
  float disc = step(max(abs(q.x), abs(q.y)), 0.045) * step(0.0, dot(d, uSun));
  float halo = step(max(abs(q.x), abs(q.y)), 0.07) * step(0.0, dot(d, uSun)) * 0.35;
  col = mix(col, uDisc * 3.0, max(disc, halo));
  gl_FragColor = vec4(col, 1.0);
}`;

function palette(spec) {
  const out = {};
  for (const [name, value] of Object.entries(spec)) out[name] = typeof value === 'string' ? new THREE.Color(value) : value;
  return out;
}

/** Sky dome, sun, ambient light and fog, with a dusk control for the round-end shot. */
export function createSky(stage) {
  const { scene } = stage;
  const day = palette(DAY);
  const dusk = palette(DUSK);
  const uniforms = {
    uZenith: { value: day.zenith.clone() },
    uBand: { value: day.band.clone() },
    uHorizon: { value: day.horizon.clone() },
    uGlow: { value: day.glow.clone() },
    uDisc: { value: day.disc.clone() },
    uSun: { value: SUN_DIR },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 16),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  dome.renderOrder = -1;

  // Far enough that a phone's pulled-back menu camera still sees the island clearly.
  scene.fog = new THREE.Fog(day.horizon.clone(), 140, 360);

  const sun = new THREE.DirectionalLight(day.sun.clone(), day.sunPower);
  sun.position.copy(SUN_DIR).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 10, far: 120 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;

  const hemi = new THREE.HemisphereLight(day.sky.clone(), day.ground.clone(), day.skyPower);
  scene.add(dome, sun, sun.target, hemi);

  // Overall daylight for the custom water shaders (1 = golden hour, lower at dusk).
  const light = { value: 1 };
  let amount = 0;
  let goal = 0;

  function apply() {
    uniforms.uZenith.value.lerpColors(day.zenith, dusk.zenith, amount);
    uniforms.uBand.value.lerpColors(day.band, dusk.band, amount);
    uniforms.uHorizon.value.lerpColors(day.horizon, dusk.horizon, amount);
    uniforms.uGlow.value.lerpColors(day.glow, dusk.glow, amount);
    uniforms.uDisc.value.lerpColors(day.disc, dusk.disc, amount);
    scene.fog.color.copy(uniforms.uHorizon.value);
    sun.color.lerpColors(day.sun, dusk.sun, amount);
    sun.intensity = THREE.MathUtils.lerp(day.sunPower, dusk.sunPower, amount);
    hemi.color.lerpColors(day.sky, dusk.sky, amount);
    hemi.groundColor.lerpColors(day.ground, dusk.ground, amount);
    hemi.intensity = THREE.MathUtils.lerp(day.skyPower, dusk.skyPower, amount);
    light.value = THREE.MathUtils.lerp(day.light, dusk.light, amount);
  }

  return {
    sunDir: SUN_DIR,
    light,
    horizon: uniforms.uHorizon.value,
    sunColor: sun.color,
    setDusk(value) {
      goal = value;
    },
    update(dt) {
      if (amount === goal) return;
      const step = DUSK_SPEED * dt;
      amount = Math.abs(goal - amount) <= step ? goal : amount + Math.sign(goal - amount) * step;
      apply();
    },
  };
}
