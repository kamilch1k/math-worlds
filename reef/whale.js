import * as THREE from 'three';

const LENGTH = 20;
const DURATION = 17;
const START = new THREE.Vector3(-58, 11.5, -7);
const END = new THREE.Vector3(58, 12, -4);
const TOP = new THREE.Color('#3a64a0');
const BELLY = new THREE.Color('#d4e8f2');
// Radius along the body, tail (0) to nose (1), as a share of the length.
const PROFILE = [[0.015, 0], [0.04, 0.06], [0.07, 0.2], [0.115, 0.42], [0.13, 0.6], [0.125, 0.75], [0.1, 0.88], [0.06, 0.96], [0.001, 1]];

function bodyGeometry() {
  const points = PROFILE.map(([r, y]) => new THREE.Vector2(r * LENGTH, y * LENGTH));
  const geometry = new THREE.LatheGeometry(points, 20);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, 0, -LENGTH / 2);
  geometry.scale(1, 0.85, 1);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const angle = Math.atan2(y, x);
    const under = THREE.MathUtils.smoothstep(-Math.sin(angle), 0.1, 0.6);
    const grooves = under > 0.5 ? 0.85 + 0.15 * Math.sign(Math.sin(angle * 40)) : 1;
    c.copy(TOP).lerp(BELLY, under).multiplyScalar(grooves);
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function flukeGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.4);
  shape.quadraticCurveTo(1.6, 0.2, 3, -1.2);
  shape.quadraticCurveTo(1.6, -0.6, 0, -0.9);
  shape.quadraticCurveTo(-1.6, -0.6, -3, -1.2);
  shape.quadraticCurveTo(-1.6, 0.2, 0, 0.4);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.15, bevelEnabled: false });
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** A huge, friendly whale that passes overhead on a streak of 10. */
export function createWhale(scene) {
  const root = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  const fins = new THREE.MeshStandardMaterial({ color: '#33598f', roughness: 0.65, side: THREE.DoubleSide });
  const body = new THREE.Mesh(bodyGeometry(), material);

  const flukes = new THREE.Group();
  flukes.position.z = -LENGTH / 2 + 0.3;
  flukes.add(new THREE.Mesh(flukeGeometry(), fins));

  const flippers = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 2.2, -1, 3.5);
    const geometry = new THREE.SphereGeometry(1, 12, 6);
    geometry.scale(3.6, 0.18, 0.8);
    const flipper = new THREE.Mesh(geometry, fins);
    flipper.position.x = side * 3.2;
    flipper.rotation.y = side * 0.5;
    flipper.rotation.z = -side * 0.35;
    pivot.add(flipper);
    return pivot;
  });

  const eyeMaterial = new THREE.MeshStandardMaterial({ color: '#0e1424', roughness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), eyeMaterial);
    eye.position.set(side * 2.15, -0.3, 6.3);
    root.add(eye);
  }
  root.add(body, flukes, ...flippers);
  root.visible = false;
  scene.add(root);

  let clock = DURATION;

  return {
    swim() {
      if (clock >= DURATION) clock = 0;
    },
    // 0..1 how close it is to passing right overhead, for the light boost and camera.
    get presence() {
      if (clock >= DURATION) return 0;
      return Math.sin((clock / DURATION) * Math.PI) ** 2;
    },
    update(dt, t) {
      clock += dt;
      root.visible = clock < DURATION;
      if (!root.visible) return;
      const k = clock / DURATION;
      root.position.lerpVectors(START, END, k);
      root.position.y += Math.sin(t * 0.5) * 0.4;
      root.rotation.set(Math.sin(t * 0.6) * 0.04, Math.PI / 2 - 0.035, Math.sin(t * 0.4) * 0.05);
      flukes.rotation.x = Math.sin(t * 1.1) * 0.35;
      flippers[0].rotation.z = Math.sin(t * 0.8) * 0.18;
      flippers[1].rotation.z = -Math.sin(t * 0.8) * 0.18;
    },
  };
}
