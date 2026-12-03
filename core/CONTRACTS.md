# Problem, picture and explanation contracts

Three parts meet here:

- **Topics** (`core/math.js` + `core/topics/*.js`) make problems.
- **The play card and explanation player** (`core/play-panel.js`, `core/explain.js`) show them as text.
- **The 3D picture** (`core/viz/*.js`, themed by each world's `vizKit`) shows them as objects.

Everything below is the shape they agree on.

## Problem

```js
{
  topic: 'eq1',
  prompt: { ru: 'Найди x', en: 'Find x' } | null,   // line above the example, optional
  tokens: [Token],                                  // the example as shown on the play card
  text: 'x + 5 = 12',                               // plain text; repeat check and aria-label
  answer: { kind: 'number', value: 7 } | { kind: 'fraction', n: 3, d: 4 },
  full: 'x = 7',                                    // solved line shown after a miss
  viz: VizSpec,                                     // starting 3D picture
  steps: [Step] | null,                             // animated explanation; null for plain facts
}
```

### Answer checking: `checkAnswer(problem, input)` in `core/math.js`

`input` is the typed string. It can be `"7"`, `"3/4"`, or `"3/"` while the kid is still typing.

- A number answer must match exactly.
- A fraction answer is accepted when it has the same **value** (`6/8` counts for `3/4`), unless the answer
  has `lowest: true` (core v6).
- A whole number also counts when the value is whole (`1` for `4/4`).
- The denominator must be greater than 0. Empty or partial input is wrong.

### Token

```js
{ id: 'a', text: '+ 5', role: 'num' }
{ id: 'f1', frac: [2, 8], role: 'frac' }      // either part may be '?'
```

- `role` is one of `num | op | eq | x | q | coef | frac | paren`.
- `coef` sits tight against the next token, so `3` and `x` read as `3x`.
- `q` is the unknown shown as a box (`?`).
- In equations a term carries its own sign (`'+ 5'`, `'− x'`); the first term on each side has none.
- Ids must stay the same for the same term across steps. The animation follows them.

### Step (explanation)

```js
{
  tokens: [Token],               // the whole line after this step
  say: { ru, en },               // one short sentence, said while the step plays
  focus: ['a'],                  // token ids that glow during this step (optional)
  into: { c: 'r', a: 'r' },      // gone token -> new token it flies into (optional)
  viz: VizSpec,                  // 3D picture for this step (optional; keeps the last one)
}
```

- The first step is the problem as shown. The last step ends on the answer (`x = 7`).
- **Moves are inferred from ids.** A kept token animates to its new place.
- **Crossing the `=` sign.** If a kept token passes from one side of the `eq` token to the other, it moves in an arc. If its text also changed (`'+ 5'` to `'− 5'`), the change happens at the top of the arc with a highlight. That arc is the "перенос через знак равно" moment.
- **Merging.** A token that disappears flies into its `into` target, then the target pops in. Other new tokens fade in.

## VizSpec (3D picture)

| type | fields | meaning |
| --- | --- | --- |
| `count` | `groups: [{ n, tint }]` | groups side by side; solved means they merge and count up |
| `take` | `n, remove` | `n` objects; `remove` of them leave |
| `array` | `rows, cols` | multiplication grid |
| `share` | `n, groups, pick?` | `n` objects dealt into `groups`; group `pick` glows |
| `fraction` | `wholes: [{ d, parts: [{ n, tint }] }], shape?` | each whole cut into `d` slices; parts fill slices in order |
| `balance` | `left: { x, units }, right: { x, units }, xValue?` | pan scales; `x` = number of mystery boxes |
| `none` | | nothing (big numbers) |

- **Tints:** `a`, `b`, `x`, `good`, `dim`.
- **Shapes:** `round` (the default; pizza, cog, shell, planet) or `bar` (a strip).
- **Big counts.** Over 10 objects are drawn as tens rods plus ones. Specs never need more than 100 objects; use `none` above that.
- **`morph(spec)` between two specs of the same type animates the difference:**
  - balance: units leave both pans together;
  - fraction: a whole is re-sliced when `d` changes, and slices fly into the first whole when the wholes merge;
  - count: groups merge.
- **Different types** cross-fade.

## Picture controller: `createViz(stage, kit)` in `core/viz/viz.js`

```js
viz.show(problem)   // new problem: its picture comes in (an older one finishes leaving on its own)
viz.solved(problem) // right answer: short payoff (merge, count up, box opens), then it leaves
viz.wrong()         // gentle wiggle
viz.reveal(problem) // answer shown after misses (no steps): count-up to the answer
viz.morph(spec)     // explanation step
viz.clear()         // menu and result screens: everything leaves
```

- **Placement.** The picture floats in a tray fixed to the camera, in the top band of the free screen area: not under the HUD and not under the top bar. It is sized to fit, so it reads the same in every world.
- **Updates.** `createViz` registers its own `stage.onUpdate`.

## World kit: `world.vizKit` (optional; core has a plain default)

```js
{
  unit(tint)           -> Object3D   // one counter, about 1 x 1 x 1, centred (block, yarn ball, fish, star)
  ten(tint)            -> Object3D   // optional; default is 10 units in a row on a thin bar
  slice(i, d, tint, shape) -> Object3D // slice i of d of a whole, radius about 1.6 (pizza slice, cog tooth, shell rib)
  mystery()            -> Object3D   // the x box (? block, gift box, closed clam, crate)
  material(role)       -> Material   // 'beam' | 'pan' | 'stand' | 'plate' for the balance and backdrop
  tints: { a, b, x, good, dim }      // colours
}
```

- **Helpers.** `core/viz/kit-helpers.js` exports `wedgeGeometry(i, d, radius, height)`, `barGeometry(i, d, length, height)` and `numberSprite(text, colour)`, so kits only decorate.
- **Positions.** Objects returned by a kit are placed and animated by core; kits never move them.

## Extensions (core v2)

Added on top of the shapes above; nothing above changed.

- **Division sign.** Tokens write division as `:` ('63 : 9', 'x : 3 = 7'), as Russian schools do. The menu chip keeps '÷'.
- **Balance `minus`.** A pan may be `{ x, units, minus }`: `minus` units are missing from it (x − 3 = 5 starts with
  left `{ x: 1, units: 0, minus: 3 }`). A pan weighs `x * xValue + units − minus`, and both pans are always level.
  They are drawn as pale ghost counters.
- **A multiplier crossing '='** keeps its id and changes role and text at the top of its arc: coef `3` becomes
  num `: 3` (3x = 21 → x = 21 : 3), and `: 3` becomes `× 3`.
- **Steps.** eq4 and eq5 have 5 steps, the rest 2–4. A step may repeat the previous tokens and change only `viz`
  (frac-equal re-slices 2 → 8 first). The last line of `missing` keeps its `?` box: `? = 7`.
- **Pictures across types.** eq3 x : a = b goes share → array → balance (two cross-fades).
- **Share morph.** A morph to a `share` spec with the same `n` and `groups` deals the pile onto the plates and lights
  plate `pick`.
- **Payoff picture.** When the shown picture counts to another number than the answer ((8 + 1) × 4 shows 8 + 1), a
  right answer or a reveal plays its payoff on the problem's last step `viz` instead.
- **Problem.** `makeProblem` adds `topic`; a repeat is the same `text` and `full`. Specs leave out empty groups.
- **Round result.** A wrong answer gives `{ correct: false, tries, revealed: boolean, problem }`. `round.paused` stops
  the clock while an explanation plays, and `round.skip()` gives up the current problem (no points, streak resets).
- **HUD.** Screens are `menu | play | explain | result`; the menu (core/menu.js) has one tab per `GROUPS` entry.
  `window.mathWorld` also carries `viz`, and `hud.explain.step(i)` jumps to step i for screenshot checks.

## Extensions (core v3: geometry and negative numbers)

Two new groups after `expr`: `geo` (perimeter, area, area-shape, side) and `neg` (neg-line, neg-temp, neg-coords,
neg-ops). Topics are in `core/topics/geometry.js` and `core/topics/negatives.js`; walks past zero are in `walk.js`.

- **Signed answers.** Every `neg` topic answers `{ kind: 'number', value, signed: true }`; `value` may be negative.
  The keypad shows a '−' key for it that toggles the sign of the typed number. `checkAnswer` accepts a leading '−'
  (U+2212) or '-' only when `signed` is set (`'−4'` and `'-4'` both count for −4).
- **Negative numbers in tokens.** Written with '−' (U+2212) and no space: `'−4'`. After a sign a negative number is
  in brackets inside one num token: `'(−3)'` in `−4 + (−3)` and `5 − (−2)`. `'− 5'` with a space is still a term's own sign.
- **Letters.** Formulas use role `x` tokens with the letter as text: `P = ?`, `S = 3 × 5`, `x = ?`, `y = −2`.
- **Degrees.** '°' only appears in the prompt and the `say` lines; tokens hold plain numbers.
- **Walks past zero.** neg-line, neg-temp, the neg-coords walker and neg-ops split a walk that crosses 0 at 0:
  `3 − 7 = ?` → `3 − 3 − 4 = ?` → `0 − 4 = ?` → `0 − 4 = −4`. neg-ops first rewrites a bracketed negative
  (`5 − (−2)` → `5 + 2`, "минус на минус даёт плюс"), so it has up to 5 steps.
- **Starts.** A neg-line or neg-ops walk never starts at 0 (`0 − 7` has no walk to explain).

New VizSpec types:

| type | fields | meaning |
| --- | --- | --- |
| `shape` | `rects: [{ x, y, w, h, tint }], show: 'area' \| 'perimeter', labels: true, fill?, trace?, ask?` | figure on a unit grid |
| `line` | `min, max, marker, hops: [{ from, to, tint }], zero: true` | number line with a marker |
| `thermo` | `min, max, value, from?` | thermometer |
| `coords` | `range: 5, points: [{ x, y, tint, label? }], walker?: { x, y }, path?: [[x, y], …]` | coordinate grid −range..range |

- **shape.** Rects are in grid cells, `x, y` the lower-left corner, y up; they never overlap. L-shapes are two rects
  tinted `a` and `b`. `labels` writes each rect's width under it and height beside it. `fill` is how many cells are
  coloured so far, row by row from the bottom, rect after rect. `trace` (0..1) is how much of the outer border a
  marker has walked. `ask: 'w' | 'h'` labels that side of the first rect '?' (the missing-side topic). Area figures
  hold at most 100 cells; perimeter figures go up to 12 × 12. Payoff: area fills the grid, perimeter walks the
  border counting units.
- **line.** Whole numbers from `min` to `max` (always below and above 0), 0 marked. `hops` is the whole walk so far,
  chained (`hops[i].from === hops[i − 1].to`), and `marker` stands where it ends; the problem's own spec has no hops.
  Morph: the marker hops along the hops the new spec adds.
- **thermo.** The liquid stands at `value`; with `from`, a morph or show animates it from `from` to `value`.
  The scale is −20..20.
- **coords.** `path` is the whole walk so far, axis-aligned, and `walker` stands at its end; a morph walks the
  walker along the new part. The chest problems show the chest as `points[0]` (tint `a`) with no walker at first.

How the pictures draw these specs (`core/viz/area.js`, `number-line.js`, `thermometer.js`, `coords.js`):

- **Colours of sign.** On the line, the coordinate axes and the thermometer scale, the part below zero is cool
  (blue) and the part above zero warm (orange/red); numbers are written in the same colours, 0 in ink and bigger.
  Negative numbers use the real minus sign '−'.
- **shape.** Each cell is a `kit.tile`; empty cells are `tile('dim')`. Area: cells fill rect after rect, row by row
  from the bottom, and each finished row writes the running total on its last cell (5, 10, 12, 14…). Perimeter:
  every outline side has its length outside it (with `ask`, the rect's width and height instead, as in area);
  a `kit.marker` walks the outline from the lowest-left corner, anticlockwise, one unit at a time, and each
  side's end writes the running total. Payoff: fills (or walks) whatever is left, then the `ask` side's '?' turns
  into its number. A morph needs the same rects, `show` and `labels`, and `fill` / `trace` that only grow.
- **line.** Every whole number has a tick. The marker, the hop ends and 0 always get their numbers (a second row
  takes them when they crowd); the other numbers are every 1, 2 or 5, whichever keeps them readable when a phone
  shrinks a long line, so keep `max − min` at 20 or less (10 reads best). Each hop is an arc with its size on top
  (+5, −3), in its tint. Payoff: the explanation's line pictures replay; a problem with no line steps hops from
  `marker` to the answer in `good`.
- **thermo.** A pointer beside the tube reads the level (−3°). With `from`, a faded pointer stays at `from`, the
  liquid pours to `value` with the readout counting each degree, and a bracket writes the change (+7°). The liquid
  is blue up to 0° and red above it.
- **coords.** The floor is `tile('dim')` cells; points are `kit.unit(tint)` at grid crossings with their `label`
  beside them. The walker (`kit.marker`) steps one cell at a time, x first then y, lighting the path's dots, and
  each straight leg writes its length (+3, −2). Payoff: every point (up to 3) writes its coordinates as (3; −2).
  A morph to a spec with a walker, when there was none, brings it in at the path's start and walks the path.

Kit additions (optional; the default kit has them, and a world kit's `material(role)` falls back to the default for
roles it does not know):

```js
{
  tile(tint)   -> Object3D   // one grid cell, about 0.92 x 0.92, thin (about 0.2) along z, centred (area and coords floors)
  marker()     -> Object3D   // the hopper / walker; its origin is the point it stands on, about 1.3 tall up +y
  material('glass')          // the thermometer tube and bulb
}
```

## Extensions (core v4: world bodies for the scale pictures)

The number line, the coordinate axes and the thermometer can now be built from a world's own pieces. Every hook is
optional; a kit without it (the default kit) keeps the plain look above. Core still places everything and draws the
numbers, hops, path, readouts and labels on top.

```js
{
  lineCell(n, sign)  -> Object3D  // one piece of the number line for whole number n; sign is −1, 0 or 1
  lineLayout: 'horizontal' | 'vertical'   // default 'horizontal'
  axisCell(axis, sign) -> Object3D  // one cell of a coordinate axis; axis 'x' | 'y', sign −1 | 1 (0 for the origin)
  origin()           -> Object3D  // the cell at (0; 0); default axisCell('x', 0)
  thermometer(size)  -> Object3D  // the thermometer's card, tube and bulb
}
```

- **lineCell.** About 0.92 x 0.92, centred, any depth up to about 1. Core sets one per whole number from `min` to
  `max`, centred on n, its top edge on the line (a vertical line: its right edge), never turned. With cells there
  is no axis bar, arrow or tick: the row of cells is the line, and sign 0 is the marked cell at 0 (Cube Isle: snow
  below 0, a marked block at 0, sand above). Numbers move out past the cells.
- **lineLayout 'vertical'.** The line stands up with 0 in the middle and the negatives down (a depth gauge with the
  surface at 0). Numbers are written to its left, hops arc out to the right with their size beside the arc, the
  marker stands upright with its origin on its number, and the answer sits over the top end. A vertical line is
  short on wide screens, so keep its `max − min` near 10.
- **axisCell / origin.** Same size as a `tile` (0.92 x 0.92, about 0.2 thick along z), laid one tile thickness
  over the floor at every whole number of both axes, centred on the lattice point. With cells there are no axis
  bars, arrows or ticks; the axis numbers move out past the cells, the 0 is written on the origin cell, and the
  letters x and y sit past the plus ends.
- **thermometer(size).** `size` is `{ top, bulbY, tubeRadius, bulbRadius, board: { minX, maxX, minY, maxY } }` in
  picture units: the tube runs up the y axis (x = 0) from the bulb centre `bulbY` to `top`, and the board is the
  card behind it. Core places the object at the picture origin and never moves it, so build in those numbers. Keep
  the tube and bulb see-through (or open at the front) so the liquid shows, and keep the card behind z = −0.45 so
  the cold / warm bands, ticks and numbers stay in front of it. Core still draws the liquid, bands, scale,
  readout and change bracket.

Fixes:

- **Coords.** A point the walker stands on floats up over the walker's head (and settles back when it walks on),
  so both stay in sight. Points and the walker grow on small trays (a phone) to at least about 20 and 30 pixels,
  up to 1.8 times their size. The tray tells a picture its scale through an optional `picture.resize(pxPerUnit)`.
- **Fractions.** frac-add and frac-add-diff sums that fill a whole get one more step, `3/7 + 4/7 = 7/7 = 1`
  (a second `eq` token `eq2` and a num `w`), so a step may now hold two `=` signs; crossing is still measured
  against the first. (frac-sub never ends on a whole: its answer is below 1.)

## Extensions (core v5: timers)

- **Timing settings** (`core/timing.js`, no DOM): `{ mode: 'countdown' | 'solve' | 'endless', seconds, count, example }`.
  `seconds` is the countdown length, `count` the N of solve-N, `example` the per-example seconds (0 = off).
  `loadTiming()` / `saveTiming(patch)` keep them (store key `timing`) inside the limits in `CHOICES`.
  A round may use `{ mode: 'tasks', tasks, example: 0 }` instead: a topic with `tasks` has no clock, whatever the settings.
- **Records.** `recordKey(topicId, timing)` is `best.<topic>` for the default (90 s countdown, no per-example timer) and
  for tasks topics, and adds `.t60` / `.n20` / `.free` and `.e10` otherwise. A record is a score, except solve-N,
  where it is the time in seconds (lower is better).
  `bestRecord(topicId)` (`core/round.js`) reads the record for the current settings, or null;
  `recordText(value, timing)` and `describeTiming(timing)` (`core/timer-menu.js`) write them out.
- **Round.** `new Round(topicId, timing = loadTiming())`. `tick(seconds)` returns null, `{ type: 'end' }`, or
  `{ type: 'expired', result }` when the example's own time ran out; `result` is a revealing miss
  (`{ correct: false, tries, revealed: true, timedOut: true, problem }`) and the round is already on the next example.
  `round.paused` stops every clock. `finish()` saves the record and returns
  `{ solved, score, bestStreak, newBest, time, best, timing, unranked }`; `unranked` is a solve-N run with an example
  given up (help, second miss, time ran out), which saves no record.
- **Clock time.** `stage.onUpdate(fn(dt, time, clockDt))`: `dt` is capped for animations, `clockDt` follows real time
  (gaps over half a second do not count) and is what the round gets.

## Extensions (core v6: reducing fractions)

Topics `frac-simplify`, `frac-simplify-big` and `frac-gcd` are in `core/topics/simplify.js`.

- **Lowest terms.** `{ kind: 'fraction', n, d, lowest: true }` only counts as `n/d` itself.
  `canSimplifyMore(problem, input)` is true for an equal fraction that can still be reduced (the one asked about
  included). That is not a miss: `round.answer` returns `{ correct: false, unreduced: true, problem }`, no try, streak
  or clock changes, the play card says so (`panel.showUnreduced(typed)`) and the world hears nothing.
- **Divided fraction.** A frac token may carry `by` (a number, or `'?'`): top and bottom are shown divided by it,
  `(12 : 6)/(18 : 6)` in plain text. `frac-gcd` asks for that number and adds `divisor: true` to its number answer,
  so the picture shows `: 6` instead of counting slices.
- **Joining slices.** A fraction morph to a `d` that divides the old one (4/6 → 2/3) moves each group of slices out
  together, turns it into one slice and closes the whole up. The step before tints the groups `a`, `b` in turn.
- **Readable pictures only.** Above 12 slices the spec is `{ type: 'none' }`, and a picture appears on the first
  explanation step whose fraction has 12 slices or fewer.

## Extensions (core v7: times-table sheet and question types)

- **Practice ids.** `table-2-3` (product, as before), `table-2-3-missing`, `-divide`, `-mix`
  (`practiceId(numbers, kind)` in `core/topics/tables.js`). Each id keeps its own records.
- **Sheet.** `core/sheet/`: `model.js` (settings, cells, scoring, learned tables, best times; no DOM), `screen.js`,
  `grid.js`, `keyboard.js`, `reactions.js`, `sheet.css`. HUD screen `sheet`; `mathWorld.openSheet(table | 'all' | null)`
  opens it (null: the last one). Store keys: `sheet`, `sheetLearned`, `sheetTime.<table>[.to10][.x1][.mix]`.
  A single table always runs from ×1 (its key always has `.x1`); only the whole table is a staircase.
- **World hooks on the sheet.** The same hooks as a round, no new ones. Opening the screen calls
  `onRoundStart({ topic })` with `topic.id === 'sheet'`; right boxes call `onCorrect` (at most about 15 times a
  sheet, so a whole table does not spam); a Check with mistakes calls `onWrong` once (`revealed: true`); a full
  sheet calls `onRoundEnd` (`solved` = its boxes, `time`, `best` and `newBest` in seconds,
  `timing.mode === 'tasks'`). The next right box after that starts a new `onRoundStart`. Leaving calls `onMenu`.
- **Safe area.** The camera never shifts sideways by more than half the screen, and the whole-table card is no wider
  than that.

## Extensions (core v8: real objects, word problems, page groups)

### Real objects: `world.real` (core/pictures.js)

Optional. The thing being counted is an object standing in the world (a wall, a field, a raft), with the hints
shown on it.

```js
world.real = { make(problem) }   // -> null, or a handle; builds nothing visible yet
```

`make` is only asked about problems that stay one countable object from the question to the last explanation step
(`canBeReal(problem)`). It returns null to leave a problem to the floating tray. With a handle there is **no tray
picture** for that problem. A world without `real` behaves as before.

`problem.viz` is the object to build; every later spec is that same object at another moment.

| `viz` | Asked for | `viz` fields | Later specs in `step()` |
| --- | --- | --- | --- |
| `array` | `times`, product tables, learning, those in `mix` | `rows`, `cols` (1–10 each): `rows` rows of `cols` | same `cols`, `rows` ≤ the first: the first `rows` rows count, the rest stand apart ("and one more group") |
| `share` | `divide`, missing-factor and dividing tables, `frac-of` with 1 on top | `n` (1–100) things, `groups` (1–10) places | same `n` and `groups`; with `pick`: the things are dealt out and place `pick` is lit |
| `shape`, `show: 'area'` | `area`, `area-shape`, `side` (the area form) | `rects` (one, or two making an L; `w` and `h` up to 9), `fill: 0`, `ask?` | same `rects`; `fill` cells are marked, row by row from the bottom, rect after rect |

Everything else (adding, perimeter, balances, expressions…) never reaches `make`.

```js
{
  story: { ru, en },        // one short line on the play card, above the example
  show(),                   // the object appears; may be called again after clear()
  step(spec, step, index),  // explanation step: its picture (or the latest before it); any index, in any order
  wrong(),                  // a small wiggle
  solved(),                 // right answer: payoff; returns the seconds it needs
  reveal(),                 // answer shown after misses, no explanation: returns the seconds it needs
  clear(),                  // gone
}
```

- **Order.** `show()` comes first; the others are only called on a shown object. A problem answered before its
  object's turn is dropped without any call.
- **Hand-over.** After `solved()` / `reveal()` core waits the returned seconds (nothing returned: one frame), calls
  `clear()` and then `show()`s the next object. After `reveal()` the next problem's card is already up, and a
  `wrong()` or explanation for it cuts the wait short.
- **Right answer.** After `solved()` the play card keeps the solved problem and the clocks stand until that wait is
  over, 1.8 s at most; a key after 0.4 s cuts it. The next `onProblem` comes after that.
- **Pause** is `clear()`, then `show()` again with the same story. **Quit and round end** (time up, Finish) are
  `clear()`. **Explanation** (help button, second miss, example timed out) is `step()` calls, then `clear()` when
  the card closes.
- **No answer** in `story` or written on the object before `solved()`, `reveal()` or the last step. For `share` the
  story names `n` and `groups`, never how many land in one; with `ask` that side gets no number.
- **Fill-in sheet.** The focused box's fact is asked for with `topic: 'sheet'` (an `array`) and only `show()`n and
  `clear()`ed: no story, no answer. The world's `onRoundStart` / `onCorrect` / `onWrong` still fire while it stands,
  so those must leave it alone.
- **Framing.** The camera centre is already the centre of the free screen area (`stage.view.freeWidth` /
  `freeHeight`, of which the top bar covers about 70 px). On a phone the free part is the top of the screen and can
  be under 200 px tall below the bar, so size the object to it.

### World hooks

| Hook | When |
| --- | --- |
| `onProblem(problem)` | every new problem of a round, before `real.make`; not on unpause, not on the sheet |
| `onExplainStep(step, index, problem)` | each explanation step, before the picture or handle gets it |

`onRoundStart` now comes before the round's first `onProblem` and picture.

### Word problems

Optional problem fields (the astronomy topics use them):

| field | shape | shown |
| --- | --- | --- |
| `prompt` | `{ ru, en }` | the question |
| `story` | `{ ru, en } \| null`, up to two sentences | above the question, on the play card and the explanation |
| `data` | `[{ label: { ru, en }, value: '55', unit: { ru, en } }] \| null` | fact rows under the story |
| `unit` | `{ ru, en } \| null` | in the answer box, and after the explanation's last line |
| `solvedUnit` | `{ ru, en } \| null` | optional: replaces `unit` after the last line, agreeing with the answer |

- `tokens` of just the `?` box hide the problem line; the steps then start on `calculation = ?`.
- A fact row measured on a given world names it in `body` (`'earth'`, `'moon'`) for the jump and scales scenes.
- A problem with `story` or `data` gets the compact card: the help button is only its bulb, and the card may take
  more of a phone screen.
- A real object's `story` takes the same place above the example; keep it to one short line, as a phone card has
  room for two lines of text there.

### Topic groups per page

`boot(createWorld, { …, groups: ['astro', 'muldiv'] })` lists those groups in that order; without `groups` the menu
has the seven maths ones. `astro` (core/topics/astro/) is only listed when named. `topicById`, records and rounds
know every topic. A menu with one group has no tab row.
