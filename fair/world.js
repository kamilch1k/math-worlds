import * as THREE from 'three';
import { play } from '../core/sound.js';
import { createSky } from './art.js';
import { createPlaza } from './plaza.js';
import { createWheel } from './wheel.js';
import { createFireworks } from './fireworks.js';
import { fairVizKit } from './viz-kit.js';

export const FAIR_META = {
  title: { ru: 'Часовая ярмарка', en: 'Clockwork Fair' },
  subtitle: {
    ru: 'Зажигай кабинки колеса обозрения. Серии верных ответов запускают фейерверки!',
    en: 'Light up the Ferris wheel. Answer streaks launch fireworks!',
  },
  stage: { fov: 48, exposure: 1.08, bloom: { strength: 0.56, radius: 0.45, threshold: 0.93 } },
};

export function createFair(stage) {
  const { scene, camera, renderer, view } = stage;
  scene.fog = new THREE.Fog(0x98749b, 17, 75);
  createSky(scene);
  createPlaza(scene);
  const wheel = createWheel(scene);
  const fireworks = createFireworks(scene, renderer);

  scene.add(new THREE.HemisphereLight(0xffdbde, 0xa46ca4, 2.1));
  const key = new THREE.DirectionalLight(0xffd19f, 2.25);
  key.position.set(-7, 13, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa3a5ff, 1.32);
  rim.position.set(6, 7, -9);
  scene.add(rim);

  let mode = 'menu';
  let cameraDistance = 24;
  let angle = 0.24;
  let height = 8.1;
  const aim = new THREE.Vector3(0, 4.55, -1.2);

  function frame(dt, time) {
    const rounded = (mode === 'menu' ? 0.26 : 0.18) + 0.08 * Math.sin(time * 0.15);
    angle = THREE.MathUtils.damp(angle, rounded, 2.6, dt);
    cameraDistance = THREE.MathUtils.damp(cameraDistance, mode === 'play' ? 22.1 : 24, 2.2, dt);
    height = THREE.MathUtils.damp(height, mode === 'play' ? 7.1 : 8.1, 2.2, dt);
    camera.position.set(Math.sin(angle) * cameraDistance, height, Math.cos(angle) * cameraDistance - 1);
    const stacked = view.freeHeight < view.height;
    aim.y = stacked ? 5.75 : 4.55;
    camera.lookAt(aim);
    const fullHeight = camera.view.fullHeight;
    const widthNeeded = stacked ? 9.85 : 13.55;
    const heightNeeded = 13.3;
    const widthAngle = widthNeeded * fullHeight / view.freeWidth;
    const heightAngle = heightNeeded * fullHeight / view.freeHeight;
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(widthAngle, heightAngle) / (2 * cameraDistance)));
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  wheel.menu();
  frame(0, 0);
  return {
    vizKit: fairVizKit,
    update(dt, time) {
      frame(dt, time);
      wheel.update(dt, time);
      fireworks.update(dt);
    },
    onMenu() {
      mode = 'menu';
      wheel.menu();
      fireworks.reset();
    },
    onRoundStart() {
      mode = 'play';
      wheel.reset();
      fireworks.reset();
    },
    onCorrect({ streak, solved }) {
      wheel.step();
      if (streak % 3 === 0) {
        const side = Math.floor(streak / 3) % 2 ? -1 : 1;
        fireworks.launch(side * 4.8, 9.1, -4.7, solved);
        play([{ f: 500, to: 1260, at: 0.08, d: 0.32, gain: 0.085 }]);
      }
    },
    onRoundEnd({ solved }) {
      mode = 'end';
      wheel.celebrate();
      if (!solved) return;
      fireworks.launch(-5, 8.9, -4.8, 0);
      fireworks.launch(4.85, 9.7, -5.2, 2, 0.26);
      fireworks.launch(0.55, 11.2, -5.2, 1, 0.55);
    },
  };
}
