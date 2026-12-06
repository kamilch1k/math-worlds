// Where a real object stands: on a terrace of the island's own ground in front of the build,
// so it clips nothing and the house stays in the background, or on the sea past the shore.
import { shade } from './parts.js';

const BACK_Z = 7.6;
const BACK_STEPS = 12;
// The terrace may stand this far above the island's building ground before it moves further out.
const MAX_RISE = 1;
const LIFT = 0.12;
const SKY_LOOK = 14;
const SEA_REACH = 36;
const SHORE_GAP = 1.6;

// The top of the highest block over a rect of ground (trees and hills count), or 0 over open water.
function highest(terrain, x0, x1, z0, z1) {
  let top = 0;
  for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
    for (let z = Math.floor(z0); z <= Math.floor(z1); z++) {
      for (let y = SKY_LOOK; y >= top; y--) {
        if (!terrain.get(x, y, z)) continue;
        top = y + 1;
        break;
      }
    }
  }
  return top;
}

// Blocks under the whole footprint, down to the sea; only the rim needs sides below the top layer.
function terrace(layout, palette, add, depthDown) {
  const { x0, x1, z0, z1 } = layout.ground;
  const nx = Math.ceil(x1 - x0);
  const nz = Math.ceil(z1 - z0);
  const w = (x1 - x0) / nx;
  const d = (z1 - z0) / nz;
  const layers = Math.ceil(depthDown);
  for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) {
      const x = x0 + (i + 0.5) * w;
      const z = z0 + (k + 0.5) * d;
      const rim = i === 0 || k === 0 || i === nx - 1 || k === nz - 1;
      const top = { born: layout.born, tint: shade((i + k) % 2 ? 0.94 : 1) };
      // Inside the rim only the top face ever shows.
      add.box(x, rim ? -1 : 0, z, w, 1, d, palette.ground, rim ? top : { ...top, shape: 'quad' });
      if (!rim) continue;
      for (let y = 2; y <= layers; y++) add.box(x, -y, z, w, 1, d, palette.under, { born: layout.born, tint: shade(0.9) });
    }
  }
}

function landSite(terrain, biome, layout) {
  const spot = biome.layout.real ?? {};
  const x = spot.x ?? biome.layout.focus.x;
  const foot = layout.ground;
  const originX = x - (foot.x0 + foot.x1) / 2;
  let back = spot.z ?? BACK_Z;
  let top = 0;
  for (let i = 0; i <= BACK_STEPS; i++, back++) {
    top = highest(terrain, originX + foot.x0, originX + foot.x1, back, back + foot.z1 - foot.z0);
    if (top <= biome.layout.ground + MAX_RISE) break;
  }
  return { x: originX, y: Math.max(top, biome.layout.ground) + LIFT, z: back - foot.z0 };
}

function beyondShore(terrain, x0, x1) {
  let shore = BACK_Z;
  for (let x = Math.floor(x0); x <= x1; x++) {
    for (let z = SEA_REACH; z > shore; z--) {
      if (terrain.isLand(x, z)) shore = z + 1;
    }
  }
  return shore + SHORE_GAP;
}

function seaSite(terrain, biome, layout) {
  const { box } = layout;
  const x = (biome.layout.real?.x ?? biome.layout.focus.x) - (box.x0 + box.x1) / 2;
  const z = beyondShore(terrain, x + box.x0, x + box.x1) - box.z0;
  // A floating island has no sea: the raft then hovers level with the ground.
  const y = biome.liquid.type === 'none' ? biome.layout.ground - 0.5 : biome.liquid.y + 0.12;
  return { x, y, z };
}

/** The world position of the layout's origin; a land object also gets its terrace pieces. */
export function placeLayout(terrain, biome, palette, layout, add) {
  if (layout.view === 'field') {
    const { ground } = layout;
    const x = biome.layout.real?.x ?? biome.layout.focus.x;
    const z = beyondShore(terrain, x + ground.x0, x + ground.x1) - ground.z0;
    const y = biome.liquid.type === 'none' ? biome.layout.ground - 0.85 : biome.liquid.y + 2.25;
    return { x, y, z };
  }
  if (!layout.ground) return seaSite(terrain, biome, layout);
  const origin = landSite(terrain, biome, layout);
  terrace(layout, palette, add, origin.y + 0.4);
  return origin;
}
