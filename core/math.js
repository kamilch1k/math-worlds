const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const SOLVE = {
  '+': (a, b) => a + b,
  '−': (a, b) => a - b,
  '×': (a, b) => a * b,
  '÷': (a, b) => a / b,
};

// text is what the player sees; full is the solved line shown after two misses.
function problem(a, op, b) {
  const result = SOLVE[op](a, b);
  return { a, op, b, answer: result, text: `${a} ${op} ${b}`, full: `${a} ${op} ${b} = ${result}` };
}

function addWithin(max) {
  const a = rand(0, max);
  return problem(a, '+', rand(0, max - a));
}

function subWithin(max) {
  const a = rand(1, max);
  return problem(a, '−', rand(0, a));
}

// Sums that cross ten (8 + 5), the step after "within 10".
function addCrossTen() {
  const a = rand(2, 9);
  return problem(a, '+', rand(11 - a, 9));
}

function subCrossTen() {
  const a = rand(11, 18);
  return problem(a, '−', rand(a - 9, 9));
}

function missing() {
  const a = rand(1, 10);
  const b = rand(1, 10);
  return { ...problem(a, '+', b), answer: b, text: `${a} + ? = ${a + b}` };
}

function times() {
  return problem(rand(2, 9), '×', rand(2, 9));
}

function divide() {
  const b = rand(2, 9);
  return problem(b * rand(2, 9), '÷', b);
}

export const TOPICS = [
  { id: 'add10', sign: '+', name: { ru: 'Сложение до 10', en: 'Adding to 10' }, make: () => addWithin(10) },
  { id: 'sub10', sign: '−', name: { ru: 'Вычитание до 10', en: 'Taking away to 10' }, make: () => subWithin(10) },
  { id: 'add20', sign: '+', name: { ru: 'Сложение через 10', en: 'Adding past 10' }, make: addCrossTen },
  { id: 'sub20', sign: '−', name: { ru: 'Вычитание через 10', en: 'Taking away past 10' }, make: subCrossTen },
  { id: 'add100', sign: '+', name: { ru: 'Сложение до 100', en: 'Adding to 100' }, make: () => addWithin(100) },
  { id: 'sub100', sign: '−', name: { ru: 'Вычитание до 100', en: 'Taking away to 100' }, make: () => subWithin(100) },
  { id: 'missing', sign: '?', name: { ru: 'Найди число', en: 'Missing number' }, make: missing },
  { id: 'times', sign: '×', name: { ru: 'Таблица умножения', en: 'Times tables' }, make: times },
  { id: 'divide', sign: '÷', name: { ru: 'Деление', en: 'Dividing' }, make: divide },
  { id: 'mix', sign: '±', name: { ru: 'Всё вперемешку', en: 'Mixed' }, make: () => pick([addCrossTen, subCrossTen, times, divide])() },
];

export function topicById(id) {
  return TOPICS.find((topic) => topic.id === id) ?? TOPICS[0];
}

// Never gives the same example twice in a row.
export function makeProblem(topicId, previous) {
  const topic = topicById(topicId);
  let next;
  do {
    next = topic.make();
  } while (previous && next.text === previous.text);
  return next;
}
