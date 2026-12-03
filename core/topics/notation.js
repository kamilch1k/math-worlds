// Notation shared by the geometry and negative-number topics: letters such as P, S and x,
// signed numbers written with '−' (U+2212), and counted words ("3 шага", "3 steps").
import { MINUS, num, numberAnswer } from './kit.js';

export const WORDS = {
  step: { ru: ['шаг', 'шага', 'шагов'], en: ['step', 'steps'] },
  degree: { ru: ['градус', 'градуса', 'градусов'], en: ['degree', 'degrees'] },
  cell: { ru: ['клетка', 'клетки', 'клеток'], en: ['square', 'squares'] },
  // 'проходишь 1 клетку': the accusative differs from the nominative only for 1.
  cellTo: { ru: ['клетку', 'клетки', 'клеток'], en: ['square', 'squares'] },
};

// Russian picks one of three forms: 1 шаг, 2 шага, 5 шагов (and 11 шагов, 21 шаг).
function russianForm(n, [one, few, many]) {
  const ones = n % 10;
  const tens = n % 100;
  if (ones === 1 && tens !== 11) return one;
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return few;
  return many;
}

/** "5 клеток" / "5 squares". */
export const counted = (n, word) => ({
  ru: `${n} ${russianForm(n, word.ru)}`,
  en: `${n} ${n === 1 ? word.en[0] : word.en[1]}`,
});

/** A letter in a formula (P, S, x, y), drawn like the unknown x. */
export const letter = (id, text) => ({ id, text, role: 'x' });

export const signedText = (value) => (value < 0 ? `${MINUS}${-value}` : `${value}`);

/** A number token; a negative one after a sign goes in brackets: 5 − (−2). */
export const signedNum = (id, value, afterSign = false) => num(id, afterSign && value < 0
  ? `(${signedText(value)})`
  : signedText(value));

/** A number answer that may be negative: the keypad gets a '−' key for it. */
export const signedAnswer = (value) => ({ ...numberAnswer(value), signed: true });
