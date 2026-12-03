// Temperatures in °C. Below zero is told as "65 degrees below zero", so the sums stay whole and positive.
import { PLUS, MINUS, rand, pick } from '../kit.js';
import { BODIES } from './data.js';
import { PLANET, UNITS, ruN, signedTemp, answerUnit } from './words.js';
import { astroProblem, row, makeFrom, pickTwo } from './make.js';

const FREEZING = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const CLOUDY = new Set(['jupiter', 'saturn', 'uranus', 'neptune']);
const BOILING = 100;
const FREEZER = -18;

// Warm places: an average, or the sunny side of a world without air.
const WARM = [
  { body: 'venus', temp: BODIES.venus.tempC, label: { ru: 'На Венере', en: 'On Venus' } },
  { body: 'earth', temp: BODIES.earth.tempC, label: { ru: 'На Земле', en: 'On Earth' } },
  { body: 'mercury', temp: BODIES.mercury.dayC, label: { ru: 'Днём на Меркурии', en: 'On Mercury by day' } },
  { body: 'moon', temp: BODIES.moon.dayC, label: { ru: 'Днём на Луне', en: 'On the Moon by day' } },
];

const NIGHTS = [
  { body: 'mercury', temp: BODIES.mercury.nightC, label: { ru: 'Ночью на Меркурии', en: 'On Mercury by night' } },
  { body: 'moon', temp: BODIES.moon.nightC, label: { ru: 'Ночью на Луне', en: 'On the Moon by night' } },
];

const upper = (text) => text[0].toUpperCase() + text.slice(1);
const lower = (text) => text[0].toLowerCase() + text.slice(1);

// The giants have no ground: their temperature is measured among the clouds.
const where = (id) => (CLOUDY.has(id)
  ? { ru: `В облаках ${PLANET[id].gen}`, en: `In the clouds of ${PLANET[id].en}` }
  : { ru: upper(PLANET[id].on), en: `On ${PLANET[id].en}` });
const FROZEN = [...FREEZING.map((id) => ({ body: id, temp: BODIES[id].tempC, label: where(id) })), ...NIGHTS];

const tempRow = ({ label, temp }) => row(label, signedTemp(temp), UNITS.degrees);
const thermometer = (body) => ({ kind: 'surface', body, action: 'thermometer' });

function compare(hot, other, { ru, en }, calc, say) {
  return astroProblem({
    prompt: {
      ru: `На сколько градусов ${lower(hot.label.ru)} ${ru}, чем ${lower(other.label.ru)}?`,
      en: `How many degrees ${en} is it ${lower(hot.label.en)} than ${lower(other.label.en)}?`,
    },
    data: [tempRow(hot), tempRow(other)],
    unit: answerUnit('degree'),
    calc,
    say,
    scene: thermometer(hot.body),
  });
}

function hotter() {
  const [a, b] = pickTwo(WARM);
  const [hot, other] = a.temp > b.temp ? [a, b] : [b, a];
  return compare(hot, other, { ru: 'жарче', en: 'hotter' }, [hot.temp, MINUS, other.temp],
    { ru: 'Из большей температуры вычитаем меньшую.', en: 'Take the smaller temperature away from the bigger one.' });
}

function acrossZero() {
  const warm = pick(WARM.slice(0, 2));
  const frozen = pick(FROZEN);
  return compare(warm, frozen, { ru: 'теплее', en: 'warmer' }, [warm.temp, PLUS, -frozen.temp],
    { ru: 'Сначала от мороза до нуля, потом от нуля до тепла: складываем.', en: 'First up from the frost to zero, then on to the warmth: add.' });
}

function colder() {
  const [a, b] = pickTwo(FROZEN);
  const [coldest, other] = a.temp < b.temp ? [a, b] : [b, a];
  return compare(coldest, other, { ru: 'холоднее', en: 'colder' }, [-coldest.temp, MINUS, -other.temp],
    { ru: 'Оба раза мороз: из большего мороза вычитаем меньший.', en: 'Both are below zero: take the smaller frost away from the bigger one.' });
}

function dayAndNight() {
  const id = pick(['mercury', 'moon']);
  const { dayC, nightC } = BODIES[id];
  return astroProblem({
    story: {
      ru: `${upper(PLANET[id].on)} днём ${ruN(dayC, 'degree')} тепла, а ночью ${ruN(-nightC, 'degree')} мороза.`,
      en: `On ${PLANET[id].en} it is ${dayC} degrees above zero by day and ${-nightC} below at night.`,
    },
    prompt: { ru: 'На сколько градусов день теплее ночи?', en: 'How many degrees warmer is the day than the night?' },
    data: [
      row({ ru: 'День', en: 'Day' }, signedTemp(dayC), UNITS.degrees),
      row({ ru: 'Ночь', en: 'Night' }, signedTemp(nightC), UNITS.degrees),
    ],
    unit: answerUnit('degree'),
    calc: [dayC, PLUS, -nightC],
    say: { ru: 'От ночи до нуля и от нуля до дня: складываем.', en: 'From night up to zero, then on to day: add.' },
    scene: thermometer(id),
  });
}

function kitchen() {
  const boiling = rand(0, 2) === 0;
  const temp = boiling ? BOILING : rand(16, 25) * 10;
  const venus = BODIES.venus.tempC;
  return astroProblem({
    story: boiling
      ? { ru: `Вода кипит при ${temp} градусах.`, en: `Water boils at ${temp} degrees.` }
      : { ru: `В духовке пекут пирог при ${temp} градусах.`, en: `A pie bakes in an oven at ${temp} degrees.` },
    prompt: {
      ru: boiling ? 'На сколько градусов на Венере жарче кипящей воды?' : 'На сколько градусов на Венере жарче, чем в этой духовке?',
      en: boiling ? 'How many degrees hotter than boiling water is Venus?' : 'How many degrees hotter than this oven is Venus?',
    },
    data: [
      tempRow(WARM[0]),
      row(boiling ? { ru: 'Кипяток', en: 'Boiling water' } : { ru: 'Духовка', en: 'Oven' }, signedTemp(temp), UNITS.degrees),
    ],
    unit: answerUnit('degree'),
    calc: [venus, MINUS, temp],
    say: { ru: 'Из жары Венеры вычитаем меньшую температуру.', en: 'Take the smaller temperature away from the heat of Venus.' },
    scene: thermometer('venus'),
  });
}

function freezer() {
  const frozen = pick(FROZEN);
  return astroProblem({
    story: {
      ru: `В морозилке ${ruN(-FREEZER, 'degree')} мороза.`,
      en: `A freezer is ${-FREEZER} degrees below zero.`,
    },
    prompt: {
      ru: `На сколько градусов ${lower(frozen.label.ru)} холоднее, чем в морозилке?`,
      en: `How many degrees colder than the freezer is it ${lower(frozen.label.en)}?`,
    },
    data: [tempRow(frozen), row({ ru: 'Морозилка', en: 'Freezer' }, signedTemp(FREEZER), UNITS.degrees)],
    unit: answerUnit('degree'),
    calc: [-frozen.temp, MINUS, -FREEZER],
    say: { ru: 'Оба раза мороз: из большего мороза вычитаем меньший.', en: 'Both are below zero: take the smaller frost away from the bigger one.' },
    scene: thermometer(frozen.body),
  });
}

export const makeTemps = makeFrom([hotter, acrossZero, acrossZero, colder, colder, dayAndNight, kitchen, freezer]);
