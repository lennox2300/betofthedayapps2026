import React, { useEffect, useMemo, useState } from 'react';
import { Pick, SportAgent } from '../types';
import { HistorySportFilterOption, PicksListView, StatusFilter } from './PicksListView';
import { DayFormSummary } from './DayFormSummary';
import { MonthlyRecapCards } from './MonthlyRecapCards';
import { UsSportIcon } from './UsSportIcon';
import {
  RubriqueKey,
  comparePicksChronologicalAsc,
  comparePicksDayDescTimeAsc,
  formatEuroSigned,
  formatParisDateIso,
  getParisDateIso,
  getParisTodayIso,
  getPickOutcomeCode,
  getPickProfit,
  isPickLost,
  isPickSettled,
  isPickVoid,
  isPickWon,
  roundEuroCents,
} from '../utils/pickDisplay';
import {
  MainSportCategory,
  classifyPickSport,
} from '../utils/sportUtils';
import {
  ArchivedSeasonRecord,
  SeasonInfo,
  getNextPurgeDateLabel,
  getSeasonInfoForDate,
  getSeasonInfoForYearPair,
  loadSeasonArchives,
  mergeArchivedMonthForScope,
} from '../utils/seasonArchive';
import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import { useSiteConfig } from '../utils/siteBranding';

interface HistoryPageProps {
  picks: Pick[];
  /** All standard picks (before top sport filter) so Vue par sport & Saisons stay complete */
  allPicks?: Pick[];
  agents: SportAgent[];
  rubrique: RubriqueKey;
  rubriqueDisplayName: string;
  accentColor: string;
  sportLabel?: string;
  isVipUser: boolean;
  isAuthenticated?: boolean;
  expandedAnalysis: Record<string, boolean>;
  onToggleAnalysis: (id: string) => void;
  onSelectTipster: (rubriqueId: RubriqueKey) => void;
  onBackHome: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  bankrollNode?: React.ReactNode;
  selectedDayIso?: string | null;
  onClearDayFilter?: () => void;
  topSport?: 'All' | MainSportCategory;
  onSelectTopSport?: (next: 'All' | MainSportCategory) => void;
}

function getPickLocalIso(p: Pick): string {
  return getParisDateIso(p.dateTime);
}

function getMonthKey(d: Date): string {
  return formatParisDateIso(d).slice(0, 7);
}

function getMonthLabel(d: Date): string {
  const raw = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function getCompactMonthLabel(d: Date): string {
  const raw = d.toLocaleDateString('fr-FR', { month: 'long', year: '2-digit' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  picks,
  allPicks,
  agents,
  rubrique,
  rubriqueDisplayName,
  accentColor,
  isVipUser,
  isAuthenticated = false,
  expandedAnalysis,
  onToggleAnalysis,
  onSelectTipster,
  onBackHome,
  onOpenLogin,
  onOpenRegister,
  bankrollNode,
  selectedDayIso = null,
  onClearDayFilter,
  topSport = 'All',
  onSelectTopSport,
}) => {
  const siteConfig = useSiteConfig();
  // Option pour afficher l'espace actif seul ou Public + VIP regroupés
  const [scopeMode, setScopeMode] = useState<'current' | 'all'>('current');
  const [historySport, setHistorySport] = useState<HistorySportFilterOption>(
    topSport !== 'All' ? topSport : 'all'
  );
  const [historyStatusFilter, setHistoryStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    setHistorySport(topSport !== 'All' ? topSport : 'all');
  }, [rubrique, topSport]);

  useEffect(() => {
    setHistoryStatusFilter('all');
  }, [rubrique]);

  const todayIso = useMemo(() => getParisTodayIso(), []);
  const parisNowMidday = useMemo(() => {
    const [y, m, d] = todayIso.split('-').map((n) => parseInt(n, 10));
    return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
  }, [todayIso]);
  const todayMonthKey = useMemo(() => todayIso.slice(0, 7), [todayIso]);
  const currentMonthLabel = useMemo(() => getMonthLabel(parisNowMidday), [parisNowMidday]);
  const compactMonthLabel = useMemo(() => getCompactMonthLabel(parisNowMidday), [parisNowMidday]);
  const currentMonthOnlyLabel = useMemo(() => {
    const raw = parisNowMidday.toLocaleDateString('fr-FR', { month: 'long' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [parisNowMidday]);
  const prevMonthDate = useMemo(() => {
    return new Date(parisNowMidday.getFullYear(), parisNowMidday.getMonth() - 1, 1, 12, 0, 0, 0);
  }, [parisNowMidday]);
  const prevMonthKey = useMemo(() => getMonthKey(prevMonthDate), [prevMonthDate]);
  const prevMonthLabel = useMemo(() => getMonthLabel(prevMonthDate), [prevMonthDate]);
  const prevMonthPurgeLabel = useMemo(() => getNextPurgeDateLabel(prevMonthKey), [prevMonthKey]);
  const currentSeasonInfo = useMemo(() => getSeasonInfoForDate(parisNowMidday), [parisNowMidday]);

  const [isCurrentMonthVoletOpen, setIsCurrentMonthVoletOpen] = useState(false);
  const [isPrevMonthVoletOpen, setIsPrevMonthVoletOpen] = useState(false);
  const [openSeasons, setOpenSeasons] = useState<Record<string, boolean>>({});
  const [selectedMonthBySeason, setSelectedMonthBySeason] = useState<Record<string, string>>({});
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>(currentSeasonInfo.seasonId);

  const effectiveRecapRubrique: RubriqueKey | 'ALL' =
    scopeMode === 'all' ? 'ALL' : rubrique;
  const effectiveAccent = scopeMode === 'all' ? '#fbbf24' : accentColor;
  const effectiveDisplayName = scopeMode === 'all' ? 'Public + VIP' : rubriqueDisplayName;

  // All standard picks for the active profile/scope (independent of top sport pill)
  const profileAllPicks = useMemo(() => {
    const source = allPicks ?? picks;
    return source.filter((p) => {
      if (scopeMode === 'all') return true;
      if (rubrique === 'PUBLIC') {
        return p.isPublic === true;
      }
      return p.isPublic !== true;
    });
  }, [allPicks, picks, scopeMode, rubrique]);

  // Current month (or selected day) picks BEFORE sport filter for dedicated PC filter counts
  const scopedBasePicks = useMemo(() => {
    if (selectedDayIso) {
      return profileAllPicks.filter((p) => getPickLocalIso(p) === selectedDayIso);
    }

    // Par défaut : uniquement le mois en cours (les mois passés sont purgés en fin de saison le 31 août)
    return profileAllPicks.filter((p) => {
      const d = p.dateTime ? new Date(p.dateTime) : null;
      if (!d || isNaN(d.getTime())) return false;
      return getMonthKey(d) === todayMonthKey;
    });
  }, [profileAllPicks, selectedDayIso, todayMonthKey]);

  const includeUsSport =
    rubrique === 'VIP' ||
    scopeMode === 'all' ||
    scopedBasePicks.some((p) => classifyPickSport(p) === 'Multisport');

  const historySportCounts = useMemo(() => {
    const counts = {
      all: 0,
      Foot: 0,
      Basket: 0,
      Tennis: 0,
      Multisport: 0,
    };
    for (const p of scopedBasePicks) {
      const code = getPickOutcomeCode(p.status);
      const matchesStatus =
        historyStatusFilter === 'all' ? code !== 'P' : code === historyStatusFilter;
      if (!matchesStatus) continue;
      counts.all += 1;
      const cat = classifyPickSport(p);
      counts[cat] += 1;
    }
    return counts;
  }, [scopedBasePicks, historyStatusFilter]);

  const scopedPicks = useMemo(() => {
    const filtered =
      historySport === 'all'
        ? scopedBasePicks
        : scopedBasePicks.filter((p) => classifyPickSport(p) === historySport);
    return [...filtered].sort(
      selectedDayIso ? comparePicksChronologicalAsc : comparePicksDayDescTimeAsc
    );
  }, [scopedBasePicks, historySport, selectedDayIso]);

  const seasonArchives = useMemo(() => loadSeasonArchives(), [profileAllPicks, todayMonthKey]);

  // Paris réglés du mois (jour récent en premier, et par heure chronologique dans chaque journée) : 8 premiers dans la liste, 9e et + dans le volet du mois
  const settledScopedMonthPicks = useMemo(() => {
    return scopedPicks
      .filter((p) => isPickSettled(p.status))
      .sort(comparePicksDayDescTimeAsc);
  }, [scopedPicks]);

  const overflowMonthPicks = useMemo(() => {
    if (selectedDayIso) return [];
    return settledScopedMonthPicks.slice(8);
  }, [settledScopedMonthPicks, selectedDayIso]);

  // Mois précédent (M-1) conservé en historique tout le mois suivant jusqu'au 5 de M+2 (ses 2 cartes au-dessus + ses paris en dessous)
  const prevMonthAllScopedPicks = useMemo(() => {
    if (selectedDayIso) return [];
    return profileAllPicks
      .filter((p) => {
        if (!p.dateTime || !isPickSettled(p.status)) return false;
        const d = new Date(p.dateTime);
        if (isNaN(d.getTime())) return false;
        if (getMonthKey(d) !== prevMonthKey) return false;
        if (historySport !== 'all' && classifyPickSport(p) !== historySport) return false;
        return true;
      })
      .sort(comparePicksDayDescTimeAsc);
  }, [profileAllPicks, selectedDayIso, prevMonthKey, historySport]);

  const prevMonthVoletStats = useMemo(() => {
    const list = profileAllPicks.filter((p) => {
      if (!p.dateTime || !isPickSettled(p.status)) return false;
      const d = new Date(p.dateTime);
      if (isNaN(d.getTime())) return false;
      return getMonthKey(d) === prevMonthKey;
    });
    let wins = 0;
    let losses = 0;
    let profit = 0;
    let wlMises = 0;
    for (const p of list) {
      profit += getPickProfit(p);
      if (!isPickVoid(p.status)) {
        if (isPickWon(p.status)) {
          wins += 1;
          wlMises += p.stakeUnits;
        } else if (isPickLost(p.status)) {
          losses += 1;
          wlMises += p.stakeUnits;
        }
      }
    }
    profit = roundEuroCents(profit);
    wlMises = roundEuroCents(wlMises);
    const wl = wins + losses;
    return {
      count: list.length,
      wins,
      losses,
      profit,
      winrate: wl > 0 ? Math.round((wins / wl) * 100) : 0,
      roi: wlMises > 0 ? (profit / wlMises) * 100 : 0,
    };
  }, [profileAllPicks, prevMonthKey]);

  const currentMonthVoletStats = useMemo(() => {
    if (settledScopedMonthPicks.length > 0) {
      let wins = 0;
      let losses = 0;
      let profit = 0;
      let wlMises = 0;
      for (const p of settledScopedMonthPicks) {
        profit += getPickProfit(p);
        if (!isPickVoid(p.status)) {
          if (isPickWon(p.status)) {
            wins += 1;
            wlMises += p.stakeUnits;
          } else if (isPickLost(p.status)) {
            losses += 1;
            wlMises += p.stakeUnits;
          }
        }
      }
      profit = roundEuroCents(profit);
      wlMises = roundEuroCents(wlMises);
      const wl = wins + losses;
      return {
        count: settledScopedMonthPicks.length,
        wins,
        losses,
        profit,
        winrate: wl > 0 ? Math.round((wins / wl) * 100) : 0,
        roi: wlMises > 0 ? (profit / wlMises) * 100 : 0,
        isPurgedOnly: false,
      };
    }

    // Fallback si la liste du mois vient d'être effacée le 10 du mois suivant
    const archMonth = seasonArchives[currentSeasonInfo.seasonId]?.months?.[todayMonthKey];
    if (archMonth) {
      const merged = mergeArchivedMonthForScope(archMonth, effectiveRecapRubrique, 'all');
      if (merged.totalSettled > 0) {
        return {
          count: merged.totalSettled,
          wins: merged.wins,
          losses: merged.losses,
          profit: merged.profit,
          winrate: merged.winrate,
          roi: merged.wlMises > 0 ? (merged.profit / merged.wlMises) * 100 : 0,
          isPurgedOnly: true,
        };
      }
    }

    return {
      count: 0,
      wins: 0,
      losses: 0,
      profit: 0,
      winrate: 0,
      roi: 0,
      isPurgedOnly: false,
    };
  }, [
    settledScopedMonthPicks,
    seasonArchives,
    currentSeasonInfo.seasonId,
    todayMonthKey,
    effectiveRecapRubrique,
  ]);

  // Build seasons (31 août -> 31 août): each season holds in 1 block with 12 month numbers + 2 cards
  const seasonGroups = useMemo(() => {
    type SeasonMonthRow = {
      num: string;
      monthKey: string;
      fullLabel: string;
      shortLabel: string;
      count: number;
      wins: number;
      losses: number;
      profit: number;
      mises: number;
      isFuture: boolean;
      isCurrentMonth: boolean;
    };

    type SeasonGroup = {
      info: SeasonInfo;
      isCurrent: boolean;
      count: number;
      wins: number;
      losses: number;
      profit: number;
      winrate: number;
      roi: number;
      months: SeasonMonthRow[];
      defaultMonthKey: string;
    };

    // Collect startYears from active season, archived seasons, and any live picks
    const startYearsSet = new Set<number>([currentSeasonInfo.startYear]);
    for (const arch of Object.values(seasonArchives) as ArchivedSeasonRecord[]) {
      if (typeof arch.startYear === 'number') {
        startYearsSet.add(arch.startYear);
      }
    }
    for (const p of profileAllPicks) {
      if (!p.dateTime) continue;
      const d = new Date(p.dateTime);
      if (isNaN(d.getTime())) continue;
      startYearsSet.add(getSeasonInfoForDate(d).startYear);
    }

    // Index live settled picks by monthKey
    const liveByMonth = new Map<
      string,
      { count: number; wins: number; losses: number; profit: number; mises: number }
    >();
    for (const p of profileAllPicks) {
      if (!p.dateTime || !isPickSettled(p.status)) continue;
      const d = new Date(p.dateTime);
      if (isNaN(d.getTime())) continue;
      const mKey = getMonthKey(d);
      if (!liveByMonth.has(mKey)) {
        liveByMonth.set(mKey, { count: 0, wins: 0, losses: 0, profit: 0, mises: 0 });
      }
      const entry = liveByMonth.get(mKey)!;
      entry.count += 1;
      if (!isPickVoid(p.status)) {
        if (isPickWon(p.status)) {
          entry.wins += 1;
          entry.mises += p.stakeUnits;
        } else if (isPickLost(p.status)) {
          entry.losses += 1;
          entry.mises += p.stakeUnits;
        }
      }
      entry.profit = roundEuroCents(entry.profit + getPickProfit(p));
    }

    const groups: SeasonGroup[] = Array.from(startYearsSet)
      .sort((a, b) => b - a)
      .map((startYear) => {
        const info = getSeasonInfoForYearPair(startYear);
        const isCurrent = info.seasonId === currentSeasonInfo.seasonId;
        const archRecord = seasonArchives[info.seasonId];

        const months: SeasonMonthRow[] = info.months.map((mDesc) => {
          const live = liveByMonth.get(mDesc.monthKey);
          let count = 0;
          let wins = 0;
          let losses = 0;
          let profit = 0;
          let mises = 0;

          if (live && live.count > 0) {
            count = live.count;
            wins = live.wins;
            losses = live.losses;
            profit = live.profit;
            mises = live.mises;
          } else if (archRecord?.months?.[mDesc.monthKey]) {
            const merged = mergeArchivedMonthForScope(
              archRecord.months[mDesc.monthKey],
              effectiveRecapRubrique,
              'all'
            );
            count = merged.totalSettled;
            wins = merged.wins;
            losses = merged.losses;
            profit = merged.profit;
            mises = merged.wlMises || 0;
          }

          return {
            num: mDesc.num,
            monthKey: mDesc.monthKey,
            fullLabel: mDesc.fullLabel,
            shortLabel: mDesc.shortLabel,
            count,
            wins,
            losses,
            profit,
            mises,
            isFuture: mDesc.monthKey > todayMonthKey,
            isCurrentMonth: mDesc.monthKey === todayMonthKey,
          };
        });

        const count = months.reduce((acc, m) => acc + m.count, 0);
        const wins = months.reduce((acc, m) => acc + m.wins, 0);
        const losses = months.reduce((acc, m) => acc + m.losses, 0);
        const profit = roundEuroCents(months.reduce((acc, m) => acc + m.profit, 0));
        const totalMises = roundEuroCents(months.reduce((acc, m) => acc + m.mises, 0));
        const wlTotal = wins + losses;
        const winrate = wlTotal > 0 ? Math.round((wins / wlTotal) * 100) : 0;
        const roi = totalMises > 0 ? (profit / totalMises) * 100 : 0;

        const monthsWithData = months.filter((m) => m.count > 0);
        const pastMonthsWithData = monthsWithData.filter((m) => m.monthKey < todayMonthKey);
        const defaultMonthKey = isCurrent
          ? pastMonthsWithData[pastMonthsWithData.length - 1]?.monthKey ||
            (months.some((m) => m.monthKey === todayMonthKey) ? todayMonthKey : months[0].monthKey)
          : monthsWithData[monthsWithData.length - 1]?.monthKey || months[0].monthKey;

        return {
          info,
          isCurrent,
          count,
          wins,
          losses,
          profit,
          winrate,
          roi,
          months,
          defaultMonthKey,
        };
      });

    return groups;
  }, [
    currentSeasonInfo,
    seasonArchives,
    profileAllPicks,
    effectiveRecapRubrique,
    todayMonthKey,
  ]);

  const toggleSeason = (seasonId: string) => {
    setOpenSeasons((prev) => ({ ...prev, [seasonId]: !prev[seasonId] }));
  };

  return (
    <div className="w-full space-y-2 lg:space-y-4">
      {/* Bankroll PC (identique à l'accueil avec flèche blanche pour la courbe) & Mobile/Tablette compact */}
      {bankrollNode && (
        <div id="history-bankroll-section" className="w-full scroll-mt-[72px]">
          {bankrollNode}
        </div>
      )}

      {/* Top Bar (PC lg+: collée directement sous la bankroll ; Mobile & Tablet < lg: masquée) */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#151518] border border-[#27272c] px-4 xl:px-5 py-2.5 lg:-mt-2.5">
        <div className="flex items-center gap-2 xl:gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[32px] md:min-h-[36px] px-2.5 md:px-3 rounded-lg md:rounded-xl bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[#e8edf5] text-[11.5px] md:text-[12.5px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft size={13} />
            <span className="md:hidden">Accueil</span>
            <span className="hidden md:inline">Retour à l'accueil</span>
          </button>

          <h1 className="text-[15.5px] xl:text-[17px] font-black text-white whitespace-nowrap">
            Historique et bilan
          </h1>

          {/* Badge Public · Mois suivi directement des filtres Global / Foot / Basket / Tennis (+ US) */}
          <button
            type="button"
            onClick={() => {
              setScopeMode('current');
              setHistorySport('all');
              onSelectTopSport?.('All');
            }}
            title={`Afficher ${rubriqueDisplayName} (Global)`}
            style={{
              borderColor: `${effectiveAccent}66`,
              backgroundColor: `${effectiveAccent}1a`,
              color: effectiveAccent,
            }}
            className="mono text-[10.5px] font-extrabold px-2.5 py-1 rounded-full border uppercase inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition whitespace-nowrap"
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: effectiveAccent }}
            />
            <span>
              {effectiveDisplayName}
              {!selectedDayIso ? ` · ${currentMonthLabel}` : ''}
            </span>
          </button>

          {(() => {
            const sportItems: Array<{
              id: HistorySportFilterOption;
              label: string;
              emoji?: string;
              count: number;
            }> = [
              { id: 'all', label: 'Global', count: historySportCounts.all },
              { id: 'Foot', label: 'Foot', emoji: '⚽️', count: historySportCounts.Foot },
              { id: 'Basket', label: 'Basket', emoji: '🏀', count: historySportCounts.Basket },
              { id: 'Tennis', label: 'Tennis', emoji: '🎾', count: historySportCounts.Tennis },
            ];
            if (includeUsSport) {
              sportItems.push({
                id: 'Multisport',
                label: 'US',
                count: historySportCounts.Multisport,
              });
            }

            return (
              <div className="flex flex-wrap items-center gap-1 xl:gap-1.5">
                {sportItems.map((item) => {
                  const active = historySport === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const next =
                          item.id !== 'all' && historySport === item.id ? 'all' : item.id;
                        setHistorySport(next);
                        onSelectTopSport?.(next === 'all' ? 'All' : next);
                      }}
                      style={
                        active
                          ? {
                              borderColor: effectiveAccent,
                              backgroundColor: effectiveAccent,
                              color: '#111827',
                            }
                          : undefined
                      }
                      title={item.id === 'Multisport' ? 'Sport US' : item.label}
                      className={`min-h-[30px] px-2 xl:px-2.5 rounded-[9px] border text-[11px] xl:text-[11.5px] font-extrabold inline-flex items-center gap-1 xl:gap-1.5 transition cursor-pointer whitespace-nowrap tabular-nums ${
                        active
                          ? 'shadow-sm'
                          : 'border-[#313137] bg-[#0e0e11] text-[#e8edf5] hover:border-[#52525b]'
                      }`}
                    >
                      {item.id === 'Multisport' ? (
                        <UsSportIcon size="md" title="Sport US" />
                      ) : (
                        <>
                          {item.emoji && (
                            <span className="text-[11px] xl:text-[11.5px] leading-none shrink-0">
                              {item.emoji}
                            </span>
                          )}
                          <span>{item.label}</span>
                        </>
                      )}
                      <span
                        className={`mono text-[10px] xl:text-[10.5px] ${
                          active ? 'text-[#111827] font-black' : 'opacity-75'
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* Regroupement Public + VIP sur la même page */}
        <div className="flex items-center gap-1 p-[2px] md:p-[3px] rounded-lg md:rounded-xl bg-[#0e0e11] border border-[#313137]">
          <button
            type="button"
            onClick={() => setScopeMode('current')}
            style={
              rubriqueDisplayName === 'VIP'
                ? undefined
                : scopeMode === 'current'
                  ? { backgroundColor: accentColor, color: '#111827' }
                  : undefined
            }
            className={
              rubriqueDisplayName === 'VIP'
                ? `min-h-[28px] md:min-h-[30px] w-[50px] md:w-[58px] rounded-[6px] md:rounded-[8px] border inline-flex items-center justify-center overflow-hidden transition cursor-pointer shrink-0 ${
                    scopeMode === 'current'
                      ? 'bg-black border-[#fbbf24] shadow-sm'
                      : 'bg-[#070709] border-transparent opacity-80 hover:opacity-100'
                  }`
                : `min-h-[28px] md:min-h-[30px] px-2.5 md:px-3 rounded-[6px] md:rounded-[8px] text-[11px] md:text-[12px] font-extrabold transition cursor-pointer ${
                    scopeMode === 'current' ? '' : 'text-[#c3ccdb] hover:text-white'
                  }`
            }
          >
            {rubriqueDisplayName === 'VIP' ? (
              <>
                <span className="sr-only">VIP</span>
                <img
                  src={siteConfig.badges.vipMenu}
                  alt="VIP"
                  draggable={false}
                  className="w-[42px] md:w-[48px] h-[14px] md:h-[16px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                />
              </>
            ) : (
              rubriqueDisplayName
            )}
          </button>
          <button
            type="button"
            onClick={() => setScopeMode('all')}
            style={
              scopeMode === 'all'
                ? { backgroundColor: '#fbbf24', color: '#111827' }
                : undefined
            }
            className={`min-h-[28px] md:min-h-[30px] px-2.5 md:px-3 rounded-[6px] md:rounded-[8px] text-[11px] md:text-[12px] font-extrabold transition cursor-pointer ${
              scopeMode === 'all' ? '' : 'text-[#c3ccdb] hover:text-white'
            }`}
          >
            Tous (Public + VIP)
          </button>
        </div>
      </div>

      {/* Day Filter Pill if narrowed down from Timeline */}
      {selectedDayIso && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0e0e11] border border-[#313137] px-3.5 py-2">
          <span className="mono text-[12px] text-[#e8edf5]">
            Filtre actif :{' '}
            <strong style={{ color: accentColor }}>Journée du {selectedDayIso}</strong>
          </span>
          <button
            type="button"
            onClick={() => onClearDayFilter?.()}
            className="mono text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[#404048] text-[#c3ccdb] hover:text-white cursor-pointer"
          >
            Revenir au mois en cours ✕
          </button>
        </div>
      )}

      {/* Forme du jour par sport joué lorsque l'utilisateur consulte un jour passé */}
      {selectedDayIso && selectedDayIso < todayIso && (
        <DayFormSummary
          picks={scopedPicks}
          dayIso={selectedDayIso}
          accentColor={accentColor}
        />
      )}

      {/* Main List capped to 8 latest bets (no pagination; 9+ go into current month volet below) */}
      <PicksListView
        picks={scopedPicks}
        agents={agents}
        accentColor={effectiveAccent}
        isVipUser={isVipUser}
        isAuthenticated={isAuthenticated}
        expandedAnalysis={expandedAnalysis}
        onToggleAnalysis={onToggleAnalysis}
        onSelectTipster={onSelectTipster}
        onOpenLogin={onOpenLogin}
        onOpenRegister={onOpenRegister}
        showPagination={false}
        sortMode={selectedDayIso ? 'chronological' : 'day-desc-time-asc'}
        maxVisibleItems={selectedDayIso ? undefined : 8}
        overflowArchiveCount={selectedDayIso ? 0 : overflowMonthPicks.length}
        overflowMonthLabel={currentMonthLabel}
        onSeeMoreHistory={
          !selectedDayIso
            ? () => {
                setIsCurrentMonthVoletOpen(true);
                requestAnimationFrame(() => {
                  document
                    .getElementById('history-month-archive-volet')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
              }
            : undefined
        }
        seeMoreHistoryLabel={`Voir la suite de l'historique · ${currentMonthLabel}`}
        allStatusLabel="Paris joués"
        hideHeaderTextOnLg={!selectedDayIso}
        titleAsBadge={true}
        titleBadgeColor={effectiveAccent}
        statusFilter={historyStatusFilter}
        onStatusFilterChange={setHistoryStatusFilter}
        keepFiltersVisible={scopedBasePicks.length > 0}
        title={
          selectedDayIso
            ? `Paris du ${selectedDayIso}`
            : scopeMode === 'all'
            ? `Historique · Public + VIP · ${currentMonthLabel}`
            : `Historique · ${rubriqueDisplayName} · ${currentMonthLabel}`
        }
        mobileTitle={
          selectedDayIso
            ? `Paris du ${selectedDayIso}`
            : scopeMode === 'all'
            ? `Historique · Public + VIP · ${compactMonthLabel}`
            : `Historique · ${rubriqueDisplayName} · ${compactMonthLabel}`
        }
        showMobileVisibleForm={!selectedDayIso}
        subtitle={
          selectedDayIso
            ? 'Sélection filtrée · cliquez sur « Revenir au mois en cours » pour retrouver tout le mois.'
            : undefined
        }
      />

      {/* 2 CARTES BILAN EN FIN DE LISTE DES 8 PARIS (Vue par sport + Bilan du mois) */}
      <MonthlyRecapCards
        rubrique={effectiveRecapRubrique}
        displayName={effectiveDisplayName}
        accentColor={effectiveAccent}
        picks={profileAllPicks}
        targetMonthKey={selectedDayIso ? selectedDayIso.slice(0, 7) : todayMonthKey}
        allowGlobalOnLeftCard={!selectedDayIso}
        seasonArchives={seasonArchives}
      />

      {/* VOLET DU MOIS EN COURS (même style que Saison — les paris à partir du 9ᵉ s'y rangent directement) */}
      {!selectedDayIso && (() => {
        const monthPositive = currentMonthVoletStats.profit >= 0;
        return (
          <div
            id="history-month-archive-volet"
            className={`rounded-2xl border overflow-hidden scroll-mt-3 ${
              currentMonthVoletStats.count === 0
                ? 'border-[#27272c] bg-[#151518]'
                : monthPositive
                ? 'border-[#34d399]/40 bg-[#34d399]/[0.06]'
                : 'border-[#f87171]/40 bg-[#f87171]/[0.06]'
            }`}
          >
            <button
              type="button"
              onClick={() => setIsCurrentMonthVoletOpen((prev) => !prev)}
              className="w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
            >
              {/* Version Téléphone (< 640px) : Titre + badge nb paris optionnel + grille 3 KPIs (Profit Net, Réussite, ROI) */}
              <div className="flex flex-col gap-2 sm:hidden">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[#c3ccdb] shrink-0">
                      {isCurrentMonthVoletOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </span>
                    <h3 className="text-[14px] font-extrabold text-white whitespace-nowrap truncate">
                      {currentMonthLabel}
                    </h3>
                    {overflowMonthPicks.length > 0 && (
                      <span className="mono text-[9.5px] font-bold px-1.5 py-0.5 rounded-full border border-[#ffcc4d]/40 bg-[#ffcc4d]/10 text-[#ffcc4d] whitespace-nowrap">
                        +{overflowMonthPicks.length}
                      </span>
                    )}
                  </div>
                  <span className="text-[#cbd5e1] text-[14px] shrink-0">
                    {isCurrentMonthVoletOpen ? '▴' : '▾'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/[0.06]">
                  <div>
                    <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                      PROFIT NET
                    </small>
                    <b
                      className={`mono text-[12.5px] font-extrabold tabular-nums whitespace-nowrap ${
                        currentMonthVoletStats.count === 0
                          ? 'text-[#9aa7bd]'
                          : monthPositive
                          ? 'text-[#34d399]'
                          : 'text-[#f87171]'
                      }`}
                    >
                      {formatEuroSigned(currentMonthVoletStats.profit)}
                    </b>
                  </div>

                  <div className="text-center">
                    <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                      RÉUSSITE
                    </small>
                    <b className="mono text-[12.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                      {currentMonthVoletStats.winrate}%
                    </b>
                  </div>

                  <div className="text-right">
                    <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                      ROI
                    </small>
                    <b
                      className={`mono text-[12.5px] font-extrabold tabular-nums whitespace-nowrap ${
                        currentMonthVoletStats.count === 0
                          ? 'text-[#9aa7bd]'
                          : currentMonthVoletStats.roi >= 0
                          ? 'text-[#34d399]'
                          : 'text-[#f87171]'
                      }`}
                    >
                      {currentMonthVoletStats.roi >= 0 ? '+' : ''}
                      {currentMonthVoletStats.roi.toFixed(1)}%
                    </b>
                  </div>
                </div>
              </div>

              {/* Version Tablette & PC (>= 640px) : inchangée */}
              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-5 lg:gap-7 items-center">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="text-[#c3ccdb] shrink-0">
                    {isCurrentMonthVoletOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </span>
                  <h3 className="text-[16px] font-extrabold text-white whitespace-nowrap">
                    {currentMonthLabel}
                  </h3>
                  {overflowMonthPicks.length > 0 && (
                    <span className="mono text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#ffcc4d]/40 bg-[#ffcc4d]/10 text-[#ffcc4d] whitespace-nowrap">
                      {overflowMonthPicks.length} pari{overflowMonthPicks.length > 1 ? 's' : ''} (9ᵉ et +)
                    </span>
                  )}
                </div>

                <div className="text-left">
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    PROFIT NET
                  </small>
                  <b
                    className={`mono text-[15.5px] font-extrabold tabular-nums whitespace-nowrap ${
                      currentMonthVoletStats.count === 0
                        ? 'text-[#9aa7bd]'
                        : monthPositive
                        ? 'text-[#34d399]'
                        : 'text-[#f87171]'
                    }`}
                  >
                    {formatEuroSigned(currentMonthVoletStats.profit)}
                  </b>
                </div>

                <div>
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    RÉUSSITE
                  </small>
                  <b className="text-[15px] font-extrabold text-white tabular-nums">
                    {currentMonthVoletStats.winrate}%
                  </b>
                </div>

                <div>
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    ROI
                  </small>
                  <b
                    className={`mono text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                      currentMonthVoletStats.count === 0
                        ? 'text-[#9aa7bd]'
                        : currentMonthVoletStats.roi >= 0
                        ? 'text-[#34d399]'
                        : 'text-[#f87171]'
                    }`}
                  >
                    {currentMonthVoletStats.roi >= 0 ? '+' : ''}
                    {currentMonthVoletStats.roi.toFixed(1)}%
                  </b>
                </div>

                <div>
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    W / L
                  </small>
                  <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                    <span className="inline-flex items-center gap-0.5">
                      <span className="text-white">{currentMonthVoletStats.wins}</span>
                      <span className="text-[#34d399]">W</span>
                    </span>
                    <span className="text-[#63636b] mx-1">/</span>
                    <span className="inline-flex items-center gap-0.5">
                      <span className="text-white">{currentMonthVoletStats.losses}</span>
                      <span className="text-[#f87171]">L</span>
                    </span>
                  </b>
                </div>

                <div className="text-right text-[#cbd5e1] text-[16px]">
                  {isCurrentMonthVoletOpen ? '▴' : '▾'}
                </div>
              </div>
            </button>

            {isCurrentMonthVoletOpen && (overflowMonthPicks.length > 0 || currentMonthVoletStats.isPurgedOnly) && (
              <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-2.5 border-t border-white/[0.06]">
                {overflowMonthPicks.length > 0 ? (
                  <PicksListView
                    picks={overflowMonthPicks}
                    agents={agents}
                    accentColor={effectiveAccent}
                    isVipUser={isVipUser}
                    isAuthenticated={isAuthenticated}
                    expandedAnalysis={expandedAnalysis}
                    onToggleAnalysis={onToggleAnalysis}
                    onSelectTipster={onSelectTipster}
                    onOpenLogin={onOpenLogin}
                    onOpenRegister={onOpenRegister}
                    showPagination={false}
                    showFilters={false}
                    homeCompactMode={false}
                    sortMode="day-desc-time-asc"
                  />
                ) : (
                  <div className="rounded-xl bg-[#0e0e11] border border-[#27272c] px-4 py-4 text-center text-[12px] text-[#c3ccdb]">
                    {`La liste des matchs de ${currentMonthLabel} a été effacée automatiquement. Seules les stats et les 2 cartes ci-dessus sont conservées.`}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* VOLET DU MOIS PRÉCÉDENT (M-1) : conservé tout le mois suivant avec ses 2 cartes au-dessus + ses paris en dessous jusqu'au 5 de M+2 */}
      {!selectedDayIso && prevMonthVoletStats.count > 0 && (() => {
        const prevPositive = prevMonthVoletStats.profit >= 0;
        return (
          <div
            id="history-prev-month-archive-volet"
            className={`rounded-2xl border overflow-hidden scroll-mt-3 ${
              prevPositive
                ? 'border-[#34d399]/35 bg-[#34d399]/[0.05]'
                : 'border-[#f87171]/35 bg-[#f87171]/[0.05]'
            }`}
          >
            <button
              type="button"
              onClick={() => setIsPrevMonthVoletOpen((prev) => !prev)}
              className="w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
            >
              {/* Version Téléphone (< 640px) */}
              <div className="flex flex-col gap-2 sm:hidden">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="text-[#c3ccdb] shrink-0">
                      {isPrevMonthVoletOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </span>
                    <h3 className="text-[14px] font-extrabold text-white whitespace-nowrap truncate">
                      {prevMonthLabel}
                    </h3>
                    <span className="mono text-[9.5px] font-bold px-1.5 py-0.5 rounded-full border border-[#404048] bg-[#0e0e11] text-[#cbd5e1] whitespace-nowrap">
                      {prevMonthVoletStats.count} pari{prevMonthVoletStats.count > 1 ? 's' : ''}
                    </span>
                  </div>
                  <span className="text-[#cbd5e1] text-[14px] shrink-0">
                    {isPrevMonthVoletOpen ? '▴' : '▾'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/[0.06]">
                  <div>
                    <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                      PROFIT NET
                    </small>
                    <b
                      className={`mono text-[12.5px] font-extrabold tabular-nums whitespace-nowrap ${
                        prevPositive ? 'text-[#34d399]' : 'text-[#f87171]'
                      }`}
                    >
                      {formatEuroSigned(prevMonthVoletStats.profit)}
                    </b>
                  </div>

                  <div className="text-center">
                    <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                      RÉUSSITE
                    </small>
                    <b className="mono text-[12.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                      {prevMonthVoletStats.winrate}%
                    </b>
                  </div>

                  <div className="text-right">
                    <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                      ROI
                    </small>
                    <b
                      className={`mono text-[12.5px] font-extrabold tabular-nums whitespace-nowrap ${
                        prevMonthVoletStats.roi >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
                      }`}
                    >
                      {prevMonthVoletStats.roi >= 0 ? '+' : ''}
                      {prevMonthVoletStats.roi.toFixed(1)}%
                    </b>
                  </div>
                </div>
              </div>

              {/* Version Tablette & PC (>= 640px) */}
              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-5 lg:gap-7 items-center">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="text-[#c3ccdb] shrink-0">
                    {isPrevMonthVoletOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </span>
                  <h3 className="text-[16px] font-extrabold text-white whitespace-nowrap">
                    {prevMonthLabel}
                  </h3>
                  <span className="mono text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#404048] bg-[#0e0e11] text-[#cbd5e1] whitespace-nowrap">
                    {prevMonthVoletStats.count} pari{prevMonthVoletStats.count > 1 ? 's' : ''} · jusqu'au {prevMonthPurgeLabel}
                  </span>
                </div>

                <div className="text-left">
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    PROFIT NET
                  </small>
                  <b
                    className={`mono text-[15.5px] font-extrabold tabular-nums whitespace-nowrap ${
                      prevPositive ? 'text-[#34d399]' : 'text-[#f87171]'
                    }`}
                  >
                    {formatEuroSigned(prevMonthVoletStats.profit)}
                  </b>
                </div>

                <div>
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    RÉUSSITE
                  </small>
                  <b className="text-[15px] font-extrabold text-white tabular-nums">
                    {prevMonthVoletStats.winrate}%
                  </b>
                </div>

                <div>
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    ROI
                  </small>
                  <b
                    className={`mono text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                      prevMonthVoletStats.roi >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
                    }`}
                  >
                    {prevMonthVoletStats.roi >= 0 ? '+' : ''}
                    {prevMonthVoletStats.roi.toFixed(1)}%
                  </b>
                </div>

                <div>
                  <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                    W / L
                  </small>
                  <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                    <span className="inline-flex items-center gap-0.5">
                      <span className="text-white">{prevMonthVoletStats.wins}</span>
                      <span className="text-[#34d399]">W</span>
                    </span>
                    <span className="text-[#63636b] mx-1">/</span>
                    <span className="inline-flex items-center gap-0.5">
                      <span className="text-white">{prevMonthVoletStats.losses}</span>
                      <span className="text-[#f87171]">L</span>
                    </span>
                  </b>
                </div>

                <div className="text-right text-[#cbd5e1] text-[16px]">
                  {isPrevMonthVoletOpen ? '▴' : '▾'}
                </div>
              </div>
            </button>

            {isPrevMonthVoletOpen && (
              <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-3 border-t border-white/[0.06]">
                {/* Les 2 cartes bilan posées par-dessus les paris du mois archivé */}
                <MonthlyRecapCards
                  rubrique={effectiveRecapRubrique}
                  displayName={effectiveDisplayName}
                  accentColor={effectiveAccent}
                  picks={profileAllPicks}
                  targetMonthKey={prevMonthKey}
                  allowGlobalOnLeftCard={false}
                  seasonArchives={seasonArchives}
                />

                {prevMonthAllScopedPicks.length > 0 && (
                  <PicksListView
                    picks={prevMonthAllScopedPicks}
                    agents={agents}
                    accentColor={effectiveAccent}
                    isVipUser={isVipUser}
                    isAuthenticated={isAuthenticated}
                    expandedAnalysis={expandedAnalysis}
                    onToggleAnalysis={onToggleAnalysis}
                    onSelectTipster={onSelectTipster}
                    onOpenLogin={onOpenLogin}
                    onOpenRegister={onOpenRegister}
                    showPagination={false}
                    showFilters={false}
                    homeCompactMode={false}
                    sortMode="day-desc-time-asc"
                  />
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* ARCHIVES PAR SAISON (Cycle 31 août -> 31 août · 1 saison = 12 mois en chiffres + 2 cartes) */}
      <div className="space-y-2.5 pt-1 md:pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-[15px] sm:text-[18px] font-extrabold text-white">
            Archives · Saisons
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            {seasonGroups.length > 1 && (
              <select
                value={
                  seasonGroups.some((s) => s.info.seasonId === selectedSeasonId)
                    ? selectedSeasonId
                    : seasonGroups[0].info.seasonId
                }
                onChange={(e) => setSelectedSeasonId(e.target.value)}
                aria-label="Choisir la saison"
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0e0e11] border border-[#313137] text-[11px] sm:text-[12px] font-bold text-white mono focus:outline-none focus:border-[#f7c600] cursor-pointer"
              >
                {seasonGroups.map((s) => (
                  <option key={s.info.seasonId} value={s.info.seasonId}>
                    {s.info.label}{s.isCurrent ? ' (En cours)' : ''}
                  </option>
                ))}
              </select>
            )}
            <span className="mono text-[11px] text-[#9aa7bd]">
              {seasonGroups.length} saison{seasonGroups.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {(seasonGroups.length > 1
            ? seasonGroups.filter(
                (s) =>
                  s.info.seasonId ===
                  (seasonGroups.some((g) => g.info.seasonId === selectedSeasonId)
                    ? selectedSeasonId
                    : seasonGroups[0].info.seasonId)
              )
            : seasonGroups
          ).map((season) => {
            const isOpen = Boolean(openSeasons[season.info.seasonId]);
            const positive = season.profit >= 0;
            const activeMonthKey =
              selectedMonthBySeason[season.info.seasonId] || season.defaultMonthKey;
            const activeMonthObj =
              season.months.find((m) => m.monthKey === activeMonthKey) || season.months[0];

            return (
              <div
                key={season.info.seasonId}
                className={`rounded-2xl border overflow-hidden ${
                  season.count === 0
                    ? 'border-[#27272c] bg-[#151518]'
                    : positive
                    ? 'border-[#34d399]/40 bg-[#34d399]/[0.06]'
                    : 'border-[#f87171]/40 bg-[#f87171]/[0.06]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleSeason(season.info.seasonId)}
                  className="w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
                >
                  {/* Version Téléphone (< 640px) : Titre + badge statut + grille 3 KPIs (Profit Net, Réussite, ROI) */}
                  <div className="flex flex-col gap-2 sm:hidden">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="text-[#c3ccdb] shrink-0">
                          {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </span>
                        <h3 className="text-[14px] font-extrabold text-white whitespace-nowrap">
                          {season.info.label}
                        </h3>
                        <span
                          className={`mono text-[9.5px] font-bold px-1.5 py-0.5 rounded-full border whitespace-nowrap ${
                            season.isCurrent
                              ? 'border-[#ffcc4d]/40 bg-[#ffcc4d]/10 text-[#ffcc4d]'
                              : 'border-[#404048] bg-[#0e0e11] text-[#9aa7bd]'
                          }`}
                        >
                          {season.isCurrent
                            ? `${season.info.seasonId === '2026-2027' ? 'Début 1er déc. 2026 · ' : ''}fin ${season.info.endDateLabel}`
                            : `Clôturée · ${season.info.endDateLabel}`}
                        </span>
                      </div>
                      <span className="text-[#cbd5e1] text-[14px] shrink-0">
                        {isOpen ? '▴' : '▾'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/[0.06]">
                      <div>
                        <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                          PROFIT NET
                        </small>
                        <b
                          className={`mono text-[12.5px] font-extrabold tabular-nums whitespace-nowrap ${
                            season.count === 0
                              ? 'text-[#9aa7bd]'
                              : positive
                              ? 'text-[#34d399]'
                              : 'text-[#f87171]'
                          }`}
                        >
                          {formatEuroSigned(season.profit)}
                        </b>
                      </div>

                      <div className="text-center">
                        <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                          RÉUSSITE
                        </small>
                        <b className="mono text-[12.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                          {season.winrate}%
                        </b>
                      </div>

                      <div className="text-right">
                        <small className="block mono text-[9px] tracking-wider text-[#aab6ca] uppercase">
                          ROI
                        </small>
                        <b
                          className={`mono text-[12.5px] font-extrabold tabular-nums whitespace-nowrap ${
                            season.count === 0
                              ? 'text-[#9aa7bd]'
                              : season.roi >= 0
                              ? 'text-[#34d399]'
                              : 'text-[#f87171]'
                          }`}
                        >
                          {season.roi >= 0 ? '+' : ''}
                          {season.roi.toFixed(1)}%
                        </b>
                      </div>
                    </div>
                  </div>

                  {/* Version Tablette & PC (>= 640px) : inchangée */}
                  <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-5 lg:gap-7 items-center">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="text-[#c3ccdb] shrink-0">
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </span>
                      <h3 className="text-[16px] font-extrabold text-white whitespace-nowrap">
                        {season.info.label}
                      </h3>
                      <span
                        className={`mono text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                          season.isCurrent
                            ? 'border-[#ffcc4d]/40 bg-[#ffcc4d]/10 text-[#ffcc4d]'
                            : 'border-[#404048] bg-[#0e0e11] text-[#9aa7bd]'
                        }`}
                      >
                        {season.isCurrent
                          ? `En cours · ${season.info.seasonId === '2026-2027' ? 'Début 1er déc. 2026 · ' : ''}fin ${season.info.endDateLabel}`
                          : `Clôturée · ${season.info.endDateLabel}`}
                      </span>
                    </div>

                    <div className="text-left">
                      <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                        PROFIT NET
                      </small>
                      <b
                        className={`mono text-[15.5px] font-extrabold tabular-nums whitespace-nowrap ${
                          season.count === 0
                            ? 'text-[#9aa7bd]'
                            : positive
                            ? 'text-[#34d399]'
                            : 'text-[#f87171]'
                        }`}
                      >
                        {formatEuroSigned(season.profit)}
                      </b>
                    </div>

                    <div>
                      <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                        RÉUSSITE
                      </small>
                      <b className="text-[15px] font-extrabold text-white tabular-nums">
                        {season.winrate}%
                      </b>
                    </div>

                    <div>
                      <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                        ROI
                      </small>
                      <b
                        className={`mono text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                          season.count === 0
                            ? 'text-[#9aa7bd]'
                            : season.roi >= 0
                            ? 'text-[#34d399]'
                            : 'text-[#f87171]'
                        }`}
                      >
                        {season.roi >= 0 ? '+' : ''}
                        {season.roi.toFixed(1)}%
                      </b>
                    </div>

                    <div>
                      <small className="block mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase">
                        W / L
                      </small>
                      <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-0.5">
                          <span className="text-white">{season.wins}</span>
                          <span className="text-[#34d399]">W</span>
                        </span>
                        <span className="text-[#63636b] mx-1">/</span>
                        <span className="inline-flex items-center gap-0.5">
                          <span className="text-white">{season.losses}</span>
                          <span className="text-[#f87171]">L</span>
                        </span>
                      </b>
                    </div>

                    <div className="text-right text-[#cbd5e1] text-[16px]">
                      {isOpen ? '▴' : '▾'}
                    </div>
                  </div>
                </button>

                {/* Contenu de la saison : 12 mois en chiffres au-dessus + les 2 cartes du mois cliqué */}
                {isOpen && (
                  <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-3 border-t border-white/[0.06]">
                    {/* Barre des 12 mois en chiffres (09 -> 08) au-dessus des 2 cartes */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-[#0e0e11] border border-[#27272c] px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {season.months.map((mItem) => {
                          const isSelected = mItem.monthKey === activeMonthObj.monthKey;
                          const hasBets = mItem.count > 0;
                          const isProfit = mItem.profit >= 0;

                          return (
                            <button
                              key={mItem.monthKey}
                              type="button"
                              title={mItem.fullLabel}
                              onClick={() =>
                                setSelectedMonthBySeason((prev) => ({
                                  ...prev,
                                  [season.info.seasonId]: mItem.monthKey,
                                }))
                              }
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: effectiveAccent,
                                      borderColor: effectiveAccent,
                                      color: '#111827',
                                    }
                                  : undefined
                              }
                              className={`relative min-w-[36px] sm:min-w-[40px] h-[32px] sm:h-[34px] px-2 rounded-lg border mono text-[12px] sm:text-[13px] font-black transition cursor-pointer select-none inline-flex items-center justify-center gap-1 tabular-nums ${
                                isSelected
                                  ? 'shadow-sm'
                                  : hasBets
                                  ? 'bg-[#151518] border-[#313137] text-white hover:border-[#4b608a]'
                                  : 'bg-[#09090b] border-[#1d1d21] text-[#64748b] hover:text-[#9aa7bd] hover:border-[#313137]'
                              }`}
                            >
                              <span>{mItem.num}</span>
                              {hasBets && (
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    isSelected
                                      ? isProfit
                                        ? 'bg-[#064e3b]'
                                        : 'bg-[#7f1d1d]'
                                      : isProfit
                                      ? 'bg-emerald-400'
                                      : 'bg-red-400'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 mono text-[11px] sm:text-[12px] font-bold text-[#c3ccdb] whitespace-nowrap">
                        <span className="text-white font-extrabold">
                          {activeMonthObj.fullLabel}
                        </span>
                        <span className="text-[#4a5772]">·</span>
                        <span
                          className={
                            activeMonthObj.count === 0
                              ? 'text-[#64748b]'
                              : activeMonthObj.profit >= 0
                              ? 'text-emerald-400 font-black'
                              : 'text-red-400 font-black'
                          }
                        >
                          {activeMonthObj.count === 0
                            ? '0 pari'
                            : `${formatEuroSigned(activeMonthObj.profit)} (${activeMonthObj.count} pari${activeMonthObj.count > 1 ? 's' : ''})`}
                        </span>
                      </div>
                    </div>

                    {/* Une saison tient en 2 cartes : Vue par sport + Bilan du mois sélectionné */}
                    <MonthlyRecapCards
                      rubrique={effectiveRecapRubrique}
                      displayName={effectiveDisplayName}
                      accentColor={effectiveAccent}
                      picks={profileAllPicks}
                      targetMonthKey={activeMonthObj.monthKey}
                      allowGlobalOnLeftCard={false}
                      seasonArchives={seasonArchives}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
