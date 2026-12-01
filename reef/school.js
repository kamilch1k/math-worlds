import * as THREE from 'three';
import { easeOutBack, setFacing } from './util.js';
import { buildSpecies } from './fish-species.js';
import { SCHOOL_HOME } from './layout.js';

const PER_SPECIES = 48;
const MAX_FISH = 160;
const NEIGHBOUR = 2.2;
const PERSONAL = 0.7;
const SPREAD = 2.4;
const FLOOR = 0.9;
const CEILING = 9;
const FREE_SWIM = 1.1;
const GROW_TIME = 0.7;
const SPEED = { roam: [1.0, 2.6], circle: [2.0, 3.4] };
const BASE_SCHOOL = 12;
// The ring of fish swims this far above the chest so the chest stays in view.
const CIRCLE_LIFT = 2;
const RING_RADIUS = 1.9;
const RING_STEP = 0.4;
// Sideways wander of the school; kept small so it never slides under the HUD.
const DRIFT = 1.4;
const MAX_CLIMB = 0.7;
// Seek the goal (desired velocity) rather than spring to it, so the flock settles instead of swinging metres past it.
const SEEK_RATE = 1.5;

/** Every fish in one flock (simple boids), drawn with one InstancedMesh per species. */
export function createSchool(scene) {
  const species = buildSpecies();
  const meshes = species.map((kind) => {
    const mesh = new THREE.InstancedMesh(kind.geometry, kind.material, PER_SPECIES);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.setAttribute('aSwim', new THREE.InstancedBufferAttribute(new Float32Array(PER_SPECIES * 2), 2));
    mesh.count = 0;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  const pos = new Float32Array(MAX_FISH * 3);
  const vel = new Float32Array(MAX_FISH * 3);
  const offset = new Float32Array(MAX_FISH * 3);
  const kind = new Uint8Array(MAX_FISH);
  const slot = new Uint8Array(MAX_FISH);
  const size = new Float32Array(MAX_FISH);
  const age = new Float32Array(MAX_FISH);
  let count = 0;
  let mode = 'roam';
  const circleCenter = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const p = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const m = new THREE.Matrix4();

  function add(k, from, velocity, grown) {
    const mesh = meshes[k];
    if (count >= MAX_FISH || mesh.count >= PER_SPECIES) return false;
    const i = count++;
    kind[i] = k;
    slot[i] = mesh.count++;
    size[i] = species[k].size * (0.85 + Math.random() * 0.3);
    age[i] = grown ? FREE_SWIM + GROW_TIME : 0;
    pos.set([from.x, from.y, from.z], i * 3);
    vel.set([velocity.x, velocity.y, velocity.z], i * 3);
    const a = Math.random() * Math.PI * 2;
    const r = Math.cbrt(Math.random()) * SPREAD;
    offset.set([Math.cos(a) * r, (Math.random() - 0.5) * SPREAD * 0.6, Math.sin(a) * r * 0.7], i * 3);
    const swim = mesh.geometry.attributes.aSwim;
    swim.setXY(slot[i], Math.random() * 6.28, 9 + Math.random() * 5);
    swim.needsUpdate = true;
    return true;
  }

  function reset(extra = 0) {
    count = 0;
    for (const mesh of meshes) mesh.count = 0;
    mode = 'roam';
    const v = new THREE.Vector3();
    for (let i = 0; i < BASE_SCHOOL + extra; i++) {
      const k = i < BASE_SCHOOL ? 0 : 1 + (i % (species.length - 1));
      p.set(SCHOOL_HOME.x + (Math.random() - 0.5) * 6, SCHOOL_HOME.y + (Math.random() - 0.5) * 2, SCHOOL_HOME.z + (Math.random() - 0.5) * 4);
      v.set(Math.random() - 0.5, 0, Math.random() - 0.5).setLength(1.5);
      add(k, p, v, true);
    }
  }

  function goalFor(i, t) {
    if (mode === 'circle') {
      const a = t * 0.75 + i * 2.399;
      const r = RING_RADIUS + (i % 4) * RING_STEP;
      goal.set(circleCenter.x + Math.cos(a) * r, circleCenter.y + CIRCLE_LIFT + Math.sin(i * 1.3) * 0.8, circleCenter.z + Math.sin(a) * r);
      return 2;
    }
    goal.set(
      SCHOOL_HOME.x + Math.sin(t * 0.21) * DRIFT + offset[i * 3],
      SCHOOL_HOME.y + Math.sin(t * 0.33) * 0.8 + offset[i * 3 + 1],
      SCHOOL_HOME.z + Math.cos(t * 0.17) * 1.5 + offset[i * 3 + 2],
    );
    return 0.8;
  }

  function steer(i, dt, t) {
    const ix = i * 3;
    let cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, sx = 0, sy = 0, sz = 0, n = 0;
    for (let j = 0; j < count; j++) {
      if (j === i) continue;
      const jx = j * 3;
      const dx = pos[jx] - pos[ix];
      const dy = pos[jx + 1] - pos[ix + 1];
      const dz = pos[jx + 2] - pos[ix + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > NEIGHBOUR * NEIGHBOUR) continue;
      n++;
      cx += dx;
      cy += dy;
      cz += dz;
      ax += vel[jx];
      ay += vel[jx + 1];
      az += vel[jx + 2];
      if (d2 < PERSONAL * PERSONAL) {
        const k = 1 / Math.max(d2, 0.01);
        sx -= dx * k;
        sy -= dy * k;
        sz -= dz * k;
      }
    }
    const gain = goalFor(i, t);
    let fx = ((goal.x - pos[ix]) * gain - vel[ix]) * SEEK_RATE + sx * 0.9;
    let fy = ((goal.y - pos[ix + 1]) * gain - vel[ix + 1]) * SEEK_RATE + sy * 0.9;
    let fz = ((goal.z - pos[ix + 2]) * gain - vel[ix + 2]) * SEEK_RATE + sz * 0.9;
    if (n > 0 && mode === 'roam') {
      fx += (cx / n) * 0.3 + (ax / n - vel[ix]) * 0.6;
      fy += (cy / n) * 0.3 + (ay / n - vel[ix + 1]) * 0.6;
      fz += (cz / n) * 0.3 + (az / n - vel[ix + 2]) * 0.6;
    }
    if (pos[ix + 1] < FLOOR) fy += (FLOOR - pos[ix + 1]) * 5;
    if (pos[ix + 1] > CEILING) fy -= (pos[ix + 1] - CEILING) * 5;
    vel[ix] += fx * dt;
    vel[ix + 1] += fy * dt;
    vel[ix + 2] += fz * dt;
    const [lo, hi] = SPEED[mode];
    const speed = Math.hypot(vel[ix], vel[ix + 1], vel[ix + 2]) || 1;
    const clamped = Math.min(hi, Math.max(lo, speed)) / speed;
    vel[ix] *= clamped;
    vel[ix + 1] = Math.min(MAX_CLIMB, Math.max(-MAX_CLIMB, vel[ix + 1] * clamped));
    vel[ix + 2] *= clamped;
  }

  function draw(i) {
    const ix = i * 3;
    p.set(pos[ix], pos[ix + 1], pos[ix + 2]);
    // Half the climb angle: fish stay mostly level even when rising.
    dir.set(vel[ix], vel[ix + 1] * 0.5, vel[ix + 2]).normalize();
    const grow = easeOutBack(Math.max(0, age[i] - 0.05) / GROW_TIME);
    setFacing(m, p, dir, size[i] * Math.max(grow, 0.001));
    meshes[kind[i]].setMatrixAt(slot[i], m);
  }

  reset(6);

  return {
    species,
    reset,
    // A new fish of species k pops out at from and swims up before joining the school.
    hatch(k, from) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, 1.4, 2);
      return add(k, from, v, false);
    },
    circle(center) {
      mode = 'circle';
      circleCenter.copy(center);
    },
    roam() {
      mode = 'roam';
    },
    update(dt, t) {
      for (let i = 0; i < count; i++) {
        age[i] += dt;
        if (age[i] > FREE_SWIM) steer(i, dt, t);
        else {
          const drag = 1 - dt * 1.2;
          vel[i * 3] *= drag;
          vel[i * 3 + 1] *= drag;
          vel[i * 3 + 2] *= drag;
        }
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        draw(i);
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
