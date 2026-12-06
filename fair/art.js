import * as THREE from 'three';

export const COLORS = {
  cream: 0xffdc9e, gold: 0xd69a55, coral: 0xe5606c, plum: 0x632f58,
};

export const material = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...options });
const boxGeometry = new THREE.BoxGeometry();
const rodGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
const UP = new THREE.Vector3(0, 1, 0);

export function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function box(parent, surface, x, y, z, width, height, depth) {
  const object = mesh(parent, boxGeometry, surface, x, y, z);
  object.scale.set(width, height, depth);
  return object;
}

export function beam(parent, surface, from, to, radius) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const middle = start.clone().lerp(end, 0.5);
  const direction = end.sub(start);
  const object = mesh(parent, rodGeometry, surface, ...middle);
  object.scale.set(radius, direction.length(), radius);
  object.quaternion.setFromUnitVectors(UP, direction.normalize());
  return object;
}

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createSky(scene) {
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      dusk: { value: new THREE.Color(0xf18e92) },
      twilight: { value: new THREE.Color(0x5d518c) },
      night: { value: new THREE.Color(0x292950) },
    },
    vertexShader: `
      varying vec3 point;
      void main() {
        point = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 point;
      uniform vec3 dusk;
      uniform vec3 twilight;
      uniform vec3 night;
      void main() {
        vec3 direction = normalize(point);
        vec3 color = mix(dusk, twilight, smoothstep(-.12, .22, direction.y));
        color = mix(color, night, smoothstep(.08, .54, direction.y));
        float glow = smoothstep(.65, 1., dot(direction, normalize(vec3(-.58, .015, -.78))));
        color += glow * vec3(.18, .047, .035);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mesh(scene, new THREE.SphereGeometry(115, 28, 16), sky).renderOrder = -10;

  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 1, Math.PI * 0.32, Math.PI * 1.66, false);
  moonShape.quadraticCurveTo(-0.66, -0.04, 0.536, 0.844);
  const moon = mesh(scene, new THREE.ShapeGeometry(moonShape, 42), new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffdcaa).multiplyScalar(1.65), side: THREE.DoubleSide, fog: false,
  }), -22, 11.4, -37);
  moon.scale.setScalar(1.75);
  moon.rotation.z = -0.3;

  const random = randomSource(509);
  const points = [];
  for (let i = 0; i < 160; i++) {
    const heading = Math.PI * 2 * random();
    const pitch = 0.22 + random() * 0.82;
    const radius = 82;
    points.push(Math.cos(heading) * Math.cos(pitch) * radius,
      Math.sin(pitch) * radius, Math.sin(heading) * Math.cos(pitch) * radius);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({
    color: 0xffdbda, size: 0.15, opacity: 0.68, transparent: true, depthWrite: false, fog: false,
  })));
}
