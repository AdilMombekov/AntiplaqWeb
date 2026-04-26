export interface ShinglePosition {
  startPos: number;  // индекс первого слова в массиве токенов
  endPos: number;    // индекс последнего слова (включительно)
  tokenCount: number;
}

export interface ShingleResult {
  hashes: Set<string>;
  // Для каждого хэша — позиция первого вхождения в документе
  positions: Map<string, ShinglePosition>;
}

/**
 * Токенизирует текст, возвращает массив слов (строчные, только буквы).
 */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s\n\r\t]+/)
    .map(w => w.replace(/[^a-zA-ZЀ-ӿ0-9]/g, ''))
    .filter(w => w.length > 1);
}

/**
 * Генерирует k-шинглы из массива токенов.
 * Возвращает Set хэшей и Map<hash → позиция первого вхождения>.
 *
 * k=5  — для KP1 (короткие фразы, стандарт StrikePlagiarism)
 * k=25 — для KP2 (длинные блоки, детекция крупного плагиата)
 */
export function generateShingles(tokens: string[], k: number): ShingleResult {
  const hashes = new Set<string>();
  const positions = new Map<string, ShinglePosition>();

  if (tokens.length < k) {
    return { hashes, positions };
  }

  for (let i = 0; i <= tokens.length - k; i++) {
    const shingle = tokens.slice(i, i + k).join(' ');

    if (!hashes.has(shingle)) {
      hashes.add(shingle);
      positions.set(shingle, {
        startPos: i,
        endPos: i + k - 1,
        tokenCount: k,
      });
    }
  }

  return { hashes, positions };
}

/**
 * Вычисляет Jaccard-сходство между двумя множествами шинглов.
 */
export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;

  let intersectionSize = 0;
  for (const item of a) {
    if (b.has(item)) intersectionSize++;
  }

  const unionSize = a.size + b.size - intersectionSize;
  return intersectionSize / unionSize;
}

/**
 * Находит позиции слов в документе, совпавших с шинглами источника.
 * Возвращает Set индексов слов (из tokens документа).
 */
export function findMatchedWordPositions(
  docTokens: string[],
  sourceHashes: Set<string>,
  k: number
): Set<number> {
  const matched = new Set<number>();

  for (let i = 0; i <= docTokens.length - k; i++) {
    const shingle = docTokens.slice(i, i + k).join(' ');
    if (sourceHashes.has(shingle)) {
      for (let j = i; j < i + k; j++) {
        matched.add(j);
      }
    }
  }

  return matched;
}

/**
 * Находит текстовые сегменты (char-диапазоны) совпавших фрагментов.
 * Используется для подсветки в отчёте.
 */
export interface MatchSegment {
  startWordIdx: number;
  endWordIdx: number;   // inclusive
  shingle: string;
}

export function findMatchSegments(
  docTokens: string[],
  sourceHashes: Set<string>,
  k: number
): MatchSegment[] {
  const segments: MatchSegment[] = [];
  let i = 0;

  while (i <= docTokens.length - k) {
    const shingle = docTokens.slice(i, i + k).join(' ');

    if (sourceHashes.has(shingle)) {
      // Расширяем совпадение пока следующий шингл тоже совпадает
      let j = i + 1;
      while (j <= docTokens.length - k) {
        const next = docTokens.slice(j, j + k).join(' ');
        if (sourceHashes.has(next)) {
          j++;
        } else {
          break;
        }
      }

      segments.push({
        startWordIdx: i,
        endWordIdx: j + k - 2,
        shingle,
      });

      i = j + k - 1;
    } else {
      i++;
    }
  }

  return segments;
}
