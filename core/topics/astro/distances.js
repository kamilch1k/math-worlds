// Distances from the Sun in million km, and imagined spaceships that fly them.
import { MINUS, TIMES, DIVIDE, rand, pick } from '../kit.js';
import { BODIES } from './data.js';
import { PLANET, UNITS, ruN, enN, countUnit, answerUnit } from './words.js';
import { astroProblem, row, pickBigSmall, makeFrom } from './make.js';

const NEAR = ['mercury', 'venus', 'earth', 'mars', 'jupiter'];
const WITH_SATURN = [...NEAR, 'saturn'];
const SPEED = { min: 2, max: 50 };
const DAYS = { min: 2, max: 30 };

const far = (id) => BODIES[id].distanceM;
const farRow = (id) => row(
  { ru: `От Солнца до ${PLANET[id].gen}`, en: `Sun to ${PLANET[id].en}` },
  far(id),
  UNITS.millionKm,
);
const speedRow = (speed) => row({ ru: 'Корабль', en: 'Spaceship' }, speed, UNITS.millionKmDay);
const orbits = (...bodies) => ({ kind: 'orbits', bodies });

// Every speed that covers a planet's distance in a whole number of days.
const FLIGHTS = NEAR.flatMap((id) => Array.from({ length: SPEED.max - SPEED.min + 1 }, (_, i) => SPEED.min + i)
  .filter((speed) => far(id) % speed === 0 && far(id) / speed >= DAYS.min && far(id) / speed <= DAYS.max)
  .map((speed) => [id, speed]));

function farther() {
  const [outer, inner] = pickBigSmall(WITH_SATURN, 'distanceM');
  return astroProblem({
    prompt: {
      ru: `На сколько миллионов км ${BODIES[outer].name.ru} дальше от Солнца, чем ${BODIES[inner].name.ru}?`,
      en: `How many million km farther from the Sun is ${PLANET[outer].en} than ${PLANET[inner].en}?`,
    },
    data: [farRow(outer), farRow(inner)],
    unit: UNITS.millionKm,
    calc: [far(outer), MINUS, far(inner)],
    say: { ru: 'Из большего расстояния вычитаем меньшее.', en: 'Take the shorter distance away from the longer one.' },
    scene: orbits(outer, inner),
  });
}

function flightDays() {
  const [id, speed] = pick(FLIGHTS);
  return astroProblem({
    story: {
      ru: `Представь сверхбыстрый корабль: ${speed} млн км в день.`,
      en: `Imagine a super-fast spaceship: ${speed} million km a day.`,
    },
    prompt: {
      ru: `За сколько дней он долетит от Солнца до ${PLANET[id].gen}?`,
      en: `How many days will it take to fly from the Sun to ${PLANET[id].en}?`,
    },
    data: [farRow(id), speedRow(speed)],
    unit: answerUnit('day'),
    calc: [far(id), DIVIDE, speed],
    say: { ru: 'Весь путь делим на путь за один день.', en: 'Divide the whole way by the way for one day.' },
    scene: orbits(id),
  });
}

function flownSoFar() {
  const speed = rand(3, 30);
  const days = rand(2, 9);
  return astroProblem({
    story: {
      ru: `Представь: корабль летит от Солнца по ${speed} млн км в день.`,
      en: `Imagine a ship flying away from the Sun, ${speed} million km a day.`,
    },
    prompt: {
      ru: `Сколько миллионов км он пролетит за ${ruN(days, 'day')}?`,
      en: `How many million km will it fly in ${enN(days, 'day')}?`,
    },
    data: [speedRow(speed), row({ ru: 'Время', en: 'Time' }, days, countUnit(days, 'day'))],
    unit: UNITS.millionKm,
    calc: [speed, TIMES, days],
    say: { ru: 'Путь за день берём столько раз, сколько дней.', en: 'Take one day’s way as many times as there are days.' },
    scene: orbits('earth'),
  });
}

function stillToGo() {
  const id = pick(NEAR.slice(1));
  const days = rand(2, 6);
  const speed = rand(3, Math.min(SPEED.max, Math.floor((far(id) - 1) / days)));
  return astroProblem({
    story: {
      ru: `Корабль летит от Солнца к ${PLANET[id].dat} по ${speed} млн км в день.`,
      en: `A ship flies from the Sun to ${PLANET[id].en}, ${speed} million km a day.`,
    },
    prompt: {
      ru: `Сколько миллионов км ему останется пролететь через ${ruN(days, 'day')}?`,
      en: `How many million km are left after ${enN(days, 'day')}?`,
    },
    data: [farRow(id), speedRow(speed)],
    unit: UNITS.millionKm,
    calc: [far(id), MINUS, speed, TIMES, days],
    say: { ru: 'Сначала найдём, сколько пролетели, потом сколько осталось.', en: 'First find how far it has flown, then what is left.' },
    scene: orbits(id),
  });
}

function halfWay() {
  const id = pick(NEAR.filter((body) => far(body) % 2 === 0));
  return astroProblem({
    story: {
      ru: `Корабль пролетел половину пути от Солнца до ${PLANET[id].gen}.`,
      en: `A ship has flown half the way from the Sun to ${PLANET[id].en}.`,
    },
    prompt: { ru: 'Сколько миллионов км он пролетел?', en: 'How many million km has it flown?' },
    data: [farRow(id)],
    unit: UNITS.millionKm,
    calc: [far(id), DIVIDE, 2],
    say: { ru: 'Половина — это разделить на 2.', en: 'Half means divide by 2.' },
    scene: orbits(id),
  });
}

function thereAndBack() {
  const id = pick(NEAR.slice(0, -1));
  return astroProblem({
    story: {
      ru: `Представь: зонд летит от Солнца до ${PLANET[id].gen} и обратно.`,
      en: `Imagine a probe flying from the Sun to ${PLANET[id].en} and back.`,
    },
    prompt: { ru: 'Сколько миллионов км он пролетит?', en: 'How many million km will it fly?' },
    data: [farRow(id)],
    unit: UNITS.millionKm,
    calc: [far(id), TIMES, 2],
    say: { ru: 'Туда и обратно — это два одинаковых пути.', en: 'There and back is the same way twice.' },
    scene: orbits(id),
  });
}

export const makeDistances = makeFrom([farther, farther, flightDays, flightDays, flownSoFar, stillToGo, halfWay, thereAndBack]);
