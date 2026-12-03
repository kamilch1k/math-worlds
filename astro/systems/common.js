// What the far-away scenes share: their shape, star colours, drawn planets, glows and letter tags.
import * as THREE from 'three';
import { createStar } from '../gfx/sun.js';
import { planetMaterial, planetGeometry, airShell } from '../gfx/planet-material.js';
import { glowSprite, glowTexture } from '../solar/overlays.js';
import { TEXT } from '../text.js';

export const RED = { deep: '#6e0f06', mid: '#d93c17', hot: '#ff9a5c', power: 1.2, cells: 3.5 };
export const ORANGE = { deep: '#b53a06', mid: '#ff8420', hot: '#ffd07a' };
export const YELLOW = { deep: '#e07a10', mid: '#ffc23a', hot: '#fff3c0' };

const LOOKS = {
  rust: { base: '#a85a38', bump: 0.8 },
  grey: { base: '#77767a', bump: 0.8 },
  ice: { base: '#b8d4e8', bump: 0.5 },
  night: { base: '#2c3050', bump: 0.7 },
  ocean: { base: '#12607a', air: '#4fc8e0', rim: '#1a6a88' },
  garden: { base: '#7a4a3a', ocean: true, air: '#6fa8ff', rim: '#2a4a80' },
  gastan: { base: '#c09a78', soft: 0.15, rim: '#4a3828' },
};

/** A far-away scene to fill in. view.y: the height looked at; view.horizon: it has a ground or sea. */
export const blankScene = (view) => ({
  group: new THREE.Group(),
  updates: [],
  hangs: [],
  labels: [],
  view: { y: 0, z: 0, pitch: 0.2, ...view },
  bloom: 0.7,
  fog: null,
  note: TEXT.drawing,
});

export function addStar(scene, look, radius) {
  const star = createStar({ spots: 0.6, ...look });
  star.group.scale.setScalar(radius);
  scene.group.add(star.group);
  scene.updates.push((dt, time) => star.update(time));
  return star;
}

/** A planet drawn from one of the painted maps, lit from `light` (a { value: Vector3 }). */
export function addPlanet(scene, maps, kind, radius, light = { value: new THREE.Vector3() }, fill = 0.4) {
  const look = LOOKS[kind];
  const root = new THREE.Group();
  const ball = new THREE.Mesh(planetGeometry(), planetMaterial({ map: maps.get(kind), light, fill: { value: fill }, ...look }));
  root.add(ball);
  if (look.air) root.add(airShell(look.air, light, 0.09));
  root.scale.setScalar(radius);
  scene.group.add(root);
  return { root, ball, light };
}

export function glow(stops, size) {
  const sprite = glowSprite(glowTexture(stops), size);
  sprite.material.map.userData.owned = true;
  return sprite;
}

export function orbitLine(scene, radius, opacity = 0.28) {
  const points = Array.from({ length: 161 }, (_, i) => {
    const a = (i / 160) * Math.PI * 2;
    return new THREE.Vector3(Math.sin(a) * radius, 0, Math.cos(a) * radius);
  });
  scene.group.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: '#8fb8ff', transparent: true, opacity }),
  ));
}

/** The planet's letter just under it, the way astronomers name them. */
export function letterTag(planet, letter) {
  return {
    kind: 'small',
    optional: true,
    at: (out) => out.copy(planet.root.position).setY(planet.root.position.y - planet.root.scale.x * 1.25),
    text: () => [letter],
  };
}
