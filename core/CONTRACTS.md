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
- A fraction answer is accepted when it has the same **value** (`6/8` counts for `3/4`).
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
