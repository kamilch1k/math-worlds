import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const MAX_PIXEL_RATIO = 2;
const MAX_DT = 0.05;

/**
 * Renderer, scene, camera and post effects shared by every world.
 * The HUD covers part of the screen, so setSafeArea shifts the camera centre
 * into the free part instead of the world hiding behind the panel.
 */
export function createStage({ fov = 45, exposure = 1, bloom = { strength: 0.35, radius: 0.5, threshold: 0.85 } } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'scene';
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 500);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), bloom.strength, bloom.radius, bloom.threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const safe = { right: 0, bottom: 0 };
  const updaters = [];
  const clock = new THREE.Clock();

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    const fullW = w + safe.right;
    const fullH = h + safe.bottom;
    camera.aspect = fullW / fullH;
    camera.setViewOffset(fullW, fullH, safe.right, safe.bottom, w, h);
    camera.updateProjectionMatrix();
  }

  let extraTime = 0;

  function step(dt) {
    for (const update of updaters) update(dt, clock.elapsedTime + extraTime);
  }

  function frame() {
    step(Math.min(clock.getDelta(), MAX_DT));
    composer.render();
  }

  window.addEventListener('resize', resize);
  resize();
  renderer.setAnimationLoop(frame);

  return {
    THREE,
    renderer,
    scene,
    camera,
    composer,
    bloomPass,
    onUpdate(fn) {
      updaters.push(fn);
    },
    // Runs the world forward without drawing; screenshot checks use it on slow software WebGL.
    advance(seconds, dt = 1 / 60) {
      for (let done = 0; done < seconds; done += dt) {
        extraTime += dt;
        step(dt);
      }
    },
    // Pixels covered by the HUD on the right (wide screens) or bottom (phones).
    setSafeArea(area) {
      safe.right = area.right;
      safe.bottom = area.bottom;
      resize();
    },
  };
}
