# Math Worlds

Quick-fire maths for kids (the Math Rush loop: pick a topic, 90-second round, type answers),
set in small 3D worlds that react to every answer. Static site, no build step, hosted on GitHub Pages.

| Folder | World |
| --- | --- |
| `blocks/` | Cube Isle: a voxel island where every right answer builds your house |
| `cats/` | Cat Café: kittens move in as you solve |
| `reef/` | Deep Reef: new fish hatch and join your school |
| `space/` | Star Hop: a rocket flies to new planets |

Sound starts off on every page; turn it on with the gear button (remembered in localStorage).

## Layout

- `core/` shared by every world: maths topics (`math.js`), the round and scoring (`round.js`),
  the HUD (`hud.js`, `play-panel.js`, `settings-panel.js`, `hud.css`), synth sound (`sound.js`),
  three.js renderer with bloom (`stage.js`) and the page boot (`app.js`).
- `<world>/index.html` loads three.js from jsDelivr through an import map and calls `boot()`.
- `tools/shoot.mjs` takes headless Chrome screenshots for checks.

## World contract

```js
import { boot } from '../core/app.js';
boot(createWorld, { title: { ru, en }, subtitle: { ru, en }, stage: { fov, exposure, bloom } });
```

`createWorld(stage)` may be async and returns an object with any of these hooks:

| Hook | When | Argument |
| --- | --- | --- |
| `update(dt, time)` | every frame | seconds since last frame, total seconds |
| `onMenu()` | topic menu shown (also at load) | none |
| `onRoundStart({ topic })` | round starts | `topic.id`, `topic.sign`, `topic.name` |
| `onCorrect(result)` | right answer | `{ points, streak, solved, problem }` |
| `onWrong(result)` | wrong answer | `{ tries, revealed, problem }`; `revealed` is the answer after the 2nd miss, else `null` |
| `onRoundEnd(stats)` | time is up | `{ solved, score, bestStreak, newBest }` |

`problem` is `{ a, op, b, answer, text, full }`, with `op` one of `+ − × ÷`.

`stage` gives `THREE`, `scene`, `camera`, `renderer`, `composer`, `bloomPass`.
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

Headless Chrome uses software WebGL at a few frames per second, so animations lag behind `--wait`.
Fast-forward the world before a shot with `--js "mathWorld.stage.advance(2)"`.
