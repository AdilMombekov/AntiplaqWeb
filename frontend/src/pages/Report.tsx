import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, Download, FileText, Calendar,
  Hash, Building2, User, FileCheck, Eye
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ScoreCircle from '../components/ScoreCircle';
import FraudAlert from '../components/FraudAlert';
import SourcesTable from '../components/SourcesTable';
import HighlightedText from '../components/HighlightedText';
import { reportsAPI } from '../api/client';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ReportMetadata {
  title: string;
  authors: Array<{ name: string; customId?: string }>;
  organization: string;
  department: string;
  supervisor?: string;
  docType: string;
  documentId: string;
  reportDate: string;
}

interface ReportScores {
  kp1: number;
  ku: number;
  kts: number;
  ksts: number;
  wordCount: number;
  charCount: number;
}

interface FraudData {
  letterSubstitution: number;
  intervals: number;
  microspaces: number;
  whiteChars: number;
  smartMarks: number;
  isSuspicious: boolean;
}

interface SourceEntry {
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

interface HighlightSpan {
  text: string;
  type: 'original' | 'borrowed' | 'citation' | 'legal' | 'smartmark';
  sourceId?: string;
  source?: string;
  similarity?: number;
}

interface FullReportData {
  metadata: ReportMetadata;
  scores: ReportScores;
  fraud: FraudData;
  sources: SourceEntry[];
  highlightedText: HighlightSpan[];
  excludedFragments: Array<{ content: string; wordCount: number }>;
  document: {
    id: string;
    originalName: string;
    fileSize: number;
    status: string;
    createdAt: string;
  };
  // legacy
  report: {
    id: string;
    documentId: string;
    originality: number;
    borrowing: number;
    citation: number;
    aiProbability: number;
    hasSuspiciousFormatting: boolean;
    createdAt: string;
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(s: string) {
  return new Date(s).toLocaleDateString('ru-RU', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatFileSize(bytes: number) {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

const DOC_TYPE_LABELS: Record<string, string> = {
  dissertation: 'Диссертация',
  article:      'Статья',
  coursework:   'Курсовая',
  other:        'Документ',
};

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-28 bg-gray-200 rounded-2xl" />
      <div className="h-44 bg-gray-200 rounded-2xl" />
      <div className="h-40 bg-gray-200 rounded-2xl" />
      <div className="h-64 bg-gray-200 rounded-2xl" />
    </div>
  );
}

// ── MetadataBlock ─────────────────────────────────────────────────────────────

function MetadataBlock({ meta, doc }: { meta: ReportMetadata; doc: FullReportData['document'] }) {
  const typeLabel = DOC_TYPE_LABELS[meta.docType] ?? 'Документ';

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
      {/* Title bar */}
      <div className="bg-blue-700 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileCheck className="w-5 h-5 text-blue-200" />
          <h1 className="text-white font-semibold text-base leading-snug line-clamp-1">
            {meta.title || doc.originalName}
          </h1>
        </div>
        <span className="text-xs bg-gray-400 text-white px-2 py-0.5 rounded whitespace-nowrap">
          Отчёт не был оценен
        </span>
      </div>

      {/* Three columns */}
      <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-100 text-sm">
        {/* ДОКУМЕНТ */}
        <div className="p-4 space-y-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Документ</p>
          <MetaRow icon={<FileText className="w-3.5 h-3.5" />} label="Тип" value={typeLabel} />
          {meta.authors.length > 0 && (
            <MetaRow icon={<User className="w-3.5 h-3.5" />} label="Автор"
              value={meta.authors.map(a => a.name).join(', ')} />
          )}
          {meta.supervisor && (
            <MetaRow icon={<User className="w-3.5 h-3.5" />} label="Науч. рук." value={meta.supervisor} />
          )}
          <MetaRow icon={<Hash className="w-3.5 h-3.5" />} label="ID"
            value={meta.documentId.slice(0, 12) + '…'} mono />
        </div>

        {/* ОРГАНИЗАЦИЯ */}
        <div className="p-4 space-y-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Организация</p>
          {meta.organization
            ? <MetaRow icon={<Building2 className="w-3.5 h-3.5" />} label="Название" value={meta.organization} />
            : <p className="text-gray-400 text-xs italic">Не указана</p>}
          {meta.department && (
            <MetaRow icon={<Building2 className="w-3.5 h-3.5" />} label="Подразделение" value={meta.department} />
          )}
        </div>

        {/* ОТЧЁТ */}
        <div className="p-4 space-y-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Отчёт</p>
          <MetaRow icon={<Calendar className="w-3.5 h-3.5" />} label="Дата" value={formatDate(meta.reportDate)} />
          <MetaRow icon={<FileText className="w-3.5 h-3.5" />} label="Файл" value={doc.originalName} />
          <MetaRow icon={<Hash className="w-3.5 h-3.5" />} label="Размер" value={formatFileSize(doc.fileSize)} />
        </div>
      </div>
    </div>
  );
}

function MetaRow({ icon, label, value, mono = false }: {
  icon: React.ReactNode; label: string; value: string; mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-gray-400 mt-0.5 flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <span className="text-gray-500 text-[11px]">{label}: </span>
        <span className={`text-gray-900 text-xs font-medium break-words ${mono ? 'font-mono' : ''}`}>
          {value || '—'}
        </span>
      </div>
    </div>
  );
}

// ── ScoresBlock ───────────────────────────────────────────────────────────────

function ScoresBlock({ scores }: { scores: ReportScores }) {
  const CIRCLES = [
    { label: 'КП1',  hint: 'Подобие',         value: scores.kp1,  color: '#DC2626' },
    { label: 'КУ',   hint: 'Уникальность',     value: scores.ku,   color: '#16A34A' },
    { label: 'КЦ',   hint: 'Цитирование',      value: scores.kts,  color: '#D97706' },
    { label: 'КСЦ',  hint: 'Законодательство', value: scores.ksts, color: '#1565C0' },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
      <h2 className="text-sm font-bold text-blue-700 uppercase tracking-wide mb-1">
        Объём найденных подобий
      </h2>
      <p className="text-xs text-gray-500 mb-6">
        Коэффициенты показывают, какой процент текста найден в различных источниках.
        Высокие значения не означают плагиат — отчёт должен быть проанализирован экспертом.
      </p>

      <div className="flex flex-wrap justify-around gap-6 mb-6">
        {CIRCLES.map(c => (
          <ScoreCircle key={c.label} label={c.label} hint={c.hint} value={c.value} color={c.color} size={130} />
        ))}
      </div>

      {/* Progress bar */}
      <div className="flex rounded-full overflow-hidden h-3 mb-3">
        {scores.kp1  > 0 && <div className="bg-red-500"    style={{ width: `${scores.kp1}%`  }} title={`КП1 ${scores.kp1}%`}  />}
        {scores.kts  > 0 && <div className="bg-amber-400"  style={{ width: `${scores.kts}%`  }} title={`КЦ ${scores.kts}%`}   />}
        {scores.ksts > 0 && <div className="bg-blue-500"   style={{ width: `${scores.ksts}%` }} title={`КСЦ ${scores.ksts}%`} />}
        {scores.ku   > 0 && <div className="bg-green-500"  style={{ width: `${scores.ku}%`   }} title={`КУ ${scores.ku}%`}    />}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        <LegendDot color="bg-red-500"   label={`КП1 — Подобие (${scores.kp1}%)`} />
        <LegendDot color="bg-amber-400" label={`КЦ — Цитирование (${scores.kts}%)`} />
        <LegendDot color="bg-blue-500"  label={`КСЦ — Законодательство (${scores.ksts}%)`} />
        <LegendDot color="bg-green-500" label={`КУ — Уникальность (${scores.ku}%)`} />
      </div>

      {/* Word / char count */}
      <div className="flex gap-6 mt-4 pt-4 border-t border-gray-100 text-sm text-gray-700">
        <span>Слов: <strong>{scores.wordCount.toLocaleString('ru-RU')}</strong></span>
        <span>Символов: <strong>{scores.charCount.toLocaleString('ru-RU')}</strong></span>
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
      {label}
    </span>
  );
}

// ── Main Report page ──────────────────────────────────────────────────────────

export default function Report() {
  const { documentId } = useParams<{ documentId: string }>();
  const [pdfLoading, setPdfLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'sources' | 'text'>('sources');

  const { data, isLoading, error } = useQuery({
    queryKey: ['report', documentId],
    queryFn: async () => {
      const res = await reportsAPI.get(documentId!);
      return res.data as FullReportData;
    },
    enabled: !!documentId,
    // Poll while document is still processing
    refetchInterval: (query) => {
      const status = (query.state.data as FullReportData | undefined)?.document?.status;
      return status === 'processing' || status === 'pending' ? 2000 : false;
    },
  });

  const handleDownloadPdf = async () => {
    if (!documentId) return;
    setPdfLoading(true);
    try {
      const res = await reportsAPI.getPdf(documentId);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `report_${documentId.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('PDF download failed', e);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleDownloadJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `report_${documentId?.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Назад в кабинет
        </Link>

        {isLoading && <Skeleton />}

        {error && (
          <div className="bg-white border border-red-200 rounded-2xl p-10 text-center">
            <p className="text-red-600 font-semibold mb-4">Не удалось загрузить отчёт</p>
            <Link to="/dashboard" className="btn-primary">В личный кабинет</Link>
          </div>
        )}

        {data && (
          <div className="space-y-5">
            {/* ── 1. Metadata block ── */}
            <MetadataBlock meta={data.metadata} doc={data.document} />

            {/* ── Download buttons ── */}
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleDownloadPdf}
                disabled={pdfLoading}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                <Download className="w-4 h-4" />
                {pdfLoading ? 'Генерация PDF…' : 'Скачать PDF'}
              </button>
              <button
                onClick={handleDownloadJson}
                className="btn-outline flex items-center gap-2 text-sm"
              >
                <Download className="w-4 h-4" />
                Экспорт JSON
              </button>
            </div>

            {/* ── 2. Scores block ── */}
            <ScoresBlock scores={data.scores} />

            {/* ── 3. Fraud / Тревога ── */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
              <h2 className="text-sm font-bold text-blue-700 uppercase tracking-wide mb-4">
                Тревога — Anti-Fraud
              </h2>
              <FraudAlert fraud={data.fraud} />
            </div>

            {/* ── 4 & 5. Sources + Text tabs ── */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              {/* Tab nav */}
              <div className="flex border-b border-gray-200">
                <TabBtn active={activeTab === 'sources'} onClick={() => setActiveTab('sources')}>
                  <FileText className="w-4 h-4" /> Источники ({data.sources.length})
                </TabBtn>
                <TabBtn active={activeTab === 'text'} onClick={() => setActiveTab('text')}>
                  <Eye className="w-4 h-4" /> Текст с разметкой
                </TabBtn>
              </div>

              <div className="p-6">
                {activeTab === 'sources' && (
                  <SourcesTable sources={data.sources} />
                )}
                {activeTab === 'text' && (
                  <div className="max-h-[600px] overflow-y-auto pr-1">
                    <HighlightedText
                      spans={data.highlightedText}
                      sources={data.sources}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* ── Excluded fragments ── */}
            {data.excludedFragments && data.excludedFragments.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
                <h2 className="text-sm font-bold text-blue-700 uppercase tracking-wide mb-4">
                  Исключённые фрагменты
                </h2>
                <div className="space-y-2">
                  {data.excludedFragments.map((f, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm bg-gray-50 rounded-xl p-3">
                      <span className="font-bold text-gray-400 text-xs w-6 text-right flex-shrink-0">{i + 1}</span>
                      <span className="text-gray-700 flex-1">{f.content}</span>
                      <span className="text-gray-400 text-xs whitespace-nowrap">{f.wordCount} слов</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function TabBtn({
  active, onClick, children
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors
        ${active
          ? 'border-blue-600 text-blue-700 bg-blue-50'
          : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
        }`}
    >
      {children}
    </button>
  );
}
