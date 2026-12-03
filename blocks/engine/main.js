import { boot } from '../../core/app.js';
import { loadIsle, DEFAULT_ISLE } from './loader.js';
import { createIsleWorld } from './world.js';
import { createSwitcher } from './switcher.js';

const { id, biome } = await loadIsle(new URLSearchParams(location.search).get('isle'));

for (const [name, value] of Object.entries(biome.hud)) document.documentElement.style.setProperty(name, value);

// The island switcher only belongs to the menu screen.
function withSwitcher(world) {
  const switcher = createSwitcher(id);
  return {
    ...world,
    onMenu() {
      switcher.show(true);
      world.onMenu();
    },
    onRoundStart(info) {
      switcher.show(false);
      world.onRoundStart(info);
    },
  };
}

async function createWorld(stage) {
  try {
    return withSwitcher(await createIsleWorld(stage, biome));
  } catch (error) {
    if (id === DEFAULT_ISLE) throw error;
    // A broken island sends the child back to the meadow instead of a blank page.
    console.error(`Island '${id}' did not start`, error);
    location.replace(`?isle=${DEFAULT_ISLE}`);
    return new Promise(() => {});
  }
}

document.title = `${biome.name.ru} · ${biome.name.en}`;
boot(createWorld, {
  title: biome.name,
  subtitle: biome.subtitle,
  stage: biome.stage,
});
