// Checks the astronomy facts and topics: node tools/test-astro.mjs (no dependencies).
// Every answer is worked out twice more: from the question itself plus data.js (astro-answers.mjs),
// and by evaluating the solved line. Add --samples to print one problem of each kind.
import { BODIES, SYSTEMS } from '../core/topics/astro/data.js';
import { ASTRO_GROUP, ASTRO_TOPICS } from '../core/topics/astro/index.js';
import { expectedAnswers, wrongRows } from './astro-answers.mjs';

const RUNS = 3000;
const MIN_VARIETY = 25;
const MAX_ANSWER = 1500;
const BODY_IDS = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const SYSTEM_IDS = [
  'trappist1', 'proxima', 'kepler16', 'cancri55e', 'k218b', 'kepler186f', 'hd189733b', 'rogue',
  'betelgeuse', 'milkyway', 'alienocean',
];
const TOPIC_IDS = ['sizes', 'distances', 'gravity', 'years', 'light', 'temps', 'systems', 'mix'].map((id) => `astro-${id}`);
const ACTIONS = ['jump', 'weigh', 'thermometer'];
const ON_SCALES = ['astronaut', 'backpack', 'dog', 'stone'];
// Latin text a Russian line may hold: the catalogue names of far planets, and °C.
const CATALOGUE = /TRAPPIST-1|Kepler-\d+[a-z]|K2-18b|HD 189733b|55 Рака e|°C/g;
// Number + noun as Russian counts them: [1, 2–4, 5+].
const RU_NOUNS = [
  ['день', 'дня', 'дней'], ['год', 'года', 'лет'], ['час', 'часа', 'часов'], ['раз', 'раза', 'раз'],
  ['минута', 'минуты', 'минут'], ['минуту', 'минуты', 'минут'], ['градус', 'градуса', 'градусов'],
  ['робот', 'робота', 'роботов'], ['планета', 'планеты', 'планет'], ['пещера', 'пещеры', 'пещер'],
  ['существо', 'существа', 'существ'], ['краб', 'краба', 'крабов'], ['круг', 'круга', 'кругов'],
  ['вечер', 'вечера', 'вечеров'], ['солнце', 'солнца', 'солнц'], ['Солнце', 'Солнца', 'Солнц'],
  ['закат', 'заката', 'закатов'], ['звезда', 'звезды', 'звёзд'], ['рыбка', 'рыбки', 'рыбок'], ['нога', 'ноги', 'ног'],
];
// Prepositional and similar forms that follow other rules.
const OTHER_CASE = /(?:при|в|из|на) \d+ (?:градус|год|участк)/;

const failures = new Map();
function check(ok, message, context) {
  if (!ok && !failures.has(message) && failures.size < 30) failures.set(message, JSON.stringify(context));
}

const bilingual = (value) => typeof value?.ru === 'string' && typeof value?.en === 'string';
const filled = (value) => bilingual(value) && value.ru.trim() !== '' && value.en.trim() !== '';
const sentences = (text) => (text.match(/[.!?](?=\s|$)/g) ?? []).length;

function checkData() {
  check(Object.keys(BODIES).sort().join() === [...BODY_IDS].sort().join(), 'BODIES ids differ', Object.keys(BODIES));
  check(Object.keys(SYSTEMS).sort().join() === [...SYSTEM_IDS].sort().join(), 'SYSTEMS ids differ', Object.keys(SYSTEMS));
  for (const [id, item] of [...Object.entries(BODIES), ...Object.entries(SYSTEMS)]) {
    check(filled(item.name) && filled(item.fact), `${id}: name or fact missing`, item);
    check(sentences(item.fact.en) === 1 && sentences(item.fact.ru) === 1, `${id}: fact is not one sentence`, item.fact);
  }
  const planets = BODY_IDS.filter((id) => id !== 'sun' && id !== 'moon');
  for (const field of ['diameterK', 'distanceM', 'yearDays', 'lightMinutes']) {
    for (const id of planets) check(Number.isInteger(BODIES[id][field]), `${id}.${field} missing`, BODIES[id]);
  }
  for (const id of planets) {
    // Sunlight covers about 18 million km a minute.
    const minutes = BODIES[id].distanceM / 17.99;
    check(Math.abs(minutes - BODIES[id].lightMinutes) <= 1, `${id}: light minutes do not fit the distance`, minutes);
  }
}

// Evaluates a line such as '687 − 225 × 3' on its own: × and : first, whole and never negative.
function evaluate(text) {
  const parts = text.split(' ');
  const terms = [Number(parts[0])];
  const signs = [];
  for (let i = 1; i < parts.length; i += 2) {
    const value = Number(parts[i + 1]);
    if (parts[i] === '×') terms[terms.length - 1] *= value;
    else if (parts[i] === ':') terms[terms.length - 1] /= value;
    else {
      signs.push(parts[i]);
      terms.push(value);
    }
    if (!Number.isInteger(terms.at(-1))) return null;
  }
  let total = terms[0];
  for (let i = 0; i < signs.length; i += 1) {
    total += signs[i] === '+' ? terms[i + 1] : -terms[i + 1];
    if (total < 0 || !['+', '−'].includes(signs[i])) return null;
  }
  return total;
}

const lineOf = (tokens) => tokens.map((token) => token.text).join(' ');

function checkSteps(p) {
  const { steps } = p;
  check(steps.length >= 2 && steps.length <= 4, 'steps must be 2 to 4', p.full);
  const [calc] = p.full.split(' = ');
  check(lineOf(steps[0].tokens) === `${calc} = ?`, 'first step is not the calculation with ?', p);
  check(lineOf(steps.at(-1).tokens).endsWith(`= ${p.answer.value}`), 'last step does not end on the answer', p);
  for (const step of steps) {
    const ids = step.tokens.map((token) => token.id);
    check(new Set(ids).size === ids.length, 'token ids repeat in a step', step);
    check(filled(step.say), 'step without a sentence', step);
    check((step.focus ?? []).every((id) => ids.includes(id)), 'focus on a missing token', step);
    const [left, right] = lineOf(step.tokens).split(' = ');
    check(evaluate(left) === p.answer.value, 'a step changes the value', step);
    check(right === '?' || Number(right) === p.answer.value, 'a step shows a wrong answer', step);
  }
}

function checkScene(p) {
  const { scene } = p;
  const keys = Object.keys(scene).sort().join();
  const bodies = (list) => list.length > 0 && new Set(list).size === list.length && list.every((id) => id in BODIES);
  const shapes = {
    lineup: () => keys === 'bodies,kind' && bodies(scene.bodies),
    orbits: () => keys === 'bodies,kind' && bodies(scene.bodies),
    light: () => keys === 'kind,to' && scene.to in BODIES,
    year: () => scene.body in BODIES && (keys === 'body,kind' || (keys === 'body,kind,laps' && scene.laps >= 1)),
    surface: () => scene.body in BODIES && ACTIONS.includes(scene.action) && (scene.action === 'weigh'
      ? keys === 'action,body,item,kind' && ON_SCALES.includes(scene.item)
      : keys === 'action,body,kind'),
    system: () => keys === 'kind,system' && scene.system in SYSTEMS,
  };
  check(shapes[scene.kind]?.() === true, 'bad scene', scene);
  // A lap count the world acts out must be one the child was told.
  if (scene.laps > 1) check(`${p.story.en} ${p.prompt.en}`.includes(String(scene.laps)), 'scene laps not told', p);
}

function checkRussian(text, p) {
  check(!/[A-Za-z]/.test(text.replace(CATALOGUE, '')), 'Latin letters in a Russian line', text);
  if (OTHER_CASE.test(text)) return;
  for (const [, digits, word] of text.matchAll(/(\d+) ([а-яёА-ЯЁ]+)/g)) {
    const forms = RU_NOUNS.filter((noun) => noun.includes(word));
    if (!forms.length) continue;
    const n = Number(digits);
    const last = n % 10;
    const teen = n % 100 >= 11 && n % 100 <= 14;
    let at = 2;
    if (!teen && last === 1) at = 0;
    else if (!teen && last >= 2 && last <= 4) at = 1;
    check(forms.some((noun) => noun[at] === word), `Russian agreement: "${digits} ${word}"`, p.prompt);
  }
}

function checkProblem(p) {
  check(filled(p.prompt) && sentences(p.prompt.en) === 1 && sentences(p.prompt.ru) === 1, 'prompt must be one sentence', p.prompt);
  check(p.story === null || (filled(p.story) && sentences(p.story.en) <= 2 && sentences(p.story.ru) <= 2), 'story over two sentences', p.story);
  check(p.data === null || p.data.length > 0, 'empty data list', p);
  for (const row of p.data ?? []) {
    check(filled(row.label) && typeof row.value === 'string' && bilingual(row.unit), 'bad data row', row);
  }
  check(p.unit === null || filled(p.unit), 'bad unit', p.unit);
  check(JSON.stringify(p.tokens) === '[{"id":"q","text":"?","role":"q"}]', 'tokens must be the ? box', p.tokens);
  check(p.viz?.type === 'none', 'viz must be none', p.viz);
  const { kind, value } = p.answer;
  check(kind === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_ANSWER, 'bad answer', p);
  const [calc, result] = p.full.split(' = ');
  check(evaluate(calc) === value && Number(result) === value, 'solved line does not give the answer', p.full);
  check(typeof p.text === 'string' && p.text.includes(p.prompt.en) && !p.text.includes(p.full), 'bad text', p.text);
  const spoken = [p.prompt, p.story, p.unit, ...(p.data ?? []).flatMap((row) => [row.label, row.unit]), ...p.steps.map((s) => s.say)];
  for (const line of spoken.filter(Boolean)) {
    check(!/undefined|NaN|\[object| {2}|null/.test(`${line.ru}|${line.en}`), 'broken string', line);
    checkRussian(line.ru, p);
  }
  // The unit after the solved line agrees with the answer.
  if (p.unit) checkRussian(`${value} ${p.solvedUnit.ru}`, p);
  // The jump and the scales scenes find the measured numbers by the world each row names.
  if (['jump', 'weigh'].includes(p.scene.action)) {
    const measured = (p.data ?? []).filter((row) => ['cm', 'kg'].includes(row.unit.en));
    check(measured.every((row) => row.body === 'earth' || row.body === p.scene.body), 'measured row names no world', measured);
  }
  checkSteps(p);
  checkScene(p);
}

function checkAnswers(p) {
  const found = expectedAnswers(p);
  check(found.length === 1, `question matches ${found.length} answer rules: ${p.prompt.en.replace(/\d+/g, '#')}`, p);
  check(found[0] === p.answer.value, `recomputed answer differs: ${p.prompt.en.replace(/\d+/g, '#')}`, p);
  check(wrongRows(p).length === 0, 'fact row differs from data.js', wrongRows(p));
}

const shapeOf = (p) => `${p.prompt.en} | ${p.story?.en ?? ''}`
  .replace(/\d+/g, '#')
  .replace(/Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune/g, 'P');

checkData();
check(ASTRO_GROUP.id === 'astro' && ASTRO_GROUP.sign === '★' && filled(ASTRO_GROUP.name), 'bad group', ASTRO_GROUP);
check(ASTRO_TOPICS.map((t) => t.id).join() === TOPIC_IDS.join(), 'topic ids differ', ASTRO_TOPICS.map((t) => t.id));

const samples = new Map();
const scenes = new Set();
// Per kind of question: has every one so far had its answer written in a fact row, free to copy?
const copyable = new Map();
for (const topic of ASTRO_TOPICS) {
  check(topic.group === 'astro' && topic.sign && filled(topic.name), 'bad topic', topic);
  const seen = new Set();
  for (let i = 0; i < RUNS; i += 1) {
    const p = topic.make();
    checkProblem(p);
    checkAnswers(p);
    seen.add(`${p.text}|${p.full}`);
    scenes.add(p.scene.system ?? p.scene.kind);
    if (!samples.has(shapeOf(p))) samples.set(shapeOf(p), p);
    const printed = (p.data ?? []).some((row) => Number(row.value) === p.answer.value);
    copyable.set(shapeOf(p), printed && (copyable.get(shapeOf(p)) ?? true));
  }
  check(seen.size >= MIN_VARIETY, `${topic.id}: only ${seen.size} different problems`, topic.id);
  console.log(`${topic.id}: ${seen.size} different problems`);
}
for (const id of [...SYSTEM_IDS, 'lineup', 'orbits', 'light', 'year', 'surface']) {
  check(scenes.has(id), `no problem ever shows ${id}`, id);
}
for (const [shape, always] of copyable) check(!always, `the answer is always a fact row: ${shape}`, shape);

if (process.argv.includes('--samples')) {
  for (const p of samples.values()) {
    console.log(`\n${p.full}  [${p.unit?.ru ?? ''}]\n  ${p.story?.ru ?? ''} ${p.prompt.ru}\n  ${p.story?.en ?? ''} ${p.prompt.en}`);
  }
}

if (failures.size) {
  console.error(`\n${failures.size} failures:`);
  for (const [message, context] of failures) console.error(`- ${message}\n    ${context}`);
  process.exit(1);
}
console.log('astronomy: all checks passed');
