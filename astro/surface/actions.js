// What the astronaut does on a world: jump, weigh something or read the temperature.
// A number is written only when the problem gives it, or after the child has the answer.
import { local } from '../../core/i18n.js';
import { BODIES } from '../../core/topics/astro/data.js';
import { UNITS } from '../../core/topics/astro/words.js';
import { TEXT, FORMAT, parseValue } from '../text.js';
import { HOP_HEIGHT } from './astronaut.js';
import { thermometer, scales, jumpPost } from './props.js';

const POST_X = 0.85;
const ITEM_WORDS = [['dog', /\bdog\b/i], ['backpack', /backpack/i], ['stone', /\brock\b|scales showed/i]];

const tag = (x, y, text, kind = 'name') => ({ kind, over: true, at: (out) => out.set(x, y, 0), text: () => [text()].filter(Boolean) });

// The fact rows with one unit: the one measured on Earth, and the one measured elsewhere.
function measured(facts, unit) {
  const rows = (facts.problem?.data ?? []).filter((row) => row.unit.en === unit.en);
  const earth = rows.find((row) => /Earth/.test(row.label.en));
  const there = rows.find((row) => row !== earth);
  return { earth: earth && parseValue(earth.value), there: there && parseValue(there.value) };
}

function reading(facts, given, value) {
  return () => {
    const known = value !== null && (facts.opened || (given !== undefined && !facts.hides(value)));
    return known ? value : '?';
  };
}

// The answer is neither of the two marks: it is the gap between them.
function gapTag(facts, values, x, y, unit) {
  return tag(x, y, () => {
    const answer = facts.problem?.answer.value;
    return facts.opened && !values.includes(answer) && `${local(TEXT.difference)}: ${answer} ${local(unit)}`;
  }, 'counter');
}

export function createActions(group, astronaut) {
  const meter = thermometer();
  const weigher = scales();
  const post = jumpPost();
  group.add(meter.group, weigher.group, post.group);
  let live = null;

  function jump({ body, facts }) {
    const times = BODIES[body].jumpTimes ?? 1;
    const given = measured(facts, UNITS.cm);
    const earth = given.earth ?? (given.there === undefined ? null : given.there / times);
    const there = given.there ?? (earth === null ? null : earth * times);
    const here = reading(facts, given.there, there);
    const home = reading(facts, given.earth, earth);
    const high = HOP_HEIGHT[body];
    const low = high / times;
    post.group.visible = true;
    post.group.position.set(POST_X, 0, 0);
    post.set(low + 0.07, high + 0.07);
    astronaut.group.position.x = -0.15;
    astronaut.hop(body);
    const line = (name, read) => () => `${local(name)}: ${read()} ${local(UNITS.cm)}`;
    return {
      shot: { x: 0.35, y: 1.5, halfH: 1.95 },
      labels: [
        tag(POST_X + 0.55, low - 0.1, line(BODIES.earth.name, home)),
        tag(POST_X + 0.55, high - 0.05, line(BODIES[body].name, here)),
        gapTag(facts, [earth, there], POST_X + 0.65, (low + high) / 2, UNITS.cm),
      ],
      update: (time) => post.pulse(time, facts.opened),
      open: () => astronaut.hop(body),
      replay: () => astronaut.hop(body),
    };
  }

  function weigh({ facts }) {
    const times = BODIES.moon.jumpTimes;
    const given = measured(facts, UNITS.kg);
    const earth = given.earth ?? (given.there === undefined ? null : given.there * times);
    const moon = given.there ?? (earth === null ? null : earth / times);
    const home = reading(facts, given.earth, earth);
    const here = reading(facts, given.there, moon);
    const words = facts.problem?.prompt?.en ?? '';
    const item = ITEM_WORDS.find(([, pattern]) => pattern.test(words))?.[0] ?? null;
    weigher.group.visible = true;
    weigher.load(item);
    let shown;
    const dial = () => {
      const next = here();
      if (next !== shown) weigher.set(next === '?' ? null : next);
      shown = next;
    };
    dial();
    astronaut.group.position.set(item ? -1.3 : 0, item ? 0 : 0.16, 0);
    return {
      shot: { x: 0.2, y: 1.35, halfH: 1.8 },
      labels: [
        tag(item ? 0 : -1.15, item ? 1.2 : 1.35, () => `${local(BODIES.earth.name)}: ${home()} ${local(UNITS.kg)}`),
        tag(0.92, 2.35, () => `${local(BODIES.moon.name)}: ${here()} ${local(UNITS.kg)}`, 'counter'),
      ],
      update: dial,
      open: () => {},
      replay: () => astronaut.cheer(),
    };
  }

  function temperature({ body, facts, floating }) {
    // The problem's first fact row is the temperature of the world shown.
    const [first, second] = facts.problem?.data ?? [];
    const degrees = first ? parseValue(first.value) : BODIES[body].tempC;
    const other = second?.unit.en === UNITS.degrees.en ? parseValue(second.value) : null;
    const x = 0.5;
    meter.group.visible = true;
    meter.group.position.set(x, 0, 0);
    meter.set(degrees);
    // Over the giants everything has to fit on the deck.
    astronaut.group.position.set(floating ? -0.65 : -1.05, 0, 0);
    astronaut.group.rotation.y = 0.35;
    const labels = [tag(x, meter.top, () => first && !facts.hides(Math.abs(degrees)) && FORMAT.temp(degrees), 'big')];
    if (other !== null) {
      labels.push(
        tag(x - 0.65, meter.heightOf(other) - 0.12, () => facts.opened && FORMAT.temp(other)),
        tag(x + 1.2, (meter.heightOf(degrees) + meter.heightOf(other)) / 2 - 0.12, () => (
          facts.opened && `${local(TEXT.difference)}: ${facts.problem.answer.value} °C`
        ), 'counter'),
      );
    }
    return {
      shot: { x: 0.1, y: 1.4, halfH: 1.8 },
      labels,
      update: () => {},
      open: () => other !== null && meter.compare(other),
      replay: () => astronaut.cheer(),
    };
  }

  const look = () => ({ shot: { x: 0, y: 1.4, halfH: 1.8 }, labels: [], update: () => {}, open: () => {}, replay: () => astronaut.cheer() });
  const kinds = { jump, weigh, thermometer: temperature };

  return {
    // Returns { shot, labels } for the action of spec (or just standing there).
    start(spec, context) {
      for (const node of [meter.group, weigher.group, post.group]) node.visible = false;
      astronaut.group.position.set(0, 0, 0);
      astronaut.group.rotation.y = 0;
      astronaut.hop(null);
      live = { ...(kinds[spec.action] ?? look)({ ...context, body: spec.body }), facts: context.facts, opened: false };
      return live;
    },
    update(dt, time) {
      if (!live) return;
      if (live.facts.opened && !live.opened) {
        live.opened = true;
        live.open();
      }
      live.update(time);
      if (meter.group.visible) meter.update(dt);
      if (weigher.group.visible) weigher.update(dt, time);
    },
    replay() {
      live?.replay();
    },
  };
}
