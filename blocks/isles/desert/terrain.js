// The voxel ground in the middle of the desert: dunes, the paved courtyard, the oasis pond, the
// layered mesa with its natural arch.
import { fbm, inRect } from '../../engine/kit.js';
import { MESA, SPIRE, ARCH, COURT } from './layout.js';
import { sandHeight, inCore, pondDistance, CORE } from './dunes.js';

const GROUND = 2;
const BOTTOM = 0;
// Mesa terraces: [distance from its middle, surface height].
const TERRACES = [[2.3, 12], [3.3, 10], [4.2, 7], [5.2, 4]];
// Rock colour by height, so the bands run level across the whole cliff.
const BANDS = [
  'strataOrange', 'strataOrange', 'strataCream', 'strataRed', 'strataRed', 'strataOrange',
  'strataCream', 'strataOrange', 'strataRed', 'strataCream', 'strataOrange', 'strataRed',
];

function mesaHeight(cx, cz) {
  if (Math.hypot(cx - SPIRE.x, cz - SPIRE.z) < SPIRE.r) return SPIRE.height;
  const d = Math.hypot(cx - MESA.x, cz - MESA.z) * (0.68 + fbm(cx * 0.55, cz * 0.55) * 0.66);
  return TERRACES.find(([reach]) => d < reach)?.[1] ?? null;
}

function column(x, z) {
  if (!inCore(x, z)) return null;
  const cx = x + 0.5;
  const cz = z + 0.5;
  const height = sandHeight(cx, cz);
  if (height === null) return null;
  const rock = mesaHeight(cx, cz);
  if (rock) return { top: rock - 1, kind: 'rock' };
  const pond = pondDistance(x, z);
  if (pond === 0) return { top: 0, kind: 'pond' };
  if (pond < 2.3 + fbm(cx * 0.7, cz * 0.7) && height <= GROUND + 1) return { top: GROUND - 1, kind: 'oasis' };
  if (inRect(COURT, x, z)) return { top: GROUND - 1, kind: 'court' };
  return { top: height - 1, kind: 'dune' };
}

function blockAt({ top, kind }, y, random) {
  const surface = y === top;
  // Wind-blown sand lies here and there on the ledges.
  if (kind === 'rock') return surface && random() < 0.4 ? 'dune' : BANDS[Math.max(0, y) % BANDS.length];
  if (kind === 'pond') return surface ? 'pondBed' : 'strataOrange';
  if (kind === 'oasis') return surface ? 'oasis' : 'dune';
  if (kind === 'court') return surface ? 'court' : 'strataOrange';
  return top - y < 3 ? 'dune' : 'strataCream';
}

// The arch: a rock pillar and a heavy lintel that springs from the mesa.
function arch(world) {
  for (let z = ARCH.z0; z <= ARCH.z1; z++) {
    for (let x = ARCH.x1 - 1; x <= ARCH.x1; x++) {
      for (let y = GROUND - 1; y < ARCH.top; y++) world.fill(x, y, z, BANDS[y]);
    }
    for (let x = ARCH.x0; x <= ARCH.x1; x++) {
      for (let y = ARCH.top; y <= ARCH.top + 1; y++) {
        const corner = y > ARCH.top && (x === ARCH.x1 || x === ARCH.x0);
        if (!corner) world.fill(x, y, z, BANDS[y]);
      }
    }
    world.fill(ARCH.x1 - 2, ARCH.top - 1, z, BANDS[ARCH.top - 1]);
  }
}

export const terrain = {
  min: [CORE.x0, BOTTOM, CORE.z0],
  max: [CORE.x1, 16, CORE.z1],
  seed: 23,
  glow: 1.4,
  column,
  block: blockAt,
  features: arch,
};
