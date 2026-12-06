import * as T from 'three';

const SUN = new T.Vector3(0.36, 0.115, -0.93).normalize();
const HORIZON = new T.Color(0xe39787);

const skyVert = `
  varying vec3 skyDirection;
  void main() {
    skyDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFrag = `
  uniform vec3 sun;
  uniform vec3 horizon;
  varying vec3 skyDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 n = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), n.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), n.x), n.y);
  }

  void main() {
    vec3 dir = normalize(skyDirection);
    float h = dir.y;
    vec3 zenith = vec3(0.10, 0.12, 0.28);
    vec3 rose = vec3(0.58, 0.27, 0.35);
    vec3 color = mix(horizon, rose, smoothstep(-0.04, 0.23, h));
    color = mix(color, zenith, smoothstep(0.10, 0.63, h));
    float dist = length(dir - sun);
    float glow = exp(-dist * 6.2);
    color += vec3(0.51, 0.235, 0.08) * glow;
    float disc = 1.0 - smoothstep(0.042, 0.046, dist);
    color = mix(color, vec3(1.0, 0.84, 0.49), disc);
    float clouds = noise(vec2(dir.x * 7.0 + dir.z * 3.0, h * 68.0));
    clouds = clouds * 0.69 + noise(vec2(dir.x * 24.0, h * 151.0)) * 0.31;
    float cloudsMask = smoothstep(0.52, 0.84, clouds) * smoothstep(0.065, 0.16, h)
      * (1.0 - smoothstep(0.30, 0.60, h)) * (1.0 - disc);
    color = mix(color, vec3(0.48, 0.265, 0.36) + glow * vec3(0.31, 0.20, 0.09), cloudsMask * 0.63);
    float silhouette = (1.0 - smoothstep(-0.12, 0.015, h));
    color = mix(color, vec3(0.35, 0.20, 0.26), silhouette);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createAtmosphere(scene) {
  scene.fog = new T.Fog(HORIZON, 28, 180);
  const sky = new T.Mesh(new T.SphereGeometry(270, 32, 18), new T.ShaderMaterial({
    uniforms: { sun: { value: SUN }, horizon: { value: HORIZON } },
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
  }));
  sky.renderOrder = -10;
  scene.add(sky);

  scene.add(new T.HemisphereLight(0xffeee0, 0x9e798c, 1.72));
  const sunset = new T.DirectionalLight(0xffb877, 2.10);
  sunset.position.copy(SUN).multiplyScalar(60);
  scene.add(sunset);
  const fill = new T.DirectionalLight(0x9ecbff, 1.52);
  fill.position.set(5, 4, 9);
  scene.add(fill);
}

export function seedRandom(initial) {
  let seed = initial >>> 0;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function noiseTexture(random, tint, asphalt) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(128, 128);
  for (let y = 0; y < 128; y += 1) {
    for (let x = 0; x < 128; x += 1) {
      const grain = (random() - 0.5) * (asphalt ? 18 : 24);
      const band = Math.sin(x / 128 * Math.PI * 6 + y / 128 * Math.PI * 2) * 3;
      const speck = random() > 0.96 ? 14 : 0;
      const at = (y * 128 + x) * 4;
      tint.forEach((value, channel) => { image.data[at + channel] = value + grain + band + speck; });
      image.data[at + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function createAsphalt() {
  return new T.MeshStandardMaterial({
    map: noiseTexture(seedRandom(9001), [62, 58, 65], true),
    roughness: 0.92,
    side: T.DoubleSide,
  });
}

function rockGeometry() {
  const slices = 9;
  const random = seedRandom(1208);
  const tiers = [
    [0, 1.02], [0.08, 1.0], [0.29, 0.85], [0.45, 0.89],
    [0.51, 0.77], [0.72, 0.74], [0.78, 0.68], [0.92, 0.66], [1, 0.52],
  ];
  const radius = Array.from({ length: slices }, () => 0.76 + random() * 0.35);
  const rings = tiers.map(([height, width], tier) => radius.map((base, index) => {
    const a = index / slices * Math.PI * 2 + tier * 0.012;
    const r = base * width * (0.91 + random() * 0.15);
    return [Math.cos(a) * r + height * 0.11, height + random() * 0.018, Math.sin(a) * r];
  }));
  const tones = [0.74, 0.84, 0.76, 1.04, 0.82, 1.05, 0.86, 1.09, 1.12];
  const positions = [];
  const colors = [];

  function triangle(a, b, c, tone) {
    positions.push(...a, ...b, ...c);
    for (let vertex = 0; vertex < 3; vertex += 1) colors.push(tone, tone * 0.95, tone * 0.96);
  }

  for (let i = 1; i < rings.length; i += 1) {
    for (let j = 0; j < slices; j += 1) {
      const k = (j + 1) % slices;
      const shade = tones[i - 1] * (0.91 + random() * 0.17);
      triangle(rings[i - 1][j], rings[i][j], rings[i][k], shade);
      triangle(rings[i - 1][j], rings[i][k], rings[i - 1][k], shade);
    }
  }
  for (let i = 0; i < slices; i += 1) {
    triangle(rings.at(-1)[i], [0.11, 1.03, 0], rings.at(-1)[(i + 1) % slices], tones.at(-1));
  }
  const model = new T.BufferGeometry();
  model.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  model.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  model.computeVertexNormals();
  return model;
}

const TILE = 29;
const TILES = 9;
const ROCKS_PER_TILE = 17;
const SHRUBS_PER_TILE = 17;
const RIDGE_COLORS = [0x99555b, 0xa06162, 0xb26d67, 0x8f585f, 0xbd7567, 0x884d59, 0xaa6964];
const BUSH_COLORS = [0x735640, 0x94714f, 0x806346, 0xa7895a];

export function createCanyon(scene) {
  const dirt = new T.Mesh(new T.PlaneGeometry(620, 620), new T.MeshStandardMaterial({
    map: noiseTexture(seedRandom(5008), [123, 80, 76], false),
    roughness: 1,
  }));
  dirt.material.map.repeat.set(62, 62);
  dirt.rotation.x = -Math.PI / 2;
  dirt.position.y = -0.088;
  scene.add(dirt);

  const cliffs = new T.InstancedMesh(rockGeometry(), new T.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.95, vertexColors: true,
  }), TILES * ROCKS_PER_TILE);
  const bush = new T.IcosahedronGeometry(1, 0);
  const shrubs = new T.InstancedMesh(bush, new T.MeshStandardMaterial({
    color: 0xffffff, flatShading: true, roughness: 1,
  }), TILES * SHRUBS_PER_TILE);
  cliffs.frustumCulled = shrubs.frustumCulled = false;
  cliffs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shrubs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(cliffs, shrubs);

  const cached = new Map();
  const dummy = new T.Object3D();
  const color = new T.Color();

  function props(make, count, tile) {
    const random = seedRandom(Math.imul(tile, 17653) + 617);
    return Array.from({ length: count }, (_, index) => make(random, index));
  }

  function makeTile(index) {
    const rock = props((random, i) => {
      const side = i % 2 ? 1 : -1;
      const layer = Math.floor(i / 2);
      const cliff = layer <= 2;
      const pillar = layer === 3;
      const ridge = layer !== 4 && layer !== 5;
      return {
        x: side * (cliff ? 35 + random() * 25 : pillar ? 19 + random() * 19 : 14 + random() * 76),
        d: random() * TILE,
        sx: cliff ? 7 + random() * 13 : ridge ? 2.8 + random() * 6.7 : 1.2 + random() * 3.5,
        sy: cliff ? 8 + random() * 14 : ridge ? 4 + random() * 9 : 0.35 + random() * 1.35,
        sz: cliff ? 10 + random() * 12 : ridge ? 3 + random() * 8.5 : 0.6 + random() * 2.7,
        angle: random() * Math.PI * 2,
        color: RIDGE_COLORS[Math.floor(random() * RIDGE_COLORS.length)],
      };
    }, ROCKS_PER_TILE, index);

    const small = props((random, i) => ({
      x: (i % 2 ? 1 : -1) * (7.2 + random() ** 1.4 * 12),
      d: random() * TILE,
      sx: 0.15 + random() * 0.48,
      sy: 0.11 + random() * 0.25,
      sz: 0.12 + random() * 0.53,
      angle: random() * Math.PI * 2,
      color: BUSH_COLORS[Math.floor(random() * BUSH_COLORS.length)],
    }), SHRUBS_PER_TILE, index + 883);

    return { rock, small };
  }

  function write(mesh, prop, index, distance, tile, offset, path) {
    const absolute = tile * TILE + prop.d;
    // Prevent the widest mesas from reaching the track shoulder on tight bends.
    const shoulder = Math.sign(prop.x) * Math.max(Math.abs(prop.x), prop.sx * 0.86 + 12.8);
    dummy.position.set(path(absolute) - offset + shoulder, -0.11, distance - absolute);
    dummy.rotation.y = prop.angle;
    dummy.scale.set(prop.sx, prop.sy, prop.sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    mesh.setColorAt(index, color.setHex(prop.color));
  }

  return {
    update(distance, offset, path) {
      dirt.position.z = distance - Math.floor(distance / 10) * 10;
      dirt.position.x = Math.floor(offset / 10) * 10 - offset;
      const first = Math.floor(distance / TILE) - 1;
      for (const key of cached.keys()) {
        if (key < first || key >= first + TILES) cached.delete(key);
      }
      for (let i = 0; i < TILES; i += 1) {
        const tile = first + i;
        if (!cached.has(tile)) cached.set(tile, makeTile(tile));
        const { rock, small } = cached.get(tile);
        rock.forEach((prop, index) => write(cliffs, prop, i * ROCKS_PER_TILE + index, distance, tile, offset, path));
        small.forEach((prop, index) => {
          const absolute = tile * TILE + prop.d;
          dummy.position.set(path(absolute) - offset + prop.x, prop.sy * 0.6 - 0.1, distance - absolute);
          dummy.rotation.y = prop.angle;
          dummy.scale.set(prop.sx, prop.sy, prop.sz);
          dummy.updateMatrix();
          const at = i * SHRUBS_PER_TILE + index;
          shrubs.setMatrixAt(at, dummy.matrix);
          shrubs.setColorAt(at, color.setHex(prop.color));
        });
      }
      for (const mesh of [cliffs, shrubs]) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
