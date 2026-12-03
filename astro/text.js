// The 3D side's own strings (Russian and English), number labels, and the rule that keeps a
// scene from showing the answer before the child has given it.
import { local } from '../core/i18n.js';
import { UNITS, countUnit } from '../core/topics/astro/words.js';
import { BODIES } from '../core/topics/astro/data.js';

export const TEXT = {
  hint: { ru: 'Крути мышкой или пальцем. Нажми на планету!', en: 'Drag to look around. Tap a planet!' },
  back: { ru: 'Вся система', en: 'Whole system' },
  size: { ru: 'Ширина', en: 'Width' },
  distance: { ru: 'От Солнца', en: 'From the Sun' },
  year: { ru: 'Год', en: 'Year' },
  temp: { ru: 'Температура', en: 'Temperature' },
  light: { ru: 'Свет летит', en: 'Light takes' },
  lap: { ru: 'Круг', en: 'Lap' },
  drawing: { ru: 'Это рисунок: вблизи её никто не видел', en: 'A drawing: nobody has seen it up close' },
  starDrawing: { ru: 'Это рисунок художника', en: 'An artist’s drawing' },
  imagined: { ru: 'Этот мир мы придумали', en: 'We made this world up' },
  weAreHere: { ru: 'Мы здесь', en: 'We are here' },
  sunScale: { ru: 'Солнце в том же масштабе', en: 'The Sun at the same scale' },
  difference: { ru: 'Разница', en: 'Difference' },
  moonDrawing: { ru: 'Это рисунок: такую луну мы придумали', en: 'A drawing: we made up the moon we stand on' },
  lavaDrawing: { ru: 'Это рисунок: возможно, там всё в лаве', en: 'A drawing: it may be all lava there' },
  seaDrawing: { ru: 'Это рисунок: есть ли там океан, никто не знает', en: 'A drawing: nobody knows if it has an ocean' },
};

const sign = (t) => (t > 0 ? `+${t}` : t < 0 ? `−${-t}` : '0');
const withUnit = (value, unit) => `${value} ${local(unit)}`;

export const FORMAT = {
  size: (n) => withUnit(n, UNITS.thousandKm),
  distance: (n) => withUnit(n, UNITS.millionKm),
  days: (n) => withUnit(n, countUnit(n, 'day')),
  years: (n) => withUnit(n, countUnit(n, 'year')),
  minutes: (n) => withUnit(n, countUnit(n, 'minute')),
  temp: (n) => `${sign(n)} °C`,
};

export const bodyName = (id) => local(BODIES[id].name);

export const parseValue = (value) => Number(String(value).replace('−', '-'));

/**
 * Decides which numbers a scene may write. Only numbers the problem itself gives (its fact rows)
 * appear, and never one equal to the answer. reveal() opens everything once the answer is known.
 */
export function factGate(problem) {
  const given = new Set((problem?.data ?? []).map((fact) => Math.abs(parseValue(fact.value))));
  const answer = problem ? Math.abs(problem.answer.value) : null;
  let open = false;
  return {
    problem,
    shows: (n) => open || (given.has(Math.abs(n)) && Math.abs(n) !== answer),
    hides: (n) => !open && Math.abs(n) === answer,
    get opened() {
      return open;
    },
    reveal() {
      open = true;
    },
  };
}
