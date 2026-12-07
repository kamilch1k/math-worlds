// The home scene: one diorama per world on a slowly turning ring. The chosen one turns to the front and
// grows; dragging, swiping, the arrow keys or a click on a diorama turn the ring.
import * as THREE from 'three';

const RADIUS = 6.2;
const FRONT_SCALE = 1.15;
const WIDE_LIFT = 0.2;
const BACK_SCALE = 0.8;
const TURN_EASE = 5;
const SPIN = 0.25;
const DRAG_TURN = 0.006;
// A press that moves less than this is a click, not a drag.
const CLICK_PIXELS = 6;

export function createRing(canvas, builders, { onFocus, onOpen }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2a1f5c, 14, 30);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x3a2a5a, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.position.set(4, 10, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(RADIUS + 3, 64), new THREE.ShadowMaterial({ opacity: 0.25 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const step = (Math.PI * 2) / builders.length;
  const stands = builders.map((build, index) => {
    const group = new THREE.Group();
    const update = build(group);
    // Place moving parts once, for visitors who turned motion off.
    update?.(0);
    group.traverse((node) => { node.userData.index = index; });
    scene.add(group);
    return { group, update };
  });

  let focus = 0;
  let angle = 0;
  let target = 0;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function choose(index, { snap = false } = {}) {
    const count = stands.length;
    const next = ((index % count) + count) % count;
    // Turn the short way round to the new front.
    let delta = (next - focus) % count;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    target += delta * step;
    if (snap) angle = target;
    focus = next;
    onFocus(focus);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Narrow screens step back so the front diorama and its neighbours still fit.
    const narrow = camera.aspect < 1;
    const back = narrow ? 9 + (1 - camera.aspect) * 9 : 9.5;
    camera.position.set(0, narrow ? 5.1 : 4.6, RADIUS + back);
    camera.lookAt(0, 1.15, RADIUS - 1.2);
    // Wide screens draw the ring higher, so the front diorama stands above the world card.
    camera.setViewOffset(width, height, 0, narrow ? 0 : height * WIDE_LIFT, width, height);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);

  // Pointer: drag to turn, click a diorama to bring it round or open it.
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  let press = null;
  function pick(event) {
    const box = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(stands.map((stand) => stand.group), true)[0]?.object.userData.index ?? null;
  }
  canvas.addEventListener('pointerdown', (event) => {
    press = { x: event.clientX, start: target, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!press) {
      canvas.style.cursor = pick(event) === null ? 'grab' : 'pointer';
      return;
    }
    const dx = event.clientX - press.x;
    press.moved = Math.max(press.moved, Math.abs(dx));
    if (press.moved > CLICK_PIXELS) target = press.start - dx * DRAG_TURN;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!press) return;
    const { moved } = press;
    press = null;
    if (moved > CLICK_PIXELS) {
      // Settle on the diorama nearest the front.
      const nearest = Math.round(target / step);
      const count = stands.length;
      focus = ((nearest % count) + count) % count;
      target = nearest * step;
      onFocus(focus);
      return;
    }
    const hit = pick(event);
    if (hit === null) return;
    if (hit === focus) onOpen(focus);
    else choose(hit);
  });

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;
    angle += (target - angle) * Math.min(1, dt * TURN_EASE);
    stands.forEach(({ group, update }, index) => {
      const a = index * step - angle;
      group.position.set(Math.sin(a) * RADIUS, 0, Math.cos(a) * RADIUS);
      const front = Math.max(0, Math.cos(a));
      group.scale.setScalar(BACK_SCALE + (FRONT_SCALE - BACK_SCALE) * front ** 4);
      group.rotation.y = still.matches ? 0.5 : Math.sin(t * SPIN + index) * 0.5;
      if (!still.matches) update?.(t);
    });
    renderer.render(scene, camera);
  });

  return { choose, next: () => choose(focus + 1), previous: () => choose(focus - 1), get focus() { return focus; } };
}
