# Math Worlds

The home page is a ring of small 3D dioramas, one per world (`home/diorama/`); spin it and press Play.

Quick-fire maths for kids (the Math Rush loop: pick a topic, play a round, type answers),
set in small 3D worlds that react to every answer. Static site, no build step, hosted on GitHub Pages.

Topics come in eight menu groups: adding and taking away (`count`), times and dividing (`muldiv`),
powers (`pow`: squares, cubes, powers of 2 and 10, finding the power or the number, the 0 and 1 rules,
the power rules and sums with powers),
fractions (`frac`, with reducing: simplify a fraction, simplify bigger ones, find the biggest common divisor;
only lowest terms count, and an equal but unreduced answer just asks to go on), equations (`eq`),
order of operations (`expr`), geometry: area and perimeter (`geo`), and negative numbers on a scale,
coordinates and temperature (`neg`). Most problems have a step-by-step
animated explanation and a 3D picture. A world may instead stand the thing being counted in the scene (times,
dividing and area: `world.real`). An eighth group, astronomy word problems (`astro`), is only listed by a page
that asks for it.

| Folder | World |
| --- | --- |
| `blocks/` | Cube Isle: nine voxel islands, including Harvest Isle with terraced wheat fields, each with its own building, pet and sky |
| `racing/` | Neon Circuit: correct answers boost a custom GT car through checkpoints on a desert circuit |
| `fair/` | Clockwork Fair: correct answers light the Ferris wheel and streaks launch fireworks |
| `cats/` | Cat Café: kittens move in as you solve |
| `reef/` | Deep Reef: new fish hatch and join your school |
| `space/` | Star Hop: a rocket flies to new planets |
| `astro/` | Observatory, the astronomy section: word problems in a 3D solar system, on planet surfaces and by far stars, plus an explore mode with fact cards |

Sound starts off on every page; turn it on with the gear button (remembered in localStorage).

## Cube Isle islands

The menu switcher or `blocks/?isle=<id>` picks the island. Open `blocks/?isle=harvest` for the terraced farm.
Every right answer adds blocks to that island's building. Times, dividing and area stand in the world as things to count: wheat
fields, walls, windows, crates, gardens, floors, paths, rafts, shared seeds, flowers and planks, and fenced plots.
`&thing=<id>` forces one kind of thing for checks. `blocks/BIOMES.md` describes how to add an island.

## Timers

The **Timer** button in the topic menu sets how a round runs; the choice is remembered.

| Setting | Choices | Record |
| --- | --- | --- |
| Countdown | 0:30, 1:00, 1:30 (default), 2:00, 3:00, 5:00, or 0:10 to 30:00 | best score |
| Solve N | 10, 20, 30, 50, or 1 to 200 right answers; the clock counts up | fastest time |
| No timer | endless, until the Finish button | best score |
| Seconds per example | off (default), 5, 10, 15, 30, or 3 to 120 | |

An example whose own time runs out counts as missed: the answer is shown (with the explanation, if the topic
has one). The pause button stops every clock and hides the example. Every combination keeps its own record;
the default one uses the same key as before. A Solve N round where any answer was shown or skipped saves no
record. Pressing minus at 3 seconds per example turns that limit off. Learning a table always has 20 examples
and no clock.

After a right answer on an object standing in the world, the card waits for its celebration (at most 1.8 s,
clocks stopped; any key skips after 0.4 s) before the next question appears.

## Times tables

The **×** tab has the times-table picker: tap numbers ×1…×10, then

- **Learn** one table (20 examples in order, then shuffled, no clock);
- **Practise** the chosen tables as a timed round. The question type is remembered: product (`3×4=?`),
  missing factor (`3×?=12`), related division (`12:3=?`) or mixed; each keeps its own records;
- **Fill the table**, a sheet as in Math Rush: one table (×1 to ×9, or ×10) or the whole table (a column per
  number, each from its square) in three steps: look, fill the gaps (half the boxes), from memory. A right box
  turns green and moves on to the next empty one (on phones the OK button stands in for Enter); Check shows the
  mistakes and Peek the answers. Options: shuffled order, tables up to 10 instead of 9, and for the whole table
  start at ×1 instead of the square. From memory has a stopwatch and a best time per table (shuffled runs keep
  their own), and a full sheet without peeking marks the table as learned (✓).

The world answers a right box and celebrates a finished sheet; on a long sheet it answers only some boxes.

## Layout

- `core/` shared by every world: the topic registry (`math.js`) and topics (`topics/`), the round and
  scoring (`round.js`) with its timer settings (`timing.js`), the HUD (`hud.js`, `menu.js`, `timer-menu.js`,
  `play-panel.js`, `play-clock.js`, `result-card.js`, `explain.js`, `story.js`, `tokens.js`, `settings-panel.js`,
  `table-picker.js`, `hud.css`, `timer.css`, `story.css`), the fill-in times table (`sheet/`), 3D problem pictures (`viz/`),
  who shows them (`pictures.js`: the floating tray or an object in the world), synth sound (`sound.js`),
  three.js renderer with bloom (`stage.js`) and the page boot (`app.js`).
- `core/CONTRACTS.md` has the shapes topics, the HUD and the pictures agree on.
- `<world>/index.html` loads three.js from jsDelivr through an import map and calls `boot()`.
- `tools/shoot.mjs` takes muted headless Edge (or Chrome) screenshots for checks.
- `node tools/test-math.mjs` checks the topics; `node tools/test-round.mjs` checks the clocks and records;
  `node tools/test-sheet.mjs` checks the fill-in table and the question types; `node tools/test-pictures.mjs`
  the real objects and page groups; `node tools/test-astro.mjs` the astronomy facts and problems.

## World contract

```js
import { boot } from '../core/app.js';
boot(createWorld, { title: { ru, en }, subtitle: { ru, en }, stage: { fov, exposure, bloom } });
// optional: groups: ['astro', 'muldiv'], the topic groups this page's menu lists
```

`createWorld(stage)` may be async and returns an object with any of these hooks:

| Hook | When | Argument |
| --- | --- | --- |
| `update(dt, time)` | every frame | seconds since last frame, total seconds |
| `onMenu()` | topic menu shown (also at load, and when a round is given up from the pause card) | none |
| `onRoundStart({ topic })` | round starts | `topic.id`, `topic.sign`, `topic.name` |
| `onProblem(problem)` | every new problem of a round | `problem` |
| `onExplainStep(step, index, problem)` | each step of an explanation | the step, its index, the problem |
| `onCorrect(result)` | right answer | `{ points, streak, solved, problem }` |
| `onWrong(result)` | wrong answer, or the example's time ran out | `{ tries, revealed, problem }`; `revealed` is `true` once the answer is shown (2nd miss or time out, which also sets `timedOut`) |
| `onRoundEnd(stats)` | round over: time up, set done, or Finish | `{ solved, score, bestStreak, newBest, time, best, timing }` |

`problem` is the shape in `core/CONTRACTS.md`: `{ topic, prompt, tokens, text, answer, full, viz, steps }`.
`answer` is `{ kind: 'number', value }` or `{ kind: 'fraction', n, d }`; `signed: true` adds a '−' key to the pad.
Worlds usually need only `problem.topic` and `problem.full`.

`stage` gives `THREE`, `scene`, `camera`, `renderer`, `composer`, `bloomPass`.
A world may also give `vizKit` to theme the 3D problem pictures, and `real` to show a problem as an object in the
world instead of a floating picture (both in `core/CONTRACTS.md`).
The HUD sits on the right (wide screens) or bottom (phones); the stage already shifts the camera
centre into the free area, so aim the camera at the world as if the HUD were not there.
Worlds play their own sounds with `play(notes)` from `core/sound.js`, which stays silent while sound is off.

## Local run

```
python -m http.server 8765
```

Then open http://127.0.0.1:8765/. Screenshots:

```
node tools/shoot.mjs http://127.0.0.1:8765/blocks/ --wait 3000 --shot menu.png --js "mathWorld.start('add10')" --wait 500 --shot play.png
```

The headless browser uses software WebGL at a few frames per second, so animations lag behind `--wait`.
Fast-forward the world before a shot with `--js "mathWorld.stage.advance(2)"`.
