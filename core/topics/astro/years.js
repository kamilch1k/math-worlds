// How long is a year on other planets? Earth days, and Earth years for the far planets.
import { PLUS, MINUS, TIMES, DIVIDE, rand, pick } from '../kit.js';
import { BODIES } from './data.js';
import { PLANET, ruN, enN, countUnit, answerUnit } from './words.js';
import { astroProblem, row, pickBigSmall, makeFrom } from './make.js';

const INNER = ['mercury', 'venus', 'earth', 'mars'];
// Most laps of each planet that still give a friendly number.
const MAX_LAPS = { mercury: 10, venus: 4, earth: 3 };
const MAX_SLOW_LAPS = { jupiter: 9, saturn: 5, uranus: 4, neptune: 3 };
const BIRTHDAY_PLANETS = ['jupiter', 'saturn', 'uranus'];
const SOON = 10;

const days = (id) => BODIES[id].yearDays;
const years = (id) => BODIES[id].yearEarthYears;
const yearLabel = (id) => ({ ru: `Год ${PLANET[id].on}`, en: `Year on ${PLANET[id].en}` });
const dayRow = (id) => row(yearLabel(id), days(id), countUnit(days(id), 'day'));
const earthYearRow = (id) => row(yearLabel(id), years(id), countUnit(years(id), 'year'));
const circling = (body, laps) => (laps ? { kind: 'year', body, laps } : { kind: 'year', body });

const YEAR_STORY = { ru: 'Год — это один круг планеты вокруг Солнца.', en: 'A year is one trip of a planet round the Sun.' };

const flewRound = (id, laps) => ({
  ru: `${BODIES[id].name.ru} ${PLANET[id].flew} Солнце ${ruN(laps, 'time')}.`,
  en: `${PLANET[id].en} has gone round the Sun ${enN(laps, 'time')}.`,
});

function laps() {
  const id = pick(Object.keys(MAX_LAPS));
  const count = rand(2, MAX_LAPS[id]);
  return astroProblem({
    story: flewRound(id, count),
    prompt: { ru: 'Сколько земных дней прошло?', en: 'How many Earth days have passed?' },
    data: [dayRow(id)],
    unit: answerUnit('day'),
    calc: [days(id), TIMES, count],
    say: { ru: `Берём длину года ${ruN(count, 'time')}.`, en: `Take the length of the year ${enN(count, 'time')}.` },
    scene: circling(id, count),
  });
}

function longer() {
  const [slow, fast] = pickBigSmall(INNER, 'yearDays');
  return astroProblem({
    story: YEAR_STORY,
    prompt: {
      ru: `На сколько дней год ${PLANET[slow].on} длиннее, чем ${PLANET[fast].on}?`,
      en: `How many days longer is a year on ${PLANET[slow].en} than on ${PLANET[fast].en}?`,
    },
    data: [dayRow(slow), dayRow(fast)],
    unit: answerUnit('day'),
    calc: [days(slow), MINUS, days(fast)],
    say: { ru: 'Из длинного года вычитаем короткий.', en: 'Take the short year away from the long one.' },
    scene: circling(slow),
  });
}

function daysLeft() {
  const id = pick(INNER);
  const passed = rand(SOON, days(id) - SOON);
  return astroProblem({
    story: {
      ru: `Новый год ${PLANET[id].on} начался ${ruN(passed, 'day')} назад.`,
      en: `A new year on ${PLANET[id].en} began ${enN(passed, 'day')} ago.`,
    },
    prompt: { ru: 'Сколько дней осталось до конца этого года?', en: 'How many days are left in that year?' },
    data: [dayRow(id)],
    unit: answerUnit('day'),
    calc: [days(id), MINUS, passed],
    say: { ru: 'Из всего года вычитаем прошедшие дни.', en: 'Take the days gone away from the whole year.' },
    scene: circling(id),
  });
}

function howManyLaps() {
  const id = pick(['mercury', 'venus']);
  const total = days(id) * rand(2, MAX_LAPS[id]);
  return astroProblem({
    story: {
      ru: `Прошло ${ruN(total, 'day')}.`,
      en: `${total} days have passed.`,
    },
    prompt: {
      ru: `Сколько раз ${BODIES[id].name.ru} ${PLANET[id].flew} Солнце за это время?`,
      en: `How many times has ${PLANET[id].en} gone round the Sun in that time?`,
    },
    data: [dayRow(id)],
    unit: answerUnit('time'),
    calc: [total, DIVIDE, days(id)],
    say: { ru: 'Узнаем, сколько целых лет помещается в эти дни.', en: 'See how many whole years fit into those days.' },
    scene: circling(id),
  });
}

// Several short years against one long one: [short planet, how many, long planet].
const CONTESTS = [
  ['mercury', 4, 'earth'], ['mercury', 5, 'earth'], ['mercury', 6, 'earth'], ['venus', 2, 'earth'],
  ['venus', 3, 'earth'], ['mercury', 3, 'venus'], ['mercury', 7, 'mars'], ['venus', 3, 'mars'],
  ['venus', 4, 'mars'], ['earth', 2, 'mars'],
];

function contest() {
  const [short, count, long] = pick(CONTESTS);
  const together = days(short) * count;
  const shortWins = together > days(long);
  const many = {
    ru: `${ruN(count, 'year')} ${PLANET[short].on}`,
    en: `${count} years on ${PLANET[short].en}`,
  };
  return astroProblem({
    story: YEAR_STORY,
    prompt: shortWins
      ? {
        ru: `На сколько дней ${many.ru} дольше, чем один год ${PLANET[long].on}?`,
        en: `How many days longer are ${many.en} than one year on ${PLANET[long].en}?`,
      }
      : {
        ru: `На сколько дней один год ${PLANET[long].on} дольше, чем ${many.ru}?`,
        en: `How many days longer is one year on ${PLANET[long].en} than ${many.en}?`,
      },
    data: [dayRow(short), dayRow(long)],
    unit: answerUnit('day'),
    calc: shortWins ? [days(short), TIMES, count, MINUS, days(long)] : [days(long), MINUS, days(short), TIMES, count],
    say: { ru: 'Сначала посчитаем короткие годы, потом разницу.', en: 'First count up the short years, then find the difference.' },
    scene: circling(short, count),
  });
}

function slowLaps() {
  const id = pick(Object.keys(MAX_SLOW_LAPS));
  const count = rand(2, MAX_SLOW_LAPS[id]);
  return astroProblem({
    story: flewRound(id, count),
    prompt: { ru: 'Сколько земных лет прошло?', en: 'How many Earth years have passed?' },
    data: [earthYearRow(id)],
    unit: answerUnit('year'),
    calc: [years(id), TIMES, count],
    say: { ru: `Берём длину года ${ruN(count, 'time')}.`, en: `Take the length of the year ${enN(count, 'time')}.` },
    scene: circling(id, count),
  });
}

function birthday() {
  const id = pick(BIRTHDAY_PLANETS);
  const age = rand(6, 11);
  return astroProblem({
    story: {
      ru: `Тебе ${ruN(age, 'year')}. ${BODIES[id].name.ru} начинает новый круг вокруг Солнца.`,
      en: `You are ${age}. ${PLANET[id].en} starts a new trip round the Sun.`,
    },
    prompt: { ru: 'Сколько лет тебе будет, когда круг закончится?', en: 'How old will you be when the trip ends?' },
    data: [earthYearRow(id)],
    unit: answerUnit('year'),
    calc: [age, PLUS, years(id)],
    say: { ru: 'К твоим годам прибавляем длину круга.', en: 'Add the length of the trip to your age.' },
    scene: circling(id, 1),
  });
}

export const makeYears = makeFrom([laps, laps, longer, daysLeft, howManyLaps, contest, slowLaps, birthday]);
