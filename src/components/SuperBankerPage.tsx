import React, { useEffect, useMemo, useState } from 'react';
import { Pick, SuperBankerItem, SuperBankerSport } from '../types';
import {
  formatParisDateTimeFull,
  getSuperBankerSportMeta,
} from '../utils/superBankerUtils';
import {
  ArchivedSuperBankerMonth,
  MANAGED_SUPER_BANKER_SPORTS,
  SUPER_BANKER_INITIAL_BANKROLL,
  buildSuperBankerSeasonGroups,
  computeSuperBankerStats,
  getCurrentMonthKey,
  getLocalMonthKeyFromIso,
  getSuperBankerOdds,
  getSuperBankerOutcomeCode,
  getSuperBankerOutcomeLabel,
  getSuperBankerProfit,
  getSuperBankerStake,
  isSuperBankerLost,
  isSuperBankerSettled,
  isSuperBankerVoid,
  isSuperBankerWon,
  loadSuperBankerArchives,
  normalizeSuperBankerSport,
} from '../utils/superBankerArchive';
import { formatEuroSigned } from '../utils/pickDisplay';
import { SuperBankerRecapCards } from './SuperBankerRecapCards';
import { OutcomeStatusBadge } from './OutcomeStatusBadge';
import { CoteLabelIcon, MiseLabelIcon } from './MiseCoteLabels';
import { VipBadgeIcon } from './VipBadgeIcon';
import { UsSportIcon } from './UsSportIcon';
import { useSiteConfig } from '../utils/siteBranding';
import {
  ChevronDown,
  ChevronRight,
  Lock,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';

interface SuperBankerPageProps {
  activeBanker: SuperBankerItem | null;
  allBankers: SuperBankerItem[];
  picks?: Pick[];
  isVipUser: boolean;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export const SuperBankerPage: React.FC<SuperBankerPageProps> = ({
  activeBanker,
  allBankers,
  isVipUser,
  onOpenLogin,
  onOpenRegister,
}) => {
  const siteConfig = useSiteConfig();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [bankrollPeriod, setBankrollPeriod] = useState<'month' | 'global'>('month');
  const [selectedSport, setSelectedSport] = useState<'All' | SuperBankerSport>('All');
  const [isMonthDrawerOpen, setIsMonthDrawerOpen] = useState<boolean>(false);
  const [isPrevMonthDrawerOpen, setIsPrevMonthDrawerOpen] = useState<boolean>(false);
  const [openSeasons, setOpenSeasons] = useState<Record<string, boolean>>({});
  const [selectedMonthBySeason, setSelectedMonthBySeason] = useState<Record<string, string>>({});
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('');

  useEffect(() => {
    setBankrollPeriod('month');
  }, [selectedSport]);

  // Tick live clock & countdown every 20 seconds
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 20000);
    return () => window.clearInterval(timer);
  }, []);

  const currentParisClock = useMemo(() => {
    const d = new Date(nowMs);
    try {
      const dateStr = new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Europe/Paris',
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(d);
      const timeStr = new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Europe/Paris',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(d);
      return { dateStr, timeStr };
    } catch {
      return {
        dateStr: d.toLocaleDateString('fr-FR'),
        timeStr: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      };
    }
  }, [nowMs]);

  const currentMonthKey = useMemo(() => getCurrentMonthKey(new Date(nowMs)), [nowMs]);
  const prevMonthKey = useMemo(() => {
    const d = new Date(nowMs);
    const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1, 12, 0, 0, 0);
    return getCurrentMonthKey(prev);
  }, [nowMs]);
  const prevMonthLabel = useMemo(() => {
    const d = new Date(nowMs);
    const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1, 12, 0, 0, 0);
    const raw = prev.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [nowMs]);
  const currentMonthLabel = useMemo(() => {
    const d = new Date(nowMs);
    const raw = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [nowMs]);
  const currentMonthShortUpper = useMemo(() => {
    const d = new Date(nowMs);
    return d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').toUpperCase();
  }, [nowMs]);
  const currentMonthFullLabel = useMemo(() => {
    const d = new Date(nowMs);
    const raw = d.toLocaleDateString('fr-FR', { month: 'long' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [nowMs]);

  const archives = useMemo(() => loadSuperBankerArchives(), [allBankers, nowMs]);

  // All settled Super Banker items sorted newest first
  const allSettledItems = useMemo(
    () =>
      allBankers
        .filter((it) => isSuperBankerSettled(it))
        .sort(
          (a, b) =>
            new Date(b.dateTime || b.createdAt).getTime() -
            new Date(a.dateTime || a.createdAt).getTime()
        ),
    [allBankers]
  );

  // Pending items (active or expired awaiting settlement)
  const pendingItems = useMemo(() => {
    return allBankers
      .filter((it) => !isSuperBankerSettled(it))
      .sort(
        (a, b) =>
          new Date(b.dateTime || b.createdAt).getTime() -
          new Date(a.dateTime || a.createdAt).getTime()
      );
  }, [allBankers]);

  const currentMonthSettled = useMemo(
    () =>
      allSettledItems.filter(
        (it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt) === currentMonthKey
      ),
    [allSettledItems, currentMonthKey]
  );

  // Archived months NOT already represented in live items
  const archivedExtrasGlobal = useMemo(() => {
    const liveMonthKeys = new Set(
      allSettledItems.map((it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt))
    );
    const list: ArchivedSuperBankerMonth[] = [];
    for (const season of Object.values(archives) as Array<{
      months?: Record<string, ArchivedSuperBankerMonth>;
    }>) {
      for (const [mKey, mData] of Object.entries(season.months || {}) as Array<
        [string, ArchivedSuperBankerMonth]
      >) {
        if (liveMonthKeys.has(mKey)) continue;
        if (mData && mData.settledCount > 0) list.push(mData);
      }
    }
    return list;
  }, [allSettledItems, archives]);

  const archivedCurrentMonth = useMemo(() => {
    if (currentMonthSettled.length > 0) return [];
    const list: ArchivedSuperBankerMonth[] = [];
    for (const season of Object.values(archives) as Array<{
      months?: Record<string, ArchivedSuperBankerMonth>;
    }>) {
      const mData = season.months?.[currentMonthKey];
      if (mData && mData.settledCount > 0) list.push(mData);
    }
    return list;
  }, [currentMonthSettled.length, archives, currentMonthKey]);

  // Global Super Banker Bankroll (base 8 000 € + cumulative net profit)
  const globalAllStats = useMemo(
    () => computeSuperBankerStats(allSettledItems, archivedExtrasGlobal, 'All'),
    [allSettledItems, archivedExtrasGlobal]
  );
  const globalBankrollAmount = SUPER_BANKER_INITIAL_BANKROLL + globalAllStats.profit;

  // Compact bankroll KPI stats according to active period (month vs global) & sport filter
  const compactStats = useMemo(() => {
    if (bankrollPeriod === 'global') {
      return computeSuperBankerStats(allSettledItems, archivedExtrasGlobal, selectedSport);
    }
    if (archivedCurrentMonth.length > 0) {
      return computeSuperBankerStats([], archivedCurrentMonth, selectedSport);
    }
    return computeSuperBankerStats(currentMonthSettled, [], selectedSport);
  }, [
    bankrollPeriod,
    allSettledItems,
    archivedExtrasGlobal,
    archivedCurrentMonth,
    currentMonthSettled,
    selectedSport,
  ]);

  // Filtered settled items by selected sport (strictly scoped to currentMonthSettled)
  const scopedSettledItems = useMemo(() => {
    if (selectedSport === 'All') return currentMonthSettled;
    return currentMonthSettled.filter(
      (it) => normalizeSuperBankerSport(it.sport) === selectedSport
    );
  }, [currentMonthSettled, selectedSport]);

  // Previous month (M-1) settled tickets still visible from 1st to 4th before 5th auto-purge
  const prevMonthSettledAll = useMemo(
    () =>
      allSettledItems.filter(
        (it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt) === prevMonthKey
      ),
    [allSettledItems, prevMonthKey]
  );

  const prevMonthScopedSettled = useMemo(() => {
    if (selectedSport === 'All') return prevMonthSettledAll;
    return prevMonthSettledAll.filter(
      (it) => normalizeSuperBankerSport(it.sport) === selectedSport
    );
  }, [prevMonthSettledAll, selectedSport]);

  const prevMonthDrawerStats = useMemo(
    () => computeSuperBankerStats(prevMonthSettledAll, [], 'All'),
    [prevMonthSettledAll]
  );

  // Dynamique récente (10 derniers résultats réglés chronologiques W / L / V)
  const recentFormSummary = useMemo(() => {
    const combinedStats = computeSuperBankerStats(
      allSettledItems,
      archivedExtrasGlobal,
      selectedSport
    );
    const recentSequence = MANAGED_SUPER_BANKER_SPORTS.filter(
      (sKey) => selectedSport === 'All' || sKey === selectedSport
    )
      .flatMap((sKey) => combinedStats.bySport[sKey].recentOutcomes)
      .sort((a, b) => a.ts - b.ts)
      .slice(-10)
      .map((item, idx) => ({
        id: `sb-rf-${idx}-${item.ts}`,
        outcome: item.outcome,
      }));

    return {
      wins: combinedStats.wins,
      losses: combinedStats.losses,
      voids: combinedStats.voids,
      sequence: recentSequence,
    };
  }, [allSettledItems, archivedExtrasGlobal, selectedSport]);

  // 3 derniers tickets réglés du mois en cours
  const latestThreeTickets = useMemo(() => scopedSettledItems.slice(0, 3), [scopedSettledItems]);

  // Le reste rangé dans le tiroir "Historique · Mois Année" (au-delà des 3 affichés ci-dessus)
  const overflowTickets = useMemo(() => {
    const shownIds = new Set(latestThreeTickets.map((t) => t.id));
    return scopedSettledItems.filter((t) => !shownIds.has(t.id));
  }, [scopedSettledItems, latestThreeTickets]);

  const currentMonthDrawerStats = useMemo(() => {
    if (archivedCurrentMonth.length > 0 && currentMonthSettled.length === 0) {
      return {
        ...computeSuperBankerStats([], archivedCurrentMonth, 'All'),
        isPurgedOnly: true,
      };
    }
    return {
      ...computeSuperBankerStats(currentMonthSettled, [], 'All'),
      isPurgedOnly: false,
    };
  }, [archivedCurrentMonth, currentMonthSettled]);

  const seasonGroups = useMemo(
    () => buildSuperBankerSeasonGroups(allSettledItems, archives, new Date(nowMs)),
    [allSettledItems, archives, nowMs]
  );

  const liveBankers = useMemo(() => {
    const actives = allBankers
      .filter(
        (item) =>
          item.isActive &&
          !isSuperBankerSettled(item) &&
          Boolean(item.imageUrl && item.imageUrl.trim().length > 0)
      )
      .sort(
        (a, b) =>
          new Date(b.dateTime || b.createdAt).getTime() -
          new Date(a.dateTime || a.createdAt).getTime()
      );
    if (activeBanker && !actives.some((item) => item.id === activeBanker.id)) {
      return [activeBanker, ...actives];
    }
    return actives;
  }, [allBankers, activeBanker]);

  const pausedPendingItems = useMemo(() => {
    const liveIds = new Set(liveBankers.map((b) => b.id));
    return pendingItems.filter((pt) => !liveIds.has(pt.id));
  }, [pendingItems, liveBankers]);

  const activePeriodShortTag = bankrollPeriod === 'month' ? currentMonthShortUpper : 'GLOBAL';
  const activeSportTag =
    selectedSport === 'All'
      ? ''
      : selectedSport === 'sport_us'
      ? 'MULTISPORT'
      : getSuperBankerSportMeta(selectedSport).label.toUpperCase();
  const avgOddsStr = compactStats.avgOdds > 0 ? compactStats.avgOdds.toFixed(2) : '--';

  const renderSportIcon = (sKey: SuperBankerSport, size: 'xs' | 'sm' = 'xs') => {
    if (sKey === 'sport_us' || sKey === 'autre') {
      return <UsSportIcon size={size} title="Multisport" />;
    }
    return (
      <span className="text-[11px] leading-none shrink-0">
        {getSuperBankerSportMeta(sKey).emoji}
      </span>
    );
  };

  // Renders a single settled Super Banker ticket card (used both in top 3 and in drawer)
  const renderSettledTicketCard = (ticket: SuperBankerItem) => {
    const sMeta = getSuperBankerSportMeta(ticket.sport);
    const code = getSuperBankerOutcomeCode(ticket);
    const outcomeLabel = getSuperBankerOutcomeLabel(ticket);
    const won = isSuperBankerWon(ticket);
    const lost = isSuperBankerLost(ticket);
    const isVoid = isSuperBankerVoid(ticket);
    const odds = getSuperBankerOdds(ticket);
    const stake = getSuperBankerStake(ticket);
    const profit = getSuperBankerProfit(ticket);
    const isLockedTicket = Boolean(ticket.isVip && !isVipUser);

    return (
      <div
        key={ticket.id}
        className={`rounded-xl bg-[#151518] border p-3 sm:p-3.5 transition ${
          won
            ? 'border-[#34d399]/35'
            : lost
            ? 'border-[#f87171]/35'
            : 'border-[#27272c]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Vignette capture (cliquable ou floutée VIP) */}
          <div className="relative w-full sm:w-[132px] h-[94px] rounded-lg bg-[#09090b] border border-[#27272c] overflow-hidden shrink-0 flex items-center justify-center">
            {ticket.imageUrl ? (
              <>
                {ticket.imageUrl === '__LOCKED_VIP__' ? (
                  <div className="w-full h-full bg-gradient-to-br from-[#1d1d24] via-[#121216] to-[#29200b] opacity-85" />
                ) : (
                  <img
                    src={ticket.imageUrl}
                    alt={ticket.title || 'Ticket Super Banker'}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className={`w-full h-full object-contain transition ${
                      isLockedTicket ? 'blur-[8px] scale-105 opacity-60 pointer-events-none' : ''
                    }`}
                  />
                )}
                {isLockedTicket ? (
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="absolute inset-0 bg-[#070709]/75 flex flex-col items-center justify-center gap-1 text-center p-2 cursor-pointer"
                  >
                    <Lock size={14} className="text-[#fbbf24]" />
                    <span className="text-[10px] font-black text-[#fbbf24] uppercase">
                      VIP · Débloquer
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setZoomImageUrl(ticket.imageUrl)}
                    className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/85 hover:bg-black text-[10px] font-bold text-white inline-flex items-center gap-1 cursor-pointer border border-white/10"
                  >
                    <ZoomIn size={10} /> Voir
                  </button>
                )}
              </>
            ) : (
              <span className="text-[10px] text-[#9aa7bd]">Sans capture</span>
            )}
          </div>

          {/* Infos & badge Gagné / Perdu / Remboursé */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#cbd5e1] tabular-nums">
                <span className="inline-flex items-center gap-1 font-bold text-white">
                  {renderSportIcon(ticket.sport, 'sm')}
                  <span>{sMeta.label}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatParisDateTimeFull(ticket.dateTime)}</span>
                <span aria-hidden="true">·</span>
                {ticket.isVip ? (
                  <VipBadgeIcon size="xs" borderless />
                ) : (
                  <span className="text-[10.5px] font-black text-white uppercase">Public</span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <OutcomeStatusBadge code={code} variant="pc" title={outcomeLabel} />
                <span
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-black uppercase tracking-wide border ${
                    won
                      ? 'bg-[#22c55e]/15 border-[#22c55e]/45 text-[#34d399]'
                      : lost
                      ? 'bg-[#ef4444]/15 border-[#ef4444]/45 text-[#f87171]'
                      : 'bg-[#94a3b8]/15 border-[#94a3b8]/45 text-[#e2e8f0]'
                  }`}
                >
                  {outcomeLabel}
                </span>
              </div>
            </div>

            <h3 className="text-[14.5px] sm:text-[15.5px] font-black text-white leading-snug truncate">
              {ticket.title}
            </h3>

            {/* Ligne chiffrée : Cote + Mise + Profit net */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#27272c] mono tabular-nums">
              <div className="flex items-center gap-3 text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-[#cbd5e1]">
                  <CoteLabelIcon />
                  <strong className="text-white font-black">
                    {odds > 0 ? odds.toFixed(2) : '—'}
                  </strong>
                </span>
                <span className="text-[#52525b]">|</span>
                <span className="inline-flex items-center gap-1.5 text-[#cbd5e1]">
                  <MiseLabelIcon />
                  <strong className="text-white font-black">
                    {stake > 0 ? `${stake.toLocaleString('fr-FR')} €` : '—'}
                  </strong>
                </span>
              </div>

              <span
                className={`text-[14px] font-black ${
                  won
                    ? 'text-emerald-400'
                    : lost
                    ? 'text-red-400'
                    : isVoid
                    ? 'text-[#e2e8f0]'
                    : 'text-[#cbd5e1]'
                }`}
              >
                {formatEuroSigned(profit)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Compact Bankroll Super Banker (Téléphone < 768px uniquement : onglets NOV / GLOBAL au-dessus de l'encadrement)
  const renderCompactPhoneBankroll = () => (
    <div className="w-full">
      {/* 2 onglets NOV / GLOBAL posés au-dessus de l'encadrement */}
      <div className="flex items-end gap-1 pl-2.5 -mb-[1px] relative z-10">
        {([
          { id: 'month' as const, label: currentMonthShortUpper },
          { id: 'global' as const, label: 'GLOBAL' },
        ]).map((opt) => {
          const active = bankrollPeriod === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBankrollPeriod(opt.id)}
              className={`px-3 py-[4px] rounded-t-[9px] border border-b-0 mono text-[9.5px] font-black uppercase tracking-wider transition cursor-pointer whitespace-nowrap select-none ${
                active
                  ? 'bg-[#fbbf24] text-[#111827] border-[#fbbf24] shadow-[0_-2px_10px_rgba(251,191,36,0.22)]'
                  : 'bg-[#121215] text-[#9aa7bd] border-[#27272c] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="w-full rounded-[14px] bg-[#1d1d21] border border-[#fbbf24]/55 shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] p-1.5 space-y-1.5">
        {/* Ligne 1 : GLOBAL | PROFIT · MOIS | RÉUSSITE + RENDEMENT */}
        <div className="grid grid-cols-[0.86fr_0.96fr_1.42fr] gap-1">
          <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0">
            <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
              GLOBAL
            </span>
            <span
              className={`block text-[10px] min-[375px]:text-[11px] font-black mt-0.5 mono whitespace-nowrap tabular-nums leading-tight ${
                globalAllStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {globalBankrollAmount.toLocaleString('fr-FR', {
                minimumFractionDigits: Number.isInteger(globalBankrollAmount) ? 0 : 2,
                maximumFractionDigits: 2,
              })}
              €
            </span>
          </div>

          <button
            type="button"
            onClick={() => setBankrollPeriod((prev) => (prev === 'month' ? 'global' : 'month'))}
            title="Basculer entre le mois et Global"
            className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0 cursor-pointer hover:border-[#404048] transition"
          >
            <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
              PROFIT · {activePeriodShortTag}
            </span>
            <span
              className={`block text-[10px] min-[375px]:text-[11px] font-black mt-0.5 mono whitespace-nowrap tabular-nums leading-tight ${
                compactStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {compactStats.profit >= 0 ? '+' : ''}
              {compactStats.profit.toLocaleString('fr-FR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              €
            </span>
          </button>

          <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1.5 py-1 flex items-center justify-around gap-1 min-w-0">
            <div className="text-center min-w-0">
              <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
                RÉUSSITE
              </span>
              <span className="block text-[10px] min-[375px]:text-[11px] font-black text-white mt-0.5 mono whitespace-nowrap tabular-nums leading-tight">
                {compactStats.winrate}%
              </span>
            </div>
            <span className="w-px h-5 bg-[#27272c] shrink-0" aria-hidden="true" />
            <div className="text-center min-w-0">
              <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
                RENDEMENT
              </span>
              <span className="block text-[10px] min-[375px]:text-[11px] font-black mt-0.5 text-[#fbbf24] mono whitespace-nowrap tabular-nums leading-tight">
                {compactStats.roi >= 0 ? '+' : ''}
                {compactStats.roi.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Ligne 2 : 4 sports pleine largeur pour loger facilement les montants à 4-5 chiffres */}
        <div className="grid grid-cols-4 gap-1 min-w-0">
          {MANAGED_SUPER_BANKER_SPORTS.map((sKey) => {
            const isSelected = selectedSport === sKey;
            const spProfit = Math.round(compactStats.bySport[sKey]?.profit || 0);
            return (
              <button
                key={sKey}
                type="button"
                onClick={() => setSelectedSport((curr) => (curr === sKey ? 'All' : sKey))}
                className={`px-0.5 min-[375px]:px-1 py-1 rounded-lg text-[9px] min-[375px]:text-[9.5px] font-bold mono border transition cursor-pointer inline-flex items-center justify-center gap-[2px] min-[375px]:gap-[3px] whitespace-nowrap tabular-nums min-w-0 ${
                  isSelected
                    ? 'bg-[#fbbf24]/20 text-[#fbbf24] border-[#fbbf24]'
                    : 'bg-[#09090b] text-[#e2e8f0] border-[#27272c] hover:text-white'
                }`}
              >
                {renderSportIcon(sKey, 'xs')}
                <span
                  className={
                    isSelected ? 'font-black' : spProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }
                >
                  {spProfit >= 0 ? '+' : ''}
                  {spProfit}€
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Compact Bankroll Super Banker (Tablette 768px - 1023px) — inchangée
  const renderCompactMobileBankroll = () => (
    <div className="w-full rounded-[14px] bg-[#1d1d21] border border-[#fbbf24]/55 shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] p-1.5 space-y-1.5">
      {/* Ligne 1 : GLOBAL | PROFIT · MOIS | RÉUSSITE + RENDEMENT */}
      <div className="grid grid-cols-[0.86fr_0.96fr_1.42fr] gap-1">
        <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0">
          <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
            GLOBAL
          </span>
          <span
            className={`block text-[11px] font-black mt-0.5 mono whitespace-nowrap tabular-nums leading-tight ${
              globalAllStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {globalBankrollAmount.toLocaleString('fr-FR', {
              minimumFractionDigits: Number.isInteger(globalBankrollAmount) ? 0 : 2,
              maximumFractionDigits: 2,
            })}
            €
          </span>
        </div>

        <button
          type="button"
          onClick={() => setBankrollPeriod((prev) => (prev === 'month' ? 'global' : 'month'))}
          title="Basculer entre le mois et Global"
          className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0 cursor-pointer hover:border-[#404048] transition"
        >
          <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
            PROFIT · {activePeriodShortTag}
          </span>
          <span
            className={`block text-[11px] font-black mt-0.5 mono whitespace-nowrap tabular-nums leading-tight ${
              compactStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {compactStats.profit >= 0 ? '+' : ''}
            {compactStats.profit.toLocaleString('fr-FR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
            €
          </span>
        </button>

        <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1.5 py-1 flex items-center justify-around gap-1 min-w-0">
          <div className="text-center min-w-0">
            <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
              RÉUSSITE
            </span>
            <span className="block text-[11px] font-black text-white mt-0.5 mono whitespace-nowrap tabular-nums leading-tight">
              {compactStats.winrate}%
            </span>
          </div>
          <span className="w-px h-5 bg-[#27272c] shrink-0" aria-hidden="true" />
          <div className="text-center min-w-0">
            <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
              RENDEMENT
            </span>
            <span className="block text-[11px] font-black mt-0.5 text-[#fbbf24] mono whitespace-nowrap tabular-nums leading-tight">
              {compactStats.roi >= 0 ? '+' : ''}
              {compactStats.roi.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Ligne 2 : Switch Mois/Global + 4 sports (Foot, Basket, Tennis, Multisport) */}
      <div className="flex items-center gap-1">
        <div className="inline-flex items-center gap-0.5 p-[2px] rounded-md bg-[#0e0e11] border border-[#27272c] shrink-0">
          {([
            { id: 'month' as const, label: currentMonthShortUpper },
            { id: 'global' as const, label: 'All' },
          ]).map((opt) => {
            const active = bankrollPeriod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBankrollPeriod(opt.id)}
                className={`px-1.5 py-[3px] rounded-[4px] mono text-[8.5px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                  active ? 'bg-[#fbbf24] text-[#111827]' : 'text-[#b8c4d4] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 grid grid-cols-4 gap-1 min-w-0">
          {MANAGED_SUPER_BANKER_SPORTS.map((sKey) => {
            const isSelected = selectedSport === sKey;
            const spProfit = compactStats.bySport[sKey]?.profit || 0;
            return (
              <button
                key={sKey}
                type="button"
                onClick={() => setSelectedSport((curr) => (curr === sKey ? 'All' : sKey))}
                className={`px-1 py-1 rounded-lg text-[9.5px] font-bold mono border transition cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap tabular-nums min-w-0 ${
                  isSelected
                    ? 'bg-[#fbbf24]/20 text-[#fbbf24] border-[#fbbf24]'
                    : 'bg-[#09090b] text-[#e2e8f0] border-[#27272c] hover:text-white'
                }`}
              >
                {renderSportIcon(sKey, 'xs')}
                <span
                  className={`truncate ${
                    isSelected ? 'font-black' : spProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {spProfit >= 0 ? '+' : ''}
                  {Math.round(spProfit)}€
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Compact Bankroll Super Banker (PC >= 1024px) — resserré exactement comme l'Accueil PC (sans barre titre interne)
  const renderCompactPcBankroll = () => (
    <div className="w-full rounded-[16px] bg-[#1d1d21] border border-[#27272c] shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.04)] p-1.5">
      <div className="grid grid-cols-[1.05fr_1fr_2.05fr_1.05fr_0.95fr] gap-2 items-stretch">
        {/* 1. GLOBAL */}
        <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 flex flex-col justify-center min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="mono text-[9.5px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#fbbf24] shrink-0" />
              <span>
                BANKROLL <span className="text-[#fbbf24] font-black">BANKER</span>
              </span>
            </span>
            <span className="mono text-[8.5px] xl:text-[9px] font-extrabold text-white uppercase shrink-0">
              GLOBAL
            </span>
          </div>
          <span
            className={`text-[15.5px] xl:text-[18px] font-black mt-0.5 mono leading-tight tracking-tight whitespace-nowrap tabular-nums truncate ${
              globalAllStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {globalBankrollAmount.toLocaleString('fr-FR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            €
          </span>
        </div>

        {/* 2. PROFIT */}
        <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 flex flex-col justify-center min-w-0">
          <div className="flex items-center justify-start gap-1.5 min-w-0">
            <span className="mono text-[9.5px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              {activeSportTag ? `PROFIT ${activeSportTag}` : 'PROFIT'}
            </span>
            <span className="mono text-[8.5px] xl:text-[9px] font-extrabold text-[#fbbf24] uppercase shrink-0">
              {activePeriodShortTag}
            </span>
          </div>
          <span
            className={`text-[15.5px] xl:text-[18px] font-black mt-0.5 mono leading-tight tracking-tight whitespace-nowrap tabular-nums ${
              compactStats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {compactStats.profit >= 0 ? '+' : ''}
            {compactStats.profit.toLocaleString('fr-FR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            €
          </span>
        </div>

        {/* 3. PROFIT PAR SPORT + SWITCH MOIS / GLOBAL (4 sports sans bouton cible Autre) */}
        <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 flex flex-col justify-center min-w-0 overflow-hidden">
          <div className="flex items-center justify-start gap-2 mb-1 min-w-0">
            <span className="mono text-[9.5px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              PROFIT PAR SPORT
            </span>
            <div className="inline-flex items-center gap-0.5 p-[2px] rounded-md bg-[#0e0e11] border border-[#27272c] shrink-0">
              {([
                { id: 'month' as const, label: currentMonthFullLabel },
                { id: 'global' as const, label: 'Global' },
              ]).map((opt) => {
                const active = bankrollPeriod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBankrollPeriod(opt.id)}
                    className={`px-1.5 py-[1px] rounded-[4px] mono text-[9px] xl:text-[9.5px] font-extrabold transition cursor-pointer select-none whitespace-nowrap ${
                      active ? 'bg-[#fbbf24] text-[#111827]' : 'text-[#b8c4d4] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-[1fr_1fr_1fr_1.15fr] gap-1 xl:gap-1.5 min-w-0">
            {MANAGED_SUPER_BANKER_SPORTS.map((sKey) => {
              const isSelected = selectedSport === sKey;
              const sMeta = getSuperBankerSportMeta(sKey);
              const spProfit = compactStats.bySport[sKey]?.profit || 0;
              return (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setSelectedSport((curr) => (curr === sKey ? 'All' : sKey))}
                  title={`${sKey === 'sport_us' ? 'Multisport' : sMeta.label} (${
                    bankrollPeriod === 'month' ? currentMonthFullLabel : 'Global'
                  }) · ${spProfit >= 0 ? '+' : ''}${Math.round(spProfit)}€`}
                  className={`px-1 xl:px-1.5 py-1 rounded-lg text-[9.5px] xl:text-[11px] font-bold mono border transition-all cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap tabular-nums min-w-0 overflow-hidden ${
                    isSelected
                      ? 'bg-[#fbbf24]/20 text-[#fbbf24] border-[#fbbf24] font-black'
                      : 'bg-[#09090b] text-[#e2e8f0] border-[#27272c] hover:text-white hover:border-[#404048]'
                  }`}
                >
                  {renderSportIcon(sKey, 'xs')}
                  <span
                    className={`truncate ${
                      isSelected
                        ? 'font-black'
                        : spProfit >= 0
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {spProfit >= 0 ? '+' : ''}
                    {Math.round(spProfit).toLocaleString('fr-FR')}€
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. RÉUSSITE & RENDEMENT */}
        <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 grid grid-cols-2 gap-2 items-center min-w-0">
          <div className="flex flex-col justify-center min-w-0">
            <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              RÉUSSITE
            </span>
            <span className="text-[15px] xl:text-[18px] font-black text-white mt-0.5 mono leading-tight whitespace-nowrap tabular-nums">
              {compactStats.winrate}%
            </span>
          </div>
          <div className="flex flex-col justify-center min-w-0 border-l border-[#27272c] pl-2">
            <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              RENDEMENT
            </span>
            <span className="text-[15px] xl:text-[18px] font-black mt-0.5 text-[#fbbf24] mono leading-tight whitespace-nowrap tabular-nums">
              {compactStats.roi >= 0 ? '+' : ''}
              {compactStats.roi.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* 5. TICKETS & COTE MOY. */}
        <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 grid grid-cols-2 gap-2 items-center min-w-0">
          <div className="flex flex-col justify-center min-w-0">
            <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              TICKETS
            </span>
            <span className="text-[15px] xl:text-[18px] font-black text-white mt-0.5 mono leading-tight whitespace-nowrap tabular-nums">
              {compactStats.total.toLocaleString('fr-FR')}
            </span>
          </div>
          <div className="flex flex-col justify-center min-w-0 border-l border-[#27272c] pl-2">
            <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              COTE MOY.
            </span>
            <span className="text-[15px] xl:text-[18px] font-black text-white mt-0.5 mono leading-tight whitespace-nowrap tabular-nums">
              {avgOddsStr}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-1.5 md:space-y-2.5 lg:space-y-3">
      {/* 1. EN-TÊTE ALIGNÉ : même hauteur/alignement exact que Stats & Actualités sur Tel, Tab & PC */}
      <div className="rounded-xl md:rounded-2xl bg-[#151518] border border-[#27272c] px-2.5 py-1.5 md:px-4 md:py-2 lg:px-5 lg:py-2.5 min-h-[44px] md:min-h-[54px] lg:min-h-[58px] flex items-center justify-between gap-2 md:gap-2.5 lg:gap-3 flex-nowrap">
        <div className="flex items-center gap-1.5 md:gap-2.5 min-w-0 flex-nowrap">
          <span className="mono text-[10px] md:text-[10.5px] lg:text-[11px] font-black tracking-wide uppercase text-[#fbbf24] inline-flex items-center gap-1 shrink-0">
            <Zap size={13} className="fill-[#fbbf24] text-[#fbbf24]" />
            <span className="hidden sm:inline">BANKROLL SUPER BANKER</span>
          </span>
          <span aria-hidden="true" className="text-[#52525b] hidden sm:inline">·</span>
          <h1 className="text-[13.5px] md:text-[16px] lg:text-[17.5px] font-black text-white leading-tight whitespace-nowrap shrink-0">
            Super Banker
          </h1>
          <span aria-hidden="true" className="text-[#52525b] shrink-0">·</span>
          <span className="text-[10.5px] md:text-[11px] lg:text-[11.5px] text-[#cbd5e1] tabular-nums capitalize truncate min-w-0">
            {currentParisClock.dateStr} · {currentParisClock.timeStr}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedSport !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedSport('All')}
              className="mono text-[10px] md:text-[10.5px] font-bold text-[#fbbf24] hover:text-white cursor-pointer whitespace-nowrap"
            >
              {activeSportTag} ✕
            </button>
          )}
          {activeBanker && (
            <span className="hidden sm:inline text-[11px] text-[#fbbf24] font-black uppercase tracking-wide whitespace-nowrap">
              Alerte live active
            </span>
          )}
        </div>
      </div>

      {/* 2. BANKROLL COMPACTE SUPER BANKER */}
      <div>
        <div className="block md:hidden">{renderCompactPhoneBankroll()}</div>
        <div className="hidden md:block lg:hidden">{renderCompactMobileBankroll()}</div>
        <div className="hidden lg:block">{renderCompactPcBankroll()}</div>
      </div>

      {/* 3. TICKET(S) EN ATTENTE / LIVE (mosaïque 2 colonnes sur PC, ou Analyse en cours) */}
      {liveBankers.length > 0 ? (
        <div className="space-y-3">
          <div
            className={
              liveBankers.length === 1
                ? 'grid grid-cols-1 max-w-2xl mx-auto gap-3 lg:gap-4 items-start'
                : 'grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4 items-start'
            }
          >
            {liveBankers.map((ticket) => {
              const ticketMeta = getSuperBankerSportMeta(ticket.sport);
              const isLockedTicket = Boolean(ticket.isVip && !isVipUser);
              const ticketOdds = getSuperBankerOdds(ticket);
              const ticketStake = getSuperBankerStake(ticket);

              return (
                <section
                  key={ticket.id}
                  className="rounded-2xl bg-[#151518] border border-[#fbbf24]/50 p-4 sm:p-5 lg:p-4 shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="space-y-3.5 lg:space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] sm:text-[13px] text-[#e2e8f0] tabular-nums">
                        <span className="font-black text-[#fbbf24] uppercase tracking-wider">
                          Ticket Live · En attente
                        </span>
                        <span aria-hidden="true" className="text-[#52525b]">·</span>
                        <span className="font-bold text-white inline-flex items-center gap-1">
                          {renderSportIcon(ticket.sport, 'sm')}
                          <span>{ticketMeta.label}</span>
                        </span>
                        <span aria-hidden="true" className="text-[#52525b]">·</span>
                        <span>{formatParisDateTimeFull(ticket.dateTime)}</span>
                      </div>

                      {ticket.isVip ? (
                        <VipBadgeIcon size="sm" borderless />
                      ) : (
                        <span className="text-[11px] font-black uppercase tracking-wider text-white">
                          Public
                        </span>
                      )}
                    </div>

                    {/* Bloc aligné exactement sur la largeur de la capture :
                        - Téléphone : pleine largeur inchangée
                        - Tablette (md) : Cote/Mise collée au coin droit de la capture (520px)
                        - PC (lg) : Cote/Mise recentrée au-dessus de la capture (440px) */}
                    <div className="w-full md:max-w-[540px] lg:max-w-[520px] mx-auto space-y-3 lg:space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between lg:flex-col lg:items-center lg:text-center gap-2.5 lg:gap-2">
                        <h2 className="text-[20px] sm:text-[23px] lg:text-[20px] font-black text-white leading-snug">
                          {ticket.title || 'Opportunité dernière minute'}
                        </h2>

                        {(ticketOdds > 0 || ticketStake > 0) && (
                          <div className="flex items-center justify-center gap-3 mono text-[13px] bg-[#0e0e11] border border-[#313137] rounded-xl px-3.5 py-2 shrink-0 tabular-nums">
                            {ticketOdds > 0 && (
                              <span className="inline-flex items-center gap-1.5 text-[#cbd5e1]">
                                <CoteLabelIcon />
                                <strong className="text-[#fbbf24] font-black">
                                  {ticketOdds.toFixed(2)}
                                </strong>
                              </span>
                            )}
                            {ticketStake > 0 && (
                              <span className="inline-flex items-center gap-1.5 text-[#cbd5e1]">
                                <MiseLabelIcon />
                                <strong className="text-white font-black">
                                  {ticketStake} €
                                </strong>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="relative w-full rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] flex items-center justify-center min-h-[240px]">
                        {ticket.imageUrl === '__LOCKED_VIP__' ? (
                          <div className="w-full h-[240px] md:h-[300px] bg-gradient-to-br from-[#1d1d24] via-[#111115] to-[#2b2109] opacity-90" />
                        ) : (
                          <img
                            src={ticket.imageUrl}
                            alt={ticket.title || 'Capture Super Banker'}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className={`w-full max-h-[640px] md:max-h-[480px] lg:max-h-[460px] object-contain mx-auto transition duration-200 ${
                              isLockedTicket ? 'blur-[10px] scale-[1.03] select-none pointer-events-none opacity-65' : ''
                            }`}
                          />
                        )}

                        {!isLockedTicket && ticket.imageUrl !== '__LOCKED_VIP__' && (
                          <button
                            type="button"
                            onClick={() => setZoomImageUrl(ticket.imageUrl)}
                            className="absolute bottom-3 right-3 min-h-[36px] px-3 rounded-lg bg-[#0e0e11]/90 hover:bg-[#1d1d21] border border-[#313137] text-white text-[12px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-lg"
                          >
                            <ZoomIn size={14} />
                            <span>Agrandir</span>
                          </button>
                        )}

                        {isLockedTicket && (
                          <div className="absolute inset-0 bg-gradient-to-t from-[#070709]/95 via-[#070709]/75 to-[#070709]/60 flex flex-col items-center justify-center p-5 text-center space-y-3.5">
                            <div className="w-11 h-11 rounded-full bg-[#fbbf24]/15 border border-[#fbbf24]/45 flex items-center justify-center text-[#fbbf24]">
                              <Lock size={20} />
                            </div>
                            <div className="space-y-1 max-w-sm">
                              <div className="flex items-center justify-center gap-2">
                                <VipBadgeIcon size="sm" borderless />
                                <span className="text-[15px] font-black text-white">
                                  {siteConfig.texts.superBankerLockedTitle}
                                </span>
                              </div>
                              <p className="text-[12.5px] text-[#e2e8f0] leading-relaxed whitespace-pre-line">
                                {siteConfig.texts.superBankerLockedBody}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                              <button
                                type="button"
                                onClick={onOpenRegister}
                                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#fbbf24] hover:bg-[#fcd34d] text-[#111827] text-[12.5px] font-black transition cursor-pointer whitespace-nowrap"
                              >
                                Débloquer le VIP
                              </button>
                              <button
                                type="button"
                                onClick={onOpenLogin}
                                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#151518] hover:bg-[#1d1d21] border border-[#313137] text-white text-[12.5px] font-bold transition cursor-pointer whitespace-nowrap"
                              >
                                Connexion
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          {pausedPendingItems.length > 0 && (
            <div className="rounded-2xl bg-[#151518] border border-[#27272c] p-3.5 sm:p-4 space-y-2">
              <p className="mono text-[11px] font-bold text-[#fbbf24] uppercase tracking-wider">
                Tickets en cours / à corriger ({pausedPendingItems.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {pausedPendingItems.map((pt) => {
                  const sMeta = getSuperBankerSportMeta(pt.sport);
                  const odds = getSuperBankerOdds(pt);
                  const stake = getSuperBankerStake(pt);
                  const isLockedPt = Boolean(pt.isVip && !isVipUser);
                  return (
                    <div
                      key={pt.id}
                      className="rounded-xl bg-[#0e0e11] border border-[#fbbf24]/35 p-3 flex items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          isLockedPt || pt.imageUrl === '__LOCKED_VIP__'
                            ? onOpenRegister()
                            : setZoomImageUrl(pt.imageUrl)
                        }
                        className="w-16 h-16 rounded-lg bg-[#070709] border border-[#27272c] overflow-hidden shrink-0 cursor-pointer relative flex items-center justify-center"
                      >
                        {pt.imageUrl === '__LOCKED_VIP__' ? (
                          <Lock size={16} className="text-[#fbbf24]" />
                        ) : (
                          <img
                            src={pt.imageUrl}
                            alt={pt.title}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-contain ${
                              isLockedPt ? 'blur-[6px] opacity-60' : ''
                            }`}
                          />
                        )}
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10.5px] text-[#cbd5e1] tabular-nums">
                          <span className="text-[#fbbf24] font-black uppercase">En attente</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            {renderSportIcon(pt.sport, 'xs')}
                            <span>{sMeta.label}</span>
                          </span>
                          <span>·</span>
                          <span>{formatParisDateTimeFull(pt.dateTime)}</span>
                        </div>
                        <p className="text-[13px] font-bold text-white truncate">{pt.title}</p>
                        {(odds > 0 || stake > 0) && (
                          <p className="mono text-[11px] text-[#e2e8f0] tabular-nums">
                            {odds > 0 ? `Cote ${odds.toFixed(2)}` : ''}{' '}
                            {odds > 0 && stake > 0 ? '·' : ''}{' '}
                            {stake > 0 ? `Mise ${stake} €` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <section className="rounded-2xl bg-[#151518] border border-[#27272c] p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#cbd5e1] tabular-nums">
            <span className="text-[#fbbf24] font-black uppercase tracking-wider">
              Super Banker · En attente
            </span>
            <span aria-hidden="true" className="text-[#52525b]">·</span>
            <span className="capitalize">
              {currentParisClock.dateStr} à {currentParisClock.timeStr}
            </span>
          </div>
          <h2 className="text-[19px] sm:text-[23px] font-black text-white leading-tight">
            {siteConfig.texts.superBankerIdleHeading}
          </h2>
          <p className="text-[13px] sm:text-[14px] text-[#e2e8f0] leading-relaxed whitespace-pre-line text-justify">
            {siteConfig.texts.superBankerIdleDescription}
          </p>

          {pendingItems.length > 0 && (
            <div className="pt-2.5 border-t border-[#27272c] space-y-2">
              <p className="mono text-[11px] font-bold text-[#fbbf24] uppercase tracking-wider">
                Tickets en cours / à corriger ({pendingItems.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {pendingItems.map((pt) => {
                  const sMeta = getSuperBankerSportMeta(pt.sport);
                  const odds = getSuperBankerOdds(pt);
                  const stake = getSuperBankerStake(pt);
                  const isLockedPt = Boolean(pt.isVip && !isVipUser);
                  return (
                    <div
                      key={pt.id}
                      className="rounded-xl bg-[#0e0e11] border border-[#fbbf24]/35 p-3 flex items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          isLockedPt || pt.imageUrl === '__LOCKED_VIP__'
                            ? onOpenRegister()
                            : setZoomImageUrl(pt.imageUrl)
                        }
                        className="w-16 h-16 rounded-lg bg-[#070709] border border-[#27272c] overflow-hidden shrink-0 cursor-pointer relative flex items-center justify-center"
                      >
                        {pt.imageUrl === '__LOCKED_VIP__' ? (
                          <Lock size={16} className="text-[#fbbf24]" />
                        ) : (
                          <img
                            src={pt.imageUrl}
                            alt={pt.title}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-contain ${
                              isLockedPt ? 'blur-[6px] opacity-60' : ''
                            }`}
                          />
                        )}
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10.5px] text-[#cbd5e1] tabular-nums">
                          <span className="text-[#fbbf24] font-black uppercase">En attente</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            {renderSportIcon(pt.sport, 'xs')}
                            <span>{sMeta.label}</span>
                          </span>
                          <span>·</span>
                          <span>{formatParisDateTimeFull(pt.dateTime)}</span>
                        </div>
                        <p className="text-[13px] font-bold text-white truncate">{pt.title}</p>
                        {(odds > 0 || stake > 0) && (
                          <p className="mono text-[11px] text-[#e2e8f0] tabular-nums">
                            {odds > 0 ? `Cote ${odds.toFixed(2)}` : ''}{' '}
                            {odds > 0 && stake > 0 ? '·' : ''}{' '}
                            {stake > 0 ? `Mise ${stake} €` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. CARTE DYNAMIQUE RÉCENTE / FORME (avec W / L juste devant Derniers tickets réglés) */}
      <div className="rounded-2xl bg-[#151518] border border-[#27272c] px-3 py-2 md:px-4 md:py-3 flex flex-col md:flex-row md:items-center md:justify-start gap-1.5 md:gap-4">
        {/* Mobile (< 768px) */}
        <div className="flex md:hidden items-center gap-2 whitespace-nowrap overflow-hidden">
          <h3 className="text-[11.5px] font-extrabold text-white shrink-0">
            Forme récente
          </h3>
          <span className="mono text-[10px] font-bold text-[#cbd5e1] shrink-0">
            10 derniers tickets
          </span>
          <span className="mono text-[10.5px] font-extrabold tabular-nums inline-flex items-center gap-1 shrink-0">
            <span className="inline-flex items-center gap-0.5">
              <span className="text-white">{recentFormSummary.wins}</span>
              <span className="text-emerald-400">W</span>
            </span>
            <span className="text-[#52525b]">·</span>
            <span className="inline-flex items-center gap-0.5">
              <span className="text-white">{recentFormSummary.losses}</span>
              <span className="text-red-400">L</span>
            </span>
          </span>
        </div>

        {/* Tablette & PC (>= 768px) */}
        <div className="hidden md:flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-[14.5px] font-extrabold text-white">
            Dynamique récente
          </h3>
          <span className="mono text-[11px] font-bold text-[#cbd5e1]">
            10 derniers résultats réglés
          </span>
          <span className="mono text-[11.5px] font-extrabold tabular-nums inline-flex items-center gap-1.5">
            <span className="inline-flex items-center gap-0.5">
              <span className="text-white">{recentFormSummary.wins}</span>
              <span className="text-emerald-400">W</span>
            </span>
            <span className="text-[#52525b]">·</span>
            <span className="inline-flex items-center gap-0.5">
              <span className="text-white">{recentFormSummary.losses}</span>
              <span className="text-red-400">L</span>
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {recentFormSummary.sequence.length === 0 ? (
            <span className="text-[12px] text-[#cbd5e1]">
              Aucun résultat réglé pour le moment.
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {recentFormSummary.sequence.map((rf) => (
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

      {/* 5. LES 3 DERNIERS TICKETS RÉGLÉS (uniquement Super Banker, avec badge Gagné / Perdu / Remboursé) */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="text-[15px] sm:text-[17px] font-extrabold text-white">
            Derniers tickets réglés{' '}
            {selectedSport !== 'All' ? `· ${getSuperBankerSportMeta(selectedSport).label}` : ''}
          </h2>
          {latestThreeTickets.length > 0 && (
            <span className="mono text-[11px] text-[#cbd5e1] tabular-nums">
              {latestThreeTickets.length} / 3 affichés · {scopedSettledItems.length} réglé
              {scopedSettledItems.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {latestThreeTickets.length > 0 && (
          <div className="space-y-2.5">{latestThreeTickets.map(renderSettledTicketCard)}</div>
        )}
      </section>

      {/* 6. JUSTE EN DESSOUS : LES 2 CARTES (Super Banker · Vue par sport + Bilan du mois) */}
      <SuperBankerRecapCards
        settledItems={allSettledItems}
        archives={archives}
        targetMonthKey={currentMonthKey}
        allowGlobalOnLeftCard={true}
      />

      {/* 7. À LA FIN : HISTORIQUE RANGÉ + ARCHIVES SAISONS (Purge auto tous les 5 du mois) */}
      <div className="rounded-2xl border border-[#27272c] bg-[#151518] overflow-hidden">
        <button
          type="button"
          onClick={() => setIsMonthDrawerOpen((p) => !p)}
          className="w-full px-3.5 py-3 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
        >
          <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-2 sm:gap-5 items-stretch sm:items-center">
            <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <span className="text-[#cbd5e1] shrink-0">
                  {isMonthDrawerOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </span>
                <h3 className="text-[14px] sm:text-[15.5px] font-extrabold text-white truncate">
                  Historique · {currentMonthLabel}
                </h3>
                <span className="mono text-[10px] text-[#cbd5e1] whitespace-nowrap">
                  ({overflowTickets.length} rangé{overflowTickets.length > 1 ? 's' : ''})
                </span>
              </div>
              <span className="sm:hidden text-[#cbd5e1] text-[14px] shrink-0">
                {isMonthDrawerOpen ? '▴' : '▾'}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:contents gap-2 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
              <div>
                <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                  PROFIT NET
                </small>
                <b
                  className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                    currentMonthDrawerStats.total === 0
                      ? 'text-[#cbd5e1]'
                      : currentMonthDrawerStats.profit >= 0
                      ? 'text-[#34d399]'
                      : 'text-[#f87171]'
                  }`}
                >
                  {formatEuroSigned(currentMonthDrawerStats.profit)}
                </b>
              </div>

              <div className="text-center sm:text-left">
                <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                  RÉUSSITE
                </small>
                <b className="mono text-[13px] sm:text-[15px] font-extrabold text-white tabular-nums">
                  {currentMonthDrawerStats.winrate}%
                </b>
              </div>

              <div className="text-right sm:text-left">
                <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                  ROI
                </small>
                <b
                  className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                    currentMonthDrawerStats.total === 0
                      ? 'text-[#cbd5e1]'
                      : currentMonthDrawerStats.roi >= 0
                      ? 'text-[#34d399]'
                      : 'text-[#f87171]'
                  }`}
                >
                  {currentMonthDrawerStats.roi >= 0 ? '+' : ''}
                  {currentMonthDrawerStats.roi.toFixed(1)}%
                </b>
              </div>
            </div>

            <div className="hidden sm:block">
              <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                W / L
              </small>
              <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                <span>{currentMonthDrawerStats.wins}</span>
                <span className="text-[#34d399]">W</span>
                <span className="text-[#63636b] mx-1">/</span>
                <span>{currentMonthDrawerStats.losses}</span>
                <span className="text-[#f87171]">L</span>
              </b>
            </div>

            <div className="hidden sm:block text-right text-[#cbd5e1] text-[16px]">
              {isMonthDrawerOpen ? '▴' : '▾'}
            </div>
          </div>
        </button>

        {isMonthDrawerOpen && overflowTickets.length > 0 && (
          <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-2.5 border-t border-white/[0.06]">
            <div className="space-y-2.5">{overflowTickets.map(renderSettledTicketCard)}</div>
          </div>
        )}
      </div>

      {/* VOLET M-1 (visible du 1er au 4 avant purge automatique le 5 du mois suivant) */}
      {prevMonthSettledAll.length > 0 && (
        <div className="rounded-2xl border border-[#27272c] bg-[#151518] overflow-hidden">
          <button
            type="button"
            onClick={() => setIsPrevMonthDrawerOpen((p) => !p)}
            className="w-full px-3.5 py-3 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
          >
            <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-2 sm:gap-5 items-stretch sm:items-center">
              <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="text-[#cbd5e1] shrink-0">
                    {isPrevMonthDrawerOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </span>
                  <h3 className="text-[14px] sm:text-[15.5px] font-extrabold text-white truncate">
                    Historique · {prevMonthLabel}
                  </h3>
                  <span className="mono text-[10px] text-[#cbd5e1] whitespace-nowrap">
                    ({prevMonthScopedSettled.length} ticket{prevMonthScopedSettled.length > 1 ? 's' : ''})
                  </span>
                </div>
                <span className="sm:hidden text-[#cbd5e1] text-[14px] shrink-0">
                  {isPrevMonthDrawerOpen ? '▴' : '▾'}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:contents gap-2 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                <div>
                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                    PROFIT NET
                  </small>
                  <b
                    className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                      prevMonthDrawerStats.profit >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
                    }`}
                  >
                    {formatEuroSigned(prevMonthDrawerStats.profit)}
                  </b>
                </div>

                <div className="text-center sm:text-left">
                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                    RÉUSSITE
                  </small>
                  <b className="mono text-[13px] sm:text-[15px] font-extrabold text-white tabular-nums">
                    {prevMonthDrawerStats.winrate}%
                  </b>
                </div>

                <div className="text-right sm:text-left">
                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                    ROI
                  </small>
                  <b
                    className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                      prevMonthDrawerStats.roi >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
                    }`}
                  >
                    {prevMonthDrawerStats.roi >= 0 ? '+' : ''}
                    {prevMonthDrawerStats.roi.toFixed(1)}%
                  </b>
                </div>
              </div>

              <div className="hidden sm:block">
                <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                  W / L
                </small>
                <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                  <span>{prevMonthDrawerStats.wins}</span>
                  <span className="text-[#34d399]">W</span>
                  <span className="text-[#63636b] mx-1">/</span>
                  <span>{prevMonthDrawerStats.losses}</span>
                  <span className="text-[#f87171]">L</span>
                </b>
              </div>

              <div className="hidden sm:block text-right text-[#cbd5e1] text-[16px]">
                {isPrevMonthDrawerOpen ? '▴' : '▾'}
              </div>
            </div>
          </button>

          {isPrevMonthDrawerOpen && prevMonthScopedSettled.length > 0 && (
            <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-2.5 border-t border-white/[0.06]">
              <div className="space-y-2.5">{prevMonthScopedSettled.map(renderSettledTicketCard)}</div>
            </div>
          )}
        </div>
      )}

      {/* ARCHIVES PAR SAISON (12 mois en chiffres + les 2 cartes sans courbes) */}
      <div className="space-y-2.5 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-[15px] sm:text-[17px] font-extrabold text-white">
            Archives · Saisons Super Banker
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            {seasonGroups.length > 1 && (
              <select
                value={
                  seasonGroups.some((s) => s.info.seasonId === selectedSeasonId)
                    ? selectedSeasonId
                    : (seasonGroups.find((s) => s.isCurrent) || seasonGroups[0]).info.seasonId
                }
                onChange={(e) => setSelectedSeasonId(e.target.value)}
                aria-label="Choisir la saison Super Banker"
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0e0e11] border border-[#313137] text-[11px] sm:text-[12px] font-bold text-white mono focus:outline-none focus:border-[#fbbf24] cursor-pointer"
              >
                {seasonGroups.map((s) => (
                  <option key={s.info.seasonId} value={s.info.seasonId}>
                    {s.info.label}{s.isCurrent ? ' (En cours)' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {(seasonGroups.length > 1
            ? seasonGroups.filter(
                (s) =>
                  s.info.seasonId ===
                  (seasonGroups.some((g) => g.info.seasonId === selectedSeasonId)
                    ? selectedSeasonId
                    : (seasonGroups.find((g) => g.isCurrent) || seasonGroups[0]).info.seasonId)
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
                  onClick={() =>
                    setOpenSeasons((prev) => ({
                      ...prev,
                      [season.info.seasonId]: !prev[season.info.seasonId],
                    }))
                  }
                  className="w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
                >
                  <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-2 sm:gap-5 items-stretch sm:items-center">
                    <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="text-[#cbd5e1] shrink-0">
                          {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </span>
                        <h3 className="text-[14px] sm:text-[15.5px] font-extrabold text-white whitespace-nowrap">
                          {season.info.label}
                        </h3>
                        <span
                          className={`mono text-[9.5px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                            season.isCurrent
                              ? 'border-[#ffcc4d]/40 bg-[#ffcc4d]/10 text-[#ffcc4d]'
                              : 'border-[#404048] bg-[#0e0e11] text-[#cbd5e1]'
                          }`}
                        >
                          {season.isCurrent
                            ? `En cours · ${season.info.seasonId === '2026-2027' ? 'Début 1er déc. 2026 · ' : ''}fin ${season.info.endDateLabel}`
                            : `Clôturée · ${season.info.endDateLabel}`}
                        </span>
                      </div>
                      <span className="sm:hidden text-[#cbd5e1] text-[14px] shrink-0">
                        {isOpen ? '▴' : '▾'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 sm:contents gap-2 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                      <div>
                        <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                          PROFIT NET
                        </small>
                        <b
                          className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                            season.count === 0
                              ? 'text-[#cbd5e1]'
                              : positive
                              ? 'text-[#34d399]'
                              : 'text-[#f87171]'
                          }`}
                        >
                          {formatEuroSigned(season.profit)}
                        </b>
                      </div>

                      <div className="text-center sm:text-left">
                        <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                          RÉUSSITE
                        </small>
                        <b className="mono text-[13px] sm:text-[15px] font-extrabold text-white tabular-nums">
                          {season.winrate}%
                        </b>
                      </div>

                      <div className="text-right sm:text-left">
                        <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                          ROI
                        </small>
                        <b
                          className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                            season.count === 0
                              ? 'text-[#cbd5e1]'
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

                    <div className="hidden sm:block">
                      <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                        W / L
                      </small>
                      <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                        <span>{season.wins}</span>
                        <span className="text-[#34d399]">W</span>
                        <span className="text-[#63636b] mx-1">/</span>
                        <span>{season.losses}</span>
                        <span className="text-[#f87171]">L</span>
                      </b>
                    </div>

                    <div className="hidden sm:block text-right text-[#cbd5e1] text-[16px]">
                      {isOpen ? '▴' : '▾'}
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-3 border-t border-white/[0.06]">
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
                              className={`relative min-w-[36px] sm:min-w-[40px] h-[32px] sm:h-[34px] px-2 rounded-lg border mono text-[12px] sm:text-[13px] font-black transition cursor-pointer select-none inline-flex items-center justify-center gap-1 tabular-nums ${
                                isSelected
                                  ? 'bg-[#fbbf24] border-[#fbbf24] text-[#111827] shadow-sm'
                                  : hasBets
                                  ? 'bg-[#151518] border-[#313137] text-white hover:border-[#4b608a]'
                                  : 'bg-[#09090b] border-[#1d1d21] text-[#9aa7bd] hover:text-white hover:border-[#313137]'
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

                      <div className="flex items-center gap-2 mono text-[11px] sm:text-[12px] font-bold text-[#e2e8f0] whitespace-nowrap">
                        <span className="text-white font-extrabold">
                          {activeMonthObj.fullLabel}
                        </span>
                        <span className="text-[#4a5772]">·</span>
                        <span
                          className={
                            activeMonthObj.count === 0
                              ? 'text-[#cbd5e1]'
                              : activeMonthObj.profit >= 0
                              ? 'text-emerald-400 font-black'
                              : 'text-red-400 font-black'
                          }
                        >
                          {activeMonthObj.count === 0
                            ? '0 ticket'
                            : `${formatEuroSigned(activeMonthObj.profit)} (${activeMonthObj.count} ticket${activeMonthObj.count > 1 ? 's' : ''})`}
                        </span>
                      </div>
                    </div>

                    <SuperBankerRecapCards
                      settledItems={allSettledItems}
                      archives={archives}
                      targetMonthKey={activeMonthObj.monthKey}
                      allowGlobalOnLeftCard={false}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lightbox zoom capture */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomImageUrl(null)}
        >
          <button
            type="button"
            onClick={() => setZoomImageUrl(null)}
            aria-label="Fermer l'aperçu"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#151518] border border-[#313137] text-white flex items-center justify-center hover:bg-[#1d1d21] cursor-pointer"
          >
            <X size={18} />
          </button>
          <img
            src={zoomImageUrl}
            alt="Capture Super Banker agrandie"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain rounded-xl border border-[#27272c]"
          />
        </div>
      )}
    </div>
  );
};
