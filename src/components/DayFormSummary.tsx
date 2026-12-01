import React, { useMemo } from 'react';
import { Pick } from '../types';
import {
  ALL_DETAILED_SPORTS,
  classifyDetailedPickSport,
  getDetailedSportMeta,
} from '../utils/sportUtils';
import {
  formatEuroSigned,
  getPickProfit,
  isPickLost,
  isPickSettled,
  isPickWon,
  isStandardBetPick,
} from '../utils/pickDisplay';

interface DayFormSummaryProps {
  picks: Pick[];
  dayIso: string;
  dayLabel?: string;
  accentColor: string;
}

function getLocalIso(dateTime?: string): string {
  if (!dateTime) return '';
  try {
    const d = new Date(dateTime);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  } catch {
    // fallback
  }
  return dateTime.slice(0, 10);
}

export const DayFormSummary: React.FC<DayFormSummaryProps> = ({
  picks,
  dayIso,
  dayLabel,
  accentColor,
}) => {
  const summary = useMemo(() => {
    const dayPicks = picks.filter(
      (p) => isStandardBetPick(p) && getLocalIso(p.dateTime) === dayIso
    );
    const settled = dayPicks.filter((p) => isPickSettled(p.status));
    const wins = settled.filter((p) => isPickWon(p.status)).length;
    const losses = settled.filter((p) => isPickLost(p.status)).length;
    const pending = dayPicks.length - settled.length;
    const profit = settled.reduce((acc, p) => acc + getPickProfit(p), 0);

    const bySport = ALL_DETAILED_SPORTS.map((sportKey) => {
      const spPicks = dayPicks.filter((p) => classifyDetailedPickSport(p) === sportKey);
      if (spPicks.length === 0) return null;
      const spSettled = spPicks.filter((p) => isPickSettled(p.status));
      const spWins = spSettled.filter((p) => isPickWon(p.status)).length;
      const spLosses = spSettled.filter((p) => isPickLost(p.status)).length;
      const spPending = spPicks.length - spSettled.length;
      const spProfit = spSettled.reduce((acc, p) => acc + getPickProfit(p), 0);
      const meta = getDetailedSportMeta(sportKey);
      return {
        sportKey,
        label: meta.shortLabel,
        emoji: meta.emoji,
        total: spPicks.length,
        wins: spWins,
        losses: spLosses,
        pending: spPending,
        profit: spProfit,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      total: dayPicks.length,
      wins,
      losses,
      pending,
      profit,
      hasSettled: settled.length > 0,
      bySport,
    };
  }, [picks, dayIso]);

  if (summary.total === 0) return null;

  const formattedDate =
    dayLabel ||
    (() => {
      const parts = dayIso.split('-');
      return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dayIso;
    })();

  return (
    <>
      {/* Version Téléphone (< md) : une seule ligne ● Forme ⚽ 1 W 1 P */}
      <div className="flex md:hidden items-center gap-2.5 px-2.5 py-1.5 rounded-[10px] border border-[#1d1d21] bg-[#0e0e11] whitespace-nowrap overflow-x-auto no-scrollbar">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#c3ccdb] shrink-0">
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: accentColor }}
          />
          <span>Forme</span>
        </span>
        {summary.bySport.map((sp) => (
          <span
            key={sp.sportKey}
            className="inline-flex items-center gap-1.5 mono text-[11.5px] font-black tabular-nums shrink-0"
          >
            <span className="text-[12.5px] leading-none" aria-hidden="true">
              {sp.emoji}
            </span>
            {sp.wins > 0 && (
              <span className="inline-flex items-center gap-[3px]">
                <span className="text-white">{sp.wins}</span>
                <span className="text-[#34d399]">W</span>
              </span>
            )}
            {sp.losses > 0 && (
              <span className="inline-flex items-center gap-[3px]">
                <span className="text-white">{sp.losses}</span>
                <span className="text-[#f87171]">L</span>
              </span>
            )}
            {sp.pending > 0 && (
              <span className="inline-flex items-center gap-[3px]">
                <span className="text-white">{sp.pending}</span>
                <span className="text-[#fbbf24]">P</span>
              </span>
            )}
            {sp.wins === 0 && sp.losses === 0 && sp.pending === 0 && (
              <span className="inline-flex items-center gap-[3px]">
                <span className="text-white">{sp.total}</span>
                <span className="text-[#94a3b8]">V</span>
              </span>
            )}
          </span>
        ))}
      </div>

      {/* Version Tablette & PC (md+) : complète inchangée */}
      <div
        style={{ borderColor: `${accentColor}40` }}
        className="hidden md:flex w-full rounded-xl bg-[#151518] border px-3 py-2 flex-wrap items-center justify-between gap-2 text-[11.5px]"
      >
        {/* Tout (Forme globale du jour passé) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold text-white inline-flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            <span>Forme du jour</span>
            <span className="mono text-[10.5px] font-bold text-[#9aa7bd]">({formattedDate})</span>
          </span>

          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#0e0e11] border border-[#27272c] mono font-black tabular-nums">
            <span className="text-[#cbd5e1] font-sans font-bold text-[11px]">Tout :</span>
            <span className="inline-flex items-center gap-[2px]">
              <span className="text-white">{summary.wins}</span>
              <span className="text-emerald-400">W</span>
            </span>
            <span className="text-[#52525b]">/</span>
            <span className="inline-flex items-center gap-[2px]">
              <span className="text-white">{summary.losses}</span>
              <span className="text-red-400">L</span>
            </span>
            {summary.pending > 0 && <span className="text-[#fbbf24]">· {summary.pending}P</span>}
            {summary.hasSettled && (
              <span className={summary.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                ({formatEuroSigned(summary.profit)})
              </span>
            )}
          </div>
        </div>

        {/* Uniquement les sports réellement joués ce jour-là */}
        {summary.bySport.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {summary.bySport.map((sp) => (
              <div
                key={sp.sportKey}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1d1d21] border border-[#24324a] mono text-[11px] font-black tabular-nums"
              >
                <span aria-hidden="true">{sp.emoji}</span>
                <span className="font-sans font-bold text-[#e2e8f0]">{sp.label}</span>
                <span className="inline-flex items-center gap-[2px]">
                  <span className="text-white">{sp.wins}</span>
                  <span className="text-emerald-400">W</span>
                </span>
                <span className="text-[#52525b]">/</span>
                <span className="inline-flex items-center gap-[2px]">
                  <span className="text-white">{sp.losses}</span>
                  <span className="text-red-400">L</span>
                </span>
                {sp.pending > 0 && <span className="text-[#fbbf24]">{sp.pending}P</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
