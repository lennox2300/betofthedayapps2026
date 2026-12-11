import React, { useEffect, useMemo, useState } from 'react';
import { SuperBankerItem, SuperBankerSport } from '../types';
import {
  ArchivedSuperBankerMonth,
  MANAGED_SUPER_BANKER_SPORTS,
  SuperBankerArchiveStore,
  computeSuperBankerStats,
  getCurrentMonthKey,
  getLocalDateIsoFromDateTime,
  getLocalMonthKeyFromIso,
  getSuperBankerProfit,
  isSuperBankerSettled,
  normalizeSuperBankerSport,
} from '../utils/superBankerArchive';
import { getSuperBankerSportMeta } from '../utils/superBankerUtils';
import { getSeasonInfoForMonthKey } from '../utils/seasonArchive';
import { slicePagedFormSequence } from '../utils/pickDisplay';
import { UsSportIcon } from './UsSportIcon';

interface SuperBankerRecapCardsProps {
  settledItems: SuperBankerItem[];
  archives: SuperBankerArchiveStore;
  targetMonthKey?: string;
  allowGlobalOnLeftCard?: boolean;
  accentColor?: string;
}

function formatCompactExactEuro(value: number): string {
  const clean = parseFloat(value.toFixed(2));
  const sign = clean >= 0 ? '+' : '';
  return `${sign}${clean.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export const SuperBankerRecapCards: React.FC<SuperBankerRecapCardsProps> = ({
  settledItems,
  archives,
  targetMonthKey,
  allowGlobalOnLeftCard = true,
  accentColor = '#fbbf24',
}) => {
  const [leftPeriod, setLeftPeriod] = useState<'month' | 'global'>('month');
  const [rightSport, setRightSport] = useState<'All' | SuperBankerSport>('All');

  useEffect(() => {
    setLeftPeriod('month');
    setRightSport('All');
  }, [targetMonthKey]);

  const resolvedMonthKey = targetMonthKey || getCurrentMonthKey();

  const settledAll = useMemo(
    () =>
      settledItems
        .filter((it) => isSuperBankerSettled(it))
        .sort(
          (a, b) =>
            new Date(b.dateTime || b.createdAt).getTime() -
            new Date(a.dateTime || a.createdAt).getTime()
        ),
    [settledItems]
  );

  const settledMonth = useMemo(
    () =>
      settledAll.filter(
        (it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt) === resolvedMonthKey
      ),
    [settledAll, resolvedMonthKey]
  );

  const archivedMonthSnapshot: ArchivedSuperBankerMonth | null = useMemo(() => {
    if (settledMonth.length > 0) return null;
    const sInfo = getSeasonInfoForMonthKey(resolvedMonthKey);
    const arch = archives[sInfo.seasonId]?.months?.[resolvedMonthKey];
    return arch && arch.settledCount > 0 ? arch : null;
  }, [settledMonth.length, resolvedMonthKey, archives]);

  const isGlobalMode = allowGlobalOnLeftCard && leftPeriod === 'global';

  const archivedGlobalExtras = useMemo(() => {
    if (!isGlobalMode) return [];
    const liveMonths = new Set(
      settledAll.map((it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt))
    );
    const extras: ArchivedSuperBankerMonth[] = [];
    for (const season of Object.values(archives) as Array<{
      months?: Record<string, ArchivedSuperBankerMonth>;
    }>) {
      for (const [mKey, mData] of Object.entries(season.months || {}) as Array<
        [string, ArchivedSuperBankerMonth]
      >) {
        if (liveMonths.has(mKey)) continue;
        if (mData && mData.settledCount > 0) extras.push(mData);
      }
    }
    return extras;
  }, [isGlobalMode, settledAll, archives]);

  const leftStats = useMemo(() => {
    if (isGlobalMode) {
      return computeSuperBankerStats(settledAll, archivedGlobalExtras, 'All');
    }
    if (archivedMonthSnapshot) {
      return computeSuperBankerStats([], [archivedMonthSnapshot], 'All');
    }
    return computeSuperBankerStats(settledMonth, [], 'All');
  }, [isGlobalMode, settledAll, archivedGlobalExtras, archivedMonthSnapshot, settledMonth]);

  const sportsRows = useMemo(() => {
    return MANAGED_SUPER_BANKER_SPORTS.map((sKey) => {
      const meta = getSuperBankerSportMeta(sKey);
      const sp = leftStats.bySport[sKey];
      const wl = sp.wins + sp.losses;
      const winrate = wl > 0 ? Math.round((sp.wins / wl) * 100) : 0;
      const recentForm = slicePagedFormSequence(sp.recentOutcomes, sp.count, 10, 6);
      return {
        key: sKey,
        sport: sKey === 'sport_us' ? 'Multisport' : meta.label,
        emoji: meta.emoji,
        count: sp.count,
        profit: sp.profit,
        winrate,
        recentForm,
      };
    });
  }, [leftStats]);

  // Carte droite : Bilan du mois · Mois Année (Semaine 1..4 + Fin du mois)
  const { monthlyWeeks, monthlyTotalProfit, monthTitle, fullMonthOnly } = useMemo(() => {
    const [yearStr, monthStr] = resolvedMonthKey.split('-');
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = (parseInt(monthStr, 10) || new Date().getMonth() + 1) - 1;

    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const todayIso = getLocalDateIsoFromDateTime(today.toISOString());

    const refDate = new Date(year, month, 1, 12, 0, 0, 0);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const rawMonthLabel = refDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const title = rawMonthLabel.charAt(0).toUpperCase() + rawMonthLabel.slice(1);
    const rawMonthOnly = refDate.toLocaleDateString('fr-FR', { month: 'long' });
    const fullMonth = rawMonthOnly.charAt(0).toUpperCase() + rawMonthOnly.slice(1);

    const weekdayShort = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const fmtShort = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

    const allDays = Array.from({ length: daysInMonth }, (_, idx) => {
      const dayNum = idx + 1;
      const d = new Date(year, month, dayNum, 12, 0, 0, 0);
      const iso = getLocalDateIsoFromDateTime(d.toISOString());
      const isFuture = iso > todayIso;

      let count = 0;
      let dayProfit = 0;

      if (archivedMonthSnapshot) {
        const dStat = archivedMonthSnapshot.days?.[dayNum];
        if (rightSport === 'All') {
          count = dStat?.count || 0;
          dayProfit = dStat?.profit || 0;
        } else if (rightSport === 'sport_us') {
          const spUs = dStat?.bySport?.sport_us;
          const spAutre = dStat?.bySport?.autre;
          count = (spUs?.count || 0) + (spAutre?.count || 0);
          dayProfit = (spUs?.profit || 0) + (spAutre?.profit || 0);
        } else {
          const spStat = dStat?.bySport?.[rightSport];
          count = spStat?.count || 0;
          dayProfit = spStat?.profit || 0;
        }
      } else {
        const daySettled = settledMonth.filter((it) => {
          if (getLocalDateIsoFromDateTime(it.dateTime || it.createdAt) !== iso) return false;
          if (rightSport !== 'All' && normalizeSuperBankerSport(it.sport) !== rightSport) {
            return false;
          }
          return true;
        });
        count = daySettled.length;
        dayProfit = daySettled.reduce((acc, it) => acc + getSuperBankerProfit(it), 0);
      }

      return {
        dayNum,
        label: weekdayShort[d.getDay()],
        dateObj: d,
        iso,
        isToday: iso === todayIso,
        isFuture,
        count,
        profit: dayProfit,
      };
    });

    const weeks: Array<{
      key: string;
      title: string;
      rangeLabel: string;
      hasToday: boolean;
      profit: number;
      count: number;
      days: typeof allDays;
    }> = [];

    for (let w = 0; w < 4; w++) {
      const slice = allDays.slice(w * 7, (w + 1) * 7);
      if (slice.length === 0) break;
      const firstD = slice[0].dateObj;
      const lastD = slice[slice.length - 1].dateObj;
      weeks.push({
        key: `week-${w + 1}`,
        title: `Semaine ${w + 1}`,
        rangeLabel: `${fmtShort(firstD)} – ${fmtShort(lastD)}`,
        hasToday: slice.some((d) => d.isToday),
        profit: slice.reduce((acc, d) => acc + d.profit, 0),
        count: slice.reduce((acc, d) => acc + d.count, 0),
        days: slice,
      });
    }

    const extraDays = allDays.slice(28);
    if (extraDays.length > 0) {
      const firstD = extraDays[0].dateObj;
      const lastD = extraDays[extraDays.length - 1].dateObj;
      weeks.push({
        key: 'week-extra',
        title: 'Fin du mois',
        rangeLabel:
          extraDays.length === 1 ? fmtShort(firstD) : `${fmtShort(firstD)} – ${fmtShort(lastD)}`,
        hasToday: extraDays.some((d) => d.isToday),
        profit: extraDays.reduce((acc, d) => acc + d.profit, 0),
        count: extraDays.reduce((acc, d) => acc + d.count, 0),
        days: extraDays,
      });
    }

    const total = allDays.reduce((acc, d) => acc + d.profit, 0);
    return {
      monthlyWeeks: weeks,
      monthlyTotalProfit: total,
      monthTitle: title,
      fullMonthOnly: fullMonth,
    };
  }, [settledMonth, resolvedMonthKey, archivedMonthSnapshot, rightSport]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
      {/* CARTE GAUCHE : Super Banker · Vue par sport */}
      <div
        style={{ borderColor: `${accentColor}40` }}
        className="rounded-2xl bg-[#151518] border p-3.5 sm:p-4 flex flex-col"
      >
        <div className="space-y-3 flex-1 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: accentColor }}
              />
              <h3 className="text-[13.5px] sm:text-[14.5px] font-extrabold text-white truncate">
                Super Banker · Vue par sport
              </h3>
            </div>

            {allowGlobalOnLeftCard && (
              <div className="inline-flex items-center gap-0.5 p-[2px] rounded-lg bg-[#0e0e11] border border-[#27272c] shrink-0">
                {([
                  { id: 'month' as const, label: fullMonthOnly },
                  { id: 'global' as const, label: 'Global' },
                ]).map((opt) => {
                  const active = leftPeriod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLeftPeriod(opt.id)}
                      style={
                        active
                          ? { backgroundColor: accentColor, color: '#111827' }
                          : undefined
                      }
                      className={`min-h-[24px] px-2 rounded-[6px] text-[10.5px] sm:text-[11px] font-extrabold transition cursor-pointer select-none whitespace-nowrap ${
                        active ? '' : 'text-[#cbd5e1] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2 cases hautes : PROFIT [MOIS / GLOBAL] + RÉUSSITE */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-2.5 sm:px-3 py-2 text-center">
              <span className="block mono text-[9px] sm:text-[9.5px] font-bold text-[#cbd5e1] uppercase tracking-wider whitespace-nowrap">
                {isGlobalMode ? 'PROFIT GLOBAL' : `PROFIT ${fullMonthOnly.toUpperCase()}`}
              </span>
              <span
                className={`block mono text-[16px] sm:text-[18px] font-black mt-0.5 tabular-nums ${
                  leftStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {leftStats.profit >= 0 ? '+' : ''}
                {leftStats.profit.toLocaleString('fr-FR', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                })}{' '}
                €
              </span>
            </div>
            <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-3 py-2 text-center">
              <span className="block mono text-[9.5px] font-bold text-[#cbd5e1] uppercase tracking-wider">
                RÉUSSITE
              </span>
              <span
                style={{ color: accentColor }}
                className="block mono text-[16px] sm:text-[18px] font-black mt-0.5 tabular-nums"
              >
                {leftStats.winrate}%
              </span>
            </div>
          </div>

          {/* Tableau visuel par sport : Sport | Profit | Succès | Vol | Forme */}
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2.5 sm:p-3 flex-1 flex flex-col">
            <div className="grid grid-cols-[30px_60px_40px_24px_minmax(0,1fr)] sm:grid-cols-[0.40fr_0.82fr_0.72fr_0.52fr_1.45fr] gap-1 sm:gap-2 items-center pb-2 border-b border-[#27272c] mono text-[9px] sm:text-[10px] font-bold text-[#cbd5e1] uppercase tracking-wider shrink-0">
              <span>Sport</span>
              <span className="text-right">Profit</span>
              <span className="text-right">Succès</span>
              <span className="text-right">Vol</span>
              <span className="text-right">Forme</span>
            </div>

            <div className="divide-y divide-[#1d1d21] flex-1 flex flex-col justify-between">
              {sportsRows.map((sp) => (
                <div
                  key={sp.key}
                  className="grid grid-cols-[30px_60px_40px_24px_minmax(0,1fr)] sm:grid-cols-[0.40fr_0.82fr_0.72fr_0.52fr_1.45fr] gap-1 sm:gap-2 items-center py-2 mono text-[11px] sm:text-[12.5px] tabular-nums"
                >
                  <div
                    title={sp.sport}
                    aria-label={sp.sport}
                    className="flex items-center justify-start min-w-0"
                  >
                    {sp.key === 'sport_us' ? (
                      <UsSportIcon size="sm" title="Multisport" />
                    ) : (
                      <span className="text-[15px] leading-none shrink-0">{sp.emoji}</span>
                    )}
                  </div>

                  <span
                    className={`text-right font-black whitespace-nowrap ${
                      sp.count === 0
                        ? 'text-[#9aa7bd]'
                        : sp.profit >= 0
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {formatCompactExactEuro(sp.profit)}€
                  </span>

                  <span
                    className={`text-right font-bold ${
                      sp.count === 0 ? 'text-[#9aa7bd]' : 'text-white'
                    }`}
                  >
                    {sp.winrate}%
                  </span>

                  <span className="text-right font-bold text-[#e2e8f0]">{sp.count}</span>

                  <div className="flex items-center justify-end gap-[2px] min-[360px]:gap-[3px] sm:gap-[5px]">
                    {Array.from({ length: 10 }).map((_, dotIdx) => {
                      const item =
                        dotIdx < sp.recentForm.length ? sp.recentForm[dotIdx] : null;
                      return (
                        <span
                          key={dotIdx}
                          title={item ? item.outcome : '—'}
                          className={`w-[6px] h-[6px] min-[360px]:w-[7px] min-[360px]:h-[7px] sm:w-[9px] sm:h-[9px] rounded-full shrink-0 ${
                            !item
                              ? 'bg-[#27272c]'
                              : item.outcome === 'W'
                              ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.45)]'
                              : item.outcome === 'L'
                              ? 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.45)]'
                              : 'bg-slate-400'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CARTE DROITE : Bilan du mois · Mois Année */}
      <div
        style={{ borderColor: `${accentColor}40` }}
        className="rounded-2xl bg-[#151518] border p-3.5 sm:p-4 flex flex-col"
      >
        <div className="space-y-2.5 flex-1 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h3 className="text-[13.5px] sm:text-[14.5px] font-extrabold text-white truncate">
                Bilan du mois · {monthTitle}
              </h3>

              <div className="inline-flex items-center gap-0.5 p-[2px] rounded-lg bg-[#0e0e11] border border-[#27272c] shrink-0">
                <button
                  type="button"
                  onClick={() => setRightSport('All')}
                  style={
                    rightSport === 'All'
                      ? { backgroundColor: accentColor, color: '#111827' }
                      : undefined
                  }
                  className={`min-h-[24px] px-2 rounded-[6px] text-[10.5px] sm:text-[11px] font-extrabold transition cursor-pointer select-none whitespace-nowrap ${
                    rightSport === 'All' ? '' : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  Global
                </button>
                {MANAGED_SUPER_BANKER_SPORTS.map((spOpt) => {
                  const active = rightSport === spOpt;
                  const sMeta = getSuperBankerSportMeta(spOpt);
                  return (
                    <button
                      key={spOpt}
                      type="button"
                      title={spOpt === 'sport_us' ? 'Multisport' : sMeta.label}
                      aria-label={spOpt === 'sport_us' ? 'Multisport' : sMeta.label}
                      onClick={() =>
                        setRightSport((curr) => (curr === spOpt ? 'All' : spOpt))
                      }
                      style={
                        active
                          ? { backgroundColor: accentColor, color: '#111827' }
                          : undefined
                      }
                      className={`min-h-[24px] px-1.5 rounded-[6px] text-[11px] font-extrabold transition cursor-pointer select-none whitespace-nowrap inline-flex items-center justify-center ${
                        active ? '' : 'text-[#cbd5e1] hover:text-white'
                      }`}
                    >
                      {spOpt === 'sport_us' ? (
                        <UsSportIcon size="sm" title="Multisport" />
                      ) : (
                        sMeta.emoji
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <span
              className={`mono text-[12px] font-black tabular-nums shrink-0 ${
                monthlyTotalProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatCompactExactEuro(monthlyTotalProfit)} €
            </span>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-between">
            {monthlyWeeks.map((wk) => (
              <div
                key={wk.key}
                className={`rounded-xl bg-[#09090b] border p-2.5 space-y-1.5 ${
                  wk.hasToday ? 'border-[#ffcc4d]/40' : 'border-[#27272c]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`font-extrabold truncate ${
                        wk.hasToday ? 'text-[#ffcc4d]' : 'text-[#e8edf5]'
                      }`}
                    >
                      {wk.title}
                    </span>
                    <span className="mono text-[10px] text-[#cbd5e1] whitespace-nowrap">
                      · {wk.rangeLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 mono tabular-nums">
                    <span className="text-[10px] font-bold text-[#cbd5e1]">
                      {wk.count} ticket{wk.count > 1 ? 's' : ''}
                    </span>
                    <span
                      className={`text-[12px] font-black ${
                        wk.count === 0
                          ? 'text-[#9aa7bd]'
                          : wk.profit >= 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }`}
                    >
                      {wk.count === 0 ? '0 €' : `${formatCompactExactEuro(wk.profit)} €`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {wk.days.map((wd) => (
                    <div
                      key={wd.iso}
                      className={`rounded-lg px-0.5 sm:px-1 py-1 text-center border min-w-0 ${
                        wd.isToday
                          ? 'bg-[#ffcc4d]/15 border-[#ffcc4d]/50'
                          : 'bg-[#151518] border-[#1d1d21]'
                      }`}
                    >
                      <span
                        className={`block mono text-[8px] sm:text-[8.5px] font-bold uppercase tracking-tight leading-none whitespace-nowrap ${
                          wd.isToday ? 'text-[#ffcc4d]' : 'text-[#cbd5e1]'
                        }`}
                      >
                        {wd.label} {wd.dayNum}
                      </span>
                      <span
                        className={`block mono text-[8.5px] min-[375px]:text-[9px] sm:text-[10px] font-black tracking-tighter mt-1 leading-none tabular-nums truncate ${
                          wd.count === 0
                            ? 'text-[#64748b]'
                            : wd.profit >= 0
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
                        {wd.count === 0 ? '—' : `${formatCompactExactEuro(wd.profit)}€`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
