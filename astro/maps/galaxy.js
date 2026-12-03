// A spiral galaxy seen from above, painted flat on a square (uv), for adding as light.

// The star points follow the same arms.
export const GALAXY_ARMS = 4;
export const GALAXY_TWIST = 2.6;

export const GALAXY = /* glsl */ `
vec4 paint(vec3 unused, vec2 uv) {
  vec2 q = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
  float r = length(q);
  float angle = atan(q.y, q.x);
  vec3 at = vec3(q * 4.0, 1.0);
  float ragged = fbm(at * 1.6, 5);
  float phase = angle - ${GALAXY_TWIST.toFixed(2)} * log(r + 0.12) + ragged * 0.5;
  float arm = pow(0.5 + 0.5 * cos(${GALAXY_ARMS.toFixed(1)} * phase), 2.2);
  float dust = pow(0.5 + 0.5 * cos(${GALAXY_ARMS.toFixed(1)} * (phase + 0.34)), 6.0) * (0.5 + fbm(at * 5.0, 5));
  float clumps = 0.65 + fbm(at * 4.0, 6) * 1.2;
  float edge = 1.0 - smoothstep(0.55, 0.98, r + ragged * 0.12);
  vec3 colour = mix(vec3(0.62, 0.5, 0.42), vec3(0.26, 0.4, 0.78), smoothstep(0.1, 0.5, r));
  colour *= (0.2 + arm * 0.9) * clumps * edge;
  colour *= 1.0 - clamp(dust, 0.0, 1.0) * 0.75 * smoothstep(0.08, 0.2, r);
  float knots = smoothstep(0.22, 0.42, noise(at * 5.5 + 11.0)) * arm * edge * smoothstep(0.18, 0.4, r);
  colour = mix(colour, vec3(1.0, 0.42, 0.68), knots * 0.85);
  // The bar of old yellow stars through the middle.
  vec2 bar = mat2(0.82, -0.57, 0.57, 0.82) * q;
  colour += vec3(1.0, 0.84, 0.55) * exp(-dot(bar * vec2(4.0, 9.0), bar * vec2(4.0, 9.0))) * 0.85;
  return vec4(colour, 1.0);
}
`;
