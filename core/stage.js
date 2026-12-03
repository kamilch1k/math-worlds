import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const MAX_PIXEL_RATIO = 2;
const MAX_DT = 0.05;
// Game clocks follow real time even at a few frames a second; a longer gap (a hidden tab) does not count.
const MAX_CLOCK_DT = 0.5;
const OVERLAY_FOV = 30;

/**
 * Renderer, scene, camera and post effects shared by every world.
 * The HUD covers part of the screen, so setSafeArea shifts the camera centre
 * into the free part instead of the world hiding behind the panel.
 * The overlay scene (problem pictures) is drawn last, on top of the world,
 * with its own fixed camera and without fog, bloom or tone mapping, so it looks the same in every world.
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
  // In the scene so worlds can hang objects on the camera.
  scene.add(camera);

  const overlayScene = new THREE.Scene();
  const overlayCamera = new THREE.PerspectiveCamera(OVERLAY_FOV, 1, 0.1, 200);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), bloom.strength, bloom.radius, bloom.threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const safe = { right: 0, bottom: 0 };
  // Canvas size and the part of it the HUD leaves free, in CSS pixels.
  const view = { width: 1, height: 1, freeWidth: 1, freeHeight: 1 };
  const updaters = [];
  const resizers = [];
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
    overlayCamera.aspect = w / h;
    overlayCamera.updateProjectionMatrix();
    view.width = w;
    view.height = h;
    view.freeWidth = Math.max(1, w - safe.right);
    view.freeHeight = Math.max(1, h - safe.bottom);
    for (const fn of resizers) fn(view);
  }

  let extraTime = 0;

  function step(dt, clockDt) {
    for (const update of updaters) update(dt, clock.elapsedTime + extraTime, clockDt);
  }

  function renderOverlay() {
    const toneMapping = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlayScene, overlayCamera);
    renderer.autoClear = true;
    renderer.toneMapping = toneMapping;
  }

  function frame() {
    const delta = clock.getDelta();
    step(Math.min(delta, MAX_DT), Math.min(delta, MAX_CLOCK_DT));
    composer.render();
    renderOverlay();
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
    view,
    overlay: {
      scene: overlayScene,
      camera: overlayCamera,
      // World units per CSS pixel on a plane this far in front of the overlay camera.
      pixelToWorld(depth) {
        return (2 * depth * Math.tan(THREE.MathUtils.degToRad(OVERLAY_FOV) / 2)) / view.height;
      },
    },
    onUpdate(fn) {
      updaters.push(fn);
    },
    onResize(fn) {
      resizers.push(fn);
    },
    // Runs the world forward without drawing; screenshot checks use it on slow software WebGL.
    advance(seconds, dt = 1 / 60) {
      for (let done = 0; done < seconds; done += dt) {
        extraTime += dt;
        step(dt, dt);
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
