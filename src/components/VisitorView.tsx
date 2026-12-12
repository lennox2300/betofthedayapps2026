import React, { useState, useEffect, useRef, useMemo } from 'react';
import { dbStore } from '../utils/db';
import { Pick, SportAgent, Broadcast, Member, VipOpenConfig, SuperBankerItem, BankrollAdjustments } from '../types';
import { TipsterUniverse } from './TipsterUniverse';
import { PicksListView } from './PicksListView';
import { HistoryPage } from './HistoryPage';
import { NewsHubPage } from './NewsHubPage';
import { SuperBankerPage } from './SuperBankerPage';
import { TicketVipAlertBadge } from './TicketVipAlertBadge';
import { isSuperBankerAlertActive } from '../utils/superBankerUtils';
import { BankerButton } from './BankerButton';
import {
  ALL_MANAGED_SPORTS,
  PUBLIC_MANAGED_SPORTS,
  MainSportCategory,
  classifyPickSport,
  getMainSportLabel,
} from '../utils/sportUtils';
import { DayFormSummary } from './DayFormSummary';
import { UsSportIcon } from './UsSportIcon';
import { MobileBottomNavLabel } from './MobileBottomNavLabel';
import { PcHeaderNavLabel } from './PcHeaderNavLabel';
import { VipBadgeIcon } from './VipBadgeIcon';
import {
  RubriqueKey,
  comparePicksChronologicalAsc,
  formatCompactExactEuro,
  formatParisDateIso,
  getParisDateIso,
  getParisTodayIso,
  isPickWon as isWonUtil,
  isPickLost as isLostUtil,
  isPickSettled as isSettledUtil,
  isStandardBetPick,
  getPickProfit as getProfitUtil,
  roundEuroCents,
} from '../utils/pickDisplay';
import { loadSeasonArchives, summarizeArchivedMonths } from '../utils/seasonArchive';
import { LOGOS_UPDATED_EVENT } from '../utils/logoUtils';
import { DB_UPDATED_EVENT } from '../utils/supabaseSync';
import { initOneSignalIfConfigured } from '../utils/pushNotifications';
import { FooterPageKey, SOCIAL_ICON_PATHS, SocialKey, resolveFooterPageFromPath, useSiteConfig } from '../utils/siteBranding';
import { MAIN_TAB_PATHS, MainTabKey, resolveMainTabFromPath, updateRouteSeoMeta } from '../utils/seo';
import { sanitizeHttpUrl } from '../utils/urlUtils';
import { PWAInstallButton } from './PWAInstallButton';
import { BarChart3, LayoutDashboard, TrendingUp, ArrowLeft, Newspaper, AlertTriangle } from 'lucide-react';

interface VisitorViewProps {
  sessionUser?: Member | null;
  onLogout?: () => void;
  onOpenAdmin?: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onSelectPage: (page: FooterPageKey) => void;
}

export function getSportDetails(sport?: string) {
  switch (sport) {
    case 'foot': return { label: 'Football', emoji: '⚽️' };
    case 'basket': return { label: 'Basketball', emoji: '🏀' };
    case 'tennis': return { label: 'Tennis', emoji: '🎾' };
    case 'hockey': return { label: 'Hockey', emoji: '🏒' };
    case 'boxe': return { label: 'Boxe', emoji: '🥊' };
    case 'mma': return { label: 'MMA', emoji: '🥋' };
    case 'rugby': return { label: 'Rugby', emoji: '🏉' };
    case 'sport_us': return { label: 'Multisport', emoji: '🏆' };
    case 'boxe_mma': return { label: 'Boxe / MMA', emoji: '🥊' };
    default: return { label: 'Sport', emoji: '🏆' };
  }
}

export function getDirectMediaUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (url.includes('dropbox.com')) {
    let clean = url;
    if (clean.includes('dl=0')) {
      clean = clean.replace('dl=0', 'raw=1');
    } else if (clean.includes('dl=1')) {
      clean = clean.replace('dl=1', 'raw=1');
    } else if (!clean.includes('raw=1')) {
      clean = clean + (clean.includes('?') ? '&raw=1' : '?raw=1');
    }
    return clean;
  }
  return url;
}

interface TimelineDay {
  idx: number;
  date: Date;
  dayNum: string;
  dayLabel: string;
  monthLabel: string;
  isToday: boolean;
  isPast: boolean;
  isoDate: string; // YYYY-MM-DD
}

type RubriqueId = RubriqueKey;
type SportFilter = 'All' | MainSportCategory;

export interface TipsterTheme {
  color: string;
  glowColor: string;
  activeBtnClass: string;
  activeSportClass: string;
  activePillClass: string;
  mosaicRingClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
}

export const TIPSTER_THEMES: Record<RubriqueId, TipsterTheme> = {
  PUBLIC: {
    color: '#ffffff',
    glowColor: 'rgba(255, 255, 255, 0.35)',
    activeBtnClass: 'bg-white/15 text-white border-white shadow-[0_0_12px_rgba(255,255,255,0.2)] font-black',
    activeSportClass: 'bg-white text-[#111827] border-white font-black',
    activePillClass: 'bg-white text-[#111827] border-white font-black',
    mosaicRingClass: 'border-white ring-1 ring-white/50 shadow-[0_0_20px_rgba(255,255,255,0.2)]',
    textClass: 'text-white',
    borderClass: 'border-white',
    badgeClass: 'bg-white text-[#111827]',
  },
  VIP: {
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.5)',
    activeBtnClass: 'bg-[#fbbf24]/15 text-[#fbbf24] border-[#fbbf24] shadow-[0_0_12px_rgba(251,191,36,0.25)] font-black',
    activeSportClass: 'bg-[#fbbf24] text-[#111827] border-[#fbbf24] font-black',
    activePillClass: 'bg-[#fbbf24]/20 text-[#fbbf24] border-[#fbbf24] font-bold',
    mosaicRingClass: 'border-[#fbbf24] ring-1 ring-[#fbbf24]/50 shadow-[0_0_20px_rgba(251,191,36,0.2)]',
    textClass: 'text-[#fbbf24]',
    borderClass: 'border-[#fbbf24]',
    badgeClass: 'bg-[#fbbf24] text-[#111827]',
  },
};

// Portefeuille unique par espace (Base de départ 8 000 € gérant tous les sports sans division)
const INITIAL_BANKROLLS: Record<RubriqueId, { total: number; Foot: number; Basket: number; Tennis: number; Multisport: number }> = {
  PUBLIC: { total: 8000, Foot: 8000, Basket: 8000, Tennis: 8000, Multisport: 8000 },
  VIP: { total: 8000, Foot: 8000, Basket: 8000, Tennis: 8000, Multisport: 8000 },
};

function matchRubrique(p: Pick, rub: RubriqueId): boolean {
  if (rub === 'PUBLIC') return p.isPublic === true;
  return p.isPublic !== true;
}

export function isPickWon(status?: string): boolean {
  return isWonUtil(status);
}

export function isPickLost(status?: string): boolean {
  return isLostUtil(status);
}

export function isPickSettled(status?: string): boolean {
  return isSettledUtil(status);
}

function getPickProfit(p: Pick): number {
  return getProfitUtil(p);
}

function toLocalDateStr(d: Date): string {
  return formatParisDateIso(d);
}

export function getPickDateStr(p: Pick): string {
  return getParisDateIso(p.dateTime);
}

function buildTimelineDays(baseTodayIso: string = getParisTodayIso()): TimelineDay[] {
  const [yStr, mStr, dStr] = baseTodayIso.split('-');
  const today = new Date(
    parseInt(yStr, 10) || new Date().getFullYear(),
    (parseInt(mStr, 10) || new Date().getMonth() + 1) - 1,
    parseInt(dStr, 10) || new Date().getDate(),
    12,
    0,
    0,
    0
  );

  const days: TimelineDay[] = [];
  // 15 jours passés (i de -15 à -1) et aujourd'hui (i=0, idx=15). Aucun jour au-delà d'aujourd'hui.
  for (let i = -15; i <= 0; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      idx: i + 15,
      date: d,
      dayNum: String(d.getDate()).padStart(2, '0'),
      dayLabel: d.toLocaleDateString('fr-FR', { weekday: 'short' }).toUpperCase().replace('.', ''),
      monthLabel: d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''),
      isToday: i === 0,
      isPast: i < 0,
      isoDate: toLocalDateStr(d),
    });
  }
  return days;
}

export default function VisitorView({ 
  sessionUser, 
  onLogout, 
  onOpenAdmin, 
  onOpenLogin, 
  onOpenRegister, 
  onSelectPage 
}: VisitorViewProps) {
  const siteConfig = useSiteConfig();
  const [todayParisKey, setTodayParisKey] = useState<string>(() => getParisTodayIso());
  const days = useMemo(() => buildTimelineDays(todayParisKey), [todayParisKey]);
  const [rubrique, setRubrique] = useState<RubriqueId>('PUBLIC');
  const [sport, setSport] = useState<SportFilter>('All');
  const [dayIdx, setDayIdx] = useState<number>(() => {
    const initialDays = buildTimelineDays();
    const todayIndex = initialDays.findIndex((d) => d.isToday);
    return todayIndex >= 0 ? todayIndex : 15;
  });

  useEffect(() => {
    const syncParisDay = () => {
      const nextKey = getParisTodayIso();
      setTodayParisKey((prev) => (prev === nextKey ? prev : nextKey));
    };
    const timer = window.setInterval(syncParisDay, 30000);
    window.addEventListener('focus', syncParisDay);
    document.addEventListener('visibilitychange', syncParisDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncParisDay);
      document.removeEventListener('visibilitychange', syncParisDay);
    };
  }, []);
  const [activePage, setActivePage] = useState<MainTabKey>(() => {
    if (typeof window !== 'undefined') {
      return resolveMainTabFromPath(window.location.pathname) || 'home';
    }
    return 'home';
  });
  const [historyDayFilter, setHistoryDayFilter] = useState<string | null>(null);
  const [bankrollPeriod, setBankrollPeriod] = useState<'month' | 'global'>('month');
  const [statsResetKey, setStatsResetKey] = useState(0);
  const [expandedAnalysis, setExpandedAnalysis] = useState<Record<string, boolean>>({});
  const toggleAnalysis = (id: string) => setExpandedAnalysis((prev) => ({ ...prev, [id]: !prev[id] }));

  useEffect(() => {
    setBankrollPeriod('month');
  }, [rubrique, sport]);

  // Real Database state
  const [picks, setPicks] = useState<Pick[]>([]);
  const [agents, setAgents] = useState<SportAgent[]>([]);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [superBankers, setSuperBankers] = useState<SuperBankerItem[]>(() => dbStore.getSuperBankerItems());
  const [activeSuperBanker, setActiveSuperBanker] = useState<SuperBankerItem | null>(() => dbStore.getActiveSuperBanker());
  const [vipOpenConfig, setVipOpenConfig] = useState<VipOpenConfig>(() => dbStore.getVipOpenConfig());
  const [bankrollAdjustments, setBankrollAdjustments] = useState<BankrollAdjustments>(() => dbStore.getBankrollAdjustments());
  const [vipOpenNowTs, setVipOpenNowTs] = useState<number>(() => Date.now());
  const [, setLogosVersion] = useState<number>(0);

  const isPersonalVip = Boolean(
    sessionUser && (sessionUser.status === 'active' || sessionUser.status === 'expiring')
  );
  const vipOpenRemainingMs =
    vipOpenConfig.enabled && vipOpenConfig.expiresAt
      ? Math.max(0, new Date(vipOpenConfig.expiresAt).getTime() - vipOpenNowTs)
      : 0;
  const isVipOpenNow = Boolean(vipOpenConfig.enabled && vipOpenRemainingMs > 0);
  const isVipUser = isPersonalVip || isVipOpenNow;
  const isBankerAlertBlinking = isSuperBankerAlertActive(activeSuperBanker, vipOpenNowTs);

  const formatVipOpenRemaining = (ms: number): string => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (days > 0) return `${days}j ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
    return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  };

  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const ticketsScrollRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  const scrollToTop = () => {
    if (ticketsScrollRef.current) {
      ticketsScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetToToday = () => {
    const todayIndex = days.findIndex((d) => d.isToday);
    setDayIdx(todayIndex >= 0 ? todayIndex : Math.max(0, days.length - 1));
    setHistoryDayFilter(null);
  };

  const switchActiveTab = (page: MainTabKey) => {
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const targetPath = MAIN_TAB_PATHS[page];
      if (window.location.pathname !== targetPath || window.location.href.includes('#')) {
        window.history.pushState({ tab: page }, '', targetPath);
      }
    }
  };

  const navigateToPage = (page: MainTabKey) => {
    resetToToday();
    setBankrollPeriod('month');
    switchActiveTab(page);
    scrollToTop();
  };

  const openTipstersPage = () => {
    navigateToPage('tipsters');
  };

  const handleTimelineMouseDown = (e: React.MouseEvent) => {
    if (!timelineContainerRef.current) return;
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - timelineContainerRef.current.offsetLeft;
    scrollLeftRef.current = timelineContainerRef.current.scrollLeft;
  };

  const handleTimelineMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !timelineContainerRef.current) return;
    const x = e.pageX - timelineContainerRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    if (Math.abs(walk) > 4) {
      hasDraggedRef.current = true;
    }
    timelineContainerRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleTimelineMouseUpOrLeave = () => {
    isDraggingRef.current = false;
  };

  // Load real picks and agents directly from dbStore on mount
  useEffect(() => {
    try {
      dbStore.init();
      const loadedPicks = dbStore.getPicks();
      const loadedAgents = dbStore.getAgents();
      const loadedBroadcasts = dbStore.getBroadcasts();
      setPicks(loadedPicks);
      setAgents(loadedAgents);
      setBroadcasts(loadedBroadcasts);
      setVipOpenConfig(dbStore.getVipOpenConfig());
      setSuperBankers(dbStore.getSuperBankerItems());
      setActiveSuperBanker(dbStore.getActiveSuperBanker());
      setBankrollAdjustments(dbStore.getBankrollAdjustments());
    } catch (e) {
      console.error('Error loading dbStore in VisitorView', e);
    }

    const syncDynamicStores = () => {
      setPicks(dbStore.getPicks());
      setAgents(dbStore.getAgents());
      setBroadcasts(dbStore.getBroadcasts());
      setVipOpenConfig(dbStore.getVipOpenConfig());
      setVipOpenNowTs(Date.now());
      setSuperBankers(dbStore.getSuperBankerItems());
      setActiveSuperBanker(dbStore.getActiveSuperBanker());
      setBankrollAdjustments(dbStore.getBankrollAdjustments());
      initOneSignalIfConfigured();
    };
    const handleLogosUpdated = () => {
      setLogosVersion((v) => v + 1);
    };
    const expireCheckInterval = window.setInterval(syncDynamicStores, 20000);
    window.addEventListener('focus', syncDynamicStores);
    window.addEventListener('storage', syncDynamicStores);
    window.addEventListener(DB_UPDATED_EVENT, syncDynamicStores);
    window.addEventListener('betofday:super-banker-updated', syncDynamicStores);
    window.addEventListener(LOGOS_UPDATED_EVENT, handleLogosUpdated);
    return () => {
      window.clearInterval(expireCheckInterval);
      window.removeEventListener('focus', syncDynamicStores);
      window.removeEventListener('storage', syncDynamicStores);
      window.removeEventListener(DB_UPDATED_EVENT, syncDynamicStores);
      window.removeEventListener('betofday:super-banker-updated', syncDynamicStores);
      window.removeEventListener(LOGOS_UPDATED_EVENT, handleLogosUpdated);
    };
  }, []);

  // Sync main tab with browser back/forward navigation & per-tab SEO metadata
  useEffect(() => {
    const handleTabPopState = () => {
      if (resolveFooterPageFromPath(window.location.pathname)) return;
      const matchedTab = resolveMainTabFromPath(window.location.pathname);
      if (matchedTab) {
        setActivePage(matchedTab);
      }
    };
    window.addEventListener('popstate', handleTabPopState);
    return () => window.removeEventListener('popstate', handleTabPopState);
  }, []);

  useEffect(() => {
    if (resolveFooterPageFromPath(window.location.pathname)) return;
    updateRouteSeoMeta(activePage, siteConfig.siteName);
  }, [activePage, siteConfig.siteName]);

  // Auto-expire temporary open VIP countdown in real time
  useEffect(() => {
    if (!vipOpenConfig.enabled || !vipOpenConfig.expiresAt) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setVipOpenNowTs(now);
      if (vipOpenConfig.expiresAt && new Date(vipOpenConfig.expiresAt).getTime() <= now) {
        setVipOpenConfig(dbStore.getVipOpenConfig());
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [vipOpenConfig.enabled, vipOpenConfig.expiresAt]);

  // Auto-scroll timeline to Today on initial load so past days are immediately visible & scrollable to the left
  useEffect(() => {
    if (timelineContainerRef.current) {
      const container = timelineContainerRef.current;
      setTimeout(() => {
        container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
      }, 150);
    }
  }, []);

  const currentDay = days[dayIdx] || days[days.findIndex((d) => d.isToday)] || days[0];

  const rubriqueDisplayName = rubrique === 'PUBLIC' ? 'Public' : 'VIP';
  const currentTheme = TIPSTER_THEMES[rubrique] || TIPSTER_THEMES.PUBLIC;

  // Standard sports picks (exclude image tickets "Ticket perso" from bankroll/list)
  const standardPicks = useMemo(() => {
    return picks.filter(isStandardBetPick);
  }, [picks]);

  const publicHasMultisport = useMemo(
    () =>
      standardPicks.some(
        (p) => p.isPublic === true && classifyPickSport(p) === 'Multisport'
      ),
    [standardPicks]
  );

  // Sports gérés par espace (Public : Foot, Basket, Tennis + US si au moins 1 ticket MMA/US Public existe | VIP : Foot, Basket, Tennis, US)
  const availableSports = useMemo<MainSportCategory[]>(
    () =>
      rubrique === 'PUBLIC' && !publicHasMultisport
        ? PUBLIC_MANAGED_SPORTS
        : ALL_MANAGED_SPORTS,
    [rubrique, publicHasMultisport]
  );

  // Auto-scroll timeline: Centre la carte du jour actif (ou affiche jusqu'à aujourd'hui si aucun jour n'est sélectionné)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (timelineContainerRef.current) {
        const container = timelineContainerRef.current;
        const activeCard = container.querySelector('[data-active="true"]') as HTMLElement | null;
        if (activeCard) {
          if (container.scrollWidth > container.clientWidth) {
            const scrollTarget = activeCard.offsetLeft - (container.clientWidth / 2) + (activeCard.clientWidth / 2);
            container.scrollTo({ left: Math.max(0, scrollTarget), behavior: 'smooth' });
          }
        } else if (container.scrollWidth > container.clientWidth) {
          container.scrollTo({ left: container.scrollWidth, behavior: 'auto' });
        }
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [dayIdx, activePage, historyDayFilter, rubrique, sport]);

  // Compteurs des paris en attente du jour par espace et par sport (affichés sur l'accueil)
  const dayCountsBySpace = useMemo(() => {
    const emptyCounts = (): Record<MainSportCategory, number> => ({
      Foot: 0,
      Basket: 0,
      Tennis: 0,
      Multisport: 0,
    });
    const pub = emptyCounts();
    const vip = emptyCounts();
    for (const p of standardPicks) {
      if (getPickDateStr(p) !== currentDay.isoDate) continue;
      if (isPickSettled(p.status)) continue;
      const sCat = classifyPickSport(p);
      if (p.isPublic === true) {
        pub[sCat] += 1;
      } else {
        vip[sCat] += 1;
      }
    }
    return { PUBLIC: pub, VIP: vip };
  }, [standardPicks, currentDay.isoDate]);

  // Real tickets for the currently selected day, space and sport (strictly chronological by kickoff hour)
  const dayTickets = useMemo(() => {
    return standardPicks
      .filter((p) => {
        const pDate = getPickDateStr(p);
        if (pDate !== currentDay.isoDate) return false;
        if (!matchRubrique(p, rubrique)) return false;
        const pSport = classifyPickSport(p);
        if (sport !== 'All' && pSport !== sport) return false;
        return true;
      })
      .slice()
      .sort(comparePicksChronologicalAsc);
  }, [standardPicks, currentDay, rubrique, sport]);

  // Picks filtered by active sport (for HistoryPage)
  const sportFilteredStandardPicks = useMemo(() => {
    if (sport === 'All') return standardPicks;
    return standardPicks.filter((p) => classifyPickSport(p) === sport);
  }, [standardPicks, sport]);

  const currentMonthKey = useMemo(() => currentDay.isoDate.slice(0, 7), [currentDay.isoDate]);

  const currentMonthShortLabel = useMemo(() => {
    const raw = currentDay.date.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [currentDay.date]);

  const currentMonthFullLabel = useMemo(() => {
    const raw = currentDay.date.toLocaleDateString('fr-FR', { month: 'long' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [currentDay.date]);

  // Capital de départ unique de l'espace (8 000 € gérant tous les sports sans division)
  const initialCapital = useMemo(() => {
    const config = INITIAL_BANKROLLS[rubrique] || INITIAL_BANKROLLS.PUBLIC;
    return config.total;
  }, [rubrique]);

  // Résumé des mois archivés (dont les listes de matchs ont été purgées le 5 du mois M+2)
  const archivedGlobalSummary = useMemo(() => {
    const liveSettledMonths = new Set<string>();
    for (const p of standardPicks) {
      const pDate = getPickDateStr(p);
      if (!pDate || (!currentDay.isToday && pDate > currentDay.isoDate)) continue;
      if (!matchRubrique(p, rubrique)) continue;
      if (!isPickSettled(p.status)) continue;
      liveSettledMonths.add(pDate.slice(0, 7));
    }
    const store = loadSeasonArchives();
    return summarizeArchivedMonths(
      store,
      rubrique,
      liveSettledMonths,
      currentDay.isToday ? undefined : currentMonthKey
    );
  }, [standardPicks, currentDay.isToday, currentDay.isoDate, rubrique, currentMonthKey]);

  // Solde réel cumulé de l'espace (Base 8 000 € + tous les gains depuis le début, live + archives)
  const globalSpaceBankroll = useMemo(() => {
    const spaceSettled = standardPicks.filter((p) => {
      const pDate = getPickDateStr(p);
      if (!pDate || (!currentDay.isToday && pDate > currentDay.isoDate)) return false;
      if (!matchRubrique(p, rubrique)) return false;
      return isPickSettled(p.status);
    });
    const liveProfit = spaceSettled.reduce((acc, p) => acc + getPickProfit(p), 0);
    const allTimeProfit = roundEuroCents(liveProfit + archivedGlobalSummary.profit);
    const spaceAdjustment = rubrique === 'VIP' ? bankrollAdjustments.VIP : bankrollAdjustments.PUBLIC;
    return {
      bankroll: roundEuroCents(initialCapital + spaceAdjustment + allTimeProfit),
      profit: allTimeProfit,
    };
  }, [
    standardPicks,
    currentDay.isToday,
    currentDay.isoDate,
    rubrique,
    initialCapital,
    archivedGlobalSummary.profit,
    bankrollAdjustments,
  ]);

  // Filtered picks up to the selected day (mois en cours ou global tout le temps) for KPI stats
  const stats = useMemo(() => {
    const relevantPicks = standardPicks.filter((p) => {
      const pDate = getPickDateStr(p);
      if (!pDate || (!currentDay.isToday && pDate > currentDay.isoDate)) return false;
      if (bankrollPeriod === 'month' && pDate.slice(0, 7) !== currentMonthKey) return false;
      if (!matchRubrique(p, rubrique)) return false;
      const pSport = classifyPickSport(p);
      if (sport !== 'All' && pSport !== sport) return false;
      return true;
    });

    const settledPicks = relevantPicks.filter((p) => isPickSettled(p.status));
    const wlPicks = settledPicks.filter((p) => isPickWon(p.status) || isPickLost(p.status));
    let totalProfit = settledPicks.reduce((acc, p) => acc + getPickProfit(p), 0);
    let totalMises = wlPicks.reduce((acc, p) => acc + p.stakeUnits, 0);
    let wins = wlPicks.filter((p) => isPickWon(p.status)).length;
    let losses = wlPicks.filter((p) => isPickLost(p.status)).length;
    let totalCount = settledPicks.length;

    if (bankrollPeriod === 'global') {
      if (sport === 'All') {
        totalProfit += archivedGlobalSummary.profit;
        totalMises += archivedGlobalSummary.wlMises;
        wins += archivedGlobalSummary.wins;
        losses += archivedGlobalSummary.losses;
        totalCount += archivedGlobalSummary.totalSettled;
      } else {
        const archSp = archivedGlobalSummary.byMainSport[sport];
        totalProfit += archSp.profit;
        totalMises += archSp.wlMises || 0;
        wins += archSp.wins;
        losses += archSp.losses;
        totalCount += archSp.count;
      }
    }

    totalProfit = roundEuroCents(totalProfit);
    totalMises = roundEuroCents(totalMises);
    const roi = totalMises > 0 ? (totalProfit / totalMises) * 100 : 0;
    const winrate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
    const profitPerDay = Math.round(totalProfit / Math.max(1, dayIdx + 1));

    return {
      profit: totalProfit,
      mises: totalMises,
      wins,
      losses,
      roi,
      winrate,
      profitPerDay,
      bankroll: globalSpaceBankroll.bankroll,
      total: totalCount,
    };
  }, [
    standardPicks,
    currentDay.isToday,
    currentDay.isoDate,
    bankrollPeriod,
    currentMonthKey,
    rubrique,
    sport,
    dayIdx,
    globalSpaceBankroll.bankroll,
    archivedGlobalSummary,
  ]);

  // Breakdown per sport for PROFIT PAR SPORT (respecte le mode Mois ou Global)
  const perSport = useMemo(() => {
    return availableSports.map((s) => {
      const sportPicks = standardPicks.filter((p) => {
        const pDate = getPickDateStr(p);
        if (!pDate || (!currentDay.isToday && pDate > currentDay.isoDate)) return false;
        if (bankrollPeriod === 'month' && pDate.slice(0, 7) !== currentMonthKey) return false;
        if (!matchRubrique(p, rubrique)) return false;
        return classifyPickSport(p) === s;
      });

      const settled = sportPicks.filter((p) => isPickSettled(p.status));
      const wlSettled = settled.filter((p) => isPickWon(p.status) || isPickLost(p.status));
      const liveProfit = settled.reduce((acc, p) => acc + getPickProfit(p), 0);
      const archSport = archivedGlobalSummary.byMainSport[s];
      const profit = roundEuroCents(
        bankrollPeriod === 'global' ? liveProfit + archSport.profit : liveProfit
      );
      const mises = roundEuroCents(
        wlSettled.reduce((acc, p) => acc + p.stakeUnits, 0) +
          (bankrollPeriod === 'global' ? archSport.wlMises || 0 : 0)
      );
      const roi = mises > 0 ? (profit / mises) * 100 : 0;

      // Count & pending count for selected day
      const daySportPicks = standardPicks.filter((p) => {
        const pDate = getPickDateStr(p);
        return (
          pDate === currentDay.isoDate &&
          matchRubrique(p, rubrique) &&
          classifyPickSport(p) === s
        );
      });
      const todayCount = daySportPicks.length;
      const pendingToday = daySportPicks.filter((p) => !isPickSettled(p.status)).length;

      return {
        sport: s,
        profit,
        mises,
        roi,
        total: todayCount,
        pendingToday,
      };
    });
  }, [
    standardPicks,
    currentDay.isToday,
    currentDay.isoDate,
    bankrollPeriod,
    currentMonthKey,
    rubrique,
    availableSports,
    archivedGlobalSummary,
  ]);

  // 15 days dynamic timeline data based on selected rubrique and sport
  const timeline = useMemo(() => {
    return days.map((d) => {
      const dayMatches = standardPicks.filter((p) => {
        const pDate = getPickDateStr(p);
        if (pDate !== d.isoDate) return false;
        if (!matchRubrique(p, rubrique)) return false;
        if (sport !== 'All' && classifyPickSport(p) !== sport) return false;
        return true;
      });

      const settled = dayMatches.filter((p) => isPickSettled(p.status));
      const profit = roundEuroCents(settled.reduce((acc, p) => acc + getPickProfit(p), 0));
      return {
        day: d,
        count: dayMatches.length,
        profit,
      };
    });
  }, [days, standardPicks, rubrique, sport]);

  const [lastSeenGlobalNewsTs, setLastSeenGlobalNewsTs] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('botd_news_last_seen_GLOBAL');
      const parsed = raw ? Number(raw) : 0;
      return Number.isFinite(parsed) ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const latestGlobalNewsTs = useMemo(() => {
    let maxTs = 0;
    for (const b of broadcasts) {
      const t = new Date(b.dateTime).getTime();
      if (!isNaN(t) && t > maxTs) maxTs = t;
    }
    for (const p of picks) {
      if (isStandardBetPick(p)) continue;
      const t = new Date(p.dateTime).getTime();
      if (!isNaN(t) && t > maxTs) maxTs = t;
    }
    return maxTs;
  }, [broadcasts, picks]);

  const hasUnreadGlobalNews = activePage !== 'news' && latestGlobalNewsTs > lastSeenGlobalNewsTs;

  useEffect(() => {
    if (activePage === 'news' && latestGlobalNewsTs > lastSeenGlobalNewsTs) {
      const nextTs = Math.max(Date.now(), latestGlobalNewsTs);
      setLastSeenGlobalNewsTs(nextTs);
      try {
        localStorage.setItem('botd_news_last_seen_GLOBAL', String(nextTs));
      } catch {
        // Ignore storage errors
      }
    }
  }, [activePage, latestGlobalNewsTs, lastSeenGlobalNewsTs]);

  // Cote moyenne des tickets terminés pour la rubrique, le sport et la période sélectionnés
  const avgOdds = useMemo(() => {
    const relevant = standardPicks.filter((p) => {
      const pDate = getPickDateStr(p);
      if (!pDate || (!currentDay.isToday && pDate > currentDay.isoDate)) return false;
      if (bankrollPeriod === 'month' && pDate.slice(0, 7) !== currentMonthKey) return false;
      if (!matchRubrique(p, rubrique)) return false;
      const pSport = classifyPickSport(p);
      if (sport !== 'All' && pSport !== sport) return false;
      return isPickSettled(p.status) && p.odds && p.odds > 1;
    });
    let totalOdds = relevant.reduce((acc, p) => acc + (p.odds || 1), 0);
    let oddsCount = relevant.length;
    if (bankrollPeriod === 'global') {
      if (sport === 'All') {
        totalOdds += archivedGlobalSummary.oddsSum;
        oddsCount += archivedGlobalSummary.oddsCount;
      } else {
        const archSp = archivedGlobalSummary.byMainSport[sport];
        totalOdds += archSp.oddsSum || 0;
        oddsCount += archSp.oddsCount || 0;
      }
    }
    if (oddsCount === 0) return '—';
    return (totalOdds / oddsCount).toFixed(2);
  }, [
    standardPicks,
    currentDay.isToday,
    currentDay.isoDate,
    bankrollPeriod,
    currentMonthKey,
    rubrique,
    sport,
    archivedGlobalSummary,
  ]);

  const activePeriodShortTag = bankrollPeriod === 'month' ? currentMonthShortLabel.toUpperCase() : 'GLOBAL';
  const activeSportTag = sport !== 'All' ? getMainSportLabel(sport).toUpperCase() : null;

  const renderHomePcBankroll = () => (
    <div className="w-full rounded-[16px] bg-[#1d1d21] border border-[#27272c] shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.04)] p-1.5">
      <div className="w-full grid grid-cols-[1.15fr_1.15fr_2.4fr_1.15fr_1.05fr] gap-2 items-stretch">
        {/* 1. BANKROLL GLOBALE DE L'ESPACE (Base unique 8 000 € tous sports) */}
        <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 flex flex-col justify-center min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 mono text-[9.5px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
              <span
                className="shrink-0 w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: currentTheme.color }}
              />
              <span className="truncate inline-flex items-center gap-1.5">
                <span>BANKROLL</span>
                {rubrique === 'VIP' ? (
                  <VipBadgeIcon size="xs" borderless />
                ) : (
                  <span className="text-white font-black">PUBLIC</span>
                )}
              </span>
            </span>
            <span
              title="Solde réel cumulé depuis le départ (base 8 000 €, tous sports confondus)"
              className="mono text-[8.5px] xl:text-[9px] font-extrabold text-white uppercase shrink-0"
            >
              GLOBAL
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5 mt-0.5 min-w-0">
            <span
              className={`text-[15.5px] xl:text-[18px] font-black mono leading-tight tracking-tight whitespace-nowrap tabular-nums truncate ${
                globalSpaceBankroll.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {globalSpaceBankroll.bankroll.toLocaleString('fr-FR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              €
            </span>
          </div>
        </div>

      {/* 2. PROFIT (selon sport & période sélectionnés) */}
      <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 flex flex-col justify-center min-w-0">
        <div className="flex items-center justify-start gap-1.5 min-w-0">
          <span className="mono text-[9.5px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
            {activeSportTag ? `PROFIT ${activeSportTag}` : 'PROFIT'}
          </span>
          <span
            style={{ color: currentTheme.color }}
            className="mono text-[8.5px] xl:text-[9px] font-extrabold uppercase shrink-0"
          >
            {activePeriodShortTag}
          </span>
        </div>
        <span
          className={`text-[15.5px] xl:text-[18px] font-black mt-0.5 mono leading-tight tracking-tight whitespace-nowrap tabular-nums ${
            stats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {stats.profit >= 0 ? '+' : ''}
          {stats.profit.toLocaleString('fr-FR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}{' '}
          €
        </span>
      </div>

      {/* 3. PROFIT PAR SPORT + SWITCH MOIS / GLOBAL */}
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
                  style={
                    active
                      ? { backgroundColor: currentTheme.color, color: '#111827' }
                      : undefined
                  }
                  className={`px-1.5 py-[1px] rounded-[4px] mono text-[9px] xl:text-[9.5px] font-extrabold transition cursor-pointer select-none whitespace-nowrap ${
                    active ? '' : 'text-[#b8c4d4] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <div
          className={`grid gap-1 xl:gap-1.5 min-w-0 ${
            rubrique === 'PUBLIC' ? 'grid-cols-3' : 'grid-cols-[1fr_1fr_1fr_1.15fr]'
          }`}
        >
          {perSport.map((p) => {
            const isSelected = sport === p.sport;
            const sLabel = getMainSportLabel(p.sport);
            return (
              <button
                key={p.sport}
                type="button"
                onClick={() => {
                  resetToToday();
                  setSport((curr) => (curr === p.sport ? 'All' : p.sport));
                }}
                className={`px-1 xl:px-1.5 py-1 rounded-lg text-[9.5px] xl:text-[11px] font-bold mono border transition-all cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap tabular-nums min-w-0 overflow-hidden ${
                  isSelected
                    ? currentTheme.activePillClass
                    : 'bg-[#09090b] text-[#b8c4d4] border-[#27272c] hover:text-white hover:border-[#404048]'
                }`}
                title={`${sLabel} (${bankrollPeriod === 'month' ? currentMonthFullLabel : 'Global'}) • ${formatCompactExactEuro(p.profit, true)}€`}
              >
                {p.sport === 'Foot' ? (
                  <span className="text-[10px] xl:text-[11.5px] leading-none shrink-0">⚽️</span>
                ) : p.sport === 'Basket' ? (
                  <span className="text-[10px] xl:text-[11.5px] leading-none shrink-0">🏀</span>
                ) : p.sport === 'Tennis' ? (
                  <span className="text-[10px] xl:text-[11.5px] leading-none shrink-0">🎾</span>
                ) : (
                  <UsSportIcon size="xs" title="Sport US" />
                )}
                <span
                  className={`truncate ${
                    isSelected ? 'font-black' : p.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatCompactExactEuro(p.profit, true)}€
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
            {stats.winrate}%
          </span>
        </div>
        <div className="flex flex-col justify-center min-w-0 border-l border-[#27272c] pl-2">
          <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
            RENDEMENT
          </span>
          <span className="text-[15px] xl:text-[18px] font-black mt-0.5 text-[#fbbf24] mono leading-tight whitespace-nowrap tabular-nums">
            {stats.roi >= 0 ? '+' : ''}
            {stats.roi.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* 5. PARIS & COTE MOY. */}
      <div className="rounded-xl bg-[#151518] border border-[#27272c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] px-2.5 xl:px-3 py-2 grid grid-cols-2 gap-2 items-center min-w-0">
        <div className="flex flex-col justify-center min-w-0">
          <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
            PARIS
          </span>
          <span className="text-[15px] xl:text-[18px] font-black text-white mt-0.5 mono leading-tight whitespace-nowrap tabular-nums">
            {stats.total.toLocaleString('fr-FR')}
          </span>
        </div>
        <div className="flex flex-col justify-center min-w-0 border-l border-[#27272c] pl-2">
          <span className="mono text-[9px] xl:text-[10px] font-bold text-[#b8c4d4] uppercase tracking-wider truncate">
            COTE MOY.
          </span>
          <span className="text-[15px] xl:text-[18px] font-black text-white mt-0.5 mono leading-tight whitespace-nowrap tabular-nums">
            {avgOdds}
          </span>
        </div>
      </div>
    </div>
  </div>
  );

  const renderTabletSlimBankroll = () => (
    <div
      style={{ borderColor: `${currentTheme.color}55` }}
      className="w-full rounded-[14px] bg-[#1d1d21] border shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] p-2 space-y-1.5"
    >
      {/* Ligne 1 : BANKROLL PUBLIC / VIP (identique au bloc compact Historique mobile, sans flèche retour sur Accueil) */}
      <div className="flex items-center justify-between gap-1.5 flex-nowrap overflow-hidden px-0.5 min-h-[22px]">
        <span
          style={{ color: currentTheme.color }}
          className="mono text-[9.5px] font-black tracking-wide uppercase whitespace-nowrap inline-flex items-center gap-1"
        >
          <span>BANKROLL</span>
          {rubrique === 'VIP' ? <VipBadgeIcon size="xs" /> : <span>PUBLIC</span>}
        </span>
      </div>

      {/* Ligne 2 : GLOBAL | PROFIT · MOIS | RÉUSSITE + RENDEMENT ensemble (exactement comme Historique affichage tel) */}
      <div className="grid grid-cols-[0.86fr_0.96fr_1.42fr] gap-1">
        <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0">
          <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
            GLOBAL
          </span>
          <span className="block text-[11.5px] font-black text-white mt-0.5 mono whitespace-nowrap tabular-nums leading-tight">
            {globalSpaceBankroll.bankroll.toLocaleString('fr-FR', {
              minimumFractionDigits: Number.isInteger(globalSpaceBankroll.bankroll) ? 0 : 2,
              maximumFractionDigits: 2,
            })}€
          </span>
        </div>

        <button
          type="button"
          onClick={() => setBankrollPeriod((prev) => (prev === 'month' ? 'global' : 'month'))}
          title="Basculer entre le mois en cours et Global"
          className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0 cursor-pointer hover:border-[#404048] transition"
        >
          <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
            PROFIT · {activePeriodShortTag}
          </span>
          <span
            className={`block text-[11.5px] font-black mt-0.5 mono whitespace-nowrap tabular-nums leading-tight ${
              stats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {stats.profit >= 0 ? '+' : ''}
            {stats.profit.toLocaleString('fr-FR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}€
          </span>
        </button>

        <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1.5 py-1 flex items-center justify-around gap-1 min-w-0">
          <div className="text-center min-w-0">
            <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
              RÉUSSITE
            </span>
            <span className="block text-[11.5px] font-black text-white mt-0.5 mono whitespace-nowrap tabular-nums leading-tight">
              {stats.winrate}%
            </span>
          </div>
          <span className="w-px h-5 bg-[#27272c] shrink-0" aria-hidden="true" />
          <div className="text-center min-w-0">
            <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
              RENDEMENT
            </span>
            <span className="block text-[11.5px] font-black mt-0.5 text-[#fbbf24] mono whitespace-nowrap tabular-nums leading-tight">
              {stats.roi >= 0 ? '+' : ''}
              {stats.roi.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMobileHistoryBankroll = () => (
    <div
      style={{ borderColor: `${currentTheme.color}55` }}
      className="w-full rounded-[14px] bg-[#1d1d21] border shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] p-2 space-y-1.5"
    >
      {/* Ligne 1 : FLÈCHE RETOUR EN GRAS + BANKROLL PUBLIC / VIP (identique Mobile & Tablette) */}
      <div className="flex items-center justify-between gap-1.5 flex-nowrap overflow-hidden px-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => navigateToPage('home')}
            title="Retour à l'accueil"
            aria-label="Retour à l'accueil"
            className="w-[24px] h-[24px] rounded-md bg-[#151518] hover:bg-[#404048] border border-[#404048] text-white inline-flex items-center justify-center shrink-0 transition cursor-pointer shadow-sm"
          >
            <ArrowLeft size={14} strokeWidth={3} />
          </button>
          <span
            style={{ color: currentTheme.color }}
            className="mono text-[9px] sm:text-[9.5px] font-black tracking-wide uppercase whitespace-nowrap inline-flex items-center gap-1"
          >
            <span>BANKROLL</span>
            {rubrique === 'VIP' ? <VipBadgeIcon size="xs" /> : <span>PUBLIC</span>}
          </span>
        </div>
      </div>

      {/* Ligne 2 (Mobile & Tablette < 1024px) : GLOBAL | PROFIT · MOIS | RÉUSSITE + RENDEMENT ensemble */}
      <div className="grid grid-cols-[0.86fr_0.96fr_1.42fr] gap-1">
        <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0">
          <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
            GLOBAL
          </span>
          <span className="block text-[10.5px] sm:text-[11.5px] font-black text-white mt-0.5 mono whitespace-nowrap tabular-nums leading-tight">
            {globalSpaceBankroll.bankroll.toLocaleString('fr-FR', {
              minimumFractionDigits: Number.isInteger(globalSpaceBankroll.bankroll) ? 0 : 2,
              maximumFractionDigits: 2,
            })}€
          </span>
        </div>

        <button
          type="button"
          onClick={() => setBankrollPeriod((prev) => (prev === 'month' ? 'global' : 'month'))}
          title="Basculer entre le mois en cours et Global"
          className="rounded-lg bg-[#151518] border border-[#27272c] px-1 py-1 text-center min-w-0 cursor-pointer hover:border-[#404048] transition"
        >
          <span className="block text-[8px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none truncate">
            PROFIT · {activePeriodShortTag}
          </span>
          <span
            className={`block text-[10.5px] sm:text-[11.5px] font-black mt-0.5 mono whitespace-nowrap tabular-nums leading-tight ${
              stats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {stats.profit >= 0 ? '+' : ''}
            {stats.profit.toLocaleString('fr-FR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}€
          </span>
        </button>

        <div className="rounded-lg bg-[#151518] border border-[#27272c] px-1.5 py-1 flex items-center justify-around gap-1 min-w-0">
          <div className="text-center min-w-0">
            <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
              RÉUSSITE
            </span>
            <span className="block text-[10.5px] sm:text-[11.5px] font-black text-white mt-0.5 mono whitespace-nowrap tabular-nums leading-tight">
              {stats.winrate}%
            </span>
          </div>
          <span className="w-px h-5 bg-[#27272c] shrink-0" aria-hidden="true" />
          <div className="text-center min-w-0">
            <span className="block text-[7.5px] font-bold text-[#b8c4d4] uppercase tracking-wider leading-none">
              RENDEMENT
            </span>
            <span className="block text-[10.5px] sm:text-[11.5px] font-black mt-0.5 text-[#fbbf24] mono whitespace-nowrap tabular-nums leading-tight">
              {stats.roi >= 0 ? '+' : ''}
              {stats.roi.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTimelineBar = (opts?: {
    onSelectDay?: (day: TimelineDay) => void;
    homeCompactLg?: boolean;
    activeIsoDate?: string | null;
    disableTodayRing?: boolean;
  }) => {
    return (
      <div
        className={`w-full md:border-t md:border-[#1d1d21] pt-0.5 md:pt-2 relative ${
          opts?.homeCompactLg ? 'lg:border-t-0 lg:pt-0' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Bouton flèche gauche : vers le passé */}
          <button
            type="button"
            onClick={() => {
              if (timelineContainerRef.current) {
                timelineContainerRef.current.scrollBy({ left: -240, behavior: 'smooth' });
              }
            }}
            className="hidden sm:flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#1d1d21] border border-[#313137] text-zinc-300 hover:text-white hover:bg-[#ffcc4d] hover:text-black hover:border-[#ffcc4d] transition shrink-0 cursor-pointer shadow-md select-none text-xs"
            title="Défiler vers les jours passés (◀)"
          >
            ◀
          </button>

          {/* Conteneur défilable par touch, drag souris ou roulette */}
          <div
            ref={timelineContainerRef}
            onMouseDown={handleTimelineMouseDown}
            onMouseMove={handleTimelineMouseMove}
            onMouseUp={handleTimelineMouseUpOrLeave}
            onMouseLeave={handleTimelineMouseUpOrLeave}
            onWheel={(e) => {
              if (timelineContainerRef.current) {
                if (Math.abs(e.deltaY) > 0) {
                  timelineContainerRef.current.scrollLeft += e.deltaY;
                }
              }
            }}
            className="flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 w-full cursor-grab active:cursor-grabbing select-none overscroll-x-contain"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {timeline.map(({ day, count, profit }) => {
              const active =
                opts?.activeIsoDate !== undefined
                  ? day.isoDate === opts.activeIsoDate
                  : day.idx === dayIdx;
              const isToday = day.isToday && !opts?.disableTodayRing;
              const isPublicTheme = rubrique === 'PUBLIC';

              return (
                <div
                  key={day.idx}
                  data-active={active ? 'true' : 'false'}
                  onClick={() => {
                    if (hasDraggedRef.current) {
                      hasDraggedRef.current = false;
                      return;
                    }
                    if (opts?.onSelectDay) {
                      opts.onSelectDay(day);
                    } else {
                      setDayIdx(day.idx);
                    }
                  }}
                  className={`shrink-0 w-[68px] min-w-[68px] md:w-[82px] md:min-w-[82px] md:max-w-[82px] h-[44px] md:h-auto rounded-[10px] md:rounded-xl border px-1 py-1 md:p-2.5 flex flex-col items-center justify-center md:block text-center cursor-pointer transition-all duration-150 select-none ${
                    active
                      ? isPublicTheme
                        ? 'bg-white border-white text-[#111827] shadow-[0_0_16px_rgba(255,255,255,0.28)] scale-[1.02]'
                        : 'bg-[#ffcc4d] border-[#ffcc4d] text-[#111827] shadow-[0_0_16px_rgba(255,204,77,0.35)] scale-[1.02]'
                      : isToday
                      ? isPublicTheme
                        ? 'bg-[#0e0e11] md:bg-[#1d1d21] border-white/75 text-white shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                        : 'bg-[#0e0e11] md:bg-[#1d1d21] border-[#ffcc4d]/60 text-[#ffcc4d] shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                      : 'bg-[#0e0e11] md:bg-[#1d1d21] border-[#1d1d21] md:border-[#313137] text-white hover:border-[#404048] shadow-[0_2px_8px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.05)]'
                  }`}
                >
                  <p
                    className={`hidden md:inline-flex mono text-[9px] leading-none px-1.5 py-0.5 rounded-full border font-bold ${
                      active
                        ? isPublicTheme
                          ? 'bg-[#151518] text-white border-[#27272c]'
                          : 'bg-black text-[#ffcc4d] border-black'
                        : 'bg-[#151518] border-[#27272c] text-[#9aa7bd]'
                    }`}
                  >
                    {day.dayLabel}
                  </p>
                  <p className="md:hidden font-extrabold text-[14px] leading-none tabular-nums">
                    {day.dayNum}/{String(day.date.getMonth() + 1).padStart(2, '0')}
                  </p>
                  <div className="hidden md:block">
                    {opts?.homeCompactLg ? (
                      <>
                        <p className="lg:hidden font-bold text-[16px] mt-1.5 leading-none">
                          {day.dayNum}
                        </p>
                        <p
                          className={`lg:hidden mono text-[10px] mt-0.5 ${
                            active ? 'text-black/80 font-bold' : 'opacity-70'
                          }`}
                        >
                          {day.monthLabel}
                        </p>
                        <p className="hidden lg:block font-extrabold text-[13px] mt-1.5 leading-none tabular-nums">
                          {day.dayNum}/{String(day.date.getMonth() + 1).padStart(2, '0')}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-[16px] mt-1.5 leading-none">
                          {day.dayNum}
                        </p>
                        <p
                          className={`mono text-[10px] mt-0.5 ${
                            active ? 'text-black/80 font-bold' : 'opacity-70'
                          }`}
                        >
                          {day.monthLabel}
                        </p>
                      </>
                    )}
                  </div>
                  <div
                    className={`hidden md:block mt-2 mono text-[11px] rounded-full px-1.5 py-0.2 ${
                      active ? 'bg-black text-white font-bold' : 'bg-[#151518] text-[#9aa7bd]'
                    }`}
                  >
                    {count} bet{count !== 1 ? 's' : ''}
                  </div>
                  <p
                    className={`mono text-[10.5px] sm:text-[11px] mt-[2px] md:mt-1 font-bold leading-none md:leading-normal tabular-nums ${
                      active
                        ? 'text-[#111827] font-black'
                        : profit > 0
                        ? 'text-[#34d399]'
                        : profit < 0
                        ? 'text-[#f87171]'
                        : 'text-[#9aa7bd]'
                    }`}
                  >
                    {formatCompactExactEuro(profit, false)}€
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bouton flèche droite : vers aujourd'hui */}
          <button
            type="button"
            onClick={() => {
              if (timelineContainerRef.current) {
                timelineContainerRef.current.scrollBy({ left: 240, behavior: 'smooth' });
              }
            }}
            className="hidden sm:flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#1d1d21] border border-[#313137] text-zinc-300 hover:text-white hover:bg-[#ffcc4d] hover:text-black hover:border-[#ffcc4d] transition shrink-0 cursor-pointer shadow-md select-none text-xs"
            title="Défiler vers aujourd'hui (▶)"
          >
            ▶
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#09090b] text-white flex flex-col selection:bg-[#ffcc4d] selection:text-black font-sans">
      {/* 1. TOP STICKY HEADER */}
      <header className="sticky top-0 h-[44px] md:h-[54px] lg:h-[64px] shrink-0 border-b border-[#1d1d21] bg-[#09090b]/95 backdrop-blur-xl z-30 px-2.5 sm:px-4 md:px-6 lg:px-8">
        <div className="mx-auto max-w-[1400px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8 h-full">
          {/* Logo Brand + Alerte Ticket VIP (Téléphone uniquement, après le titre BET OF THE DAY) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => navigateToPage('home')}
              className={`inline-flex items-center justify-center overflow-hidden shrink-0 cursor-pointer select-none ${
                isBankerAlertBlinking
                  ? 'w-[126px] h-[26px] sm:w-[152px] sm:h-[30px] md:w-[184px] md:h-[36px]'
                  : 'w-[152px] h-[30px] sm:w-[184px] sm:h-[36px]'
              }`}
              aria-label={siteConfig.siteName}
            >
              <span className="sr-only">{siteConfig.siteName}</span>
              <img
                src={siteConfig.badges.headerLogo}
                alt={siteConfig.siteName}
                draggable={false}
                className={`max-w-none shrink-0 object-contain ${
                  isBankerAlertBlinking
                    ? 'w-[164px] h-[25px] sm:w-[200px] sm:h-[30px] md:w-[240px] md:h-[36px]'
                    : 'w-[200px] h-[30px] sm:w-[240px] sm:h-[36px]'
                }`}
              />
            </button>
            {isBankerAlertBlinking && (
              <span className="md:hidden inline-flex items-center shrink-0">
                <TicketVipAlertBadge
                  active={activePage === 'banker'}
                  onClick={() => navigateToPage('banker')}
                />
              </span>
            )}
          </div>

          {/* Top Bar Center Nav Links (PC >= 1024px) */}
          <nav className="hidden lg:flex items-center gap-7">
            <button
              type="button"
              onClick={() => navigateToPage('home')}
              className={`group py-0.5 whitespace-nowrap shrink-0 transition cursor-pointer border-b-2 ${
                activePage === 'home'
                  ? 'border-[#ffcc4d]'
                  : 'border-transparent'
              }`}
            >
              <PcHeaderNavLabel
                src="/assets/aistudio/header-pronostics-200x48_35e4027b.svg"
                label="Pronostics"
                active={activePage === 'home'}
                widthClass="w-[84px]"
              />
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('news')}
              className={`group py-0.5 whitespace-nowrap shrink-0 transition cursor-pointer border-b-2 inline-flex items-center gap-1 ${
                activePage === 'news'
                  ? 'border-[#ffcc4d]'
                  : 'border-transparent'
              }`}
            >
              <PcHeaderNavLabel
                src="/assets/aistudio/header-actualites-200x48_b0252732.svg"
                label="Actualités"
                active={activePage === 'news'}
                widthClass="w-[78px]"
              />
              {hasUnreadGlobalNews && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffcc4d] shrink-0" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={openTipstersPage}
              className={`group py-0.5 whitespace-nowrap shrink-0 transition cursor-pointer border-b-2 ${
                activePage === 'tipsters'
                  ? 'border-[#ffcc4d]'
                  : 'border-transparent'
              }`}
            >
              <PcHeaderNavLabel
                src="/assets/aistudio/header-stats-200x48_17f1ba8a.svg"
                label="Stats"
                active={activePage === 'tipsters'}
                widthClass="w-[42px]"
              />
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('history')}
              className={`group py-0.5 whitespace-nowrap shrink-0 transition cursor-pointer border-b-2 ${
                activePage === 'history'
                  ? 'border-[#ffcc4d]'
                  : 'border-transparent'
              }`}
            >
              <PcHeaderNavLabel
                src="/assets/aistudio/header-historique-200x48_2c3cd78b.svg"
                label="Historique"
                active={activePage === 'history'}
                widthClass="w-[80px]"
              />
            </button>
          </nav>

          {/* Right badges & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {sessionUser ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="mono text-[11px] font-bold text-white whitespace-nowrap hidden md:inline">
                  {sessionUser.email?.toLowerCase() === 'mfktim@gmail.com' ? 'Boss' : sessionUser.firstName} 👋
                </span>
                {sessionUser.email?.toLowerCase() === 'mfktim@gmail.com' && onOpenAdmin ? (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="mono text-[10.5px] sm:text-[11px] font-black px-2.5 sm:px-3 py-1 rounded-full bg-[#ffcc4d] text-black hover:bg-[#ffd86a] transition cursor-pointer shadow-[0_0_10px_rgba(255,204,77,0.3)] flex items-center gap-1 whitespace-nowrap"
                    title="Accès Panel Admin"
                  >
                    👑 Admin
                  </button>
                ) : isPersonalVip ? (
                  <span
                    className="mono text-[10px] sm:text-[11px] font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[#fbbf24]/15 border border-[#fbbf24]/55 text-[#fbbf24] whitespace-nowrap inline-flex items-center gap-1 shadow-[0_0_10px_rgba(251,191,36,0.18)]"
                    title="Compte VIP actif"
                  >
                    ⭐ Membre VIP
                  </span>
                ) : (
                  <>
                    <span
                      className="mono text-[9.5px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[#151518] border border-[#313137] text-[#e2e8f0] whitespace-nowrap inline-flex items-center"
                      title="Compte membre connecté"
                    >
                      Membre
                    </span>
                    <button
                      type="button"
                      onClick={onOpenRegister}
                      className="mono text-[9.5px] sm:text-[11px] font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[#ffcc4d] hover:bg-[#ffd86a] text-black transition cursor-pointer shadow-[0_0_10px_rgba(255,204,77,0.28)] whitespace-nowrap"
                      aria-label="Demander l'accès VIP"
                      title="Demander l'accès VIP"
                    >
                      <span className="sm:hidden">Accès VIP</span>
                      <span className="hidden sm:inline">Demander VIP</span>
                    </button>
                  </>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="mono text-[10px] sm:text-[11px] font-bold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-[#1d1d21] hover:bg-[#26262b] text-zinc-300 hover:text-white border border-[#313137] transition cursor-pointer whitespace-nowrap"
                  >
                    Sortir
                  </button>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="mono text-[10.5px] sm:text-[11px] font-bold px-2.5 sm:px-3 py-1 rounded-full bg-transparent hover:bg-white/5 border border-[#313137] text-zinc-300 hover:text-white transition cursor-pointer whitespace-nowrap"
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex w-[46px] sm:w-[54px] h-[24px] sm:h-[26px] rounded-full bg-black border border-[#fbbf24] hover:border-[#ffd86a] transition cursor-pointer shadow-[0_0_10px_rgba(255,204,77,0.3)] items-center justify-center overflow-hidden shrink-0"
                  aria-label="Devenir VIP"
                  title="Demander l'accès VIP"
                >
                  <span className="sr-only">VIP</span>
                  <img
                    src={siteConfig.badges.vipMenu}
                    alt="VIP"
                    draggable={false}
                    className="w-[40px] sm:w-[46px] h-[14px] sm:h-[16px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                  />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. MAIN SCROLLABLE CONTENT (Centered single container: max-width 1400px, compact mobile, 24px tablet, 32px PC) */}
      <main
        ref={ticketsScrollRef}
        className="flex-1 w-full max-w-[1400px] mx-auto px-2.5 sm:px-4 md:px-6 lg:px-8 pt-0.5 pb-[calc(72px+env(safe-area-inset-bottom,0px))] md:pt-1.5 md:pb-[92px] lg:pt-4 lg:pb-12 flex flex-col gap-1.5 md:gap-4"
      >
        {/* 1. MENU PUBLIC & VIP + SPORTS SUR 1 LIGNE (Accueil & Historique uniquement ; masqué sur Actualités, Stats & Ticket VIP) */}
        {activePage !== 'news' && activePage !== 'tipsters' && activePage !== 'banker' && (() => {
          const showMenuCounts = activePage === 'home';
          const formatMenuCount = (n: number) => (n > 0 ? String(n).padStart(2, '0') : '0');
          const renderSportEmojiOrTag = (
            sId: MainSportCategory,
            sizeMode: 'mobile' | 'tablet' | 'pc' = 'pc'
          ) => {
            if (sId === 'Foot') return <span className="text-[10px] md:text-[12px] leading-none shrink-0">⚽️</span>;
            if (sId === 'Basket') return <span className="text-[10px] md:text-[12px] leading-none shrink-0">🏀</span>;
            if (sId === 'Tennis') return <span className="text-[10px] md:text-[12px] leading-none shrink-0">🎾</span>;
            if (sId === 'Multisport') {
              return (
                <UsSportIcon
                  size={sizeMode === 'mobile' ? 'xs' : sizeMode === 'tablet' ? 'sm' : 'md'}
                  title="Sport US"
                />
              );
            }
            return null;
          };

          const pcSpaces: RubriqueId[] = ['PUBLIC', 'VIP'];

          return (
            <div className="order-1 md:order-1 w-full">
              {/* VERSION TÉLÉPHONE (< 768px) : PUBLIC & VIP PLEINE LARGEUR ÉQUILIBRÉE, ESPACE PROPRE AVANT FOOT */}
              <div className="flex md:hidden items-center gap-1.5 w-full">
                {pcSpaces.map((spaceId) => {
                  const isActiveSpace = activePage !== 'banker' && rubrique === spaceId;
                  const sTheme = TIPSTER_THEMES[spaceId];
                  const spaceLabel = spaceId === 'PUBLIC' ? 'Public' : 'VIP';
                  const spaceSports =
                    spaceId === 'PUBLIC' && !publicHasMultisport
                      ? PUBLIC_MANAGED_SPORTS
                      : ALL_MANAGED_SPORTS;
                  const countsMap = dayCountsBySpace[spaceId];
                  const isAllSelected = isActiveSpace && sport === 'All';

                  return (
                    <div
                      key={spaceId}
                      style={{
                        borderColor: isActiveSpace ? sTheme.color : `${sTheme.color}55`,
                        backgroundColor: isActiveSpace
                          ? spaceId === 'PUBLIC'
                            ? 'rgba(255,255,255,0.09)'
                            : 'rgba(251,191,36,0.13)'
                          : '#151518',
                      }}
                      className={`${
                        spaceId === 'PUBLIC'
                          ? publicHasMultisport
                            ? 'flex-[50] gap-0.5'
                            : 'flex-[42] gap-1.5'
                          : 'flex-[50] gap-0.5'
                      } min-w-0 min-h-[38px] px-1.5 py-[3px] rounded-[11px] border flex items-center shadow-sm transition-all`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (activePage !== 'history' || rubrique !== spaceId) resetToToday();
                          setRubrique(spaceId);
                          setSport('All');
                          if (activePage === 'banker') {
                            switchActiveTab('home');
                            scrollToTop();
                          }
                        }}
                        style={
                          spaceId === 'VIP'
                            ? undefined
                            : isAllSelected
                              ? { backgroundColor: sTheme.color, color: '#111827' }
                              : { color: sTheme.color }
                        }
                        className={
                          spaceId === 'VIP'
                            ? `shrink-0 w-[42px] min-h-[26px] rounded-[7px] border inline-flex items-center justify-center overflow-hidden transition cursor-pointer select-none ${
                                isAllSelected
                                  ? 'bg-black border-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.32)]'
                                  : 'bg-[#070709] border-[#fbbf24]/40 opacity-90 hover:opacity-100'
                              }`
                            : 'shrink-0 min-h-[28px] px-1.5 rounded-[8px] text-[10.5px] font-black inline-flex items-center gap-1 transition cursor-pointer select-none whitespace-nowrap'
                        }
                      >
                        {spaceId === 'VIP' ? (
                          <>
                            <span className="sr-only">VIP</span>
                            <img
                              src={siteConfig.badges.vipMenu}
                              alt="VIP"
                              draggable={false}
                              className="w-[40px] h-[14px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                            />
                          </>
                        ) : (
                          <>
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: isAllSelected ? '#111827' : sTheme.color }}
                            />
                            <span>{spaceLabel}</span>
                          </>
                        )}
                      </button>

                      <div
                        className={`flex-1 min-w-0 flex items-center gap-[2px] ${
                          spaceId === 'VIP' || publicHasMultisport ? 'justify-between' : 'justify-around'
                        }`}
                      >
                        {spaceSports.map((sId) => {
                          const isSportActive = isActiveSpace && sport === sId;
                          const count = countsMap[sId] || 0;
                          const sLabel = getMainSportLabel(sId);
                          return (
                            <button
                              key={sId}
                              type="button"
                              onClick={() => {
                                if (activePage !== 'history' || rubrique !== spaceId) resetToToday();
                                if (activePage === 'banker') {
                                  setRubrique(spaceId);
                                  setSport(sId);
                                  switchActiveTab('home');
                                  scrollToTop();
                                } else if (rubrique === spaceId && sport === sId) {
                                  setSport('All');
                                } else {
                                  setRubrique(spaceId);
                                  setSport(sId);
                                }
                              }}
                              style={
                                isSportActive
                                  ? {
                                      backgroundColor: sTheme.color,
                                      borderColor: sTheme.color,
                                      color: '#111827',
                                    }
                                  : undefined
                              }
                              title={`${spaceLabel} · ${sLabel}`}
                              className={`shrink-0 min-h-[28px] px-1 rounded-[7px] border text-[10px] font-extrabold inline-flex items-center justify-center gap-[2px] transition cursor-pointer select-none whitespace-nowrap tabular-nums ${
                                isSportActive
                                  ? 'shadow-sm'
                                  : 'border-transparent bg-[#0e0e11]/70 text-[#e8edf5]'
                              }`}
                            >
                              {renderSportEmojiOrTag(sId, 'mobile')}
                              {showMenuCounts && (
                                <span
                                  className={`mono text-[9.5px] leading-none ${
                                    count > 0
                                      ? `font-black animate-pulse ${
                                          isSportActive ? 'text-[#111827]' : 'text-white'
                                        }`
                                      : `font-bold ${
                                          isSportActive ? 'text-[#111827]' : 'text-[#878d97]'
                                        }`
                                  }`}
                                >
                                  {formatMenuCount(count)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* VERSION TABLETTE (768px - 1023px) : PUBLIC & VIP + BOUTON TICKET VIP FIXE JUSTE APRÈS US */}
              <div className="hidden md:flex lg:hidden items-center gap-1.5 w-full">
                {pcSpaces.map((spaceId) => {
                  const isActiveSpace = activePage !== 'banker' && rubrique === spaceId;
                  const sTheme = TIPSTER_THEMES[spaceId];
                  const spaceLabel = spaceId === 'PUBLIC' ? 'Public' : 'VIP';
                  const spaceSports =
                    spaceId === 'PUBLIC' && !publicHasMultisport
                      ? PUBLIC_MANAGED_SPORTS
                      : ALL_MANAGED_SPORTS;
                  const countsMap = dayCountsBySpace[spaceId];
                  const isAllSelected = isActiveSpace && sport === 'All';

                  return (
                    <div
                      key={spaceId}
                      style={{
                        borderColor: isActiveSpace ? sTheme.color : `${sTheme.color}55`,
                        backgroundColor: isActiveSpace
                          ? spaceId === 'PUBLIC'
                            ? 'rgba(255,255,255,0.10)'
                            : 'rgba(251,191,36,0.14)'
                          : '#151518',
                      }}
                      className="shrink-0 min-h-[42px] px-1.5 py-1 rounded-[12px] border flex items-center gap-1 shadow-sm transition-all overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (activePage !== 'history' || rubrique !== spaceId) resetToToday();
                          setRubrique(spaceId);
                          setSport('All');
                          if (activePage === 'banker') {
                            switchActiveTab('home');
                            scrollToTop();
                          }
                        }}
                        style={
                          spaceId === 'VIP'
                            ? undefined
                            : isAllSelected
                              ? { backgroundColor: sTheme.color, color: '#111827' }
                              : { color: sTheme.color }
                        }
                        className={
                          spaceId === 'VIP'
                            ? `shrink-0 w-[46px] min-h-[32px] rounded-[9px] border inline-flex items-center justify-center overflow-hidden transition cursor-pointer select-none ${
                                isAllSelected
                                  ? 'bg-black border-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.32)]'
                                  : 'bg-[#070709] border-[#fbbf24]/45 opacity-90 hover:opacity-100 hover:border-[#fbbf24]/75'
                              }`
                            : 'shrink-0 min-h-[32px] px-1.5 rounded-[9px] text-[11px] font-black inline-flex items-center gap-1 transition cursor-pointer select-none whitespace-nowrap hover:opacity-90'
                        }
                      >
                        {spaceId === 'VIP' ? (
                          <>
                            <span className="sr-only">VIP</span>
                            <img
                              src={siteConfig.badges.vipMenu}
                              alt="VIP"
                              draggable={false}
                              className="w-[42px] h-[14px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                            />
                          </>
                        ) : (
                          <>
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: isAllSelected ? '#111827' : sTheme.color }}
                            />
                            <span>{spaceLabel}</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center justify-start gap-0.5 min-w-0">
                        {spaceSports.map((sId) => {
                          const isSportActive = isActiveSpace && sport === sId;
                          const count = countsMap[sId] || 0;
                          const sLabel = getMainSportLabel(sId);
                          return (
                            <button
                              key={sId}
                              type="button"
                              onClick={() => {
                                if (activePage !== 'history' || rubrique !== spaceId) resetToToday();
                                if (activePage === 'banker') {
                                  setRubrique(spaceId);
                                  setSport(sId);
                                  switchActiveTab('home');
                                  scrollToTop();
                                } else if (rubrique === spaceId && sport === sId) {
                                  setSport('All');
                                } else {
                                  setRubrique(spaceId);
                                  setSport(sId);
                                }
                              }}
                              style={
                                isSportActive
                                  ? {
                                      backgroundColor: sTheme.color,
                                      borderColor: sTheme.color,
                                      color: '#111827',
                                    }
                                  : undefined
                              }
                              title={`${spaceLabel} · ${sLabel}`}
                              className={`shrink-0 min-h-[32px] px-1 rounded-[8px] border text-[10.5px] font-extrabold inline-flex items-center justify-center gap-[3px] transition cursor-pointer select-none whitespace-nowrap tabular-nums ${
                                isSportActive
                                  ? 'shadow-sm'
                                  : 'border-transparent bg-[#0e0e11]/70 text-[#e8edf5] hover:border-white/30'
                              }`}
                            >
                              {renderSportEmojiOrTag(sId, 'tablet')}
                              {sId !== 'Multisport' && <span>{sLabel}</span>}
                              {showMenuCounts && (
                                <span
                                  className={`mono text-[10px] leading-none ${
                                    count > 0
                                      ? `font-black animate-pulse ${
                                          isSportActive ? 'text-[#111827]' : 'text-white'
                                        }`
                                      : `font-bold ${
                                          isSportActive ? 'text-[#111827]' : 'text-[#878d97]'
                                        }`
                                  }`}
                                >
                                  {formatMenuCount(count)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <BankerButton
                  isLive={isBankerAlertBlinking}
                  active={activePage === 'banker'}
                  onClick={() => navigateToPage('banker')}
                  size="xs"
                  className="min-h-[42px] rounded-[12px] px-1.5 [&_img]:w-[78px] [&_img]:h-[12px]"
                />
              </div>

              {/* VERSION PC (>= 1024px) : 1 SEULE LIGNE AVEC PUBLIC DÉPLIÉ + VIP DÉPLIÉ + BOUTON TICKET VIP FIXE APRÈS US */}
              <div className="hidden lg:flex items-center gap-1.5 xl:gap-3 flex-nowrap w-full">
                {pcSpaces.map((spaceId) => {
                  const isActiveSpace = activePage !== 'banker' && rubrique === spaceId;
                  const sTheme = TIPSTER_THEMES[spaceId];
                  const spaceLabel = spaceId === 'PUBLIC' ? 'Public' : 'VIP';
                  const spaceSports =
                    spaceId === 'PUBLIC' && !publicHasMultisport
                      ? PUBLIC_MANAGED_SPORTS
                      : ALL_MANAGED_SPORTS;
                  const countsMap = dayCountsBySpace[spaceId];
                  const isAllSelected = isActiveSpace && sport === 'All';

                  return (
                    <div
                      key={spaceId}
                      style={{
                        borderColor: isActiveSpace ? sTheme.color : `${sTheme.color}55`,
                        backgroundColor: isActiveSpace
                          ? spaceId === 'PUBLIC'
                            ? 'rgba(255,255,255,0.10)'
                            : 'rgba(251,191,36,0.14)'
                          : '#151518',
                      }}
                      className="min-h-[48px] px-2 xl:px-3 py-1.5 rounded-[14px] border flex items-center gap-1 xl:gap-2 shadow-sm transition-all"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (activePage !== 'history' || rubrique !== spaceId) resetToToday();
                          setRubrique(spaceId);
                          setSport('All');
                          if (activePage === 'banker') {
                            switchActiveTab('home');
                            scrollToTop();
                          }
                        }}
                        style={
                          spaceId === 'VIP'
                            ? undefined
                            : isAllSelected
                              ? { backgroundColor: sTheme.color, color: '#111827' }
                              : { color: sTheme.color }
                        }
                        className={
                          spaceId === 'VIP'
                            ? `shrink-0 w-[64px] xl:w-[74px] min-h-[34px] rounded-[10px] border inline-flex items-center justify-center overflow-hidden transition cursor-pointer select-none ${
                                isAllSelected
                                  ? 'bg-black border-[#fbbf24] shadow-[0_0_10px_rgba(251,191,36,0.32)]'
                                  : 'bg-[#070709] border-[#fbbf24]/45 opacity-90 hover:opacity-100 hover:border-[#fbbf24]/75'
                              }`
                            : 'shrink-0 min-h-[34px] px-2 xl:px-3 rounded-[10px] text-[13px] xl:text-[14.5px] font-black inline-flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap hover:opacity-90'
                        }
                      >
                        {spaceId === 'VIP' ? (
                          <>
                            <span className="sr-only">VIP</span>
                            <img
                              src={siteConfig.badges.vipMenu}
                              alt="VIP"
                              draggable={false}
                              className="w-[58px] xl:w-[68px] h-[20px] xl:h-[23px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                            />
                          </>
                        ) : (
                          <>
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: isAllSelected ? '#111827' : sTheme.color }}
                            />
                            <span>{spaceLabel}</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-0.5 xl:gap-1">
                        {spaceSports.map((sId) => {
                          const isSportActive = isActiveSpace && sport === sId;
                          const count = countsMap[sId] || 0;
                          const sLabel = getMainSportLabel(sId);
                          return (
                            <button
                              key={sId}
                              type="button"
                              onClick={() => {
                                if (activePage !== 'history' || rubrique !== spaceId) resetToToday();
                                if (activePage === 'banker') {
                                  setRubrique(spaceId);
                                  setSport(sId);
                                  switchActiveTab('home');
                                  scrollToTop();
                                } else if (rubrique === spaceId && sport === sId) {
                                  setSport('All');
                                } else {
                                  setRubrique(spaceId);
                                  setSport(sId);
                                }
                              }}
                              style={
                                isSportActive
                                  ? {
                                      backgroundColor: sTheme.color,
                                      borderColor: sTheme.color,
                                      color: '#111827',
                                    }
                                  : undefined
                              }
                              title={`${spaceLabel} · ${sLabel}`}
                              className={`shrink-0 min-h-[34px] px-1.5 xl:px-2.5 rounded-[10px] border text-[11.5px] xl:text-[12.5px] font-extrabold inline-flex items-center gap-1 xl:gap-1.5 transition cursor-pointer select-none whitespace-nowrap tabular-nums ${
                                isSportActive
                                  ? 'shadow-sm'
                                  : 'border-transparent bg-[#0e0e11]/75 text-[#e8edf5] hover:border-white/30'
                              }`}
                            >
                              {renderSportEmojiOrTag(sId, 'pc')}
                              {sId !== 'Multisport' && <span>{sLabel}</span>}
                              {showMenuCounts && (
                                <span
                                  className={`mono text-[11px] font-black leading-none ${
                                    isSportActive
                                      ? 'text-[#111827]'
                                      : count > 0
                                      ? 'text-white'
                                      : 'text-[#878d97]'
                                  }`}
                                >
                                  {formatMenuCount(count)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <BankerButton
                  isLive={isBankerAlertBlinking}
                  active={activePage === 'banker'}
                  onClick={() => navigateToPage('banker')}
                  size="md"
                  className="min-h-[48px] rounded-[14px] px-2.5 xl:px-3 [&_img]:w-[98px] xl:[&_img]:w-[114px] [&_img]:h-[15px] xl:[&_img]:h-[17px]"
                />
              </div>
            </div>
          );
        })()}

        {/* 2. VUE HISTORIQUE COMPLET */}
        {activePage === 'history' && (
          <div className="order-2 w-full">
            <HistoryPage
              picks={sportFilteredStandardPicks}
              allPicks={standardPicks}
              agents={agents}
              rubrique={rubrique}
              rubriqueDisplayName={rubriqueDisplayName}
              accentColor={currentTheme.color}
              sportLabel={sport === 'All' ? 'Tout' : getMainSportLabel(sport)}
              isVipUser={isVipUser}
              isAuthenticated={Boolean(sessionUser)}
              expandedAnalysis={expandedAnalysis}
              onToggleAnalysis={toggleAnalysis}
              onSelectTipster={(rId) => {
                resetToToday();
                setRubrique(rId);
                setSport('All');
                switchActiveTab('tipsters');
                scrollToTop();
              }}
              onBackHome={() => navigateToPage('home')}
              onOpenLogin={onOpenLogin}
              onOpenRegister={onOpenRegister}
              bankrollNode={
                <>
                  <div className="block lg:hidden">{renderMobileHistoryBankroll()}</div>
                  <div className="hidden lg:block">{renderHomePcBankroll()}</div>
                </>
              }
              selectedDayIso={historyDayFilter}
              onClearDayFilter={resetToToday}
              topSport={sport}
              onSelectTopSport={(nextSport) => setSport(nextSport)}
            />
          </div>
        )}

        {/* 2. VUE DÉDIÉE ACTUALITÉS, INFOS & ANALYSES */}
        {activePage === 'news' && (
          <div className="order-2 w-full">
            <NewsHubPage
              broadcasts={broadcasts}
              picks={picks}
              agents={agents}
              isVipUser={isVipUser}
              onOpenRegister={onOpenRegister}
              onBackHome={() => navigateToPage('home')}
              onSelectTipster={(rId) => {
                resetToToday();
                setRubrique(rId);
                setSport('All');
                switchActiveTab('tipsters');
                scrollToTop();
              }}
              onNavigateToPick={(linkedPick) => {
                const pDate = getPickDateStr(linkedPick);
                const matchedDay = days.find((d) => d.isoDate === pDate);
                if (matchedDay) {
                  setHistoryDayFilter(null);
                  setDayIdx(matchedDay.idx);
                  setSport('All');
                  setExpandedAnalysis((prev) => ({ ...prev, [linkedPick.id]: true }));
                  switchActiveTab('home');
                  scrollToTop();
                } else {
                  setExpandedAnalysis((prev) => ({ ...prev, [linkedPick.id]: true }));
                }
              }}
            />
          </div>
        )}

        {/* 2. VUE DÉDIÉE SUPER BANKER (Ticket Live <-> Analyse en cours + Gagnants de la veille) */}
        {activePage === 'banker' && (
          <div className="order-2 w-full">
            <SuperBankerPage
              activeBanker={activeSuperBanker}
              allBankers={superBankers}
              picks={picks}
              isVipUser={isVipUser}
              isAuthenticated={Boolean(sessionUser)}
              onOpenLogin={onOpenLogin}
              onOpenRegister={onOpenRegister}
            />
          </div>
        )}

        {/* 2. VUE DÉDIÉE STATS (Sélecteur 2 portefeuilles Public / VIP au-dessus du tableau) */}
        {activePage === 'tipsters' && (
          <div id="team-section" className="order-2 w-full space-y-1.5 md:space-y-2.5 lg:space-y-3">
            <div className="flex flex-nowrap items-center justify-start gap-2 md:gap-2.5 lg:gap-3 rounded-xl md:rounded-2xl bg-[#151518] border border-[#27272c] px-2.5 py-1.5 md:px-4 md:py-2 lg:px-5 lg:py-2.5 min-h-[44px] md:min-h-[54px] lg:min-h-[58px] overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateToPage('home')}
                  title="Retour à l'accueil"
                  aria-label="Retour à l'accueil"
                  className="w-[28px] h-[28px] md:w-auto md:min-h-[34px] lg:min-h-[36px] md:px-3 rounded-lg md:rounded-xl bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[#e8edf5] text-[12px] lg:text-[12.5px] font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <ArrowLeft size={14} strokeWidth={2.75} />
                  <span className="hidden md:inline">Accueil</span>
                </button>
                <h1 className="text-[13.5px] md:text-[16px] lg:text-[17.5px] font-black text-white leading-tight whitespace-nowrap">
                  Stats
                </h1>
              </div>

              {/* Sélecteur unique des 2 portefeuilles (Public / VIP) juste à côté de Stats */}
              <div className="inline-flex items-center gap-0.5 md:gap-1 p-[2px] md:p-[3px] rounded-lg md:rounded-xl bg-[#0e0e11] border border-[#27272c] shrink-0">
                {(['PUBLIC', 'VIP'] as RubriqueId[]).map((spaceId) => {
                  const isActive = rubrique === spaceId;
                  const sTheme = TIPSTER_THEMES[spaceId];
                  const label = spaceId === 'PUBLIC' ? 'Public' : 'VIP';
                  return (
                    <button
                      key={spaceId}
                      type="button"
                      onClick={() => {
                        setRubrique(spaceId);
                        setSport('All');
                        setStatsResetKey((k) => k + 1);
                      }}
                      style={
                        spaceId === 'VIP'
                          ? undefined
                          : isActive
                            ? { backgroundColor: sTheme.color, color: '#111827' }
                            : { color: '#c3ccdb' }
                      }
                      className={
                        spaceId === 'VIP'
                          ? `min-h-[24px] md:min-h-[28px] lg:min-h-[30px] w-[46px] md:w-[58px] lg:w-[64px] rounded-[6px] md:rounded-[8px] border inline-flex items-center justify-center overflow-hidden transition cursor-pointer select-none ${
                              isActive
                                ? 'bg-black border-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.3)]'
                                : 'bg-[#070709] border-transparent opacity-80 hover:opacity-100'
                            }`
                          : `min-h-[24px] md:min-h-[28px] lg:min-h-[30px] px-2.5 py-0.5 md:px-3.5 md:py-0 rounded-[6px] md:rounded-[8px] text-[11px] md:text-[12.5px] lg:text-[13px] font-black inline-flex items-center gap-1 md:gap-1.5 transition cursor-pointer select-none whitespace-nowrap ${
                              isActive ? 'shadow-sm' : 'hover:text-white'
                            }`
                      }
                    >
                      {spaceId === 'VIP' ? (
                        <>
                          <span className="sr-only">VIP</span>
                          <img
                            src={siteConfig.badges.vipMenu}
                            alt="VIP"
                            draggable={false}
                            className="w-[40px] md:w-[56px] h-[14px] md:h-[19px] max-w-none shrink-0 translate-y-[0.5px] object-contain"
                          />
                        </>
                      ) : (
                        <>
                          <span
                            className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full shrink-0"
                            style={{ backgroundColor: isActive ? '#111827' : sTheme.color }}
                          />
                          <span>{label}</span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Bouton Ticket VIP / Super Banker placé juste devant VIP dans Stats */}
              <div className="shrink-0 flex items-center">
                <span className="md:hidden">
                  <BankerButton
                    isLive={isBankerAlertBlinking}
                    onClick={() => navigateToPage('banker')}
                    size="xs"
                  />
                </span>
                <span className="hidden md:inline-flex">
                  <BankerButton
                    isLive={isBankerAlertBlinking}
                    onClick={() => navigateToPage('banker')}
                    size="md"
                  />
                </span>
              </div>
            </div>

            {/* FICHE À VOLETS DE L'ESPACE SÉLECTIONNÉ (En chiffres | Stats par sport) */}
            <TipsterUniverse
              rubrique={rubrique}
              rubriqueDisplayName={rubriqueDisplayName}
              theme={currentTheme}
              picks={picks}
              initialBankrolls={INITIAL_BANKROLLS}
              resetKey={statsResetKey}
            />
          </div>
        )}

        {/* 2. VUE ACCUEIL : BANKROLL (Bandeau fin sur tablette, complète sur PC, masquée sur mobile) + TIMELINE + LISTE DU JOUR + LIEN HISTORIQUE */}
        {activePage === 'home' && (
          <>
            {/* 2. BANKROLL : masquée sur mobile (<768px), bandeau 1 ligne sur tablette (768-1023px), ultra-compacte 1 ligne sur PC Accueil (>=1024px) */}
            <div id="bankroll-section" className="hidden md:block md:order-2 w-full scroll-mt-[72px]">
              <div className="block lg:hidden">{renderTabletSlimBankroll()}</div>
              <div className="hidden lg:block">{renderHomePcBankroll()}</div>
            </div>

            {/* 3. TIMELINE SLIDER (PC Accueil: collée directement sous la bankroll; Mobile <768px: juste sous le menu) */}
            <div className="order-2 md:order-3 w-full lg:-mt-2.5">
              {renderTimelineBar({ homeCompactLg: true })}
            </div>

            {/* 4. LISTE DES PARIS DU JOUR (Tableau PC >=1024px / Cartes compactes Mobile & Tablette <1024px) */}
            <div className="order-3 md:order-4 w-full space-y-2.5 lg:space-y-1.5 lg:-mt-1.5">
              {/* Repère discret Accueil / Paris du jour (PC uniquement, zéro espace perdu) */}
              <div className="hidden lg:flex items-center justify-between px-1 text-[12px] leading-none">
                <div className="flex items-center gap-2 text-[#9aa7bd]">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: currentTheme.color }}
                  />
                  <span>
                    <strong className="text-white font-bold">
                      {currentDay.isToday ? 'Accueil · Paris du jour' : 'Accueil · Paris'}
                    </strong>
                    <span className="mx-1.5 text-[#52525b]">—</span>
                    {currentDay.isToday ? 'Bonjour, ' : ''}
                    <span className={currentDay.isToday ? '' : 'capitalize'}>
                      {currentDay.date.toLocaleDateString('fr-FR', { weekday: 'long' })}
                    </span>{' '}
                    <span className="mono text-[11.5px] text-[#cbd5e1]">
                      {currentDay.dayNum}/{String(currentDay.date.getMonth() + 1).padStart(2, '0')}/
                      {String(currentDay.date.getFullYear()).slice(-2)}
                    </span>
                  </span>
                </div>
                {!currentDay.isToday && (
                  <button
                    type="button"
                    onClick={() => {
                      const todayIndex = days.findIndex((d) => d.isToday);
                      if (todayIndex >= 0) setDayIdx(todayIndex);
                    }}
                    style={{ color: currentTheme.color }}
                    className="mono text-[11px] font-bold hover:underline cursor-pointer"
                  >
                    Revenir à aujourd’hui →
                  </button>
                )}
              </div>

              {isVipOpenNow && !isPersonalVip && (
                <div className="rounded-xl bg-[#fbbf24]/10 border border-[#fbbf24]/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <div className="flex items-center gap-2 text-[#fde68a] font-bold">
                    <span>🔓</span>
                    <span>Club VIP temporairement ouvert à tous — découvrez les pronostics VIP dans leurs sections.</span>
                  </div>
                  <span className="mono text-[11px] font-black text-[#fbbf24] bg-[#09090b] px-2.5 py-1 rounded-lg border border-[#fbbf24]/40">
                    Fin dans {formatVipOpenRemaining(vipOpenRemainingMs)}
                  </span>
                </div>
              )}

              {!currentDay.isToday && dayTickets.length > 0 && (
                <DayFormSummary
                  picks={dayTickets}
                  dayIso={currentDay.isoDate}
                  dayLabel={`${currentDay.dayLabel} ${currentDay.dayNum}/${String(currentDay.date.getMonth() + 1).padStart(2, '0')}`}
                  accentColor={currentTheme.color}
                />
              )}

              <PicksListView
                picks={dayTickets}
                agents={agents}
                accentColor={currentTheme.color}
                isVipUser={isVipUser}
                isAuthenticated={Boolean(sessionUser)}
                expandedAnalysis={expandedAnalysis}
                onToggleAnalysis={toggleAnalysis}
                onSelectTipster={(rId) => {
                  resetToToday();
                  setRubrique(rId);
                  setSport('All');
                  switchActiveTab('tipsters');
                  scrollToTop();
                }}
                onOpenLogin={onOpenLogin}
                onOpenRegister={onOpenRegister}
                showPagination={false}
                homeCompactMode={true}
                emptyMessage={`Aucun ticket ce jour pour ${rubriqueDisplayName} / ${sport === 'All' ? 'Tout' : getMainSportLabel(sport)}`}
              />

              {/* BOUTON VERS PAGE HISTORIQUE EN DÉTAILS */}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => navigateToPage('history')}
                  style={{
                    borderColor: `${currentTheme.color}66`,
                    color: currentTheme.color,
                  }}
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-xl bg-[#151518] hover:bg-[#1d1d21] border text-[13px] font-extrabold inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                >
                  <span>Voir l'historique en détail →</span>
                </button>
              </div>
            </div>
          </>
        )}

            {/* Pied de page : Présentation, Réseaux sociaux, Liens éditables & Avertissement */}
            <footer className="order-6 md:order-6 mt-6 pt-6 border-t border-[#1d1d21] space-y-5 text-left">
              {(siteConfig.texts.footerIntroTitle || siteConfig.texts.footerIntroBody) && (
                <div className="space-y-1.5">
                  {siteConfig.texts.footerIntroTitle && (
                    <h2 className="text-[13px] sm:text-[14px] font-bold text-white">
                      {siteConfig.texts.footerIntroTitle}
                    </h2>
                  )}
                  {siteConfig.texts.footerIntroBody && (
                    <p className="text-[11.5px] sm:text-[12px] text-[#8f9bb0] leading-relaxed whitespace-pre-line max-w-3xl">
                      {siteConfig.texts.footerIntroBody}
                    </p>
                  )}
                </div>
              )}

              {(() => {
                const socialKeys: SocialKey[] = [
                  'telegram',
                  'whatsapp',
                  'instagram',
                  'tiktok',
                  'facebook',
                  'twitter',
                  'youtube',
                ];
                const activeSocials = socialKeys
                  .map((k) => {
                    const entry = siteConfig.socials?.[k];
                    return entry ? { key: k, ...entry } : null;
                  })
                  .filter((item): item is { key: SocialKey; label: string; url: string } =>
                    Boolean(item && item.url && item.url.trim().length > 0)
                  );

                if (activeSocials.length === 0) return null;

                return (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    {activeSocials.map((item) => {
                      const href = sanitizeHttpUrl(item.url, { defaultHttps: true });
                      if (!href) return null;
                      const labelText = item.label || item.key;
                      return (
                        <a
                          key={item.key}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={labelText}
                          aria-label={labelText}
                          className="w-9 h-9 rounded-xl bg-[#151518] hover:bg-[#1d1d21] border border-[#27272c] hover:border-[#404048] inline-flex items-center justify-center transition-all hover:scale-105 cursor-pointer"
                        >
                          <span
                            className={`inline-flex items-center justify-center ${
                              item.key === 'twitter' ? 'w-6 h-6 bg-white rounded-[6px] p-[2px]' : 'w-6 h-6'
                            }`}
                          >
                            <img
                              src={SOCIAL_ICON_PATHS[item.key]}
                              alt={labelText}
                              draggable={false}
                              className="w-full h-full object-contain"
                            />
                          </span>
                        </a>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="flex justify-center pt-1">
                <PWAInstallButton />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 pt-2 text-[12px] text-[#9aa7bd]">
                <button
                  type="button"
                  onClick={() => onSelectPage('faqs')}
                  className="hover:text-white transition cursor-pointer"
                >
                  FAQs
                </button>
                <span aria-hidden="true" className="text-[#404048]">|</span>
                <button
                  type="button"
                  onClick={() => onSelectPage('conf')}
                  className="hover:text-white transition cursor-pointer"
                >
                  Confidentialité
                </button>
                <span aria-hidden="true" className="text-[#404048]">|</span>
                <button
                  type="button"
                  onClick={() => onSelectPage('cgu')}
                  className="hover:text-white transition cursor-pointer"
                >
                  CGU
                </button>
                <span aria-hidden="true" className="text-[#404048]">|</span>
                <button
                  type="button"
                  onClick={() => onSelectPage('mentions')}
                  className="hover:text-white transition cursor-pointer"
                >
                  Mentions Légales
                </button>
                <span aria-hidden="true" className="text-[#404048]">|</span>
                <button
                  type="button"
                  onClick={() => onSelectPage('about')}
                  className="hover:text-white transition cursor-pointer"
                >
                  À propos
                </button>
                <span aria-hidden="true" className="text-[#404048]">|</span>
                <button
                  type="button"
                  onClick={() => onSelectPage('contact')}
                  className="hover:text-white transition cursor-pointer"
                >
                  Contact
                </button>
              </div>

              {siteConfig.texts.footerWarningText && (
                <div className="pt-3 border-t border-[#1d1d21] flex items-start gap-2 text-[9.5px] sm:text-[10px] text-[#7e8a9e] leading-snug">
                  <AlertTriangle size={12} className="text-amber-400/80 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="whitespace-pre-line">{siteConfig.texts.footerWarningText}</p>
                </div>
              )}
            </footer>
      </main>

      {/* 3. MOBILE & TABLET FIXED BOTTOM NAV (< 1024px uniquement) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-[#1d1d21] bg-[#09090b]/95 backdrop-blur-xl lg:hidden">
        {/* VERSION TÉLÉPHONE (< 768px) : 4 onglets SVG avec marge basse anti-faux-clic OS */}
        <div className="grid md:hidden grid-cols-4 divide-x divide-white/[0.06] pt-1 pb-[max(10px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => navigateToPage('home')}
            className={`group relative flex items-center justify-center h-[42px] cursor-pointer transition ${
              activePage === 'home' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
            }`}
          >
            {activePage === 'home' && (
              <span className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[#ffcc4d]" aria-hidden="true" />
            )}
            <MobileBottomNavLabel
              src="/assets/aistudio/Accueil-160x48_1__936804da.svg"
              label="Accueil"
              active={activePage === 'home'}
            />
          </button>

          <button
            type="button"
            onClick={() => navigateToPage('news')}
            className={`group relative flex items-center justify-center h-[42px] cursor-pointer transition ${
              activePage === 'news' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
            }`}
          >
            {activePage === 'news' && (
              <span className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[#ffcc4d]" aria-hidden="true" />
            )}
            <span className="relative inline-flex items-center justify-center">
              <MobileBottomNavLabel
                src="/assets/aistudio/Actus-160x48_1__4a8eb58a.svg"
                label="Actus"
                active={activePage === 'news'}
              />
              {hasUnreadGlobalNews && (
                <span
                  aria-hidden="true"
                  className="absolute right-[9px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#34d399]"
                />
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={openTipstersPage}
            className={`group relative flex items-center justify-center h-[42px] cursor-pointer transition ${
              activePage === 'tipsters' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
            }`}
          >
            {activePage === 'tipsters' && (
              <span className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[#ffcc4d]" aria-hidden="true" />
            )}
            <MobileBottomNavLabel
              src="/assets/aistudio/stats-160x48_8a5c1299.svg"
              label="Stats"
              active={activePage === 'tipsters'}
            />
          </button>

          <button
            type="button"
            onClick={() => navigateToPage('history')}
            className={`group relative flex items-center justify-center h-[42px] cursor-pointer transition ${
              activePage === 'history' ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
            }`}
          >
            {activePage === 'history' && (
              <span className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[#ffcc4d]" aria-hidden="true" />
            )}
            <MobileBottomNavLabel
              src="/assets/aistudio/historique-160x48_debcd495.svg"
              label="Historique"
              active={activePage === 'history'}
            />
          </button>
        </div>

        {/* VERSION TABLETTE (768px - 1023px) : inchangée (icônes + texte) */}
        <div className="hidden md:grid grid-cols-4 h-[64px]">
          <button
            type="button"
            onClick={() => navigateToPage('home')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer ${
              activePage === 'home' ? 'text-[#ffcc4d]' : 'text-[#9aa7bd] hover:text-white'
            }`}
          >
            <span
              className={`h-6 w-6 rounded-full flex items-center justify-center text-[12px] border ${
                activePage === 'home'
                  ? 'bg-[#ffcc4d] text-black border-[#ffcc4d]'
                  : 'bg-[#1d1d21] border-[#313137]'
              }`}
            >
              <LayoutDashboard size={12} />
            </span>
            <span className="mono text-[10px] font-bold">Accueil</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToPage('news')}
            className={`relative flex flex-col items-center justify-center gap-1 cursor-pointer ${
              activePage === 'news' ? 'text-[#ffcc4d]' : 'text-[#9aa7bd] hover:text-white'
            }`}
          >
            <span
              className={`relative h-6 w-6 rounded-full flex items-center justify-center text-[12px] border ${
                activePage === 'news'
                  ? 'bg-[#ffcc4d] text-black border-[#ffcc4d]'
                  : 'bg-[#1d1d21] border-[#313137]'
              }`}
            >
              <Newspaper size={12} />
              {hasUnreadGlobalNews && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#34d399]"
                />
              )}
            </span>
            <span className="mono text-[10px] font-bold">Actus</span>
          </button>

          <button
            type="button"
            onClick={openTipstersPage}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer ${
              activePage === 'tipsters' ? 'text-[#ffcc4d]' : 'text-[#9aa7bd] hover:text-white'
            }`}
          >
            <span
              className={`h-6 w-6 rounded-full flex items-center justify-center text-[12px] border ${
                activePage === 'tipsters'
                  ? 'bg-[#ffcc4d] text-black border-[#ffcc4d]'
                  : 'bg-[#1d1d21] border-[#313137]'
              }`}
            >
              <BarChart3 size={12} />
            </span>
            <span className="mono text-[10px] font-bold">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToPage('history')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer ${
              activePage === 'history' ? 'text-[#ffcc4d]' : 'text-[#9aa7bd] hover:text-white'
            }`}
          >
            <span
              className={`h-6 w-6 rounded-full flex items-center justify-center text-[12px] border ${
                activePage === 'history'
                  ? 'bg-[#ffcc4d] text-black border-[#ffcc4d]'
                  : 'bg-[#1d1d21] border-[#313137]'
              }`}
            >
              <TrendingUp size={12} />
            </span>
            <span className="mono text-[10px] font-bold">Historique</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
