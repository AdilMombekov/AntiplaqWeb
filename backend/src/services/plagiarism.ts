import db from './db';

interface MatchedSegment {
  text: string;
  startIndex: number;
  endIndex: number;
  source: string;
  sourceUrl?: string;
  similarity: number;
  type: 'borrowed' | 'citation';
}

interface PlagiarismResult {
  originality: number;
  borrowing: number;
  citation: number;
  aiProbability: number;
  hasSuspiciousFormatting: boolean;
  suspiciousFormattingDetails: string[];
  sources: Array<{
    title: string;
    url?: string;
    similarity: number;
    count: number;
  }>;
  highlightedText: Array<{
    text: string;
    type: 'original' | 'borrowed' | 'citation';
    source?: string;
    similarity?: number;
  }>;
}

// Built-in reference corpus with Russian academic texts
const REFERENCE_CORPUS = [
  {
    id: 'corpus_1',
    title: 'Введение в теорию вероятностей',
    source: 'Учебник по математике, МГУ',
    content: `Теория вероятностей — раздел математики, изучающий закономерности случайных явлений.
    Случайное событие — это событие, которое при одних и тех же условиях может произойти или не произойти.
    Вероятность события — это числовая мера возможности наступления данного события.
    Классическое определение вероятности основывается на понятии равновозможных исходов.
    Относительная частота события в серии испытаний приближается к вероятности этого события при увеличении числа испытаний.
    Случайная величина — это величина, которая принимает различные значения в зависимости от случая.
    Математическое ожидание случайной величины является мерой её среднего значения.`
  },
  {
    id: 'corpus_2',
    title: 'Основы программирования на Python',
    source: 'Курс лекций по программированию',
    content: `Python — высокоуровневый язык программирования общего назначения.
    Он отличается простым синтаксисом и читаемостью кода.
    Python поддерживает несколько парадигм программирования: объектно-ориентированную, функциональную и процедурную.
    Язык имеет большую стандартную библиотеку и активное сообщество разработчиков.
    Python широко используется в науке о данных, машинном обучении и веб-разработке.
    Интерпретируемый характер языка обеспечивает удобство разработки и отладки программ.
    Динамическая типизация позволяет создавать гибкие и выразительные программы.`
  },
  {
    id: 'corpus_3',
    title: 'История Российского государства',
    source: 'Учебник истории для высших учебных заведений',
    content: `Российское государство имеет многовековую историю, уходящую корнями в эпоху Киевской Руси.
    Образование единого государства связано с объединением русских земель вокруг Москвы в XV-XVI веках.
    Реформы Петра I в начале XVIII века коренным образом изменили облик страны и её место в мировой политике.
    Российская империя просуществовала до февраля 1917 года, когда в результате революции была свергнута монархия.
    Октябрьская революция 1917 года привела к установлению советской власти и образованию СССР.
    Великая Отечественная война 1941-1945 годов стала величайшим испытанием для советского народа.
    Распад СССР в 1991 году открыл новую страницу в истории России.`
  },
  {
    id: 'corpus_4',
    title: 'Основы экономической теории',
    source: 'Экономический факультет МГУ',
    content: `Экономика изучает, как общество использует ограниченные ресурсы для удовлетворения безграничных потребностей.
    Рыночная экономика основана на принципах свободной конкуренции и саморегулирования через механизм цен.
    Закон спроса гласит, что при прочих равных условиях объём спроса растёт при снижении цены товара.
    Закон предложения утверждает, что производители готовы предложить больше товара при более высокой цене.
    Равновесная цена устанавливается в точке пересечения кривых спроса и предложения.
    Валовой внутренний продукт является основным показателем экономического развития страны.
    Инфляция представляет собой устойчивое повышение общего уровня цен на товары и услуги.`
  },
  {
    id: 'corpus_5',
    title: 'Введение в право',
    source: 'Юридический факультет',
    content: `Право — это система общеобязательных норм поведения, устанавливаемых и охраняемых государством.
    Конституция является основным законом государства и обладает высшей юридической силой.
    Принцип верховенства закона означает, что все субъекты правоотношений обязаны подчиняться закону.
    Правоспособность — это способность иметь права и нести обязанности, которая возникает с момента рождения.
    Дееспособность — это способность своими действиями приобретать права и исполнять обязанности.
    Юридическая ответственность наступает за нарушение установленных правовых норм.
    Гражданское право регулирует имущественные и связанные с ними личные неимущественные отношения.`
  },
  {
    id: 'corpus_6',
    title: 'Основы биологии',
    source: 'Биологический факультет',
    content: `Биология — наука о живых организмах и жизни в целом.
    Клетка является основной структурной и функциональной единицей всего живого.
    ДНК хранит генетическую информацию и передаёт её от поколения к поколению.
    Эволюция — это процесс изменения наследственных признаков в популяциях на протяжении нескольких поколений.
    Естественный отбор — движущая сила эволюции, описанная Чарльзом Дарвином.
    Фотосинтез — процесс синтеза органических веществ из углекислого газа и воды с использованием световой энергии.
    Экосистема представляет собой совокупность живых организмов и их среды обитания.`
  },
  {
    id: 'corpus_7',
    title: 'Химия органических соединений',
    source: 'Учебник органической химии',
    content: `Органическая химия изучает соединения углерода с другими элементами.
    Углерод способен образовывать длинные цепочки и кольцевые структуры, что обусловливает многообразие органических соединений.
    Углеводороды — это органические соединения, состоящие только из углерода и водорода.
    Алканы — насыщенные углеводороды, в молекулах которых атомы углерода соединены только одинарными связями.
    Функциональные группы определяют химические свойства органических соединений.
    Полимеры — это высокомолекулярные соединения, образованные из многократно повторяющихся звеньев.
    Белки являются важнейшими биополимерами, выполняющими множество функций в живых организмах.`
  },
  {
    id: 'corpus_8',
    title: 'Философия науки',
    source: 'Философский факультет',
    content: `Наука — это система знаний о закономерностях развития природы, общества и мышления.
    Научный метод включает наблюдение, формулировку гипотезы, эксперимент и анализ результатов.
    Верификация — проверка научных утверждений на соответствие эмпирическим данным.
    Фальсификация, по Попперу, является критерием научности теории: теория научна, если её можно опровергнуть.
    Парадигма — это совокупность фундаментальных научных установок, принятых научным сообществом.
    Научная революция происходит, когда накопившиеся аномалии приводят к смене господствующей парадигмы.
    Редукционизм утверждает, что сложные явления можно объяснить через более простые составляющие.`
  },
  {
    id: 'corpus_9',
    title: 'Социология и общество',
    source: 'Социологический факультет',
    content: `Социология — наука об обществе, социальных группах и взаимодействиях между людьми.
    Социальная структура общества включает классы, страты и различные социальные группы.
    Социализация — это процесс усвоения индивидом норм, ценностей и образцов поведения, принятых в обществе.
    Девиантное поведение отклоняется от общепринятых норм и может иметь как позитивный, так и негативный характер.
    Социальная мобильность — это перемещение индивидов или групп в социальной структуре.
    Глобализация ведёт к усилению взаимозависимости стран и народов в современном мире.
    Социальные институты — это устойчивые формы организации совместной деятельности людей.`
  },
  {
    id: 'corpus_10',
    title: 'Информационные технологии',
    source: 'Технический университет',
    content: `Информационные технологии охватывают все технологии для работы с информацией.
    Интернет — это глобальная сеть компьютеров, соединённых между собой.
    Алгоритм — это конечная последовательность чётко определённых инструкций для решения задачи.
    База данных — это организованная коллекция структурированных данных, хранящихся в компьютерной системе.
    Искусственный интеллект имитирует когнитивные функции человека, такие как обучение и решение задач.
    Кибербезопасность защищает компьютерные системы и сети от атак и несанкционированного доступа.
    Облачные вычисления позволяют использовать вычислительные ресурсы через интернет по требованию.`
  }
];

// Create shingles (N-grams) from text
function createShingles(text: string, n: number = 5): Set<string> {
  const words = text.toLowerCase()
    .replace(/[^\wа-яё\s]/gi, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1);

  const shingles = new Set<string>();

  for (let i = 0; i <= words.length - n; i++) {
    const shingle = words.slice(i, i + n).join(' ');
    shingles.add(shingle);
  }

  return shingles;
}

// Calculate Jaccard similarity between two sets
function jaccardSimilarity(set1: Set<string>, set2: Set<string>): number {
  if (set1.size === 0 && set2.size === 0) return 1;
  if (set1.size === 0 || set2.size === 0) return 0;

  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
}

// Find matching segments in text
function findMatchingSegments(
  text: string,
  referenceShingles: Set<string>,
  sourceTitle: string,
  sourceUrl: string | undefined,
  similarity: number,
  shingleSize: number = 5
): MatchedSegment[] {
  const words = text.split(/\s+/);
  const segments: MatchedSegment[] = [];
  let i = 0;

  while (i <= words.length - shingleSize) {
    const shingle = words.slice(i, i + shingleSize)
      .join(' ')
      .toLowerCase()
      .replace(/[^\wа-яё\s]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (referenceShingles.has(shingle)) {
      // Find the extent of the matching segment
      let j = i + shingleSize;
      while (j <= words.length - shingleSize) {
        const nextShingle = words.slice(j, j + shingleSize)
          .join(' ')
          .toLowerCase()
          .replace(/[^\wа-яё\s]/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        if (referenceShingles.has(nextShingle)) {
          j++;
        } else {
          break;
        }
      }

      // Calculate character positions
      const startWord = i;
      const endWord = Math.min(j + shingleSize - 1, words.length - 1);

      let startIndex = 0;
      for (let k = 0; k < startWord; k++) {
        startIndex += words[k].length + 1;
      }

      let endIndex = startIndex;
      for (let k = startWord; k <= endWord; k++) {
        endIndex += words[k].length + 1;
      }

      segments.push({
        text: words.slice(startWord, endWord + 1).join(' '),
        startIndex,
        endIndex: endIndex - 1,
        source: sourceTitle,
        sourceUrl,
        similarity,
        type: similarity > 0.8 ? 'borrowed' : 'citation'
      });

      i = j + shingleSize;
    } else {
      i++;
    }
  }

  return segments;
}

// Detect AI-generated text (simple heuristics)
function detectAIText(text: string): number {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);

  if (sentences.length < 3) return 0;

  const lengths = sentences.map(s => s.trim().split(/\s+/).length);
  const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((sum, len) => sum + Math.pow(len - avgLength, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);

  // AI text tends to have very uniform sentence lengths
  const uniformityScore = stdDev < 3 ? 0.4 : stdDev < 5 ? 0.2 : 0;

  // Check for repetitive transitions typical of AI
  const aiTransitions = [
    'следует отметить', 'таким образом', 'необходимо подчеркнуть',
    'в заключение', 'подводя итог', 'кроме того', 'помимо этого',
    'важно отметить', 'стоит отметить', 'следует отметить'
  ];

  const lowerText = text.toLowerCase();
  const transitionCount = aiTransitions.filter(t => lowerText.includes(t)).length;
  const transitionScore = Math.min(transitionCount / 5, 0.4);

  // Check for overly structured paragraphs
  const paragraphs = text.split(/\n\n+/);
  const avgParaLength = paragraphs.map(p => p.length).reduce((a, b) => a + b, 0) / paragraphs.length;
  const paraVariance = paragraphs.map(p => Math.abs(p.length - avgParaLength)).reduce((a, b) => a + b, 0) / paragraphs.length;
  const structureScore = paraVariance < 50 ? 0.2 : 0;

  return Math.min(uniformityScore + transitionScore + structureScore, 1);
}

// Detect suspicious formatting
function detectSuspiciousFormatting(text: string): { detected: boolean; details: string[] } {
  const details: string[] = [];

  // Check for zero-width characters
  const zeroWidthChars = text.match(/[\u200B\u200C\u200D\uFEFF\u00AD]/g);
  if (zeroWidthChars && zeroWidthChars.length > 0) {
    details.push(`Обнаружено ${zeroWidthChars.length} невидимых символов (нулевой ширины)`);
  }

  // Check for Latin characters substituted for Cyrillic
  const latinLookAlikePairs = [
    ['а', 'a'], ['е', 'e'], ['о', 'o'], ['р', 'p'], ['с', 'c'],
    ['у', 'y'], ['х', 'x'], ['А', 'A'], ['В', 'B'], ['Е', 'E'],
    ['К', 'K'], ['М', 'M'], ['Н', 'H'], ['О', 'O'], ['Р', 'P'],
    ['С', 'C'], ['Т', 'T'], ['У', 'Y'], ['Х', 'X']
  ];

  let latinSubstitutions = 0;
  for (const [cyrillic, latin] of latinLookAlikePairs) {
    // Look for Latin chars surrounded by Cyrillic text
    const pattern = new RegExp(`[а-яёА-ЯЁ]${latin}[а-яёА-ЯЁ]`, 'g');
    const matches = text.match(pattern);
    if (matches) {
      latinSubstitutions += matches.length;
    }
  }

  if (latinSubstitutions > 0) {
    details.push(`Обнаружено ${latinSubstitutions} латинских символов, подменяющих кириллические`);
  }

  // Check for excessive whitespace
  const excessiveSpaces = text.match(/\s{3,}/g);
  if (excessiveSpaces && excessiveSpaces.length > 5) {
    details.push(`Обнаружены ${excessiveSpaces.length} случаев избыточных пробелов`);
  }

  // Check for mixed scripts in words
  const mixedWords = text.match(/\b(?=[а-яёА-ЯЁ]*[a-zA-Z])(?=[a-zA-Z]*[а-яёА-ЯЁ])[а-яёА-ЯЁa-zA-Z]+\b/g);
  if (mixedWords && mixedWords.length > 3) {
    details.push(`Обнаружено ${mixedWords.length} слов с смешением кириллических и латинских символов`);
  }

  return {
    detected: details.length > 0,
    details
  };
}

// Build highlighted text segments
function buildHighlightedText(
  text: string,
  matchedSegments: MatchedSegment[]
): Array<{ text: string; type: 'original' | 'borrowed' | 'citation'; source?: string; similarity?: number }> {
  if (matchedSegments.length === 0) {
    return [{ text, type: 'original' }];
  }

  // Sort segments by start index
  const sorted = [...matchedSegments].sort((a, b) => a.startIndex - b.startIndex);

  const result: Array<{ text: string; type: 'original' | 'borrowed' | 'citation'; source?: string; similarity?: number }> = [];
  let lastIndex = 0;

  for (const segment of sorted) {
    if (segment.startIndex > lastIndex) {
      result.push({
        text: text.slice(lastIndex, segment.startIndex),
        type: 'original'
      });
    }

    if (segment.endIndex > lastIndex) {
      result.push({
        text: text.slice(Math.max(segment.startIndex, lastIndex), segment.endIndex),
        type: segment.type,
        source: segment.source,
        similarity: segment.similarity
      });
      lastIndex = segment.endIndex;
    }
  }

  if (lastIndex < text.length) {
    result.push({
      text: text.slice(lastIndex),
      type: 'original'
    });
  }

  return result.filter(r => r.text.trim().length > 0);
}

export async function checkPlagiarism(text: string, documentId: string): Promise<PlagiarismResult> {
  const textShingles = createShingles(text, 5);
  const allMatchedSegments: MatchedSegment[] = [];
  const sourceMap = new Map<string, { title: string; url?: string; similarity: number; count: number }>();

  // Check against built-in reference corpus
  for (const corpusItem of REFERENCE_CORPUS) {
    const corpusShingles = createShingles(corpusItem.content, 5);
    const similarity = jaccardSimilarity(textShingles, corpusShingles);

    if (similarity > 0.05) {
      const segments = findMatchingSegments(
        text,
        corpusShingles,
        corpusItem.title,
        undefined,
        similarity
      );

      allMatchedSegments.push(...segments);

      if (!sourceMap.has(corpusItem.id)) {
        sourceMap.set(corpusItem.id, {
          title: corpusItem.title,
          url: undefined,
          similarity: similarity * 100,
          count: segments.length
        });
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
      const docShingles = createShingles(doc.text_content, 5);
      const similarity = jaccardSimilarity(textShingles, docShingles);

      if (similarity > 0.1) {
        const segments = findMatchingSegments(
          text,
          docShingles,
          `Документ: ${doc.original_name}`,
          undefined,
          similarity
        );

        allMatchedSegments.push(...segments);

        sourceMap.set(doc.id, {
          title: `Документ: ${doc.original_name}`,
          url: undefined,
          similarity: similarity * 100,
          count: segments.length
        });
      }
    }
  } catch (err) {
    // document_texts table might not have entries yet
  }

  // Calculate statistics
  const totalChars = text.length;
  let borrowedChars = 0;
  let citationChars = 0;

  // Deduplicate overlapping segments
  const deduped: MatchedSegment[] = [];
  let lastEnd = -1;

  for (const seg of allMatchedSegments.sort((a, b) => a.startIndex - b.startIndex)) {
    if (seg.startIndex >= lastEnd) {
      deduped.push(seg);
      lastEnd = seg.endIndex;
    }
  }

  for (const seg of deduped) {
    const segLen = seg.endIndex - seg.startIndex;
    if (seg.type === 'borrowed') {
      borrowedChars += segLen;
    } else {
      citationChars += segLen;
    }
  }

  const borrowingPercent = Math.min((borrowedChars / totalChars) * 100, 100);
  const citationPercent = Math.min((citationChars / totalChars) * 100, 100);
  const originalityPercent = Math.max(100 - borrowingPercent - citationPercent, 0);

  // Detect AI text
  const aiProbability = detectAIText(text);

  // Detect suspicious formatting
  const { detected: hasSuspiciousFormatting, details: suspiciousFormattingDetails } = detectSuspiciousFormatting(text);

  // Build sources list
  const sources = Array.from(sourceMap.values())
    .filter(s => s.similarity > 1)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 20);

  // Build highlighted text
  const highlightedText = buildHighlightedText(text, deduped);

  return {
    originality: Math.round(originalityPercent * 10) / 10,
    borrowing: Math.round(borrowingPercent * 10) / 10,
    citation: Math.round(citationPercent * 10) / 10,
    aiProbability: Math.round(aiProbability * 100) / 100,
    hasSuspiciousFormatting,
    suspiciousFormattingDetails,
    sources,
    highlightedText
  };
}
