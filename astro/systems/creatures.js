// The imagined sea creatures and the little submarine that visits them.
import * as THREE from 'three';
import { part, rod, solid, glowing } from '../surface/parts.js';
import { glow } from './common.js';

const eyeBlack = new THREE.MeshBasicMaterial({ color: '#101020' });

export function fish(colour, stripe) {
  const group = new THREE.Group();
  const skin = glowing(colour, 0.35);
  part(group, new THREE.SphereGeometry(0.2, 18, 14), skin).scale.set(1.5, 0.95, 0.55);
  part(group, new THREE.ConeGeometry(0.17, 0.26, 4).rotateZ(-Math.PI / 2), skin, -0.38).scale.z = 0.2;
  part(group, new THREE.ConeGeometry(0.1, 0.18, 4), skin, -0.04, 0.22).scale.z = 0.2;
  part(group, new THREE.TorusGeometry(0.165, 0.022, 6, 24).rotateY(Math.PI / 2), glowing(stripe, 1.4), -0.05).scale.set(1, 1.05, 0.62);
  for (const side of [-1, 1]) {
    part(group, new THREE.SphereGeometry(0.052, 10, 10), solid('#ffffff', { emissive: '#888888' }), 0.19, 0.05, side * 0.085);
    part(group, new THREE.SphereGeometry(0.028, 8, 8), eyeBlack, 0.215, 0.052, side * 0.128);
  }
  return group;
}

export function jellyfish(colour) {
  const group = new THREE.Group();
  const jelly = glowing(colour, 0.85, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  part(group, new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, 0, Math.PI / 1.9), jelly);
  part(group, new THREE.SphereGeometry(0.17, 16, 12), glowing('#ffffff', 0.9), 0, 0.1);
  const threads = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const length = 0.75 + (i % 3) * 0.28;
    const points = [0, 1, 2, 3, 4].map((k) => new THREE.Vector3(Math.sin(k * 1.9 + i) * 0.06 * k * 0.5, (-k / 4) * length, 0));
    const thread = part(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, 0.014, 4), jelly, Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27);
    return thread;
  });
  const halo = glow([[0, 'rgba(255,255,255,0.35)'], [0.4, colour], [1, 'rgba(0,0,0,0)']], 1.7);
  halo.material.opacity = 0.3;
  group.add(halo);
  return {
    group,
    update(time, phase) {
      const beat = Math.sin(time * 2.4 + phase);
      group.scale.set(1 - beat * 0.07, 1 + beat * 0.14, 1 - beat * 0.07);
      threads.forEach((thread, i) => {
        thread.rotation.z = Math.sin(time * 1.6 + i + phase) * 0.14;
      });
    },
  };
}

export function crab(colour) {
  const group = new THREE.Group();
  const shell = glowing(colour, 0.25);
  part(group, new THREE.SphereGeometry(0.3, 18, 12), shell, 0, 0.27).scale.set(1.3, 0.62, 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const z = -0.2 + i * 0.13;
      rod(group, [side * 0.28, 0.26, z], [side * 0.55, 0.34, z * 1.4], 0.032, shell);
      rod(group, [side * 0.55, 0.34, z * 1.4], [side * 0.68, 0.02, z * 1.6], 0.028, shell);
    }
    rod(group, [side * 0.26, 0.28, 0.2], [side * 0.46, 0.5, 0.36], 0.045, shell);
    const claw = new THREE.Group();
    claw.position.set(side * 0.46, 0.56, 0.38);
    part(claw, new THREE.SphereGeometry(0.14, 14, 10, 0.5, Math.PI * 2 - 1), shell).rotation.set(Math.PI / 2, 0, side * 0.6);
    group.add(claw);
    rod(group, [side * 0.1, 0.4, 0.2], [side * 0.13, 0.6, 0.24], 0.022, shell);
    part(group, new THREE.SphereGeometry(0.065, 12, 10), solid('#ffffff', { emissive: '#999999' }), side * 0.13, 0.63, 0.24);
    part(group, new THREE.SphereGeometry(0.033, 8, 8), eyeBlack, side * 0.13, 0.64, 0.3);
  }
  return group;
}

export function submarine() {
  const group = new THREE.Group();
  const paint = solid('#ffc21f', { roughness: 0.35, metalness: 0.3, emissive: '#4a3000' });
  const steel = solid('#7d8899', { roughness: 0.3, metalness: 0.7 });
  const lit = glowing('#bff6ff', 1.3);
  part(group, new THREE.CapsuleGeometry(0.46, 1.05, 10, 24).rotateZ(Math.PI / 2), paint);
  part(group, new THREE.CylinderGeometry(0.2, 0.27, 0.34, 18), paint, -0.05, 0.56);
  rod(group, [-0.05, 0.7, 0], [-0.05, 1.02, 0], 0.035, steel);
  rod(group, [-0.05, 1.02, 0], [0.12, 1.02, 0], 0.035, steel);
  for (const x of [-0.42, 0.04, 0.5]) {
    part(group, new THREE.TorusGeometry(0.15, 0.032, 8, 24), steel, x, 0.04, 0.45);
    part(group, new THREE.CircleGeometry(0.15, 24), lit, x, 0.04, 0.452);
  }
  part(group, new THREE.BoxGeometry(0.28, 0.06, 1.35), paint, -0.82, 0, 0);
  part(group, new THREE.BoxGeometry(0.28, 0.9, 0.06), paint, -0.9, 0.12, 0);
  const screw = new THREE.Group();
  screw.position.x = -1.1;
  for (let i = 0; i < 3; i += 1) {
    const blade = part(screw, new THREE.BoxGeometry(0.04, 0.34, 0.11).translate(0, 0.17, 0), steel);
    blade.rotation.set((i / 3) * Math.PI * 2, 0.4, 0);
  }
  group.add(screw);
  part(group, new THREE.SphereGeometry(0.12, 16, 12), glowing('#fff6c0', 2.2), 1.0, -0.12, 0.05);
  const beam = part(group, new THREE.ConeGeometry(0.7, 2.6, 24, 1, true).rotateZ(Math.PI / 2).translate(1.3, 0, 0), new THREE.MeshBasicMaterial({
    color: '#fff2b0', transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }), 1.0, -0.12, 0.05);
  beam.rotation.z = -0.3;
  return {
    group,
    update(dt) {
      screw.rotation.x += dt * 9;
    },
  };
}
