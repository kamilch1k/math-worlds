import { ISLES } from '../isles/registry.js';
import { resolveBiome } from './defaults.js';

export const DEFAULT_ISLE = 'meadow';

const moduleUrl = (id) => new URL(`../isles/${id}/index.js`, import.meta.url);

async function load(id) {
  const module = await import(moduleUrl(id));
  return { id, biome: resolveBiome(module.default) };
}

/** The island asked for in ?isle=, or the meadow when it is unknown, missing or broken. */
export async function loadIsle(requested) {
  const id = ISLES.some((isle) => isle.id === requested) ? requested : DEFAULT_ISLE;
  try {
    return await load(id);
  } catch (error) {
    if (id === DEFAULT_ISLE) throw error;
    console.error(`Island '${id}' did not load`, error);
    return load(DEFAULT_ISLE);
  }
}

// A static host cannot list folders, so each island's module is asked for; a missing one is a 404.
async function exists(id) {
  try {
    return (await fetch(moduleUrl(id), { method: 'HEAD' })).ok;
  } catch {
    return false;
  }
}

/** The registry entries whose folders are there. */
export async function availableIsles() {
  const found = await Promise.all(ISLES.map((isle) => exists(isle.id)));
  return ISLES.filter((_, i) => found[i]);
}
