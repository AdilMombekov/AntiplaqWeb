import React from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';

export interface FraudData {
  letterSubstitution: number;
  intervals: number;
  microspaces: number;
  whiteChars: number;
  smartMarks: number;
  isSuspicious: boolean;
}

interface FraudAlertProps {
  fraud: FraudData;
}

const ROWS = [
  {
    key: 'letterSubstitution' as const,
    icon: 'ß',
    label: 'Замена букв',
    hint: 'Смешение кириллицы и латиницы в словах',
  },
  {
    key: 'intervals' as const,
    icon: '→',
    label: 'Интервалы',
    hint: 'Нестандартные пробелы между словами',
  },
  {
    key: 'microspaces' as const,
    icon: '·',
    label: 'Микропробелы',
    hint: 'Невидимые нулевые символы (U+200B и др.)',
  },
  {
    key: 'whiteChars' as const,
    icon: '□',
    label: 'Белые знаки',
    hint: 'Скрытый текст (белый цвет на белом фоне)',
  },
  {
    key: 'smartMarks' as const,
    icon: 'α',
    label: 'Парафразы (SmartMarks)',
    hint: 'Семантически похожие фрагменты',
  },
] as const;

export default function FraudAlert({ fraud }: FraudAlertProps) {
  return (
    <div className="space-y-3">
      {/* Alert banner */}
      {fraud.isSuspicious ? (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <span className="text-sm font-semibold text-red-700">
            Обнаружены признаки манипуляций с текстом
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
          <span className="text-sm font-semibold text-green-700">
            Манипуляции с текстом не обнаружены
          </span>
        </div>
      )}

      {/* Rows table */}
      <div className="rounded-xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[2rem_1fr_3.5rem] bg-blue-50 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
          <span />
          <span>Тип манипуляции</span>
          <span className="text-right">Найдено</span>
        </div>

        {ROWS.map((row, idx) => {
          const count = fraud[row.key];
          const isHit = count > 0;
          return (
            <div
              key={row.key}
              className={`grid grid-cols-[2rem_1fr_3.5rem] items-center px-4 py-2.5 text-sm
                ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                border-t border-gray-100`}
            >
              {/* Icon */}
              <span className="text-base text-gray-400 font-mono">{row.icon}</span>

              {/* Label + hint */}
              <div>
                <span className={`font-medium ${isHit ? 'text-red-700' : 'text-gray-800'}`}>
                  {row.label}
                </span>
                <p className="text-[11px] text-gray-400 leading-tight">{row.hint}</p>
              </div>

              {/* Count badge */}
              <div className="text-right">
                <span
                  className={`inline-block min-w-[1.5rem] text-center text-xs font-bold px-1.5 py-0.5 rounded
                    ${isHit
                      ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                    }`}
                >
                  {count}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
