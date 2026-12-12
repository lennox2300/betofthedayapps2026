import React, { useEffect, useMemo, useState } from 'react';
import { Pick, SuperBankerItem, SuperBankerSport } from '../types';
import { dbStore } from '../utils/db';
import { DB_UPDATED_EVENT } from '../utils/supabaseSync';
import {
  formatParisDateTimeCompact,
  formatParisDateTimeFull,
  formatParisDayLabel,
  getSuperBankerSportMeta,
  isSuperBankerAlertActive,
} from '../utils/superBankerUtils';
import { getParisDateKey } from './UniverseNewsTab';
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
import {
  compareDateTimesDesc,
  formatEuroSigned,
} from '../utils/pickDisplay';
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
  isAuthenticated?: boolean;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export const SuperBankerPage: React.FC<SuperBankerPageProps> = ({
  activeBanker,
  allBankers,
  isVipUser,
  isAuthenticated = false,
  onOpenLogin,
  onOpenRegister,
}) => {
  const siteConfig = useSiteConfig();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [bankrollPeriod, setBankrollPeriod] = useState<'month' | 'global'>('month');
  const [selectedSport, setSelectedSport] = useState<'All' | SuperBankerSport>('All');
  const [openMonthDrawers, setOpenMonthDrawers] = useState<Record<string, boolean>>({});
  const [openWeekKeys, setOpenWeekKeys] = useState<Record<string, boolean>>({});
  const [openSeasons, setOpenSeasons] = useState<Record<string, boolean>>({});
  const [openPcDayKeys, setOpenPcDayKeys] = useState<Record<string, boolean>>({});
  const [selectedMonthBySeason, setSelectedMonthBySeason] = useState<Record<string, string>>({});
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('');
  const [superBankerAdjustment, setSuperBankerAdjustment] = useState<number>(
    () => dbStore.getBankrollAdjustments().SUPER_BANKER || 0
  );

  useEffect(() => {
    setBankrollPeriod('month');
  }, [selectedSport]);

  useEffect(() => {
    const syncAdj = () => {
      setSuperBankerAdjustment(dbStore.getBankrollAdjustments().SUPER_BANKER || 0);
    };
    window.addEventListener(DB_UPDATED_EVENT, syncAdj);
    window.addEventListener('betofday:super-banker-updated', syncAdj);
    window.addEventListener('storage', syncAdj);
    return () => {
      window.removeEventListener(DB_UPDATED_EVENT, syncAdj);
      window.removeEventListener('betofday:super-banker-updated', syncAdj);
      window.removeEventListener('storage', syncAdj);
    };
  }, []);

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
  const todayParisKey = useMemo(
    () => getParisDateKey(new Date(nowMs).toISOString()),
    [nowMs]
  );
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

  // All settled Super Banker items strictly ordered newest kickoff date & time first
  const allSettledItems = useMemo(
    () =>
      allBankers
        .filter((it) => isSuperBankerSettled(it))
        .sort((a, b) => {
          const cmp = compareDateTimesDesc(a.dateTime, b.dateTime, a.createdAt, b.createdAt);
          if (cmp !== 0) return cmp;
          return (b.id || '').localeCompare(a.id || '');
        }),
    [allBankers]
  );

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

  // Global Super Banker Bankroll (base 8 000 € + ajustement manuel éventuel + cumulative net profit)
  const globalAllStats = useMemo(
    () => computeSuperBankerStats(allSettledItems, archivedExtrasGlobal, 'All'),
    [allSettledItems, archivedExtrasGlobal]
  );
  const globalBankrollAmount = SUPER_BANKER_INITIAL_BANKROLL + superBankerAdjustment + globalAllStats.profit;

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

  // Filtered settled items across all non-purged months by selected sport
  const allScopedSettledItems = useMemo(() => {
    if (selectedSport === 'All') return allSettledItems;
    return allSettledItems.filter(
      (it) => normalizeSuperBankerSport(it.sport) === selectedSport
    );
  }, [allSettledItems, selectedSport]);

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
      .sort((a, b) => a.ts - b.ts || (a.id || '').localeCompare(b.id || ''))
      .slice(-10)
      .map((item, idx) => ({
        id: `sb-rf-${item.id || idx}-${idx}-${item.ts}`,
        outcome: item.outcome,
      }));

    return {
      wins: combinedStats.wins,
      losses: combinedStats.losses,
      voids: combinedStats.voids,
      sequence: recentSequence,
    };
  }, [allSettledItems, archivedExtrasGlobal, selectedSport]);

  // Helper d'âge calendaire Europe/Paris (en jours) : < 7j dans "Derniers tickets réglés", >= 7j dans "Historique · Mois"
  const getParisDayAge = (refIso?: string): number => {
    const ticketKey = getParisDateKey(refIso);
    if (!ticketKey || !todayParisKey) return 0;
    const [ty, tm, td] = todayParisKey.split('-').map((v) => parseInt(v, 10));
    const [ky, km, kd] = ticketKey.split('-').map((v) => parseInt(v, 10));
    if (!ty || !tm || !td || !ky || !km || !kd) return 0;
    const todayUtc = Date.UTC(ty, tm - 1, td);
    const ticketUtc = Date.UTC(ky, km - 1, kd);
    return Math.floor((todayUtc - ticketUtc) / 86400000);
  };

  // Tickets réglés des 7 derniers jours (1 semaine) -> restent dans "Derniers tickets réglés"
  const recentWeekTickets = useMemo(
    () => allScopedSettledItems.filter((t) => getParisDayAge(t.dateTime || t.createdAt) < 7),
    [allScopedSettledItems, todayParisKey]
  );

  // Tickets réglés de 7 jours et plus -> rangés par mois puis par semaine dans Archives / Historique (conservés 3 mois)
  const archivedAgedScopedTickets = useMemo(
    () => allScopedSettledItems.filter((t) => getParisDayAge(t.dateTime || t.createdAt) >= 7),
    [allScopedSettledItems, todayParisKey]
  );

  // Regroupement par journée pour l'affichage en volets + mosaïque sur PC uniquement (lg+)
  const buildPcDayGroups = (list: SuperBankerItem[]) => {
    const map = new Map<
      string,
      {
        dayKey: string;
        dayLabel: string;
        tickets: SuperBankerItem[];
        profit: number;
        totalStake: number;
        wins: number;
        losses: number;
        voids: number;
      }
    >();
    for (const ticket of list) {
      const refIso = ticket.dateTime || ticket.createdAt;
      const dayKey = getParisDateKey(refIso) || 'unknown';
      if (!map.has(dayKey)) {
        map.set(dayKey, {
          dayKey,
          dayLabel: formatParisDayLabel(refIso) || dayKey,
          tickets: [],
          profit: 0,
          totalStake: 0,
          wins: 0,
          losses: 0,
          voids: 0,
        });
      }
      const g = map.get(dayKey)!;
      g.tickets.push(ticket);
      g.profit += getSuperBankerProfit(ticket);
      g.totalStake += getSuperBankerStake(ticket);
      if (isSuperBankerWon(ticket)) g.wins += 1;
      else if (isSuperBankerLost(ticket)) g.losses += 1;
      else if (isSuperBankerVoid(ticket)) g.voids += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.dayKey.localeCompare(a.dayKey));
  };

  const pcRecentDays = useMemo(
    () => buildPcDayGroups(recentWeekTickets),
    [recentWeekTickets]
  );

  // Regroupement par mois puis par semaine (Semaine 1..4 + Fin du mois) pour Historique conservé 3 mois
  const monthlyArchiveDrawers = useMemo(() => {
    const monthKeysSet = new Set<string>([currentMonthKey]);
    for (const t of allSettledItems) {
      const mKey = getLocalMonthKeyFromIso(t.dateTime || t.createdAt);
      if (mKey && getParisDayAge(t.dateTime || t.createdAt) >= 7) {
        monthKeysSet.add(mKey);
      }
    }

    const sortedMonthKeys = Array.from(monthKeysSet).sort((a, b) => b.localeCompare(a));

    return sortedMonthKeys.map((monthKey) => {
      const [yStr, mStr] = monthKey.split('-');
      const year = parseInt(yStr, 10) || new Date(nowMs).getFullYear();
      const monthIdx = (parseInt(mStr, 10) || 1) - 1;
      const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const refDate = new Date(year, monthIdx, 1, 12, 0, 0, 0);
      const rawMonthLabel = refDate.toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric',
      });
      const monthLabel = rawMonthLabel.charAt(0).toUpperCase() + rawMonthLabel.slice(1);

      const monthAllSettled = allSettledItems.filter(
        (it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt) === monthKey
      );
      const monthStats =
        monthKey === currentMonthKey && monthAllSettled.length === 0 && archivedCurrentMonth.length > 0
          ? computeSuperBankerStats([], archivedCurrentMonth, 'All')
          : computeSuperBankerStats(monthAllSettled, [], 'All');

      const monthArchivedScoped = archivedAgedScopedTickets.filter(
        (it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt) === monthKey
      );

      const weekBuckets: Array<{
        weekKey: string;
        order: number;
        title: string;
        rangeLabel: string;
        tickets: SuperBankerItem[];
      }> = [];

      const fmtShort = (dayNum: number) =>
        `${String(dayNum).padStart(2, '0')}/${String(monthIdx + 1).padStart(2, '0')}`;

      for (let w = 0; w < 5; w++) {
        const startDay = w * 7 + 1;
        if (startDay > daysInMonth) break;
        const endDay = Math.min((w + 1) * 7, daysInMonth);
        const ticketsInWeek = monthArchivedScoped.filter((t) => {
          const pKey = getParisDateKey(t.dateTime || t.createdAt);
          const dayNum = pKey ? parseInt(pKey.split('-')[2] || '0', 10) : 0;
          return dayNum >= startDay && dayNum <= endDay;
        });
        if (ticketsInWeek.length === 0) continue;

        weekBuckets.push({
          weekKey: w < 4 ? `week-${w + 1}` : 'week-extra',
          order: w + 1,
          title: w < 4 ? `Semaine ${w + 1}` : 'Fin du mois',
          rangeLabel:
            startDay === endDay ? fmtShort(startDay) : `${fmtShort(startDay)} – ${fmtShort(endDay)}`,
          tickets: ticketsInWeek,
        });
      }

      const weeks = weekBuckets
        .sort((a, b) => b.order - a.order)
        .map((wb) => ({
          ...wb,
          stats: computeSuperBankerStats(wb.tickets, [], 'All'),
          dayGroups: buildPcDayGroups(wb.tickets),
        }));

      return {
        monthKey,
        monthLabel,
        isCurrentMonth: monthKey === currentMonthKey,
        stats: monthStats,
        archivedCount: monthArchivedScoped.length,
        weeks,
      };
    });
  }, [
    currentMonthKey,
    allSettledItems,
    archivedCurrentMonth,
    archivedAgedScopedTickets,
    todayParisKey,
    nowMs,
  ]);

  const seasonGroups = useMemo(
    () => buildSuperBankerSeasonGroups(allSettledItems, archives, new Date(nowMs)),
    [allSettledItems, archives, nowMs]
  );

  const liveBankers = useMemo(() => {
    const actives = allBankers
      .filter(
        (item) =>
          (item.isActive || item.resultStatus === 'archived') &&
          !isSuperBankerSettled(item) &&
          Boolean(item.imageUrl && item.imageUrl.trim().length > 0)
      )
      .slice();
    if (activeBanker && !actives.some((item) => item.id === activeBanker.id)) {
      actives.push(activeBanker);
    }
    return actives.sort((a, b) => {
      const cmp = compareDateTimesDesc(a.dateTime, b.dateTime, a.createdAt, b.createdAt);
      if (cmp !== 0) return cmp;
      return (b.id || '').localeCompare(a.id || '');
    });
  }, [allBankers, activeBanker]);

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
    // Settled Super Banker tickets are visible to ALL visitors (even non-VIP)
    const isLockedTicket = ticket.imageUrl === '__LOCKED_VIP__';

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
          {/* Vignette capture (cliquable si réglé, compacte sur les images fines) */}
          <div
            className={`relative w-full sm:w-[132px] rounded-lg bg-[#09090b] border border-[#27272c] overflow-hidden shrink-0 flex items-center justify-center ${
              isLockedTicket || !ticket.imageUrl ? 'min-h-[110px] sm:h-[94px]' : ''
            }`}
          >
            {ticket.imageUrl ? (
              <>
                {ticket.imageUrl === '__LOCKED_VIP__' ? (
                  <div className="w-full h-[140px] sm:h-full bg-gradient-to-br from-[#1d1d24] via-[#121216] to-[#29200b] opacity-85" />
                ) : (
                  <img
                    src={ticket.imageUrl}
                    alt={ticket.title || 'Ticket Super Banker'}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onClick={!isLockedTicket ? () => setZoomImageUrl(ticket.imageUrl) : undefined}
                    className={`block w-full h-auto max-h-[420px] sm:max-h-[110px] object-contain transition ${
                      isLockedTicket
                        ? 'blur-[8px] scale-105 opacity-60 pointer-events-none'
                        : 'cursor-zoom-in'
                    }`}
                  />
                )}
                {isLockedTicket && (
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
                {!isLockedTicket && ticket.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setZoomImageUrl(ticket.imageUrl)}
                    className="px-2 py-0.5 rounded-md bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[10.5px] font-bold text-[#e2e8f0] hover:text-white inline-flex items-center gap-1 cursor-pointer transition"
                  >
                    <ZoomIn size={11} />
                    <span>Agrandir</span>
                  </button>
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

  // PC ONLY (lg+): Day Volet collapsible -> opens into Mosaic view of bets without Agrandir button
  const renderPcDayVolet = (
    group: ReturnType<typeof buildPcDayGroups>[number],
    scopePrefix: string
  ) => {
    const stateKey = `${scopePrefix}:${group.dayKey}`;
    const isOpen = Boolean(openPcDayKeys[stateKey]);
    const positive = group.profit > 0;
    const negative = group.profit < 0;
    const singleTicket = group.tickets.length === 1 ? group.tickets[0] : null;
    const uniqueSports = Array.from(
      new Set(group.tickets.map((t) => normalizeSuperBankerSport(t.sport)))
    );

    return (
      <div
        key={stateKey}
        className={`rounded-2xl border overflow-hidden transition ${
          positive
            ? 'border-[#34d399]/35 bg-[#34d399]/[0.05]'
            : negative
            ? 'border-[#f87171]/35 bg-[#f87171]/[0.05]'
            : 'border-[#27272c] bg-[#151518]'
        }`}
      >
        <button
          type="button"
          onClick={() =>
            setOpenPcDayKeys((prev) => ({ ...prev, [stateKey]: !prev[stateKey] }))
          }
          className="w-full px-5 py-3 text-left cursor-pointer hover:bg-white/[0.02] transition"
        >
          <div className="grid grid-cols-[minmax(0,1.65fr)_minmax(115px,0.8fr)_minmax(130px,0.85fr)_minmax(88px,0.6fr)_24px] gap-5 items-center">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[#cbd5e1] shrink-0">
                {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </span>
              <span className="text-[14.5px] font-black text-white whitespace-nowrap shrink-0">
                {group.dayLabel}
              </span>
              <span className="mono text-[10.5px] font-bold text-[#cbd5e1] whitespace-nowrap shrink-0">
                · {group.tickets.length} ticket{group.tickets.length > 1 ? 's' : ''}
              </span>
              <span aria-hidden="true" className="text-[#52525b] shrink-0">·</span>
              {singleTicket ? (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  {renderSportIcon(singleTicket.sport, 'sm')}
                  <span className="text-[13px] font-bold text-[#e2e8f0] truncate">
                    {singleTicket.title || 'Super Banker'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  {uniqueSports.map((sp) => (
                    <span key={sp} className="inline-flex items-center">
                      {renderSportIcon(sp, 'sm')}
                    </span>
                  ))}
                </span>
              )}
            </div>

            <div>
              <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                PROFIT NET
              </small>
              <b
                className={`mono text-[14.5px] font-extrabold tabular-nums whitespace-nowrap ${
                  positive
                    ? 'text-[#34d399]'
                    : negative
                    ? 'text-[#f87171]'
                    : 'text-[#e2e8f0]'
                }`}
              >
                {formatEuroSigned(group.profit)}
              </b>
            </div>

            <div>
              {singleTicket ? (
                <>
                  <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                    COTE · MISE
                  </small>
                  <b className="mono text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                    {getSuperBankerOdds(singleTicket) > 0
                      ? getSuperBankerOdds(singleTicket).toFixed(2)
                      : '—'}{' '}
                    <span className="text-[#52525b] font-normal">·</span>{' '}
                    {getSuperBankerStake(singleTicket) > 0
                      ? `${getSuperBankerStake(singleTicket).toLocaleString('fr-FR')} €`
                      : '—'}
                  </b>
                </>
              ) : (
                <>
                  <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                    TOTAL MISÉ
                  </small>
                  <b className="mono text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                    {group.totalStake.toLocaleString('fr-FR')} €
                  </b>
                </>
              )}
            </div>

            <div>
              <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                BILAN
              </small>
              <b className="text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                {group.wins > 0 || group.losses > 0 ? (
                  <>
                    <span>{group.wins}</span>
                    <span className="text-[#34d399]">W</span>
                    <span className="text-[#63636b] mx-1">/</span>
                    <span>{group.losses}</span>
                    <span className="text-[#f87171]">L</span>
                  </>
                ) : (
                  <span className="text-[#cbd5e1]">{group.voids}V</span>
                )}
              </b>
            </div>

            <div className="text-right text-[#cbd5e1] text-[15px]">
              {isOpen ? '▴' : '▾'}
            </div>
          </div>
        </button>

        {isOpen && (
          <div className="px-5 pb-5 pt-3.5 border-t border-white/[0.06]">
            <div
              className={
                group.tickets.length === 1
                  ? 'grid grid-cols-1 max-w-md mx-auto items-start'
                  : group.tickets.length === 2
                  ? 'grid grid-cols-2 gap-4 items-start'
                  : 'grid grid-cols-2 xl:grid-cols-3 gap-4 items-start'
              }
            >
              {group.tickets.map((ticket) => {
                const code = getSuperBankerOutcomeCode(ticket);
                const outcomeLabel = getSuperBankerOutcomeLabel(ticket);
                const won = isSuperBankerWon(ticket);
                const lost = isSuperBankerLost(ticket);
                const isVoid = isSuperBankerVoid(ticket);
                const odds = getSuperBankerOdds(ticket);
                const stake = getSuperBankerStake(ticket);
                const profit = getSuperBankerProfit(ticket);
                const isLockedTicket = ticket.imageUrl === '__LOCKED_VIP__';

                return (
                  <div
                    key={ticket.id}
                    className={`rounded-xl bg-[#0e0e11] border p-3.5 flex flex-col gap-2.5 ${
                      won
                        ? 'border-[#34d399]/35'
                        : lost
                        ? 'border-[#f87171]/35'
                        : 'border-[#27272c]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {renderSportIcon(ticket.sport, 'sm')}
                        <h4 className="text-[13.5px] font-black text-white truncate">
                          {ticket.title || 'Super Banker'}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="mono text-[10.5px] font-semibold text-[#cbd5e1] whitespace-nowrap">
                          {formatParisDateTimeCompact(ticket.dateTime)}
                        </span>
                        {ticket.isVip ? (
                          <VipBadgeIcon size="xs" borderless />
                        ) : (
                          <span className="text-[10px] font-black text-white uppercase">
                            Public
                          </span>
                        )}
                        <OutcomeStatusBadge code={code} variant="pc" title={outcomeLabel} />
                      </div>
                    </div>

                    {ticket.imageUrl ? (
                      isLockedTicket ? (
                        <div className="relative w-full h-[220px] rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] flex items-center justify-center">
                          <div className="w-full h-full bg-gradient-to-br from-[#1d1d24] via-[#121216] to-[#29200b] opacity-85" />
                          <button
                            type="button"
                            onClick={onOpenRegister}
                            className="absolute inset-0 bg-[#070709]/75 flex flex-col items-center justify-center gap-1 text-center p-2 cursor-pointer"
                          >
                            <Lock size={15} className="text-[#fbbf24]" />
                            <span className="text-[10.5px] font-black text-[#fbbf24] uppercase">
                              VIP · Débloquer
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div
                          className={
                            group.tickets.length > 1
                              ? 'w-full rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] shadow-[0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center'
                              : 'w-fit max-w-full mx-auto rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] shadow-[0_6px_18px_rgba(0,0,0,0.4)]'
                          }
                        >
                          <img
                            src={ticket.imageUrl}
                            alt={ticket.title || 'Ticket Super Banker'}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onClick={() => setZoomImageUrl(ticket.imageUrl)}
                            className={
                              group.tickets.length > 1
                                ? 'block w-full h-auto max-h-[320px] object-contain cursor-zoom-in'
                                : 'block w-auto max-w-full max-h-[380px] object-contain cursor-zoom-in'
                            }
                          />
                        </div>
                      )
                    ) : (
                      <div className="w-full h-[140px] rounded-xl bg-[#09090b] border border-[#27272c] flex items-center justify-center">
                        <span className="text-[11px] text-[#9aa7bd]">Sans capture</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#27272c] flex items-center justify-between gap-2 mono tabular-nums">
                      <div className="flex items-center gap-2.5 text-[11.5px]">
                        <span className="inline-flex items-center gap-1 text-[#cbd5e1]">
                          <CoteLabelIcon />
                          <strong className="text-white font-black">
                            {odds > 0 ? odds.toFixed(2) : '—'}
                          </strong>
                        </span>
                        <span className="text-[#52525b]">|</span>
                        <span className="inline-flex items-center gap-1 text-[#cbd5e1]">
                          <MiseLabelIcon />
                          <strong className="text-white font-black">
                            {stake > 0 ? `${stake.toLocaleString('fr-FR')} €` : '—'}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[13px] font-black ${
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
                        <span
                          className={`text-[10px] font-black uppercase ${
                            won
                              ? 'text-[#34d399]'
                              : lost
                              ? 'text-[#f87171]'
                              : 'text-[#cbd5e1]'
                          }`}
                        >
                          {outcomeLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMobileDayVolet = (
    group: ReturnType<typeof buildPcDayGroups>[number],
    scopePrefix: string
  ) => {
    const stateKey = `${scopePrefix}:${group.dayKey}`;
    const isOpen = Boolean(openPcDayKeys[stateKey]);
    const positive = group.profit > 0;
    const negative = group.profit < 0;
    const singleTicket = group.tickets.length === 1 ? group.tickets[0] : null;
    const uniqueSports = Array.from(
      new Set(group.tickets.map((t) => normalizeSuperBankerSport(t.sport)))
    );

    return (
      <div
        key={stateKey}
        className={`rounded-2xl border overflow-hidden transition ${
          positive
            ? 'border-[#34d399]/35 bg-[#34d399]/[0.05]'
            : negative
            ? 'border-[#f87171]/35 bg-[#f87171]/[0.05]'
            : 'border-[#27272c] bg-[#151518]'
        }`}
      >
        <button
          type="button"
          onClick={() =>
            setOpenPcDayKeys((prev) => ({ ...prev, [stateKey]: !prev[stateKey] }))
          }
          className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 text-left cursor-pointer hover:bg-white/[0.02] transition"
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-wrap">
              <span className="text-[#cbd5e1] shrink-0">
                {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </span>
              <span className="text-[13.5px] sm:text-[14.5px] font-black text-white whitespace-nowrap">
                {group.dayLabel}
              </span>
              <span className="mono text-[10.5px] font-bold text-[#cbd5e1] whitespace-nowrap">
                · {group.tickets.length} ticket{group.tickets.length > 1 ? 's' : ''}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {uniqueSports.map((sp) => (
                  <span key={sp} className="inline-flex items-center">
                    {renderSportIcon(sp, 'sm')}
                  </span>
                ))}
              </span>
            </div>
            <span className="text-[#cbd5e1] text-[14px] shrink-0">
              {isOpen ? '▴' : '▾'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 mt-2 border-t border-white/[0.06]">
            <div>
              <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                PROFIT NET
              </small>
              <b
                className={`mono text-[13px] sm:text-[14px] font-extrabold tabular-nums whitespace-nowrap ${
                  positive
                    ? 'text-[#34d399]'
                    : negative
                    ? 'text-[#f87171]'
                    : 'text-[#e2e8f0]'
                }`}
              >
                {formatEuroSigned(group.profit)}
              </b>
            </div>

            <div className="text-center">
              {singleTicket ? (
                <>
                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                    COTE · MISE
                  </small>
                  <b className="mono text-[12.5px] sm:text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                    {getSuperBankerOdds(singleTicket) > 0
                      ? getSuperBankerOdds(singleTicket).toFixed(2)
                      : '—'}{' '}
                    <span className="text-[#52525b] font-normal">·</span>{' '}
                    {getSuperBankerStake(singleTicket) > 0
                      ? `${getSuperBankerStake(singleTicket).toLocaleString('fr-FR')} €`
                      : '—'}
                  </b>
                </>
              ) : (
                <>
                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                    TOTAL MISÉ
                  </small>
                  <b className="mono text-[12.5px] sm:text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                    {group.totalStake.toLocaleString('fr-FR')} €
                  </b>
                </>
              )}
            </div>

            <div className="text-right">
              <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                BILAN
              </small>
              <b className="text-[12.5px] sm:text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                {group.wins > 0 || group.losses > 0 ? (
                  <>
                    <span>{group.wins}</span>
                    <span className="text-[#34d399]">W</span>
                    <span className="text-[#63636b] mx-1">/</span>
                    <span>{group.losses}</span>
                    <span className="text-[#f87171]">L</span>
                  </>
                ) : (
                  <span className="text-[#cbd5e1]">{group.voids}V</span>
                )}
              </b>
            </div>
          </div>
        </button>

        {isOpen && (
          <div className="p-2.5 sm:p-3 space-y-2.5 border-t border-white/[0.06]">
            {group.tickets.map(renderSettledTicketCard)}
          </div>
        )}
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
            const spProfit = parseFloat((compactStats.bySport[sKey]?.profit || 0).toFixed(2));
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
                  {spProfit.toLocaleString('fr-FR', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}€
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
            const spProfit = parseFloat((compactStats.bySport[sKey]?.profit || 0).toFixed(2));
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
                  {spProfit.toLocaleString('fr-FR', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}€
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
              const spProfit = parseFloat((compactStats.bySport[sKey]?.profit || 0).toFixed(2));
              return (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setSelectedSport((curr) => (curr === sKey ? 'All' : sKey))}
                  title={`${sKey === 'sport_us' ? 'Multisport' : sMeta.label} (${
                    bankrollPeriod === 'month' ? currentMonthFullLabel : 'Global'
                  }) · ${spProfit >= 0 ? '+' : ''}${spProfit.toLocaleString('fr-FR', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}€`}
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
                    {spProfit.toLocaleString('fr-FR', {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}€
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
          {isSuperBankerAlertActive(activeBanker, nowMs) && (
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
              const isMultiLive = liveBankers.length > 1;
              const isLockedTicket = Boolean(ticket.isVip && !isVipUser);
              const ticketOdds = getSuperBankerOdds(ticket);
              const ticketStake = getSuperBankerStake(ticket);

              return (
                <section
                  key={ticket.id}
                  className={`rounded-2xl bg-[#151518] border border-[#fbbf24]/50 p-4 sm:p-5 lg:p-4 shadow-[0_8px_28px_rgba(0,0,0,0.35)] ${
                    isMultiLive
                      ? 'lg:w-full lg:flex lg:flex-col'
                      : 'lg:w-fit lg:max-w-full lg:mx-auto'
                  }`}
                >
                  {/* VERSION TÉLÉPHONE & TABLETTE (< lg) : Titre remonté à la place de Ticket Live · En attente, Cote/Mise resserrés vers le haut, sans bouton Agrandir */}
                  <div className="lg:hidden space-y-2">
                    <div className="flex items-center justify-between gap-2 border-b border-[#27272c] pb-2 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {renderSportIcon(ticket.sport, 'sm')}
                        <h2 className="text-[14.5px] sm:text-[17px] font-black text-[#fbbf24] leading-tight truncate">
                          {ticket.title || 'Super Banker'}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ticket.isVip ? (
                          <VipBadgeIcon size="sm" borderless />
                        ) : (
                          <span className="text-[11px] font-black uppercase tracking-wider text-white">
                            Public
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="w-full md:max-w-[540px] mx-auto space-y-2">
                      <div className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="sm:hidden mono text-[11px] font-semibold text-[#cbd5e1] whitespace-nowrap">
                          {formatParisDateTimeCompact(ticket.dateTime)}
                        </span>
                        <span className="hidden sm:inline text-[12.5px] font-semibold text-[#cbd5e1] whitespace-nowrap">
                          {formatParisDateTimeFull(ticket.dateTime)}
                        </span>

                        {(ticketOdds > 0 || ticketStake > 0) && (
                          <div className="flex items-center justify-center gap-2.5 mono text-[11.5px] sm:text-[12.5px] bg-[#0e0e11] border border-[#313137] rounded-lg px-2.5 py-1 shrink-0 tabular-nums">
                            {ticketOdds > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#cbd5e1]">
                                <CoteLabelIcon />
                                <strong className="text-[#fbbf24] font-black">
                                  {ticketOdds.toFixed(2)}
                                </strong>
                              </span>
                            )}
                            {ticketOdds > 0 && ticketStake > 0 && (
                              <span className="text-[#52525b]">|</span>
                            )}
                            {ticketStake > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#cbd5e1]">
                                <MiseLabelIcon />
                                <strong className="text-white font-black">
                                  {ticketStake} €
                                </strong>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        className={`relative w-full rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] flex items-center justify-center ${
                          isLockedTicket ? 'min-h-[240px]' : ''
                        }`}
                      >
                        {ticket.imageUrl === '__LOCKED_VIP__' ? (
                          <div className="w-full h-[240px] md:h-[300px] bg-gradient-to-br from-[#1d1d24] via-[#111115] to-[#2b2109] opacity-90" />
                        ) : (
                          <img
                            src={ticket.imageUrl}
                            alt={ticket.title || 'Capture Super Banker'}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onClick={!isLockedTicket ? () => setZoomImageUrl(ticket.imageUrl) : undefined}
                            className={`block w-full h-auto max-h-[640px] md:max-h-[480px] object-contain mx-auto transition duration-200 ${
                              isLockedTicket
                                ? 'blur-[10px] scale-[1.03] select-none pointer-events-none opacity-65'
                                : 'cursor-zoom-in'
                            }`}
                          />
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
                                {isAuthenticated ? 'Demander l’accès VIP' : 'Débloquer le VIP'}
                              </button>
                              {!isAuthenticated && (
                                <button
                                  type="button"
                                  onClick={onOpenLogin}
                                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#151518] hover:bg-[#1d1d21] border border-[#313137] text-white text-[12.5px] font-bold transition cursor-pointer whitespace-nowrap"
                                >
                                  Connexion
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* VERSION PC (>= lg) : Titre, Cote/Mise, date abrégée et VIP resserrés au plus près au-dessus de la capture */}
                  <div className="hidden lg:flex lg:flex-col gap-2.5">
                    <div className="flex items-center justify-center gap-3 border-b border-[#27272c] pb-2.5 min-w-0 shrink-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {renderSportIcon(ticket.sport, 'sm')}
                        <h2 className="text-[14.5px] xl:text-[15.5px] font-black text-[#fbbf24] leading-tight truncate max-w-[230px]">
                          {ticket.title || 'Super Banker'}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                        {(ticketOdds > 0 || ticketStake > 0) && (
                          <div className="flex items-center gap-2 mono text-[12px] bg-[#0e0e11] border border-[#313137] rounded-lg px-2.5 py-1">
                            {ticketOdds > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#cbd5e1]">
                                <CoteLabelIcon />
                                <strong className="text-[#fbbf24] font-black">
                                  {ticketOdds.toFixed(2)}
                                </strong>
                              </span>
                            )}
                            {ticketOdds > 0 && ticketStake > 0 && (
                              <span className="text-[#52525b]">|</span>
                            )}
                            {ticketStake > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#cbd5e1]">
                                <MiseLabelIcon />
                                <strong className="text-white font-black">
                                  {ticketStake} €
                                </strong>
                              </span>
                            )}
                          </div>
                        )}

                        <span className="mono text-[11.5px] font-bold text-[#e2e8f0] whitespace-nowrap">
                          {formatParisDateTimeCompact(ticket.dateTime)}
                        </span>

                        {ticket.isVip ? (
                          <VipBadgeIcon size="sm" borderless />
                        ) : (
                          <span className="text-[11px] font-black uppercase tracking-wider text-white">
                            Public
                          </span>
                        )}
                      </div>
                    </div>

                    {ticket.imageUrl === '__LOCKED_VIP__' ? (
                      <div
                        className={`relative rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] flex items-center justify-center ${
                          isMultiLive ? 'w-full h-[270px]' : 'w-full max-w-[380px] mx-auto h-[280px]'
                        }`}
                      >
                        <div className="w-full h-full bg-gradient-to-br from-[#1d1d24] via-[#111115] to-[#2b2109] opacity-90" />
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
                              {isAuthenticated ? 'Demander l’accès VIP' : 'Débloquer le VIP'}
                            </button>
                            {!isAuthenticated && (
                              <button
                                type="button"
                                onClick={onOpenLogin}
                                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#151518] hover:bg-[#1d1d21] border border-[#313137] text-white text-[12.5px] font-bold transition cursor-pointer whitespace-nowrap"
                              >
                                Connexion
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`relative rounded-xl overflow-hidden bg-[#09090b] border border-[#27272c] shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center ${
                          isLockedTicket
                            ? isMultiLive
                              ? 'w-full min-h-[240px]'
                              : 'w-full max-w-[420px] mx-auto min-h-[240px]'
                            : isMultiLive
                            ? 'w-full'
                            : 'w-fit max-w-full mx-auto'
                        }`}
                      >
                        <img
                          src={ticket.imageUrl}
                          alt={ticket.title || 'Capture Super Banker'}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onClick={!isLockedTicket ? () => setZoomImageUrl(ticket.imageUrl) : undefined}
                          className={`block object-contain transition duration-200 ${
                            isMultiLive ? 'w-full h-auto max-h-[340px]' : 'w-auto max-w-full max-h-[480px]'
                          } ${
                            isLockedTicket
                              ? 'blur-[10px] scale-[1.03] select-none pointer-events-none opacity-65'
                              : 'cursor-zoom-in'
                          }`}
                        />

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
                                {isAuthenticated ? 'Demander l’accès VIP' : 'Débloquer le VIP'}
                              </button>
                              {!isAuthenticated && (
                                <button
                                  type="button"
                                  onClick={onOpenLogin}
                                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#151518] hover:bg-[#1d1d21] border border-[#313137] text-white text-[12.5px] font-bold transition cursor-pointer whitespace-nowrap"
                                >
                                  Connexion
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <section className="rounded-2xl bg-[#151518] border border-[#27272c] p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#cbd5e1] tabular-nums">
            <span className="text-[#fbbf24] font-black uppercase tracking-wider">
              {siteConfig.texts.superBankerIdleBadge || 'Super Banker · En attente'}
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

      {/* 5. DERNIERS TICKETS RÉGLÉS (7 derniers jours / 1 semaine — Tel/Tab en tickets, PC en volets + mosaïque) */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="text-[15px] sm:text-[17px] font-extrabold text-white">
            Derniers tickets réglés{' '}
            {selectedSport !== 'All' ? `· ${getSuperBankerSportMeta(selectedSport).label}` : ''}
          </h2>
          {recentWeekTickets.length > 0 && (
            <span className="lg:hidden mono text-[11px] text-[#cbd5e1] tabular-nums">
              {recentWeekTickets.length} affiché{recentWeekTickets.length > 1 ? 's' : ''} · 7 derniers jours
            </span>
          )}
        </div>

        {recentWeekTickets.length > 0 ? (
          <>
            <div className="lg:hidden space-y-2.5">
              {pcRecentDays.map((group) => renderMobileDayVolet(group, 'recent'))}
            </div>
            <div className="hidden lg:block space-y-2.5">
              {pcRecentDays.map((group) => renderPcDayVolet(group, 'recent'))}
            </div>
          </>
        ) : allScopedSettledItems.length > 0 ? (
          <div className="rounded-xl bg-[#151518] border border-[#27272c] px-4 py-3 text-[12px] text-[#cbd5e1]">
            Aucun ticket réglé sur les 7 derniers jours — les anciens tickets sont rangés par semaine dans l’Historique ci-dessous.
          </div>
        ) : null}
      </section>

      {/* 6. JUSTE EN DESSOUS : LES 2 CARTES (Super Banker · Vue par sport + Bilan du mois) */}
      <SuperBankerRecapCards
        settledItems={allSettledItems}
        archives={archives}
        targetMonthKey={currentMonthKey}
        allowGlobalOnLeftCard={true}
      />

      {/* 7. HISTORIQUE PAR MOIS ET PAR SEMAINE (conservé 3 mois complets avant archivage en 2 cartes) */}
      <div className="space-y-2.5">
        {monthlyArchiveDrawers.map((drawer) => {
          const isDrawerOpen = Boolean(openMonthDrawers[drawer.monthKey]);
          return (
            <div
              key={drawer.monthKey}
              className="rounded-2xl border border-[#27272c] bg-[#151518] overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setOpenMonthDrawers((prev) => ({
                    ...prev,
                    [drawer.monthKey]: !prev[drawer.monthKey],
                  }))
                }
                className="w-full px-3.5 py-3 sm:px-5 sm:py-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition"
              >
                <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-2 sm:gap-5 items-stretch sm:items-center">
                  <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="text-[#cbd5e1] shrink-0">
                        {isDrawerOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      </span>
                      <h3 className="text-[14px] sm:text-[15.5px] font-extrabold text-white truncate">
                        Historique · {drawer.monthLabel}
                      </h3>
                      <span className="mono text-[10px] text-[#cbd5e1] whitespace-nowrap">
                        ({drawer.archivedCount} rangé{drawer.archivedCount > 1 ? 's' : ''})
                      </span>
                    </div>
                    <span className="sm:hidden text-[#cbd5e1] text-[14px] shrink-0">
                      {isDrawerOpen ? '▴' : '▾'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:contents gap-2 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                    <div>
                      <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                        PROFIT NET
                      </small>
                      <b
                        className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                          drawer.stats.total === 0
                            ? 'text-[#cbd5e1]'
                            : drawer.stats.profit >= 0
                            ? 'text-[#34d399]'
                            : 'text-[#f87171]'
                        }`}
                      >
                        {formatEuroSigned(drawer.stats.profit)}
                      </b>
                    </div>

                    <div className="text-center sm:text-left">
                      <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                        RÉUSSITE
                      </small>
                      <b className="mono text-[13px] sm:text-[15px] font-extrabold text-white tabular-nums">
                        {drawer.stats.winrate}%
                      </b>
                    </div>

                    <div className="text-right sm:text-left">
                      <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                        ROI
                      </small>
                      <b
                        className={`mono text-[13px] sm:text-[15px] font-extrabold tabular-nums whitespace-nowrap ${
                          drawer.stats.total === 0
                            ? 'text-[#cbd5e1]'
                            : drawer.stats.roi >= 0
                            ? 'text-[#34d399]'
                            : 'text-[#f87171]'
                        }`}
                      >
                        {drawer.stats.roi >= 0 ? '+' : ''}
                        {drawer.stats.roi.toFixed(1)}%
                      </b>
                    </div>
                  </div>

                  <div className="hidden sm:block">
                    <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                      W / L
                    </small>
                    <b className="text-[14px] font-extrabold text-white tabular-nums whitespace-nowrap">
                      <span>{drawer.stats.wins}</span>
                      <span className="text-[#34d399]">W</span>
                      <span className="text-[#63636b] mx-1">/</span>
                      <span>{drawer.stats.losses}</span>
                      <span className="text-[#f87171]">L</span>
                    </b>
                  </div>

                  <div className="hidden sm:block text-right text-[#cbd5e1] text-[16px]">
                    {isDrawerOpen ? '▴' : '▾'}
                  </div>
                </div>
              </button>

              {isDrawerOpen && (
                <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-2.5 border-t border-white/[0.06]">
                  {drawer.weeks.length === 0 ? (
                    <div className="rounded-xl bg-[#0e0e11] border border-[#27272c] px-4 py-3 text-center text-[12px] text-[#cbd5e1]">
                      Les tickets réglés restent affichés dans « Derniers tickets réglés » pendant 7 jours avant d’être rangés ici par semaine.
                    </div>
                  ) : (
                    drawer.weeks.map((week) => {
                      const weekStateKey = `${drawer.monthKey}:${week.weekKey}`;
                      const isWeekOpen = Boolean(openWeekKeys[weekStateKey]);
                      const weekPositive = week.stats.profit > 0;
                      const weekNegative = week.stats.profit < 0;

                      return (
                        <div
                          key={weekStateKey}
                          className={`rounded-2xl border overflow-hidden transition ${
                            weekPositive
                              ? 'border-[#34d399]/35 bg-[#34d399]/[0.05]'
                              : weekNegative
                              ? 'border-[#f87171]/35 bg-[#f87171]/[0.05]'
                              : 'border-[#27272c] bg-[#0e0e11]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenWeekKeys((prev) => ({
                                ...prev,
                                [weekStateKey]: !prev[weekStateKey],
                              }))
                            }
                            className="w-full px-3.5 py-2.5 sm:px-5 sm:py-3 text-left cursor-pointer hover:bg-white/[0.02] transition"
                          >
                            <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.8fr)_minmax(76px,0.65fr)_minmax(72px,0.65fr)_minmax(86px,0.8fr)_24px] gap-2 sm:gap-5 items-stretch sm:items-center">
                              <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <span className="text-[#cbd5e1] shrink-0">
                                    {isWeekOpen ? (
                                      <ChevronDown size={15} />
                                    ) : (
                                      <ChevronRight size={15} />
                                    )}
                                  </span>
                                  <span className="text-[13.5px] sm:text-[14.5px] font-black text-white whitespace-nowrap">
                                    {week.title}
                                  </span>
                                  <span className="mono text-[10.5px] font-semibold text-[#cbd5e1] whitespace-nowrap">
                                    {week.rangeLabel}
                                  </span>
                                  <span className="mono text-[10px] text-[#9aa7bd] whitespace-nowrap">
                                    · {week.tickets.length} ticket{week.tickets.length > 1 ? 's' : ''}
                                  </span>
                                </div>
                                <span className="sm:hidden text-[#cbd5e1] text-[14px] shrink-0">
                                  {isWeekOpen ? '▴' : '▾'}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 sm:contents gap-2 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                                <div>
                                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                                    PROFIT NET
                                  </small>
                                  <b
                                    className={`mono text-[13px] sm:text-[14.5px] font-extrabold tabular-nums whitespace-nowrap ${
                                      weekPositive
                                        ? 'text-[#34d399]'
                                        : weekNegative
                                        ? 'text-[#f87171]'
                                        : 'text-[#e2e8f0]'
                                    }`}
                                  >
                                    {formatEuroSigned(week.stats.profit)}
                                  </b>
                                </div>

                                <div className="text-center sm:text-left">
                                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                                    RÉUSSITE
                                  </small>
                                  <b className="mono text-[13px] sm:text-[14.5px] font-extrabold text-white tabular-nums">
                                    {week.stats.winrate}%
                                  </b>
                                </div>

                                <div className="text-right sm:text-left">
                                  <small className="block mono text-[9px] tracking-wider text-[#cbd5e1] uppercase">
                                    ROI
                                  </small>
                                  <b
                                    className={`mono text-[13px] sm:text-[14.5px] font-extrabold tabular-nums whitespace-nowrap ${
                                      week.stats.roi >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'
                                    }`}
                                  >
                                    {week.stats.roi >= 0 ? '+' : ''}
                                    {week.stats.roi.toFixed(1)}%
                                  </b>
                                </div>
                              </div>

                              <div className="hidden sm:block">
                                <small className="block mono text-[9.5px] tracking-wider text-[#cbd5e1] uppercase">
                                  W / L
                                </small>
                                <b className="text-[13.5px] font-extrabold text-white tabular-nums whitespace-nowrap">
                                  <span>{week.stats.wins}</span>
                                  <span className="text-[#34d399]">W</span>
                                  <span className="text-[#63636b] mx-1">/</span>
                                  <span>{week.stats.losses}</span>
                                  <span className="text-[#f87171]">L</span>
                                </b>
                              </div>

                              <div className="hidden sm:block text-right text-[#cbd5e1] text-[15px]">
                                {isWeekOpen ? '▴' : '▾'}
                              </div>
                            </div>
                          </button>

                          {isWeekOpen && (
                            <div className="px-3.5 pb-4 sm:px-5 sm:pb-5 pt-2.5 space-y-2.5 border-t border-white/[0.06]">
                              <div className="lg:hidden space-y-2.5">
                                {week.dayGroups.map((group) =>
                                  renderMobileDayVolet(group, weekStateKey)
                                )}
                              </div>
                              <div className="hidden lg:block space-y-2.5">
                                {week.dayGroups.map((group) =>
                                  renderPcDayVolet(group, weekStateKey)
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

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
