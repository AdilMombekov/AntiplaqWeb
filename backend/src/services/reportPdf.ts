import PDFDocument from 'pdfkit';
import path from 'path';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ReportMetadata {
  title: string;
  authors: Array<{ name: string; customId?: string }>;
  organization: string;
  department: string;
  supervisor?: string;
  docType: string;
  documentId: string;
  reportDate: string;
}

export interface ReportScores {
  kp1: number;
  ku: number;
  kts: number;
  ksts: number;
  wordCount: number;
  charCount: number;
}

export interface ReportFraud {
  letterSubstitution: number;
  intervals: number;
  microspaces: number;
  whiteChars: number;
  smartMarks: number;
  isSuspicious: boolean;
}

export interface ReportSource {
  rank: number;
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
  sourceId?: string;
}

export interface ExcludedFragment {
  content: string;
  wordCount: number;
}

export interface ReportData {
  metadata: ReportMetadata;
  scores: ReportScores;
  fraud: ReportFraud;
  sources: ReportSource[];
  highlightedText: HighlightSpan[];
  excludedFragments?: ExcludedFragment[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const FONTS_DIR = path.join(__dirname, '../assets/fonts');

const COLORS = {
  primary:    '#1565C0',  // синий — основной
  accent:     '#1976D2',
  text:       '#212121',
  textLight:  '#757575',
  border:     '#E0E0E0',
  bg:         '#F5F5F5',
  bgHeader:   '#EEF2FF',
  red:        '#E53935',
  green:      '#388E3C',
  // Highlight colors (KP1 = similarity, KЦ = citation, etc.)
  hlBorrowed: '#FFCCCC',
  hlCitation: '#CCFFDD',
  hlLegal:    '#CCE5FF',
  hlSmart:    '#E8E8E8',
};

const PAGE_MARGIN = 40;
const PAGE_WIDTH  = 595.28;  // A4
const CONTENT_W   = PAGE_WIDTH - PAGE_MARGIN * 2;

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Генерирует PDF отчёт по образцу StrikePlagiarism.
 */
export function generateReport(data: ReportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: PAGE_MARGIN, bottom: PAGE_MARGIN, left: PAGE_MARGIN, right: PAGE_MARGIN },
      info: {
        Title: `Отчёт о проверке: ${data.metadata.title}`,
        Author: 'Antiplaq',
        Creator: 'Antiplaq v2.0',
      },
    });

    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));
    doc.on('end',  () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    try {
      doc.registerFont('Regular', path.join(FONTS_DIR, 'Arial-Regular.ttf'));
      doc.registerFont('Bold',    path.join(FONTS_DIR, 'Arial-Bold.ttf'));
    } catch {
      // fallback to built-in Helvetica (no Cyrillic, but won't crash)
    }

    renderPage1(doc, data);
    renderSourcesTable(doc, data.sources);
    renderExcludedFragments(doc, data.excludedFragments ?? []);
    renderHighlightedText(doc, data.highlightedText, data.sources);

    doc.end();
  });
}

// ── Page 1 ────────────────────────────────────────────────────────────────────

function renderPage1(doc: PDFKit.PDFDocument, data: ReportData) {
  renderHeader(doc, data.metadata);
  doc.moveDown(0.5);
  renderMetadataBlock(doc, data.metadata);
  doc.moveDown(0.8);
  renderScoresBlock(doc, data.scores);
  doc.moveDown(0.8);
  renderFraudBlock(doc, data.fraud);
  doc.moveDown(0.8);
  renderSourcesTableHeader(doc, data.sources);
}

// ── Header ────────────────────────────────────────────────────────────────────

function renderHeader(doc: PDFKit.PDFDocument, meta: ReportMetadata) {
  // Logo placeholder
  doc.font('Bold').fontSize(18).fillColor(COLORS.primary)
     .text('ANTIPLAQ', PAGE_MARGIN, PAGE_MARGIN, { continued: true });

  // Badge "Отчёт не был оценен"
  const badgeText = 'Отчёт не был оценен';
  const badgeX = PAGE_WIDTH - PAGE_MARGIN - 160;
  doc.rect(badgeX, PAGE_MARGIN - 2, 155, 20).fill('#BDBDBD');
  doc.font('Regular').fontSize(8).fillColor('#FFFFFF')
     .text(badgeText, badgeX + 4, PAGE_MARGIN + 4, { width: 147, align: 'center' });

  doc.moveDown(1.5);
}

// ── Metadata block ────────────────────────────────────────────────────────────

function renderMetadataBlock(doc: PDFKit.PDFDocument, meta: ReportMetadata) {
  const y0 = doc.y;
  const boxH = 110;

  // Outer border
  doc.rect(PAGE_MARGIN, y0, CONTENT_W, boxH).stroke(COLORS.border);

  // Section dividers (vertical lines at 1/3 and 2/3)
  const col1 = PAGE_MARGIN + CONTENT_W * 0.33;
  const col2 = PAGE_MARGIN + CONTENT_W * 0.66;

  doc.moveTo(col1, y0).lineTo(col1, y0 + boxH).stroke(COLORS.border);
  doc.moveTo(col2, y0).lineTo(col2, y0 + boxH).stroke(COLORS.border);

  const pad = 8;
  const labelSize = 7;
  const valueSize = 8;

  // Column 1 — ДОКУМЕНТ
  let cx = PAGE_MARGIN + pad;
  let cy = y0 + pad;
  doc.font('Bold').fontSize(labelSize).fillColor(COLORS.textLight).text('ДОКУМЕНТ', cx, cy);
  cy += 13;
  metaRow(doc, cx, cy, 'Название:', meta.title, labelSize, valueSize, col1 - cx - pad);
  cy += 13;
  const authStr = meta.authors.map(a => a.name).join(', ') || '—';
  metaRow(doc, cx, cy, 'Автор:', authStr, labelSize, valueSize, col1 - cx - pad);
  cy += 13;
  metaRow(doc, cx, cy, 'Научный руководитель:', meta.supervisor || '—', labelSize, valueSize, col1 - cx - pad);
  cy += 13;
  metaRow(doc, cx, cy, 'Идентификатор:', meta.documentId.slice(0, 12), labelSize, valueSize, col1 - cx - pad);

  // Column 2 — ОРГАНИЗАЦИЯ
  cx = col1 + pad;
  cy = y0 + pad;
  doc.font('Bold').fontSize(labelSize).fillColor(COLORS.textLight).text('ОРГАНИЗАЦИЯ', cx, cy);
  cy += 13;
  metaRow(doc, cx, cy, 'Название:', meta.organization || '—', labelSize, valueSize, col2 - cx - pad);
  cy += 13;
  metaRow(doc, cx, cy, 'Подразделение:', meta.department || '—', labelSize, valueSize, col2 - cx - pad);

  // Column 3 — ОТЧЁТ
  cx = col2 + pad;
  cy = y0 + pad;
  doc.font('Bold').fontSize(labelSize).fillColor(COLORS.textLight).text('ОТЧЁТ', cx, cy);
  cy += 13;
  const dateStr = meta.reportDate
    ? new Date(meta.reportDate).toLocaleDateString('ru-RU')
    : new Date().toLocaleDateString('ru-RU');
  metaRow(doc, cx, cy, 'Дата отчёта:', dateStr, labelSize, valueSize, PAGE_MARGIN + CONTENT_W - cx - pad);
  cy += 13;
  metaRow(doc, cx, cy, 'Дата редактирования:', '—', labelSize, valueSize, PAGE_MARGIN + CONTENT_W - cx - pad);

  doc.y = y0 + boxH + 4;
}

function metaRow(
  doc: PDFKit.PDFDocument,
  x: number, y: number,
  label: string, value: string,
  labelSize: number, valueSize: number,
  maxWidth: number
) {
  doc.font('Regular').fontSize(labelSize).fillColor(COLORS.textLight)
     .text(label, x, y, { width: maxWidth, lineBreak: false });
  doc.font('Bold').fontSize(valueSize).fillColor(COLORS.text)
     .text(' ' + truncate(value, 40), { continued: false });
}

// ── Scores block ──────────────────────────────────────────────────────────────

function renderScoresBlock(doc: PDFKit.PDFDocument, scores: ReportScores) {
  sectionHeader(doc, 'Объём найденных подобий');

  doc.font('Regular').fontSize(7.5).fillColor(COLORS.textLight)
     .text(
       'Коэффициенты определяют, какой процент текста найден в различных источниках. ' +
       'Высокие значения не означают плагиат — отчёт должен быть проанализирован экспертом.',
       { width: CONTENT_W }
     );

  doc.moveDown(0.5);

  const circles = [
    { label: 'КП1', value: scores.kp1,  hint: 'Подобие' },
    { label: 'КУ',  value: scores.ku,   hint: 'Уникальность' },
    { label: 'КЦ',  value: scores.kts,  hint: 'Цитирование' },
    { label: 'КСЦ', value: scores.ksts, hint: 'Законодательство' },
  ];

  const r      = 32;
  const startX = PAGE_MARGIN + 30;
  const step   = (CONTENT_W - 60) / 4;
  const cy     = doc.y + r + 5;

  for (let i = 0; i < circles.length; i++) {
    const cx = startX + i * step + step / 2;
    drawScoreCircle(doc, cx, cy, r, circles[i].value, circles[i].label, circles[i].hint);
  }

  doc.y = cy + r + 22;

  // Word / char count row
  doc.font('Regular').fontSize(9).fillColor(COLORS.text);
  const mid = PAGE_MARGIN + CONTENT_W / 2;
  doc.text(`Количество слов: ${scores.wordCount.toLocaleString('ru-RU')}`,
    PAGE_MARGIN, doc.y, { width: mid - PAGE_MARGIN, align: 'left' });
  doc.moveUp();
  doc.text(`Количество символов: ${scores.charCount.toLocaleString('ru-RU')}`,
    mid, doc.y, { width: mid - PAGE_MARGIN, align: 'right' });
}

function drawScoreCircle(
  doc: PDFKit.PDFDocument,
  cx: number, cy: number, r: number,
  value: number, label: string, hint: string
) {
  // Background ring
  doc.circle(cx, cy, r).lineWidth(5).stroke(COLORS.border);

  // Progress arc approximation — draw filled arc sector
  const angleFrac = (value / 100) * Math.PI * 2;
  const segments  = 60;
  const lineW     = 5;

  doc.save();
  for (let i = 0; i < segments; i++) {
    const frac = i / segments;
    if (frac > value / 100) break;
    const a1 = -Math.PI / 2 + frac * Math.PI * 2;
    const a2 = -Math.PI / 2 + ((i + 1) / segments) * Math.PI * 2;
    const x1 = cx + Math.cos(a1) * r;
    const y1 = cy + Math.sin(a1) * r;
    const x2 = cx + Math.cos(a2) * r;
    const y2 = cy + Math.sin(a2) * r;
    doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(lineW + 1).stroke(COLORS.primary);
  }
  doc.restore();

  // Percent text in center
  const pctStr = value.toFixed(1) + '%';
  doc.font('Bold').fontSize(11).fillColor(COLORS.primary)
     .text(pctStr, cx - r, cy - 7, { width: r * 2, align: 'center' });

  // Label below circle
  doc.font('Bold').fontSize(9).fillColor(COLORS.text)
     .text(label, cx - r, cy + r + 5, { width: r * 2, align: 'center' });

  doc.font('Regular').fontSize(6.5).fillColor(COLORS.textLight)
     .text(hint, cx - r, cy + r + 16, { width: r * 2, align: 'center' });
}

// ── Fraud block ───────────────────────────────────────────────────────────────

function renderFraudBlock(doc: PDFKit.PDFDocument, fraud: ReportFraud) {
  sectionHeader(doc, 'Тревога');

  if (fraud.isSuspicious) {
    const alertY = doc.y;
    doc.rect(PAGE_MARGIN, alertY, CONTENT_W, 18).fill('#FFEBEE');
    doc.font('Bold').fontSize(9).fillColor(COLORS.red)
       .text('⚠  Обнаружены признаки манипуляций с текстом', PAGE_MARGIN + 6, alertY + 4, { width: CONTENT_W - 12 });
    doc.y = alertY + 22;
  }

  const rows = [
    { label: 'Замена букв',              icon: 'ß', value: fraud.letterSubstitution },
    { label: 'Интервалы',                icon: '→', value: fraud.intervals },
    { label: 'Микропробелы',             icon: '·', value: fraud.microspaces },
    { label: 'Белые знаки',              icon: '□', value: fraud.whiteChars },
    { label: 'Парафразы (SmartMarks)',   icon: 'α', value: fraud.smartMarks },
  ];

  const rowH = 18;
  const tableY = doc.y;
  const colLabel = PAGE_MARGIN + 8;
  const colValue = PAGE_MARGIN + CONTENT_W - 40;

  // Table header
  doc.rect(PAGE_MARGIN, tableY, CONTENT_W, rowH).fill(COLORS.bgHeader);
  doc.font('Bold').fontSize(8).fillColor(COLORS.text)
     .text('ТИП МАНИПУЛЯЦИИ', colLabel, tableY + 5, { width: 160 });
  doc.text('НАЙДЕНО', colValue, tableY + 5, { width: 36, align: 'right' });

  let ry = tableY + rowH;
  for (let i = 0; i < rows.length; i++) {
    const bg = i % 2 === 0 ? '#FFFFFF' : COLORS.bg;
    doc.rect(PAGE_MARGIN, ry, CONTENT_W, rowH).fill(bg).stroke(COLORS.border);

    doc.font('Regular').fontSize(7.5).fillColor(COLORS.textLight)
       .text(rows[i].icon, colLabel, ry + 5, { width: 14 });
    doc.font('Regular').fontSize(8).fillColor(COLORS.text)
       .text(rows[i].label, colLabel + 18, ry + 5, { width: 200 });

    const valColor = rows[i].value > 0 ? COLORS.red : COLORS.green;
    doc.font('Bold').fontSize(9).fillColor(valColor)
       .text(String(rows[i].value), colValue, ry + 5, { width: 36, align: 'right' });

    ry += rowH;
  }

  doc.y = ry + 4;
}

// ── Sources table ─────────────────────────────────────────────────────────────

function renderSourcesTableHeader(doc: PDFKit.PDFDocument, sources: ReportSource[]) {
  if (sources.length === 0) return;

  sectionHeader(doc, 'Источники — 10 самых длинных фраз');

  const rowH = 16;
  const y0   = doc.y;

  doc.rect(PAGE_MARGIN, y0, CONTENT_W, rowH).fill(COLORS.bgHeader);
  doc.font('Bold').fontSize(7).fillColor(COLORS.text);
  doc.text('#',   PAGE_MARGIN + 4, y0 + 4, { width: 16 });
  doc.text('НАЗВАНИЕ И АДРЕС ИСТОЧНИКА (БАЗА)',    PAGE_MARGIN + 24, y0 + 4, { width: CONTENT_W - 120 });
  doc.text('СЛОВ (ФРАГМ.)',  PAGE_MARGIN + CONTENT_W - 95, y0 + 4, { width: 50, align: 'right' });
  doc.text('%',              PAGE_MARGIN + CONTENT_W - 40, y0 + 4, { width: 35, align: 'right' });

  doc.y = y0 + rowH;
}

function renderSourcesTable(doc: PDFKit.PDFDocument, sources: ReportSource[]) {
  if (sources.length === 0) return;

  doc.addPage();
  sectionHeader(doc, 'Источники (продолжение)');

  const groups: Array<{ label: string; color: string; items: ReportSource[] }> = [
    {
      label: 'Домашняя база данных',
      color: '#E3F2FD',
      items: sources.filter(s => s.dbType === 'internal'),
    },
    {
      label: 'Программа обмена базами данных',
      color: '#E8F5E9',
      items: sources.filter(s => s.dbType === 'exchange'),
    },
    {
      label: 'Интернет',
      color: '#FFF9C4',
      items: sources.filter(s => s.dbType === 'internet'),
    },
  ];

  const rowH  = 18;
  const padL  = PAGE_MARGIN;

  for (const group of groups) {
    if (group.items.length === 0) continue;

    const groupPct = group.items.reduce((s, i) => s + i.percent, 0).toFixed(2);
    const headerY  = doc.y;
    doc.rect(padL, headerY, CONTENT_W, rowH).fill(group.color);
    doc.font('Bold').fontSize(8).fillColor(COLORS.text)
       .text(`— ${group.label} (${groupPct}%) —`, padL + 8, headerY + 5, { width: CONTENT_W - 16 });
    doc.y = headerY + rowH;

    for (const src of group.items) {
      if (doc.y > 760) doc.addPage();

      const ry  = doc.y;
      const bg  = src.rank % 2 === 0 ? '#FAFAFA' : '#FFFFFF';
      doc.rect(padL, ry, CONTENT_W, rowH).fill(bg).stroke(COLORS.border);

      // Rank badge
      doc.rect(padL + 2, ry + 2, 18, 14).fill(COLORS.primary);
      doc.font('Bold').fontSize(7).fillColor('#FFFFFF')
         .text(String(src.rank), padL + 2, ry + 5, { width: 18, align: 'center' });

      // Title / URL
      const titleStr = src.url ? src.url : src.title;
      doc.font('Regular').fontSize(7.5).fillColor(COLORS.text)
         .text(truncate(titleStr, 70), padL + 24, ry + 3, { width: CONTENT_W - 120 });
      if (src.org) {
        doc.font('Regular').fontSize(6.5).fillColor(COLORS.textLight)
           .text(truncate(src.org, 55), padL + 24, ry + 11, { width: CONTENT_W - 120 });
      }

      // Matched words (fragments)
      doc.font('Regular').fontSize(8).fillColor(COLORS.text)
         .text(`${src.matchedWords} (${src.fragments})`,
           padL + CONTENT_W - 95, ry + 5, { width: 50, align: 'right' });

      // Percent
      doc.font('Bold').fontSize(9).fillColor(COLORS.primary)
         .text(`${src.percent}%`,
           padL + CONTENT_W - 40, ry + 5, { width: 35, align: 'right' });

      doc.y = ry + rowH;
    }

    doc.moveDown(0.5);
  }
}

// ── Excluded fragments ────────────────────────────────────────────────────────

function renderExcludedFragments(doc: PDFKit.PDFDocument, fragments: ExcludedFragment[]) {
  if (fragments.length === 0) return;

  if (doc.y > 680) doc.addPage();
  sectionHeader(doc, 'Исключённые фрагменты');

  const rowH = 20;
  const y0   = doc.y;
  doc.rect(PAGE_MARGIN, y0, CONTENT_W, rowH).fill(COLORS.bgHeader);
  doc.font('Bold').fontSize(7.5).fillColor(COLORS.text);
  doc.text('#',         PAGE_MARGIN + 4,               y0 + 6, { width: 18 });
  doc.text('СОДЕРЖАНИЕ', PAGE_MARGIN + 26,             y0 + 6, { width: CONTENT_W - 90 });
  doc.text('КОЛ-ВО СЛОВ', PAGE_MARGIN + CONTENT_W - 60, y0 + 6, { width: 55, align: 'right' });
  doc.y = y0 + rowH;

  fragments.forEach((frag, idx) => {
    if (doc.y > 760) doc.addPage();
    const ry = doc.y;
    const bg = idx % 2 === 0 ? '#FAFAFA' : '#FFFFFF';
    doc.rect(PAGE_MARGIN, ry, CONTENT_W, rowH).fill(bg).stroke(COLORS.border);
    doc.font('Regular').fontSize(7.5).fillColor(COLORS.text);
    doc.text(String(idx + 1), PAGE_MARGIN + 4, ry + 6, { width: 18 });
    doc.text(truncate(frag.content, 80), PAGE_MARGIN + 26, ry + 6, { width: CONTENT_W - 90 });
    doc.text(String(frag.wordCount), PAGE_MARGIN + CONTENT_W - 60, ry + 6, { width: 55, align: 'right' });
    doc.y = ry + rowH;
  });
}

// ── Highlighted text ──────────────────────────────────────────────────────────

function renderHighlightedText(
  doc: PDFKit.PDFDocument,
  spans: HighlightSpan[],
  sources: ReportSource[]
) {
  if (spans.length === 0) return;

  doc.addPage();
  sectionHeader(doc, 'Текст документа');

  // Legend
  const legendItems = [
    { color: COLORS.hlBorrowed, label: 'Заимствование (КП1)' },
    { color: COLORS.hlCitation, label: 'Цитирование (КЦ)' },
    { color: COLORS.hlLegal,    label: 'Законодательство (КСЦ)' },
    { color: COLORS.hlSmart,    label: 'Парафраз (SmartMark)' },
  ];
  let lx = PAGE_MARGIN;
  for (const item of legendItems) {
    doc.rect(lx, doc.y, 10, 10).fill(item.color).stroke(COLORS.border);
    doc.font('Regular').fontSize(7).fillColor(COLORS.text)
       .text(item.label, lx + 13, doc.y + 1, { continued: true, width: 110 });
    lx += 128;
  }
  doc.text('', { continued: false });
  doc.moveDown(0.8);

  // sourceId is available on HighlightSpan; sources are indexed by rank
  const sourceRankMap = new Map(sources.map(s => [`rank${s.rank}`, s.rank]));

  for (const span of spans) {
    if (doc.y > 770) doc.addPage();

    const hl = highlightColor(span.type);
    if (hl) {
      // Highlighted background approximation — just color the text
      doc.font('Regular').fontSize(8.5).fillColor(COLORS.text)
         .highlight(PAGE_MARGIN, doc.y, CONTENT_W, 11, { color: hl });
    }

    doc.font('Regular').fontSize(8.5).fillColor(COLORS.text)
       .text(span.text, { continued: true, lineBreak: true });
  }
  doc.text('', { continued: false });
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function sectionHeader(doc: PDFKit.PDFDocument, title: string) {
  const y = doc.y;
  doc.rect(PAGE_MARGIN, y, CONTENT_W, 20).fill(COLORS.bgHeader);
  doc.font('Bold').fontSize(10).fillColor(COLORS.primary)
     .text(title, PAGE_MARGIN + 8, y + 5, { width: CONTENT_W - 16 });
  doc.y = y + 24;
}

function highlightColor(type: HighlightSpan['type']): string | null {
  switch (type) {
    case 'borrowed':  return COLORS.hlBorrowed;
    case 'citation':  return COLORS.hlCitation;
    case 'legal':     return COLORS.hlLegal;
    case 'smartmark': return COLORS.hlSmart;
    default:          return null;
  }
}

function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
