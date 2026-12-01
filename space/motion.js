// Small easing and random helpers shared by the Star Hop modules.
const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function smooth(x) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

export function easeOutBack(x) {
  const t = clamp01(x) - 1;
  const c = 1.70158;
  return 1 + (c + 1) * t * t * t + c * t * t;
}

// Fraction to move toward a target this frame for a frame-rate independent ease.
export const damp = (dt, rate) => 1 - Math.exp(-dt * rate);

export const rand = (min, max) => min + Math.random() * (max - min);

export const pickOf = (list) => list[Math.floor(Math.random() * list.length)];

// Quadratic Bezier point from a through control c to b, written into out.
export function bezier(out, a, c, b, t) {
  const u = 1 - t;
  out.set(
    u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    u * u * a.z + 2 * u * t * c.z + t * t * b.z,
  );
  return out;
}
