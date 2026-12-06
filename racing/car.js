import * as T from 'three';

// Each ring describes a cross-section of the original GT body, from nose to tail.
const BODY = [
  [-2.35, 0.8, 0.45, 0.31],
  [-2.19, 1.00, 0.59, 0.23],
  [-1.64, 1.08, 0.77, 0.2],
  [-0.8, 1.02, 0.8, 0.21],
  [0.12, 0.98, 0.78, 0.2],
  [1.17, 1.11, 0.88, 0.21],
  [1.70, 1.13, 0.84, 0.21],
  [2.19, 1.04, 0.76, 0.28],
  [2.32, 0.91, 0.67, 0.36],
];

const CABIN = [
  [-1.10, 0.77, 0.79, 0.75, 0.79],
  [-0.54, 0.76, 0.80, 0.59, 1.30],
  [-0.24, 0.73, 0.80, 0.57, 1.39],
  [0.46, 0.71, 0.83, 0.54, 1.35],
  [1.26, 0.79, 0.86, 0.70, 0.89],
];

const box = new T.BoxGeometry(1, 1, 1);
const tyreGeometry = new T.CylinderGeometry(0.405, 0.405, 0.36, 28);
const rimGeometry = new T.CylinderGeometry(0.263, 0.263, 0.037, 24);
const rotorGeometry = new T.CylinderGeometry(0.195, 0.195, 0.046, 20);
const archGeometry = new T.TorusGeometry(0.432, 0.033, 5, 20, Math.PI);
const sphereGeometry = new T.SphereGeometry(1, 10, 6);
tyreGeometry.rotateZ(Math.PI / 2);
rimGeometry.rotateZ(Math.PI / 2);
rotorGeometry.rotateZ(Math.PI / 2);
archGeometry.rotateY(Math.PI / 2);

const metal = (color, roughness = 0.42, metalness = 0.3) => new T.MeshStandardMaterial({ color, roughness, metalness });
const light = (color, intensity) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity });
const trim = metal(0x24252c);
const carbon = metal(0x161b24, 0.56, 0.17);
const rubber = metal(0x11121a, 0.85, 0.02);
const darkMetal = metal(0x373c49, 0.31, 0.5);
const brightMetal = metal(0xb9c5d3, 0.28, 0.4);
const glass = new T.MeshStandardMaterial({ color: 0x26364a, roughness: 0.16, metalness: 0.1, emissive: 0x223b49, emissiveIntensity: 0.32, side: T.DoubleSide });
const lampRear = light(0xff354e, 2.2);
const lampFront = light(0xcdfaff, 1.35);
const lampAmber = light(0xffb135, 0.65);
const brake = metal(0xe86948, 0.38, 0.21);
const white = metal(0xf5ecde, 0.44, 0.02);

function mesh(parent, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const part = new T.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.scale.set(sx, sy, sz);
  parent.add(part);
  return part;
}

function block(parent, material, x, y, z, sx, sy, sz) {
  return mesh(parent, box, material, x, y, z, sx, sy, sz);
}

function quads(quads) {
  const positions = [];
  for (const [a, b, c, d] of quads) positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function shell() {
  const rings = BODY.map(([z, width, top, bottom]) => [
    [-width * 0.82, bottom, z], [-width, bottom + 0.10, z], [-width, top - 0.13, z],
    [-width * 0.77, top, z], [width * 0.77, top, z],
    [width, top - 0.13, z], [width, bottom + 0.10, z], [width * 0.82, bottom, z],
  ]);
  const faces = [];
  for (let i = 1; i < rings.length; i += 1) {
    const previous = rings[i - 1];
    const next = rings[i];
    for (let j = 0; j < previous.length; j += 1) {
      const k = (j + 1) % previous.length;
      faces.push([previous[j], previous[k], next[k], next[j]]);
    }
  }
  for (const [ring, reverse] of [[rings[0], true], [rings.at(-1), false]]) {
    for (let i = 1; i < ring.length - 1; i += 1) {
      const face = [ring[0], ring[i], ring[i + 1], ring[0]];
      faces.push(reverse ? face.reverse() : face);
    }
  }
  return quads(faces);
}

function glazing() {
  const rings = CABIN.map(([z, bottomWide, bottomY, roofWide, roofY]) => [
    [-bottomWide, bottomY, z], [-roofWide, roofY, z], [roofWide, roofY, z], [bottomWide, bottomY, z],
  ]);
  const windows = [];
  const roof = [];
  for (let i = 1; i < rings.length; i += 1) {
    const a = rings[i - 1];
    const b = rings[i];
    windows.push([a[0], a[1], b[1], b[0]], [a[2], a[3], b[3], b[2]]);
    const top = [a[1], a[2], b[2], b[1]];
    (i === 1 || i === rings.length - 1 ? windows : roof).push(top);
  }
  return { windows: quads(windows), roof: quads(roof) };
}

const model = shell();
const cabin = glazing();

function wheel(parent, side, z) {
  const group = new T.Group();
  group.position.set(side * 1.014, 0.409, z);
  parent.add(group);
  mesh(group, tyreGeometry, rubber, 0, 0, 0);
  mesh(group, rotorGeometry, darkMetal, side * 0.178, 0, 0);
  // The open spokes show the hub and brake disc inside.
  mesh(group, rimGeometry, trim, side * 0.169, 0, 0);
  mesh(group, rotorGeometry, brightMetal, side * 0.19, 0, 0, 1, 0.32, 0.32);
  for (let spoke = 0; spoke < 7; spoke += 1) {
    const a = spoke * Math.PI * 2 / 7;
    const part = block(group, brightMetal, side * 0.191, Math.sin(a) * 0.137, Math.cos(a) * 0.137, 0.026, 0.036, 0.217);
    part.rotation.x = -a;
  }
  const calliper = block(parent, brake, side * 1.18, 0.532, z - 0.12, 0.033, 0.087, 0.134);
  calliper.rotation.x = -0.48;
  mesh(parent, archGeometry, trim, side * 1.067, 0.40, z);
  return group;
}

function makeShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(25,14,24,.76)');
  gradient.addColorStop(0.54, 'rgba(25,14,24,.54)');
  gradient.addColorStop(1, 'rgba(25,14,24,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

let shadowTexture;

export function createCar({ color, stripe, number, rival = false }) {
  const group = new T.Group();
  const shadow = mesh(group, new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map: shadowTexture ??= makeShadowTexture(),
    transparent: true,
    depthWrite: false,
  }), 0, 0.027, 0, 3.45, 6.1, 1);
  shadow.rotation.x = -Math.PI / 2;
  const rig = new T.Group();
  group.add(rig);

  const paint = new T.MeshPhysicalMaterial({
    color,
    roughness: 0.39,
    metalness: 0.25,
    clearcoat: 0.58,
    clearcoatRoughness: 0.35,
    side: T.DoubleSide,
  });
  const livery = metal(stripe, 0.36, 0.05);
  mesh(rig, model, paint, 0, 0, 0);
  mesh(rig, cabin.windows, glass, 0, 0, 0);
  mesh(rig, cabin.roof, paint, 0, 0, 0);
  block(rig, carbon, 0, 0.244, -2.22, 1.99, 0.12, 0.39);
  block(rig, carbon, 0, 0.28, 2.17, 2.06, 0.15, 0.49);
  block(rig, trim, 0, 0.489, 2.243, 1.77, 0.252, 0.114);
  block(rig, trim, 0, 0.42, -2.285, 1.69, 0.144, 0.074);

  const hood = [[-2.26, 0.57], [-1.68, 0.772], [-1.11, 0.797]];
  for (const side of [-1, 1]) {
    const band = hood.map(([z, y]) => [[side * 0.11 - 0.063, y + 0.022, z], [side * 0.11 + 0.063, y + 0.022, z]]);
    mesh(rig, quads(band.slice(1).map((line, i) => [band[i][0], band[i][1], line[1], line[0]])), livery, 0, 0, 0);
    const roofLine = block(rig, livery, side * 0.11, 1.388, 0.10, 0.126, 0.012, 0.61);
    roofLine.rotation.x = 0.057;
    const deck = block(rig, livery, side * 0.11, 0.853, 1.69, 0.13, 0.019, 0.55);
    deck.rotation.x = 0.122;
    block(rig, carbon, side * 1.003, 0.236, 0.03, 0.143, 0.095, 1.65);
    block(rig, livery, side * 1.06, 0.374, 0.01, 0.058, 0.068, 1.50);
    block(rig, trim, side * 0.819, 0.586, 2.267, 0.359, 0.146, 0.094);
    const rearLamp = block(rig, lampRear, side * 0.806, 0.605, 2.318, 0.386, 0.045, 0.04);
    rearLamp.rotation.z = side * -0.12;
    block(rig, lampRear, side * 0.986, 0.569, 2.29, 0.038, 0.12, 0.06);
    block(rig, lampAmber, side * 1.037, 0.52, 2.104, 0.024, 0.065, 0.137);
    const headlight = block(rig, lampFront, side * 0.731, 0.538, -2.264, 0.365, 0.077, 0.092);
    headlight.rotation.z = side * 0.20;
    block(rig, brightMetal, side * 0.61, 0.341, 2.321, 0.179, 0.079, 0.115);
    block(rig, carbon, side * 0.66, 1.007, 1.909, 0.087, 0.398, 0.103).rotation.x = -0.22;
    block(rig, livery, side * 1.07, 1.221, 1.92, 0.105, 0.16, 0.44);
    block(rig, carbon, side * 0.919, 0.903, -0.516, 0.193, 0.05, 0.091);
    mesh(rig, sphereGeometry, paint, side * 1.031, 0.93, -0.532, 0.171, 0.078, 0.125);
    mesh(rig, sphereGeometry, trim, side * 1.044, 0.932, -0.455, 0.134, 0.053, 0.042);
  }

  block(rig, carbon, 0, 1.207, 1.91, 2.19, 0.062, 0.366).rotation.x = -0.075;
  block(rig, livery, 0, 1.231, 2.068, 2.08, 0.016, 0.064);
  block(rig, white, 0, 0.486, 2.308, 0.403, 0.125, 0.025);
  for (let i = -3; i <= 3; i += 1) block(rig, carbon, i * 0.12, 0.27, 2.393, 0.034, 0.112, 0.143);
  for (let i = 0; i < 4; i += 1) block(rig, darkMetal, 0, 0.419 + i * 0.057, -2.336, 0.926, 0.018, 0.017);

  if (!rival) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    context.fillStyle = '#faefdb';
    context.fillRect(0, 0, 128, 64);
    context.fillStyle = '#242933';
    context.font = '900 41px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(number, 64, 34);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const decal = new T.MeshBasicMaterial({ map });
    mesh(rig, new T.PlaneGeometry(0.39, 0.12), decal, 0, 0.486, 2.325);
    for (const side of [-1, 1]) {
      const door = mesh(rig, new T.PlaneGeometry(0.49, 0.25), decal, side * 1.016, 0.53, 0.067);
      door.rotation.y = side * Math.PI / 2;
    }
  }

  const wheels = [-1, 1].flatMap((side) => [-1.48, 1.42].map((z) => wheel(rig, side, z)));
  const nitroMaterial = new T.MeshBasicMaterial({ color: 0x8eefff, transparent: true, opacity: 0.62, depthWrite: false });
  const flame = new T.ConeGeometry(0.112, 0.64, 8);
  flame.rotateX(Math.PI / 2);
  const flames = [-1, 1].map(side => mesh(rig, flame, nitroMaterial, side * 0.61, 0.34, 2.66));
  flames.forEach(part => { part.visible = false; });

  return {
    group,
    update(dt, time, speed, bank, pitch, boost) {
      rig.rotation.z = bank;
      rig.rotation.x = pitch;
      rig.position.y = (0.006 + Math.min(speed / 2000, 0.02)) * Math.sin(time * 23);
      wheels.forEach(part => { part.rotation.x -= (speed * dt) / 0.405; });
      flames.forEach((part, i) => {
        part.visible = boost > 0.12;
        part.scale.z = (0.30 + boost * 0.75) * (0.85 + 0.15 * Math.sin(time * 56 + i));
      });
    },
  };
}
