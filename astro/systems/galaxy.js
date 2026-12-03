// Our galaxy from above: painted arms with dark dust lanes, sprinkled with stars, and "we are here".
import * as THREE from 'three';
import { local } from '../../core/i18n.js';
import { TEXT } from '../text.js';
import { seeded } from '../random.js';
import { GALAXY_ARMS, GALAXY_TWIST } from '../maps/galaxy.js';
import { blankScene, glow } from './common.js';

const RADIUS = 6.4;
// The Sun sits a bit more than half way out, in an arm.
const HOME_ALONG = 0.56;

const armAngle = (arm, along) => (arm * Math.PI * 2) / GALAXY_ARMS + GALAXY_TWIST * Math.log(along + 0.12);

function starField(count, size, random) {
  const positions = new Float32Array(count * 3);
  const colours = new Float32Array(count * 3);
  const warm = new THREE.Color('#ffe1a8');
  const blue = new THREE.Color('#9fc0ff');
  const pink = new THREE.Color('#ff8fc8');
  const colour = new THREE.Color();
  const gauss = () => (random() + random() + random() - 1.5) / 1.5;
  for (let i = 0; i < count; i += 1) {
    const along = random() ** 1.25;
    const angle = armAngle(i % GALAXY_ARMS, along) + gauss() * 0.55 * (1.15 - along);
    const radius = along * RADIUS * 0.96;
    positions.set([
      Math.cos(angle) * radius + gauss() * 0.3,
      gauss() * 0.34 * (1 - along * 0.8),
      Math.sin(angle) * radius + gauss() * 0.3,
    ], i * 3);
    colour.lerpColors(warm, random() < 0.05 ? pink : blue, THREE.MathUtils.smoothstep(along, 0.08, 0.5));
    colour.multiplyScalar(0.2 + random() ** 2 * 0.9).toArray(colours, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
}

export function milkyWay(maps) {
  const scene = blankScene({ halfW: 6.3, halfH: 4.3, pitch: 0.82 });
  const spin = new THREE.Group();
  const random = seeded(77);
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(RADIUS * 2, RADIUS * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: maps.get('galaxy').texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  spin.add(disc, starField(11000, 0.045, random), starField(1500, 0.11, random));
  const core = glow([[0, '#fff4d8'], [0.16, 'rgba(255,214,140,0.75)'], [0.5, 'rgba(200,150,150,0.12)'], [1, 'rgba(0,0,0,0)']], 4.2);
  const here = glow([[0.55, 'rgba(0,0,0,0)'], [0.72, '#7ff6ff'], [1, 'rgba(0,0,0,0)']], 0.7);
  const angle = armAngle(0, HOME_ALONG);
  const home = new THREE.Vector3(Math.cos(angle), 0.02, Math.sin(angle)).multiplyScalar(HOME_ALONG * RADIUS);
  here.position.copy(home);
  spin.add(here);
  scene.group.add(spin, core);

  const at = new THREE.Vector3();
  scene.labels.push({
    kind: 'name', over: true, text: () => [local(TEXT.weAreHere)],
    at: (out) => out.copy(spin.localToWorld(at.copy(home))).setY(0.45),
  });
  scene.updates.push((dt, time) => {
    // It sways rather than turns, so "we are here" stays in view.
    spin.rotation.y = Math.sin(time * 0.08) * 0.16 + 1.2 - angle;
    here.scale.setScalar(0.7 + Math.sin(time * 4) * 0.09);
  });
  scene.note = TEXT.starDrawing;
  scene.bloom = 0.65;
  return scene;
}
