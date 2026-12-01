// Dev page for the problem pictures (core/viz) with the default kit: hand-made scenes, and real
// problems from every topic (solved, or their explanation pictures step by step).
// Scenes run on stage time, so tools/shoot.mjs can fast-forward them with mathWorld.stage.advance(s).
import * as THREE from 'three';
import { createStage } from '../../core/stage.js';
import { createViz } from '../../core/viz/viz.js';
import { TOPICS, makeProblem } from '../../core/math.js';
import { hookKit } from './hook-kit.js';

const WIDE_SCREEN = 860;
const SAFE_GAP = 24;
// Seconds between explanation steps when a topic problem is explained.
const STEP_GAP = 1.6;

const number = (value) => ({ kind: 'number', value });
const fraction = (n, d) => ({ kind: 'fraction', n, d });
const problem = (viz, answer) => ({ viz, answer });
const whole = (d, ...parts) => ({ d, parts: parts.map(([n, tint]) => ({ n, tint })) });
const side = (x, units) => ({ x, units });
const solve = (p) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]];
const morphs = (p, ...specs) => [[0, (v) => v.show(p)], ...specs.map((spec, i) => [1.2 + i * STEP_GAP, (v) => v.morph(spec)])];
const rect = (x, y, w, h, tint) => ({ x, y, w, h, tint });
const shape = (show, rects, more = {}) => ({ type: 'shape', rects, show, labels: true, ...more });
const line = (min, max, marker, hops = []) => ({ type: 'line', min, max, marker, hops, zero: true });
const hop = (from, to, tint = 'a') => ({ from, to, tint });
const thermo = (min, max, value, from) => ({ type: 'thermo', min, max, value, from });
const coords = (points, walker, path, range = 5) => ({ type: 'coords', range, points, walker, path });
const L_SHAPE = [rect(0, 0, 5, 2, 'a'), rect(0, 2, 2, 3, 'b')];

// Each scene: [time in seconds, action] pairs; `p` is the scene's problem.
const SCENES = {
  'count 5 + 5': (p = problem({ type: 'count', groups: [{ n: 5, tint: 'a' }, { n: 5, tint: 'b' }] }, number(10))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'count 8 + 5': (p = problem({ type: 'count', groups: [{ n: 8, tint: 'a' }, { n: 5, tint: 'b' }] }, number(13))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'count 47 + 35': (p = problem({ type: 'count', groups: [{ n: 47, tint: 'a' }, { n: 35, tint: 'b' }] }, number(82))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'take 9 − 4': (p = problem({ type: 'take', n: 9, remove: 4 }, number(5))) => [[0, (v) => v.show(p)], [1, (v) => v.wrong()], [2, (v) => v.reveal(p)]],
  'take 42 − 7': (p = problem({ type: 'take', n: 42, remove: 7 }, number(35))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'array 4 × 6': (p = problem({ type: 'array', rows: 4, cols: 6 }, number(24))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'share 12 ÷ 3': (p = problem({ type: 'share', n: 12, groups: 3, pick: 0 }, number(4))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'fraction 3/8': (p = problem({ type: 'fraction', wholes: [whole(8, [3, 'a'])] }, fraction(3, 8))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'fraction 2/8 + 3/8': (p = problem({ type: 'fraction', wholes: [whole(8, [2, 'a']), whole(8, [3, 'b'])] }, fraction(5, 8))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'fraction 1/2 + 1/4 bar': (p = problem({ type: 'fraction', shape: 'bar', wholes: [whole(2, [1, 'a']), whole(4, [1, 'b'])] }, fraction(3, 4))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'morph 1/2 → 4/8': (p = problem({ type: 'fraction', wholes: [whole(2, [1, 'a'])] }, fraction(4, 8))) => [
    [0, (v) => v.show(p)],
    [1.2, (v) => v.morph({ type: 'fraction', wholes: [whole(8, [4, 'a'])] })],
  ],
  'morph 2/8 + 3/8 → 5/8': (p = problem({ type: 'fraction', wholes: [whole(8, [2, 'a']), whole(8, [3, 'b'])] }, fraction(5, 8))) => [
    [0, (v) => v.show(p)],
    [1.2, (v) => v.morph({ type: 'fraction', wholes: [whole(8, [2, 'a'], [3, 'b'])] })],
  ],
  'balance x + 5 = 12': (p = problem({ type: 'balance', left: side(1, 5), right: side(0, 12), xValue: 7 }, number(7))) => [[0, (v) => v.show(p)], [1.2, (v) => v.solved(p)]],
  'steps 2x + 3 = x + 7': (p = problem({ type: 'balance', left: side(2, 3), right: side(1, 7), xValue: 4 }, number(4))) => [
    [0, (v) => v.show(p)],
    [1.2, (v) => v.morph({ type: 'balance', left: side(1, 3), right: side(0, 7), xValue: 4 })],
    [2.6, (v) => v.morph({ type: 'balance', left: side(1, 0), right: side(0, 4), xValue: 4 })],
  ],
  'one side only (tilts)': (p = problem({ type: 'balance', left: side(1, 5), right: side(0, 12) }, number(7))) => [
    [0, (v) => v.show(p)],
    [1.2, (v) => v.morph({ type: 'balance', left: side(1, 0), right: side(0, 12), xValue: 7 })],
  ],
  'area 4 × 3': () => solve(problem(shape('area', [rect(0, 0, 4, 3, 'a')]), number(12))),
  'area L': () => solve(problem(shape('area', L_SHAPE), number(16))),
  'perimeter 5 × 3': () => solve(problem(shape('perimeter', [rect(0, 0, 5, 3, 'a')]), number(16))),
  'perimeter L': () => solve(problem(shape('perimeter', L_SHAPE), number(20))),
  'morph area L by parts': () => morphs(problem(shape('area', L_SHAPE), number(16)), shape('area', L_SHAPE, { fill: 10 }), shape('area', L_SHAPE, { fill: 16 })),
  'morph perimeter by sides': () => morphs(problem(shape('perimeter', [rect(0, 0, 5, 3, 'a')]), number(16)), shape('perimeter', [rect(0, 0, 5, 3, 'a')], { trace: 5 / 16 }), shape('perimeter', [rect(0, 0, 5, 3, 'a')], { trace: 1 })),
  'area missing side': () => solve(problem(shape('area', [rect(0, 0, 4, 3, 'a')], { ask: 'h' }), number(3))),
  'perimeter missing side': () => solve(problem(shape('perimeter', [rect(0, 0, 6, 2, 'a')], { ask: 'w' }), number(6))),
  'line −3 + 5': () => solve(problem(line(-5, 5, -3), number(2))),
  'line −10..10: 4 − 9': () => solve(problem(line(-10, 10, 4), number(-5))),
  'morph line −3 + 5 via 0': () => morphs(problem(line(-5, 5, -3), number(2)), line(-5, 5, 0, [hop(-3, 0)]), line(-5, 5, 2, [hop(-3, 0), hop(0, 2, 'b')])),
  'thermo −3° → +5°': () => solve(problem(thermo(-10, 10, 2, -3), number(2))),
  'thermo read 7°': () => solve(problem(thermo(-20, 20, 7), number(7))),
  'morph thermo 4° → −6°': () => morphs(problem(thermo(-10, 10, -6, 4), number(-6)), thermo(-10, 10, 0, 4), thermo(-10, 10, -6, 4)),
  'coords A(3; −2)': () => solve(problem(coords([{ x: 3, y: -2, tint: 'a', label: 'A' }]), number(3))),
  'coords points': () => solve(problem(coords([{ x: -4, y: 2, tint: 'a', label: 'A' }, { x: 2, y: 4, tint: 'b', label: 'B' }, { x: -1, y: -3, tint: 'x', label: 'C' }]), number(2))),
  'morph coords walk': () => morphs(
    problem(coords([{ x: -3, y: 4, tint: 'a', label: 'A' }]), number(-3)),
    coords([{ x: -3, y: 4, tint: 'a', label: 'A' }], { x: -3, y: 0 }, [[0, 0], [-3, 0]]),
    coords([{ x: -3, y: 4, tint: 'a', label: 'A' }], { x: -3, y: 4 }, [[0, 0], [-3, 0], [-3, 4]]),
  ),
  'fast answers': () => {
    const list = [3, 6, 2, 7, 4].map((n) => problem({ type: 'count', groups: [{ n, tint: 'a' }, { n: 2, tint: 'b' }] }, number(n + 2)));
    return list.flatMap((p, i) => [[i * 0.8, (v) => v.show(p)], [i * 0.8 + 0.7, (v) => v.solved(p)]]);
  },
  clear: () => [[0, (v) => v.clear()]],
};

const stage = createStage({ fov: 45 });
stage.scene.background = new THREE.Color('#8fc8ff');
stage.scene.add(new THREE.HemisphereLight('#ffffff', '#557755', 2));
const ground = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 2, 40), new THREE.MeshStandardMaterial({ color: '#6cbf5a' }));
ground.position.y = -1;
stage.scene.add(ground);
stage.camera.position.set(0, 9, 22);
stage.camera.lookAt(0, 0, 0);

const hooks = new URLSearchParams(location.search).get('hooks');
const viz = createViz(stage, hooks === null ? undefined : hookKit(hooks || 'horizontal'));
const hud = document.querySelector('.fake-hud');
const now = hud.querySelector('.now');
let queue = [];
let clock = 0;

stage.onUpdate((dt) => {
  clock += dt;
  while (queue.length && queue[0][0] <= clock) queue.shift()[1](viz);
});

function play(name, steps) {
  now.textContent = name;
  clock = 0;
  queue = steps.sort((a, b) => a[0] - b[0]);
}

function run(name) {
  play(name, SCENES[name]());
}

// A real problem from a topic: solved after a moment, or its explanation pictures one by one.
function topic(id, explain = false) {
  const p = makeProblem(id);
  const steps = explain
    ? (p.steps ?? []).map((step, i) => [1 + i * STEP_GAP, (v) => step.viz && v.morph(step.viz)])
    : [[1.2, (v) => v.solved(p)]];
  play(`${id}: ${p.text}`, [[0, (v) => v.show(p)], ...steps]);
  return p.text;
}

function addButton(text, onClick) {
  const button = document.createElement('button');
  button.textContent = text;
  button.addEventListener('click', onClick);
  hud.append(button);
}

for (const name of Object.keys(SCENES)) addButton(name, () => run(name));
for (const { id } of TOPICS) {
  addButton(id, () => topic(id));
  addButton(`${id} steps`, () => topic(id, true));
}

function reportSafeArea() {
  const box = hud.getBoundingClientRect();
  const wide = window.innerWidth >= WIDE_SCREEN;
  stage.setSafeArea(wide ? { right: box.width + SAFE_GAP, bottom: 0 } : { right: 0, bottom: box.height + SAFE_GAP });
}
new ResizeObserver(reportSafeArea).observe(hud);

// Same handle name as the world pages, so tools/shoot.mjs works here too.
window.mathWorld = { stage, viz, run, topic, scenes: Object.keys(SCENES) };
