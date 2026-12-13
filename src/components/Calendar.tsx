'use client';

import { useState } from 'react';
import { todayStr } from '@/lib/format';

interface Props {
  selected: string | null;
  onSelect: (d: string | null) => void;
  marks?: Record<string, number>;
  heat?: Record<string, number>;
  showHeat?: boolean;
}

const WEEK_HEAD = ['一', '二', '三', '四', '五', '六', '日'];

function firstOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 12, 0, 0);
}

export default function Calendar({ selected, onSelect, marks = {}, heat = {}, showHeat = false }: Props) {
  const [cursor, setCursor] = useState(() => firstOfMonth(new Date(`${todayStr()}T12:00:00`)));
  const today = todayStr();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1, 12);
  const offset = first.getDay() === 0 ? 6 : first.getDay() - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`
    ),
  ];

  const shift = (n: number) => setCursor(new Date(year, month + n, 1, 12));

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => shift(-1)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-muted hover:bg-rice"
          aria-label="上个月"
        >
          ‹
        </button>
        <div className="text-center">
          <p className="title-serif text-[17px] font-semibold">{year} 年 {month + 1} 月</p>
          {selected && <button onClick={() => onSelect(null)} className="text-[11px] text-[#9A7828] hover:underline">查看整月</button>}
        </div>
        <button
          onClick={() => shift(1)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-muted hover:bg-rice"
          aria-label="下个月"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted">
        {WEEK_HEAD.map((w) => <div key={w} className="py-1">{w}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />;
          const isToday = d === today;
          const isSelected = d === selected;
          const count = marks[d] || 0;
          const h = heat[d];
          const heatBg = showHeat && h !== undefined
            ? h >= 4 ? '#F5C85B' : h >= 3 ? '#FADD98' : h >= 2 ? '#FFEEBE' : h >= 1 ? '#FFF6DC' : '#F6F1E6'
            : undefined;
          return (
            <button
              key={d}
              onClick={() => onSelect(isSelected ? null : d)}
              className={`relative flex aspect-square items-center justify-center rounded-[11px] text-[12px] transition-all ${
                isSelected
                  ? 'bg-goose font-bold text-[#4A3A1B] shadow-tiny'
                  : isToday
                    ? 'bg-cream font-bold text-[#8B6A1E] ring-1 ring-goose'
                    : 'hover:bg-rice'
              } ${showHeat ? 'border border-line/60' : ''}`}
              style={heatBg && !isSelected ? { background: heatBg } : undefined}
            >
              {Number(d.slice(-2))}
              {count > 0 && !isSelected && (
                <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-[#E7A79E]" />
              )}
            </button>
          );
        })}
      </div>
      {showHeat && (
        <div className="mt-4 flex items-center justify-end gap-1.5 text-[10px] text-muted">
          少
          {['#F6F1E6', '#FFF6DC', '#FFEEBE', '#FADD98', '#F5C85B'].map((c) => (
            <span key={c} className="h-3 w-3 rounded-[3px] border border-line/60" style={{ background: c }} />
          ))}
          多
        </div>
      )}
    </div>
  );
}
