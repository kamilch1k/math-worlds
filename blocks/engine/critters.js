import * as THREE from 'three';
import { boxModel, approachAngle } from './shapes.js';
import { MOTION } from './particles.js';

// Little animals a biome's extras can add. Each returns { update(dt, time) }.
const matrix = new THREE.Matrix4();
const base = new THREE.Matrix4();
const flap = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const position = new THREE.Vector3();
const scale = new THREE.Vector3(1, 1, 1);
const up = new THREE.Vector3(0, 1, 0);
const between = ([min, max]) => min + Math.random() * (max - min);

// Two flat wings per animal in one instanced draw, flapping around the body's length axis.
function wingMesh(scene, count, span, chord, material) {
  const geometry = new THREE.BoxGeometry(span, span * 0.12, chord).translate(span / 2, 0, 0);
  const mesh = new THREE.InstancedMesh(geometry, material, count * 2);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    mesh,
    pose(i, at, heading, angle) {
      base.compose(at, rotation.setFromAxisAngle(up, heading), scale.set(1, 1, 1));
      for (const side of [0, 1]) {
        flap.makeRotationZ(side ? Math.PI - angle : angle);
        mesh.setMatrixAt(i * 2 + side, matrix.multiplyMatrices(base, flap));
      }
    },
  };
}

/** Butterflies (or moths, glow bugs) wandering around center within radius. */
export function createFlutter(scene, { count = 8, colors, center: [cx, cy, cz], radius = 9, height = 2.5, size = 0.22, speed = 0.35 }) {
  const wings = wingMesh(scene, count, size, size * 1.3, new THREE.MeshLambertMaterial({ emissive: '#222222' }));
  const flies = Array.from({ length: count }, (_, i) => {
    const color = new THREE.Color(colors[i % colors.length]);
    wings.mesh.setColorAt(i * 2, color);
    wings.mesh.setColorAt(i * 2 + 1, color);
    return { phase: Math.random() * 100, rate: speed * (0.7 + Math.random() * 0.6) };
  });
  const at = new THREE.Vector3();
  const path = (t, out) => out.set(
    cx + Math.sin(t * 0.9) * radius * 0.7 + Math.sin(t * 2.3) * radius * 0.2,
    cy + (Math.sin(t * 1.7) * 0.5 + Math.sin(t * 4.1) * 0.15 + 0.5) * height,
    cz + Math.cos(t * 0.7) * radius * 0.7 + Math.cos(t * 1.9) * radius * 0.2,
  );
  return {
    update(dt, time) {
      flies.forEach((fly, i) => {
        const t = time * fly.rate + fly.phase;
        path(t + 0.05, position);
        path(t, at);
        const heading = Math.atan2(position.x - at.x, position.z - at.z);
        wings.pose(i, at, heading, Math.sin(time * 14 + fly.phase) * 0.9);
      });
      wings.mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Birds circling high above center = [x, y, z]. */
export function createFlock(scene, { count = 5, color = '#ffffff', center: [cx, cy, cz], radius = 18, size = 0.7, speed = 0.16 }) {
  const wings = wingMesh(scene, count, size, size * 0.35, new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 }));
  const at = new THREE.Vector3();
  return {
    update(dt, time) {
      for (let i = 0; i < count; i++) {
        const angle = time * speed - i * 0.17 - (i % 2) * 0.05;
        const r = radius + (i % 3) * 1.6;
        at.set(cx + Math.sin(angle) * r, cy + Math.sin(time * 0.7 + i) * 0.8 + (i % 2), cz + Math.cos(angle) * r);
        wings.pose(i, at, angle + Math.PI / 2, 0.15 + Math.sin(time * 5 + i * 1.3) * 0.45);
      }
      wings.mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * Fish (or lava blobs) that jump out of the liquid now and then.
 * ring: { x, z, radius: [min, max], arc: [from, to] (radians, 0 = +z) }; parts: a boxModel facing +x.
 */
export function createLeapers(scene, particles, { count = 3, y, ring, parts, every = [2, 6], height = 2.2, length = 2.4, splash, glow = false }) {
  const pool = glow ? particles.glow : particles.lit;
  const colors = splash.map((hex) => new THREE.Color(hex));
  const jumpers = Array.from({ length: count }, () => {
    const body = boxModel(parts);
    body.visible = false;
    body.rotation.order = 'YZX';
    scene.add(body);
    return { body, wait: Math.random() * every[1], t: 0, from: new THREE.Vector3(), heading: 0 };
  });

  function splashAt(at) {
    for (let i = 0; i < 10; i++) {
      pool.emit(at.x, y + 0.1, at.z, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 3,
        colors[i % colors.length], 0.5 + Math.random() * 0.3, 0.16, MOTION.splash, glow ? 2 : 1);
    }
  }

  function start(jumper) {
    const angle = between(ring.arc);
    const radius = between(ring.radius);
    jumper.from.set(ring.x + Math.sin(angle) * radius, y, ring.z + Math.cos(angle) * radius);
    jumper.heading = Math.random() * Math.PI * 2;
    jumper.t = 0;
    jumper.body.visible = true;
    splashAt(jumper.from);
  }

  function fly(jumper, dt) {
    jumper.t += dt;
    const p = jumper.t / 1.1;
    const along = p * length;
    jumper.body.position.set(
      jumper.from.x + Math.cos(jumper.heading) * along,
      y - 0.2 + Math.sin(p * Math.PI) * height,
      jumper.from.z - Math.sin(jumper.heading) * along,
    );
    jumper.body.rotation.set(0, jumper.heading, Math.cos(p * Math.PI) * 1.1);
    if (p < 1) return;
    jumper.body.visible = false;
    jumper.wait = between(every);
    splashAt(jumper.body.position);
  }

  return {
    update(dt) {
      for (const jumper of jumpers) {
        if (jumper.body.visible) fly(jumper, dt);
        else if ((jumper.wait -= dt) <= 0) start(jumper);
      }
    },
  };
}

/**
 * Small animals ambling around their homes. animals: [{ parts (boxModel facing +z, feet at y = 0), at: [x, z] }].
 * ground(x, z) gives the surface height.
 */
export function createWanderers(scene, { animals, ground, radius = 1.6, scale: size = 1, speed = 0.7 }) {
  const walkers = animals.map(({ parts, at: [x, z] }) => {
    const body = boxModel(parts);
    body.scale.setScalar(size);
    body.position.set(x, ground(x, z), z);
    scene.add(body);
    return { body, home: { x, z }, goal: new THREE.Vector2(x, z), wait: Math.random() * 3, facing: Math.random() * 6 };
  });
  return {
    update(dt, time) {
      for (const walker of walkers) {
        const { body, goal, home } = walker;
        const dx = goal.x - body.position.x;
        const dz = goal.y - body.position.z;
        const left = Math.hypot(dx, dz);
        let bob = 0;
        if (left > 0.08) {
          const step = Math.min(left, speed * dt);
          body.position.x += (dx / left) * step;
          body.position.z += (dz / left) * step;
          walker.facing = Math.atan2(dx, dz);
          bob = Math.abs(Math.sin(time * 9)) * 0.08 * size;
        } else if ((walker.wait -= dt) <= 0) {
          walker.wait = 1.5 + Math.random() * 4;
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * radius;
          goal.set(home.x + Math.cos(angle) * r, home.z + Math.sin(angle) * r);
        }
        body.rotation.y = approachAngle(body.rotation.y, walker.facing, 6, dt);
        body.position.y = ground(body.position.x, body.position.z) + bob;
      }
    },
  };
}
