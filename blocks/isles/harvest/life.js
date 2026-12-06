import { approach, boxModel, createFlock } from '../../engine/kit.js';
import { AXLE } from './blueprint.js';

const WOOD = 0x9d6741;
const CLOTH = 0xffefcc;
const EDGE = 0xdfc18b;
const SAIL = [
  { s: [0.16, 3.25, 0.2], p: [0, 1.66, 0], c: WOOD },
  { s: [0.96, 1.38, 0.09], p: [0.45, 2.18, 0.04], c: CLOTH },
  { s: [0.7, 0.36, 0.095], p: [0.32, 3.02, 0.04], c: CLOTH },
  { s: [0.66, 0.36, 0.095], p: [0.31, 1.34, 0.04], c: EDGE },
  { s: [0.11, 1.38, 0.12], p: [0.92, 2.18, 0.06], c: EDGE },
  ...[1.3, 2.03, 2.76].map((y) => ({ s: [0.96, 0.095, 0.16], p: [0.44, y, 0.09], c: WOOD })),
];

function sails() {
  const blades = [0, 1, 2, 3].flatMap((quarter) => {
    const angle = quarter * Math.PI / 2;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    return SAIL.map(({ p: [x, y, z], ...part }) => ({ ...part, p: [x * cos - y * sin, y * cos + x * sin, z], r: [0, 0, angle] }));
  });
  return boxModel([...blades,
    { s: [0.32, 0.32, 1.34], p: [0, 0, -0.58], c: WOOD },
    { s: [0.66, 0.66, 0.34], p: [0, 0, 0], c: WOOD },
    { s: [0.38, 0.38, 0.13], p: [0, 0, 0.19], c: 0xe5ac5c },
  ]);
}

export function extras({ scene, layout }) {
  const rotor = sails();
  rotor.position.set(layout.origin.x + AXLE[0], layout.origin.y + AXLE[1], layout.origin.z + AXLE[2]);
  rotor.visible = false;
  scene.add(rotor);
  const swallows = createFlock(scene, { count: 5, color: '#403c50', center: [-5, 11, -9], radius: 12, size: 0.38, speed: 0.3 });
  let speed = 0;

  return {
    update(dt, time) {
      if (rotor.visible) {
        speed = approach(speed, 0.36, 1.8, dt);
        rotor.rotation.z -= speed * dt;
        rotor.scale.setScalar(approach(rotor.scale.x, 1, 5, dt));
      }
      swallows.update(dt, time);
    },
    onRoundStart() {
      rotor.visible = false;
      speed = 0;
    },
    onBuildDone() {
      rotor.rotation.z = Math.PI / 4;
      rotor.scale.setScalar(0.45);
      rotor.visible = true;
    },
  };
}

const FEATHER = 0xffd97a;
const GOLD = 0xdba84c;
const DARK = 0x4f352b;

export const PIP = {
  scale: 1.55,
  center: 0.3,
  body: [
    { s: [0.48, 0.43, 0.5], p: [0, 0, 0], c: FEATHER },
    { s: [0.32, 0.28, 0.28], p: [0, 0.19, 0.17], c: 0xffe29b },
    { s: [0.17, 0.1, 0.16], p: [0, 0.13, 0.37], c: 0xe47d3b },
    ...[-1, 1].flatMap((side) => [
      { s: [0.1, 0.18, 0.31], p: [side * 0.25, -0.03, -0.045], c: GOLD },
      { s: [0.13, 0.1, 0.15], p: [side * 0.12, -0.25, 0.1], c: 0xe47d3b },
    ]),
  ],
  eyes: { at: [0, 0.235, 0.315], parts: [-1, 1].flatMap((side) => [
    { s: [0.058, 0.065, 0.024], p: [side * 0.09, 0, 0], c: DARK },
    { s: [0.018, 0.018, 0.026], p: [side * 0.09 - 0.01, 0.014, 0.002], c: 0xfff3d3 },
  ]) },
  top: { at: [0, 0.33, 0.12], parts: [
    { s: [0.055, 0.12, 0.07], p: [0.015, 0.045, 0], c: GOLD, r: [-0.3, 0, 0.3] },
    { s: [0.05, 0.095, 0.06], p: [-0.045, 0.035, -0.025], c: GOLD, r: [-0.37, 0, -0.27] },
  ] },
  tail: { at: [0, 0.03, -0.25], parts: [{ s: [0.19, 0.22, 0.13], p: [0, 0.07, -0.02], c: GOLD, r: [-0.5, 0, 0] }] },
};
