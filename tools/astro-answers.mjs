// The second opinion for test-astro.mjs: works each astronomy answer out from the English question,
// the numbers it tells and data.js, without looking at the problem's own calculation.
import { BODIES as B, SYSTEMS as S } from '../core/topics/astro/data.js';

// 'the Sun', 'Mercurys', 'Marses' -> body id.
function body(name) {
  const bare = name.replace(/^the /, '');
  const id = Object.keys(B).find((key) => [B[key].name.en, `${B[key].name.en}s`, `${B[key].name.en}es`].includes(bare));
  if (!id) throw new Error(`unknown body ${name}`);
  return id;
}

const of = (field) => (name) => B[body(name)][field];
const width = of('diameterK');
const far = of('distanceM');
const days = of('yearDays');
const minutes = of('lightMinutes');

// 'on Mercury by day', 'on the Moon by night', 'in the clouds of Neptune', 'on Venus'.
function temp(place) {
  const [, name, part] = /^(?:on|in the clouds of) (.+?)(?: by (day|night))?$/i.exec(place);
  return B[body(name)][part ? `${part}C` : 'tempC'];
}

// The numbers a story or question tells, in order.
const told = (text) => (text.match(/(?<![A-Za-z\d-])\d+(?![\d-]*[a-z]\b)/g) ?? []).map(Number);
const speed = (p) => Number(/(\d+) million km a day/.exec(p.story.en)[1]);
const grab = (p, pattern) => Number(pattern.exec(p.story.en)[1]);
const name = (p, pattern) => pattern.exec(p.story.en)[1];

// [question pattern, answer(match, problem)]
const RULES = [
  // Sizes
  [/^How many thousand km wider is (.+) than (.+)\?$/, ([, a, b]) => width(a) - width(b)],
  [/^How many (\w+) fit in a row across (.+)\?$/, ([, small, big]) => width(big) / width(small)],
  [/^How wide is the row of (.+), (.+) and (.+)\?$/, ([, a, b, c]) => width(a) + width(b) + width(c)],
  [/^How wide is the row\?$/, (m, p) => {
    const [, count, planet] = /Imagine (\d+) (\w+) in a row/.exec(p.story.en);
    return count * width(planet);
  }],
  [/^How many thousand km wider than the row is (.+)\?$/, ([, big], p) => {
    const [, count, small] = /A row of (\d+) (\w+)/.exec(p.story.en);
    return width(big) - count * width(small);
  }],
  [/of the Sun are still not covered\?$/, (m, p) => B.sun.diameterK - told(p.story.en)[0] * B.jupiter.diameterK],
  // Distances
  [/farther from the Sun is (.+) than (.+)\?$/, ([, a, b]) => far(a) - far(b)],
  [/to fly from the Sun to (.+)\?$/, ([, a], p) => far(a) / speed(p)],
  [/^How many million km will it fly in (\d+) days?\?$/, ([, n], p) => speed(p) * n],
  [/are left after (\d+) days?\?$/, ([, n], p) => far(name(p, /from the Sun to (\w+),/)) - speed(p) * n],
  [/has it flown\?$/, (m, p) => far(name(p, /from the Sun to (\w+)\./)) / 2],
  [/^How many million km will it fly\?$/, (m, p) => 2 * far(name(p, /from the Sun to (\w+) and back/))],
  // Gravity
  [/^You jump (\d+) cm on Earth, .* on (the Moon|Mars)\?$/, ([, cm, where]) => cm * B[body(where)].jumpTimes],
  [/^An astronaut jumped (\d+) cm on the Moon/, ([, cm]) => cm / B.moon.jumpTimes],
  [/higher does your (\d+) cm jump get on the Moon\?$/, ([, cm]) => cm * B.moon.jumpTimes - cm],
  [/higher is the Moon jump than the Mars jump\?$/, (m, p) => told(p.story.en)[0] * (B.moon.jumpTimes - B.mars.jumpTimes)],
  [/ (\d+) kg on Earth, so what will the scales show on the Moon\?$/, ([, kg]) => kg / B.moon.jumpTimes],
  [/^The Moon scales showed (\d+) kg/, ([, kg]) => kg * B.moon.jumpTimes],
  // Years
  [/^How many Earth days have passed\?$/, (m, p) => days(name(p, /^(\w+) has gone/)) * grab(p, /(\d+) times/)],
  [/^How many days longer is a year on (\w+) than on (\w+)\?$/, ([, a, b]) => days(a) - days(b)],
  [/left in that year\?$/, (m, p) => days(name(p, /year on (\w+) began/)) - grab(p, /began (\d+) days?/)],
  [/^How many times has (\w+) gone round/, ([, a], p) => told(p.story.en)[0] / days(a)],
  [/^How many days longer are (\d+) years on (\w+) than one year on (\w+)\?$/, ([, n, a, b]) => n * days(a) - days(b)],
  [/^How many days longer is one year on (\w+) than (\d+) years on (\w+)\?$/, ([, a, n, b]) => days(a) - n * days(b)],
  [/^How many Earth years have passed\?$/, (m, p) => B[body(name(p, /^(\w+) has gone/))].yearEarthYears * grab(p, /(\d+) times/)],
  [/when the trip ends\?$/, (m, p) => grab(p, /You are (\d+)/) + B[body(name(p, /(\w+) starts a new trip/))].yearEarthYears],
  // Light
  [/does sunlight take to (\w+) than to (\w+)\?$/, ([, a, b]) => minutes(a) - minutes(b)],
  [/the whole trip take\?$/, (m, p) => 2 * minutes(name(p, /mirror next to (\w+)\./))],
  [/^That is (\d+) hours? and how many minutes\?$/, ([, h], p) => minutes(name(p, /to reach (\w+)\./)) - h * 60],
  [/^How many minutes is that altogether\?$/, (m, p) => minutes(name(p, /to reach (\w+)\./))],
  [/^How many more minutes must it fly\?$/, (m, p) => minutes(name(p, /for (\w+) \d+/)) - grab(p, /(\d+) minutes? ago/)],
  [/^How many trips to (\w+) fit into one light trip to (\w+)\?$/, ([, a, b]) => minutes(b) / minutes(a)],
  // Temperatures
  [/^How many degrees (?:hotter|warmer) is it (on .+?|in the clouds of \w+) than (on .+|in the clouds of \w+)\?$/, ([, a, b]) => temp(a) - temp(b)],
  [/^How many degrees colder is it (on .+?|in the clouds of \w+) than (on .+|in the clouds of \w+)\?$/, ([, a, b]) => temp(b) - temp(a)],
  [/warmer is the day than the night\?$/, (m, p) => {
    const where = B[body(name(p, /^On (the Moon|\w+) it is/))];
    return where.dayC - where.nightC;
  }],
  [/hotter than (?:boiling water|this oven) is Venus\?$/, (m, p) => B.venus.tempC - told(p.story.en)[0]],
  [/^How many degrees colder than the freezer is it (.+)\?$/, ([, place], p) => -told(p.story.en)[0] - temp(place)],
  // Other worlds
  [/^How many robots do we need altogether\?$/, (m, p) => S.trappist1.planets * grab(p, /send (\d+) robots/)],
  [/^How many robots go to each planet\?$/, (m, p) => grab(p, /we have (\d+) robots?/) / S.trappist1.planets],
  [/^How many robots stay at home\?$/, (m, p) => grab(p, /we have (\d+) robots?/) - S.trappist1.planets * grab(p, /\. (\d+) robots? fly/)],
  [/when the answer comes\?$/, (m, p) => {
    const years = p.story.en.includes('TRAPPIST') ? S.trappist1.lightYears : Math.floor(S.proxima.lightYears);
    return grab(p, /You are (\d+)/) + 2 * years;
  }],
  [/take there and back\?$/, () => 2 * S.k218b.lightYears],
  [/^How many Earth days will (\d+) laps? take\?$/, ([, n], p) => n * yearDaysOf(p.scene.system)],
  [/^How many laps has the planet made\?$/, (m, p) => grab(p, /(\d+) days have passed/) / S.proxima.yearDays],
  [/^How many days longer is an Earth year than a year on/, (m, p) => B.earth.yearDays - yearDaysOf(p.scene.system)],
  [/^How many days longer is an Earth year than (\d+) years on/, ([, n], p) => B.earth.yearDays - n * yearDaysOf(p.scene.system)],
  [/^How many days longer is a year on Mars than a year on Kepler/, () => B.mars.yearDays - S.kepler16.yearDays],
  [/^How many sunsets will you see in (\d+) evenings?\?$/, ([, n]) => n * S.kepler16.suns],
  [/so how many hours are in (\d+) such years\?$/, ([, n]) => n * S.cancri55e.yearHours],
  [/shorter than our day is a year there\?$/, () => 24 - S.cancri55e.yearHours],
  [/of their years pass in (\d+) days? on Earth\?$/, ([, n]) => (n * 24) / S.cancri55e.yearHours],
  [/^How many creatures are in the caves altogether\?$/, (m, p) => grab(p, /Imagine (\d+) caves/) * grab(p, /with (\d+) creatures/)],
  [/^How many creatures are left in the caves\?$/, (m, p) => grab(p, /Imagine (\d+) caves/) * grab(p, /with (\d+) creatures/) - grab(p, /Then (\d+) of them/)],
  [/^How many km will it cover in (\d+) minutes?\?$/, ([, n]) => n * S.hd189733b.windKmMin],
  [/^How many minutes will it take to fly (\d+) km\?$/, ([, km]) => km / S.hd189733b.windKmMin],
  [/faster than the car is the wind\?$/, (m, p) => S.hd189733b.windKmMin - grab(p, /car drives (\d+) km/)],
  [/^How many rogue planets were found altogether\?$/, (m, p) => grab(p, /Imagine (\d+) rogue/) * grab(p, /each of (\d+) patches/)],
  [/still waiting for a name\?$/, (m, p) => grab(p, /list of (\d+)/) - grab(p, /\. (\d+) of them/)],
  [/^How many metres wide is the model Betelgeuse/, (m, p) => (grab(p, /ball (\d+) cm/) * S.betelgeuse.sunWidths) / 100],
  [/^How many Suns are left to draw\?$/, (m, p) => S.betelgeuse.sunWidths - grab(p, /have drawn (\d+)/)],
  [/from its middle to its edge\?$/, () => S.betelgeuse.sunWidths / 2],
  [/^How many planets did the telescope find\?$/, (m, p) => grab(p, /checked (\d+) stars/) * grab(p, /found (\d+) planets?/)],
  [/^How many planets are not red-hot\?$/, (m, p) => grab(p, /checked (\d+) stars/) * grab(p, /found (\d+) planets?/) - grab(p, /planets, (\d+) are/)],
  [/^How many stars did the telescope check\?$/, (m, p) => grab(p, /found (\d+) planets/) / grab(p, /star has (\d+)/)],
  [/bigger is the largest guess/, () => S.milkyway.starsBillionsMax - S.milkyway.starsBillionsMin],
  [/^How many creatures live there altogether\?$/, (m, p) => grab(p, /(\d+) fish/) + grab(p, /(\d+) jellyfish/) + grab(p, /(\d+) crabs?/)],
  [/^How many more fish than crabs/, (m, p) => grab(p, /(\d+) fish/) - grab(p, /(\d+) crabs?/)],
  [/^How many legs do all the crabs have\?$/, (m, p) => grab(p, /(\d+) crabs? crawl/) * grab(p, /with (\d+) legs/)],
];

function yearDaysOf(system) {
  return S[system].yearDays;
}

/** The answers of every rule that reads this question (a sound question has exactly one). */
export function expectedAnswers(problem) {
  return RULES.flatMap(([pattern, answer]) => {
    const match = pattern.exec(problem.prompt.en);
    return match ? [answer(match, problem)] : [];
  });
}

// Fact rows that name a body: [label pattern, the data.js number it must show, the row's unit].
const ROWS = [
  [/^(Sun|Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune)$/, (a) => width(a)],
  [/^Sun to (\w+)$/, (a) => far(a)],
  [/^Year on (Mercury|Venus|Earth|Mars)$/, (a) => days(a)],
  [/^Year on (Jupiter|Saturn|Uranus|Neptune)$/, (a) => B[body(a)].yearEarthYears],
  [/^Light to (\w+)$/, (a) => minutes(a)],
  [/^(On .+|In the clouds of \w+)$/, (a) => temp(a), '°C'],
];

/** Fact rows whose number is not the one in data.js. */
export function wrongRows(problem) {
  return (problem.data ?? []).filter((row) => ROWS.some(([pattern, value, unit]) => {
    const match = (!unit || row.unit.en === unit) && pattern.exec(row.label.en);
    return match && Number(row.value.replace('−', '-')) !== value(match[1]);
  }));
}
