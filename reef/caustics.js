import { time, shade, WORLD_POS_GLSL, TIME_PARS } from './util.js';

// Raised while the whale passes so the whole floor shimmers brighter.
export const causticBoost = { value: 1 };

// Two drifting cell-edge layers make the bright web that sunlight draws under waves.
export const CAUSTIC_GLSL = `
vec2 causticHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float causticEdge(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = 0.5 + 0.42 * sin(t + 6.2831 * causticHash(i + g));
      float d = length(g + o - f);
      d2 = min(d2, max(d1, d));
      d1 = min(d1, d);
    }
  }
  return d2 - d1;
}
float caustic(vec2 p, float t) {
  float a = 1.0 - smoothstep(0.0, 0.16, causticEdge(p, t));
  float b = 1.0 - smoothstep(0.0, 0.12, causticEdge(p * 1.43 + vec2(5.2, 1.3), t * 1.31 + 2.0));
  float web = a + b;
  return web * web * 0.5;
}
`;

/** Lights a built-in material with moving caustics from above; amount scales the effect. */
export function addCaustics(material, amount) {
  return shade(material, {
    key: 'caustic',
    uniforms: { uTime: time, uCausticBoost: causticBoost, uCausticAmount: { value: amount } },
    vertexPars: 'varying vec3 vCausticWorld;',
    vertexEnd: `${WORLD_POS_GLSL}\nvCausticWorld = reefWorld.xyz;`,
    fragmentPars: `
      varying vec3 vCausticWorld;
      ${TIME_PARS}
      uniform float uCausticBoost;
      uniform float uCausticAmount;
      ${CAUSTIC_GLSL}`,
    fragmentEnd: `
      // Unnormalised so a degenerate pixel (zero derivative) can't turn into NaN and smear through bloom.
      vec3 causticNormal = cross(dFdx(vCausticWorld), dFdy(vCausticWorld));
      float causticUp = causticNormal.y / max(length(causticNormal), 1e-9);
      float causticFacing = 0.35 + 0.65 * clamp(causticUp, 0.0, 1.0);
      float causticLight = caustic(vCausticWorld.xz * 0.42 + vCausticWorld.y * 0.15, uTime * 0.7);
      outgoingLight += diffuseColor.rgb * causticLight * causticFacing * uCausticAmount * uCausticBoost;`,
  });
}
