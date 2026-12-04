// The shape of the whole desert: one height function shared by the voxel ground in the middle and
// the dune field that runs on to the horizon, so the two meet without a seam.
import { fbm, inRect } from '../../engine/kit.js';
import { LAYOUT, POND, RIVER } from './layout.js';

const GROUND = 2;
const BANK = 1;
// The wind that shapes the dunes blows towards +x, a little towards the camera.
const WIND = { x: 0.94, z: 0.34 };
const CREST = 19;

const smoothstep = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Distance from (x, z) to the river's near or far bank; negative over the water.
const bankDistance = (x, z) => Math.abs(z - RIVER.middle(x)) - RIVER.half;

// The cells built as real voxels; the dune field beyond them is drawn by horizon.js.
export const CORE = { x0: -17, x1: 15, z0: -17, z1: 20 };

export const inCore = (x, z) => inRect(CORE, x, z) && z + 0.5 < RIVER.middle(x + 0.5);

// Cells from (x, z) to the pond (0 in the water).
export const pondDistance = (x, z) => Math.min(...POND.map((rect) => Math.hypot(
  Math.max(rect.x0 - x, 0, x - rect.x1),
  Math.max(rect.z0 - z, 0, z - rect.z1),
)));

/** 0..1 across one dune: a long gentle windward side, then a steep slip face. */
export function duneProfile(x, z) {
  const along = x * WIND.x + z * WIND.z + (fbm(x * 0.045 + 7, z * 0.045) - 0.5) * 22;
  const phase = along / CREST - Math.floor(along / CREST);
  return phase < 0.66 ? (phase / 0.66) ** 1.25 : ((1 - phase) / 0.34) ** 1.15;
}

/**
 * Height of the sand surface (blocks above y 0) at a world point, or null where the river runs.
 * The middle stays flat for building and the front low, so nothing hides the maths objects.
 */
export function sandHeight(x, z) {
  const bank = bankDistance(x, z);
  if (bank < 0) return null;
  if (bank < 1.5) return BANK;
  if (inRect(LAYOUT.plot, Math.floor(x), Math.floor(z))) return GROUND;
  const r = Math.hypot(x * 0.92, z);
  const swell = fbm(x * 0.032 + 5, z * 0.032 + 11);
  // Low near the island, tall further out, tallest at the back.
  const near = smoothstep(12, 30, r) * (0.8 + swell * 2.4);
  const far = smoothstep(36, 80, r) * (1.2 + swell * 4) * (z < 0 ? 1.25 : 1);
  const front = z > 6 && Math.abs(x) < 19 ? 0 : 1;
  const rise = (near + far) * front * smoothstep(1.5, 9, bank);
  return GROUND + Math.round(rise * duneProfile(x, z));
}
