// Paints equirectangular planet maps on the GPU, one per frame, so loading never freezes the page.
import * as THREE from 'three';
import { NOISE, GEO } from './glsl.js';

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// A recipe defines vec4 paint(vec3 p, vec2 uv): an sRGB colour plus a data channel in alpha.
const fragment = (recipe) => /* glsl */ `
varying vec2 vUv;
${NOISE}
${GEO}
${recipe}
void main() {
  float lon = (vUv.x - 0.5) * 6.2831853;
  float lat = (vUv.y - 0.5) * 3.14159265;
  vec3 p = vec3(cos(lat) * cos(lon), sin(lat), -cos(lat) * sin(lon));
  vec4 c = paint(p, vUv);
  gl_FragColor = vec4(pow(clamp(c.rgb, 0.0, 1.0), vec3(2.2)), clamp(c.a, 0.0, 1.0));
}
`;

export function createBaker(renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const queue = [];
  const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  function run({ target, material, ready }) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    material.dispose();
    ready.value = 1;
  }

  return {
    // Returns { texture, ready } at once; ready (usable as a uniform) turns 1 when painted.
    bake(recipe, { width = 1024, height = 512, uniforms = {}, urgent = false } = {}) {
      const target = new THREE.WebGLRenderTarget(width, height, {
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        colorSpace: THREE.SRGBColorSpace,
        wrapS: THREE.RepeatWrapping,
        anisotropy,
      });
      const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: fragment(recipe), uniforms });
      const job = { target, material, ready: { value: 0 } };
      if (urgent) queue.unshift(job);
      else queue.push(job);
      return { texture: target.texture, ready: job.ready };
    },
    update() {
      if (queue.length) run(queue.shift());
    },
    get pending() {
      return queue.length;
    },
  };
}
