// What a right answer does to each object: crates fly into the rocket, panels flip and shine, aliens
// take their seats, the fleet jumps away, a shuttle lands on the pad, the garden blooms.
import * as THREE from 'three';
import { moveTo, popIn, popOut, spinTo, ease } from '../../core/viz/tween.js';
import { spot } from './thing.js';
import { alien, plant, setTint, paint } from './units.js';
import { miniRocket } from '../viz-kit-shapes.js';
import { glowPalette } from '../particles.js';

const GOLD = glowPalette(['#ffe27a', '#ffffff', '#ffb36b']);
const COOL = glowPalette(['#7ff6ff', '#b69bff', '#ffffff']);
const PARTY = glowPalette(['#ff9ad5', '#ffe27a', '#7ff6ff', '#9dffb0']);
const WAVE = 0.3;

// Every unit with its delay in a wave running from the first corner.
function wave(thing, each) {
  const { rows, cols } = thing.spec;
  const step = WAVE / Math.max(1, rows + cols - 2);
  thing.rows.forEach((units, r) => units.forEach((unit, c) => each(unit, (r + c) * step, r, c)));
}

const middle = (thing) => [thing.right / 2, -spot(thing.spec.rows - 1) / 2];

function crates(thing) {
  // Into the rocket's hold, wherever it hangs just now.
  const hold = thing.localPoint(thing.deps.rocket.group.position);
  wave(thing, (unit, delay) => {
    moveTo(thing.tweens, unit, hold.x, hold.y, hold.z, 0.55, { delay, arc: 2.5, ease: ease.in });
    spinTo(thing.tweens, unit, 'z', Math.PI * 2, 0.55, { delay });
    popOut(thing.tweens, unit, 0.15, delay + 0.45);
  });
  thing.burst('ring', ...middle(thing), GOLD, 36, 4);
  thing.deps.sounds.launch();
}

function solar(thing) {
  wave(thing, (unit, delay) => {
    thing.after(delay, () => setTint(unit, '#c98200', true));
    spinTo(thing.tweens, unit, 'x', Math.PI * 2, 0.55, { delay });
  });
  for (const x of [0, thing.right]) {
    for (const y of [0, -spot(thing.spec.rows - 1)]) thing.after(WAVE, () => thing.burst('sphere', x, y, GOLD, 18, 2.5));
  }
  thing.deps.sounds.shine();
}

function seats(thing) {
  wave(thing, (unit, delay) => {
    const guest = alien();
    guest.scale.setScalar(0.85);
    thing.add(guest, unit.position.x, unit.position.y + 0.04, 0.2);
    popIn(thing.tweens, guest, 0.28, delay);
    moveTo(thing.tweens, guest, unit.position.x, unit.position.y + 0.04, 0.2, 0.3, { delay: delay + 0.3, arc: 0.35 });
  });
  thing.after(WAVE, () => thing.burst('confetti', ...middle(thing), PARTY, 60, 5));
  thing.deps.sounds.shine();
}

function fleet(thing) {
  wave(thing, (ship, delay) => {
    const { x, y } = ship.position;
    moveTo(thing.tweens, ship, x, y + 22, 0, 0.6, { delay, ease: ease.in });
    thing.after(delay, () => thing.burst('sphere', x, y - 0.4, COOL, 4, 1.5, 0.4, 0.5));
  });
  thing.deps.sounds.launch();
}

function shuttleLands(thing) {
  const x = thing.middle.x + thing.aside;
  const { y } = thing.middle;
  const shuttle = new THREE.Mesh(miniRocket(), paint);
  shuttle.scale.setScalar(Math.min(2, thing.span * 0.55));
  const base = y - shuttle.scale.x * 0.5;
  thing.add(shuttle, x, base + 6, 0.9);
  moveTo(thing.tweens, shuttle, x, base, 0.9, 0.7, { ease: ease.out });
  thing.after(0.65, () => {
    thing.burst('ring', x, base, COOL, 40, 3.5);
    thing.units.forEach((unit, i) => thing.pulse(unit, (i % 9) * 0.03, 0.16));
  });
  thing.deps.sounds.launch();
}

function bloom(thing) {
  const step = WAVE / thing.cells.length;
  thing.cells.forEach((cell, i) => {
    const sprout = plant(i);
    thing.add(sprout, cell.x, cell.y - 0.1, sprout.position.z);
    popIn(thing.tweens, sprout, 0.45, i * step);
  });
  thing.after(WAVE, () => thing.burst('confetti', thing.middle.x, thing.middle.y, PARTY, 50, 4.5));
  thing.deps.sounds.shine();
}

const ARRAY = { crates, solar, seats, fleet };
const AREA = { pad: shuttleLands, garden: bloom };

export const arrayPayoff = (thing) => ARRAY[thing.skin](thing);

export function areaPayoff(thing) {
  // The numbers step aside so the show is seen; the answer stays.
  thing.dropTags((key) => key === 'total' || key.startsWith('w') || key.startsWith('h'));
  AREA[thing.skin](thing);
}
