import React, { useState } from 'react';
import type { SourceEntry } from './SourcesTable';

export interface HighlightSpan {
  text: string;
  type: 'original' | 'borrowed' | 'citation' | 'legal' | 'smartmark';
  sourceId?: string;
  source?: string;      // legacy field from old API
  similarity?: number;  // legacy
}

interface HighlightedTextProps {
  spans: HighlightSpan[];
  sources?: SourceEntry[];
}

// Color scheme matching StrikePlagiarism
const TYPE_STYLES: Record<HighlightSpan['type'], string> = {
  original:  '',
  borrowed:  'bg-red-100 border-b-2 border-red-400',
  citation:  'bg-green-100 border-b-2 border-green-400',
  legal:     'bg-blue-100 border-b-2 border-blue-400',
  smartmark: 'bg-gray-200 border-b-2 border-gray-400',
};

const TYPE_LABEL: Record<HighlightSpan['type'], string> = {
  original:  '',
  borrowed:  'Заимствование',
  citation:  'Цитирование',
  legal:     'Законодательство',
  smartmark: 'Парафраз (SmartMark)',
};

const LEGEND = [
  { type: 'borrowed'  as const, label: 'Заимствование',      color: 'bg-red-200' },
  { type: 'citation'  as const, label: 'Цитирование',         color: 'bg-green-200' },
  { type: 'legal'     as const, label: 'Законодательство',    color: 'bg-blue-200' },
  { type: 'smartmark' as const, label: 'Парафраз',            color: 'bg-gray-300' },
];

interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  text: string;
}

export default function HighlightedText({ spans, sources = [] }: HighlightedTextProps) {
  const [tooltip, setTooltip] = useState<TooltipState>({ visible: false, x: 0, y: 0, text: '' });

  if (!spans || spans.length === 0) {
    return <p className="text-gray-400 italic text-sm">Текст недоступен</p>;
  }

  // Build sourceId → title map from sources array
  const srcMap = new Map<string, string>(
    sources.map(s => [`rank${s.rank}`, s.title || s.url || `Источник ${s.rank}`])
  );

  function tooltipText(span: HighlightSpan): string {
    const label = TYPE_LABEL[span.type];
    if (!label) return '';
    const srcTitle = span.sourceId
      ? (srcMap.get(span.sourceId) ?? span.source ?? '')
      : (span.source ?? '');
    return srcTitle ? `${label}: ${srcTitle}` : label;
  }

  function handleMouseEnter(e: React.MouseEvent, span: HighlightSpan) {
    const text = tooltipText(span);
    if (!text) return;
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setTooltip({
      visible: true,
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
      text,
    });
  }

  function handleMouseLeave() {
    setTooltip(t => ({ ...t, visible: false }));
  }

  return (
    <div className="relative">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4 text-xs">
        {LEGEND.map(item => (
          <span key={item.type} className="flex items-center gap-1.5">
            <span className={`inline-block w-3 h-3 rounded-sm border border-gray-300 ${item.color}`} />
            {item.label}
          </span>
        ))}
      </div>

      {/* Text */}
      <div className="text-sm leading-relaxed font-mono whitespace-pre-wrap break-words">
        {spans.map((span, i) => {
          const style = TYPE_STYLES[span.type];
          if (!style) return <span key={i}>{span.text}</span>;

          return (
            <span
              key={i}
              className={`${style} rounded-sm cursor-help`}
              onMouseEnter={e => handleMouseEnter(e, span)}
              onMouseLeave={handleMouseLeave}
            >
              {span.text}
            </span>
          );
        })}
      </div>

      {/* Tooltip — fixed position via portal-lite */}
      {tooltip.visible && (
        <div
          className="fixed z-50 bg-gray-900 text-white text-xs rounded px-2 py-1 pointer-events-none shadow-lg max-w-xs"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)',
          }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
