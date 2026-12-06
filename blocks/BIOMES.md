# Cube Isle biomes

A biome is one self-contained folder, `blocks/isles/<id>/`, whose `index.js` default-exports one object.
The engine (`blocks/engine/`) turns that object into an island. Add a biome folder and a switcher
entry for the new ID in `isles/registry.js`.

- Open it at `blocks/?isle=<id>`. An unknown, missing or broken island falls back to the meadow.
- The registered IDs are `meadow`, `harvest`, `lava`, `desert`, `snow`, `jungle`, `cherry`, `mushroom`, `sky`.
  The switcher (menu screen) shows an island as soon as `isles/<id>/index.js` exists. Its name and icon
  there come from the registry; the title on the page comes from your `name`.
- Working examples: `isles/meadow/` (water, hill, trees, lambs) and `isles/lava/` (lava sea, volcano,
  eruptions, a portal that opens when the build is done). Copy the file layout, not the content:
  `index.js`, `textures.js`, `layout.js`, `terrain.js`, `blueprint.js`, `plants.js`, `pet.js`, `extras.js`.

## Coordinates and screen

- One block is one unit. Cell `(x, y, z)` spans `x..x+1`. `y` is up, `+z` is the front (towards the camera).
- A column with `top: 1` has its ground surface at height 2.
- Desktop: the HUD card covers the right third, the switcher sits bottom left, and the problem picture
  floats over the upper left. Phone: the card covers the lower half, the switcher sits under the top bar.
- Multiplication, division and area problems are not in that picture: they stand on the island, on a
  terrace in front of the build (see `real` below).

## index.js

Required: `name`, `subtitle`, `terrain`, `liquid`, `structure`, `pet`, `treasure`. Everything else has a
default in `engine/defaults.js`. Plain objects merge with the default key by key; arrays, functions and
`null` replace it.

```js
export default {
  name: { ru: 'Снежный остров', en: 'Snow Isle' },       // both languages, always
  subtitle: { ru: '…', en: '…' },                        // one short sentence for a child
  textures: TEXTURES, blocks: BLOCKS,
  terrain, layout: LAYOUT, plants: PLANTS,
  liquid: { type: 'water', y: 0.65, colors: { deep, shallow, foam } },
  flows: FLOWS, sky: {...}, ambient: [{ type: 'snow' }],
  structure,
  treasure: { at: [x, z], block: 'iceOre', colors: ['#…', '#…'] },
  pet: PET, hero: OUTFIT, hud: {...}, fireworks: [...], viz: {...},
  streak(streak, game) {...},
  extras,
};
```

| Field | Shape |
|---|---|
| `stage` | `{ fov, exposure, bloom: { strength, radius, threshold } }` |
| `hud` | CSS variables: `--ink --muted --card --card-edge --card-shadow --accent --accent-ink --accent-shade --key --key-ink --key-shade --good --bad --time --page`. `--page` is the colour behind the canvas. |
| `camera` | `menu: { center: [x,y,z], radius, el, az, spin }`, `play: { az, el, radius, perHeight }`, `result: { el, frame, spin }`. Angles in radians, `az 0` looks from `+z`. `radius` is what must fit on screen. |
| `fireworks` | list of CSS colours |
| `treasure` | the block that bursts into gems on streaks: `at: [x, z]` cell, `block` name, gem `colors` |

### textures and blocks

`textures` is `{ tileName: painter(pen) }`, 16 x 16 pixels each, added to `COMMON_TILES`
(`engine/tiles-common.js`); a tile with a common name repaints it. Draw your own: no game's assets.

- Pen: `r()`, `int(n)`, `pick(list)`, `set(x,y,color)`, `glow(x,y,color)` (emits light), `lit` (both),
  `each(fn)`, `fill(list)`, `speckle(list, count)`.
- Painter factories: `speckled coveredSide cracked glowCracks bark rings leafy planksOf cobbleOf bricksOf
  shinglesOf polished patterned ore windowOf doorHalf lanternOf pane`.

`blocks` is `{ name: { all } | { side, top, bottom }, sway?, tint, size? }`, added to `COMMON_BLOCKS`
(`cobble stone dirt sand log leaves planks glass doorLow doorHigh roof brick stoneBrick gold lantern post
path`). `tint` colours the landing puffs. `sway` (0..1) moves terrain leaves in the wind. `size: [w,h,d]`
(bottom-anchored) shapes **structure** blocks only; terrain is always full cubes.

### terrain

```js
export const terrain = {
  min: [-26, -5, -26], max: [26, 20, 26], seed: 7, glow: 1.6,   // optional; glow = lit pixels
  column(x, z) { return null /* open */ || { top, bottom?, kind } },
  block(column, y, random, x, z) { return 'blockName' },
  features(world) {},     // trees, rocks, arches, icicles
};
```

`world` has `random()`, `layout`, `reserved(x,z)` (build plot, path, hero, pet, treasure), `column(x,z)`,
`top(x,z)`, `get(x,y,z)`, `set(x,y,z,name|null)`, `fill(x,y,z,name)` (only into air).
The whole island is one merged mesh. Keep it within about 16 blocks of the middle (the shadow area).
Floating islands: use `liquid.type: 'none'` and give columns a `bottom` for a rocky underside.

### layout

```js
{ origin: { x, y, z },          // where structure cell (0,0,0) goes; y = ground height
  ground: 2,                    // ground surface height of the plot
  plot: { x0, x1, z0, z1 },     // keep it flat in your column()
  busy: { x0, x1, z0, z1 },     // no plants here (the structure's footprint)
  hero: { x, z }, pet: { x, z },
  path: { x, z0, z1 } | null,   // a plant-free strip to the front door
  focus: { x, z } }             // middle of the build, for camera and effects
```

Fields you leave out get the defaults (`engine/defaults.js`). They are written into your own `LAYOUT`
object when the island loads, so it is the same object as `game.layout`. That happens after your modules
are evaluated: read defaulted fields inside functions, not at the top level of a module.

### liquid, flows, plants

- `liquid`: `{ type: 'water', y, colors: { deep, shallow, foam } }`,
  `{ type: 'lava', y, colors: { crust, hot, bright } }`, or
  `{ type: 'none', y, color, emissive, glow }` (a cloud sea at height `y`, for example -14).
- `flows` (pools and falls on the island, or `null`):
  `{ pools: [{ x0,x1,z0,z1,y }], falls: [{ at: [x,z], width, bottom, top, yaw }],
  colors: { deep, light, foam }, boost, speed, splash: { colors, rate, glow } }`.
  Carve the terrain to hold them. `boost > 1` glows (lava).
- `plants` (or `null`): `{ range, glow?, on?(column,x,z), sprites: [{ draw(px, random), chance,
  size: [min,max] }] }`. `px(x,y,color)` paints a 16 x 16 sprite whose `y = 15` is the ground.

### sky and ambient

The engine sets the camera's far plane (900) so the sky is never cut; don't change `camera.far`.

`sky`: `{ sunDir, discSize (0 = no sun), fog: [near, far], duskAmount, day, evening, clouds }`.
`day` / `evening`: `{ zenith, band, horizon, glow, disc, sun, sunPower, sky, ground, skyPower, light,
stars }`. `evening` is the round-end shot. `clouds`: `{ count, color, emissive, glow, height: [low,high] }`
or `null`; clouds in front of the island hide themselves. On a phone the camera stands 100 to 170 blocks
away, so start the fog no nearer than about 140.

`ambient`: list of `{ type, when?: 'always'|'day'|'evening' }` with types `snow petals leaves embers ash
spores fireflies dust`. Any preset value can be overridden: `rate, life, size, boost, colors, box:
[[min],[max]], speed, jitter, motion, glow` (see `engine/ambient.js`).

### structure (what the child builds)

```js
export const structure = {
  placements() { return [{ tag, blocks: [{ x, y, z, type, off? }] }] },  // build order
  decor() { return [blocks] },       // always there (path, lamp posts)
  answers: 20,                       // right answers needed to finish
  glow: [0.25, 2.6],                 // lit pixels by day / at round end
  sound: { f, step, to, type, gain },// block knock, gain at most 0.15
  smoke: { at: [x,y,z], after: tag, color? } | null,
  flag: { at: [x,y,z], height, after: tag, paint(ctx) /* 16 x 10 */ } | null,
};
```

- Cells are relative to `layout.origin`; `y 0` sits on the ground. `off: [dx,dy,dz]` nudges a block.
- Aim for **60 to 100 placements** (small groups of 2 to 5 blocks), 180 to 300 blocks, `answers` 18 to 24.
  The placements are spread evenly over the answers. About 11 wide, 4 to 6 deep, 10 tall fits the camera.
- Build bottom-up. Never put two blocks in one cell.
- When the last placement lands the engine adds fanfare, fireworks, confetti and gift gems. Later right
  answers give a bonus gem, so long and endless rounds stay rewarding.
- Helpers: `block(x,y,z,type,off)`, `range(a,b)`, `ring({x0,x1,z0,z1})`, `chunk(list,size)`,
  `placementsOf(size)` → `{ list, add(tag, blocks, size) }`.

### pet, hero, viz

`pet` is a cube creature spec: `{ scale, center, body, eyes: { at, parts }, top?: { at, parts },
tail?: { at, parts }, motion?: 'hop'|'float', hover? }`. Parts are boxes `{ s: [w,h,d], p: [x,y,z],
c: 0xrrggbb, r?, g? (glows) }`, facing `+z`. For something else, `pet` may be a function
`({ scene, home, ground, view, particles }) => ({ update(dt,time), cheer(streak), puzzled(), setParty(on) })`.

`hero`: `{ colors?, head?: parts, torso?: parts }`. Colour keys are in `HERO_COLORS` (`engine/hero.js`);
`head` and `torso` add a hat, scarf or helmet. Make the child stand out against your ground.

`viz` themes the problem pictures: tile names `floor, positive, warm, card, frame, cap`, `floorGlow`, and
`roles: { beam, pan, stand, plate }` colours.

### real (maths objects)

Multiplication, division and area problems are built on your island at their exact size (`engine/real/`):
walls, windows, crates, wheat fields, gardens, flower beds, floors, paths, rafts, shared rows and area
plots. **You get all of them without writing anything.** Use `real: {…}` to set materials or an opening theme.

A multiplication or division problem picks its thing at random; to check one, add `&thing=<id>` to the URL:
`wall window crates field garden flowers floor path raft`, or `seeds flowers planks` for division. The
fill-in sheet always shows a wheat field, with room made five rows or columns at a time.

Set `real.openingArray` to a multiplication theme for the first array of a round. Harvest Isle opens
with `field`, which stands on its own islet past the shore. Its rows sit on stepped terraces alongside
an irrigation ditch. The `thing` URL parameter takes priority.

Other land objects stand on a terrace in front of the build, rafts on the liquid past the front shore. The camera
glides in, so keep the ground from `z = 8` forward free of anything tall. The terrace starts at `z = 7.6`
and steps forward past blocks higher than your ground. `layout.real: { x, z }` moves it: `x` is the middle
of the objects (default `focus.x`), `z` the terrace's back edge. On a floating island (`liquid.type:
'none'`) the terrace rim reaches down to height 0 and rafts hover just under ground level.

Tile fields take a tile name from your `textures` or `COMMON_TILES`, or `{ side, top, bottom }`. A counted
thing is one square, so pick tiles that fill a face as **one** unit: no brick courses, no window crosses,
no wide cracks (they read as more blocks or hide the gaps).

| Field | Default | What it paints |
|---|---|---|
| `ground`, `under` | the block under `layout.hero`, and two below it | the terrace |
| `edge` | `'cobble'` | strip under walls, windows and crates |
| `soil`, `sand` | `'dirt'`, `'sand'` | field, bed and plot squares; `sand` is the second part of an L-shaped plot. Both must differ from `ground` |
| `wall`, `floor`, `plank` | `['bigBrick']`, `['bigStone']`, `['bigPlank']` | lists, taken row by row |
| `pontoon` | `'logSide'` | floats under rafts |
| `frame` | `'planks'` | window frames, mast, signposts, the stock when sharing |
| `pane`, `crate` | `'ice'`, `'crate'` | window glass, crates |
| `rowShade` | `[1.2, 0.66]` | brightness of every other row |
| `mortar`, `pallet` | colours | joints of walls and rafts, boards under crates |
| `wheat` | `[stalk, ear, other ear]` | colours of the wheat clumps; keep them golden-green so they read as wheat |
| `cropGlow` | `0` | glow of ears and flower heads |
| `sprout`, `flowers`, `heart` | colour, 4 colours, colour | plants |
| `sack`, `seed`, `mark`, `sail` | colours | seed sacks, counted area squares, raft sail |
| `friends` | a duckling | raft passengers after your cube pet (two ride, a third on rafts 5 or more wide): a list of `boxModel` part lists, feet at `y 0`, facing `+z`, under one block wide. A function `pet` cannot ride |

### streak and extras

`streak(streak, game)` runs after each right answer. Default: every 10th a rainbow and fireworks, every 5th
fireworks, and gems at 3, 8, 13…

`extras(game)` (may be async) returns any of `update(dt, time)`, `onMenu()`, `onRoundStart(info)`,
`onCorrect(result)`, `onWrong(result)`, `onRoundEnd(stats)`, `onPlaced(tag, centre)`, `onBuildDone()`.
Aurora, tumbleweed, birds and geysers belong here. `extras` may also add a function to `game` for `streak`
to call (lava adds `game.erupt`). Undo your changes in `onRoundStart` and `onMenu`.

`game`: `THREE, stage, scene, camera, biome, atlas, terrain (surface(x,z), isLand, column, get), layout,
sky, particles { lit, glow }, build { height, done }, tunes, area (Vector3 middle of the build), MOTION,
view() (camera position), fireworks(n), confetti(n), treasure(), rainbow(), shake(amount)`.

`particles.lit.emit(x,y,z, vx,vy,vz, color /* THREE.Color */, life, size, motion, boost)`; `glow` cubes
are unlit and bloom. `motion` is one of `MOTION.puff splash smoke spark trail firefly confetti`, or
`{ gravity, drag, spin, grow, sway? }`.

## What you may import

- `three` and `three/addons/…` (import map).
- `../../engine/kit.js`: the painters above, `pixelTexture`, `rng(seed)`, `fbm(x,z)`, `inRect`,
  `boxModel(parts)`, `joint(parent, at, parts)`, `approach`, `approachAngle`, `createCubePet`, `MOTION`,
  `AMBIENT_TYPES`, `uTime`, `patchShader`, `glowByInstanceColor`, the structure helpers, and little animals
  (each returns `{ update(dt, time) }`):
  - `createFlutter(scene, { count, colors, center, radius, height, size, speed })`
  - `createFlock(scene, { count, color, center, radius, size, speed })`
  - `createLeapers(scene, particles, { count, y, ring: { x,z,radius:[a,b],arc:[from,to] }, parts /* faces +x */,
    every, height, length, splash, glow })`
  - `createWanderers(scene, { animals: [{ parts, at: [x,z] }], ground: terrain.surface, radius, scale, speed })`
- Sound only through `game.tunes` or `play()` from `../../../core/sound.js` (silent until the child turns
  sound on). Storage only through `core/store.js`. Other `engine/` files are private.

## Performance budget

Meadow and lava measure 64 to 68 draw calls (shadow and post passes included) and 22k to 42k triangles.

- Stay under **80 draw calls** and **60k triangles**. That leaves your extras about 8 draw calls.
- Never one mesh per block: terrain goes through `column()` / `features()`, models through `boxModel`
  (one merged mesh), crowds through `InstancedMesh`.
- Particle pools are shared and capped (900 lit, 1400 glow). Keep ambient rates near 40 per second in total.
- No extra lights, no new post effects, no allocations in `update()`. Rounds can be endless: nothing may
  pile up per answer.

## Screenshots

A server for the repo root is expected at `http://127.0.0.1:8765/`.

```bash
READY='new Promise((r) => { const c = () => window.mathWorld ? r("ready") : setTimeout(c, 100); c(); })'
MID="mathWorld.start('add10'); mathWorld.stage.advance(2); for (let i = 0; i < 13; i++) { mathWorld.answer(String(mathWorld.round.problem.answer.value)); mathWorld.stage.advance(0.5); }"
node tools/shoot.mjs "http://127.0.0.1:8765/blocks/?isle=snow" --size 1280x800 --js "$READY" --wait 800 --js "$MID" --wait 900 --shot mid.png
```

- Menu: replace `$MID` with `mathWorld.stage.advance(3)`. Finished build: 26 answers. Result screen:
  then `mathWorld.finish(); mathWorld.stage.advance(4)`. Do each state at 1280x800 and 390x844.
- Headless Chrome here draws in software and now and then dies; just run the command again.
- 404 lines for the `index.js` of unwritten islands are expected (the switcher probes for them). Any
  other console error is yours.
- Draw calls, as a `--js` step: `(() => { const s = mathWorld.stage, i = s.renderer.info; i.autoReset = false;
  i.reset(); s.composer.render(); const out = [i.render.calls, i.render.triangles]; i.autoReset = true;
  return out.join(); })()`
- Check your cells: `import('./isles/<id>/blueprint.js').then(({ structure }) => { const p = structure.placements(),
  c = p.flatMap((q) => q.blocks.map((b) => [b.x, b.y, b.z].join())); return [p.length, c.length, c.length - new Set(c).size].join(); })`
  gives placements, blocks and duplicate cells.

## What makes a biome look good

- A silhouette you can read from the default camera: one big landmark at the back left (hill, volcano,
  giant mushroom), lower things around, nothing tall in front.
- A clear build area: a calm, flat plot whose colour contrasts with the structure and with the hero.
- The right side may be busy sea or sky, but nothing important: the HUD covers it.
- Strong palette contrast: island against sea and sky, structure against ground. Look at the screenshot
  small; if shapes merge, change a value, not just a hue. Round-end evening must still be readable.
- Something always moving (water, particles, a creature), and a reward you can see on streaks.
- Bright and friendly. The audience is children: no skulls, no horror, very little text.
