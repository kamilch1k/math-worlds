// Far things that are not a planet round a star: the giant star Betelgeuse beside our tiny Sun,
// and planets drifting alone in the dark.
import * as THREE from 'three';
import { SYSTEMS } from '../../core/topics/astro/data.js';
import { local } from '../../core/i18n.js';
import { NOISE } from '../gfx/glsl.js';
import { TEXT } from '../text.js';
import { blankScene, addStar, addPlanet, glow } from './common.js';

const GIANT_RADIUS = 3.5;
const GIANT = { deep: '#5c0a02', mid: '#d8420c', hot: '#ffb04a', cells: 1.6, power: 1.2, spots: 0.45, reach: 1.9 };
const SUN_AT = new THREE.Vector3(3.8, -1.5, 0);

export function betelgeuse() {
  const scene = blankScene({ halfW: 5, halfH: 4.1, pitch: 0.03 });
  const dust = glow([[0, 'rgba(255,120,40,0.45)'], [0.45, 'rgba(170,40,20,0.16)'], [0.75, 'rgba(110,30,60,0.07)'], [1, 'rgba(0,0,0,0)']], 12);
  dust.position.set(-1.2, 0, -1);
  const giant = addStar(scene, GIANT, GIANT_RADIUS);
  giant.group.position.x = -1.2;

  // At the same scale the Sun is only a spark, so a ring shows where to look.
  const width = (GIANT_RADIUS * 2) / SYSTEMS.betelgeuse.sunWidths;
  const sun = glow([[0, '#ffffff'], [0.3, '#fff0a0'], [0.6, 'rgba(255,200,70,0.35)'], [1, 'rgba(0,0,0,0)']], width * 6);
  const ring = glow([[0.74, 'rgba(0,0,0,0)'], [0.82, '#7ff6ff'], [0.92, 'rgba(127,246,255,0.6)'], [1, 'rgba(0,0,0,0)']], 0.7);
  sun.position.copy(SUN_AT);
  ring.position.copy(SUN_AT);
  scene.group.add(dust, sun, ring);

  scene.labels.push({ kind: 'name', at: (out) => out.copy(SUN_AT).setY(SUN_AT.y - 0.45), text: () => [local(TEXT.sunScale)] });
  scene.updates.push((dt, time) => {
    // A giant star slowly breathes.
    giant.group.scale.setScalar(GIANT_RADIUS * (1 + Math.sin(time * 0.5) * 0.02));
    giant.update(time * 0.4);
    ring.scale.setScalar(0.7 + Math.sin(time * 3) * 0.07);
  });
  scene.note = TEXT.starDrawing;
  scene.bloom = 0.6;
  return scene;
}

const AURORA = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
${NOISE}
void main() {
  float round = vUv.x * 6.2831853;
  float fold = noise(vec3(cos(round) * 5.0, sin(round) * 5.0, uTime * 0.35));
  float rays = 0.55 + noise(vec3(cos(round) * 26.0, sin(round) * 26.0, uTime * 0.6)) * 1.2;
  float high = vUv.y - fold * 0.35;
  float curtain = smoothstep(0.0, 0.12, high) * exp(-max(high, 0.0) * 4.0) * max(rays, 0.0);
  vec3 colour = mix(vec3(0.1, 1.0, 0.55), vec3(0.6, 0.2, 1.0), smoothstep(0.15, 0.6, high));
  gl_FragColor = vec4(colour * curtain * 0.9, 1.0);
}
`;

// Northern lights: a wavy curtain standing in a circle round a pole.
function aurora(scene, y, radius, height) {
  const uniforms = { uTime: { value: 0 } };
  const curtain = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.08, radius, height, 120, 1, true),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AURORA,
    }),
  );
  curtain.position.y = y + (Math.sign(y) * height) / 2;
  if (y < 0) curtain.rotation.x = Math.PI;
  scene.updates.push((dt, time) => { uniforms.uTime.value = time; });
  return curtain;
}

// [map, radius, position]
const LONERS = [['ice', 0.5, [-3.5, 1.5, -3]], ['grey', 0.34, [3.9, 1.8, -5]], ['rust', 0.27, [-2.6, -1.8, -1]]];

export function rogue(maps) {
  const scene = blankScene({ halfW: 4.4, halfH: 3, pitch: 0.12 });
  // No star of their own: only starlight from far away, catching one edge.
  const light = { value: new THREE.Vector3(-300, 130, -70) };
  const big = addPlanet(scene, maps, 'night', 1.95, light, 0.09);
  big.root.position.set(0.4, -0.25, 0);
  const north = aurora(scene, 0.85, 0.53, 0.2);
  const south = aurora(scene, -0.88, 0.47, 0.14);
  big.root.add(north, south);
  big.root.rotation.set(0.38, 0, -0.2);
  const others = LONERS.map(([kind, radius, at]) => {
    const planet = addPlanet(scene, maps, kind, radius, light, 0.1);
    planet.root.position.set(...at);
    return { planet, y: at[1] };
  });
  scene.updates.push((dt, time) => {
    big.ball.rotation.y += dt * 0.07;
    others.forEach(({ planet, y }, i) => {
      planet.ball.rotation.y += dt * 0.05;
      planet.root.position.y = y + Math.sin(time * 0.25 + i * 2) * 0.12;
    });
  });
  scene.bloom = 0.55;
  return scene;
}
