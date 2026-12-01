import * as THREE from 'three';
import { createTweens, ease } from './tween.js';

// Distance of the tray in front of the overlay camera.
const DEPTH = 30;
// The backdrop sits a little further back so the pictures never dip into it.
const BACK_OFFSET = 2;
const TOP_BAR_PX = 70;
const GUTTER_PX = 16;
// Share of the free height under the top bar that the picture band may take;
// narrow (phone) screens give it more, since the picture is all the width there is.
const BAND_SHARE = { wide: 0.5, narrow: 0.85 };
const NARROW_PX = 600;
const BAND_MIN_PX = 120;
const BAND_MAX_PX = 330;
const PAD_PX = 22;
// Small pictures (2 + 1) stop growing at this many pixels per counter.
const MAX_UNIT_PX = 58;
const RADIUS_PX = 22;
const RIM_PX = 2.5;
const FIT_RATE = 7;
const ENTER_TIME = 0.5;
const LEAVE_TIME = 0.45;
// Leaving pictures fly up and to the left, as a share of the band size.
const LEAVE_SHIFT = { x: -0.45, y: 0.6 };
const MAX_LEAVING = 2;
const SWAY = { speed: 0.7, angle: 0.05 };
const HIDDEN = 0.001;
// Backdrop look when a world kit's material('plate') gives nothing.
const PLATE = { colour: '#ffffff', opacity: 0.62 };

const BACKDROP_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const BACKDROP_FRAGMENT = /* glsl */ `
uniform vec2 uSize;
uniform float uRadius;
uniform float uRim;
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  vec2 q = abs(p) - uSize * 0.5 + uRadius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  // fwidth is 0 on the centre line, where smoothstep with equal edges is undefined.
  float aa = max(fwidth(d), 1e-4);
  float inside = 1.0 - smoothstep(-aa, aa, d);
  float rim = smoothstep(-uRim - aa, -uRim + aa, d) * inside;
  vec3 colour = uColor * (0.94 + 0.06 * vUv.y);
  gl_FragColor = vec4(mix(colour, vec3(1.0), rim * 0.7), inside * mix(uOpacity, 0.9, rim));
  #include <colorspace_fragment>
}`;

function createBackdrop(plate) {
  const material = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    uniforms: {
      uSize: { value: new THREE.Vector2(1, 1) },
      uRadius: { value: 0.1 },
      uRim: { value: 0.02 },
      uColor: { value: new THREE.Color(plate?.color ?? PLATE.colour) },
      uOpacity: { value: plate?.opacity ?? PLATE.opacity },
    },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.renderOrder = -10;
  return { mesh, size: { w: 0, h: 0 } };
}

/**
 * The band at the top of the free screen area where pictures float, fixed to the overlay camera.
 * Fits each picture to the band, brings pictures in and sends them off, and draws the backdrop.
 */
export function createTray(stage, kit) {
  const { scene } = stage.overlay;
  const hemi = new THREE.HemisphereLight('#ffffff', '#aab3cc', 2.2);
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(-0.5, 1, 0.9);
  scene.add(hemi, sun);

  const backdrop = createBackdrop(kit.material('plate'));
  scene.add(backdrop.mesh);
  const tweens = createTweens();
  const band = { x: 0, y: 0, w: 1, h: 1, pad: 0, unit: 1, perPixel: 1 };
  const entries = [];
  let time = 0;

  function measure(view) {
    const k = stage.overlay.pixelToWorld(DEPTH);
    const freeBelowBar = view.freeHeight - TOP_BAR_PX;
    const share = view.freeWidth < NARROW_PX ? BAND_SHARE.narrow : BAND_SHARE.wide;
    const bandPx = Math.min(BAND_MAX_PX, Math.max(BAND_MIN_PX, freeBelowBar * share));
    const widthPx = view.freeWidth - 2 * GUTTER_PX;
    const centreX = GUTTER_PX + widthPx / 2;
    const centreY = TOP_BAR_PX + bandPx / 2;
    Object.assign(band, {
      x: (centreX - view.width / 2) * k,
      y: (view.height / 2 - centreY) * k,
      w: widthPx * k,
      h: bandPx * k,
      pad: PAD_PX * k,
      unit: MAX_UNIT_PX * k,
      perPixel: k,
    });
  }
  stage.onResize(measure);
  measure(stage.view);

  function fitFor(picture) {
    return Math.min((band.w - 2 * band.pad) / picture.width, (band.h - 2 * band.pad) / picture.height, band.unit);
  }

  function place(entry) {
    const { root } = entry.picture;
    root.scale.setScalar(Math.max(HIDDEN, entry.fit * entry.appear));
    root.position.set(band.x + LEAVE_SHIFT.x * band.w * entry.out, band.y + LEAVE_SHIFT.y * band.h * entry.out, -DEPTH);
    root.rotation.y = Math.sin(time * SWAY.speed + entry.phase) * SWAY.angle;
  }

  function sizeBackdrop(current, dt) {
    let w = 0;
    let h = 0;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.picture !== current) continue;
      w = current.width * entry.fit + 2 * band.pad;
      h = current.height * entry.fit + 2 * band.pad;
    }
    const blend = Math.min(1, dt * FIT_RATE);
    backdrop.size.w += (w - backdrop.size.w) * blend;
    backdrop.size.h += (h - backdrop.size.h) * blend;
    // Further back, so scaled up to look the same size.
    const grow = (DEPTH + BACK_OFFSET) / DEPTH;
    const { mesh } = backdrop;
    mesh.visible = backdrop.size.w > band.pad;
    mesh.position.set(band.x * grow, band.y * grow, -DEPTH - BACK_OFFSET);
    mesh.scale.set(Math.max(HIDDEN, backdrop.size.w * grow), Math.max(HIDDEN, backdrop.size.h * grow), 1);
    const uniforms = mesh.material.uniforms;
    uniforms.uSize.value.set(mesh.scale.x, mesh.scale.y);
    uniforms.uRadius.value = Math.min(RADIUS_PX * band.perPixel * grow, mesh.scale.x / 2, mesh.scale.y / 2);
    uniforms.uRim.value = RIM_PX * band.perPixel * grow;
  }

  // Called when a leave finishes, or earlier when too many pictures are leaving at once.
  function remove(entry) {
    entry.picture.root.removeFromParent();
    const index = entries.indexOf(entry);
    if (index >= 0) entries.splice(index, 1);
  }

  return {
    enter(picture) {
      const entry = { picture, fit: fitFor(picture), appear: 0, out: 0, leaving: false, phase: Math.random() * Math.PI * 2 };
      entries.push(entry);
      scene.add(picture.root);
      tweens.add(entry, 'appear', ENTER_TIME, (k) => {
        entry.appear = k;
      }, { ease: ease.outBack });
      place(entry);
    },
    leave(picture) {
      const entry = entries.find((item) => item.picture === picture && !item.leaving);
      if (!entry) return;
      entry.leaving = true;
      const from = entry.appear;
      tweens.add(entry, 'appear', LEAVE_TIME, (k) => {
        entry.appear = from * (1 - k);
        entry.out = k;
      }, { ease: ease.inBack, done: () => remove(entry) });
      const leaving = entries.filter((item) => item.leaving);
      if (leaving.length > MAX_LEAVING) remove(leaving[0]);
    },
    update(dt, current) {
      time += dt;
      tweens.update(dt);
      const blend = Math.min(1, dt * FIT_RATE);
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        // Pictures with small pieces (coordinates) grow them when a picture unit takes few pixels.
        entry.picture.resize?.(entry.fit / band.perPixel);
        entry.picture.update(dt);
        if (!entry.leaving) entry.fit += (fitFor(entry.picture) - entry.fit) * blend;
        place(entry);
      }
      sizeBackdrop(current, dt);
    },
  };
}
