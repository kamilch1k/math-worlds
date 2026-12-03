// Planets of other stars. The numbers about the planets are real; robots, probes and sea creatures
// are imagined and said to be.
import { PLUS, MINUS, TIMES, DIVIDE, rand } from '../kit.js';
import { BODIES, SYSTEMS } from './data.js';
import { UNITS, NO_UNIT, ruN, enN, countUnit, answerUnit } from './words.js';
import { astroProblem, row } from './make.js';

const EARTH_YEAR = BODIES.earth.yearDays;
const MARS_YEAR = BODIES.mars.yearDays;
const DAY_HOURS = 24;
// Proxima is 4.2 light-years away; the sums count 4.
const PROXIMA_YEARS = Math.floor(SYSTEMS.proxima.lightYears);

const see = (system, parts) => astroProblem({ ...parts, scene: { kind: 'system', system } });

const dayRow = (ru, en, days) => row({ ru, en }, days, countUnit(days, 'day'));
const earthYearRow = dayRow('Год на Земле', 'Year on Earth', EARTH_YEAR);
const lightRow = (years) => row({ ru: 'Свет летит', en: 'Light needs' }, years, countUnit(years, 'year'));

// Several short years of a system's planet.
function yearsOf(system, maxCount, planet = {
  ru: `Планета ${SYSTEMS[system].name.ru}`, en: SYSTEMS[system].name.en,
}) {
  const count = rand(2, maxCount);
  const { yearDays: length, suns } = SYSTEMS[system];
  const circled = suns === 2 ? { ru: 'обе свои звезды', en: 'its two stars' } : { ru: 'свою звезду', en: 'its star' };
  return see(system, {
    story: {
      ru: `${planet.ru} облетает ${circled.ru} за ${ruN(length, 'day')}.`,
      en: `${planet.en} goes round ${circled.en} in ${enN(length, 'day')}.`,
    },
    prompt: {
      ru: `Сколько земных дней займут ${ruN(count, 'lap')}?`,
      en: `How many Earth days will ${enN(count, 'lap')} take?`,
    },
    data: [dayRow('Один круг', 'One lap', length)],
    unit: answerUnit('day'),
    calc: [length, TIMES, count],
    say: { ru: `Берём один круг ${ruN(count, 'time')}.`, en: `Take one lap ${enN(count, 'time')}.` },
  });
}

// How much shorter than our year, or two short years against one of ours.
function againstEarth(system, laps = 1) {
  const { name, yearDays } = SYSTEMS[system];
  const years = laps === 1 ? { ru: `год на ${name.ru}`, en: `a year on ${name.en}` }
    : { ru: `${ruN(laps, 'year')} на ${name.ru}`, en: `${laps} years on ${name.en}` };
  return see(system, {
    prompt: {
      ru: `На сколько дней земной год длиннее, чем ${years.ru}?`,
      en: `How many days longer is an Earth year than ${years.en}?`,
    },
    data: [earthYearRow, dayRow(`Год на ${name.ru}`, `Year on ${name.en}`, yearDays)],
    unit: answerUnit('day'),
    calc: laps === 1 ? [EARTH_YEAR, MINUS, yearDays] : [EARTH_YEAR, MINUS, yearDays, TIMES, laps],
    say: laps === 1
      ? { ru: 'Из нашего года вычитаем тамошний.', en: 'Take their year away from ours.' }
      : { ru: 'Сначала посчитаем их годы, потом разницу.', en: 'First add up their years, then find the difference.' },
  });
}

const { planets, lightYears: trappistYears } = SYSTEMS.trappist1;
const planetRow = row({ ru: 'Планет у звезды', en: 'Planets at the star' }, planets, NO_UNIT);

function robotsEach() {
  const each = rand(3, 15);
  return see('trappist1', {
    story: {
      ru: `У звезды TRAPPIST-1 есть ${ruN(planets, 'planet')}. Представь: на каждую мы отправим по ${ruN(each, 'robot')}.`,
      en: `The star TRAPPIST-1 has ${enN(planets, 'planet')}. Imagine we send ${enN(each, 'robot')} to each one.`,
    },
    prompt: { ru: 'Сколько всего роботов нужно?', en: 'How many robots do we need altogether?' },
    data: [planetRow],
    unit: answerUnit('robot'),
    calc: [planets, TIMES, each],
    say: { ru: `Берём по ${each} на каждую из ${planets} планет: умножаем.`, en: `${each} for each of ${planets} planets: multiply.` },
  });
}

function robotsShare() {
  const total = planets * rand(3, 15);
  return see('trappist1', {
    story: {
      ru: `Представь: у нас есть ${ruN(total, 'robot')}. Их надо поровну разделить на ${planets} планет TRAPPIST-1.`,
      en: `Imagine we have ${enN(total, 'robot')}. We share them equally among the ${planets} planets of TRAPPIST-1.`,
    },
    prompt: { ru: 'Сколько роботов полетит на каждую планету?', en: 'How many robots go to each planet?' },
    data: [planetRow],
    unit: answerUnit('robot'),
    calc: [total, DIVIDE, planets],
    say: { ru: 'Делим всех роботов поровну.', en: 'Share all the robots equally.' },
  });
}

function robotsStay() {
  const each = rand(3, 13);
  const total = planets * each + rand(2, 25);
  return see('trappist1', {
    story: {
      ru: `Представь: у нас есть ${ruN(total, 'robot')}. На каждую из ${planets} планет TRAPPIST-1 улетает по ${ruN(each, 'robot')}.`,
      en: `Imagine we have ${enN(total, 'robot')}. ${enN(each, 'robot')} fly to each of the ${planets} planets of TRAPPIST-1.`,
    },
    prompt: { ru: 'Сколько роботов останется дома?', en: 'How many robots stay at home?' },
    data: [planetRow],
    unit: answerUnit('robot'),
    calc: [total, MINUS, planets, TIMES, each],
    say: { ru: 'Сначала посчитаем улетевших, потом оставшихся.', en: 'First count the ones that left, then the ones that stay.' },
  });
}

// A radio message flies as fast as light: there, and the answer back.
function replyAge(system, years, note) {
  const age = rand(6, 11);
  return see(system, {
    story: {
      ru: `Тебе ${ruN(age, 'year')}, и ты шлёшь привет ${note.ru}. Сигнал летит туда ${ruN(years, 'year')} и столько же обратно.`,
      en: `You are ${age} and say hello to ${note.en}. The signal takes ${enN(years, 'year')} there and the same back.`,
    },
    prompt: { ru: 'Сколько лет тебе будет, когда придёт ответ?', en: 'How old will you be when the answer comes?' },
    data: [lightRow(years)],
    unit: answerUnit('year'),
    calc: [age, PLUS, years, TIMES, 2],
    say: { ru: 'Сначала путь туда и обратно, потом прибавим твои годы.', en: 'First the trip there and back, then add your age.' },
  });
}

function signalBack(system) {
  const { name, lightYears } = SYSTEMS[system];
  return see(system, {
    story: {
      ru: `Радиосигнал летит так же быстро, как свет. До ${name.ru} ему нужно около ${lightYears} лет.`,
      en: `A radio signal is as fast as light. It needs about ${lightYears} years to reach ${name.en}.`,
    },
    prompt: { ru: 'Сколько лет он будет лететь туда и обратно?', en: 'How many years will it take there and back?' },
    data: [lightRow(lightYears)],
    unit: answerUnit('year'),
    calc: [lightYears, TIMES, 2],
    say: { ru: 'Туда и обратно — это два одинаковых пути.', en: 'There and back is the same way twice.' },
  });
}

function proximaLaps() {
  const { yearDays } = SYSTEMS.proxima;
  const count = rand(2, 9);
  const total = yearDays * count;
  return see('proxima', {
    story: {
      ru: `Планета у Проксимы Центавра облетает свою звезду за ${ruN(yearDays, 'day')}. Прошло ${ruN(total, 'day')}.`,
      en: `A planet of Proxima Centauri goes round it in ${enN(yearDays, 'day')}. ${enN(total, 'day')} have passed.`,
    },
    prompt: { ru: 'Сколько кругов сделала планета?', en: 'How many laps has the planet made?' },
    data: [dayRow('Один круг', 'One lap', yearDays)],
    unit: answerUnit('lap'),
    calc: [total, DIVIDE, yearDays],
    say: { ru: 'Узнаем, сколько кругов помещается в эти дни.', en: 'See how many laps fit into those days.' },
  });
}

function marsAgainstKepler16() {
  const { yearDays, name } = SYSTEMS.kepler16;
  return see('kepler16', {
    prompt: {
      ru: `На сколько дней год на Марсе длиннее, чем год на ${name.ru}?`,
      en: `How many days longer is a year on Mars than a year on ${name.en}?`,
    },
    data: [dayRow('Год на Марсе', 'Year on Mars', MARS_YEAR), dayRow(`Год на ${name.ru}`, `Year on ${name.en}`, yearDays)],
    unit: answerUnit('day'),
    calc: [MARS_YEAR, MINUS, yearDays],
    say: { ru: 'Из длинного года вычитаем короткий.', en: 'Take the short year away from the long one.' },
  });
}

function twoSunsets() {
  const { suns, name } = SYSTEMS.kepler16;
  const evenings = rand(3, 30);
  return see('kepler16', {
    story: {
      ru: `У планеты ${name.ru} ${ruN(suns, 'sun')}. Представь: каждый вечер они садятся по очереди.`,
      en: `${name.en} has ${enN(suns, 'sun')}. Imagine they set one after the other every evening.`,
    },
    prompt: {
      ru: `Сколько закатов ты увидишь за ${ruN(evenings, 'evening')}?`,
      en: `How many sunsets will you see in ${enN(evenings, 'evening')}?`,
    },
    data: [row({ ru: 'Солнц на небе', en: 'Suns in the sky' }, suns, NO_UNIT)],
    unit: answerUnit('sunset'),
    calc: [evenings, TIMES, suns],
    say: { ru: 'Каждый вечер бывает два заката: умножаем.', en: 'There are two sunsets each evening: multiply.' },
  });
}

const { yearHours, name: cancri } = SYSTEMS.cancri55e;
const hourRow = row({ ru: `Год на ${cancri.ru}`, en: `Year on ${cancri.en}` }, yearHours, countUnit(yearHours, 'hour'));
const LAVA = { ru: `${cancri.ru} — раскалённая планета, где, возможно, есть океан лавы.`, en: `${cancri.en} is a red-hot planet that may have a lava ocean.` };

function lavaHours() {
  const count = rand(2, 9);
  return see('cancri55e', {
    story: LAVA,
    prompt: {
      ru: `Год там длится ${ruN(yearHours, 'hour')}, так сколько часов в ${count} таких годах?`,
      en: `A year there lasts ${enN(yearHours, 'hour')}, so how many hours are in ${count} such years?`,
    },
    data: [hourRow],
    unit: answerUnit('hour'),
    calc: [yearHours, TIMES, count],
    say: { ru: `Берём ${yearHours} часов ${ruN(count, 'time')}.`, en: `Take ${yearHours} hours ${enN(count, 'time')}.` },
  });
}

function lavaDayLeft() {
  return see('cancri55e', {
    story: { ru: `${LAVA.ru} В наших сутках ${DAY_HOURS} часа.`, en: `${LAVA.en} Our day has ${DAY_HOURS} hours.` },
    prompt: { ru: 'На сколько часов тамошний год короче наших суток?', en: 'How many hours shorter than our day is a year there?' },
    data: [hourRow],
    unit: answerUnit('hour'),
    calc: [DAY_HOURS, MINUS, yearHours],
    say: { ru: 'Из наших суток вычитаем тамошний год.', en: 'Take their year away from our day.' },
  });
}

function lavaYears() {
  const days = rand(1, 3) * 3;
  return see('cancri55e', {
    story: {
      ru: `Год на ${cancri.ru} длится всего ${ruN(yearHours, 'hour')}. В наших сутках ${DAY_HOURS} часа.`,
      en: `A year on ${cancri.en} lasts only ${enN(yearHours, 'hour')}. Our day has ${DAY_HOURS} hours.`,
    },
    prompt: {
      ru: `Сколько тамошних лет пройдёт за ${ruN(days, 'day')} на Земле?`,
      en: `How many of their years pass in ${enN(days, 'day')} on Earth?`,
    },
    data: [hourRow],
    unit: answerUnit('year'),
    calc: [days, TIMES, DAY_HOURS, DIVIDE, yearHours],
    say: { ru: 'Сначала переведём дни в часы, потом разделим на год.', en: 'First turn the days into hours, then divide by their year.' },
  });
}

function caves() {
  const count = rand(3, 9);
  const each = rand(5, 20);
  const swam = rand(0, 1) ? rand(3, 12) : 0;
  const story = {
    ru: `Представь: в океане на K2-18b есть ${ruN(count, 'cave')}, и в каждой по ${ruN(each, 'creature')}.`,
    en: `Imagine ${enN(count, 'cave')} in an ocean on K2-18b, with ${enN(each, 'creature')} in each.`,
  };
  const left = {
    story: { ru: `${story.ru} Потом ${swam} из них уплыли.`, en: `${story.en} Then ${swam} of them swam away.` },
    prompt: { ru: 'Сколько существ осталось в пещерах?', en: 'How many creatures are left in the caves?' },
    calc: [count, TIMES, each, MINUS, swam],
    say: { ru: 'Сначала посчитаем всех, потом вычтем уплывших.', en: 'First count them all, then take away the ones that left.' },
  };
  const all = {
    story,
    prompt: { ru: 'Сколько всего существ в пещерах?', en: 'How many creatures are in the caves altogether?' },
    calc: [count, TIMES, each],
    say: { ru: `В каждой пещере по ${each}: умножаем.`, en: `${each} in every cave: multiply.` },
  };
  return see('k218b', { unit: answerUnit('creature'), ...(swam ? left : all) });
}

function windFar() {
  const { windKmMin, name } = SYSTEMS.hd189733b;
  const minutes = rand(2, 7);
  return see('hd189733b', {
    story: {
      ru: `На планете ${name.ru} ветер пролетает около ${windKmMin} км за минуту.`,
      en: `On ${name.en} the wind covers about ${windKmMin} km in a minute.`,
    },
    prompt: {
      ru: `Сколько км он пролетит за ${ruN(minutes, 'minuteFor')}?`,
      en: `How many km will it cover in ${enN(minutes, 'minute')}?`,
    },
    data: [row({ ru: 'Ветер', en: 'Wind' }, windKmMin, UNITS.kmMinute)],
    unit: UNITS.km,
    calc: [windKmMin, TIMES, minutes],
    say: { ru: 'Путь за минуту берём столько раз, сколько минут.', en: 'Take one minute’s way as many times as there are minutes.' },
  });
}

function windTime() {
  const { windKmMin, name } = SYSTEMS.hd189733b;
  const km = windKmMin * rand(2, 7);
  return see('hd189733b', {
    story: {
      ru: `Представь: ветер на ${name.ru} несёт воздушный шар со скоростью ${windKmMin} км в минуту.`,
      en: `Imagine the wind on ${name.en} carrying a balloon ${windKmMin} km a minute.`,
    },
    prompt: { ru: `За сколько минут шар пролетит ${km} км?`, en: `How many minutes will it take to fly ${km} km?` },
    data: [row({ ru: 'Ветер', en: 'Wind' }, windKmMin, UNITS.kmMinute)],
    unit: answerUnit('minute'),
    calc: [km, DIVIDE, windKmMin],
    say: { ru: 'Весь путь делим на путь за одну минуту.', en: 'Divide the whole way by one minute’s way.' },
  });
}

function windAndCar() {
  const { windKmMin, name } = SYSTEMS.hd189733b;
  const car = rand(1, 3);
  return see('hd189733b', {
    story: {
      ru: `Машина едет ${car} км в минуту. Ветер на ${name.ru} — ${windKmMin} км в минуту.`,
      en: `A car drives ${car} km a minute. The wind on ${name.en} goes ${windKmMin} km a minute.`,
    },
    prompt: { ru: 'На сколько км в минуту ветер быстрее машины?', en: 'How many km a minute faster than the car is the wind?' },
    data: [
      row({ ru: 'Ветер', en: 'Wind' }, windKmMin, UNITS.kmMinute),
      row({ ru: 'Машина', en: 'Car' }, car, UNITS.kmMinute),
    ],
    unit: UNITS.kmMinute,
    calc: [windKmMin, MINUS, car],
    say: { ru: 'Из скорости ветра вычитаем скорость машины.', en: 'Take the car’s speed away from the wind’s speed.' },
  });
}

export const EXOPLANETS = {
  trappist1: [
    robotsEach, robotsEach, robotsShare, robotsStay,
    () => replyAge('trappist1', trappistYears, { ru: 'звезде TRAPPIST-1', en: 'the star TRAPPIST-1' }),
  ],
  proxima: [
    () => replyAge('proxima', PROXIMA_YEARS, { ru: 'Проксиме Центавра', en: 'Proxima Centauri' }),
    () => yearsOf('proxima', 9, { ru: 'Планета у Проксимы Центавра', en: 'A planet of Proxima Centauri' }),
    proximaLaps,
  ],
  kepler16: [
    () => againstEarth('kepler16'),
    () => yearsOf('kepler16', 4),
    marsAgainstKepler16,
    twoSunsets,
  ],
  cancri55e: [lavaHours, lavaDayLeft, lavaYears],
  k218b: [caves, caves, () => signalBack('k218b'), () => yearsOf('k218b', 9)],
  kepler186f: [
    () => againstEarth('kepler186f'),
    () => againstEarth('kepler186f', 2),
    () => yearsOf('kepler186f', 7),
  ],
  hd189733b: [windFar, windTime, windAndCar],
};
