import React, { useState, useMemo, useEffect } from 'react';
import { BankrollAdjustments, Pick } from '../types';
import { dbStore } from '../utils/db';
import { DB_UPDATED_EVENT } from '../utils/supabaseSync';
import { MonthlyRecapCards } from './MonthlyRecapCards';
import { InteractiveCurveChart, CurveDataPoint } from './InteractiveCurveChart';
import {
  ALL_DETAILED_SPORTS,
  CORE_DETAILED_SPORTS,
  DYNAMIC_DETAILED_SPORTS,
  PUBLIC_DETAILED_SPORTS,
  DetailedSportCategory,
  classifyDetailedPickSport,
  classifyPickSport,
  getDetailedSportMeta,
} from '../utils/sportUtils';
import {
  RubriqueKey,
  comparePicksChronologicalAsc,
  comparePicksChronologicalDesc,
  formatCompactExactEuro,
  getParisMonthKey,
  getPickOutcomeCode,
  isPickLost as isLostUtil,
  isPickWon as isWonUtil,
  isPickVoid as isVoidUtil,
  isPickSettled as isSettledUtil,
  isStandardBetPick,
  getPickProfit as getProfitUtil,
  roundEuroCents,
} from '../utils/pickDisplay';
import {
  loadSeasonArchives,
  resolveArchivedOutcome,
  summarizeArchivedMonths,
} from '../utils/seasonArchive';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { VipBadgeIcon } from './VipBadgeIcon';

export type UniverseRubriqueId = RubriqueKey;

export interface UniverseTheme {
  color: string;
  glowColor: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
}

interface TipsterUniverseProps {
  rubrique: UniverseRubriqueId;
  rubriqueDisplayName: string;
  theme: UniverseTheme;
  picks: Pick[];
  initialBankrolls: Record<UniverseRubriqueId, { total: number; Foot: number; Basket: number; Tennis: number; Multisport?: number; 'Sport US'?: number }>;
  resetKey?: number;
}

type UniverseView = 'bio' | DetailedSportCategory;

function matchRubrique(p: Pick, rub: UniverseRubriqueId): boolean {
  if (rub === 'PUBLIC') return p.isPublic === true;
  return p.isPublic !== true;
}

function isPickWon(status?: string): boolean {
  return isWonUtil(status);
}

function isPickSettled(status?: string): boolean {
  return isSettledUtil(status);
}

function getPickProfit(p: Pick): number {
  return getProfitUtil(p);
}

export const TipsterUniverse: React.FC<TipsterUniverseProps> = ({
  rubrique,
  rubriqueDisplayName,
  theme,
  picks,
  initialBankrolls,
  resetKey = 0,
}) => {
  const [activeView, setActiveView] = useState<UniverseView>('bio');
  const [bankrollAdjustments, setBankrollAdjustments] = useState<BankrollAdjustments>(() =>
    dbStore.getBankrollAdjustments()
  );

  // Curves are open by default; track only explicitly closed sport curves
  const [closedSportCurves, setClosedSportCurves] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const syncAdj = () => setBankrollAdjustments(dbStore.getBankrollAdjustments());
    window.addEventListener(DB_UPDATED_EVENT, syncAdj);
    window.addEventListener('storage', syncAdj);
    return () => {
      window.removeEventListener(DB_UPDATED_EVENT, syncAdj);
      window.removeEventListener('storage', syncAdj);
    };
  }, []);

  // Reset curves and return by default to "... EN CHIFFRES" ('bio') on space change
  useEffect(() => {
    setClosedSportCurves({});
    setActiveView('bio');
  }, [rubrique, resetKey]);

  // All standard picks belonging to this space (excluding image tickets)
  const rubriqueAllPicks = useMemo(() => {
    return picks.filter((p) => isStandardBetPick(p) && matchRubrique(p, rubrique));
  }, [picks, rubrique]);

  const coreDetailedSports = useMemo<DetailedSportCategory[]>(() => {
    if (rubrique !== 'PUBLIC') return CORE_DETAILED_SPORTS;
    const publicExtras = CORE_DETAILED_SPORTS.filter(
      (s) =>
        !PUBLIC_DETAILED_SPORTS.includes(s) &&
        rubriqueAllPicks.some((p) => classifyDetailedPickSport(p) === s)
    );
    return [...PUBLIC_DETAILED_SPORTS, ...publicExtras];
  }, [rubrique, rubriqueAllPicks]);

  // Settled picks only
  const settledUniversePicks = useMemo(() => {
    return rubriqueAllPicks
      .filter((p) => isPickSettled(p.status))
      .sort(comparePicksChronologicalDesc);
  }, [rubriqueAllPicks]);

  const initialBankrollTotal = initialBankrolls[rubrique]?.total || 8000;

  const seasonArchives = useMemo(() => loadSeasonArchives(), [settledUniversePicks, rubrique]);

  const archivedTotals = useMemo(() => {
    const liveMonthKeys = new Set<string>();
    for (const p of settledUniversePicks) {
      const mKey = getParisMonthKey(p.dateTime);
      if (mKey) liveMonthKeys.add(mKey);
    }
    return summarizeArchivedMonths(seasonArchives, rubrique, liveMonthKeys);
  }, [seasonArchives, rubrique, settledUniversePicks]);

  const universeStats = useMemo(() => {
    const totalSettled = settledUniversePicks.length + archivedTotals.totalSettled;
    const wlPicks = settledUniversePicks.filter((p) => !isVoidUtil(p.status));
    const wins = wlPicks.filter((p) => isPickWon(p.status)).length + archivedTotals.wins;
    const losses = wlPicks.filter((p) => isLostUtil(p.status)).length + archivedTotals.losses;
    const profit = roundEuroCents(
      settledUniversePicks.reduce((acc, p) => acc + getPickProfit(p), 0) + archivedTotals.profit
    );
    const totalMises = roundEuroCents(
      wlPicks.reduce((acc, p) => acc + p.stakeUnits, 0) + archivedTotals.wlMises
    );
    const winrate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
    const roi = totalMises > 0 ? (profit / totalMises) * 100 : 0;
    const validOdds = settledUniversePicks.filter((p) => p.odds && p.odds > 1);
    const totalOddsSum =
      validOdds.reduce((acc, p) => acc + p.odds, 0) + archivedTotals.oddsSum;
    const totalOddsCount = validOdds.length + archivedTotals.oddsCount;
    const avgOdds = totalOddsCount > 0 ? (totalOddsSum / totalOddsCount).toFixed(2) : '—';
    const spaceAdjustment = rubrique === 'VIP' ? bankrollAdjustments.VIP : bankrollAdjustments.PUBLIC;
    const currentBankroll = roundEuroCents(initialBankrollTotal + spaceAdjustment + profit);

    const archivedSportKeys = ALL_DETAILED_SPORTS;
    const liveChronoOutcomes = [...settledUniversePicks]
      .sort(comparePicksChronologicalAsc)
      .map((p) => {
        const code = getPickOutcomeCode(p.status);
        const outcome: 'W' | 'L' | 'V' = code === 'W' ? 'W' : code === 'L' ? 'L' : 'V';
        return {
          ts: new Date(p.dateTime).getTime() || 0,
          id: p.id,
          outcome,
        };
      });
    const archivedChronoOutcomes = archivedSportKeys.flatMap((sk) =>
      (archivedTotals.byDetailedSport[sk]?.recentOutcomes || []).map((o, idx) => ({
        ts: o.ts,
        id: o.id || `arch-${sk}-${idx}`,
        outcome: resolveArchivedOutcome(o),
      }))
    );
    const recentForm = [...archivedChronoOutcomes, ...liveChronoOutcomes]
      .sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id))
      .slice(-10)
      .map((item, idx) => ({
        id: `${item.id}-${idx}-${item.ts}`,
        outcome: item.outcome,
      }));

    // Current active streak computed from latest results (W / L)
    let streakLabel = '—';
    let streakCount = 0;
    let streakIsWin = true;
    if (wlPicks.length > 0) {
      const firstWon = isPickWon(wlPicks[0].status);
      streakIsWin = firstWon;
      for (const p of wlPicks) {
        if (isPickWon(p.status) === firstWon) streakCount += 1;
        else break;
      }
      streakLabel = `${streakCount}${firstWon ? 'W' : 'L'}`;
    }

    return {
      totalSettled,
      wins,
      losses,
      profit,
      winrate,
      roi,
      avgOdds,
      currentBankroll,
      recentForm,
      streakLabel,
      streakCount,
      streakIsWin,
    };
  }, [settledUniversePicks, initialBankrollTotal, archivedTotals, rubrique, bankrollAdjustments]);

  // Stats par sport détaillées (Public: Foot, Tennis, Basket uniquement | VIP: Foot, Tennis, Basket + détail US NHL, NFL, MMA, Rugby...)
  const sportsStatsData = useMemo(() => {
    const bankrollMap = initialBankrolls[rubrique] || initialBankrolls.PUBLIC;
    const extraSports: DetailedSportCategory[] = DYNAMIC_DETAILED_SPORTS;
    const activeExtras =
      rubrique === 'PUBLIC'
        ? []
        : extraSports.filter(
            (ex) =>
              settledUniversePicks.some((p) => classifyDetailedPickSport(p) === ex) ||
              archivedTotals.byDetailedSport[ex].count > 0
          );
    const orderedSports: DetailedSportCategory[] = [...coreDetailedSports, ...activeExtras];

    return orderedSports.map((sportKey) => {
      const meta = getDetailedSportMeta(sportKey);
      const sportSettled = settledUniversePicks.filter(
        (p) => classifyDetailedPickSport(p) === sportKey
      );
      const chronoSettled = [...sportSettled].sort(comparePicksChronologicalAsc);
      const archSport = archivedTotals.byDetailedSport[sportKey];

      const initialSportBk = bankrollMap.total || 8000;

      const count = chronoSettled.length + archSport.count;
      const wins = chronoSettled.filter((p) => isPickWon(p.status)).length + archSport.wins;
      const losses =
        chronoSettled.filter((p) => isLostUtil(p.status)).length + archSport.losses;
      const winrate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
      const profit = roundEuroCents(
        chronoSettled.reduce((acc, p) => acc + getPickProfit(p), 0) + archSport.profit
      );
      const wlMises = roundEuroCents(
        chronoSettled
          .filter((p) => !isVoidUtil(p.status))
          .reduce((acc, p) => acc + p.stakeUnits, 0) + (archSport.wlMises || 0)
      );
      const roi = wlMises > 0 ? (profit / wlMises) * 100 : 0;
      const validOdds = chronoSettled.filter((p) => p.odds && p.odds > 1);
      const totalOddsSum = validOdds.reduce((acc, p) => acc + p.odds, 0) + (archSport.oddsSum || 0);
      const totalOddsCount = validOdds.length + (archSport.oddsCount || 0);
      const avgOdds =
        totalOddsCount > 0 ? (totalOddsSum / totalOddsCount).toFixed(2) : '—';

      const spaceAdjustment = rubrique === 'VIP' ? bankrollAdjustments.VIP : bankrollAdjustments.PUBLIC;
      const baseWithArchive = parseFloat((initialSportBk + spaceAdjustment + archSport.profit).toFixed(2));
      const refStartDate =
        chronoSettled.length > 0 && chronoSettled[0].dateTime
          ? new Date(chronoSettled[0].dateTime)
          : new Date();
      const startMonthDateLabel = !isNaN(refStartDate.getTime())
        ? `01/${String(refStartDate.getMonth() + 1).padStart(2, '0')}`
        : 'Départ';
      const curvePoints: CurveDataPoint[] = [
        { val: baseWithArchive, dateLabel: startMonthDateLabel, profitDelta: 0 },
      ];
      let runningBk = baseWithArchive;

      for (const p of chronoSettled) {
        const pProfit = getPickProfit(p);
        runningBk += pProfit;
        const dStr = p.dateTime
          ? new Date(p.dateTime).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
          : '';
        curvePoints.push({
          val: parseFloat(runningBk.toFixed(2)),
          dateLabel: dStr,
          profitDelta: pProfit,
        });
      }

      const combinedForm = [
        ...archSport.recentOutcomes.map((o, i) => ({
          ts: o.ts,
          id: o.id || `arch-${sportKey}-${i}`,
          outcome: resolveArchivedOutcome(o),
        })),
        ...chronoSettled.map((p) => {
          const code = getPickOutcomeCode(p.status);
          const outcome: 'W' | 'L' | 'V' = code === 'W' ? 'W' : code === 'L' ? 'L' : 'V';
          return {
            ts: new Date(p.dateTime).getTime() || 0,
            id: p.id,
            outcome,
          };
        }),
      ]
        .sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id))
        .slice(-10)
        .map((item, idx) => ({
          id: `${sportKey}-${item.id}-${idx}-${item.ts}`,
          outcome: item.outcome,
        }));

      return {
        sportKey,
        sport: meta.label,
        shortLabel: meta.shortLabel,
        emoji: meta.emoji,
        initialBk: initialSportBk,
        currentBk: roundEuroCents(
          initialSportBk +
            (rubrique === 'VIP' ? bankrollAdjustments.VIP : bankrollAdjustments.PUBLIC) +
            profit
        ),
        profit,
        count,
        wins,
        losses,
        winrate,
        roi,
        avgOdds,
        recentForm: combinedForm,
        curvePoints,
      };
    });
  }, [coreDetailedSports, settledUniversePicks, initialBankrolls, rubrique, archivedTotals, bankrollAdjustments]);

  const activeSportData = useMemo(() => {
    if (activeView === 'bio') return null;
    return sportsStatsData.find((s) => s.sportKey === activeView) || sportsStatsData[0] || null;
  }, [activeView, sportsStatsData]);

  const toggleSportCurve = (sportKey: string) => {
    setClosedSportCurves((prev) => ({ ...prev, [sportKey]: !prev[sportKey] }));
  };

  const pcOuterBorder = 'border-[#27272c]';
  const pcInnerBorder = 'border-[#27272c]';
  const pcTabInactiveBorder = 'border-[#27272c] hover:border-[#404048]';

  return (
    <section
      style={{
        boxShadow: `0 6px 18px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.04)`,
      }}
      className={`w-full rounded-[16px] md:rounded-[18px] bg-[#1d1d21] border ${pcOuterBorder} p-2.5 md:p-4 lg:p-3 space-y-2 md:space-y-3.5 lg:space-y-2`}
    >
      {/* 1. CARTE D'IDENTITÉ COMPACTE */}
      <div
        className={`rounded-2xl bg-[#151518] border ${pcInnerBorder} p-2.5 md:p-4 lg:px-3 lg:py-2 space-y-2 md:space-y-3 lg:space-y-1.5`}
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-2.5 lg:gap-1.5">
          <div className="flex items-center gap-2.5 md:gap-3 lg:gap-2 min-w-0">
            <div
              style={{
                borderColor: `${theme.color}66`,
                backgroundColor: `${theme.color}18`,
                color: theme.color,
              }}
              className="w-9 h-9 md:w-12 md:h-12 lg:hidden rounded-xl border flex items-center justify-center overflow-hidden shrink-0 font-black text-[16px] md:text-[18px]"
            >
              <span className="leading-none">{rubrique === 'PUBLIC' ? 'P' : '👑'}</span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-0.5 sm:gap-x-2">
                <h2
                  style={{ color: theme.color }}
                  className="text-[15.5px] md:text-[20px] lg:text-[17px] font-black tracking-tight leading-tight min-h-[21px] md:min-h-[26px] lg:min-h-[22px] inline-flex items-center gap-1.5 min-w-0"
                >
                  {rubrique === 'PUBLIC' ? (
                    'Espace Public'
                  ) : (
                    <>
                      <span>Espace</span>
                      <VipBadgeIcon size="pc" />
                    </>
                  )}
                </h2>
                <span className="mono text-[10.5px] md:text-[11px] font-bold text-[#9aa7bd] leading-[1.25] whitespace-nowrap">
                  {rubrique === 'PUBLIC' ? 'Foot · Basket · Tennis' : 'Foot · Basket · Tennis · US'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Repères clés synthétiques (5 KPIs tabular-nums sur une bande compacte) */}
        <div className="grid grid-cols-5 gap-1 md:gap-2 lg:gap-1.5 pt-2 md:pt-2.5 lg:pt-1.5 border-t border-[#27272c]">
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1 md:p-2 lg:px-2 lg:py-1 text-center min-w-0">
            <span className="block text-[8px] md:text-[10px] lg:text-[9px] font-bold text-[#b8c4d4] uppercase tracking-tight whitespace-nowrap">
              Bankroll
            </span>
            <span
              style={{ color: theme.color }}
              className="block mono text-[11px] md:text-[14px] lg:text-[13.5px] font-black mt-0.5 tabular-nums whitespace-nowrap truncate"
            >
              {universeStats.currentBankroll.toLocaleString('fr-FR', {
                minimumFractionDigits: Number.isInteger(universeStats.currentBankroll) ? 0 : 2,
                maximumFractionDigits: 2,
              })}€
            </span>
          </div>
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1 md:p-2 lg:px-2 lg:py-1 text-center min-w-0">
            <span className="block text-[8px] md:text-[10px] lg:text-[9px] font-bold text-[#b8c4d4] uppercase tracking-tight whitespace-nowrap">
              Réussite
            </span>
            <span className="block mono text-[11px] md:text-[14px] lg:text-[13.5px] font-black text-white mt-0.5 tabular-nums whitespace-nowrap">
              {universeStats.winrate}%
            </span>
          </div>
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1 md:p-2 lg:px-2 lg:py-1 text-center min-w-0">
            <span className="block text-[8px] md:text-[10px] lg:text-[9px] font-bold text-[#b8c4d4] uppercase tracking-tight whitespace-nowrap">
              Rendement
            </span>
            <span
              style={{ color: theme.color }}
              className="block mono text-[11px] md:text-[14px] lg:text-[13.5px] font-black mt-0.5 tabular-nums whitespace-nowrap"
            >
              {universeStats.roi >= 0 ? '+' : ''}
              {universeStats.roi.toFixed(1)}%
            </span>
          </div>
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1 md:p-2 lg:px-2 lg:py-1 text-center min-w-0">
            <span className="block text-[8px] md:text-[10px] lg:text-[9px] font-bold text-[#b8c4d4] uppercase tracking-tight whitespace-nowrap">
              Cote moy.
            </span>
            <span className="block mono text-[11px] md:text-[14px] lg:text-[13.5px] font-black text-white mt-0.5 tabular-nums whitespace-nowrap">
              {universeStats.avgOdds}
            </span>
          </div>
          <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1 md:p-2 lg:px-2 lg:py-1 text-center min-w-0">
            <span className="block text-[8px] md:text-[10px] lg:text-[9px] font-bold text-[#b8c4d4] uppercase tracking-tight whitespace-nowrap">
              Profit
            </span>
            <span
              className={`block mono text-[11px] md:text-[14px] lg:text-[13.5px] font-black mt-0.5 tabular-nums whitespace-nowrap truncate ${
                universeStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatCompactExactEuro(universeStats.profit, true)}€
            </span>
          </div>
        </div>
      </div>

      {/* 2. BARRE DE NAVIGATION TÉLÉPHONE (< 768px) : PUBLIC/VIP EN CHIFFRES RESSERRÉ + SPORTS GROUPÉS AVEC SÉPARATEURS VERTICAUX */}
      <div className="flex md:hidden items-center gap-1.5 w-full">
        <button
          type="button"
          onClick={() => setActiveView('bio')}
          style={{
            backgroundColor: activeView === 'bio' ? theme.color : '#151518',
            borderColor: activeView === 'bio' ? theme.color : '#27272c',
            color: activeView === 'bio' ? '#111827' : '#e8edf5',
          }}
          className="shrink-0 min-h-[32px] px-2 py-1 rounded-[9px] border text-[9.5px] sm:text-[10px] font-black uppercase transition-all cursor-pointer select-none whitespace-nowrap inline-flex items-center justify-center shadow-sm"
        >
          <span>
            {rubrique === 'PUBLIC'
              ? 'PUBLIC EN CHIFFRES'
              : `${rubriqueDisplayName.toUpperCase()} EN CHIFFRES`}
          </span>
        </button>

        <div className="flex-1 min-w-0 min-h-[32px] p-[2px] rounded-[9px] border border-[#27272c] bg-[#151518] flex items-center overflow-x-auto no-scrollbar shadow-sm">
          {sportsStatsData.map((sp, idx) => {
            const isActive = activeView === sp.sportKey;
            return (
              <React.Fragment key={sp.sportKey}>
                {idx > 0 && (
                  <span className="w-px h-3.5 bg-[#313137] shrink-0 mx-[1px]" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => setActiveView(sp.sportKey)}
                  style={
                    isActive
                      ? { backgroundColor: theme.color, color: '#111827' }
                      : { color: '#e8edf5' }
                  }
                  className={`${
                    rubrique === 'PUBLIC' ? 'flex-1 min-w-0 px-1' : 'shrink-0 px-2'
                  } min-h-[26px] rounded-[6px] text-[9.5px] sm:text-[10px] font-extrabold transition-all cursor-pointer select-none whitespace-nowrap inline-flex items-center justify-center gap-[3px]`}
                >
                  <span className="text-[11px] leading-none shrink-0">{sp.emoji}</span>
                  <span>{sp.shortLabel}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 2B. BARRE DE NAVIGATION TABLETTE & PC (>= 768px) : tablette inchangée, PC resserrée sans double cadre */}
      <div
        className={
          rubrique === 'PUBLIC'
            ? 'hidden md:grid md:grid-cols-4 gap-2 lg:gap-1.5 w-full'
            : 'hidden md:flex md:flex-wrap gap-2 lg:gap-1.5 w-full'
        }
      >
        <button
          type="button"
          onClick={() => setActiveView('bio')}
          style={{
            backgroundColor: activeView === 'bio' ? theme.color : '#151518',
            ...(activeView === 'bio' ? { borderColor: theme.color } : {}),
            color: activeView === 'bio' ? '#111827' : '#e8edf5',
          }}
          className={`min-w-0 min-h-[44px] lg:min-h-[30px] px-3.5 lg:px-3 lg:py-1 rounded-[12px] lg:rounded-[9px] border text-[13px] lg:text-[12px] font-extrabold transition-all cursor-pointer select-none whitespace-nowrap flex items-center justify-center gap-1.5 shadow-sm ${
            activeView !== 'bio' ? pcTabInactiveBorder : ''
          } ${rubrique === 'PUBLIC' ? '' : 'flex-1 basis-auto'}`}
        >
          <BarChart3 size={14} className="shrink-0" aria-hidden="true" />
          <span className="truncate uppercase">
            {rubrique === 'PUBLIC'
              ? 'PUBLIC EN CHIFFRES'
              : `${rubriqueDisplayName.toUpperCase()} EN CHIFFRES`}
          </span>
        </button>

        {sportsStatsData.map((sp) => {
          const isActive = activeView === sp.sportKey;
          return (
            <button
              key={sp.sportKey}
              type="button"
              onClick={() => setActiveView(sp.sportKey)}
              style={{
                backgroundColor: isActive ? theme.color : '#151518',
                ...(isActive ? { borderColor: theme.color } : {}),
                color: isActive ? '#111827' : '#e8edf5',
              }}
              className={`min-w-0 min-h-[44px] lg:min-h-[30px] px-3.5 lg:px-3 lg:py-1 rounded-[12px] lg:rounded-[9px] border text-[13px] lg:text-[12px] font-extrabold transition-all cursor-pointer select-none whitespace-nowrap flex items-center justify-center gap-1.5 shadow-sm ${
                !isActive ? pcTabInactiveBorder : ''
              } ${rubrique === 'PUBLIC' ? '' : 'flex-1 basis-auto'}`}
            >
              <span className="text-[14px] lg:text-[13px] leading-none shrink-0">{sp.emoji}</span>
              <span className="truncate">{sp.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* =================================================================
          VOLET 1 : {NOM} EN CHIFFRES (les 2 cartes + dynamique récente)
          ================================================================= */}
      {activeView === 'bio' && (
        <div className="space-y-2 md:space-y-3 lg:space-y-2">
          {/* DYNAMIQUE RÉCENTE JUSTE AU-DESSUS DES 2 CARTES */}
          <div
            className={`rounded-2xl bg-[#151518] border ${pcInnerBorder} px-3 py-2 md:px-4 md:py-3 lg:px-3.5 lg:py-2 flex flex-col md:flex-row md:items-center md:justify-start gap-1.5 md:gap-4`}
          >
            {/* Mobile (< 768px) : 1 seule ligne compacte */}
            <div className="flex md:hidden items-center gap-2 whitespace-nowrap overflow-hidden">
              <h3 className="text-[11.5px] font-extrabold text-white shrink-0">
                Forme récente
              </h3>
              <span className="mono text-[10px] font-bold text-[#9aa7bd] shrink-0">
                10 derniers paris
              </span>
              <span className="mono text-[10.5px] font-extrabold tabular-nums inline-flex items-center gap-1 shrink-0">
                <span className="inline-flex items-center gap-0.5">
                  <span className="text-white">{universeStats.wins}</span>
                  <span className="text-emerald-400">W</span>
                </span>
                <span className="text-[#52525b]">·</span>
                <span className="inline-flex items-center gap-0.5">
                  <span className="text-white">{universeStats.losses}</span>
                  <span className="text-red-400">L</span>
                </span>
              </span>
            </div>

            {/* Tablette & PC (>= 768px) : inchangé */}
            <div className="hidden md:flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-[14.5px] font-extrabold text-white">
                Dynamique récente
              </h3>
              <span className="mono text-[11px] font-bold text-[#9aa7bd]">
                10 derniers résultats réglés
              </span>
              <span className="mono text-[11.5px] font-extrabold tabular-nums inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-0.5">
                  <span className="text-white">{universeStats.wins}</span>
                  <span className="text-emerald-400">W</span>
                </span>
                <span className="text-[#52525b]">·</span>
                <span className="inline-flex items-center gap-0.5">
                  <span className="text-white">{universeStats.losses}</span>
                  <span className="text-red-400">L</span>
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {universeStats.recentForm.length === 0 ? (
                <span className="text-[12px] text-[#9aa7bd]">
                  Aucun résultat réglé pour le moment.
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {universeStats.recentForm.map((rf) => (
                    <span
                      key={rf.id}
                      title={
                        rf.outcome === 'W'
                          ? 'Win (Gagné)'
                          : rf.outcome === 'L'
                          ? 'Loss (Perdu)'
                          : 'Remboursé (Void)'
                      }
                      className={`inline-flex items-center justify-center mono text-[12px] md:text-[13px] font-black leading-none ${
                        rf.outcome === 'W'
                          ? 'text-emerald-400'
                          : rf.outcome === 'L'
                          ? 'text-red-400'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      {rf.outcome}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 2 CARTES CÔTE À CÔTE : GAUCHE (VUE PAR SPORT) + DROITE (BILAN DU MOIS) */}
          <MonthlyRecapCards
            rubrique={rubrique}
            displayName={rubriqueDisplayName}
            accentColor={theme.color}
            picks={rubriqueAllPicks}
            allowGlobalOnLeftCard={true}
            seasonArchives={seasonArchives}
            hideSportFormDots={true}
          />
        </div>
      )}

      {/* =================================================================
          VOLET 2 : BLOC COMPACT DU SPORT SÉLECTIONNÉ (courbe ouverte par défaut)
          ================================================================= */}
      {activeView !== 'bio' && activeSportData && (() => {
        const sp = activeSportData;
        const isCurveOpen = !closedSportCurves[sp.sportKey];

        return (
          <div
            className={`rounded-2xl bg-[#151518] border ${pcInnerBorder} p-2.5 md:p-4 lg:p-3.5 space-y-2 md:space-y-3 lg:space-y-2.5`}
          >
            {/* En-tête TÉLÉPHONE (< 768px) : icône + sport resserrés, pas de bouton fermer la courbe */}
            <div className="flex md:hidden items-center gap-1.5 min-w-0">
              <span className="text-[15px] leading-none shrink-0">{sp.emoji}</span>
              <span
                style={{ color: theme.color }}
                className="text-[13.5px] font-black uppercase tracking-wide truncate"
              >
                {sp.sport}
              </span>
            </div>

            {/* En-tête TABLETTE & PC (>= 768px) : bouton Fermer la courbe masqué sur Tablette (< 1024px), conservé sur PC (lg+) */}
            <div className="hidden md:flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[18px]">{sp.emoji}</span>
                <span
                  style={{ color: theme.color }}
                  className="text-[17px] font-black uppercase tracking-wide truncate"
                >
                  {sp.sport}
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleSportCurve(sp.sportKey)}
                style={{
                  borderColor: theme.color,
                  color: isCurveOpen ? '#111827' : theme.color,
                  backgroundColor: isCurveOpen ? theme.color : '#09090b',
                }}
                className="hidden lg:flex min-h-[38px] px-3 rounded-xl border text-[12px] font-bold mono items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <TrendingUp size={14} aria-hidden="true" />
                <span>{isCurveOpen ? 'Fermer la courbe' : 'Voir la courbe'}</span>
              </button>
            </div>

            {/* KPIs TÉLÉPHONE (< 768px) : 4 chiffres sur une seule ligne compacte (Paris déplacé sous la courbe à côté de Forme) */}
            <div className="grid md:hidden grid-cols-4 gap-1">
              <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1.5 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[8px] text-[#b8c4d4] font-bold uppercase tracking-tight whitespace-nowrap truncate">
                  Base 8 000€
                </span>
                <span
                  style={{ color: theme.color }}
                  className="block mono text-[11px] font-black mt-0.5 tabular-nums whitespace-nowrap truncate"
                >
                  {sp.currentBk.toLocaleString('fr-FR', {
                    minimumFractionDigits: Number.isInteger(sp.currentBk) ? 0 : 2,
                    maximumFractionDigits: 2,
                  })}€
                </span>
                <span
                  className={`block mono text-[9px] font-bold leading-tight tabular-nums whitespace-nowrap truncate ${
                    sp.count === 0 ? 'text-[#878d97]' : sp.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {sp.count === 0 ? '0€' : `${formatCompactExactEuro(sp.profit, true)}€`}
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1.5 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[8px] text-[#b8c4d4] font-bold uppercase tracking-tight whitespace-nowrap truncate">
                  Réussite
                </span>
                <span
                  className={`block mono text-[11.5px] font-black mt-0.5 tabular-nums whitespace-nowrap ${
                    sp.count === 0 ? 'text-[#878d97]' : 'text-white'
                  }`}
                >
                  {sp.count === 0 ? '—' : `${sp.winrate}%`}
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1.5 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[8px] text-[#b8c4d4] font-bold uppercase tracking-tight whitespace-nowrap truncate">
                  Rendement
                </span>
                <span
                  className={`block mono text-[11.5px] font-black mt-0.5 tabular-nums whitespace-nowrap ${
                    sp.count === 0
                      ? 'text-[#878d97]'
                      : sp.roi >= 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }`}
                >
                  {sp.count === 0 ? '—' : `${sp.roi >= 0 ? '+' : ''}${sp.roi.toFixed(1)}%`}
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] px-1 py-1.5 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[8px] text-[#b8c4d4] font-bold uppercase tracking-tight whitespace-nowrap truncate">
                  Cote moy.
                </span>
                <span
                  className={`block mono text-[11.5px] font-black mt-0.5 tabular-nums whitespace-nowrap ${
                    sp.count === 0 ? 'text-[#878d97]' : 'text-white'
                  }`}
                >
                  {sp.avgOdds}
                </span>
              </div>
            </div>

            {/* KPIs TABLETTE & PC (>= 768px) : 5 chiffres inchangés */}
            <div className="hidden md:grid md:grid-cols-5 gap-2">
              <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2 text-center min-w-0">
                <span className="block text-[10.5px] text-[#b8c4d4] font-bold uppercase truncate">
                  Base 8 000€
                </span>
                <span
                  style={{ color: theme.color }}
                  className="block mono text-[15px] font-black mt-0.5 tabular-nums truncate"
                >
                  {sp.currentBk.toLocaleString('fr-FR', {
                    minimumFractionDigits: Number.isInteger(sp.currentBk) ? 0 : 2,
                    maximumFractionDigits: 2,
                  })}€
                </span>
                <span
                  className={`block mono text-[11px] font-bold mt-0.5 tabular-nums truncate ${
                    sp.count === 0 ? 'text-[#878d97]' : sp.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {sp.count === 0 ? '0€' : `${formatCompactExactEuro(sp.profit, true)}€`}
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2 text-center min-w-0">
                <span className="block text-[10.5px] text-[#b8c4d4] font-bold uppercase truncate">
                  Paris
                </span>
                <span className="block mono text-[15px] font-black text-white mt-0.5 tabular-nums truncate">
                  {sp.count}
                </span>
                <span className="block mono text-[11px] font-bold mt-0.5 tabular-nums truncate">
                  <span className="inline-flex items-center gap-[2px]">
                    <span className="text-white">{sp.wins}</span>
                    <span className="text-emerald-400">W</span>
                  </span>
                  <span className="text-[#63636b] mx-0.5">/</span>
                  <span className="inline-flex items-center gap-[2px]">
                    <span className="text-white">{sp.losses}</span>
                    <span className="text-red-400">L</span>
                  </span>
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[10.5px] text-[#b8c4d4] font-bold uppercase truncate">
                  Réussite
                </span>
                <span
                  className={`block mono text-[15px] font-black mt-0.5 tabular-nums truncate ${
                    sp.count === 0 ? 'text-[#878d97]' : 'text-white'
                  }`}
                >
                  {sp.count === 0 ? '—' : `${sp.winrate}%`}
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[10.5px] text-[#b8c4d4] font-bold uppercase truncate">
                  Rendement
                </span>
                <span
                  className={`block mono text-[15px] font-black mt-0.5 tabular-nums truncate ${
                    sp.count === 0
                      ? 'text-[#878d97]'
                      : sp.roi >= 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }`}
                >
                  {sp.count === 0 ? '—' : `${sp.roi >= 0 ? '+' : ''}${sp.roi.toFixed(1)}%`}
                </span>
              </div>

              <div className="rounded-xl bg-[#09090b] border border-[#27272c] p-2 text-center min-w-0 flex flex-col justify-center">
                <span className="block text-[10.5px] text-[#b8c4d4] font-bold uppercase truncate">
                  Cote moy.
                </span>
                <span
                  className={`block mono text-[15px] font-black mt-0.5 tabular-nums truncate ${
                    sp.count === 0 ? 'text-[#878d97]' : 'text-white'
                  }`}
                >
                  {sp.avgOdds}
                </span>
              </div>
            </div>

            {/* Courbe TÉLÉPHONE (< 768px) : toujours ouverte par défaut */}
            <div className="block md:hidden">
              <InteractiveCurveChart
                title={`Courbe ${sp.sport}`}
                points={sp.curvePoints}
                accentColor={theme.color}
                gradientId={`sportGrad-mob-${rubrique}-${sp.sportKey}`}
                heightClassName="h-36"
                emptyDefaultValue={sp.initialBk}
              />
            </div>

            {/* Courbe TABLETTE (768px - 1023px) : toujours ouverte comme sur téléphone */}
            <div className="hidden md:block lg:hidden">
              <InteractiveCurveChart
                title={`Courbe ${sp.sport}`}
                points={sp.curvePoints}
                accentColor={theme.color}
                gradientId={`sportGrad-tab-${rubrique}-${sp.sportKey}`}
                heightClassName="h-52"
                emptyDefaultValue={sp.initialBk}
              />
            </div>

            {/* Courbe PC (>= 1024px) : inchangée (dépliable via bouton) */}
            {isCurveOpen && (
              <div className="hidden lg:block">
                <InteractiveCurveChart
                  title={`Courbe ${sp.sport}`}
                  points={sp.curvePoints}
                  accentColor={theme.color}
                  gradientId={`sportGrad-${rubrique}-${sp.sportKey}`}
                  heightClassName="h-52"
                  emptyDefaultValue={sp.initialBk}
                />
              </div>
            )}

            {/* Bas de carte TÉLÉPHONE (< 768px) : Paris (total W/L) à côté de Forme */}
            <div className="flex md:hidden flex-wrap items-center gap-2 rounded-xl bg-[#09090b] border border-[#27272c] px-2.5 py-2 min-h-[38px]">
              {sp.count === 0 ? (
                <p className="text-[12px] text-[#9aa6b6] font-semibold text-center w-full">
                  Aucun pari pour l&apos;instant
                </p>
              ) : (
                <>
                  <div className="inline-flex items-center gap-1 mono text-[10.5px] font-black tabular-nums shrink-0 whitespace-nowrap">
                    <span className="text-[#878d97] text-[9.5px] font-bold uppercase">Paris</span>
                    <span className="text-white">{sp.count}</span>
                    <span className="text-[#52525b]">·</span>
                    <span className="inline-flex items-center gap-[2px]">
                      <span className="text-white">{sp.wins}</span>
                      <span className="text-emerald-400">W</span>
                    </span>
                    <span className="text-[#52525b]">/</span>
                    <span className="inline-flex items-center gap-[2px]">
                      <span className="text-white">{sp.losses}</span>
                      <span className="text-red-400">L</span>
                    </span>
                  </div>

                  <span className="w-px h-3.5 bg-[#313137] shrink-0" aria-hidden="true" />

                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <span className="text-[10px] text-[#878d97] font-bold shrink-0">
                      Forme :
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap justify-start">
                      {sp.recentForm.map((rf) => (
                        <span
                          key={rf.id}
                          title={
                            rf.outcome === 'W'
                              ? 'Win (Gagné)'
                              : rf.outcome === 'L'
                              ? 'Loss (Perdu)'
                              : 'Remboursé (Void)'
                          }
                          className={`inline-flex items-center justify-center mono text-[10.5px] font-black leading-none ${
                            rf.outcome === 'W'
                              ? 'text-emerald-400'
                              : rf.outcome === 'L'
                              ? 'text-red-400'
                              : 'text-[#cbd5e1]'
                          }`}
                        >
                          {rf.outcome}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Forme récente TABLETTE & PC (>= 768px) : inchangée */}
            <div className="hidden md:flex rounded-xl bg-[#09090b] border border-[#27272c] p-2.5 items-center justify-start gap-2.5 min-h-[44px]">
              {sp.count === 0 ? (
                <p className="text-[13px] text-[#9aa6b6] font-semibold text-center w-full">
                  Aucun pari pour l&apos;instant
                </p>
              ) : (
                <>
                  <span className="text-[12px] text-[#878d97] font-bold shrink-0">
                    Forme (10) :
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap justify-start">
                    {sp.recentForm.map((rf) => (
                      <span
                        key={rf.id}
                        title={
                          rf.outcome === 'W'
                            ? 'Win (Gagné)'
                            : rf.outcome === 'L'
                            ? 'Loss (Perdu)'
                            : 'Remboursé (Void)'
                        }
                        className={`inline-flex items-center justify-center mono text-[11.5px] font-black leading-none ${
                          rf.outcome === 'W'
                            ? 'text-emerald-400'
                            : rf.outcome === 'L'
                            ? 'text-red-400'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        {rf.outcome}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </section>
  );
};
