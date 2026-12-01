import * as THREE from 'three';
import { makeRockGeometry, makeStarGeometry } from './shapes.js';
import { ROCKET_POINTS } from './rocket.js';
import { glowPalette } from './particles.js';
import { sounds } from './sounds.js';
import { smooth } from './motion.js';

// A wrong answer: a small googly-eyed rock bonks the rocket, which wobbles while the astronaut shrugs.
const FLY_IN = 0.45;
const BOUNCE = 1.2;
const START_OFFSET = new THREE.Vector3(2.6, 2.8, 0.8);
const BOUNCE_VELOCITY = new THREE.Vector3(2.2, 3.4, 0.6);
const FALL = -6;
const DIZZY_TIME = 1.8;
const DIZZY_CENTER = new THREE.Vector3(0.08, 0.78, 0.5);
const DUST = glowPalette(['#c9b8ff', '#ffffff', '#ffd6f5'], 1.1);

function makeRock() {
  const rock = new THREE.Group();
  rock.add(new THREE.Mesh(makeRockGeometry(0.3), new THREE.MeshStandardMaterial({ color: '#9b86b8', roughness: 0.85, flatShading: true })));
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  const black = new THREE.MeshBasicMaterial({ color: '#140f24' });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), white);
    eye.position.set(side * 0.1, 0.06, 0.25);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 8), black);
    pupil.position.set(-0.025, -0.025, 0.06);
    eye.add(pupil);
    rock.add(eye);
  }
  rock.visible = false;
  return rock;
}

export function createMishaps(scene, rocket, particles) {
  const rock = makeRock();
  const dizzy = new THREE.Group();
  const starGeometry = makeStarGeometry(0.5, 0.24, 0.1);
  const starMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe27a').multiplyScalar(1.6) });
  const dizzyStars = [0, 1, 2].map(() => {
    const star = new THREE.Mesh(starGeometry, starMaterial);
    star.scale.setScalar(0.16);
    dizzy.add(star);
    return star;
  });
  dizzy.position.copy(DIZZY_CENTER);
  dizzy.visible = false;
  rocket.body.add(dizzy);
  scene.add(rock);

  const start = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  let t = -1;
  let dizzyLeft = 0;

  function impact() {
    rocket.bonk();
    sounds.bonk();
    particles.burst('sphere', hit, DUST, 18, 2.2, 0.2, 0.6);
    velocity.copy(BOUNCE_VELOCITY);
    dizzyLeft = DIZZY_TIME;
  }

  return {
    bonk() {
      rocket.pointToWorld(start, ROCKET_POINTS.top).add(START_OFFSET);
      t = 0;
      rock.visible = true;
      rock.scale.setScalar(1);
    },
    reset() {
      t = -1;
      rock.visible = false;
      dizzyLeft = 0;
    },
    update(dt, time) {
      dizzyLeft -= dt;
      dizzy.visible = dizzyLeft > 0;
      if (dizzy.visible) {
        for (let i = 0; i < dizzyStars.length; i++) {
          const a = time * 6 + (i * Math.PI * 2) / 3;
          dizzyStars[i].position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.08, Math.sin(a) * 0.38);
          dizzyStars[i].rotation.z = time * 4;
        }
      }
      if (t < 0) return;
      const before = t;
      t += dt;
      if (t < FLY_IN) {
        rocket.pointToWorld(hit, ROCKET_POINTS.top);
        rock.position.lerpVectors(start, hit, smooth(t / FLY_IN));
        rock.rotation.set(0, -0.4, 0);
        return;
      }
      if (before < FLY_IN) impact();
      rock.rotation.x += dt * 5;
      rock.rotation.z += dt * 3;
      velocity.y += FALL * dt;
      rock.position.addScaledVector(velocity, dt);
      const left = FLY_IN + BOUNCE - t;
      rock.scale.setScalar(Math.max(0.001, Math.min(1, left / 0.3)));
      if (left <= 0) {
        t = -1;
        rock.visible = false;
      }
    },
  };
}
