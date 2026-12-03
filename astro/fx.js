// Reactions drawn over every scene: a rocket flying by, bursts of stars and a lazy comet.
// They live in the stage's overlay, so a scene change never cuts them off.
import * as THREE from 'three';
import { glowSprite, glowTexture } from './solar/overlays.js';

const DEPTH = 12;
const SPARKS = 420;
const FLIGHT = 1.5;

// Flat two-tone shading, so the rocket needs no lights.
const toon = (colour) => new THREE.ShaderMaterial({
  uniforms: { uColour: { value: new THREE.Color(colour) } },
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColour;
    varying vec3 vNormal;
    void main() {
      float lit = dot(normalize(vNormal), normalize(vec3(-0.5, 0.7, 0.6)));
      gl_FragColor = vec4(uColour * (0.55 + 0.55 * smoothstep(-0.2, 0.7, lit)), 1.0);
      #include <colorspace_fragment>
    }
  `,
});

// About 2 units long, nose along +y.
function rocketModel() {
  const group = new THREE.Group();
  const add = (geometry, colour, y, x = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, toon(colour));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(0.34, 0.4, 1.1, 24), '#f4f6ff', 0);
  add(new THREE.ConeGeometry(0.34, 0.6, 24), '#ff5a4e', 0.85);
  add(new THREE.SphereGeometry(0.17, 16, 12), '#5fd8ff', 0.16, 0, 0.3);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const fin = add(new THREE.BoxGeometry(0.08, 0.55, 0.4), '#ff5a4e', -0.5, Math.sin(a) * 0.48, Math.cos(a) * 0.48);
    fin.rotation.y = a;
  }
  const flame = add(new THREE.ConeGeometry(0.24, 0.8, 16).rotateX(Math.PI), '#ffb52e', -0.95);
  return { group, flame };
}

export function createFx(stage) {
  const { overlay, view } = stage;
  const root = new THREE.Group();
  overlay.scene.add(root);
  const { group: rocket, flame } = rocketModel();
  rocket.visible = false;
  root.add(rocket);
  const comet = glowSprite(glowTexture([[0, '#ffffff'], [0.3, 'rgba(150,215,255,0.8)'], [1, 'rgba(0,0,0,0)']]), 1);
  comet.visible = false;
  root.add(comet);

  const positions = new Float32Array(SPARKS * 3);
  const colours = new Float32Array(SPARKS * 3);
  const sparks = Array.from({ length: SPARKS }, () => ({ velocity: new THREE.Vector3(), life: 0, colour: new THREE.Color() }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 0.2,
    map: glowTexture([[0, '#ffffff'], [0.4, 'rgba(255,255,255,0.8)'], [1, 'rgba(0,0,0,0)']]),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  root.add(points);

  const centre = new THREE.Vector3();
  let width = 1;
  let height = 1;
  let unit = 1;
  let next = 0;
  let flight = null;
  let tail = null;
  let bursts = [];

  // Where the free part of the screen is, on the overlay's plane.
  function measure() {
    unit = overlay.pixelToWorld(DEPTH);
    width = view.freeWidth * unit;
    height = view.freeHeight * unit;
    centre.set(-(view.width - view.freeWidth) * unit * 0.5, (view.height - view.freeHeight) * unit * 0.5, -DEPTH);
  }

  const inView = (out, x, y) => out.set(centre.x + x * width, centre.y + y * height, -DEPTH);

  function spark(at, colour, speed, life) {
    const item = sparks[next];
    const angle = Math.random() * Math.PI * 2;
    const push = Math.random() * speed;
    item.velocity.set(Math.cos(angle) * push, Math.sin(angle) * push, 0);
    item.life = life * (0.5 + Math.random() * 0.5);
    item.colour.set(colour);
    at.toArray(positions, next * 3);
    next = (next + 1) % SPARKS;
  }

  const at = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const path = (out, k) => inView(out, -0.56 + k * 1.12, -0.34 + Math.sin(k * Math.PI * 0.85) * 0.5 + k * 0.18);

  function updateRocket(dt) {
    flight.t += dt / FLIGHT;
    if (flight.t >= 1) {
      flight = null;
      rocket.visible = false;
      return;
    }
    path(at, flight.t);
    path(ahead, flight.t + 0.02);
    rocket.position.copy(at);
    rocket.rotation.set(0, flight.t * 7, Math.atan2(ahead.y - at.y, ahead.x - at.x) - Math.PI / 2, 'ZYX');
    rocket.scale.setScalar(Math.min(width, height) * 0.075);
    flame.scale.y = 0.8 + Math.random() * 0.5;
    for (let i = 0; i < 3; i += 1) spark(at, i ? '#ffb347' : '#8fe8ff', 0.5, 0.7);
  }

  function updateComet(dt) {
    tail.t += dt / 1.8;
    if (tail.t >= 1) {
      tail = null;
      comet.visible = false;
      return;
    }
    inView(at, 0.55 - tail.t * 1.1, 0.4 - tail.t * 0.22);
    comet.position.copy(at);
    comet.scale.setScalar(Math.min(width, height) * 0.1);
    spark(at, '#9fd8ff', 0.2, 0.8);
  }

  measure();
  stage.onResize(measure);

  return {
    flyBy() {
      flight = { t: 0 };
      rocket.visible = true;
    },
    comet() {
      tail = { t: 0 };
      comet.visible = true;
    },
    // count fireworks, one after another.
    party(count = 6) {
      const tints = ['#ffe27a', '#7ff6ff', '#ff9ad5', '#9dffb0', '#b69bff'];
      bursts = Array.from({ length: count }, (_, i) => ({ wait: i * 0.35, colour: tints[i % tints.length] }));
    },
    clear() {
      flight = null;
      tail = null;
      bursts = [];
      rocket.visible = false;
      comet.visible = false;
      for (const item of sparks) item.life = 0;
    },
    update(dt) {
      if (flight) updateRocket(dt);
      if (tail) updateComet(dt);
      for (const burst of bursts) burst.wait -= dt;
      for (const burst of bursts.filter((b) => b.wait <= 0)) {
        inView(at, (Math.random() - 0.5) * 0.8, (Math.random() - 0.2) * 0.55);
        for (let i = 0; i < 60; i += 1) spark(at, burst.colour, 2.4, 1.5);
      }
      bursts = bursts.filter((b) => b.wait > 0);
      sparks.forEach((item, i) => {
        item.life = Math.max(0, item.life - dt);
        positions[i * 3] += item.velocity.x * dt;
        positions[i * 3 + 1] += item.velocity.y * dt;
        const fade = Math.min(1, item.life * 2);
        colours[i * 3] = item.colour.r * fade;
        colours[i * 3 + 1] = item.colour.g * fade;
        colours[i * 3 + 2] = item.colour.b * fade;
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
  };
}
