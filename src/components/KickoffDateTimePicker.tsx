import React from 'react';
import { getLocalDateTimeString } from '../utils/pickDisplay';

interface KickoffDateTimePickerProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (nextLocalDateTime: string) => void;
  theme?: 'light-inputs' | 'dark-inputs';
  compact?: boolean;
  required?: boolean;
  showPresets?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const QUICK_TIMES = ['18:00', '18:30', '20:00', '20:45', '21:00'];

export const KickoffDateTimePicker: React.FC<KickoffDateTimePickerProps> = ({
  id,
  label,
  value,
  onChange,
  theme = 'light-inputs',
  compact = false,
  required = false,
  showPresets = true,
}) => {
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)
    ? value
    : getLocalDateTimeString();

  const [datePart, timePartRaw] = normalized.split('T');
  const [hourPart = '20', minutePart = '00'] = (timePartRaw || '20:00').split(':');
  const safeHour = HOURS.includes(hourPart) ? hourPart : '20';
  const safeMinute = MINUTES.includes(minutePart.slice(0, 2)) ? minutePart.slice(0, 2) : '00';

  const emit = (nextDate: string, nextHour: string, nextMinute: string) => {
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(nextDate) ? nextDate : datePart;
    onChange(`${cleanDate}T${nextHour}:${nextMinute}`);
  };

  const controlBaseClass =
    theme === 'light-inputs'
      ? `bg-white border border-[#cbd5e1] text-[#111827] font-mono font-bold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 transition ${
          compact ? 'min-h-[38px] text-[13px] rounded-[8px] px-2.5 py-1' : 'min-h-[46px] text-[15px] sm:text-[16px] rounded-[10px] px-3 py-2'
        }`
      : `bg-[#0e0e11] border border-[#313137] text-white font-mono font-bold focus:outline-none focus:border-[#fbbf24] transition ${
          compact ? 'min-h-[34px] text-[12px] rounded-md px-2 py-1' : 'min-h-[42px] text-[13px] rounded-lg px-2.5 py-1.5'
        }`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className={`block uppercase tracking-wider font-bold ${
            theme === 'light-inputs'
              ? compact
                ? 'text-[12px] text-[#e8edf5]'
                : 'text-[14px] sm:text-[15px] text-[#e8edf5]'
              : 'text-[11px] text-[#c3ccdb]'
          }`}
        >
          {label}
        </label>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 items-center">
        <input
          id={id}
          type="date"
          required={required}
          value={datePart}
          onChange={(e) => {
            if (e.target.value) {
              emit(e.target.value, safeHour, safeMinute);
            }
          }}
          className={`w-full min-w-0 ${controlBaseClass}`}
        />

        <select
          aria-label="Heure du match"
          value={safeHour}
          onChange={(e) => emit(datePart, e.target.value, safeMinute)}
          className={`cursor-pointer ${controlBaseClass}`}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}h
            </option>
          ))}
        </select>

        <select
          aria-label="Minutes du match"
          value={safeMinute}
          onChange={(e) => emit(datePart, safeHour, e.target.value)}
          className={`cursor-pointer ${controlBaseClass}`}
        >
          {MINUTES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {showPresets && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10.5px] font-mono text-[#9aa7bd]">Heures rapides :</span>
          {QUICK_TIMES.map((qt) => {
            const [qh, qm] = qt.split(':');
            const isSelected = safeHour === qh && safeMinute === qm;
            return (
              <button
                key={qt}
                type="button"
                onClick={() => emit(datePart, qh, qm)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#fbbf24] border-[#fbbf24] text-[#111827]'
                    : 'bg-[#1d1d21] border-[#313137] text-[#cbd5e1] hover:text-white hover:border-[#fbbf24]/60'
                }`}
              >
                {qt}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
