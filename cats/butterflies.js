import * as THREE from 'three';
import { gradientMap } from './toon.js';

const MAX = 32;
const PAPER = ['#ff9ec4', '#ffd166', '#9fd6ee', '#c7b3f5', '#ffb38a', '#b5e8a8'].map((hex) => new THREE.Color(hex));
const ROOM_FLIGHT = { center: new THREE.Vector3(0, 2.7, -1.6), amp: new THREE.Vector3(4.2, 0.9, 2.2) };
const JOIN_TIME = 1.6;

function wingGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.08, 0.2, 0.26, 0.22, 0.24, 0.06);
  shape.bezierCurveTo(0.23, -0.02, 0.2, -0.04, 0.12, -0.04);
  shape.bezierCurveTo(0.2, -0.1, 0.16, -0.2, 0.08, -0.17);
  shape.bezierCurveTo(0.03, -0.15, 0.01, -0.08, 0, 0);
  const right = new THREE.ShapeGeometry(shape, 10);
  right.rotateX(Math.PI / 2);
  const left = right.clone().scale(-1, 1, 1);
  const body = new THREE.CapsuleGeometry(0.012, 0.16, 4, 6).rotateX(Math.PI / 2);
  const parts = [right, left, body].map((g) => g.toNonIndexed());
  const merged = new THREE.BufferGeometry();
  const positions = [];
  const colors = [];
  for (const [n, part] of parts.entries()) {
    const p = part.attributes.position;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      const spot = Math.hypot(Math.abs(p.getX(i)) - 0.16, p.getZ(i) + 0.08) < 0.04;
      const shade = n === 2 ? 0.25 : spot ? 1.25 : 0.82 + Math.abs(p.getX(i)) * 0.9;
      colors.push(shade, shade, shade);
    }
  }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.computeVertexNormals();
  return merged;
}

function flapMaterial(uniforms) {
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aPhase;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float side = sign(transformed.x);
        float span = abs(transformed.x);
        float flap = 0.1 + 1.1 * (0.5 + 0.5 * sin(uTime * 15.0 + aPhase));
        transformed.x = side * span * cos(flap);
        transformed.y += span * sin(flap);`,
      );
  };
  material.customProgramCacheKey = () => 'cats-butterfly';
  return material;
}

const tmpMatrix = new THREE.Matrix4();
const tmpScale = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const flightPos = new THREE.Vector3();
const ORIGIN = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Paper butterflies: one is the menu cat's playmate, caught ones join a growing flock. */
export class Flock {
  constructor(scene) {
    this.uniforms = { uTime: { value: 0 } };
    const geometry = wingGeometry();
    const phases = new Float32Array(MAX).map(() => Math.random() * 20);
    geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    this.mesh = new THREE.InstancedMesh(geometry, flapMaterial(this.uniforms), MAX);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.birds = [];
    scene.add(this.mesh);
  }

  /** New butterfly steered by the caller until wander() frees it. */
  add() {
    const index = this.birds.length % MAX;
    const bird = { index, pos: new THREE.Vector3(), prev: new THREE.Vector3(), quat: new THREE.Quaternion(), free: false, join: 0, seed: Math.random() * 50, flight: ROOM_FLIGHT, scale: 1 };
    this.birds[index] = bird;
    this.mesh.count = Math.min(MAX, Math.max(this.mesh.count, index + 1));
    this.mesh.setColorAt(index, PAPER[index % PAPER.length]);
    this.mesh.instanceColor.needsUpdate = true;
    return bird;
  }

  wander(bird, flight = ROOM_FLIGHT) {
    bird.free = true;
    bird.join = 0;
    bird.flight = flight;
  }

  reset() {
    this.birds = [];
    this.mesh.count = 0;
  }

  flightPoint(bird, time, out) {
    const { center, amp } = bird.flight;
    const t = time * 0.35 + bird.seed;
    return out.set(
      center.x + amp.x * Math.sin(t * 0.7) * Math.cos(t * 0.23),
      center.y + amp.y * Math.sin(t * 1.3 + 1) + 0.08 * Math.sin(t * 9),
      center.z + amp.z * Math.sin(t * 0.9 + 2),
    );
  }

  update(dt, time) {
    this.uniforms.uTime.value = time;
    for (const bird of this.birds) {
      if (!bird) continue;
      if (bird.free) {
        bird.join = Math.min(1, bird.join + dt / JOIN_TIME);
        this.flightPoint(bird, time, flightPos);
        bird.pos.lerp(flightPos, bird.join * bird.join);
      }
      lookTarget.copy(bird.pos).sub(bird.prev);
      if (lookTarget.lengthSq() > 1e-8) {
        tmpMatrix.lookAt(lookTarget, ORIGIN, UP);
        bird.quat.setFromRotationMatrix(tmpMatrix);
      }
      tmpMatrix.compose(bird.pos, bird.quat, tmpScale.setScalar(bird.scale));
      this.mesh.setMatrixAt(bird.index, tmpMatrix);
      bird.prev.copy(bird.pos);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
