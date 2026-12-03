// A little astronaut who stands, hops in low gravity and cheers.
import * as THREE from 'three';
import { part, solid } from './parts.js';

// Seconds of one hop and how high it looks. The height is a picture, not the problem's number.
const HOPS = { moon: { time: 2.8, height: 1.5 }, mars: { time: 1.9, height: 1.0 }, other: { time: 1, height: 0.45 } };
const REST = 0.7;
export const HOP_HEIGHT = { moon: HOPS.moon.height, mars: HOPS.mars.height };

const suit = solid('#f2f2f5', { roughness: 0.6 });
const trim = solid('#ff8a3d', { roughness: 0.6 });
const dark = solid('#8b8f9c', { roughness: 0.8 });
const visor = solid('#ffb648', { roughness: 0.1, metalness: 0.6, emissive: '#5a3600' });

// A limb that swings from its top end.
function limb(parent, x, y, length, thickness, tip) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  part(joint, new THREE.CapsuleGeometry(thickness, length, 4, 10), suit, 0, -length / 2, 0);
  part(joint, new THREE.SphereGeometry(thickness * 1.25, 12, 10), tip, 0, -length - thickness * 0.4, 0.02);
  parent.add(joint);
  return joint;
}

export function createAstronaut() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  part(body, new THREE.CapsuleGeometry(0.25, 0.28, 6, 16), suit, 0, 0.78, 0);
  part(body, new THREE.BoxGeometry(0.42, 0.52, 0.22), dark, 0, 0.84, -0.27);
  part(body, new THREE.BoxGeometry(0.2, 0.14, 0.06), trim, 0, 0.82, 0.25);
  part(body, new THREE.TorusGeometry(0.25, 0.035, 8, 24).rotateX(Math.PI / 2), trim, 0, 0.64, 0);
  part(body, new THREE.SphereGeometry(0.27, 24, 18), suit, 0, 1.3, 0);
  // Pokes well out of the helmet, so the two surfaces never fight.
  part(body, new THREE.SphereGeometry(0.2, 24, 16), visor, 0, 1.3, 0.14).scale.set(1.08, 0.88, 0.86);
  const arms = [-1, 1].map((side) => {
    const arm = limb(body, side * 0.31, 0.98, 0.3, 0.085, trim);
    arm.rotation.z = side * 0.25;
    return arm;
  });
  const legs = [-1, 1].map((side) => limb(body, side * 0.13, 0.55, 0.33, 0.11, dark));

  let hop = null;
  let clock = 0;
  let cheering = 0;

  return {
    group,
    // world: 'moon' | 'mars' | 'other' to keep hopping; null to stand.
    hop(world) {
      hop = world ? HOPS[world] ?? HOPS.other : null;
      clock = 0;
    },
    cheer() {
      cheering = 1.6;
    },
    update(dt, time) {
      clock += dt;
      cheering = Math.max(0, cheering - dt);
      let lift = 0;
      let squat = 0;
      if (hop) {
        const phase = clock % (hop.time + REST);
        if (phase < hop.time) lift = Math.sin((phase / hop.time) * Math.PI) * hop.height;
        else squat = Math.sin(((phase - hop.time) / REST) * Math.PI) * 0.09;
      }
      body.position.y = lift - squat;
      legs.forEach((leg, i) => {
        leg.rotation.x = lift > 0.05 ? (i ? 0.45 : -0.2) : 0;
      });
      arms.forEach((arm, i) => {
        const side = i ? 1 : -1;
        const raised = cheering > 0 ? 2.5 + Math.sin(time * 12) * 0.25 : 0.25 + (lift > 0.05 ? 0.7 : 0);
        arm.rotation.z = THREE.MathUtils.lerp(arm.rotation.z, side * raised, Math.min(1, dt * 9));
      });
    },
  };
}
