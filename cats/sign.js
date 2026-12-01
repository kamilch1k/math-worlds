import * as THREE from 'three';
import { local } from '../core/i18n.js';
import { gradientMap } from './toon.js';

const WIDTH = 1024;
const HEIGHT = 256;
const FONT = '700 120px Comfortaa, Nunito, sans-serif';
// Hangs in front of the upper window panes, so it is in view in every shot.
const SIGN_AT = new THREE.Vector3(-0.15, 3.15, -5.3);
const SIGN_SIZE = [1.9, 0.48];
const CORD_LENGTH = 1.5;

function paw(g, x, y, r) {
  g.beginPath();
  g.ellipse(x, y + r * 0.35, r * 0.62, r * 0.5, 0, 0, Math.PI * 2);
  g.fill();
  for (const [dx, dy] of [[-0.62, -0.32], [-0.22, -0.7], [0.22, -0.7], [0.62, -0.32]]) {
    g.beginPath();
    g.arc(x + dx * r, y + dy * r, r * 0.22, 0, Math.PI * 2);
    g.fill();
  }
}

function draw(canvas, text) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle = '#8a4f34';
  g.beginPath();
  g.roundRect(8, 8, WIDTH - 16, HEIGHT - 16, 80);
  g.fill();
  g.fillStyle = '#c07a4f';
  g.beginPath();
  g.roundRect(26, 26, WIDTH - 52, HEIGHT - 52, 64);
  g.fill();
  g.fillStyle = '#fff3e2';
  g.font = FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, WIDTH / 2, HEIGHT / 2 + 8, WIDTH - 300);
  g.fillStyle = '#ffd0c2';
  paw(g, 110, 138, 46);
  paw(g, WIDTH - 110, 138, 46);
}

/** Wooden café sign hanging in the window, redrawn when the language changes; returns its mesh so it can swing. */
export function addSign(scene, title) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshToonMaterial({ map: texture, gradientMap, transparent: true, alphaTest: 0.5 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_SIZE[0], SIGN_SIZE[1]), material);
  sign.position.copy(SIGN_AT);
  const cord = new THREE.MeshBasicMaterial({ color: '#6b4a3c' });
  for (const side of [-1, 1]) {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, CORD_LENGTH, 4), cord);
    string.position.set(side * SIGN_SIZE[0] * 0.36, SIGN_SIZE[1] / 2 + CORD_LENGTH / 2 - 0.05, -0.01);
    sign.add(string);
  }
  scene.add(sign);

  const redraw = () => {
    draw(canvas, local(title));
    texture.needsUpdate = true;
  };
  redraw();
  document.fonts?.load(FONT).then(redraw, () => {});
  window.addEventListener('langchange', redraw);
  return sign;
}
