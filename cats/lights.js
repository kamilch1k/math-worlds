import * as THREE from 'three';

const BULB_GAP = 0.34;
const WIRE = new THREE.Color('#5a3b33');
const WARM = ['#ffd27a', '#ffb867', '#ffe3a3', '#ffc0cf', '#ffd27a', '#c9f0d6'].map((hex) => new THREE.Color(hex));
const GLOW = 2.6;
const RAINBOW_EASE = 2;

// [start, end, sag, swoops]: garlands across the back wall, over the window, along the window
// bench (low enough to stay in every shot, so the streak chase is seen) and toward the viewer.
const GARLANDS = [
  [[-6.9, 5.15, -5.85], [-2.7, 5.15, -5.85], 0.4, 2],
  [[2.7, 5.15, -5.85], [6.9, 5.15, -5.85], 0.4, 2],
  [[-2.6, 3.9, -5.6], [2.6, 3.9, -5.6], 0.45, 3],
  [[-2.65, 0.97, -5.06], [2.65, 0.97, -5.06], 0.22, 4],
  [[-6.8, 5.3, -5.6], [-2.4, 5.0, 3.2], 0.8, 1],
  [[6.8, 5.3, -5.6], [2.4, 5.0, 3.2], 0.8, 1],
  [[-2.4, 5.0, 3.2], [2.4, 5.0, 3.2], 0.5, 2],
];

function garlandPoints([start, end, sag, swoops]) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const points = [];
  const steps = 24 * swoops;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const local = (f * swoops) % 1;
    const p = a.clone().lerp(b, f);
    p.y -= sag * 4 * local * (1 - local);
    points.push(p);
  }
  return new THREE.CatmullRomCurve3(points);
}

/** Adds the garland wires to the room kit and returns the glowing bulbs with their animation. */
export function addStringLights(kit) {
  const positions = [];
  for (const garland of GARLANDS) {
    const curve = garlandPoints(garland);
    kit.add(new THREE.TubeGeometry(curve, 60, 0.012, 3), { color: WIRE, outline: 0 });
    const count = Math.floor(curve.getLength() / BULB_GAP);
    for (let i = 1; i < count; i++) positions.push(curve.getPointAt(i / count).add(new THREE.Vector3(0, -0.05, 0)));
  }

  const geometry = new THREE.SphereGeometry(0.06, 10, 8);
  geometry.scale(1, 1.3, 1);
  const material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  const matrix = new THREE.Matrix4();
  positions.forEach((p, i) => {
    mesh.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z));
    mesh.setColorAt(i, WARM[i % WARM.length]);
  });

  const color = new THREE.Color();
  const rainbowColor = new THREE.Color();
  let rainbow = 0;
  let rainbowOn = false;

  return {
    mesh,
    setRainbow(on) {
      rainbowOn = on;
    },
    update(dt, time) {
      rainbow += ((rainbowOn ? 1 : 0) - rainbow) * Math.min(1, RAINBOW_EASE * dt);
      for (let i = 0; i < positions.length; i++) {
        const twinkle = GLOW + 0.5 * Math.sin(time * 1.3 + i * 1.7) + 0.3 * Math.sin(time * 3.1 + i * 0.9);
        color.copy(WARM[i % WARM.length]).multiplyScalar(twinkle);
        if (rainbow > 0.01) {
          const chase = 1.2 + 3 * Math.pow(0.5 + 0.5 * Math.sin(i * 0.6 - time * 9), 4);
          rainbowColor.setHSL(THREE.MathUtils.euclideanModulo(i / 22 - time * 0.35, 1), 1, 0.55).multiplyScalar(chase);
          color.lerp(rainbowColor, rainbow);
        }
        mesh.setColorAt(i, color);
      }
      mesh.instanceColor.needsUpdate = true;
    },
  };
}
