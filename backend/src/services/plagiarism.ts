import db from './db';
import { analyzeStylometry, StylometryResult } from '../analysis/stylometry';
import {
  tokenize,
  generateShingles,
  jaccardSimilarity,
  findMatchedWordPositions,
  findMatchSegments,
} from '../analysis/shingling';
import {
  computeScores,
  countWords,
  countQuotedWords,
  Scores,
} from '../analysis/metrics';
import { generateFraudSummary, FraudReport } from '../analysis/anticheat';

export interface SourceEntry {
  rank: number;
  id: string;
  title: string;
  url?: string;
  org?: string;
  date?: string;
  matchedWords: number;
  fragments: number;
  percent: number;
  dbType: 'internal' | 'exchange' | 'internet';
}

export interface HighlightSpan {
  text: string;
  type: 'original' | 'borrowed' | 'citation' | 'legal' | 'smartmark';
  source?: string;
  sourceId?: string;
}

export interface PlagiarismResult {
  scores: Scores;
  fraud: FraudReport;
  stylometry: StylometryResult;
  sources: SourceEntry[];
  highlightedText: HighlightSpan[];
  // Legacy fields kept for backward compat with existing frontend
  originality: number;
  borrowing: number;
  citation: number;
  aiProbability: number;
  hasSuspiciousFormatting: boolean;
  suspiciousFormattingDetails: string[];
}

// Shingle size for KP1 (StrikePlagiarism standard: phrases 5+ words)
const SHINGLE_K = 5;
// Minimum Jaccard similarity to consider a corpus item relevant
const SIM_THRESHOLD = 0.05;

// Built-in reference corpus with Russian academic texts
const REFERENCE_CORPUS = [
  {
    id: 'corpus_1',
    title: 'Введение в теорию вероятностей',
    source: 'Учебник по математике, МГУ',
    dbType: 'internal' as const,
    content: `Теория вероятностей — раздел математики, изучающий закономерности случайных явлений.
    Случайное событие — это событие, которое при одних и тех же условиях может произойти или не произойти.
    Вероятность события — это числовая мера возможности наступления данного события.
    Классическое определение вероятности основывается на понятии равновозможных исходов.
    Относительная частота события в серии испытаний приближается к вероятности этого события при увеличении числа испытаний.
    Случайная величина — это величина, которая принимает различные значения в зависимости от случая.
    Математическое ожидание случайной величины является мерой её среднего значения.`,
  },
  {
    id: 'corpus_2',
    title: 'Основы программирования на Python',
    source: 'Курс лекций по программированию',
    dbType: 'internal' as const,
    content: `Python — высокоуровневый язык программирования общего назначения.
    Он отличается простым синтаксисом и читаемостью кода.
    Python поддерживает несколько парадигм программирования: объектно-ориентированную, функциональную и процедурную.
    Язык имеет большую стандартную библиотеку и активное сообщество разработчиков.
    Python широко используется в науке о данных, машинном обучении и веб-разработке.
    Интерпретируемый характер языка обеспечивает удобство разработки и отладки программ.
    Динамическая типизация позволяет создавать гибкие и выразительные программы.`,
  },
  {
    id: 'corpus_3',
    title: 'История Российского государства',
    source: 'Учебник истории для высших учебных заведений',
    dbType: 'internal' as const,
    content: `Российское государство имеет многовековую историю, уходящую корнями в эпоху Киевской Руси.
    Образование единого государства связано с объединением русских земель вокруг Москвы в XV-XVI веках.
    Реформы Петра I в начале XVIII века коренным образом изменили облик страны и её место в мировой политике.
    Российская империя просуществовала до февраля 1917 года, когда в результате революции была свергнута монархия.
    Октябрьская революция 1917 года привела к установлению советской власти и образованию СССР.
    Великая Отечественная война 1941-1945 годов стала величайшим испытанием для советского народа.
    Распад СССР в 1991 году открыл новую страницу в истории России.`,
  },
  {
    id: 'corpus_4',
    title: 'Основы экономической теории',
    source: 'Экономический факультет МГУ',
    dbType: 'internal' as const,
    content: `Экономика изучает, как общество использует ограниченные ресурсы для удовлетворения безграничных потребностей.
    Рыночная экономика основана на принципах свободной конкуренции и саморегулирования через механизм цен.
    Закон спроса гласит, что при прочих равных условиях объём спроса растёт при снижении цены товара.
    Закон предложения утверждает, что производители готовы предложить больше товара при более высокой цене.
    Равновесная цена устанавливается в точке пересечения кривых спроса и предложения.
    Валовой внутренний продукт является основным показателем экономического развития страны.
    Инфляция представляет собой устойчивое повышение общего уровня цен на товары и услуги.`,
  },
  {
    id: 'corpus_5',
    title: 'Введение в право',
    source: 'Юридический факультет',
    dbType: 'internal' as const,
    content: `Право — это система общеобязательных норм поведения, устанавливаемых и охраняемых государством.
    Конституция является основным законом государства и обладает высшей юридической силой.
    Принцип верховенства закона означает, что все субъекты правоотношений обязаны подчиняться закону.
    Правоспособность — это способность иметь права и нести обязанности, которая возникает с момента рождения.
    Дееспособность — это способность своими действиями приобретать права и исполнять обязанности.
    Юридическая ответственность наступает за нарушение установленных правовых норм.
    Гражданское право регулирует имущественные и связанные с ними личные неимущественные отношения.`,
  },
  {
    id: 'corpus_6',
    title: 'Основы биологии',
    source: 'Биологический факультет',
    dbType: 'internal' as const,
    content: `Биология — наука о живых организмах и жизни в целом.
    Клетка является основной структурной и функциональной единицей всего живого.
    ДНК хранит генетическую информацию и передаёт её от поколения к поколению.
    Эволюция — это процесс изменения наследственных признаков в популяциях на протяжении нескольких поколений.
    Естественный отбор — движущая сила эволюции, описанная Чарльзом Дарвином.
    Фотосинтез — процесс синтеза органических веществ из углекислого газа и воды с использованием световой энергии.
    Экосистема представляет собой совокупность живых организмов и их среды обитания.`,
  },
  {
    id: 'corpus_7',
    title: 'Химия органических соединений',
    source: 'Учебник органической химии',
    dbType: 'internal' as const,
    content: `Органическая химия изучает соединения углерода с другими элементами.
    Углерод способен образовывать длинные цепочки и кольцевые структуры, что обусловливает многообразие органических соединений.
    Углеводороды — это органические соединения, состоящие только из углерода и водорода.
    Алканы — насыщенные углеводороды, в молекулах которых атомы углерода соединены только одинарными связями.
    Функциональные группы определяют химические свойства органических соединений.
    Полимеры — это высокомолекулярные соединения, образованные из многократно повторяющихся звеньев.
    Белки являются важнейшими биополимерами, выполняющими множество функций в живых организмах.`,
  },
  {
    id: 'corpus_8',
    title: 'Философия науки',
    source: 'Философский факультет',
    dbType: 'internal' as const,
    content: `Наука — это система знаний о закономерностях развития природы, общества и мышления.
    Научный метод включает наблюдение, формулировку гипотезы, эксперимент и анализ результатов.
    Верификация — проверка научных утверждений на соответствие эмпирическим данным.
    Фальсификация, по Попперу, является критерием научности теории: теория научна, если её можно опровергнуть.
    Парадигма — это совокупность фундаментальных научных установок, принятых научным сообществом.
    Научная революция происходит, когда накопившиеся аномалии приводят к смене господствующей парадигмы.
    Редукционизм утверждает, что сложные явления можно объяснить через более простые составляющие.`,
  },
  {
    id: 'corpus_9',
    title: 'Социология и общество',
    source: 'Социологический факультет',
    dbType: 'internal' as const,
    content: `Социология — наука об обществе, социальных группах и взаимодействиях между людьми.
    Социальная структура общества включает классы, страты и различные социальные группы.
    Социализация — это процесс усвоения индивидом норм, ценностей и образцов поведения, принятых в обществе.
    Девиантное поведение отклоняется от общепринятых норм и может иметь как позитивный, так и негативный характер.
    Социальная мобильность — это перемещение индивидов или групп в социальной структуре.
    Глобализация ведёт к усилению взаимозависимости стран и народов в современном мире.
    Социальные институты — это устойчивые формы организации совместной деятельности людей.`,
  },
  {
    id: 'corpus_10',
    title: 'Информационные технологии',
    source: 'Технический университет',
    dbType: 'internal' as const,
    content: `Информационные технологии охватывают все технологии для работы с информацией.
    Интернет — это глобальная сеть компьютеров, соединённых между собой.
    Алгоритм — это конечная последовательность чётко определённых инструкций для решения задачи.
    База данных — это организованная коллекция структурированных данных, хранящихся в компьютерной системе.
    Искусственный интеллект имитирует когнитивные функции человека, такие как обучение и решение задач.
    Кибербезопасность защищает компьютерные системы и сети от атак и несанкционированного доступа.
    Облачные вычисления позволяют использовать вычислительные ресурсы через интернет по требованию.`,
  },
];

// Detect AI-generated text (heuristics)
function detectAIText(text: string): number {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
  if (sentences.length < 3) return 0;

  const lengths = sentences.map(s => s.trim().split(/\s+/).length);
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const stdDev = Math.sqrt(
    lengths.reduce((sum, l) => sum + Math.pow(l - avg, 2), 0) / lengths.length
  );
  const uniformityScore = stdDev < 3 ? 0.4 : stdDev < 5 ? 0.2 : 0;

  const aiTransitions = [
    'следует отметить', 'таким образом', 'необходимо подчеркнуть',
    'в заключение', 'подводя итог', 'кроме того', 'помимо этого',
    'важно отметить', 'стоит отметить',
  ];
  const lowerText = text.toLowerCase();
  const transitionScore = Math.min(
    aiTransitions.filter(t => lowerText.includes(t)).length / 5, 0.4
  );

  return Math.min(uniformityScore + transitionScore, 1);
}

// Build highlighted text spans from token-level match data
function buildHighlightedSpans(
  text: string,
  tokens: string[],
  matchedPositions: Map<number, { sourceId: string; type: HighlightSpan['type'] }>
): HighlightSpan[] {
  // Rebuild character offsets from tokens
  const words = text.split(/(\s+)/);
  const spans: HighlightSpan[] = [];
  let tokenIdx = 0;

  for (let i = 0; i < words.length; i++) {
    const chunk = words[i];
    if (/^\s+$/.test(chunk)) {
      if (spans.length > 0) {
        spans[spans.length - 1].text += chunk;
      } else {
        spans.push({ text: chunk, type: 'original' });
      }
      continue;
    }

    const info = matchedPositions.get(tokenIdx);
    const spanType: HighlightSpan['type'] = info?.type ?? 'original';
    const sourceId = info?.sourceId;
    tokenIdx++;

    if (
      spans.length > 0 &&
      spans[spans.length - 1].type === spanType &&
      spans[spans.length - 1].sourceId === sourceId
    ) {
      spans[spans.length - 1].text += chunk;
    } else {
      spans.push({ text: chunk, type: spanType, sourceId });
    }
  }

  return spans.filter(s => s.text.trim().length > 0 || s.text.length > 0);
}

export async function checkPlagiarism(
  text: string,
  documentId: string,
  docxBuffer?: Buffer
): Promise<PlagiarismResult> {
  const docTokens = tokenize(text);
  const totalWords = docTokens.length;
  const charCount = text.length;

  const docShingles = generateShingles(docTokens, SHINGLE_K);

  // positions matched per token → best source
  const matchedPositions = new Map<number, { sourceId: string; type: HighlightSpan['type'] }>();
  const sourceMap = new Map<string, {
    title: string;
    url?: string;
    org?: string;
    dbType: SourceEntry['dbType'];
    matchedSet: Set<number>;
    fragments: number;
  }>();

  // Check against built-in reference corpus
  for (const item of REFERENCE_CORPUS) {
    const itemTokens = tokenize(item.content);
    const itemShingles = generateShingles(itemTokens, SHINGLE_K);
    const sim = jaccardSimilarity(docShingles.hashes, itemShingles.hashes);

    if (sim > SIM_THRESHOLD) {
      const positions = findMatchedWordPositions(docTokens, itemShingles.hashes, SHINGLE_K);
      const segments = findMatchSegments(docTokens, itemShingles.hashes, SHINGLE_K);

      if (!sourceMap.has(item.id)) {
        sourceMap.set(item.id, {
          title: item.title,
          org: item.source,
          dbType: item.dbType,
          matchedSet: new Set(),
          fragments: segments.length,
        });
      }
      const entry = sourceMap.get(item.id)!;
      for (const pos of positions) {
        entry.matchedSet.add(pos);
        if (!matchedPositions.has(pos)) {
          matchedPositions.set(pos, { sourceId: item.id, type: 'borrowed' });
        }
      }
    }
  }

  // Check against previously uploaded documents in DB
  try {
    const userDocs = db.prepare(`
      SELECT d.id, d.original_name, dt.text_content
      FROM documents d
      JOIN document_texts dt ON d.id = dt.document_id
      WHERE d.id != ? AND d.status = 'completed'
      LIMIT 100
    `).all(documentId) as Array<{ id: string; original_name: string; text_content: string }>;

    for (const doc of userDocs) {
      const dTokens = tokenize(doc.text_content);
      const dShingles = generateShingles(dTokens, SHINGLE_K);
      const sim = jaccardSimilarity(docShingles.hashes, dShingles.hashes);

      if (sim > 0.1) {
        const positions = findMatchedWordPositions(docTokens, dShingles.hashes, SHINGLE_K);
        const segments = findMatchSegments(docTokens, dShingles.hashes, SHINGLE_K);

        if (!sourceMap.has(doc.id)) {
          sourceMap.set(doc.id, {
            title: `Документ: ${doc.original_name}`,
            dbType: 'internal',
            matchedSet: new Set(),
            fragments: segments.length,
          });
        }
        const entry = sourceMap.get(doc.id)!;
        for (const pos of positions) {
          entry.matchedSet.add(pos);
          if (!matchedPositions.has(pos)) {
            matchedPositions.set(pos, { sourceId: doc.id, type: 'borrowed' });
          }
        }
      }
    }
  } catch {
    // document_texts might be empty
  }

  // Total matched words (union, no double-count)
  const allMatchedPositions = new Set<number>();
  for (const entry of sourceMap.values()) {
    for (const pos of entry.matchedSet) {
      allMatchedPositions.add(pos);
    }
  }

  const matchedWords = allMatchedPositions.size;
  const quotedWords  = countQuotedWords(text);
  const legalWords   = 0; // НПА база — Session 10

  const scores = computeScores(
    { matchedWords, quotedWords, legalWords, totalWords },
    totalWords,
    charCount
  );

  // Fraud analysis
  const fraud = await generateFraudSummary(text, docxBuffer);
  const stylometry = analyzeStylometry(text);

  const aiProbability = detectAIText(text);

  // Build sources list sorted by matchedWords desc
  const sources: SourceEntry[] = Array.from(sourceMap.entries())
    .map(([id, entry], idx) => ({
      rank: idx + 1,
      id,
      title: entry.title,
      url: entry.url,
      org: entry.org,
      dbType: entry.dbType,
      matchedWords: entry.matchedSet.size,
      fragments: entry.fragments,
      percent: totalWords > 0
        ? parseFloat(((entry.matchedSet.size / totalWords) * 100).toFixed(2))
        : 0,
    }))
    .filter(s => s.matchedWords > 0)
    .sort((a, b) => b.matchedWords - a.matchedWords)
    .slice(0, 20)
    .map((s, idx) => ({ ...s, rank: idx + 1 }));

  // Build highlighted text
  const highlightedText = buildHighlightedSpans(text, docTokens, matchedPositions);

  return {
    scores,
    fraud,
    stylometry,
    sources,
    highlightedText,
    // Legacy compat
    originality: scores.ku,
    borrowing: scores.kp1,
    citation: scores.kts,
    aiProbability,
    hasSuspiciousFormatting: fraud.isSuspicious,
    suspiciousFormattingDetails: fraud.isSuspicious
      ? [`Замена букв: ${fraud.letterSubstitution}`, `Микропробелы: ${fraud.microspaces}`]
      : [],
  };
}
