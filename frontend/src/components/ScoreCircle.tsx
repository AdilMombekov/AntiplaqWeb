import React from 'react';

interface ScoreCircleProps {
  label: string;       // КП1 / КУ / КЦ / КСЦ
  hint?: string;       // Подобие / Уникальность / Цитирование / Законодательство
  value: number;       // 0..100
  color?: string;      // stroke color
  size?: number;       // px, default 128
}

// Stroke-dasharray прогресс-дуга
export default function ScoreCircle({
  label,
  hint,
  value,
  color = '#1565C0',
  size = 128,
}: ScoreCircleProps) {
  const strokeWidth = 9;
  const r = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * r;
  const clampedVal = Math.max(0, Math.min(100, value));
  const offset = circumference - (clampedVal / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-label={`${label}: ${value}%`}
        >
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
          />
          {/* Progress */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-lg font-bold leading-none"
            style={{ color }}
          >
            {clampedVal.toFixed(2)}%
          </span>
        </div>
      </div>

      <span className="text-sm font-semibold text-gray-800">{label}</span>
      {hint && (
        <span className="text-[11px] text-gray-500 text-center leading-tight max-w-[100px]">
          {hint}
        </span>
      )}
    </div>
  );
}
