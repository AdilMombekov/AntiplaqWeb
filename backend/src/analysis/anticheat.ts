import * as xml2js from 'xml2js';
import JSZip from 'jszip';

export interface HomoglyphResult {
  count: number;
  words: string[];
}

export interface MicrospaceResult {
  count: number;
}

export interface WhiteCharResult {
  count: number;
}

export interface IntervalResult {
  count: number;
}

export interface FraudReport {
  letterSubstitution: number;   // Замена букв — гомоглифы
  intervals: number;            // Нестандартные интервалы
  microspaces: number;          // Невидимые нулевые символы
  whiteChars: number;           // Скрытый белый текст в DOCX
  smartMarks: number;           // Семантические парафразы
  isSuspicious: boolean;
}

const HIDDEN_CHARS = [
  '​', // Zero Width Space
  '‌', // Zero Width Non-Joiner
  '‍', // Zero Width Joiner
  '﻿', // BOM / Zero Width No-Break Space
  '⁠', // Word Joiner
  '᠎', // Mongolian Vowel Separator
  '­', // Soft Hyphen
];

// Non-breaking space counted separately — large count = suspicious
const NON_BREAKING_SPACE = ' ';

/**
 * Детектирует слова со смешением кириллицы и латиницы (гомоглиф-атака).
 * Например: слово "сontext" где 'с' — кириллическая.
 */
export function detectHomoglyphs(text: string): HomoglyphResult {
  const words = text.split(/\s+/);
  const suspicious: string[] = [];

  for (const word of words) {
    const clean = word.replace(/[^a-zA-ZЀ-ӿ]/g, '');
    if (clean.length === 0) continue;

    const hasCyrillic = /[Ѐ-ӿ]/.test(clean);
    const hasLatin    = /[a-zA-Z]/.test(clean);

    if (hasCyrillic && hasLatin) {
      suspicious.push(word);
    }
  }

  return { count: suspicious.length, words: suspicious.slice(0, 100) };
}

/**
 * Находит скрытые нулевые пробелы и нестандартные пробельные символы.
 */
export function detectMicrospaces(text: string): MicrospaceResult {
  let count = 0;

  for (const ch of HIDDEN_CHARS) {
    count += text.split(ch).length - 1;
  }

  // Большое количество неразрывных пробелов тоже подозрительно
  const nbspCount = text.split(NON_BREAKING_SPACE).length - 1;
  if (nbspCount > 10) {
    count += nbspCount;
  }

  return { count };
}

/**
 * Детектирует нестандартные интервалы между словами (2+ пробела подряд
 * не в начале строки, что типично для манипуляций со счётчиком слов).
 */
export function detectIntervals(text: string): IntervalResult {
  const matches = text.match(/(?<!\n) {2,}/g);
  return { count: matches ? matches.length : 0 };
}

/**
 * Парсит DOCX-буфер и ищет скрытый текст (цвет = белый или совпадает с фоном).
 * Возвращает количество найденных подозрительных run-элементов.
 */
export async function detectWhiteChars(docxBuffer: Buffer): Promise<WhiteCharResult> {
  try {
    const zip = await JSZip.loadAsync(docxBuffer);
    const docXml = await zip.file('word/document.xml')?.async('string');
    if (!docXml) return { count: 0 };

    const parsed = await xml2js.parseStringPromise(docXml, { explicitArray: true });
    const body = parsed?.['w:document']?.['w:body']?.[0];
    if (!body) return { count: 0 };

    let count = 0;
    const WHITE_VALUES = new Set(['FFFFFF', 'ffffff', 'white', 'auto']);

    function walkRuns(node: any): void {
      if (typeof node !== 'object' || node === null) return;

      // Check w:rPr > w:color w:val
      const rpr = node['w:rPr']?.[0];
      if (rpr) {
        const colorVal: string | undefined = rpr['w:color']?.[0]?.['$']?.['w:val'];
        if (colorVal && WHITE_VALUES.has(colorVal)) {
          count++;
        }
        // w:vanish — invisible text
        if (rpr['w:vanish'] !== undefined) {
          count++;
        }
      }

      for (const key of Object.keys(node)) {
        if (key === '$') continue;
        const child = node[key];
        if (Array.isArray(child)) {
          for (const item of child) {
            walkRuns(item);
          }
        }
      }
    }

    walkRuns(body);
    return { count };
  } catch {
    return { count: 0 };
  }
}

/**
 * SmartMarks — семантически похожие фрагменты (парафразы).
 * Упрощённая эвристика: считает фрагменты где shingling-сходство
 * от 0.45 до threshold точного совпадения (0.75).
 * Полноценная реализация — в Session 10 (интеграция с NLP).
 */
export function detectSmartMarks(
  paraphraseCount: number
): number {
  return paraphraseCount;
}

/**
 * Генерирует сводный fraud-отчёт для документа.
 */
export async function generateFraudSummary(
  text: string,
  docxBuffer?: Buffer,
  paraphraseCount = 0
): Promise<FraudReport> {
  const homoglyphs  = detectHomoglyphs(text);
  const microspaces = detectMicrospaces(text);
  const intervals   = detectIntervals(text);
  const whiteChars  = docxBuffer
    ? await detectWhiteChars(docxBuffer)
    : { count: 0 };
  const smartMarks = detectSmartMarks(paraphraseCount);

  const isSuspicious =
    homoglyphs.count > 0  ||
    microspaces.count > 5 ||
    whiteChars.count  > 0 ||
    smartMarks        > 3;

  return {
    letterSubstitution: homoglyphs.count,
    intervals: intervals.count,
    microspaces: microspaces.count,
    whiteChars: whiteChars.count,
    smartMarks,
    isSuspicious,
  };
}
