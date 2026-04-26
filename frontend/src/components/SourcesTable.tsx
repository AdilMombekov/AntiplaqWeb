import React, { useState } from 'react';
import { ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';

export interface SourceEntry {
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

interface SourcesTableProps {
  sources: SourceEntry[];
}

const DB_GROUPS: {
  key: SourceEntry['dbType'];
  label: string;
  bgHeader: string;
  textHeader: string;
}[] = [
  { key: 'internal',  label: 'Домашняя база данных',             bgHeader: 'bg-blue-50',   textHeader: 'text-blue-700' },
  { key: 'exchange',  label: 'Программа обмена базами данных',   bgHeader: 'bg-green-50',  textHeader: 'text-green-700' },
  { key: 'internet',  label: 'Интернет',                         bgHeader: 'bg-amber-50',  textHeader: 'text-amber-700' },
];

function RankBadge({ rank }: { rank: number }) {
  return (
    <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-700 text-white text-xs font-bold flex-shrink-0">
      {rank}
    </span>
  );
}

function SourceRow({ src, even }: { src: SourceEntry; even: boolean }) {
  const isInternet = src.dbType === 'internet';
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 text-sm ${even ? 'bg-gray-50' : 'bg-white'} border-t border-gray-100`}>
      <RankBadge rank={src.rank} />

      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-900 truncate">
          {isInternet && src.url ? (
            <a
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-700 hover:underline"
            >
              <span className="truncate">{src.url}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </a>
          ) : (
            src.title
          )}
        </div>
        {src.org && (
          <div className="text-[11px] text-gray-400 truncate">{src.org}</div>
        )}
        {src.date && (
          <div className="text-[11px] text-gray-400">{src.date}</div>
        )}
      </div>

      {/* Words (fragments) */}
      <div className="text-right flex-shrink-0 w-24 text-xs text-gray-600">
        <span className="font-semibold text-gray-800">{src.matchedWords}</span>
        <span className="text-gray-400"> ({src.fragments})</span>
      </div>

      {/* Percent */}
      <div className="text-right flex-shrink-0 w-14">
        <span className="font-bold text-blue-700">{src.percent.toFixed(2)}%</span>
      </div>
    </div>
  );
}

function GroupSection({
  group,
  items,
}: {
  group: typeof DB_GROUPS[number];
  items: SourceEntry[];
}) {
  const [open, setOpen] = useState(true);
  const groupPct = items.reduce((s, i) => s + i.percent, 0).toFixed(2);

  return (
    <div className="rounded-xl border border-gray-200 overflow-hidden">
      {/* Group header */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between px-4 py-2.5 ${group.bgHeader} ${group.textHeader} font-semibold text-sm`}
      >
        <span>— {group.label} ({groupPct}%) —</span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {/* Column headers */}
      {open && (
        <>
          <div className="grid grid-cols-[2.5rem_1fr_6rem_3.5rem] gap-2 px-4 py-1.5 bg-gray-100 text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
            <span>#</span>
            <span>Источник</span>
            <span className="text-right">Слов (фрагм.)</span>
            <span className="text-right">%</span>
          </div>

          {items.map((src, idx) => (
            <SourceRow key={src.rank} src={src} even={idx % 2 === 0} />
          ))}
        </>
      )}
    </div>
  );
}

export default function SourcesTable({ sources }: SourcesTableProps) {
  if (!sources || sources.length === 0) {
    return (
      <p className="text-sm text-gray-500 italic py-4 text-center">
        Совпадения с источниками не найдены
      </p>
    );
  }

  const totalPct = sources.reduce((s, src) => s + src.percent, 0).toFixed(2);

  return (
    <div className="space-y-4">
      {/* Summary */}
      <p className="text-xs text-gray-500">
        Найдено совпадений: <strong>{sources.length}</strong> источников —{' '}
        <strong>{totalPct}%</strong> текста
      </p>

      {/* Groups */}
      {DB_GROUPS.map(group => {
        const items = sources.filter(s => s.dbType === group.key);
        if (items.length === 0) return null;
        return <GroupSection key={group.key} group={group} items={items} />;
      })}
    </div>
  );
}
