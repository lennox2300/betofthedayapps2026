import React, { useEffect, useMemo, useState } from 'react';
import { Pick, SportAgent } from '../types';
import { DualTeamLogos } from './DualTeamLogos';
import { LeagueBadge } from './LeagueBadge';
import { UsSportIcon } from './UsSportIcon';
import { VipBadgeIcon } from './VipBadgeIcon';
import { SimpleBadgeIcon } from './SimpleBadgeIcon';
import { PublicBadgeIcon } from './PublicBadgeIcon';
import { CoteLabelIcon, MiseLabelIcon } from './MiseCoteLabels';
import { OutcomeStatusBadge } from './OutcomeStatusBadge';
import { useSiteConfig } from '../utils/siteBranding';
import { getSelectionSportEmoji, isGenericUsSport, MainSportCategory } from '../utils/sportUtils';
import {
  OutcomeCode,
  RubriqueKey,
  comparePicksChronologicalAsc,
  comparePicksDayDescTimeAsc,
  formatEuroPlain,
  formatEuroSigned,
  formatPickDateParts,
  getPickOutcomeCode,
  getPickOutcomeLabel,
  getPickProfit,
  getSpaceMeta,
  isPickPending,
  isPickSettled,
  sortPickSelectionsChronological,
} from '../utils/pickDisplay';

export type HistorySportFilterOption = 'all' | MainSportCategory;
export type StatusFilter = 'all' | OutcomeCode;

export interface HistorySportFilterConfig {
  activeSport: HistorySportFilterOption;
  onChangeSport: (next: HistorySportFilterOption) => void;
  spaceLabel: string;
  onClickSpace?: () => void;
  accentColor: string;
  includeUs: boolean;
  totalScopePicks?: number;
  counts: {
    all: number;
    Foot: number;
    Basket: number;
    Tennis: number;
    Multisport: number;
  };
}

interface PicksListViewProps {
  picks: Pick[];
  agents: SportAgent[];
  accentColor: string;
  isVipUser: boolean;
  isAuthenticated?: boolean;
  expandedAnalysis: Record<string, boolean>;
  onToggleAnalysis: (id: string) => void;
  onSelectTipster?: (rubriqueId: RubriqueKey) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  showPagination?: boolean;
  emptyMessage?: string;
  title?: string;
  mobileTitle?: string;
  showMobileVisibleForm?: boolean;
  subtitle?: string;
  showFilters?: boolean;
  homeCompactMode?: boolean;
  allStatusLabel?: string;
  hideHeaderTextOnLg?: boolean;
  titleAsBadge?: boolean;
  titleBadgeColor?: string;
  sportFilterConfig?: HistorySportFilterConfig;
  statusFilter?: StatusFilter;
  onStatusFilterChange?: (next: StatusFilter) => void;
  keepFiltersVisible?: boolean;
  maxVisibleItems?: number;
  overflowArchiveCount?: number;
  overflowMonthLabel?: string;
  retentionNotice?: string;
  onSeeMoreHistory?: () => void;
  seeMoreHistoryLabel?: string;
  sortMode?: 'chronological' | 'day-desc-time-asc';
}

function formatShortScoreDisplay(score?: string, sport?: string): string {
  const raw = (score || '').trim();
  if (!raw || raw === '.-.') return '';

  // Convert comma-separated tennis set scores (e.g. "6-4, 4-6, 7-6") to sets score ("2 - 1")
  if (raw.includes(',') || (sport || '').toLowerCase().includes('tennis')) {
    const tokens = raw.split(',').map((t) => t.trim()).filter(Boolean);
    if (tokens.length >= 2) {
      let setsA = 0;
      let setsB = 0;
      let allPairs = true;
      for (const tok of tokens) {
        const m = tok.match(/^(\d+)\s*[-/:]\s*(\d+)$/);
        if (!m) {
          allPairs = false;
          break;
        }
        const a = parseInt(m[1], 10);
        const b = parseInt(m[2], 10);
        if (a > b) setsA += 1;
        else if (b > a) setsB += 1;
      }
      if (allPairs && setsA + setsB > 0) {
        return `${setsA} - ${setsB}`;
      }
    }
  }

  // Strip trailing parenthetical notes like "115 - 110 (OT)"
  return raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function renderSportBadgeIcon(sport?: string, size: 'xs' | 'sm' | 'md' = 'xs') {
  if (isGenericUsSport(sport)) {
    return <UsSportIcon size={size} title="Sport US" />;
  }
  return <span>{getSelectionSportEmoji(sport)}</span>;
}

function splitBetLines(betType?: string): string[] {
  if (!betType) return [];
  return betType
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export const PicksListView: React.FC<PicksListViewProps> = ({
  picks,
  agents: _agents,
  accentColor,
  isVipUser,
  isAuthenticated = false,
  expandedAnalysis,
  onToggleAnalysis,
  onSelectTipster: _onSelectTipster,
  onOpenLogin,
  onOpenRegister,
  showPagination = false,
  emptyMessage = 'Aucun pari pour cette sélection.',
  title,
  mobileTitle,
  showMobileVisibleForm = false,
  subtitle,
  showFilters = true,
  homeCompactMode = false,
  allStatusLabel = 'Tous',
  hideHeaderTextOnLg = false,
  titleAsBadge = false,
  titleBadgeColor,
  sportFilterConfig,
  statusFilter: controlledStatusFilter,
  onStatusFilterChange,
  keepFiltersVisible = false,
  maxVisibleItems,
  overflowArchiveCount = 0,
  overflowMonthLabel,
  retentionNotice,
  onSeeMoreHistory,
  seeMoreHistoryLabel,
  sortMode,
}) => {
  const siteConfig = useSiteConfig();
  const [internalStatusFilter, setInternalStatusFilter] = useState<StatusFilter>('all');
  const statusFilter = controlledStatusFilter !== undefined ? controlledStatusFilter : internalStatusFilter;
  const setStatusFilter = (next: StatusFilter | ((prev: StatusFilter) => StatusFilter)) => {
    const resolved = typeof next === 'function' ? next(statusFilter) : next;
    if (onStatusFilterChange) {
      onStatusFilterChange(resolved);
    } else {
      setInternalStatusFilter(resolved);
    }
  };

  const [perPage, setPerPage] = useState<number>(10);
  const [page, setPage] = useState<number>(1);
  const [openCombos, setOpenCombos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setPage(1);
  }, [picks]);

  // Counts for status filter chips based on picks
  const counts = useMemo(() => {
    let w = 0;
    let l = 0;
    let v = 0;
    let p = 0;
    let pendingStake = 0;
    for (const item of picks) {
      const code = getPickOutcomeCode(item.status);
      if (code === 'W') w++;
      else if (code === 'L') l++;
      else if (code === 'V') v++;
      else {
        p++;
        pendingStake += item.stakeUnits;
      }
    }
    return {
      total: picks.length,
      settled: w + l + v,
      W: w,
      L: l,
      V: v,
      P: p,
      pendingStake,
    };
  }, [picks]);

  const effectiveSortMode = sortMode || (homeCompactMode ? 'chronological' : 'day-desc-time-asc');

  const filteredPicks = useMemo(() => {
    const base = picks.filter((p) => {
      const code = getPickOutcomeCode(p.status);
      if (!homeCompactMode && statusFilter === 'all') {
        return code !== 'P';
      }
      if (statusFilter !== 'all' && code !== statusFilter) {
        return false;
      }
      return true;
    });
    return [...base].sort(
      effectiveSortMode === 'chronological'
        ? comparePicksChronologicalAsc
        : comparePicksDayDescTimeAsc
    );
  }, [picks, statusFilter, homeCompactMode, effectiveSortMode]);

  const effectivePagination = showPagination && maxVisibleItems === undefined;
  const totalPages = effectivePagination ? Math.max(1, Math.ceil(filteredPicks.length / perPage)) : 1;
  const safePage = Math.min(page, totalPages);
  const visiblePicks = useMemo(() => {
    if (maxVisibleItems !== undefined) {
      return filteredPicks.slice(0, maxVisibleItems);
    }
    if (!effectivePagination) return filteredPicks;
    const start = (safePage - 1) * perPage;
    return filteredPicks.slice(start, start + perPage);
  }, [filteredPicks, effectivePagination, safePage, perPage, maxVisibleItems]);

  // Summary strip stats for filteredPicks (plus live pending info across the active sport/scope)
  const summary = useMemo(() => {
    let miseTotale = 0;
    let profit = 0;
    for (const p of filteredPicks) {
      miseTotale += p.stakeUnits;
      if (isPickSettled(p.status)) {
        profit += getPickProfit(p);
      }
    }
    return {
      count: filteredPicks.length,
      miseTotale,
      enCours: counts.pendingStake,
      pendingCount: counts.P,
      profit,
    };
  }, [filteredPicks, counts.pendingStake, counts.P]);

  const toggleCombo = (pick: Pick) => {
    const currentlyOpen =
      openCombos[pick.id] !== undefined ? openCombos[pick.id] : isPickPending(pick.status);
    setOpenCombos((prev) => ({ ...prev, [pick.id]: !currentlyOpen }));
  };

  const renderStatusBadgePc = (status?: string) => {
    const code = getPickOutcomeCode(status);
    const label = getPickOutcomeLabel(status);
    return <OutcomeStatusBadge code={code} variant="pc" title={label} />;
  };

  const renderMobileStatusBadge = (code: OutcomeCode) => (
    <OutcomeStatusBadge code={code} variant="mobile" />
  );

  const renderMobileMarker = (code: OutcomeCode) => {
    if (code === 'W') return <span className="text-[12px] font-black leading-none text-[#34d399]">✓</span>;
    if (code === 'L') return <span className="text-[12px] font-black leading-none text-[#f87171]">✗</span>;
    if (code === 'V') return <span className="text-[12px] font-black leading-none text-[#94a3b8]">↩</span>;
    return (
      <span
        className="w-[6px] h-[6px] rounded-full bg-[#fbbf24] shadow-[0_0_6px_1px_rgba(251,191,36,0.7)] animate-pulse"
        title="En cours"
      />
    );
  };

  const formatStakeDisplay = (stake: number) =>
    Number.isInteger(stake) ? `${stake} €` : `${stake.toFixed(2).replace('.', ',')} €`;

  const fromIdx = filteredPicks.length > 0 ? (safePage - 1) * perPage + 1 : 0;
  const toIdx = Math.min(safePage * perPage, filteredPicks.length);

  return (
    <div className="w-full rounded-2xl bg-[#151518] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)] p-2 sm:p-4 md:p-5 space-y-2 md:space-y-4">
      {/* Header + Per Page (optional) */}
      {(title || showPagination) && (
        <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5 md:gap-3">
          {title && (
            <div className={hideHeaderTextOnLg ? 'lg:hidden' : ''}>
              {titleAsBadge ? (
                <div
                  style={{
                    borderColor: `${titleBadgeColor || accentColor}66`,
                    backgroundColor: `${titleBadgeColor || accentColor}1a`,
                    color: titleBadgeColor || accentColor,
                  }}
                  className="inline-flex items-center gap-1 md:gap-1.5 px-2 md:px-2.5 py-[3px] md:py-1 rounded-full border mono text-[9px] md:text-[11.5px] font-extrabold uppercase tracking-wide"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: titleBadgeColor || accentColor }}
                  />
                  <span className="md:hidden">{mobileTitle || title}</span>
                  <span className="hidden md:inline">{title}</span>
                </div>
              ) : (
                <h2 className="text-[14px] sm:text-[20px] font-extrabold text-white tracking-tight">
                  <span className="md:hidden">{mobileTitle || title}</span>
                  <span className="hidden md:inline">{title}</span>
                </h2>
              )}
              {subtitle && (
                <p className="hidden lg:block text-[12px] text-[#c3ccdb] mt-0.5">{subtitle}</p>
              )}
            </div>
          )}

          {showMobileVisibleForm && picks.length > 0 && (
            <div
              className="flex lg:hidden items-center gap-1 md:gap-1.5 ml-auto shrink-0 mono tabular-nums"
              title="Bilan W / L / V sur la sélection affichée"
            >
              <span className="text-[9.5px] md:text-[10.5px] font-bold text-[#c3ccdb] whitespace-nowrap">
                Forme :
              </span>
              <span className="inline-flex items-center gap-[2px] md:gap-[3px] text-[11px] md:text-[12.5px] font-black leading-none">
                <span className="text-[#34d399]">W</span>
                <span className="text-white">{counts.W}</span>
              </span>
              <span className="text-[#52525b] text-[10px] font-bold">·</span>
              <span className="inline-flex items-center gap-[2px] md:gap-[3px] text-[11px] md:text-[12.5px] font-black leading-none">
                <span className="text-[#f87171]">L</span>
                <span className="text-white">{counts.L}</span>
              </span>
              <span className="text-[#52525b] text-[10px] font-bold">·</span>
              <span className="inline-flex items-center gap-[2px] md:gap-[3px] text-[11px] md:text-[12.5px] font-black leading-none">
                <span className="text-[#94a3b8]">V</span>
                <span className="text-white">{counts.V}</span>
              </span>
            </div>
          )}

          {hideHeaderTextOnLg && showFilters && (picks.length > 0 || keepFiltersVisible || Boolean(sportFilterConfig && (sportFilterConfig.totalScopePicks || sportFilterConfig.counts.all) > 0)) && !homeCompactMode && (
            <div className="hidden lg:flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 mono text-[12px] text-[#c3ccdb] w-full">
              <div>
                {summary.count} pari{summary.count > 1 ? 's' : ''} · mise{' '}
                <strong className="text-white">{formatEuroPlain(summary.miseTotale, 0)}</strong> ·{' '}
                <button
                  type="button"
                  onClick={() => {
                    if (counts.P > 0 || statusFilter === 'P') {
                      setStatusFilter((curr) => (curr === 'P' ? 'all' : 'P'));
                      setPage(1);
                    }
                  }}
                  title={counts.P > 0 ? 'Filtrer les paris en cours' : undefined}
                  className={`inline transition ${
                    counts.P > 0 || statusFilter === 'P' ? 'cursor-pointer hover:underline' : 'cursor-default'
                  } ${statusFilter === 'P' ? 'text-[#fbbf24] underline' : ''}`}
                >
                  en cours{' '}
                  <strong className="text-[#fbbf24]">
                    {formatEuroPlain(summary.enCours, 0)} ({summary.pendingCount})
                  </strong>
                </button>{' '}
                · profit{' '}
                <strong className={summary.profit >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'}>
                  {formatEuroSigned(summary.profit)}
                </strong>
              </div>
            </div>
          )}

          {effectivePagination && filteredPicks.length > 10 && (
            <div className="hidden lg:flex items-center gap-2 ml-auto">
              <span className="mono text-[10px] tracking-wider text-[#aab6ca] uppercase font-bold">
                AFFICHER
              </span>
              <div className="flex gap-1 p-[3px] border border-[#313137] rounded-[10px] bg-[#0e0e11]">
                {[10, 20, 50].map((n) => {
                  const active = perPage === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setPerPage(n);
                        setPage(1);
                      }}
                      style={{
                        backgroundColor: active ? accentColor : 'transparent',
                        color: active ? '#06251c' : '#c3ccdb',
                      }}
                      className="min-h-[30px] px-2.5 rounded-[7px] text-[12px] font-extrabold transition cursor-pointer"
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters Row (Home: summary strip only on md+ aligned left; History PC: STATUT + Filtre Public/VIP Global & Sports sur la même ligne) */}
      {showFilters && (picks.length > 0 || keepFiltersVisible || Boolean(sportFilterConfig && (sportFilterConfig.totalScopePicks || sportFilterConfig.counts.all) > 0)) && (
        homeCompactMode ? (
          <div className="hidden md:flex items-center justify-start">
            <div className="mono text-[11.5px] sm:text-[12.5px] text-[#c3ccdb]">
              {summary.count} pari{summary.count > 1 ? 's' : ''} · mise{' '}
              <strong className="text-white">{formatEuroPlain(summary.miseTotale, 0)}</strong> · en cours{' '}
              <strong className="text-[#fbbf24]">{formatEuroPlain(summary.enCours, 0)}</strong> · profit{' '}
              <strong className={summary.profit >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'}>
                {formatEuroSigned(summary.profit)}
              </strong>
            </div>
          </div>
        ) : (
          <div className="hidden lg:flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                {/* Statut : Paris joués (défaut historique) + W Gagné + L Perdu + V Void + En attente */}
                <div className="flex flex-wrap items-center gap-1 xl:gap-1.5">
                  <span className="mono text-[10px] tracking-wider text-[#aab6ca] font-bold uppercase mr-0.5">
                    STATUT
                  </span>
                  {([
                    { id: 'all' as StatusFilter, badgeLetter: '', label: allStatusLabel, count: counts.settled, color: accentColor, fineFramed: false },
                    { id: 'W' as StatusFilter, badgeLetter: 'W', label: 'Gagné', count: counts.W, color: '#34d399', fineFramed: true },
                    { id: 'L' as StatusFilter, badgeLetter: 'L', label: 'Perdu', count: counts.L, color: '#f87171', fineFramed: true },
                    { id: 'V' as StatusFilter, badgeLetter: 'V', label: 'Void', count: counts.V, color: '#94a3b8', fineFramed: true },
                    { id: 'P' as StatusFilter, badgeLetter: '', label: 'En attente', count: counts.P, color: '#fbbf24', fineFramed: false },
                  ]).map((c) => {
                    const active = statusFilter === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setStatusFilter(c.id);
                          setPage(1);
                        }}
                        style={
                          active
                            ? {
                                borderColor: c.color,
                                backgroundColor: `${c.color}24`,
                                color: c.color,
                              }
                            : c.fineFramed
                            ? {
                                borderColor: `${c.color}66`,
                              }
                            : undefined
                        }
                        className={`min-h-[30px] px-2 xl:px-2.5 rounded-[9px] border text-[11px] xl:text-[11.5px] font-extrabold inline-flex items-center gap-1 xl:gap-1.5 transition cursor-pointer whitespace-nowrap ${
                          active
                            ? ''
                            : c.fineFramed
                            ? 'bg-[#0e0e11] text-[#e8edf5] hover:brightness-110'
                            : 'border-[#313137] bg-[#0e0e11] text-[#e8edf5] hover:border-[#52525b]'
                        }`}
                      >
                        {c.badgeLetter && (
                          <span className="mono font-black" style={{ color: c.color }}>
                            {c.badgeLetter}
                          </span>
                        )}
                        <span>{c.label}</span>
                        <span className="mono text-[10px] xl:text-[10.5px] opacity-80">{c.count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtre dédié PC Historique sur la même ligne que STATUT : Public / Global / Foot / Basket / Tennis (et côté VIP avec US) */}
              {sportFilterConfig && (() => {
                const items: Array<{ id: HistorySportFilterOption; label: string; emoji?: string; count: number }> = [
                  { id: 'all', label: 'Global', count: sportFilterConfig.counts.all },
                  { id: 'Foot', label: 'Foot', emoji: '⚽️', count: sportFilterConfig.counts.Foot },
                  { id: 'Basket', label: 'Basket', emoji: '🏀', count: sportFilterConfig.counts.Basket },
                  { id: 'Tennis', label: 'Tennis', emoji: '🎾', count: sportFilterConfig.counts.Tennis },
                ];
                if (sportFilterConfig.includeUs) {
                  items.push({ id: 'Multisport', label: 'US', count: sportFilterConfig.counts.Multisport });
                }

                return (
                  <div className="flex flex-wrap items-center gap-1 xl:gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        sportFilterConfig.onClickSpace?.();
                        sportFilterConfig.onChangeSport('all');
                        setPage(1);
                      }}
                      style={
                        sportFilterConfig.spaceLabel === 'VIP'
                          ? undefined
                          : {
                              borderColor: `${sportFilterConfig.accentColor}66`,
                              backgroundColor: `${sportFilterConfig.accentColor}14`,
                              color: sportFilterConfig.accentColor,
                            }
                      }
                      className={
                        sportFilterConfig.spaceLabel === 'VIP'
                          ? 'min-h-[30px] w-[58px] rounded-[9px] border border-[#fbbf24]/70 bg-black inline-flex items-center justify-center overflow-hidden transition cursor-pointer hover:brightness-110 shrink-0'
                          : 'min-h-[30px] px-2 xl:px-2.5 rounded-[9px] border text-[10.5px] xl:text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition cursor-pointer hover:brightness-110 whitespace-nowrap'
                      }
                      title={`Afficher ${sportFilterConfig.spaceLabel} (Global)`}
                    >
                      {sportFilterConfig.spaceLabel === 'VIP' ? (
                        <>
                          <span className="sr-only">VIP</span>
                          <img
                            src={siteConfig.badges.vipMenu}
                            alt="VIP"
                            draggable={false}
                            className="w-[48px] h-[16px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                          />
                        </>
                      ) : (
                        <>
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: sportFilterConfig.accentColor }}
                          />
                          <span>{sportFilterConfig.spaceLabel}</span>
                        </>
                      )}
                    </button>

                    {items.map((item) => {
                      const active = sportFilterConfig.activeSport === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            const next =
                              item.id !== 'all' && sportFilterConfig.activeSport === item.id
                                ? 'all'
                                : item.id;
                            sportFilterConfig.onChangeSport(next);
                            setPage(1);
                          }}
                          style={
                            active
                              ? {
                                  borderColor: sportFilterConfig.accentColor,
                                  backgroundColor: sportFilterConfig.accentColor,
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
                                <span className="text-[11px] xl:text-[11.5px] leading-none shrink-0">{item.emoji}</span>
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

              {/* Right Summary Strip (si filtre jour/période actif) */}
              {!hideHeaderTextOnLg && (
                <div
                  className={`flex flex-wrap items-center gap-x-3 gap-y-1 mono text-[11px] sm:text-[12px] text-[#c3ccdb] ${
                    sportFilterConfig ? 'w-full pt-0.5' : 'lg:text-right'
                  }`}
                >
                  <div>
                    {summary.count} pari{summary.count > 1 ? 's' : ''} · mise{' '}
                    <strong className="text-white">{formatEuroPlain(summary.miseTotale, 0)}</strong> · en cours{' '}
                    <strong className="text-[#fbbf24]">
                      {formatEuroPlain(summary.enCours, 0)} ({summary.pendingCount})
                    </strong>{' '}
                    · profit{' '}
                    <strong className={summary.profit >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'}>
                      {formatEuroSigned(summary.profit)}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* EMPTY STATE */}
      {visiblePicks.length === 0 ? (
        <div className="rounded-xl bg-[#0e0e11] border border-[#27272c] py-10 px-4 text-center">
          <p className="text-[20px] text-[#9aa7bd]">—</p>
          <p className="mono text-[13px] text-[#c3ccdb] mt-2">{emptyMessage}</p>
        </div>
      ) : (
        <>
          {/* ==============================================================
              PC / GRAND ECRAN TABLE (>= 1024px)
              - Historique (!homeCompactMode) : maquette cartes séparées + point tipster + SCORE isolé + flèche en attente/combi
              - Accueil (homeCompactMode) : tableau compact existant
              ============================================================== */}
          {!homeCompactMode ? (
            <div className="hidden lg:block space-y-2">

              <div className="overflow-x-auto">
                <div className="min-w-[960px] xl:min-w-[1140px]">
                  {/* Table Header */}
                  <div className="grid grid-cols-[70px_136px_114px_minmax(272px,1fr)_52px_58px_86px_44px_86px] xl:grid-cols-[78px_148px_128px_minmax(340px,1fr)_58px_68px_98px_46px_98px] items-center gap-x-2 xl:gap-x-3 px-[17px] pb-2 mono text-[10px] xl:text-[10.5px] tracking-[0.09em] text-[#9aa7bd] font-bold uppercase">
                    <div>DATE / HEURE</div>
                    <div>LIGUE</div>
                    <div>TYPE</div>
                    <div className="text-center">MATCH &amp; SÉLECTION</div>
                    <div className="text-right">COTE</div>
                    <div className="text-right">MISE</div>
                    <div className="text-center">SCORE</div>
                    <div className="text-center">STATUT</div>
                    <div className="text-right">PROFIT NET</div>
                  </div>

                  {/* Card Rows separated by 7px air */}
                  <div>
                    {visiblePicks.map((p) => {
                      const { dayMonth, timeStr } = formatPickDateParts(p.dateTime);
                      const isCombi =
                        p.pickType === 'combiné' || Boolean(p.selections && p.selections.length > 0);
                      const isComboOpen =
                        openCombos[p.id] !== undefined ? openCombos[p.id] : isPickPending(p.status);
                      const isLocked = !isVipUser && p.isPublic !== true && isPickPending(p.status);
                      const code = getPickOutcomeCode(p.status);
                      const isPending = code === 'P';
                      const profit = getPickProfit(p);

                      // Flèche uniquement pour les combinés non verrouillés (pas de flèche analyse sur Historique)
                      const hasArrow = isCombi && !isLocked;
                      const isArrowOpen = isCombi ? isComboOpen : false;

                      const shortScore =
                        !isLocked && !isCombi && !isPending
                          ? formatShortScoreDisplay(p.score, p.sport)
                          : '';

                      const leftBorderClass =
                        code === 'W'
                          ? 'border-l-[#34d399]'
                          : code === 'L'
                          ? 'border-l-[#f87171]'
                          : code === 'V'
                          ? 'border-l-[#94a3b8]'
                          : 'border-l-[#fbbf24] shadow-[0_0_18px_rgba(251,191,36,0.06)] border-t-[#fbbf24]/25 border-r-[#fbbf24]/25 border-b-[#fbbf24]/25';

                      return (
                        <React.Fragment key={p.id}>
                          {/* Main Card Row (7px air below + status bar on left) */}
                          <div
                            className={`grid grid-cols-[70px_136px_114px_minmax(272px,1fr)_52px_58px_86px_44px_86px] xl:grid-cols-[78px_148px_128px_minmax(340px,1fr)_58px_68px_98px_46px_98px] ${
                              isLocked || isCombi ? 'items-center' : 'items-start'
                            } gap-x-2 xl:gap-x-3 rounded-[9px] bg-[#0e0e11] hover:bg-[#151518] border border-[#1d1d21] border-l-[3px] ${leftBorderClass} px-3.5 py-3 min-h-[64px] mb-[7px] transition-colors`}
                          >
                            {/* DATE / HEURE */}
                            <div className="leading-tight min-h-[26px] flex flex-col justify-center">
                              <b className="block text-[13px] font-extrabold text-[#d5deec]">{dayMonth}</b>
                              <small className="mono text-[10.5px] text-[#9aa7bd]">{timeStr}</small>
                            </div>

                            {/* LIGUE (sport + logos sans fond blanc) */}
                            <div className="min-w-0 min-h-[26px] flex items-center">
                              {isCombi ? (
                                <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                                  <span className="w-[20px] h-[20px] flex items-center justify-center shrink-0 text-[14px]">
                                    {renderSportBadgeIcon(p.sport, 'sm')}
                                  </span>
                                  <span className="text-[11px] text-[#b4bfd2] font-semibold truncate">
                                    Plusieurs ligues
                                  </span>
                                </span>
                              ) : p.league ? (
                                <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                                  <span className="text-[14px] leading-none shrink-0 inline-flex items-center">
                                    {renderSportBadgeIcon(p.sport, 'sm')}
                                  </span>
                                  <LeagueBadge
                                    leagueName={p.league}
                                    size={22}
                                    showText={true}
                                    className="text-[11px] font-semibold text-[#b4bfd2] min-w-0 max-w-full gap-[6px]"
                                  />
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-[7px] min-w-0 max-w-full">
                                  <span className="w-[22px] h-[22px] flex items-center justify-center shrink-0 text-[14px]">
                                    {renderSportBadgeIcon(p.sport, 'sm')}
                                  </span>
                                  <span className="text-[11px] font-semibold text-[#b4bfd2] capitalize truncate">
                                    {p.sport === 'sport_us' ? 'Sport US' : p.sport || 'Sport'}
                                  </span>
                                </span>
                              )}
                            </div>

                            {/* TYPE + VIP/PUB côte à côte */}
                            <div className="min-h-[26px] flex items-center gap-[5px] flex-nowrap whitespace-nowrap">
                              {isCombi ? (
                                <span className="mono w-[48px] h-[19px] inline-flex items-center justify-center text-[9px] font-bold tracking-[0.04em] rounded-[4px] border leading-none border-[#313137] text-[#cbd5e1] bg-[#070709]/60 shrink-0">
                                  COMBI
                                </span>
                              ) : (
                                <SimpleBadgeIcon size="pc" />
                              )}
                              {p.isPublic ? (
                                <PublicBadgeIcon size="pc" />
                              ) : (
                                <VipBadgeIcon size="pc" borderless className="w-[48px]" />
                              )}
                            </div>

                            {/* MATCH & SÉLECTION */}
                            <div className="min-w-0">
                              {isLocked ? (
                                <div className="flex items-center justify-between gap-2 bg-[#151518] border border-[#fbbf24]/35 rounded-xl px-3 py-1.5">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[13px]">🔒</span>
                                    <span className="text-[12.5px] font-bold text-[#fde68a] truncate">
                                      Pronostic VIP en attente
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={onOpenRegister}
                                      className="mono text-[10px] font-black px-2.5 py-1 rounded-md bg-[#fbbf24] text-black hover:bg-[#fcd34d] transition cursor-pointer"
                                    >
                                      {isAuthenticated ? 'Demander VIP' : 'Devenir VIP'}
                                    </button>
                                    {!isAuthenticated && (
                                      <button
                                        type="button"
                                        onClick={onOpenLogin}
                                        className="mono text-[10px] font-bold px-2 py-1 rounded-md border border-[#404048] text-[#c3ccdb] hover:text-white transition cursor-pointer"
                                      >
                                        Connexion
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : isCombi ? (
                                <div className="flex items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={() => toggleCombo(p)}
                                    aria-label={isArrowOpen ? 'Masquer les matchs du combiné' : 'Voir les matchs du combiné'}
                                    title={isArrowOpen ? 'Masquer les matchs du combiné' : 'Voir les matchs du combiné'}
                                    className="group min-h-[26px] inline-flex items-center justify-center gap-2 text-[13.5px] xl:text-[14px] font-bold text-[#d5deec] hover:text-white transition cursor-pointer"
                                  >
                                    <span>Combi {p.selections?.length || 2} matchs</span>
                                    {hasArrow && (
                                      <span className="w-6 h-6 rounded-[7px] border border-[#e8edf5]/65 bg-white/[0.08] group-hover:bg-white/[0.16] text-white text-[12px] leading-none inline-flex items-center justify-center shrink-0 transition">
                                        {isArrowOpen ? '▴' : '▾'}
                                      </span>
                                    )}
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-col items-center gap-2 min-w-0">
                                  <div className="min-h-[26px] w-full flex items-center justify-center">
                                    <DualTeamLogos
                                      matchName={p.matchName}
                                      sport={p.sport}
                                      variant="historyPc"
                                    />
                                  </div>
                                  {splitBetLines(p.betType).length > 0 && (
                                    <div className="flex flex-col items-center gap-[4px] w-full">
                                      {splitBetLines(p.betType).map((line, lIdx) => (
                                        <span
                                          key={lIdx}
                                          className="inline-flex items-center justify-center max-w-full text-center leading-snug px-[11px] py-[4px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.03)] text-[11.5px] font-semibold text-[#cbd5e1]"
                                        >
                                          {line}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* COTE */}
                            <div className="min-h-[26px] flex items-center justify-end mono text-[13.5px] font-bold text-[#cbd5e1] tabular-nums">
                              {p.odds.toFixed(2).replace('.', ',')}
                            </div>

                            {/* MISE (seule dans sa colonne, alignée à droite) */}
                            <div className="min-h-[26px] flex items-center justify-end mono text-[13.5px] font-bold text-[#cbd5e1] tabular-nums whitespace-nowrap">
                              {formatStakeDisplay(p.stakeUnits)}
                            </div>

                            {/* SCORE (colonne dédiée séparée par liserés verticaux, '—' si attente ou combi) */}
                            <div
                              className={`min-h-[26px] flex items-center justify-center mono text-[13px] font-bold text-center tabular-nums px-1 mx-1 border-l border-r whitespace-nowrap truncate ${
                                shortScore
                                  ? 'text-[#cbd5e1] border-[#27272c]'
                                  : 'text-[#4b5a76] border-transparent'
                              }`}
                            >
                              {shortScore || '—'}
                            </div>

                            {/* STATUT */}
                            <div className="min-h-[26px] flex items-center justify-center">
                              {renderStatusBadgePc(p.status)}
                            </div>

                            {/* PROFIT NET */}
                            <div className="min-h-[26px] flex items-center justify-end tabular-nums">
                              {isPending ? (
                                <span className="text-[12.5px] font-bold text-[#fbbf24]">
                                  En attente
                                </span>
                              ) : (
                                <span
                                  className={`mono text-[13.5px] font-bold ${
                                    profit > 0
                                      ? 'text-[#34d399]'
                                      : profit < 0
                                      ? 'text-[#f87171]'
                                      : 'text-[#aab6ca]'
                                  }`}
                                >
                                  {formatEuroSigned(profit)}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Sous-lignes Combiné (ouvert si en cours, fermé si validé) */}
                          {isCombi && isComboOpen && !isLocked && p.selections && (
                            <div className="space-y-[5px] -mt-[3px] mb-[7px]">
                              {sortPickSelectionsChronological(p.selections).map((sel, sIdx) => {
                                const selScore =
                                  sel.status && sel.status !== 'pending'
                                    ? formatShortScoreDisplay(sel.score, sel.sport || p.sport)
                                    : '';
                                return (
                                  <div
                                    key={`${p.id}-sel-${sIdx}`}
                                    className="rounded-[9px] bg-[#070709] border border-[#1d1d21] px-3.5 py-2 grid grid-cols-[70px_136px_114px_minmax(272px,1fr)_52px_58px_86px_44px_86px] xl:grid-cols-[78px_148px_128px_minmax(340px,1fr)_58px_68px_98px_46px_98px] items-start gap-x-2 xl:gap-x-3"
                                  >
                                    <div className="min-h-[26px] flex flex-col justify-center leading-tight mono text-[10px] text-[#7f8ca3]">
                                      <span>Match {sIdx + 1}</span>
                                      {sel.dateTime && (
                                        <span className="text-[9.5px] text-[#9aa7bd]">
                                          {formatPickDateParts(sel.dateTime).timeStr}
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0 min-h-[26px] flex items-center">
                                      {sel.league ? (
                                        <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                                          <span className="text-[14px] leading-none shrink-0 inline-flex items-center">
                                            {renderSportBadgeIcon(sel.sport || p.sport, 'sm')}
                                          </span>
                                          <LeagueBadge
                                            leagueName={sel.league}
                                            size={22}
                                            showText={true}
                                            className="text-[11px] font-semibold text-[#b4bfd2] min-w-0 max-w-full gap-[6px]"
                                          />
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-[7px] min-w-0">
                                          <span className="w-[22px] h-[22px] flex items-center justify-center shrink-0 text-[14px]">
                                            {renderSportBadgeIcon(sel.sport || p.sport, 'sm')}
                                          </span>
                                          <span className="text-[11px] font-semibold text-[#b4bfd2] capitalize truncate">
                                            {(sel.sport || p.sport) === 'sport_us' ? 'Sport US' : sel.sport || p.sport || 'Sport'}
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                    <div />
                                    <div className="min-w-0 flex flex-col items-center gap-2">
                                      <div className="min-h-[26px] w-full flex items-center justify-center">
                                        <DualTeamLogos
                                          matchName={sel.matchName}
                                          sport={sel.sport || p.sport}
                                          variant="historyPc"
                                        />
                                      </div>
                                      {splitBetLines(sel.betType).length > 0 && (
                                        <div className="flex flex-col items-center gap-[4px] w-full">
                                          {splitBetLines(sel.betType).map((line, lIdx) => (
                                            <span
                                              key={lIdx}
                                              className="inline-flex items-center justify-center max-w-full text-center leading-snug px-[11px] py-[4px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.03)] text-[11.5px] font-semibold text-[#cbd5e1]"
                                            >
                                              {line}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                    <div className="min-h-[26px] flex items-center justify-end mono text-[12.5px] font-bold text-[#aab6ca] tabular-nums">
                                      @{sel.odds.toFixed(2)}
                                    </div>
                                    <div />
                                    <div
                                      className={`min-h-[26px] flex items-center justify-center mono text-[12px] font-bold text-center tabular-nums px-1 mx-1 border-l border-r whitespace-nowrap truncate ${
                                        selScore
                                          ? 'text-[#cbd5e1] border-[#27272c]'
                                          : 'text-[#4b5a76] border-transparent'
                                      }`}
                                    >
                                      {selScore || '—'}
                                    </div>
                                    <div className="min-h-[26px] flex items-center justify-center">
                                      {renderStatusBadgePc(sel.status)}
                                    </div>
                                    <div />
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden lg:block overflow-x-auto">
              <div className="min-w-[940px] xl:min-w-[1080px]">
                {/* Table Header */}
                <div className="grid grid-cols-[64px_138px_106px_minmax(182px,1fr)_44px_50px_76px_46px_74px] xl:grid-cols-[74px_158px_116px_minmax(244px,1fr)_52px_58px_92px_54px_86px] items-center gap-x-1.5 xl:gap-x-2.5 px-3 xl:px-3.5 pb-2 border-b border-[#27272c] mono text-[10px] xl:text-[10.5px] tracking-[0.07em] text-[#aab6ca] font-bold uppercase">
                  <div>DATE / HEURE</div>
                  <div>LIGUE</div>
                  <div className="text-center">TYPE</div>
                  <div className="text-center">MATCH &amp; SÉLECTION</div>
                  <div className="text-right">COTE</div>
                  <div className="text-right">MISE</div>
                  <div className="text-center">SCORE</div>
                  <div className="text-center">STATUT</div>
                  <div className="text-right">PROFIT NET</div>
                </div>

                {/* Rows */}
                <div>
                  {visiblePicks.map((p) => {
                    const space = getSpaceMeta(p.isPublic);
                    const { dayMonth, timeStr } = formatPickDateParts(p.dateTime);
                    const isCombi =
                      p.pickType === 'combiné' || Boolean(p.selections && p.selections.length > 0);
                    const isComboOpen =
                      openCombos[p.id] !== undefined ? openCombos[p.id] : isPickPending(p.status);
                    const isLocked = !isVipUser && p.isPublic !== true && isPickPending(p.status);
                    const hasAnalysis =
                      isPickPending(p.status) && Boolean(p.analysis && p.analysis.trim().length > 0);
                    const isAnalysisOpen = Boolean(expandedAnalysis[p.id]);
                    const code = getPickOutcomeCode(p.status);
                    const profit = getPickProfit(p);

                    return (
                      <div key={p.id} className="border-b border-[#1d1d21] last:border-b-0">
                        {/* Main Row (aligné sur la ligne des équipes, espace gap-2 identique à l'historique) */}
                        <div
                          className={`grid grid-cols-[64px_138px_106px_minmax(182px,1fr)_44px_50px_76px_46px_74px] xl:grid-cols-[74px_158px_116px_minmax(244px,1fr)_52px_58px_92px_54px_86px] ${
                            isLocked ? 'items-center' : 'items-start'
                          } gap-x-1.5 xl:gap-x-2.5 px-3 xl:px-3.5 py-2 min-h-[46px] hover:bg-white/[0.025] transition-colors`}
                        >
                          {/* DATE / HEURE */}
                          <div className="leading-tight min-h-[26px] flex flex-col justify-center">
                            <b className="block text-[13px] font-extrabold text-[#d5deec]">{dayMonth}</b>
                            <small className="mono text-[10.5px] text-[#9aa7bd]">{timeStr}</small>
                          </div>

                          {/* LIGUE (sport + logos sans fond blanc) */}
                          <div className="min-w-0 min-h-[26px] flex items-center">
                            {isCombi ? (
                              <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                                <span className="w-[22px] h-[22px] flex items-center justify-center shrink-0 text-[15px]">
                                  {renderSportBadgeIcon(p.sport, 'sm')}
                                </span>
                                <span className="text-[12px] text-[#cbd5e1] font-bold truncate">
                                  Plusieurs ligues
                                </span>
                              </span>
                            ) : p.league ? (
                              <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                                <span className="text-[15px] leading-none shrink-0 inline-flex items-center">
                                  {renderSportBadgeIcon(p.sport, 'sm')}
                                </span>
                                <LeagueBadge
                                  leagueName={p.league}
                                  size={24}
                                  showText={true}
                                  className="text-[12.5px] font-bold text-[#d5deec] min-w-0 max-w-full"
                                />
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-2 min-w-0 max-w-full">
                                <span className="w-[24px] h-[24px] flex items-center justify-center shrink-0 text-[15px]">
                                  {renderSportBadgeIcon(p.sport, 'sm')}
                                </span>
                                <span className="text-[12.5px] font-bold text-[#d5deec] capitalize truncate">
                                  {p.sport === 'sport_us' ? 'Sport US' : p.sport || 'Sport'}
                                </span>
                              </span>
                            )}
                          </div>

                          {/* TYPE + VIP/PUB côte à côte sur 1 ligne */}
                          <div className="min-h-[26px] flex items-center justify-center gap-1 whitespace-nowrap">
                            {isCombi ? (
                              <span className="mono w-[48px] h-[19px] inline-flex items-center justify-center text-[8.5px] font-extrabold rounded-[4px] border leading-none border-[#313137] text-[#cbd5e1] bg-[#070709]/60 shrink-0">
                                COMBI
                              </span>
                            ) : (
                              <SimpleBadgeIcon size="pc" />
                            )}
                            {p.isPublic ? (
                              <PublicBadgeIcon size="pc" />
                            ) : (
                              <VipBadgeIcon size="pc" borderless className="w-[48px]" />
                            )}
                          </div>

                          {/* MATCH & SÉLECTION */}
                          <div className="min-w-0">
                            {isLocked ? (
                              <div className="flex items-center justify-between gap-2 bg-[#0e0e11] border border-[#fbbf24]/35 rounded-xl px-3 py-1.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[13px]">🔒</span>
                                  <span className="text-[12.5px] font-bold text-[#fde68a] truncate">
                                    Pronostic VIP en attente
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={onOpenRegister}
                                    className="mono text-[10px] font-black px-2.5 py-1 rounded-md bg-[#fbbf24] text-black hover:bg-[#fcd34d] transition cursor-pointer"
                                  >
                                    {isAuthenticated ? 'Demander VIP' : 'Devenir VIP'}
                                  </button>
                                  {!isAuthenticated && (
                                    <button
                                      type="button"
                                      onClick={onOpenLogin}
                                      className="mono text-[10px] font-bold px-2 py-1 rounded-md border border-[#404048] text-[#c3ccdb] hover:text-white transition cursor-pointer"
                                    >
                                      Connexion
                                    </button>
                                  )}
                                </div>
                              </div>
                            ) : isCombi ? (
                              <div className="flex flex-col items-center justify-center gap-2">
                                <div className="min-h-[26px] flex items-center justify-center gap-2 flex-wrap">
                                  {hasAnalysis && (
                                    <button
                                      type="button"
                                      onClick={() => onToggleAnalysis(p.id)}
                                      title={isAnalysisOpen ? "Masquer l'analyse" : "Voir l'analyse"}
                                      aria-label={isAnalysisOpen ? "Masquer l'analyse" : "Voir l'analyse"}
                                      className={`w-[18px] h-[18px] rounded text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
                                        isAnalysisOpen
                                          ? 'bg-white/30 ring-1 ring-white/50'
                                          : 'bg-white/15 hover:bg-white/25'
                                      }`}
                                    >
                                      {isAnalysisOpen ? '▴' : '▾'}
                                    </button>
                                  )}
                                  <span className="text-[13.5px] font-extrabold text-[#d5deec]">
                                    Combi {p.selections?.length || 2} matchs
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => toggleCombo(p)}
                                    className="w-[24px] h-[22px] rounded-[6px] border border-[#404048] bg-[#070709]/70 text-[#cbd5e1] text-[11px] inline-flex items-center justify-center hover:bg-white/10 transition cursor-pointer"
                                    aria-label={isComboOpen ? 'Masquer les sélections' : 'Voir les sélections'}
                                  >
                                    {isComboOpen ? '▴' : '▾'}
                                  </button>
                                </div>
                                {(() => {
                                  const customCombiLines = splitBetLines(p.betType).filter(
                                    (line) =>
                                      !/^\d+\s+match(?:es|s)?\s+combin[eé]s?$/i.test(line.trim()) &&
                                      !/^combi\s+\d+\s+match(?:es|s)?$/i.test(line.trim())
                                  );
                                  if (customCombiLines.length === 0) return null;
                                  return (
                                    <div className="flex flex-col items-center gap-[4px] w-full">
                                      {customCombiLines.map((line, lIdx) => (
                                        <span
                                          key={lIdx}
                                          className="inline-flex items-center justify-center max-w-full text-center leading-snug px-[11px] py-[4px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.03)] text-[11.5px] font-bold text-[#cbd5e1]"
                                        >
                                          {line}
                                        </span>
                                      ))}
                                    </div>
                                  );
                                })()}
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2 min-w-0">
                                <div className="min-h-[26px] w-full flex items-center justify-center">
                                  <DualTeamLogos
                                    matchName={p.matchName}
                                    sport={p.sport}
                                    variant="pcList"
                                    team1Prefix={
                                      hasAnalysis ? (
                                        <button
                                          type="button"
                                          onClick={() => onToggleAnalysis(p.id)}
                                          title={isAnalysisOpen ? "Masquer l'analyse" : "Voir l'analyse"}
                                          aria-label={isAnalysisOpen ? "Masquer l'analyse" : "Voir l'analyse"}
                                          className={`w-[18px] h-[18px] rounded text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
                                            isAnalysisOpen
                                              ? 'bg-white/30 ring-1 ring-white/50'
                                              : 'bg-white/15 hover:bg-white/25'
                                          }`}
                                        >
                                          {isAnalysisOpen ? '▴' : '▾'}
                                        </button>
                                      ) : undefined
                                    }
                                  />
                                </div>
                                {splitBetLines(p.betType).length > 0 && (
                                  <div className="flex flex-col items-center gap-[4px] w-full">
                                    {splitBetLines(p.betType).map((line, lIdx) => (
                                      <span
                                        key={lIdx}
                                        className="inline-flex items-center justify-center max-w-full text-center leading-snug px-[11px] py-[4px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.03)] text-[11.5px] font-bold text-[#cbd5e1]"
                                      >
                                        {line}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* COTE */}
                          <div className="min-h-[26px] flex items-center justify-end mono text-[13px] font-bold text-[#cbd5e1] tabular-nums">
                            {p.odds.toFixed(2).replace('.', ',')}
                          </div>

                          {/* MISE (Seule dans sa colonne, alignée à droite) */}
                          <div className="min-h-[26px] flex items-center justify-end mono text-[13px] font-bold text-[#cbd5e1] tabular-nums whitespace-nowrap">
                            {formatStakeDisplay(p.stakeUnits)}
                          </div>

                          {/* SCORE (Colonne dédiée, vide si pari en attente ou verrouillé) */}
                          <div className="min-h-[26px] flex items-center justify-center mono text-[11.5px] font-bold text-[#cbd5e1] tabular-nums truncate">
                            {!isLocked && code !== 'P' && p.score && p.score !== '.-.' ? p.score : ''}
                          </div>

                          {/* STATUT : Badge W / L / V / P seul */}
                          <div className="min-h-[26px] flex items-center justify-center">
                            {renderStatusBadgePc(p.status)}
                          </div>

                          {/* PROFIT NET */}
                          <div className="min-h-[26px] flex items-center justify-end tabular-nums">
                            {code === 'P' ? (
                              <span className="text-[12.5px] font-bold text-[#fbbf24]">
                                En attente
                              </span>
                            ) : (
                              <span
                                className={`mono text-[13.5px] font-bold ${
                                  profit > 0
                                    ? 'text-[#34d399]'
                                    : profit < 0
                                    ? 'text-[#f87171]'
                                    : 'text-[#aab6ca]'
                                }`}
                              >
                                {formatEuroSigned(profit)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Combiné Sub-rows (PC) */}
                        {isCombi && isComboOpen && !isLocked && p.selections && (
                          <div className="bg-[#0e0e11]/70 border-t border-[#1d1d21]/70">
                            {sortPickSelectionsChronological(p.selections).map((sel, sIdx) => (
                                <div
                                  key={`${p.id}-sel-${sIdx}`}
                                  className="grid grid-cols-[64px_138px_106px_minmax(182px,1fr)_44px_50px_76px_46px_74px] xl:grid-cols-[74px_158px_116px_minmax(244px,1fr)_52px_58px_92px_54px_86px] items-start gap-x-1.5 xl:gap-x-2.5 px-3 xl:px-3.5 py-2 min-h-[42px] border-b border-[#1d1d21]/50 last:border-b-0"
                                >
                                  <div className="min-h-[26px] flex flex-col justify-center leading-tight mono text-[10px] text-[#7f8ca3]">
                                    <span>Match {sIdx + 1}</span>
                                    {sel.dateTime && (
                                      <span className="text-[9.5px] text-[#9aa7bd]">
                                        {formatPickDateParts(sel.dateTime).timeStr}
                                      </span>
                                    )}
                                  </div>
                                  <div className="min-w-0 min-h-[26px] flex items-center">
                                    {sel.league ? (
                                      <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                                        <span className="text-[14px] leading-none shrink-0 inline-flex items-center">
                                          {renderSportBadgeIcon(sel.sport || p.sport, 'sm')}
                                        </span>
                                        <LeagueBadge
                                          leagueName={sel.league}
                                          size={23}
                                          showText={true}
                                          className="text-[12px] font-bold text-[#cbd5e1] min-w-0 max-w-full"
                                        />
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-2 min-w-0">
                                        <span className="w-[23px] h-[23px] flex items-center justify-center shrink-0 text-[13px]">
                                          {renderSportBadgeIcon(sel.sport || p.sport, 'xs')}
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                  <div />
                                  <div className="min-w-0 flex flex-col gap-2">
                                    <div className="min-h-[26px] w-full flex items-center justify-center">
                                      <DualTeamLogos
                                        matchName={sel.matchName}
                                        sport={sel.sport || p.sport}
                                        variant="pcList"
                                      />
                                    </div>
                                    {splitBetLines(sel.betType).length > 0 && (
                                      <div className="flex flex-col items-center gap-[4px] w-full">
                                        {splitBetLines(sel.betType).map((line, lIdx) => (
                                          <span
                                            key={lIdx}
                                            className="inline-flex items-center justify-center max-w-full text-center leading-snug px-[11px] py-[4px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.03)] text-[11px] font-bold text-[#cbd5e1]"
                                          >
                                            {line}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-h-[26px] flex items-center justify-end mono text-[12px] text-[#aab6ca] tabular-nums">
                                    @{sel.odds.toFixed(2)}
                                  </div>
                                  <div />
                                  <div className="min-h-[26px] flex items-center justify-center text-center mono text-[11px] font-bold text-[#cbd5e1] tabular-nums truncate">
                                    {sel.status && sel.status !== 'pending' && sel.score && sel.score !== '.-.' ? sel.score : ''}
                                  </div>
                                  <div className="min-h-[26px] flex items-center justify-center">
                                    {renderStatusBadgePc(sel.status)}
                                  </div>
                                  <div />
                                </div>
                            ))}
                          </div>
                        )}

                        {/* Expandable Analysis Drawer (PC) */}
                        {!isLocked && hasAnalysis && isAnalysisOpen && (
                          <div
                            style={{ borderLeftColor: space.color }}
                            className="mx-3.5 mb-2.5 mt-1 rounded-xl bg-[#0e0e11] border border-[#27272c] border-l-[3px] px-4 py-2.5 text-[12.5px] text-[#d5deed] leading-relaxed"
                          >
                            <span className="mono text-[10px] uppercase tracking-wider font-bold text-[#9aa7bd] mr-2">
                              Analyse {space.name} :
                            </span>
                            {p.analysis}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              MOBILE & TABLET COMPACT LIST (< 1024px) — 1 col mobile, 2 cols tablette
              ============================================================== */}
          <div className="flex flex-col gap-[4px] md:grid md:grid-cols-2 md:gap-2.5 md:items-start lg:hidden">
            {visiblePicks.map((p) => {
              const space = getSpaceMeta(p.isPublic);
              const { compactDateTime, timeStr } = formatPickDateParts(p.dateTime);
              const code = getPickOutcomeCode(p.status);
              const isCombi =
                p.pickType === 'combiné' || Boolean(p.selections && p.selections.length > 0);
              const isLocked = !isVipUser && p.isPublic !== true && isPickPending(p.status);
              const hasAnalysis =
                isPickPending(p.status) && Boolean(p.analysis && p.analysis.trim().length > 0);
              const isAnalysisOpen = Boolean(expandedAnalysis[p.id]);

              const stripeColor =
                code === 'W'
                  ? 'rgba(52, 211, 153, 0.68)'
                  : code === 'L'
                  ? 'rgba(248, 113, 113, 0.68)'
                  : code === 'V'
                  ? 'rgba(148, 163, 184, 0.52)'
                  : 'rgba(251, 191, 36, 0.72)';

              const cardShadowAndBorder =
                code === 'P'
                  ? 'border-t-[#fbbf24]/20 border-r-[#fbbf24]/20 border-b-[#fbbf24]/20 shadow-[0_0_10px_rgba(251,191,36,0.05)]'
                  : 'border-[#1d1d21]';

              const shortMobileScore =
                code !== 'P'
                  ? formatShortScoreDisplay(p.score, p.sport) ||
                    (p.score && p.score !== '.-.' ? p.score : '')
                  : '';

              return (
                <div
                  key={p.id}
                  style={{ borderLeftColor: stripeColor }}
                  className={`bg-[#0e0e11] border border-l-[2px] rounded-[8px] px-[8px] py-[6px] grid grid-cols-[34px_minmax(0,1fr)_auto] gap-x-[4px] gap-y-[2px] items-center ${cardShadowAndBorder}`}
                >
                  {/* LIGNE 1 : HEURE | TYPE | ACCÈS | BADGE MISE */}
                  <span className="mono text-[7px] text-[#9aa7bd] text-center leading-[1.15] mb-[6px] whitespace-nowrap">
                    {homeCompactMode ? timeStr : compactDateTime}
                  </span>

                  <div className="flex items-center gap-[5px] min-w-0 mb-[6px]">
                    {isCombi ? (
                      <span className="inline-flex items-center justify-center w-[42px] h-[14px] rounded-[3px] border text-[7px] font-extrabold leading-none tracking-[0.03em] shrink-0 text-[#cbd5e1] border-[#313137] bg-[#070709]/60">
                        COMBI
                      </span>
                    ) : (
                      <SimpleBadgeIcon size="mobile" />
                    )}
                    {p.isPublic ? (
                      <PublicBadgeIcon size="mobile" />
                    ) : (
                      <VipBadgeIcon size="mobile" borderless />
                    )}
                  </div>

                  <div className="flex items-center justify-end mb-[6px]">
                    {code === 'P' ? (
                      <span className="inline-flex items-center justify-between gap-1 min-w-[54px] px-[6px] h-[17px] rounded-[5px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] mono tabular-nums whitespace-nowrap">
                        <MiseLabelIcon />
                        <span className="text-[8.5px] font-extrabold text-[#cbd5e1]">
                          {formatStakeDisplay(p.stakeUnits).replace(' €', '€')}
                        </span>
                      </span>
                    ) : (
                      (() => {
                        const mobileProfit = getPickProfit(p);
                        const mobileProfitAbs = Math.abs(mobileProfit).toLocaleString('fr-FR', {
                          minimumFractionDigits: Number.isInteger(mobileProfit) ? 0 : 2,
                          maximumFractionDigits: 2,
                        });
                        const mobileProfitText =
                          mobileProfit > 0
                            ? `+${mobileProfitAbs}€`
                            : mobileProfit < 0
                            ? `-${mobileProfitAbs}€`
                            : '0€';
                        const mobileProfitColor =
                          code === 'W' || mobileProfit > 0
                            ? 'text-[#34d399]'
                            : code === 'L' || mobileProfit < 0
                            ? 'text-[#f87171]'
                            : 'text-[#cbd5e1]';
                        return (
                          <span className="inline-flex items-center justify-between gap-1 min-w-[54px] px-[6px] h-[17px] rounded-[5px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] mono tabular-nums whitespace-nowrap">
                            <span className="text-[7px] font-black uppercase tracking-[0.04em] text-[#9aa7bd] leading-none">
                              GAINS
                            </span>
                            <span className={`text-[8.5px] font-extrabold ${mobileProfitColor}`}>
                              {mobileProfitText}
                            </span>
                          </span>
                        );
                      })()
                    )}
                  </div>

                  {/* CONTENT BODY : LOCKED vs COMBI vs SIMPLE */}
                  {isLocked ? (
                    <>
                      <div className="flex items-center justify-center">
                        <span className="text-[11px]">🔒</span>
                      </div>
                      <div className="min-w-0 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={onOpenRegister}
                          className="md:hidden inline-flex items-center justify-center shrink-0 cursor-pointer"
                          aria-label="Prono VIP verrouillé — Devenir VIP"
                        >
                          <span className="sr-only">Prono VIP</span>
                          <img
                            src={siteConfig.badges.vipFormTicket}
                            alt="Prono VIP"
                            draggable={false}
                            className="w-[128px] h-[19px] max-w-full object-contain"
                          />
                        </button>
                        <div className="hidden md:flex min-w-0 items-center justify-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#fde68a] truncate">
                            {siteConfig.texts.lockedPickText}
                          </span>
                          <button
                            type="button"
                            onClick={onOpenRegister}
                            className="inline-flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Devenir VIP"
                          >
                            <VipBadgeIcon size="mobile" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-[6px] justify-end">
                        <span className="inline-flex items-center justify-between gap-1 min-w-[54px] px-[6px] h-[17px] rounded-[5px] mono font-bold bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] tabular-nums whitespace-nowrap">
                          <CoteLabelIcon />
                          <span className="text-[9px] font-bold text-[#cbd5e1]">
                            {p.odds.toFixed(2).replace('.', ',')}
                          </span>
                        </span>
                        {renderMobileStatusBadge(code)}
                      </div>
                    </>
                  ) : isCombi ? (
                    <>
                      {/* FRAME DES MATCHS DU COMBINÉ */}
                      <div className="col-span-full border border-white/10 rounded-[5px] px-[3px] py-[4px] mx-[-3px] my-[1px] bg-[#070709] grid grid-cols-[34px_minmax(0,1fr)_auto] gap-x-[4px] gap-y-[1px] items-center">
                        {sortPickSelectionsChronological(p.selections).map((sel, sIdx) => {
                          const selCode = getPickOutcomeCode(sel.status);
                          const legSport = sel.sport || p.sport;
                          const legShortScore =
                            sel.status && sel.status !== 'pending'
                              ? formatShortScoreDisplay(sel.score, legSport) ||
                                (sel.score && sel.score !== '.-.' ? sel.score : '')
                              : '';
                          return (
                            <React.Fragment key={`${p.id}-mleg-${sIdx}`}>
                              {/* Leg Line A: [Sport + League] | [Aligned teams] | [3D COTE] */}
                              <div className="flex items-center justify-start gap-[2px] min-w-0">
                                <span className="text-[10px] leading-none shrink-0 inline-flex items-center">
                                  {renderSportBadgeIcon(legSport, 'xs')}
                                </span>
                                {sel.league && (
                                  <LeagueBadge
                                    leagueName={sel.league}
                                    size={17}
                                    showText={false}
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <DualTeamLogos
                                  matchName={sel.matchName}
                                  sport={legSport}
                                  variant="mobileList"
                                />
                              </div>
                              <div className="flex items-center justify-end">
                                <span className="inline-flex items-center justify-between gap-1 min-w-[54px] px-[6px] h-[17px] rounded-[5px] mono font-bold bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] tabular-nums whitespace-nowrap">
                                  <CoteLabelIcon />
                                  <span className="text-[9px] font-bold text-[#cbd5e1]">
                                    {sel.odds.toFixed(2).replace('.', ',')}
                                  </span>
                                </span>
                              </div>

                              {/* Leg Line B: [✓/✗/↩] | [Sunken Pick form pill aligné à gauche] | [optional leg score] */}
                              <div className="flex items-center justify-center min-h-[6px]">
                                {sel.status && sel.status !== 'pending'
                                  ? renderMobileMarker(selCode)
                                  : null}
                              </div>
                              <div className="min-w-0 flex flex-col items-start gap-[4px] mt-[5px] mb-[5px]">
                                {splitBetLines(sel.betType).map((line, lIdx) => (
                                  <span
                                    key={lIdx}
                                    className="inline-block max-w-full text-left text-[10.5px] font-bold text-[#cbd5e1] leading-[1.3] px-[9px] py-[3px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_5px_rgba(0,0,0,0.72),0_1px_0_rgba(255,255,255,0.03)]"
                                  >
                                    {line}
                                  </span>
                                ))}
                              </div>
                              <div className="flex items-center justify-end self-end mono text-[8px] font-bold text-[#cbd5e1] tabular-nums mb-[5px]">
                                {legShortScore ? <span>{legShortScore}</span> : null}
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>

                      {/* COMBI FOOTER : COTE TOTALE + totalOdds + Statut global alignés à droite */}
                      <div className="col-span-full flex items-center justify-end gap-[6px] mt-[2px]">
                        <span className="inline-flex items-center gap-[3px] px-[6px] h-[17px] rounded-[5px] mono font-bold bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] tabular-nums whitespace-nowrap">
                          <CoteLabelIcon />
                          <span className="text-[8px] font-extrabold uppercase tracking-[0.03em] text-[#a3b0c4] leading-none translate-y-[0.5px]">
                            TOTALE
                          </span>
                          <span className="text-[9px] font-bold text-[#cbd5e1] ml-[2px]">
                            {p.odds.toFixed(2).replace('.', ',')}
                          </span>
                        </span>
                        {renderMobileStatusBadge(code)}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* SIMPLE ROW 2 : [Sport + League] | [Aligned teams] | [Sunken COTE] */}
                      <div className="flex items-center justify-start gap-[2px] min-w-0">
                        <span className="text-[10px] leading-none shrink-0 inline-flex items-center">
                          {renderSportBadgeIcon(p.sport, 'xs')}
                        </span>
                        {p.league && (
                          <LeagueBadge
                            leagueName={p.league}
                            size={17}
                            showText={false}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <DualTeamLogos
                          matchName={p.matchName}
                          sport={p.sport}
                          variant="mobileList"
                        />
                      </div>
                      <div className="flex items-center justify-end">
                        <span className="inline-flex items-center justify-between gap-1 min-w-[54px] px-[6px] h-[17px] rounded-[5px] mono font-bold bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)] tabular-nums whitespace-nowrap">
                          <CoteLabelIcon />
                          <span className="text-[9px] font-bold text-[#cbd5e1]">
                            {p.odds.toFixed(2).replace('.', ',')}
                          </span>
                        </span>
                      </div>

                      {/* SIMPLE ROW 3 : [✓/✗/↩/●] | [Sunken Pick form pill aligné à gauche] | [Score + W/L/V/P à droite] */}
                      <div className="flex items-center justify-center min-h-[12px]">
                        {renderMobileMarker(code)}
                      </div>
                      <div className="min-w-0 flex flex-col items-start gap-[4px] mt-[5px] mb-[2px]">
                        {splitBetLines(p.betType).map((line, lIdx) => (
                          <span
                            key={lIdx}
                            className="inline-block max-w-full text-left text-[10.5px] font-bold text-[#cbd5e1] leading-[1.3] px-[9px] py-[3px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_5px_rgba(0,0,0,0.72),0_1px_0_rgba(255,255,255,0.03)]"
                          >
                            {line}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-end gap-[6px] tabular-nums self-end mb-[2px]">
                        <span className="mono text-[8.5px] font-bold text-[#cbd5e1] text-right whitespace-nowrap">
                          {shortMobileScore}
                        </span>
                        {renderMobileStatusBadge(code)}
                      </div>
                    </>
                  )}

                  {/* ROW 4 : Flèche Analyse blanche sur Accueil uniquement (jamais sur Historique) */}
                  {homeCompactMode && !isLocked && hasAnalysis && (
                    <>
                      <div />
                      <div />
                      <div className="flex items-center justify-end">
                        <div className="w-[20px] flex justify-center">
                          <button
                            type="button"
                            onClick={() => onToggleAnalysis(p.id)}
                            aria-label={isAnalysisOpen ? "Masquer l'analyse" : "Voir l'analyse"}
                            title={isAnalysisOpen ? "Masquer l'analyse" : "Voir l'analyse"}
                            className={`w-[20px] h-[13px] border-0 bg-transparent text-white text-[11px] leading-none p-0 inline-flex items-center justify-center cursor-pointer ${
                              !isAnalysisOpen ? 'animate-pulse' : ''
                            }`}
                          >
                            {isAnalysisOpen ? '▴' : '▾'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Mobile Expandable Analysis (Accueil uniquement) */}
                  {homeCompactMode && !isLocked && hasAnalysis && isAnalysisOpen && (
                    <div
                      style={{ borderLeftColor: space.color }}
                      className="col-span-full mt-[3px] rounded-[6px] bg-[#070709] border border-[#1d1d21] border-l-2 px-[8px] py-[6px] text-[10.5px] text-[#c3ccdb] leading-[1.45]"
                    >
                      {p.analysis}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* PAGINATION PC (History page >= lg, uniquement si pagination active) */}
          {effectivePagination && totalPages > 1 && (
            <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1d1d21]">
              <span className="mono text-[11.5px] text-[#9aa7bd]">
                Lignes {fromIdx}–{toIdx} sur {filteredPicks.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((curr) => Math.max(1, curr - 1))}
                  className="min-w-[36px] h-[34px] rounded-[9px] border border-[#313137] bg-[#0e0e11] text-[13px] font-extrabold text-[#e8edf5] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pgNum) => {
                  const active = safePage === pgNum;
                  return (
                    <button
                      key={pgNum}
                      type="button"
                      onClick={() => setPage(pgNum)}
                      style={
                        active
                          ? {
                              backgroundColor: accentColor,
                              borderColor: accentColor,
                              color: '#06251c',
                            }
                          : undefined
                      }
                      className={`min-w-[36px] h-[34px] rounded-[9px] border text-[13px] font-extrabold transition cursor-pointer ${
                        active
                          ? ''
                          : 'border-[#313137] bg-[#0e0e11] text-[#e8edf5] hover:border-[#52525b]'
                      }`}
                    >
                      {pgNum}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((curr) => Math.min(totalPages, curr + 1))}
                  className="min-w-[36px] h-[34px] rounded-[9px] border border-[#313137] bg-[#0e0e11] text-[13px] font-extrabold text-[#e8edf5] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* MOBILE & TABLET BOTTOM PAGINATION + AFFICHER (< lg, uniquement si pagination active) */}
      {effectivePagination && (filteredPicks.length > 10 || totalPages > 1) && (
        <div className="flex lg:hidden flex-col gap-2 pt-2 border-t border-[#1d1d21]">
          <div className="flex items-center justify-between gap-2">
            <span className="mono text-[10.5px] text-[#9aa7bd]">
              {filteredPicks.length === 0
                ? '0 pari'
                : `Lignes ${fromIdx}–${toIdx} / ${filteredPicks.length}`}
            </span>
            {filteredPicks.length > 10 && (
              <div className="flex items-center gap-1.5">
                <span className="mono text-[9.5px] tracking-wider text-[#aab6ca] uppercase font-bold">
                  AFFICHER
                </span>
                <div className="flex gap-1 p-[2px] border border-[#313137] rounded-[8px] bg-[#0e0e11]">
                  {[10, 20, 50].map((n) => {
                    const active = perPage === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setPerPage(n);
                          setPage(1);
                        }}
                        style={{
                          backgroundColor: active ? accentColor : 'transparent',
                          color: active ? '#06251c' : '#c3ccdb',
                        }}
                        className="min-h-[26px] px-2 rounded-[6px] text-[11px] font-extrabold transition cursor-pointer"
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((curr) => Math.max(1, curr - 1))}
                className="min-w-[32px] h-[30px] rounded-[8px] border border-[#313137] bg-[#0e0e11] text-[12px] font-extrabold text-[#e8edf5] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pgNum) => {
                const active = safePage === pgNum;
                return (
                  <button
                    key={pgNum}
                    type="button"
                    onClick={() => setPage(pgNum)}
                    style={
                      active
                        ? {
                            backgroundColor: accentColor,
                            borderColor: accentColor,
                            color: '#06251c',
                          }
                        : undefined
                    }
                    className={`min-w-[32px] h-[30px] rounded-[8px] border text-[12px] font-extrabold transition cursor-pointer ${
                      active
                        ? ''
                        : 'border-[#313137] bg-[#0e0e11] text-[#e8edf5] hover:border-[#52525b]'
                    }`}
                  >
                    {pgNum}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((curr) => Math.min(totalPages, curr + 1))}
                className="min-w-[32px] h-[30px] rounded-[8px] border border-[#313137] bg-[#0e0e11] text-[12px] font-extrabold text-[#e8edf5] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                ›
              </button>
            </div>
          )}
        </div>
      )}

      {onSeeMoreHistory && (
        <div className="pt-1.5 border-t border-[#1d1d21]">
          <button
            type="button"
            onClick={onSeeMoreHistory}
            style={{ color: accentColor }}
            className="w-full py-1 px-2 rounded-lg hover:bg-white/[0.04] inline-flex items-center justify-center gap-1.5 mono text-[11px] sm:text-[11.5px] font-extrabold transition cursor-pointer"
          >
            <span>{seeMoreHistoryLabel || "Voir la suite de l'historique"}</span>
            {overflowArchiveCount > 0 && (
              <span className="text-[#c3ccdb] font-bold">({overflowArchiveCount})</span>
            )}
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      )}

      {retentionNotice && (
        <div className="pt-2 border-t border-[#1d1d21] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-[11.5px] text-[#9aa7bd]">
          <span className="leading-snug">{retentionNotice}</span>
          {overflowArchiveCount > 0 && overflowMonthLabel && (
            <span className="mono text-[10.5px] font-bold text-[#c3ccdb] whitespace-nowrap">
              {overflowArchiveCount} match{overflowArchiveCount > 1 ? 's' : ''} au-delà des 8 derniers → volet {overflowMonthLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
