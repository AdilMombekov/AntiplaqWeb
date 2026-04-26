export interface ScoreInput {
  matchedWords: number;   // слова найденные в источниках (кроме НПА)
  quotedWords: number;    // слова в кавычках
  legalWords: number;     // слова совпавшие только с НПА базой
  totalWords: number;     // всего слов в документе
}

export interface Scores {
  kp1: number;   // Коэффициент Подобия 1
  ku: number;    // Коэффициент Уникальности
  kts: number;   // Коэффициент Цитирования (КЦ)
  ksts: number;  // Коэффициент Совпадений с Законодательством (КСЦ)
  wordCount: number;
  charCount: number;
}

/**
 * Вычисляет все коэффициенты по стандарту StrikePlagiarism.
 * KU = max(0, 100 - KP1 - KЦ - KСЦ)
 */
export function computeScores(
  input: ScoreInput,
  wordCount: number,
  charCount: number
): Scores {
  const { matchedWords, quotedWords, legalWords, totalWords } = input;

  if (totalWords === 0) {
    return { kp1: 0, ku: 100, kts: 0, ksts: 0, wordCount, charCount };
  }

  const kp1  = parseFloat(((matchedWords / totalWords) * 100).toFixed(2));
  const kts  = parseFloat(((quotedWords  / totalWords) * 100).toFixed(2));
  const ksts = parseFloat(((legalWords   / totalWords) * 100).toFixed(2));
  const ku   = parseFloat(Math.max(0, 100 - kp1 - kts - ksts).toFixed(2));

  return { kp1, ku, kts, ksts, wordCount, charCount };
}

/**
 * Токенизация с учётом русского и казахского языков.
 * Считает только токены содержащие буквы.
 */
export function countWords(text: string): number {
  return text
    .trim()
    .split(/[\s\n\r\t]+/)
    .filter(w => /[a-zA-ZЀ-ӿ]/.test(w))
    .length;
}

/**
 * Считает слова в кавычках для коэффициента цитирования (КЦ).
 * Поддерживает: "...", «...», „..."
 */
export function countQuotedWords(text: string): number {
  const patterns = [
    /"([^"]{1,500})"/g,
    /«([^»]{1,500})»/g,
    /„([^"]{1,500})"/g,
  ];

  const quoted: string[] = [];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      quoted.push(match[1]);
    }
  }

  return quoted
    .join(' ')
    .split(/\s+/)
    .filter(w => /[a-zA-ZЀ-ӿ]/.test(w))
    .length;
}

/**
 * Считает совпавшие слова из источников (кроме НПА) на основе
 * множества позиций совпавших шинглов.
 */
export function countMatchedWords(
  matchedWordPositions: Set<number>
): number {
  return matchedWordPositions.size;
}
