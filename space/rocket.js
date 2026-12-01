import * as THREE from 'three';
import { createFlame } from './flame.js';
import { createAstronaut } from './astronaut.js';
import { makeLathe } from './shapes.js';
import { damp, smooth, rand, pickOf } from './motion.js';
import { glowPalette } from './particles.js';

// Body frame: nose along +x, y up, the window faces +z (the camera).
export const ROCKET_POINTS = {
  nose: new THREE.Vector3(1.6, 0, 0),
  nozzle: new THREE.Vector3(-1.66, 0, 0),
  top: new THREE.Vector3(0.35, 0.7, 0.2),
};
const BODY_PROFILE = [[0, -1.28], [0.47, -1.25], [0.6, -1.0], [0.69, -0.55], [0.72, -0.15], [0.7, 0.25], [0.63, 0.6]];
const NOSE_PROFILE = [[0.63, 0.6], [0.56, 0.92], [0.42, 1.2], [0.22, 1.44], [0, 1.55]];
const NOZZLE_PROFILE = [[0.3, -1.22], [0.34, -1.36], [0.44, -1.56], [0.46, -1.62]];
const FIN_ANGLES = [Math.PI, -Math.PI / 3, Math.PI / 3];
const WINDOW_AT = [0.08, 0.03];
const PORT_RADIUS = 0.38;
const TILT = 0.14;
const SURGE = 1.2;
const ROLL_TIME = 1.1;
const EXHAUST_RATE = 70;
const EXHAUST_COLORS = glowPalette(['#ffd36b', '#ff8a5c', '#ff4f9a', '#b46bff'], 1.3);

const COLORS = {
  hull: new THREE.MeshStandardMaterial({ color: '#f7f3ff', roughness: 0.32, metalness: 0.05 }),
  coral: new THREE.MeshStandardMaterial({ color: '#ff4f7b', roughness: 0.38, metalness: 0.05 }),
  cyan: new THREE.MeshStandardMaterial({ color: '#2ee6ff', emissive: '#14b8d8', emissiveIntensity: 0.7, roughness: 0.3 }),
  violet: new THREE.MeshStandardMaterial({ color: '#8a5cff', emissive: '#4b2bb0', emissiveIntensity: 0.4, roughness: 0.35 }),
  gold: new THREE.MeshStandardMaterial({ color: '#ffc94d', roughness: 0.25, metalness: 0.8 }),
  metal: new THREE.MeshStandardMaterial({ color: '#6a5a9e', roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide }),
  cabin: new THREE.MeshStandardMaterial({ color: '#2a1d66', emissive: '#1b1250', emissiveIntensity: 0.6, roughness: 0.8 }),
  glass: new THREE.MeshStandardMaterial({ color: '#a6ecff', roughness: 0.04, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 2 }),
};

function makeFinGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0.5, -0.2);
  shape.quadraticCurveTo(0.95, -0.6, 1.1, -1.42);
  shape.quadraticCurveTo(1.13, -1.64, 0.94, -1.6);
  shape.quadraticCurveTo(0.74, -1.3, 0.5, -1.18);
  shape.lineTo(0.5, -0.2);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3, curveSegments: 10 });
  geometry.translate(0, 0, -0.04);
  return geometry;
}

// Lathe parts built along y, turned so y points along the body's +x.
function makeHull() {
  const hull = new THREE.Group();
  hull.rotation.z = -Math.PI / 2;
  hull.add(new THREE.Mesh(makeLathe(BODY_PROFILE, 48), COLORS.hull));
  hull.add(new THREE.Mesh(makeLathe(NOSE_PROFILE, 48), COLORS.coral));
  hull.add(new THREE.Mesh(makeLathe(NOZZLE_PROFILE, 32, 8), COLORS.metal));
  const bands = [[0.6, 0.635, COLORS.cyan], [-0.95, 0.63, COLORS.violet]];
  for (const [y, radius, material] of bands) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 12, 48), material);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    hull.add(band);
  }
  const fin = makeFinGeometry();
  for (const angle of FIN_ANGLES) {
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    pivot.add(new THREE.Mesh(fin, COLORS.coral));
    hull.add(pivot);
  }
  return hull;
}

// A porthole tube sticking out of the hull, with the astronaut under a glass bubble.
function makeWindow(astronaut) {
  const port = new THREE.Group();
  port.position.set(...WINDOW_AT, 0);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(PORT_RADIUS, PORT_RADIUS, 0.18, 40, 1, true), COLORS.metal);
  tube.rotation.x = Math.PI / 2;
  tube.position.z = 0.65;
  const back = new THREE.Mesh(new THREE.CircleGeometry(PORT_RADIUS, 40), COLORS.cabin);
  back.position.z = 0.66;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(PORT_RADIUS, 0.07, 14, 48), COLORS.gold);
  rim.position.z = 0.74;
  astronaut.group.position.z = 0.68;
  astronaut.group.scale.setScalar(0.85);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 12, 0, Math.PI * 2, 0, 0.95), COLORS.glass);
  glass.rotation.x = Math.PI / 2;
  glass.position.z = 0.74 - 0.45 * Math.cos(0.95) * 1.3;
  glass.scale.set(1, 1.3, 1);
  const shine = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.022, 8, 24, 1.1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }));
  shine.position.z = 0.88;
  shine.rotation.z = 1.75;
  port.add(tube, back, rim, astronaut.group, glass, shine);
  return port;
}

function makeBulb(color, x, y, z) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2) }));
  bulb.position.set(x, y, z);
  return bulb;
}

const envelope = (t) => (t < 0.15 ? t / 0.15 : Math.exp(-(t - 0.15) * 2.6));
const nozzle = new THREE.Vector3();
const back = new THREE.Vector3();

/** The cartoon rocket: hull, fins, porthole with astronaut, flame, exhaust and its moves. */
export function createRocket(particles) {
  const astronaut = createAstronaut();
  const flame = createFlame();
  flame.group.position.copy(ROCKET_POINTS.nozzle);
  const bulbs = [makeBulb('#ff4f9a', -1.47, 1.12, 0), makeBulb('#2ee6ff', -1.5, -0.56, 0.97)];

  const body = new THREE.Group();
  body.add(makeHull(), makeWindow(astronaut), flame.group, ...bulbs);
  const group = new THREE.Group();
  group.add(body);

  const home = new THREE.Vector3();
  let boostT = 9;
  let wobbleT = 9;
  let rollT = 9;
  let engine = 1;
  let engineTarget = 1;
  let exhaustDebt = 0;
  let boostLevel = 0;

  function emitExhaust(dt, thrust) {
    exhaustDebt += dt * EXHAUST_RATE * thrust;
    if (exhaustDebt < 1) return;
    body.localToWorld(nozzle.copy(ROCKET_POINTS.nozzle));
    back.set(-1, 0, 0).transformDirection(body.matrixWorld);
    while (exhaustDebt >= 1) {
      exhaustDebt -= 1;
      const speed = rand(2.5, 4.5) * (0.6 + thrust * 0.5);
      particles.emit(
        nozzle.x + back.x * 0.3, nozzle.y + back.y * 0.3 + rand(-0.1, 0.1), nozzle.z + rand(-0.1, 0.1),
        back.x * speed + rand(-0.4, 0.4), back.y * speed + rand(-0.4, 0.4), back.z * speed + rand(-0.4, 0.4),
        rand(0.35, 0.75), rand(0.18, 0.34) * (0.7 + thrust * 0.3), pickOf(EXHAUST_COLORS), 2.4,
      );
    }
  }

  function update(dt, time) {
    boostT += dt;
    wobbleT += dt;
    rollT += dt;
    boostLevel = boostT < 4 ? envelope(boostT) : 0;
    engine += (engineTarget - engine) * damp(dt, 4);

    if (rocket.flying) {
      group.position.set(home.x + boostLevel * SURGE, home.y + Math.sin(time * 1.3) * 0.12, home.z);
      group.rotation.z = TILT + Math.sin(time * 0.9) * 0.04 - boostLevel * 0.06;
    }
    const wobble = wobbleT < 2 ? Math.sin(wobbleT * 16) * 0.32 * Math.exp(-wobbleT * 2.6) : 0;
    body.rotation.z = wobble;
    body.position.y = -Math.abs(wobble) * 0.25;
    const roll = rollT < ROLL_TIME ? smooth(rollT / ROLL_TIME) * Math.PI * 2 : 0;
    body.rotation.x = roll + Math.sin(time * 0.7) * 0.07;
    // The astronaut stays upright in the round window, even when the rocket stands on a planet.
    astronaut.group.rotation.z = TILT - group.rotation.z;
    group.updateMatrixWorld();

    const thrust = engine * (1 + boostLevel * 1.6);
    flame.update(time, thrust);
    if (engine > 0.05) emitExhaust(dt, thrust);
    astronaut.update(dt, time);
    bulbs[0].visible = Math.sin(time * 5) > -0.2;
    bulbs[1].visible = Math.sin(time * 5 + 2) > -0.2;
  }

  const rocket = {
    group,
    body,
    flying: true,
    get boostLevel() {
      return boostLevel;
    },
    setHome(x, y, z) {
      home.set(x, y, z);
    },
    setEngine(value, immediate = false) {
      engineTarget = value;
      if (immediate) engine = value;
    },
    boost() {
      boostT = 0;
    },
    bonk() {
      wobbleT = 0;
      astronaut.setPose('shrug', 1.4);
    },
    roll() {
      rollT = 0;
    },
    pose(name, seconds) {
      astronaut.setPose(name, seconds);
    },
    // Writes a body-frame point (see ROCKET_POINTS) in world space into out.
    pointToWorld(out, point) {
      return body.localToWorld(out.copy(point));
    },
    update,
  };
  return rocket;
}
