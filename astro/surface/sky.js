// Skies of the worlds with air: a coloured dome with the Sun's glow and haze bands, and clouds.
import * as THREE from 'three';
import { NOISE } from '../gfx/glsl.js';
import { seeded } from '../random.js';
import { canvasTexture } from './parts.js';

const RADIUS = 300;

const VERTEX = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSun;
uniform vec3 uGlow;
uniform vec3 uDiscColour;
uniform float uDisc;
uniform float uRise;
uniform vec3 uBandColour;
uniform float uBands;
varying vec3 vWay;
${NOISE}
void main() {
  vec3 way = normalize(vWay);
  float up = clamp(way.y * uRise + 0.1, 0.0, 1.0);
  vec3 colour = mix(uHorizon, uTop, pow(up, 0.7));
  if (uBands > 0.0) {
    float wave = fbm(vec3(way.x * 3.0, way.y * 12.0, way.z * 3.0), 5);
    float band = smoothstep(-0.1, 0.35, noise(vec3(1.0, way.y * 34.0 + wave * 2.5, 2.0)) + wave * 0.4);
    colour = mix(colour, uBandColour, band * uBands * (1.0 - smoothstep(0.04, 0.45, way.y)));
  }
  float near = max(dot(way, uSun), 0.0);
  colour += uGlow * (pow(near, 30.0) * 0.4 + pow(near, 400.0) * 0.8);
  colour = mix(colour, uDiscColour, smoothstep(1.0 - uDisc, 1.0 - uDisc * 0.7, near) * step(0.0000001, uDisc));
  gl_FragColor = vec4(colour, 1.0);
}
`;

/** setSun(direction) moves the Sun drawn in the dome. disc: its size, 0 for none. */
export function skyDome({
  top, horizon, glow = '#000000', sun = [0.4, 0.3, -0.8], disc = 0, discColour = '#ffffff', rise = 2.6,
  bandColour = '#ffffff', bands = 0,
}) {
  const uniforms = {
    uTop: { value: new THREE.Color(top) },
    uHorizon: { value: new THREE.Color(horizon) },
    uSun: { value: new THREE.Vector3(...sun).normalize() },
    uGlow: { value: new THREE.Color(glow) },
    uDiscColour: { value: new THREE.Color(discColour).multiplyScalar(2) },
    uDisc: { value: disc },
    uRise: { value: rise },
    uBandColour: { value: new THREE.Color(bandColour) },
    uBands: { value: bands },
  };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
  }));
  mesh.renderOrder = -1;
  mesh.userData.setSun = (direction) => uniforms.uSun.value.copy(direction).normalize();
  return mesh;
}

function puffTexture(seed) {
  const random = seeded(seed);
  return canvasTexture(256, 128, (g) => {
    for (let i = 0; i < 60; i += 1) {
      const x = 128 + (random() - 0.5) * 170;
      const y = 70 + (random() - 0.5) * 36;
      const radius = 14 + random() * 30 * (1 - Math.abs(x - 128) / 128);
      const fade = g.createRadialGradient(x, y, 0, x, y, radius);
      fade.addColorStop(0, 'rgba(255,255,255,0.55)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fade;
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** count drifting clouds of one colour between the heights low and high. Call update(dt). */
export function cloudPuffs({ colour, count, low, high, size, near = 14, far = 80, seed = 21, opacity = 1, speed = 0.1 }) {
  const random = seeded(seed);
  const textures = [puffTexture(seed), puffTexture(seed + 1), puffTexture(seed + 2)];
  const group = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures[i % textures.length], color: colour, transparent: true, depthWrite: false, fog: false, opacity,
    }));
    const away = near + random() * (far - near);
    const angle = Math.PI + (random() - 0.5) * 3.4;
    const width = size * (0.6 + random() * 0.9);
    sprite.position.set(Math.sin(angle) * away, low + random() * (high - low), Math.cos(angle) * away);
    sprite.scale.set(width, width * 0.45, 1);
    group.add(sprite);
  }
  return {
    group,
    // Clouds cross the view and come round again.
    update(dt) {
      for (const sprite of group.children) {
        sprite.position.x += speed * dt;
        if (sprite.position.x > far) sprite.position.x -= far * 2;
      }
    },
  };
}
