// Helpers drawn over the solar system: orbit lines, distance spokes, rings round the planets asked
// about, the pulse of light and the trail of a year.
import * as THREE from 'three';
import { VIEW, PLANETS } from '../catalog.js';

const SEGMENTS = 256;
const MAX_MARKS = 4;
const FAINT = 0.2;
const BRIGHT = 0.75;

export function glowTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, colour] of stops) fill.addColorStop(at, colour);
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function glowSprite(texture, size) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sprite.scale.setScalar(size);
  return sprite;
}

const circlePoint = (radius, angle) => new THREE.Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);

function line(points, colour, opacity, Material = THREE.LineBasicMaterial, options = {}) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geometry, new Material({ color: colour, transparent: true, opacity, depthWrite: false, ...options }));
}

export function createOverlays(group) {
  const orbits = Object.fromEntries(PLANETS.map((id) => {
    const points = Array.from({ length: SEGMENTS + 1 }, (_, i) => circlePoint(VIEW[id].orbit, (i / SEGMENTS) * Math.PI * 2));
    const orbit = line(points, VIEW[id].colour, FAINT);
    group.add(orbit);
    return [id, orbit];
  }));

  const markTexture = glowTexture([
    [0.62, 'rgba(0,0,0,0)'], [0.72, 'rgba(160,240,255,0.95)'], [0.8, 'rgba(80,200,255,0.35)'], [1, 'rgba(0,0,0,0)'],
  ]);
  const marks = Array.from({ length: MAX_MARKS }, () => {
    const mark = glowSprite(markTexture, 1);
    const spoke = line([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)], '#9fe8ff', 0.85, THREE.LineDashedMaterial, {
      dashSize: 0.22, gapSize: 0.14,
    });
    group.add(mark, spoke);
    return { mark, spoke };
  });

  const light = glowSprite(glowTexture([[0, '#ffffff'], [0.2, '#fff1b0'], [0.5, 'rgba(255,190,60,0.45)'], [1, 'rgba(0,0,0,0)']]), 1.1);
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(0.988, 1, 160).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe38a', transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  const beam = line([new THREE.Vector3(), new THREE.Vector3()], '#ffe9a0', 0.9);
  group.add(light, wave, beam);

  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 3), 3));
  const trail = new THREE.Line(trailGeometry, new THREE.LineBasicMaterial({ color: '#fff4b8', transparent: true, depthWrite: false }));
  trail.frustumCulled = false;
  group.add(trail);

  function reset(highlighted = [], visible = PLANETS) {
    for (const id of PLANETS) {
      orbits[id].visible = visible.includes(id);
      orbits[id].material.opacity = highlighted.includes(id) ? BRIGHT : FAINT;
    }
    for (const { mark, spoke } of marks) {
      mark.visible = false;
      spoke.visible = false;
    }
    for (const part of [light, wave, beam, trail]) part.visible = false;
  }

  return {
    reset,
    showOrbits(show) {
      for (const orbit of Object.values(orbits)) orbit.visible = show;
    },
    // The ring round planet number i, and (spoke) the dashed way to it from the Sun.
    mark(i, position, radius, time, withSpoke) {
      if (i >= MAX_MARKS) return;
      const { mark, spoke } = marks[i];
      mark.visible = true;
      mark.position.copy(position);
      mark.scale.setScalar((radius * 2.9 + 0.35) * (1 + Math.sin(time * 4) * 0.05));
      spoke.visible = withSpoke;
      if (!withSpoke) return;
      const ends = spoke.geometry.attributes.position;
      const length = position.length();
      const start = Math.min(0.9, (VIEW.sun.size * 1.05) / Math.max(length, 0.01));
      ends.setXYZ(0, position.x * start, position.y * start, position.z * start);
      ends.setXYZ(1, position.x, position.y, position.z);
      ends.needsUpdate = true;
      spoke.computeLineDistances();
    },
    // progress 0..1 of the way from the Sun to the target.
    pulse(target, progress) {
      const radius = target.length();
      light.visible = true;
      light.position.copy(target).multiplyScalar(progress);
      wave.visible = true;
      wave.scale.setScalar(Math.max(0.01, radius * progress));
      wave.material.opacity = 0.7 - progress * 0.4;
      beam.visible = true;
      const ends = beam.geometry.attributes.position;
      ends.setXYZ(1, light.position.x, light.position.y, light.position.z);
      ends.needsUpdate = true;
      return light.position;
    },
    // The part of an orbit already travelled, from angle `from` over `turn` radians.
    trail(radius, from, turn) {
      trail.visible = true;
      const points = trailGeometry.attributes.position;
      const sweep = Math.min(turn, Math.PI * 2);
      const at = new THREE.Vector3();
      for (let i = 0; i <= SEGMENTS; i += 1) {
        at.copy(circlePoint(radius, from + turn - sweep + (sweep * i) / SEGMENTS));
        points.setXYZ(i, at.x, 0.01, at.z);
      }
      points.needsUpdate = true;
    },
  };
}
