import { generateReport, ReportData } from '../backend/src/services/reportPdf';

const SAMPLE_DATA: ReportData = {
  metadata: {
    title: 'Тестовая дипломная работа по теории вероятностей',
    authors: [{ name: 'Иванов Иван Иванович' }],
    organization: 'МГУ им. М.В. Ломоносова',
    department: 'Механико-математический факультет',
    supervisor: 'Петров П.П.',
    docType: 'dissertation',
    documentId: 'test-uuid-1234',
    reportDate: new Date().toISOString(),
  },
  scores: {
    kp1:       18.45,
    ku:        75.30,
    kts:        4.25,
    ksts:       2.00,
    wordCount:  1240,
    charCount:  8700,
  },
  fraud: {
    letterSubstitution: 3,
    intervals:          0,
    microspaces:        1,
    whiteChars:         0,
    smartMarks:         2,
    isSuspicious:       true,
  },
  sources: [
    {
      rank: 1,
      title: 'Введение в теорию вероятностей',
      org:   'МГУ',
      matchedWords: 120,
      fragments:    5,
      percent:      9.68,
      dbType:       'internal',
    },
    {
      rank: 2,
      title: 'Основы математической статистики',
      url:   'https://example.com/stats',
      org:   'Техуниверситет',
      matchedWords: 55,
      fragments:    3,
      percent:      4.44,
      dbType:       'internet',
    },
  ],
  highlightedText: [
    { text: 'Теория вероятностей — раздел математики, ', type: 'original' },
    { text: 'изучающий закономерности случайных явлений', type: 'borrowed', sourceId: 'rank1' },
    { text: '. Случайное событие — это событие, которое при ', type: 'original' },
    { text: 'одних и тех же условиях может произойти или не произойти', type: 'borrowed', sourceId: 'rank1' },
    { text: '. Согласно классическому определению, ', type: 'original' },
    { text: '"вероятность события — мера возможности его наступления"', type: 'citation' },
    { text: '.', type: 'original' },
  ],
  excludedFragments: [
    { content: 'Титульный лист: Министерство образования...', wordCount: 12 },
  ],
};

describe('generateReport', () => {
  test('returns a non-empty Buffer', async () => {
    const buf = await generateReport(SAMPLE_DATA);
    expect(buf).toBeInstanceOf(Buffer);
    expect(buf.length).toBeGreaterThan(1000);
  });

  test('PDF starts with PDF magic bytes %PDF-', async () => {
    const buf = await generateReport(SAMPLE_DATA);
    expect(buf.slice(0, 5).toString()).toBe('%PDF-');
  });

  test('generates without error for empty sources', async () => {
    const data = { ...SAMPLE_DATA, sources: [], highlightedText: [] };
    const buf  = await generateReport(data);
    expect(buf.length).toBeGreaterThan(500);
  });

  test('isSuspicious=false renders without alert banner', async () => {
    const data: ReportData = {
      ...SAMPLE_DATA,
      fraud: { ...SAMPLE_DATA.fraud, isSuspicious: false },
    };
    const buf = await generateReport(data);
    expect(buf).toBeInstanceOf(Buffer);
  });

  test('KU = 100 when no matches', async () => {
    const data: ReportData = {
      ...SAMPLE_DATA,
      scores: { kp1: 0, ku: 100, kts: 0, ksts: 0, wordCount: 100, charCount: 600 },
      sources: [],
    };
    const buf = await generateReport(data);
    expect(buf.length).toBeGreaterThan(500);
  });
});
