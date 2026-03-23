import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, FileText, AlertTriangle, CheckCircle, Download,
  ExternalLink, Bot, Eye, Calendar, FileCheck
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { reportsAPI } from '../api/client';

interface HighlightSegment {
  text: string;
  type: 'original' | 'borrowed' | 'citation';
  source?: string;
  similarity?: number;
}

interface Source {
  title: string;
  url?: string;
  similarity: number;
  count: number;
}

interface ReportData {
  report: {
    id: string;
    documentId: string;
    originality: number;
    borrowing: number;
    citation: number;
    aiProbability: number;
    hasSuspiciousFormatting: boolean;
    sources: Source[];
    highlightedText: HighlightSegment[];
    createdAt: string;
  };
  document: {
    id: string;
    originalName: string;
    fileSize: number;
    wordCount: number;
    charCount: number;
    createdAt: string;
  };
}

function CircularProgress({
  value,
  color,
  label,
  size = 100
}: {
  value: number;
  color: string;
  label: string;
  size?: number;
}) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="10"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-gray-900">{value}%</span>
        </div>
      </div>
      <span className="mt-2 text-sm font-medium text-gray-700">{label}</span>
    </div>
  );
}

function HighlightedText({ segments }: { segments: HighlightSegment[] }) {
  if (!segments || segments.length === 0) {
    return <p className="text-gray-500 italic">Текст недоступен</p>;
  }

  return (
    <div className="text-sm leading-relaxed font-mono whitespace-pre-wrap break-words">
      {segments.map((seg, i) => {
        if (seg.type === 'borrowed') {
          return (
            <span
              key={i}
              className="bg-red-100 border-b-2 border-red-400 rounded-sm cursor-help"
              title={`Заимствование: ${seg.source} (${Math.round((seg.similarity || 0) * 100)}%)`}
            >
              {seg.text}
            </span>
          );
        }
        if (seg.type === 'citation') {
          return (
            <span
              key={i}
              className="bg-amber-100 border-b-2 border-amber-400 rounded-sm cursor-help"
              title={`Цитирование: ${seg.source}`}
            >
              {seg.text}
            </span>
          );
        }
        return <span key={i}>{seg.text}</span>;
      })}
    </div>
  );
}

function SkeletonReport() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 bg-gray-200 rounded w-1/3"></div>
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-40 bg-gray-200 rounded-xl"></div>
        ))}
      </div>
      <div className="h-64 bg-gray-200 rounded-xl"></div>
    </div>
  );
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatFileSize(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

export default function Report() {
  const { documentId } = useParams<{ documentId: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['report', documentId],
    queryFn: async () => {
      const response = await reportsAPI.get(documentId!);
      return response.data as ReportData;
    },
    enabled: !!documentId
  });

  const handleDownload = () => {
    if (!data) return;
    const { report, document: doc } = data;
    const content = `
ОТЧЁТ О ПРОВЕРКЕ УНИКАЛЬНОСТИ
==============================

Документ: ${doc.originalName}
Дата проверки: ${formatDate(report.createdAt)}
Слов: ${doc.wordCount || '—'}

РЕЗУЛЬТАТЫ:
-----------
Оригинальность: ${report.originality}%
Заимствования: ${report.borrowing}%
Цитирования: ${report.citation}%
ИИ-генерация: ${Math.round(report.aiProbability * 100)}%
Подозрительное форматирование: ${report.hasSuspiciousFormatting ? 'Обнаружено' : 'Не обнаружено'}

ИСТОЧНИКИ:
----------
${report.sources.map((s, i) => `${i + 1}. ${s.title} — ${s.similarity.toFixed(1)}%`).join('\n') || 'Источники не найдены'}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_${doc.originalName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <Link to="/dashboard" className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Назад в кабинет
        </Link>

        {isLoading && <SkeletonReport />}

        {error && (
          <div className="card text-center py-12">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Отчёт не найден</h2>
            <p className="text-gray-600 mb-6">Не удалось загрузить отчёт. Попробуйте снова.</p>
            <Link to="/dashboard" className="btn-primary">
              В личный кабинет
            </Link>
          </div>
        )}

        {data && (
          <div className="fade-in space-y-6">
            {/* Header */}
            <div className="card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FileCheck className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-gray-900">{data.document.originalName}</h1>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(data.report.createdAt)}
                      </span>
                      {data.document.wordCount > 0 && (
                        <span>{data.document.wordCount} слов</span>
                      )}
                      <span>{formatFileSize(data.document.fileSize)}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleDownload}
                  className="btn-outline text-sm"
                >
                  <Download className="w-4 h-4" />
                  Скачать отчёт
                </button>
              </div>
            </div>

            {/* Main Stats */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Результаты проверки</h2>

              <div className="flex flex-wrap justify-around gap-8 mb-8">
                <CircularProgress
                  value={data.report.originality}
                  color="#16a34a"
                  label="Оригинальность"
                  size={120}
                />
                <CircularProgress
                  value={data.report.borrowing}
                  color="#dc2626"
                  label="Заимствования"
                  size={120}
                />
                <CircularProgress
                  value={data.report.citation}
                  color="#d97706"
                  label="Цитирования"
                  size={120}
                />
              </div>

              {/* Color Bar */}
              <div className="flex rounded-full overflow-hidden h-4 mb-4">
                {data.report.originality > 0 && (
                  <div
                    className="bg-green-500 transition-all"
                    style={{ width: `${data.report.originality}%` }}
                    title={`Оригинальность: ${data.report.originality}%`}
                  />
                )}
                {data.report.borrowing > 0 && (
                  <div
                    className="bg-red-500 transition-all"
                    style={{ width: `${data.report.borrowing}%` }}
                    title={`Заимствования: ${data.report.borrowing}%`}
                  />
                )}
                {data.report.citation > 0 && (
                  <div
                    className="bg-amber-500 transition-all"
                    style={{ width: `${data.report.citation}%` }}
                    title={`Цитирования: ${data.report.citation}%`}
                  />
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full" />
                  <span className="text-gray-700">Оригинальный текст</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full" />
                  <span className="text-gray-700">Заимствования</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-amber-500 rounded-full" />
                  <span className="text-gray-700">Цитирования</span>
                </div>
              </div>
            </div>

            {/* AI Detection & Formatting Alerts */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className={`rounded-xl border p-4 flex items-start gap-3 ${
                data.report.aiProbability > 0.5
                  ? 'bg-orange-50 border-orange-200'
                  : 'bg-gray-50 border-gray-200'
              }`}>
                <Bot className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                  data.report.aiProbability > 0.5 ? 'text-orange-500' : 'text-gray-400'
                }`} />
                <div>
                  <div className="font-medium text-gray-900 text-sm">Детектор ИИ-текста</div>
                  <div className={`text-sm mt-0.5 ${
                    data.report.aiProbability > 0.5 ? 'text-orange-700' : 'text-gray-600'
                  }`}>
                    {data.report.aiProbability > 0.7
                      ? 'Высокая вероятность ИИ-генерации'
                      : data.report.aiProbability > 0.4
                      ? 'Возможны признаки ИИ-генерации'
                      : 'Признаков ИИ-генерации не обнаружено'
                    }
                    {' '}({Math.round(data.report.aiProbability * 100)}%)
                  </div>
                </div>
              </div>

              <div className={`rounded-xl border p-4 flex items-start gap-3 ${
                data.report.hasSuspiciousFormatting
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-gray-50 border-gray-200'
              }`}>
                <AlertTriangle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                  data.report.hasSuspiciousFormatting ? 'text-yellow-500' : 'text-gray-400'
                }`} />
                <div>
                  <div className="font-medium text-gray-900 text-sm">Анализ форматирования</div>
                  <div className={`text-sm mt-0.5 ${
                    data.report.hasSuspiciousFormatting ? 'text-yellow-700' : 'text-gray-600'
                  }`}>
                    {data.report.hasSuspiciousFormatting
                      ? 'Обнаружено подозрительное форматирование'
                      : 'Подозрительного форматирования не обнаружено'
                    }
                  </div>
                </div>
              </div>
            </div>

            {/* Sources */}
            {data.report.sources.length > 0 && (
              <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Источники ({data.report.sources.length})
                </h2>
                <div className="space-y-3">
                  {data.report.sources.map((source, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                      <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold text-red-700">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">{source.title}</div>
                        {source.url && (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary-600 hover:underline flex items-center gap-1 mt-0.5"
                          >
                            {source.url}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <div className="text-sm font-bold text-red-600">{source.similarity.toFixed(1)}%</div>
                        <div className="text-xs text-gray-500">{source.count} совп.</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Highlighted Text */}
            {data.report.highlightedText.length > 0 && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Eye className="w-5 h-5 text-primary-600" />
                    Текст с разметкой
                  </h2>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <span className="w-3 h-3 bg-green-200 rounded-sm inline-block"></span>
                      Оригинал
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-3 h-3 bg-red-200 rounded-sm inline-block"></span>
                      Заимствование
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-3 h-3 bg-amber-200 rounded-sm inline-block"></span>
                      Цитирование
                    </span>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 max-h-96 overflow-y-auto">
                  <HighlightedText segments={data.report.highlightedText} />
                </div>
              </div>
            )}

            {/* Summary */}
            <div className={`card border-l-4 ${
              data.report.originality >= 80
                ? 'border-l-green-500 bg-green-50'
                : data.report.originality >= 60
                ? 'border-l-amber-500 bg-amber-50'
                : 'border-l-red-500 bg-red-50'
            }`}>
              <div className="flex items-start gap-3">
                {data.report.originality >= 80 ? (
                  <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">
                    {data.report.originality >= 80
                      ? 'Высокий уровень оригинальности'
                      : data.report.originality >= 60
                      ? 'Средний уровень оригинальности'
                      : 'Низкий уровень оригинальности'
                    }
                  </h3>
                  <p className="text-sm text-gray-700">
                    {data.report.originality >= 80
                      ? `Текст демонстрирует высокую степень оригинальности (${data.report.originality}%). Найдено незначительное количество заимствований.`
                      : data.report.originality >= 60
                      ? `Уровень оригинальности (${data.report.originality}%) соответствует минимальным требованиям. Рекомендуется доработать отдельные фрагменты.`
                      : `Уровень оригинальности (${data.report.originality}%) ниже допустимого. Необходимо существенно переработать текст.`
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
