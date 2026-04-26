import { computeScores, countWords, countQuotedWords } from '../backend/src/analysis/metrics';
import { detectHomoglyphs, detectMicrospaces, detectIntervals } from '../backend/src/analysis/anticheat';
import {
  tokenize,
  generateShingles,
  jaccardSimilarity,
  findMatchedWordPositions,
} from '../backend/src/analysis/shingling';

// ── metrics ──────────────────────────────────────────────────────────────────

describe('computeScores', () => {
  test('100 words, 20 matched → KP1 = 20.00', () => {
    const result = computeScores(
      { matchedWords: 20, quotedWords: 0, legalWords: 0, totalWords: 100 },
      100, 500
    );
    expect(result.kp1).toBe(20);
    expect(result.ku).toBe(80);
    expect(result.kts).toBe(0);
    expect(result.ksts).toBe(0);
  });

  test('KU never goes negative', () => {
    const result = computeScores(
      { matchedWords: 80, quotedWords: 30, legalWords: 0, totalWords: 100 },
      100, 500
    );
    expect(result.ku).toBeGreaterThanOrEqual(0);
  });

  test('empty document → KU = 100', () => {
    const result = computeScores(
      { matchedWords: 0, quotedWords: 0, legalWords: 0, totalWords: 0 },
      0, 0
    );
    expect(result.ku).toBe(100);
    expect(result.kp1).toBe(0);
  });

  test('KU = 100 - KP1 - KЦ - KСЦ', () => {
    const result = computeScores(
      { matchedWords: 10, quotedWords: 5, legalWords: 3, totalWords: 100 },
      100, 500
    );
    expect(result.ku).toBeCloseTo(100 - result.kp1 - result.kts - result.ksts, 2);
  });
});

describe('countWords', () => {
  test('counts Russian words correctly', () => {
    const text = 'Привет мир это тест проверки системы';
    expect(countWords(text)).toBe(6);
  });

  test('counts words with adjacent punctuation', () => {
    // "Слово,", "слово." etc. all contain letters — counted correctly
    const text = 'Слово, другое слово. Третье!';
    expect(countWords(text)).toBe(4);
  });
});

describe('countQuotedWords', () => {
  test('counts words in double quotes', () => {
    const text = 'Как сказал учёный "наука требует точности и методичности"';
    expect(countQuotedWords(text)).toBe(5);
  });

  test('counts words in guillemets «»', () => {
    const text = 'Цитата: «теория вероятностей изучает случайные явления»';
    expect(countQuotedWords(text)).toBe(5);
  });

  test('handles multiple quote blocks', () => {
    const text = '"первая цитата" и «вторая цитата здесь»';
    expect(countQuotedWords(text)).toBe(5);
  });
});

// ── anticheat ─────────────────────────────────────────────────────────────────

describe('detectHomoglyphs', () => {
  test('detects mixed-script word', () => {
    // 'а' is Cyrillic, 'a' is Latin — mixed
    const text = 'нормальное слово и pаботa'; // 'р' and 'а' could be latin
    const suspicious = 'cлово'; // 'c' is Latin, rest Cyrillic
    const result = detectHomoglyphs(`обычный текст ${suspicious} здесь`);
    expect(result.count).toBeGreaterThan(0);
  });

  test('pure Cyrillic text → 0 homoglyphs', () => {
    const result = detectHomoglyphs('Это полностью кириллический текст без примесей');
    expect(result.count).toBe(0);
  });

  test('pure Latin text → 0 homoglyphs', () => {
    const result = detectHomoglyphs('This is purely Latin text without Cyrillic');
    expect(result.count).toBe(0);
  });
});

describe('detectMicrospaces', () => {
  test('detects Zero Width Space', () => {
    const text = 'слово​другое';
    const result = detectMicrospaces(text);
    expect(result.count).toBeGreaterThan(0);
  });

  test('detects BOM character', () => {
    const text = 'текст﻿продолжение';
    const result = detectMicrospaces(text);
    expect(result.count).toBeGreaterThan(0);
  });

  test('clean text → 0 microspaces', () => {
    const result = detectMicrospaces('Обычный текст без скрытых символов');
    expect(result.count).toBe(0);
  });
});

describe('detectIntervals', () => {
  test('detects multiple spaces', () => {
    const result = detectIntervals('слово   другое слово');
    expect(result.count).toBeGreaterThan(0);
  });

  test('single spaces → 0', () => {
    const result = detectIntervals('нормальный текст с одинарными пробелами');
    expect(result.count).toBe(0);
  });
});

// ── shingling ─────────────────────────────────────────────────────────────────

describe('generateShingles', () => {
  test('generates correct shingles for k=5', () => {
    const tokens = tokenize('один два три четыре пять шесть');
    const result = generateShingles(tokens, 5);
    expect(result.hashes.size).toBeGreaterThan(0);
  });

  test('returns empty for text shorter than k', () => {
    const tokens = tokenize('один два');
    const result = generateShingles(tokens, 5);
    expect(result.hashes.size).toBe(0);
  });
});

describe('jaccardSimilarity', () => {
  test('identical sets → 1', () => {
    const s = new Set(['a', 'b', 'c']);
    expect(jaccardSimilarity(s, s)).toBe(1);
  });

  test('disjoint sets → 0', () => {
    const a = new Set(['a', 'b']);
    const b = new Set(['c', 'd']);
    expect(jaccardSimilarity(a, b)).toBe(0);
  });

  test('partial overlap → between 0 and 1', () => {
    const a = new Set(['a', 'b', 'c']);
    const b = new Set(['b', 'c', 'd']);
    const sim = jaccardSimilarity(a, b);
    expect(sim).toBeGreaterThan(0);
    expect(sim).toBeLessThan(1);
  });
});

describe('findMatchedWordPositions', () => {
  test('exact match returns all word positions', () => {
    const docTokens  = tokenize('теория вероятностей раздел математики изучающий закономерности');
    const srcTokens  = tokenize('теория вероятностей раздел математики изучающий закономерности');
    const srcShingles = generateShingles(srcTokens, 5);
    const positions  = findMatchedWordPositions(docTokens, srcShingles.hashes, 5);
    expect(positions.size).toBe(docTokens.length);
  });

  test('no match → empty set', () => {
    const docTokens  = tokenize('один два три четыре пять шесть семь');
    const srcTokens  = tokenize('alpha beta gamma delta epsilon zeta eta');
    const srcShingles = generateShingles(srcTokens, 5);
    const positions  = findMatchedWordPositions(docTokens, srcShingles.hashes, 5);
    expect(positions.size).toBe(0);
  });
});
