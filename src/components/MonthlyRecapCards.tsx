import React, { useEffect, useMemo, useState } from 'react';
import { Pick } from '../types';
import { UsSportIcon } from './UsSportIcon';
import {
  ALL_MANAGED_SPORTS,
  CORE_DETAILED_SPORTS,
  DYNAMIC_DETAILED_SPORTS,
  PUBLIC_DETAILED_SPORTS,
  PUBLIC_MANAGED_SPORTS,
  DetailedSportCategory,
  MainSportCategory,
  classifyDetailedPickSport,
  classifyPickSport,
  getDetailedSportMeta,
  getMainSportLabel,
} from '../utils/sportUtils';
import {
  RubriqueKey,
  comparePicksChronologicalAsc,
  formatCompactExactEuro,
  getCurrentParisMonthKey,
  getParisDateIso,
  getParisMonthKey,
  getParisTodayIso,
  getPickOutcomeCode,
  getPickProfit,
  isPickLost,
  isPickSettled,
  isPickVoid,
  isPickWon,
  roundEuroCents,
  slicePagedFormSequence,
} from '../utils/pickDisplay';
import {
  ArchivedMonthData,
  ArchivedOutcomeEntry,
  ArchivedSeasonRecord,
  SeasonArchiveStore,
  getSeasonInfoForMonthKey,
  loadSeasonArchives,
  mergeArchivedMonthForScope,
  resolveArchivedOutcome,
} from '../utils/seasonArchive';
import { useSiteConfig } from '../utils/siteBranding';

export type RecapVisibilityFilter = 'all' | 'public' | 'vip';
export type LeftCardPeriodScope = 'month' | 'global';

interface MonthlyRecapCardsProps {
  rubrique: RubriqueKey | 'ALL';
  displayName: string;
  accentColor: string;
  /** Standard picks belonging to this profile across all sports and months */
  picks: Pick[];
  /** Target month in 'YYYY-MM' format (defaults to current month) */
  targetMonthKey?: string;
  /** Allow switching the left card between target month (default) and Global all-time */
  allowGlobalOnLeftCard?: boolean;
  /** Optional controlled visibility filter (used on Tipsters page to sync KPIs & Dynamique) */
  visibilityFilter?: RecapVisibilityFilter;
  onVisibilityChange?: (next: RecapVisibilityFilter) => void;
  /** Optional archived season store so cards seamlessly display purged past seasons */
  seasonArchives?: SeasonArchiveStore;
  /** Hide the Forme dots column on the Stats page (already shown above & in sport tabs) */
  hideSportFormDots?: boolean;
}

function getLocalDateIso(dateTime?: string): string {
  return getParisDateIso(dateTime);
}

function getLocalMonthKey(dateTime?: string): string {
  return getParisMonthKey(dateTime);
}

function getCurrentMonthKey(): string {
  return getCurrentParisMonthKey();
}

export const MonthlyRecapCards: React.FC<MonthlyRecapCardsProps> = ({
  rubrique,
  displayName,
  accentColor,
  picks,
  targetMonthKey,
  allowGlobalOnLeftCard = true,
  visibilityFilter: controlledVisibility,
  onVisibilityChange,
  seasonArchives: passedArchives,
  hideSportFormDots = false,
}) => {
  const siteConfig = useSiteConfig();
  const [internalVisibility, setInternalVisibility] = useState<RecapVisibilityFilter>('all');
  const [leftPeriod, setLeftPeriod] = useState<LeftCardPeriodScope>('month');
  const [rightSport, setRightSport] = useState<'All' | MainSportCategory>('All');

  useEffect(() => {
    setInternalVisibility('all');
    setLeftPeriod('month');
    setRightSport('All');
  }, [rubrique, targetMonthKey]);

  const effectiveVisibility: RecapVisibilityFilter =
    rubrique === 'PUBLIC'
      ? 'public'
      : rubrique === 'VIP'
      ? 'vip'
      : controlledVisibility !== undefined
      ? controlledVisibility
      : internalVisibility;

  const handleVisibilityChange = (next: RecapVisibilityFilter) => {
    if (onVisibilityChange) {
      onVisibilityChange(next);
    } else {
      setInternalVisibility(next);
    }
  };

  const resolvedMonthKey = targetMonthKey || getCurrentMonthKey();
  const seasonArchives = useMemo(
    () => passedArchives ?? loadSeasonArchives(),
    [passedArchives, picks, resolvedMonthKey]
  );

  // Filter picks by space/visibility (Public = public only, VIP = vip only, ALL = toggleable)
  const visibilityFilteredPicks = useMemo(() => {
    return picks.filter((p) => {
      if (rubrique === 'PUBLIC') return p.isPublic === true;
      if (rubrique === 'VIP') return p.isPublic !== true;
      if (effectiveVisibility === 'public') return p.isPublic === true;
      if (effectiveVisibility === 'vip') return p.isPublic !== true;
      return true;
    });
  }, [picks, rubrique, effectiveVisibility]);

  // All settled live picks for this visibility
  const settledAll = useMemo(() => {
    return visibilityFilteredPicks
      .filter((p) => isPickSettled(p.status))
      .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  }, [visibilityFilteredPicks]);

  // Settled live picks restricted to the target month (e.g. Novembre 2026)
  const settledMonth = useMemo(() => {
    return settledAll.filter((p) => getLocalMonthKey(p.dateTime) === resolvedMonthKey);
  }, [settledAll, resolvedMonthKey]);

  // Archived snapshot for the target month (used when a closed season's raw picks were purged)
  const archivedMonthSummary = useMemo(() => {
    if (settledMonth.length > 0) return null;
    const sInfo = getSeasonInfoForMonthKey(resolvedMonthKey);
    const archMonth: ArchivedMonthData | undefined =
      seasonArchives[sInfo.seasonId]?.months?.[resolvedMonthKey];
    if (!archMonth) return null;
    const merged = mergeArchivedMonthForScope(archMonth, rubrique, effectiveVisibility);
    return merged.totalSettled > 0 ? merged : null;
  }, [settledMonth.length, resolvedMonthKey, seasonArchives, rubrique, effectiveVisibility]);

  // Left card uses target month by default, or Global (live + archived seasons) if toggled
  const isGlobalMode = allowGlobalOnLeftCard && leftPeriod === 'global';
  const leftCardLivePicks = isGlobalMode ? settledAll : settledMonth;

  const archivedGlobalExtras = useMemo(() => {
    if (!isGlobalMode) return [];
    const liveMonthKeys = new Set(settledAll.map((p) => getLocalMonthKey(p.dateTime)));
    const extraSummaries = [];
    for (const season of Object.values(seasonArchives) as ArchivedSeasonRecord[]) {
      for (const [mKey, mData] of Object.entries(season.months || {}) as Array<[string, ArchivedMonthData]>) {
        if (liveMonthKeys.has(mKey)) continue;
        const merged = mergeArchivedMonthForScope(mData, rubrique, effectiveVisibility);
        if (merged.totalSettled > 0) extraSummaries.push(merged);
      }
    }
    return extraSummaries;
  }, [isGlobalMode, settledAll, seasonArchives, rubrique, effectiveVisibility]);

  // Left card KPIs
  const leftStats = useMemo(() => {
    if (!isGlobalMode && archivedMonthSummary) {
      return {
        totalSettled: archivedMonthSummary.totalSettled,
        wins: archivedMonthSummary.wins,
        losses: archivedMonthSummary.losses,
        profit: archivedMonthSummary.profit,
        winrate: archivedMonthSummary.winrate,
      };
    }

    const totalSettled =
      leftCardLivePicks.length +
      archivedGlobalExtras.reduce((acc, e) => acc + e.totalSettled, 0);
    const wlPicks = leftCardLivePicks.filter((p) => !isPickVoid(p.status));
    const wins =
      wlPicks.filter((p) => isPickWon(p.status)).length +
      archivedGlobalExtras.reduce((acc, e) => acc + e.wins, 0);
    const losses =
      wlPicks.filter((p) => isPickLost(p.status)).length +
      archivedGlobalExtras.reduce((acc, e) => acc + e.losses, 0);
    const profit = roundEuroCents(
      leftCardLivePicks.reduce((acc, p) => acc + getPickProfit(p), 0) +
        archivedGlobalExtras.reduce((acc, e) => acc + e.profit, 0)
    );
    const winrate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
    return { totalSettled, wins, losses, profit, winrate };
  }, [isGlobalMode, archivedMonthSummary, leftCardLivePicks, archivedGlobalExtras]);

  // Left card sport breakdown
  const sportsRows = useMemo(() => {
    const extraSports: DetailedSportCategory[] =
      rubrique === 'PUBLIC'
        ? (['NHL', 'NFL', 'MMA', ...DYNAMIC_DETAILED_SPORTS] as DetailedSportCategory[])
        : DYNAMIC_DETAILED_SPORTS;
    const activeExtras = extraSports.filter(
      (ex) =>
        leftCardLivePicks.some((p) => classifyDetailedPickSport(p) === ex) ||
        Boolean(!isGlobalMode && archivedMonthSummary && archivedMonthSummary.sports[ex]?.count > 0) ||
        archivedGlobalExtras.some((e) => (e.sports[ex]?.count || 0) > 0)
    );
    const orderedSports: DetailedSportCategory[] =
      rubrique === 'PUBLIC'
        ? [...PUBLIC_DETAILED_SPORTS, ...activeExtras]
        : [...CORE_DETAILED_SPORTS, ...activeExtras];

    return orderedSports.map((sportKey) => {
      const meta = getDetailedSportMeta(sportKey);

      if (!isGlobalMode && archivedMonthSummary) {
        const sp = archivedMonthSummary.sports[sportKey];
        const count = sp?.count || 0;
        const wins = sp?.wins || 0;
        const losses = sp?.losses || 0;
        const winrate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
        const profit = sp?.profit || 0;
        const archList: ArchivedOutcomeEntry[] = sp?.recentOutcomes || [];
        const pagedArch = slicePagedFormSequence(archList, count, 10, 6);
        const recentForm = pagedArch.map((o, idx) => ({
          id: o.id || `arch-${sportKey}-${idx}`,
          outcome: resolveArchivedOutcome(o),
        }));
        return {
          sport: meta.label,
          emoji: meta.emoji,
          count,
          profit,
          winrate,
          recentForm,
        };
      }

      const sportSettled = leftCardLivePicks.filter((p) => classifyDetailedPickSport(p) === sportKey);
      const liveChrono = [...sportSettled].sort(comparePicksChronologicalAsc);
      const archCount = archivedGlobalExtras.reduce((acc, e) => acc + (e.sports[sportKey]?.count || 0), 0);
      const archWins = archivedGlobalExtras.reduce((acc, e) => acc + (e.sports[sportKey]?.wins || 0), 0);
      const archLosses = archivedGlobalExtras.reduce((acc, e) => acc + (e.sports[sportKey]?.losses || 0), 0);
      const archProfit = archivedGlobalExtras.reduce((acc, e) => acc + (e.sports[sportKey]?.profit || 0), 0);
      const archOutcomes = archivedGlobalExtras.flatMap((e) => e.sports[sportKey]?.recentOutcomes || []);

      const count = liveChrono.length + archCount;
      const wins = liveChrono.filter((p) => isPickWon(p.status)).length + archWins;
      const losses = liveChrono.filter((p) => isPickLost(p.status)).length + archLosses;
      const winrate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
      const profit = roundEuroCents(
        liveChrono.reduce((acc, p) => acc + getPickProfit(p), 0) + archProfit
      );

      const combinedOutcomes = [
        ...archOutcomes.map((o, idx) => ({
          ts: o.ts,
          id: o.id || `arch-${sportKey}-${idx}`,
          outcome: resolveArchivedOutcome(o),
        })),
        ...liveChrono.map((p) => {
          const code = getPickOutcomeCode(p.status);
          const outcome: 'W' | 'L' | 'V' = code === 'W' ? 'W' : code === 'L' ? 'L' : 'V';
          return {
            ts: new Date(p.dateTime).getTime() || 0,
            id: p.id,
            outcome,
          };
        }),
      ].sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));

      const recentForm = slicePagedFormSequence(combinedOutcomes, count, 10, 6).map((o, idx) => ({
        id: `${sportKey}-${o.id}-${idx}-${o.ts}`,
        outcome: o.outcome,
      }));

      return {
        sport: meta.label,
        emoji: meta.emoji,
        count,
        profit,
        winrate,
        recentForm,
      };
    });
  }, [rubrique, isGlobalMode, archivedMonthSummary, leftCardLivePicks, archivedGlobalExtras]);

  // Right card: Full month breakdown (Semaine 1 -> 4 + Fin du mois up to 30/31)
  const { monthlyWeeks, monthlyTotalProfit, monthTitle, fullMonthOnly } = useMemo(() => {
    const [yearStr, monthStr] = resolvedMonthKey.split('-');
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = (parseInt(monthStr, 10) || new Date().getMonth() + 1) - 1;

    const todayIso = getParisTodayIso();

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
      const iso = getLocalDateIso(d.toISOString());
      const isFuture = iso > todayIso;

      let count = 0;
      let dayProfit = 0;
      if (archivedMonthSummary) {
        const dStat = archivedMonthSummary.days[dayNum];
        if (rightSport === 'All') {
          count = dStat?.count || 0;
          dayProfit = dStat?.profit || 0;
        } else {
          const spStat = dStat?.bySport?.[rightSport];
          count = spStat?.count || 0;
          dayProfit = spStat?.profit || 0;
        }
      } else {
        const daySettled = settledMonth.filter((p) => {
          if (getLocalDateIso(p.dateTime) !== iso) return false;
          if (rightSport !== 'All' && classifyPickSport(p) !== rightSport) return false;
          return true;
        });
        count = daySettled.length;
        dayProfit = roundEuroCents(daySettled.reduce((acc, p) => acc + getPickProfit(p), 0));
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
        profit: roundEuroCents(slice.reduce((acc, d) => acc + d.profit, 0)),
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
        profit: roundEuroCents(extraDays.reduce((acc, d) => acc + d.profit, 0)),
        count: extraDays.reduce((acc, d) => acc + d.count, 0),
        days: extraDays,
      });
    }

    const total = roundEuroCents(allDays.reduce((acc, d) => acc + d.profit, 0));
    return {
      monthlyWeeks: weeks,
      monthlyTotalProfit: total,
      monthTitle: title,
      fullMonthOnly: fullMonth,
    };
  }, [settledMonth, resolvedMonthKey, archivedMonthSummary, rightSport]);

  const renderVisibilityToggle = () => {
    if (rubrique !== 'ALL') return null;
    return (
      <div className="inline-flex items-center gap-0.5 p-[2px] rounded-lg bg-[#0e0e11] border border-[#27272c] shrink-0">
        {([
          { id: 'all' as RecapVisibilityFilter, label: 'Tous' },
          { id: 'public' as RecapVisibilityFilter, label: 'Public' },
          { id: 'vip' as RecapVisibilityFilter, label: 'VIP' },
        ]).map((f) => {
          const active = effectiveVisibility === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => handleVisibilityChange(f.id)}
              style={
                f.id === 'vip'
                  ? undefined
                  : active
                    ? { backgroundColor: accentColor, color: '#111827' }
                    : undefined
              }
              className={
                f.id === 'vip'
                  ? `min-h-[24px] w-[44px] rounded-[6px] border inline-flex items-center justify-center overflow-hidden transition cursor-pointer select-none shrink-0 ${
                      active
                        ? 'bg-black border-[#fbbf24] shadow-sm'
                        : 'bg-[#070709] border-transparent opacity-80 hover:opacity-100'
                    }`
                  : `min-h-[24px] px-2 rounded-[6px] text-[10.5px] sm:text-[11px] font-extrabold transition cursor-pointer select-none whitespace-nowrap ${
                      active ? '' : 'text-[#c3ccdb] hover:text-white'
                    }`
              }
            >
              {f.id === 'vip' ? (
                <>
                  <span className="sr-only">VIP</span>
                  <img
                    src={siteConfig.badges.vipMenu}
                    alt="VIP"
                    draggable={false}
                    className="w-[38px] h-[13px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                  />
                </>
              ) : (
                f.label
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const leftCardTitle =
    rubrique === 'PUBLIC'
      ? 'Public · Vue par sport'
      : rubrique === 'ALL'
      ? 'Public + VIP · Vue par sport'
      : `${displayName} · Vue par sport`;

  const cardBorderCls = 'border-[#27272c]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-2.5 items-stretch">
      {/* CARTE GAUCHE : Vue par sport (par défaut le mois concerné, option Global pour tout le site) */}
      <div
        className={`rounded-2xl bg-[#151518] border ${cardBorderCls} p-3.5 sm:p-4 lg:p-3.5 flex flex-col`}
      >
        <div className="space-y-3 flex-1 flex flex-col">
          {/* En-tête carte + Tous/Public/VIP + Titre + option Mois entier/Global rapprochée du titre */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {renderVisibilityToggle()}
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: accentColor }}
              />
              <h3 className="text-[13.5px] sm:text-[14.5px] font-extrabold text-white truncate">
                {leftCardTitle}
              </h3>
            </div>

            {allowGlobalOnLeftCard && (
              <div className="inline-flex items-center gap-0.5 p-[2px] rounded-lg bg-[#0e0e11] border border-[#27272c] shrink-0">
                {([
                  { id: 'month' as LeftCardPeriodScope, label: fullMonthOnly },
                  { id: 'global' as LeftCardPeriodScope, label: 'Global' },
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
                        active ? '' : 'text-[#c3ccdb] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2 cases hautes : PROFIT [MOIS] (ou PROFIT GLOBAL) + RÉUSSITE centrées */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-2.5 sm:px-3 py-2 text-center">
              <span className="block mono text-[9px] sm:text-[9.5px] font-bold text-[#878d97] uppercase tracking-wider whitespace-nowrap">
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
              <span className="block mono text-[9.5px] font-bold text-[#878d97] uppercase tracking-wider">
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

          {/* Tableau visuel par sport individuel : PROFIT | SUCCÈS | VOL (+ FORME sur Historique uniquement) */}
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2.5 sm:p-3 flex-1 flex flex-col">
            <div
              className={`grid items-center pb-2 border-b border-[#27272c] mono text-[9px] sm:text-[10px] font-bold text-[#878d97] uppercase tracking-wider shrink-0 ${
                hideSportFormDots
                  ? 'gap-1.5 grid-cols-[minmax(0,1.4fr)_0.9fr_0.7fr_0.5fr]'
                  : 'gap-1 sm:gap-2 grid-cols-[30px_60px_40px_24px_minmax(0,1fr)] sm:grid-cols-[0.40fr_0.82fr_0.72fr_0.52fr_1.45fr]'
              }`}
            >
              <span>Sport</span>
              <span className="text-right">Profit</span>
              <span className="text-right">Succès</span>
              <span className="text-right">Vol</span>
              {!hideSportFormDots && <span className="text-right">Forme</span>}
            </div>

            <div className="divide-y divide-[#1d1d21] flex-1 flex flex-col justify-between">
              {sportsRows.map((sp) => {
                const visibleDots = sp.recentForm;
                return (
                  <div
                    key={sp.sport}
                    className={`grid items-center py-2 mono text-[11px] sm:text-[12.5px] tabular-nums ${
                      hideSportFormDots
                        ? 'gap-1.5 grid-cols-[minmax(0,1.4fr)_0.9fr_0.7fr_0.5fr]'
                        : 'gap-1 sm:gap-2 grid-cols-[30px_60px_40px_24px_minmax(0,1fr)] sm:grid-cols-[0.40fr_0.82fr_0.72fr_0.52fr_1.45fr]'
                    }`}
                  >
                    <div
                      title={sp.sport}
                      aria-label={sp.sport}
                      className={`flex items-center min-w-0 ${
                        hideSportFormDots ? 'gap-1.5' : 'justify-start'
                      }`}
                    >
                      <span className="text-[15px] leading-none shrink-0">{sp.emoji}</span>
                      {hideSportFormDots && (
                        <span className="font-bold text-[#e8edf5] truncate font-sans text-[12px] sm:text-[12.5px]">
                          {sp.sport}
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-right font-black whitespace-nowrap ${
                        sp.count === 0
                          ? 'text-[#64748b]'
                          : sp.profit >= 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }`}
                    >
                      {sp.count === 0 ? '+0€' : `${formatCompactExactEuro(sp.profit, true)}€`}
                    </span>

                    <span
                      className={`text-right font-bold ${
                        sp.count === 0 ? 'text-[#64748b]' : 'text-white'
                      }`}
                    >
                      {sp.winrate}%
                    </span>

                    <span className="text-right font-bold text-[#c3ccdb]">{sp.count}</span>

                    {!hideSportFormDots && (
                      <div className="flex items-center justify-end gap-[2px] min-[360px]:gap-[3px] sm:gap-[5px]">
                        {Array.from({ length: 10 }).map((_, dotIdx) => {
                          const item = dotIdx < visibleDots.length ? visibleDots[dotIdx] : null;
                          return (
                            <span
                              key={dotIdx}
                              title={
                                !item
                                  ? '—'
                                  : item.outcome === 'W'
                                  ? 'Win (Gagné)'
                                  : item.outcome === 'L'
                                  ? 'Loss (Perdu)'
                                  : 'Remboursé (Void)'
                              }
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
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* CARTE DROITE : Bilan du mois concerné (Semaine 1 -> Fin du mois jusqu'au 30/31) */}
      <div
        className={`rounded-2xl bg-[#151518] border ${cardBorderCls} p-3.5 sm:p-4 lg:p-3.5 flex flex-col`}
      >
        <div className="space-y-2.5 flex-1 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {renderVisibilityToggle()}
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
                    rightSport === 'All' ? '' : 'text-[#c3ccdb] hover:text-white'
                  }`}
                >
                  Global
                </button>
                {(rubrique === 'PUBLIC' &&
                !picks.some((p) => p.isPublic === true && classifyPickSport(p) === 'Multisport')
                  ? PUBLIC_MANAGED_SPORTS
                  : ALL_MANAGED_SPORTS
                ).map((spOpt) => {
                  const active = rightSport === spOpt;
                  const spTitle = getMainSportLabel(spOpt);
                  return (
                    <button
                      key={spOpt}
                      type="button"
                      title={spTitle}
                      aria-label={spTitle}
                      onClick={() =>
                        setRightSport((curr) => (curr === spOpt ? 'All' : spOpt))
                      }
                      style={
                        active
                          ? { backgroundColor: accentColor, color: '#111827' }
                          : undefined
                      }
                      className={`min-h-[24px] px-1.5 rounded-[6px] text-[11px] font-extrabold transition cursor-pointer select-none whitespace-nowrap inline-flex items-center justify-center ${
                        active ? '' : 'text-[#c3ccdb] hover:text-white'
                      }`}
                    >
                      {spOpt === 'Foot' ? (
                        '⚽️'
                      ) : spOpt === 'Basket' ? (
                        '🏀'
                      ) : spOpt === 'Tennis' ? (
                        '🎾'
                      ) : (
                        <UsSportIcon size="sm" title="Sport US" />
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
              {formatCompactExactEuro(monthlyTotalProfit, true)} €
            </span>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-between">
            {monthlyWeeks.map((wk) => (
              <div
                key={wk.key}
                className={`rounded-xl bg-[#09090b] border p-2.5 space-y-1.5 ${
                  wk.hasToday
                    ? rubrique === 'PUBLIC'
                      ? 'border-white/50'
                      : 'border-[#ffcc4d]/40'
                    : 'border-[#27272c]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`font-extrabold truncate ${
                        wk.hasToday
                          ? rubrique === 'PUBLIC'
                            ? 'text-white'
                            : 'text-[#ffcc4d]'
                          : 'text-[#e8edf5]'
                      }`}
                    >
                      {wk.title}
                    </span>
                    <span className="mono text-[10px] text-[#878d97] whitespace-nowrap">
                      · {wk.rangeLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 mono tabular-nums">
                    <span className="text-[10px] font-bold text-[#9aa7bd]">
                      {wk.count} pari{wk.count > 1 ? 's' : ''}
                    </span>
                    <span
                      className={`text-[12px] font-black ${
                        wk.count === 0
                          ? 'text-[#64748b]'
                          : wk.profit >= 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }`}
                    >
                      {wk.count === 0
                        ? '0 €'
                        : `${formatCompactExactEuro(wk.profit, true)} €`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {wk.days.map((wd) => (
                    <div
                      key={wd.iso}
                      className={`rounded-lg px-0.5 sm:px-1 py-1 text-center border min-w-0 ${
                        wd.isToday
                          ? rubrique === 'PUBLIC'
                            ? 'bg-white/15 border-white/60'
                            : 'bg-[#ffcc4d]/15 border-[#ffcc4d]/50'
                          : 'bg-[#151518] border-[#1d1d21]'
                      }`}
                    >
                      <span
                        className={`block mono text-[8px] sm:text-[8.5px] font-bold uppercase tracking-tight leading-none whitespace-nowrap ${
                          wd.isToday
                            ? rubrique === 'PUBLIC'
                              ? 'text-white'
                              : 'text-[#ffcc4d]'
                            : 'text-[#878d97]'
                        }`}
                      >
                        {wd.label} {wd.dayNum}
                      </span>
                      <span
                        className={`block mono text-[8.5px] min-[375px]:text-[9px] sm:text-[10px] font-black mt-1 leading-none tabular-nums tracking-tighter truncate ${
                          wd.count === 0
                            ? 'text-[#52525b]'
                            : wd.profit >= 0
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
                        {wd.count === 0
                          ? '—'
                          : `${formatCompactExactEuro(wd.profit, true)}€`}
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
