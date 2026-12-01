import * as THREE from 'three';

const TEXTURE_SIZE = 128;
const POP_IN = 0.12;

function canvasTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  draw(canvas.getContext('2d'), TEXTURE_SIZE);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function heartPath(g, s) {
  g.beginPath();
  g.moveTo(s * 0.5, s * 0.88);
  g.bezierCurveTo(s * 0.1, s * 0.6, s * 0.02, s * 0.36, s * 0.2, s * 0.2);
  g.bezierCurveTo(s * 0.34, s * 0.08, s * 0.47, s * 0.16, s * 0.5, s * 0.3);
  g.bezierCurveTo(s * 0.53, s * 0.16, s * 0.66, s * 0.08, s * 0.8, s * 0.2);
  g.bezierCurveTo(s * 0.98, s * 0.36, s * 0.9, s * 0.6, s * 0.5, s * 0.88);
}

// White shapes, tinted per particle by the instance colour.
const SHAPES = {
  heart(g, s) {
    heartPath(g, s);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = s * 0.06;
    g.strokeStyle = 'rgba(120, 40, 70, 0.55)';
    g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, 0.9)';
    g.beginPath();
    g.ellipse(s * 0.3, s * 0.32, s * 0.07, s * 0.045, -0.6, 0, Math.PI * 2);
    g.fill();
  },
  sparkle(g, s) {
    const glow = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#ffffff';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s * 0.08 : s * 0.48;
      const a = (i / 8) * Math.PI * 2;
      g.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r);
    }
    g.fill();
  },
  z(g, s) {
    g.font = `900 ${s * 0.8}px Nunito, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = s * 0.1;
    g.strokeStyle = 'rgba(80, 60, 120, 0.7)';
    g.strokeText('z', s / 2, s / 2);
    g.fillStyle = '#ffffff';
    g.fillText('z', s / 2, s / 2);
  },
  confetti(g, s) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(s * 0.3, s * 0.1, s * 0.4, s * 0.8, s * 0.08);
    g.fill();
  },
};

const tmpMatrix = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const spinQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const BUBBLE_TINT = new THREE.Color(0.85, 0.85, 0.85);

/** A pool of textured quads (hearts, sparkles, z's, confetti) drawn in one call. */
export class Particles {
  constructor(scene, shape, max, { additive = false, billboard = true } = {}) {
    this.max = max;
    this.billboard = billboard;
    this.next = 0;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.age = new Float32Array(max).fill(1);
    this.life = new Float32Array(max).fill(1);
    this.size = new Float32Array(max);
    this.rot = new Float32Array(max);
    this.spin = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.wobble = new Float32Array(max);
    const material = new THREE.MeshBasicMaterial({
      map: canvasTexture(SHAPES[shape]),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, max);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    const white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, white);
    this.clear();
    scene.add(this.mesh);
  }

  spawn({ at, vel = [0, 0, 0], life = 1.2, size = 0.25, color, gravity = 0, wobble = 0, spin = 0 }) {
    const i = this.next;
    this.next = (this.next + 1) % this.max;
    this.pos.set([at.x, at.y, at.z], i * 3);
    this.vel.set(vel, i * 3);
    this.age[i] = 0;
    this.life[i] = life;
    this.size[i] = size;
    this.rot[i] = Math.random() * Math.PI * 2;
    this.spin[i] = spin;
    this.gravity[i] = gravity;
    this.wobble[i] = wobble;
    this.mesh.setColorAt(i, color);
    this.mesh.instanceColor.needsUpdate = true;
  }

  clear() {
    this.age.fill(1);
    this.life.fill(1);
    tmpMatrix.makeScale(0, 0, 0);
    for (let i = 0; i < this.max; i++) this.mesh.setMatrixAt(i, tmpMatrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt, camera) {
    let touched = false;
    for (let i = 0; i < this.max; i++) {
      if (this.age[i] >= this.life[i]) continue;
      touched = true;
      this.age[i] += dt;
      const f = this.age[i] / this.life[i];
      const k = i * 3;
      this.vel[k + 1] -= this.gravity[i] * dt;
      this.pos[k] += (this.vel[k] + Math.sin(this.age[i] * 5 + i) * this.wobble[i]) * dt;
      this.pos[k + 1] += this.vel[k + 1] * dt;
      this.pos[k + 2] += this.vel[k + 2] * dt;
      this.rot[i] += this.spin[i] * dt;
      const grow = Math.min(1, this.age[i] / POP_IN);
      const fade = f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1;
      const s = f >= 1 ? 0 : this.size[i] * grow * fade;
      if (this.billboard) {
        tmpQuat.copy(camera.quaternion).multiply(spinQuat.setFromAxisAngle(Z_AXIS, Math.sin(this.rot[i]) * 0.3));
      } else {
        tmpQuat.setFromEuler(tmpEuler.set(this.rot[i], this.rot[i] * 0.7, this.rot[i] * 1.3));
      }
      tmpMatrix.compose(tmpPos.set(this.pos[k], this.pos[k + 1], this.pos[k + 2]), tmpQuat, tmpScale.set(s, s, s));
      this.mesh.setMatrixAt(i, tmpMatrix);
    }
    if (touched) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Speech bubble with a "?" that pops up over a puzzled cat. */
export class Bubble {
  constructor(scene) {
    const texture = canvasTexture((g, s) => {
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#6b4250';
      g.lineWidth = s * 0.05;
      g.beginPath();
      g.ellipse(s / 2, s * 0.44, s * 0.4, s * 0.36, 0, 0, Math.PI * 2);
      g.moveTo(s * 0.36, s * 0.74);
      g.lineTo(s * 0.26, s * 0.95);
      g.lineTo(s * 0.52, s * 0.79);
      g.fill();
      g.stroke();
      g.fillStyle = '#f0503c';
      g.font = `900 ${s * 0.5}px Nunito, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', s / 2, s * 0.47);
    });
    // Slightly below white so bloom does not wash the "?" out.
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false, color: BUBBLE_TINT }));
    this.sprite.visible = false;
    this.sprite.renderOrder = 3;
    this.time = 0;
    scene.add(this.sprite);
  }

  show(duration = 1.5) {
    this.time = duration;
    this.duration = duration;
    this.sprite.visible = true;
  }

  update(dt, anchor) {
    if (!this.sprite.visible) return;
    this.time -= dt;
    if (this.time <= 0) {
      this.sprite.visible = false;
      return;
    }
    const age = this.duration - this.time;
    const pop = Math.min(1, age / 0.18) * (this.time < 0.2 ? this.time / 0.2 : 1);
    const wobble = 1 + 0.12 * Math.sin(age * 14) * Math.exp(-age * 3);
    this.sprite.scale.setScalar(0.62 * pop * wobble);
    this.sprite.position.copy(anchor).add(tmpPos.set(0.38, 0.55 + 0.04 * Math.sin(age * 4), 0));
  }
}
