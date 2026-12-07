import * as T from 'three';
import { el, replayClass } from '../core/dom.js';
import { local } from '../core/i18n.js';
import { play } from '../core/sound.js';
import { createAtmosphere, createCanyon, seedRandom } from './canyon.js';
import { createCar } from './car.js';
import { createRivals } from './rivals.js';
import { createGate, createTrack, heading, path } from './track.js';

export const META = {
  title: { ru: 'Неоновый трек', en: 'Neon Circuit' },
  subtitle: {
    ru: 'Решай примеры, разгоняй болид и проезжай контрольные точки!',
    en: 'Solve problems to boost your car and clear checkpoints!',
  },
  stage: { fov: 43, exposure: 1, bloom: { strength: 0.29, radius: 0.47, threshold: 1.12 } },
};

const MESSAGES = {
  checkpoint: { ru: 'Контрольная точка', en: 'Checkpoint' },
  progress: { ru: 'Точки', en: 'Checkpoints' },
  finish: { ru: 'Финиш!', en: 'Finish!' },
  nitro: { ru: 'Нитро!', en: 'Nitro!' },
  speed: { ru: 'км/ч', en: 'km/h' },
  place: { ru: 'Место', en: 'Place' },
  overtake: { ru: 'Обгон!', en: 'Overtake!' },
  win: { ru: 'Финиш! Ты первый!', en: 'Finish! You won!' },
  podium: { ru: 'Финиш! Ты на подиуме!', en: 'Finish! You made the podium!' },
};

const CHECKPOINT_SIZE = 4;
const START_DISTANCE = 20;

function createDashboard() {
  const overlay = el('div', 'race-overlay');
  const dash = el('div', 'race-dash');
  const speedometer = el('div', 'race-speed');
  const value = el('b', '', '0');
  const unit = el('span');
  speedometer.append(value, unit);

  const progress = el('div', 'race-progress');
  const count = el('strong');
  const sectors = el('div', 'race-sectors');
  const lights = Array.from({ length: CHECKPOINT_SIZE }, () => el('i', 'race-sector'));
  sectors.append(...lights);
  sectors.setAttribute('aria-hidden', 'true');
  progress.append(count, sectors);
  const standing = el('div', 'race-place');
  dash.append(speedometer, progress, standing);
  dash.hidden = true;

  const toast = el('div', 'race-toast');
  toast.hidden = true;
  toast.role = 'status';
  overlay.append(dash, toast);
  document.body.append(overlay);
  let cleared = 0;
  let lastSpeed = -1;
  let place = '';
  let activeMessage = null;
  let timer = 0;

  function render() {
    unit.textContent = local(MESSAGES.speed);
    count.textContent = `${local(MESSAGES.progress)} ${Math.floor(cleared / CHECKPOINT_SIZE)}`;
    lights.forEach((light, i) => light.classList.toggle('active', cleared % CHECKPOINT_SIZE > i));
    standing.textContent = place && `${local(MESSAGES.place)} ${place}`;
    if (activeMessage) toast.textContent = local(MESSAGES[activeMessage]);
  }
  window.addEventListener('langchange', render);
  render();

  return {
    show(visible) { dash.hidden = !visible; },
    setSpeed(speed) {
      const kmh = Math.round(speed * 3.6);
      if (kmh === lastSpeed) return;
      lastSpeed = kmh;
      value.textContent = String(kmh);
    },
    setPlace(now, of) {
      place = `${now}/${of}`;
      render();
    },
    setProgress(solved) {
      cleared = solved;
      render();
    },
    notify(message) {
      activeMessage = message;
      clearTimeout(timer);
      toast.textContent = local(MESSAGES[message]);
      toast.hidden = false;
      replayClass(toast, 'show');
      timer = setTimeout(() => {
        activeMessage = null;
        toast.hidden = true;
      }, 1480);
    },
    clear() {
      clearTimeout(timer);
      activeMessage = null;
      toast.hidden = true;
    },
  };
}

function createSpeedLines(scene) {
  const count = 38;
  const vertices = new Float32Array(count * 6);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage));
  const material = new T.LineBasicMaterial({
    color: 0xffd3a2, transparent: true, depthWrite: false, opacity: 0, blending: T.AdditiveBlending,
  });
  const lines = new T.LineSegments(geometry, material);
  lines.frustumCulled = false;
  scene.add(lines);
  const random = seedRandom(2020);
  const fragments = Array.from({ length: count }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (3.8 + random() * 4.8),
    y: 0.045 + random() * 0.25,
    z: random() * 43,
    length: 0.25 + random() * 1.75,
  }));

  return (distance, boost) => {
    lines.visible = boost > 0.06;
    if (!lines.visible) return;
    material.opacity = Math.min(0.54, boost * 0.40);
    const center = path(distance);
    fragments.forEach((bit, i) => {
      const z = 8 - ((bit.z - distance) % 43 + 43) % 43;
      const x = bit.x + path(distance - z) - center;
      vertices.set([x, bit.y, z, x, bit.y, z + bit.length * boost], i * 6);
    });
    geometry.attributes.position.needsUpdate = true;
  };
}

const plate = { color: '#e0f8ef', opacity: 0.28 };

export function createWorld(stage) {
  const { scene, camera } = stage;
  createAtmosphere(scene);
  const canyon = createCanyon(scene);
  const track = createTrack(scene);
  const gate = createGate(scene);
  const car = createCar({ color: 0x85e5c8, stripe: 0xf27050, number: '24' });
  scene.add(car.group);
  const rivals = createRivals(scene);
  const speedLines = createSpeedLines(scene);
  const dash = createDashboard();
  const look = new T.Vector3();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let mode = 'menu';
  let distance = START_DISTANCE;
  let speed = 0;
  let boost = 0;
  let braking = 0;
  let lane = -1.08;
  let pass = null;
  let finishGate = null;
  let finishFrame = 0;
  let place = rivals.count;

  function reset(next) {
    mode = next;
    distance = START_DISTANCE;
    speed = boost = braking = 0;
    lane = -1.08;
    pass = null;
    finishGate = null;
    finishFrame = 0;
    dash.clear();
    dash.setProgress(0);
    rivals.reset(distance);
    place = rivals.count;
    dash.setPlace(place, rivals.count);
    dash.setSpeed(0);
    dash.show(next === 'play');
  }

  function updatePlace() {
    const now = rivals.place(distance);
    if (now === place) return;
    if (now < place) {
      dash.notify('overtake');
      play([{ f: 520, to: 880, d: 0.18, type: 'triangle', gain: 0.05 }]);
    }
    place = now;
    dash.setPlace(place, rivals.count);
  }

  function render(dt, time) {
    const still = motion.matches;
    const resting = mode === 'menu';
    const end = mode === 'end';
    const targetSpeed = resting ? 0 : end ? Math.min(9, Math.max(0, 9 - finishFrame * 4.4)) : 10.2 + 23.5 * boost - 6.4 * braking;
    speed += (targetSpeed - speed) * Math.min(1, dt * (braking > 0.1 ? 4 : 2.8));
    distance += speed * dt;
    boost = Math.max(0, boost - dt * (braking > 0.1 ? 0.95 : 0.46));
    braking = Math.max(0, braking - dt * 1.25);
    if (end) finishFrame += dt;

    const showDistance = pass === null ? finishGate : pass;
    const openingGate = START_DISTANCE + 23;
    gate.update(showDistance ?? (distance < openingGate + 9 ? openingGate : null), distance);
    if (pass !== null && distance > pass + 8) pass = null;

    const bend = heading(distance);
    const centre = path(distance);
    const laneGoal = -1.08 + (resting ? 0 : Math.sin(distance / 24) * 0.36 + braking * 0.46);
    lane += (laneGoal - lane) * Math.min(1, dt * 4);
    car.group.position.x = lane;
    car.group.rotation.y = bend + braking * 0.105;
    car.update(dt, time, speed, still ? 0 : -bend * (0.075 + boost * 0.045), braking * 0.028 - boost * 0.037, boost);

    rivals.update(dt, time, distance, mode === 'play');
    if (mode === 'play') updatePlace();
    track.update(distance);
    canyon.update(distance, centre, path);
    speedLines(distance, still ? 0 : boost);
    dash.setSpeed(speed);

    const { width, height, freeWidth, freeHeight } = stage.view;
    const narrow = width <= 859;
    const orbit = resting && !still ? Math.sin(time * 0.53) * 0.25 : 0;
    const shake = still ? 0 : Math.sin(time * 42) * (boost * 0.019 + braking * 0.055);
    const cameraX = (narrow ? 1.92 : resting ? 2.72 : 1.92) + orbit;
    const cameraZ = narrow ? 17.4 : resting ? 8.2 : 8.05;
    const room = Math.max(0, 0.86 - freeWidth / freeHeight);
    const sine = Math.sin(bend);
    const cosine = Math.cos(bend);
    camera.position.set(lane + cameraX * cosine + cameraZ * sine + shake,
      (narrow ? 4.2 : 3.35) + shake * 0.5, cameraZ * cosine - cameraX * sine + room * 1.6 + boost * 0.13);
    look.set(lane, 0.72, 0);
    camera.lookAt(look);
    // Keep the player in the free frame, with room above for the maths picture and the road ahead.
    const focalLength = (2 * height - freeHeight) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov) / 2));
    camera.rotateY(-Math.atan2(freeWidth * (narrow ? 0 : 0.078), focalLength));
    camera.rotateX(Math.atan2(freeHeight * (narrow ? 0.24 : 0.157), focalLength));
  }

  return {
    vizKit: { material: (role) => role === 'plate' ? plate : undefined },
    update: render,
    onMenu() {
      reset('menu');
      render(0, 0);
    },
    onRoundStart() {
      reset('play');
      play([{ f: 130, to: 340, d: 0.45, type: 'triangle', gain: 0.08 }]);
    },
    onCorrect(result) {
      const streak = Math.min(result.streak, 8);
      boost = Math.min(1.7, 0.80 + streak * 0.09 + boost * 0.16);
      braking = 0;
      dash.setProgress(result.solved);
      play([{ f: 105 + streak * 14, to: 360 + streak * 37, d: 0.33, type: 'sawtooth', gain: 0.027 }]);
      if (result.solved % CHECKPOINT_SIZE === 0) {
        dash.notify('checkpoint');
        pass = distance + 17;
        play([392, 523, 659].map((f, i) => ({ f, at: i * 0.07, d: 0.21, type: 'triangle', gain: 0.065 })));
      } else if (result.streak % 3 === 0) {
        dash.notify('nitro');
      }
    },
    onWrong() {
      braking = 1;
      boost *= 0.24;
      play([{ f: 255, to: 110, d: 0.19, type: 'triangle', gain: 0.036 }]);
    },
    onRoundEnd() {
      mode = 'end';
      finishFrame = 0;
      pass = null;
      finishGate = distance + 8;
      boost = 0;
      braking = 0;
      dash.show(false);
      dash.notify(place === 1 ? 'win' : place <= 3 ? 'podium' : 'finish');
    },
  };
}
