// The Sun, planets and Moon as 3D objects of radius 1 (scale the root to size them).
// The same builder makes the planets that hang in the skies of the surface scenes.
import * as THREE from 'three';
import { VIEW, ORDER } from './catalog.js';
import { createStar } from './gfx/sun.js';
import { planetMaterial, planetGeometry, cloudLayer, airShell, NIGHT_FILL } from './gfx/planet-material.js';
import { ringMesh, saturnProfile, uranusProfile } from './gfx/rings.js';

const FACE_RATE = 2.5;
const RING_LEAN = { saturn: 0.34, uranus: 0.55 };

const LOOKS = {
  mercury: { bump: 0.9 },
  venus: { soft: 0.2, rim: '#7a5a28', air: '#c99a45' },
  moon: { bump: 0.8 },
  mars: { bump: 0.7, rim: '#5a2a18', air: '#a5502c' },
  jupiter: { soft: 0.14, rim: '#3a342c' },
  saturn: { soft: 0.14, rim: '#3a3020', rings: saturnProfile },
  uranus: { soft: 0.16, rim: '#1d5560', air: '#2f8f9a', rings: uranusProfile },
  neptune: { soft: 0.14, rim: '#143a80', air: '#2457c8' },
};

function earthParts(maps, light, fill) {
  const { surface, clouds, night } = maps.earth;
  const mesh = new THREE.Mesh(planetGeometry(), planetMaterial({
    map: surface, light, fill, base: '#14457a', ocean: true, night, rim: '#1c55b0',
  }));
  const cloud = cloudLayer(clouds, light, fill);
  return { mesh, extras: [cloud], air: '#3f86ff', cloud };
}

function planetParts(id, maps, light, fill) {
  if (id === 'earth') return earthParts(maps, light, fill);
  const look = LOOKS[id];
  const ring = look.rings?.();
  const mesh = new THREE.Mesh(planetGeometry(), planetMaterial({
    map: maps.get(id, false),
    light,
    fill,
    base: VIEW[id].colour,
    bump: look.bump,
    soft: look.soft,
    rim: look.rim,
    ring: id === 'saturn' ? ring : null,
  }));
  return { mesh, extras: [], air: look.air, ring: ring && ringMesh(ring, light) };
}

export function createBody(id, maps) {
  const view = VIEW[id];
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  const light = { value: new THREE.Vector3() };
  const fill = { value: NIGHT_FILL };
  tilt.rotation.z = -THREE.MathUtils.degToRad(view.tilt);
  tilt.add(spin);
  root.add(tilt);

  let star = null;
  let parts = {};
  if (id === 'sun') {
    star = createStar();
    root.add(star.group);
  } else {
    parts = planetParts(id, maps, light, fill);
    spin.add(parts.mesh, ...parts.extras);
    if (parts.air) root.add(airShell(parts.air, light));
    if (parts.ring) {
      // Lean the rings towards the viewer so they never show edge-on.
      tilt.rotation.x = RING_LEAN[id];
      tilt.add(parts.ring);
    }
  }

  // The camera angle to show the favourite side to; null lets the body turn freely. A faced body
  // also turns its lean sideways to the camera, so poles, rings and equator look their best.
  let facing = null;
  const favourite = -Math.PI / 2 - THREE.MathUtils.degToRad(view.face);
  const settle = (object, goal, dt) => {
    const turn = THREE.MathUtils.euclideanModulo(goal - object.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    object.rotation.y += turn * Math.min(1, dt * FACE_RATE);
  };

  return {
    id,
    root,
    light,
    fill,
    material: parts.mesh?.material ?? null,
    star,
    face(cameraYaw) {
      facing = cameraYaw;
    },
    update(dt, time) {
      star?.update(time);
      settle(root, facing ?? 0, dt);
      if (facing === null) {
        spin.rotation.y += view.spin * dt;
      } else {
        // A slow rock to and fro keeps the favourite side in sight.
        settle(spin, favourite + Math.sin(time * 0.25) * (view.spin ? 0.18 : 0), dt);
      }
      if (parts.cloud) parts.cloud.rotation.y += dt * 0.012;
    },
  };
}

export function createBodies(scene, maps) {
  const group = new THREE.Group();
  scene.add(group);
  const all = Object.fromEntries(ORDER.map((id) => [id, createBody(id, maps)]));
  for (const body of Object.values(all)) group.add(body.root);
  return all;
}
