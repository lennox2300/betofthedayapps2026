import React, { useState, useEffect, useRef } from 'react';
import { dbStore } from '../utils/db';
import { Lock, TrendingUp, HelpCircle, Award, Percent, ChevronLeft, ChevronRight, Newspaper, Image as ImageIcon, Volume2, Shield, Users, Facebook, Twitter, Instagram, Youtube, Music, Send, Megaphone, Folder } from 'lucide-react';
import { Pick, SportAgent, Broadcast, SportAgentId } from '../types';
import { DualTeamLogos } from './DualTeamLogos';
import { LeagueBadge } from './LeagueBadge';
import { CustomAudioPlayer, CustomVideoPlayer } from './CustomMediaPlayer';

interface VisitorViewProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onSelectPage: (page: 'mentions' | 'cgu' | 'conf') => void;
}

// Helper to convert Dropbox URLs for direct stream playing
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

export function getSportDetails(sport?: string) {
  switch (sport) {
    case 'foot': return { label: 'Football', emoji: '⚽️' };
    case 'basket': return { label: 'Basketball', emoji: '🏀' };
    case 'tennis': return { label: 'Tennis', emoji: '🎾' };
    case 'hockey': return { label: 'Hockey', emoji: '🏒' };
    case 'boxe': return { label: 'Boxe', emoji: '🥊' };
    case 'mma': return { label: 'MMA', emoji: '🥋' };
    case 'rugby': return { label: 'Rugby', emoji: '🏉' };
    case 'sport_us': return { label: 'Sport US', emoji: '🇺🇸' };
    case 'boxe_mma': return { label: 'Boxe / MMA', emoji: '🥊' };
    default: return { label: 'Sport', emoji: '🏆' };
  }
}

export default function VisitorView({ onOpenLogin, onOpenRegister, onSelectPage }: VisitorViewProps) {
  const [agents, setAgents] = useState<SportAgent[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  
  // Navigation & Filter states inside home page
  const [activeTab, setActiveTab] = useState<'picks' | 'vip' | 'bankroll' | 'history' | 'tipsters' | 'broadcasts'>('picks');
  const [selectedTipsterId, setSelectedTipsterId] = useState<SportAgentId | null>(null);
  const [tipsterSubTab, setTipsterSubTab] = useState<'pending' | 'history' | 'stats' | 'sports' | 'broadcast'>('pending');
  const [showSportsStats, setShowSportsStats] = useState(true);

  // Scroll to top when tab, sub-tab or tipster is changed
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.documentElement.scrollTo({ top: 0, behavior: 'instant' });
    document.body.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab, selectedTipsterId, tipsterSubTab]);

  useEffect(() => {
    if (activeTab === 'tipsters') {
      setSelectedTipsterId(null);
    }
  }, [activeTab]);
  const tipsterCanvasRef = useRef<HTMLCanvasElement>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Modals for broadcasts
  const [selectedBroadcastDetails, setSelectedBroadcastDetails] = useState<Broadcast | null>(null);
  const [showVIPTeaserDialog, setShowVIPTeaserDialog] = useState(false);
  const [tipsterBroadcastFilter, setTipsterBroadcastFilter] = useState<'all' | 'public' | 'vip'>('all');
  const [globalBroadcastFilter, setGlobalBroadcastFilter] = useState<'all' | 'public' | 'vip'>('all');
  const [activePicksFilter, setActivePicksFilter] = useState<'all' | 'free' | 'vip'>('all');
  const [pickTypeFilter, setPickTypeFilter] = useState<'all' | 'simple' | 'combi'>('all');

  const visitorFiltersRef = useRef<HTMLDivElement>(null);
  const visitorFiltersPaused = useRef<boolean>(false);

  // Automated slow scrolling loop for visitor mobile filters
  useEffect(() => {
    let visitorInterval: any;
    
    const startScroll = (ref: React.RefObject<HTMLDivElement | null>, pausedRef: React.MutableRefObject<boolean>) => {
      return setInterval(() => {
        const el = ref.current;
        if (!el || pausedRef.current) return;
        
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 0) return;
        
        if (el.scrollLeft >= maxScroll - 1) {
          el.scrollLeft = 0;
        } else {
          el.scrollLeft += 0.45;
        }
      }, 30);
    };

    visitorInterval = startScroll(visitorFiltersRef, visitorFiltersPaused);

    return () => {
      clearInterval(visitorInterval);
    };
  }, []);

  // Share system state variables
  const [selectedSharePick, setSelectedSharePick] = useState<Pick | null>(null);
  const [selectedShareBroadcast, setSelectedShareBroadcast] = useState<Broadcast | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [couponCopied, setCouponCopied] = useState(false);

  const [sportFilter, setSportFilter] = useState<string>('all');
  const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss' | 'pending'>('all');
  const [monthWeekFilter, setMonthWeekFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [bankrollSelectedId, setBankrollSelectedId] = useState<'global' | 'foot' | 'nba' | 'safe'>('global');
  const [historySelectedTipster, setHistorySelectedTipster] = useState<SportAgentId | 'none'>('none');

  const navigateToTipster = (agentId: 'foot' | 'nba' | 'safe') => {
    setActiveTab('tipsters');
    setSelectedTipsterId(agentId);
    setTimeout(() => {
      const el = document.getElementById('tipsters-section-view');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const navigateToConsolidated = () => {
    setActiveTab('bankroll');
    setBankrollSelectedId('global');
    setTimeout(() => {
      const el = document.getElementById('bankroll-section-view');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  // Load data initially
  const loadData = () => {
    setAgents(dbStore.getAgents());
    setPicks(dbStore.getPicks());
    setBroadcasts(dbStore.getBroadcasts());
  };

  const handleLikeBroadcast = (broadcastId: string) => {
    const list = dbStore.getBroadcasts();
    const found = list.find(b => b.id === broadcastId);
    if (!found) return;

    const currentLikes = typeof found.likes === 'number' ? found.likes : 0;
    const updated = {
      ...found,
      likes: currentLikes + 1
    };
    dbStore.saveBroadcast(updated);
    
    // update state
    const newList = dbStore.getBroadcasts();
    setBroadcasts(newList);
    setSelectedBroadcastDetails(updated);
  };

  const handleVoteBroadcast = (broadcastId: string, type: 'good' | 'bad') => {
    const list = dbStore.getBroadcasts();
    const found = list.find(b => b.id === broadcastId);
    if (!found) return;

    const currentGood = typeof found.votesGood === 'number' ? found.votesGood : 0;
    const currentBad = typeof found.votesBad === 'number' ? found.votesBad : 0;
    
    const updated = {
      ...found,
      votesGood: type === 'good' ? currentGood + 1 : currentGood,
      votesBad: type === 'bad' ? currentBad + 1 : currentBad
    };
    dbStore.saveBroadcast(updated);

    // update state
    const newList = dbStore.getBroadcasts();
    setBroadcasts(newList);
    setSelectedBroadcastDetails(updated);
  };

  useEffect(() => {
    loadData();
    // Re-check automatically if modifications occur
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % 4);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const recentBroadcasts = broadcasts.filter(b => {
    const ageMs = new Date().getTime() - new Date(b.dateTime).getTime();
    return ageMs <= 48 * 60 * 60 * 1000;
  });

  useEffect(() => {
    if (recentBroadcasts.length === 0) return;
    const scrollInterval = setInterval(() => {
      const el = document.getElementById('broadcasts-carousel-track');
      if (el) {
        const maxScrollLeft = el.scrollWidth - el.clientWidth;
        if (el.scrollLeft >= maxScrollLeft - 10) {
          el.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          el.scrollBy({ left: 300, behavior: 'smooth' });
        }
      }
    }, 3500);
    return () => clearInterval(scrollInterval);
  }, [recentBroadcasts]);

  // Filter Picks
  const publicPicks = picks.filter(p => p.isPublic);
  const vipPicks = picks.filter(p => !p.isPublic);

  const activePublicPicks = publicPicks.filter(p => p.status === 'pending');
  const pastPublicPicks = publicPicks.filter(p => p.status !== 'pending').sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()).slice(0, 4);

  const activeVipPicks = vipPicks.filter(p => p.status === 'pending');
  const pastVipPicks = vipPicks.filter(p => p.status !== 'pending').sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()).slice(0, 4);

  const settledPicks = picks.filter(p => p.status !== 'pending').sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

  // Unique Month values in picks metadata for filter
  const uniqueMonths = Array.from(new Set(picks.map(p => p.dateTime.slice(0, 7)))).sort().reverse() as string[];

  // Pagination calculations (20 items per page)
  const itemsPerPage = 20;

  const getWeekNumber = (d: Date) => {
    const date = new Date(d.getTime());
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
    const week1 = new Date(date.getFullYear(), 0, 4);
    return 1 + Math.round(((date.getTime() - week1.getTime()) / 864500000 - 3 + (week1.getDay() + 6) % 7) / 7);
  };

  const getMonthNameFR = (yearMonthStr: string) => {
    const [year, month] = yearMonthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 15);
    const formatted = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  };

  const filteredPicks = picks.filter(p => {
    // Exclude pending bets from general archives
    if (p.status === 'pending') return false;

    if (historySelectedTipster !== 'none' && p.agentId !== historySelectedTipster) return false;
    if (sportFilter !== 'all') {
      if (sportFilter === 'boxe' && (p.sport === 'boxe' || p.sport === 'boxe_mma')) {
        // match
      } else if (sportFilter === 'mma' && (p.sport === 'mma' || p.sport === 'boxe_mma')) {
        // match
      } else if (p.sport !== sportFilter) {
        return false;
      }
    }
    if (resultFilter !== 'all' && p.status !== resultFilter) return false;
    if (monthWeekFilter !== 'all') {
      const pMonth = p.dateTime.slice(0, 7); // "YYYY-MM"
      if (pMonth !== monthWeekFilter) return false;
    }
    return true;
  }).sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  const renderPickItem = (pick: Pick, isLocked: boolean = false) => {
    const sportInfo = getSportDetails(pick.sport);
    const resolvedLeagueName = pick.pickType === 'combiné' 
      ? 'COMBINÉ' 
      : (pick.league?.trim() || (pick.sport === 'tennis' ? 'ATP / WTA' : pick.sport === 'basket' ? 'NBA / EURO' : sportInfo.label.toUpperCase()));
    const isWin = pick.status === 'win';
    const isLoss = pick.status === 'loss';
    const isPending = pick.status === 'pending';

    const agent = agents.find(a => a.id === pick.agentId) || {
      id: pick.agentId,
      name: pick.agentId === 'foot' ? 'Frank' : pick.agentId === 'nba' ? 'Andy' : 'Marie',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      telegramUrl: "https://t.me/"
    };

    let borderClass = "";
    let shadowClass = "";
    if (isPending) {
      borderClass = "border border-[#f7c601]";
      shadowClass = "shadow-[0_4px_12px_rgba(247,198,1,0.14)]";
    } else if (isWin) {
      borderClass = "border border-emerald-500/80";
      shadowClass = "shadow-[0_4px_12px_rgba(16,185,129,0.14)]";
    } else {
      borderClass = "border border-red-500/80";
      shadowClass = "shadow-[0_4px_12px_rgba(239,68,68,0.14)]";
    }

    const netResultNum = isWin 
      ? (pick.stakeUnits * (pick.odds - 1))
      : -pick.stakeUnits;
    const formattedNetResult = isWin 
      ? `+${netResultNum.toFixed(2)} €` 
      : `${netResultNum.toFixed(2)} €`;

    const formattedDate = pick.dateTime 
      ? new Date(pick.dateTime).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + " : " + new Date(pick.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')
      : "Aujourd'hui";

    return (
      <div 
        key={pick.id} 
        className={`bg-[#131313] rounded-sm overflow-hidden flex flex-col justify-between transition-all duration-200 relative font-mono text-white w-full max-w-2xl mx-auto p-3.5 ${borderClass} ${shadowClass}`}
      >
        {/* Ticket Header (Row 1) with stacked info layout */}
        <div className="flex items-start justify-between mb-3 text-[10px] font-medium border-b border-zinc-800/80 pb-2.5">
          {/* Left Block: League name, Sport emoji and Date/Time just below */}
          <div className="flex flex-col min-w-0">
            {/* League and Sport icon perfectly aligned */}
            <div className="flex items-center gap-1.5 leading-none">
              <LeagueBadge leagueName={resolvedLeagueName} size={13} showText={false} className="shrink-0" />
              <span className="text-[#f1c100] uppercase font-bold text-[9px] tracking-wide truncate max-w-[100px] sm:max-w-[130px]">
                {resolvedLeagueName}
              </span>
              <span className="text-zinc-700 leading-none select-none">•</span>
              <span className="text-zinc-300 font-mono select-none text-[10.5px] shrink-0" title={sportInfo.label}>
                {sportInfo.emoji}
              </span>
            </div>
            {/* Date & Hour row cleanly placed below, preventing scroll wrapping */}
            <span className="font-sans font-semibold text-zinc-400 select-none text-[8.5px] mt-1 leading-none">
              {formattedDate}
            </span>
          </div>

          {/* Right Block: Tipster Agent & Badge status, on same line */}
          <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
            {/* Expert Tipster Badging */}
            <div 
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab('tipsters');
                setSelectedTipsterId(pick.agentId);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 hover:border-zinc-700 px-1.5 py-0.5 rounded select-none shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] cursor-pointer transition shrink-0"
              title={`Voir le portefeuille de ${agent.name}`}
            >
              <img 
                referrerPolicy="no-referrer" 
                src={agent.avatar} 
                alt={agent.name} 
                className="w-3.5 h-3.5 rounded-full object-cover animate-pulse" 
              />
              <span className="text-[8px] font-black text-[#ffdf00] hover:text-white uppercase transition">{agent.name}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
            {pick.isPublic && !isLocked && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSharePick(pick);
                  setSelectedShareBroadcast(null);
                  setIsShareOpen(true);
                }}
                className="px-1.5 py-0.5 rounded bg-[#ffdf00]/10 hover:bg-[#ffdf00] hover:text-black text-[#ffdf00] border border-[#ffdf00]/30 text-[8px] uppercase tracking-wider transition-all cursor-pointer font-bold leading-none active:scale-95 mr-1 font-sans"
              >
                Partager
              </button>
            )}

            <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${!pick.isPublic ? 'text-[#22c55e] bg-green-500/10 border border-green-500/20' : 'text-gray-400 bg-white/5 border border-white/10'}`}>
              {!pick.isPublic ? '👑 VIP' : '🔓 PUB'}
            </span>
            
            <span className="text-[8px] text-gray-400 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded font-black uppercase">
              {pick.pickType === 'combiné' ? 'Combi' : 'Simp'}
            </span>
          </div>
        </div>
      </div>

        {/* Content Body */}
        <div className="p-0 flex-grow flex flex-col gap-2.5 bg-transparent">
          {isLocked ? (
            <div className="bg-black/60 p-5 rounded-lg border border-[#ffdf00]/20 flex flex-col items-center justify-center text-center space-y-2 py-6">
              <Lock size={16} className="text-[#ffdf00] animate-bounce" />
              <p className="text-[10px] font-extrabold text-[#ffdf00] uppercase tracking-widest">🔒 Pronostic Exclusif VIP</p>
              <p className="text-[9px] text-zinc-400 max-w-xs leading-normal">Inscrivez-vous et devenez membre VIP pour accéder immédiatement à tous les pronostics réservés aux abonnés.</p>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpenRegister(); }}
                className="text-[9px] bg-green-600 hover:bg-green-500 text-white font-black px-3 py-1 rounded uppercase mt-2 cursor-pointer transition transform active:scale-95"
              >
                Devenir VIP
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {pick.pickType === 'combiné' && pick.selections && pick.selections.length > 0 ? (
                /* Parlay Selections */
                pick.selections.map((sel, idx) => {
                  const selWin = sel.status === 'win';
                  const selLoss = sel.status === 'loss' || (pick.status === 'loss' && sel.status !== 'win');
                  
                  let sBorder = "border-zinc-800/70";
                  let sAccent = "bg-yellow-400";
                  if (selWin) {
                    sBorder = "border-emerald-500/20";
                    sAccent = "bg-emerald-500";
                  } else if (selLoss) {
                    sBorder = "border-red-500/20";
                    sAccent = "bg-red-500";
                  }

                  return (
                    <div 
                      key={idx} 
                      className={`bg-zinc-950/70 border ${sBorder} p-3 rounded relative text-left text-xs flex flex-col gap-2 pl-4 w-full`}
                    >
                      {/* Left indicator accent strip */}
                      <div className={`absolute left-0 top-2 bottom-2 w-0.5 rounded-r ${sAccent}`} />
                      
                      {/* Row 1: League information */}
                      <div className="flex items-center justify-between text-[10px] text-zinc-400 font-sans border-b border-zinc-900 pb-1.5 select-none">
                        <div className="flex items-center gap-1.5 min-w-0 font-medium font-sans">
                          <LeagueBadge 
                            leagueName={sel.league?.trim() || (sel.sport === 'tennis' ? 'ATP / WTA' : sel.sport === 'basket' ? 'NBA' : 'Football')} 
                            size={13} 
                            showText={true} 
                            className="text-[#f1c100] font-sans font-bold uppercase text-[9.5px]" 
                          />
                        </div>
                      </div>

                      {/* Row 2: Teams with VS */}
                      <div className="py-1 flex items-center justify-start min-w-0 w-full overflow-hidden">
                        <DualTeamLogos 
                          matchName={sel.matchName} 
                          size={17} 
                          className="w-full justify-start"
                          textClassName="font-bold text-white text-[12px] sm:text-[13px] leading-tight font-sans tracking-tight" 
                          sport={sel.sport || 'foot'}
                          score={sel.score}
                          status={sel.status || (selWin ? 'win' : selLoss ? 'loss' : 'pending')}
                        />
                      </div>

                      {/* Row 3: Prediction and Odds */}
                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-zinc-900">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-zinc-500 uppercase tracking-wider font-extrabold text-[8px] font-mono">Pari :</span>
                          <span className="text-amber-400 border border-amber-400/20 bg-amber-400/5 px-2 py-0.5 rounded font-mono font-extrabold text-[10px] leading-none">
                            ✓ {sel.betType}
                          </span>
                          {sel.score && sel.score.trim() !== "" && (
                            <span className="text-[#ffdf00] font-mono font-black text-[9.5px] bg-yellow-400/10 border border-yellow-400/20 px-1.5 py-0.5 rounded leading-none shrink-0 border-box">
                              {sel.score}
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <span className="text-[8px] text-zinc-400 font-bold uppercase font-mono leading-none">Cote :</span>
                          <span className="text-[#ffdf00] font-mono font-black text-[10.5px] bg-amber-400/5 border border-amber-400/10 px-1.5 py-0.5 rounded leading-none select-all">
                            {sel.odds.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                /* Simple Bet Selection matching stitch AI style */
                <div className="space-y-3.5">
                  {/* Team Logos, VS Badge, and Cote block (Row 2) */}
                  <div className="flex items-center justify-between gap-3 select-none">
                    <div className="flex-grow flex-1 min-w-0 font-sans">
                      <DualTeamLogos 
                        matchName={pick.matchName} 
                        size={18} 
                        className="w-full"
                        textClassName="font-bold text-white text-[13px] sm:text-[14px] leading-tight font-sans tracking-tight" 
                        sport={pick.sport}
                        score={pick.score}
                        status={pick.status as any}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 bg-zinc-950 px-2 py-0.5 rounded-sm border border-zinc-800/60 shrink-0 select-none">
                      <span className="text-[8px] text-zinc-500 font-extrabold uppercase tracking-wider">Cote.</span>
                      <span className="font-mono text-[#f7c600] text-xs font-black">{pick.odds.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Prediction Outcome Chip and Score block (Row 3) */}
                  <div className="flex items-center justify-between gap-3 font-mono">
                    <button className="bg-[#5adf8f]/10 border border-[#5adf8f]/35 px-2.5 py-1 rounded-sm text-[10px] text-[#5adf8f] font-black uppercase font-mono shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] text-left truncate hover:bg-[#5adf8f]/15 transition-all select-none">
                      {pick.betType}
                    </button>
                    
                    <div className="flex items-center gap-1.5 bg-zinc-950 px-2 py-0.5 rounded-sm border border-zinc-800/60 shrink-0 select-none">
                      <span className="text-[8px] text-zinc-500 font-extrabold uppercase tracking-wider">Score</span>
                      <span className="font-mono text-zinc-300 text-xs font-medium">{pick.score && pick.score.trim() !== "" ? pick.score : ".-."}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Expert Analyser Drawer */}
          {!isLocked && pick.analysis && (
            <p className="text-[9.5px] text-zinc-400 bg-zinc-950/45 border border-zinc-800/40 p-2.5 rounded leading-relaxed italic font-sans select-none">
              💡 {pick.analysis}
            </p>
          )}

          {/* Stake and Gains footer (Row 4) with double border dividers */}
          {!isLocked && (
            <div className="flex items-center justify-between gap-4 border-t border-zinc-800/60 pt-2.5 mt-2.5 select-none font-mono">
              <div className="flex items-center gap-2">
                {isWin ? (
                  <span className="bg-[#22c55e] text-black text-[8px] uppercase font-black px-1.5 py-0.5 rounded tracking-wider shadow-sm font-mono leading-none">
                    Gagné 🎉
                  </span>
                ) : isLoss ? (
                  <span className="bg-red-500/15 border border-red-500/35 text-red-400 text-[8px] uppercase font-black px-1.5 py-0.5 rounded tracking-wider shadow-sm font-mono leading-none">
                    Perdu ✖
                  </span>
                ) : (
                  <span className="bg-[#ffdf00]/10 text-[#ffdf00] border border-[#ffdf00]/25 text-[8px] uppercase font-black px-1.5 py-0.5 rounded animate-pulse font-mono leading-none">
                    Attente ⏳
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 bg-[#1a1a1a]/40 px-2 py-0.5 rounded-sm border border-zinc-800/60 font-mono">
                  <span className="text-[8px] text-zinc-500 font-extrabold uppercase leading-none">Mise</span>
                  <span className="font-mono text-[#f7c600] text-xs font-black leading-none">{pick.stakeUnits} €</span>
                </div>
                
                <div className={`flex items-center gap-1.5 bg-[#1a1a1a]/40 px-2 py-0.5 rounded-sm border ${isLoss ? 'border-red-500/10' : 'border-zinc-800/60'} font-mono`}>
                  <span className="text-[8px] text-zinc-500 font-extrabold uppercase leading-none font-bold">Gains</span>
                  <span className={`font-mono text-xs font-black leading-none ${isWin ? 'text-[#5adf8f]' : isLoss ? 'text-red-500/50' : 'text-[#5adf8f]'}`}>
                    {isLoss ? '0.00 €' : `${(pick.stakeUnits * pick.odds).toFixed(2)} €`}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const compileGroupedStructure = () => {
    const groups: {
      monthKey: string;
      monthText: string;
      totalUnits: number;
      totalPicks: number;
      wins: number;
      losses: number;
      weeks: {
        weekKey: number;
        weekLabel: string;
        totalUnits: number;
        totalPicks: number;
        wins: number;
        losses: number;
        picks: Pick[];
      }[];
    }[] = [];

    filteredPicks.forEach(pick => {
      const pickDate = new Date(pick.dateTime);
      const mKey = pick.dateTime.slice(0, 7);
      const wKey = getWeekNumber(pickDate);
      const wLabel = `Semaine ${wKey} (${pickDate.getFullYear()})`;

      let mGroup = groups.find(g => g.monthKey === mKey);
      if (!mGroup) {
        mGroup = {
          monthKey: mKey,
          monthText: getMonthNameFR(mKey),
          totalUnits: 0,
          totalPicks: 0,
          wins: 0,
          losses: 0,
          weeks: []
        };
        groups.push(mGroup);
      }

      let wGroup = mGroup.weeks.find(w => w.weekKey === wKey);
      if (!wGroup) {
        wGroup = {
          weekKey: wKey,
          weekLabel: wLabel,
          totalUnits: 0,
          totalPicks: 0,
          wins: 0,
          losses: 0,
          picks: []
        };
        mGroup.weeks.push(wGroup);
      }

      wGroup.picks.push(pick);
      
      const outcomeVal = pick.status === 'win' 
        ? Math.round(pick.stakeUnits * (pick.odds - 1) * 10) / 10 
        : pick.status === 'loss' 
          ? -pick.stakeUnits 
          : 0;

      // Week stats
      wGroup.totalUnits = Math.round((wGroup.totalUnits + outcomeVal) * 10) / 10;
      wGroup.totalPicks++;
      if (pick.status === 'win') wGroup.wins++;
      if (pick.status === 'loss') wGroup.losses++;

      // Month stats
      mGroup.totalUnits = Math.round((mGroup.totalUnits + outcomeVal) * 10) / 10;
      mGroup.totalPicks++;
      if (pick.status === 'win') mGroup.wins++;
      if (pick.status === 'loss') mGroup.losses++;
    });

    return groups;
  };

  const groupedData = compileGroupedStructure();

  // Sum combined current values
  const totalCurrentBankroll = agents.reduce((acc, current) => acc + current.bankrollUnits, 0);

  // HTML5 Canvas Line Chart Renderer for € Bankroll Trend
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const container = canvas.parentElement;
    if (container) {
      canvas.width = container.clientWidth * 2;
      canvas.height = 250 * 2;
      canvas.style.width = '100%';
      canvas.style.height = '250px';
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (bankrollSelectedId === 'global') {
      // Fetch chronological historical series of global consolidated bankroll
      const rawHistory = dbStore.getBankrollEvolutionData(30);
      if (rawHistory.length === 0) return;

      const width = canvas.width;
      const height = canvas.height;
      
      // Margins
      const paddingX = 80 * 2;
      const paddingY = 30 * 2;
      const graphWidth = width - paddingX * 1.5;
      const graphHeight = height - paddingY * 2;

      let allValues = rawHistory.map(h => h.total);
      let minVal = Math.min(...allValues) - 200;
      let maxVal = Math.max(...allValues) + 200;
      if (minVal < 2000) minVal = 0; // Prevent visually awkward trends

      const valRange = maxVal - minVal;

      // Clear background
      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, width, height);

      // Draw horizontal grid lines & vertical values
      const gridLines = 4;
      ctx.strokeStyle = '#222222';
      ctx.lineWidth = 1 * 2;
      ctx.font = `${9 * 2}px Inter`;
      ctx.fillStyle = '#8b8b8b';
      ctx.textAlign = 'right';
      
      for (let i = 0; i <= gridLines; i++) {
        const gridY = paddingY + (graphHeight / gridLines) * i;
        ctx.beginPath();
        ctx.moveTo(paddingX, gridY);
        ctx.lineTo(width - paddingX * 0.5, gridY);
        ctx.stroke();

        const textVal = Math.round(maxVal - (valRange / gridLines) * i);
        ctx.fillText(`${textVal} €`, paddingX - 10 * 2, gridY + 3 * 2);
      }

      // Horizontal timescale indicators
      ctx.textAlign = 'center';
      const datesIndices = [0, Math.floor(rawHistory.length * 0.5), rawHistory.length - 1];
      
      datesIndices.forEach(idx => {
        if (idx >= rawHistory.length) return;
        const x = paddingX + (graphWidth / (rawHistory.length - 1)) * idx;
        ctx.fillText(rawHistory[idx].date, x, height - paddingY * 0.4);
      });

      // Drawing curve
      ctx.beginPath();
      ctx.strokeStyle = '#f7c600';
      ctx.lineWidth = 3 * 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      rawHistory.forEach((h, index) => {
        const x = paddingX + (graphWidth / (rawHistory.length - 1)) * index;
        const y = paddingY + graphHeight - ((h.total - minVal) / valRange) * graphHeight;

        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();

      // Area fill gradient under bankroll line
      const grad = ctx.createLinearGradient(0, paddingY, 0, paddingY + graphHeight);
      grad.addColorStop(0, 'rgba(247, 198, 0, 0.25)');
      grad.addColorStop(1, 'rgba(247, 198, 0, 0.00)');
      ctx.fillStyle = grad;
      
      ctx.beginPath();
      rawHistory.forEach((h, index) => {
        const x = paddingX + (graphWidth / (rawHistory.length - 1)) * index;
        const y = paddingY + graphHeight - ((h.total - minVal) / valRange) * graphHeight;
        if (index === 0) {
          ctx.moveTo(x, paddingY + graphHeight);
          ctx.lineTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.lineTo(paddingX + graphWidth, paddingY + graphHeight);
      ctx.closePath();
      ctx.fill();
    } else {
      // Dynamic rendering of individual tipster bankroll evolution
      const initialCapital = 3333;
      let runningCapital = initialCapital;
      
      // Sort chronologically
      const sortedPicksChronological = [...picks.filter(p => p.agentId === bankrollSelectedId && p.status !== 'pending')]
        .sort((a,b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

      const capitalHistory = [{ val: initialCapital, date: 'Dépôt' }];
      sortedPicksChronological.forEach((p) => {
        const outcome = p.status === 'win' ? (p.odds * p.stakeUnits - p.stakeUnits) : -p.stakeUnits;
        runningCapital += outcome;
        capitalHistory.push({
          val: runningCapital,
          date: new Date(p.dateTime).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
        });
      });

      if (capitalHistory.length < 5) {
        const gap = 5 - capitalHistory.length;
        for (let i = 1; i <= gap; i++) {
          capitalHistory.unshift({
            val: initialCapital,
            date: 'Départ'
          });
        }
      }

      const width = canvas.width;
      const height = canvas.height;
      const paddingX = 80 * 2;
      const paddingY = 30 * 2;
      const graphWidth = width - paddingX * 1.5;
      const graphHeight = height - paddingY * 2;

      const allValues = capitalHistory.map(h => h.val);
      const minVal = Math.min(...allValues) - 50;
      const maxVal = Math.max(...allValues) + 50;
      const valRange = maxVal - minVal;

      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, width, height);

      // Draw grid lines
      ctx.strokeStyle = '#222222';
      ctx.lineWidth = 1 * 2;
      ctx.font = `${8 * 2}px Inter`;
      ctx.fillStyle = '#8b8b8b';
      ctx.textAlign = 'right';

      for (let i = 0; i <= 3; i++) {
        const gridY = paddingY + (graphHeight / 3) * i;
        ctx.beginPath();
        ctx.moveTo(paddingX, gridY);
        ctx.lineTo(width - paddingX * 0.5, gridY);
        ctx.stroke();

        const textVal = Math.round(maxVal - (valRange / 3) * i);
        ctx.fillText(`${textVal} €`, paddingX - 10 * 2, gridY + 3 * 2);
      }

      // Horizontal timescale indicators
      ctx.textAlign = 'center';
      const datesIndices = [0, Math.floor(capitalHistory.length * 0.5), capitalHistory.length - 1];
      datesIndices.forEach(idx => {
        if (idx >= capitalHistory.length) return;
        const x = paddingX + (graphWidth / (capitalHistory.length - 1)) * idx;
        ctx.fillText(capitalHistory[idx].date, x, height - paddingY * 0.4);
      });

      // Graph line
      const tipColor = bankrollSelectedId === 'foot' ? '#22c55e' : bankrollSelectedId === 'nba' ? '#f59e0b' : '#00a3ff';
      ctx.strokeStyle = tipColor;
      ctx.lineWidth = 3 * 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      capitalHistory.forEach((h, index) => {
        const x = paddingX + (graphWidth / (capitalHistory.length - 1)) * index;
        const y = paddingY + graphHeight - ((h.val - minVal) / valRange) * graphHeight;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Area fill
      const grad = ctx.createLinearGradient(0, paddingY, 0, paddingY + graphHeight);
      grad.addColorStop(0, bankrollSelectedId === 'foot' ? 'rgba(34, 197, 94, 0.15)' : bankrollSelectedId === 'nba' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(0, 163, 255, 0.15)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      capitalHistory.forEach((h, index) => {
        const x = paddingX + (graphWidth / (capitalHistory.length - 1)) * index;
        const y = paddingY + graphHeight - ((h.val - minVal) / valRange) * graphHeight;
        if (index === 0) {
          ctx.moveTo(x, paddingY + graphHeight);
          ctx.lineTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.lineTo(paddingX + graphWidth, paddingY + graphHeight);
      ctx.closePath();
      ctx.fill();
    }
  }, [picks, agents, bankrollSelectedId]);

  useEffect(() => {
    if (activeTab !== 'tipsters' || !tipsterCanvasRef.current || !selectedTipsterId) return;
    const canvas = tipsterCanvasRef.current;
    const container = canvas.parentElement;
    if (container) {
      canvas.width = container.clientWidth * 2;
      canvas.height = 180 * 2;
      canvas.style.width = '100%';
      canvas.style.height = '180px';
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Simulate steady progress or build chronological progress from settled picks for this agent
    const initialCapital = 3333;
    let runningCapital = initialCapital;
    
    // Sort chronologically
    const sortedPicksChronological = [...picks.filter(p => p.agentId === selectedTipsterId && p.status !== 'pending')]
      .sort((a,b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

    const capitalHistory = [{ val: initialCapital, date: 'Dépôt' }];
    sortedPicksChronological.forEach((p) => {
      const outcome = p.status === 'win' ? (p.odds * p.stakeUnits - p.stakeUnits) : -p.stakeUnits;
      runningCapital += outcome;
      capitalHistory.push({
        val: runningCapital,
        date: new Date(p.dateTime).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
      });
    });

    // Make sure we have at least 5 elements for a nice drawing
    if (capitalHistory.length < 5) {
      const gap = 5 - capitalHistory.length;
      for (let i = 1; i <= gap; i++) {
        capitalHistory.unshift({
          val: initialCapital,
          date: 'Départ'
        });
      }
    }

    const width = canvas.width;
    const height = canvas.height;
    const paddingX = 60 * 2;
    const paddingY = 20 * 2;
    const graphWidth = width - paddingX * 1.5;
    const graphHeight = height - paddingY * 2;

    const allValues = capitalHistory.map(h => h.val);
    const minVal = Math.min(...allValues) - 50;
    const maxVal = Math.max(...allValues) + 50;
    const valRange = maxVal - minVal;

    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, width, height);

    // Draw lines
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1 * 2;
    ctx.font = `${8 * 2}px Inter`;
    ctx.fillStyle = '#8b8b8b';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 3; i++) {
      const gridY = paddingY + (graphHeight / 3) * i;
      ctx.beginPath();
      ctx.moveTo(paddingX, gridY);
      ctx.lineTo(width - paddingX * 0.5, gridY);
      ctx.stroke();

      const textVal = Math.round(maxVal - (valRange / 3) * i);
      ctx.fillText(`${textVal} €`, paddingX - 8 * 2, gridY + 3 * 2);
    }

    // Graph line
    ctx.strokeStyle = selectedTipsterId === 'foot' ? '#22c55e' : selectedTipsterId === 'nba' ? '#f59e0b' : '#00a3ff';
    ctx.lineWidth = 2.5 * 2;
    ctx.beginPath();

    capitalHistory.forEach((h, index) => {
      const x = paddingX + (graphWidth / (capitalHistory.length - 1)) * index;
      const y = paddingY + graphHeight - ((h.val - minVal) / valRange) * graphHeight;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Area fill
    const grad = ctx.createLinearGradient(0, paddingY, 0, paddingY + graphHeight);
    grad.addColorStop(0, selectedTipsterId === 'foot' ? 'rgba(34, 197, 94, 0.15)' : selectedTipsterId === 'nba' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(0, 163, 255, 0.15)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    capitalHistory.forEach((h, index) => {
      const x = paddingX + (graphWidth / (capitalHistory.length - 1)) * index;
      const y = paddingY + graphHeight - ((h.val - minVal) / valRange) * graphHeight;
      if (index === 0) {
        ctx.moveTo(x, paddingY + graphHeight);
        ctx.lineTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.lineTo(paddingX + graphWidth, paddingY + graphHeight);
    ctx.closePath();
    ctx.fill();

  }, [activeTab, selectedTipsterId, picks]);

  return (
    <div className="min-h-screen bg-[#070707] text-white flex flex-col justify-between font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#003b21] border-b border-[#126e51] px-4 py-1.5 sm:px-6 sm:py-2.5 shrink-0 shadow-lg shadow-black/30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center">
            <span className="text-sm sm:text-base md:text-lg font-black tracking-tight flex items-center gap-1 font-sans whitespace-nowrap flex-shrink-0">
              <span className="text-white font-black">BET OF</span>
              <span className="text-[#ffdf00] font-black">THE DAY</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-4 flex-shrink-0">
            <button
              id="btn-login-header"
              onClick={onOpenLogin}
              className="text-white hover:text-[#ffdf00] text-[10px] sm:text-xs font-bold uppercase tracking-wider transition px-2 py-1 sm:px-3 sm:py-1.5 font-mono cursor-pointer"
            >
              Connexion
            </button>
            <button
              id="btn-join-header"
              onClick={onOpenRegister}
              className="bg-[#ffdf00] text-[#003b21] text-[10px] sm:text-xs font-black uppercase tracking-wider px-3 py-1.5 sm:px-4 sm:py-2 rounded hover:scale-105 transition-all duration-150 font-mono cursor-pointer shadow-[0_2px_12px_rgba(255,223,0,0.35)] whitespace-nowrap"
            >
              Rejoindre VIP
            </button>
          </div>
        </div>
      </header>

      {/* Hero Content */}
      <main className="flex-grow">
        {/* MENU NAVIGATION PUBLIC / VIP / ANALYSES (Remonté tout en premier, centré et rendu Sticky !) */}
        <section className="sticky top-[38px] sm:top-[44px] z-45 bg-[#070707]/95 backdrop-blur-md py-2 border-b border-[#1f1f1f]/50 shadow-md">
          <div className="max-w-6xl mx-auto px-2 sm:px-4">
            {/* Main Premium Green Card */}
            <div className="bg-[#025a37] text-white p-2 sm:p-2.5 rounded-xl md:rounded-2xl shadow-xl relative font-sans border border-emerald-800/20 overflow-hidden">
            
            {/* Navigation Menus Row (PC displays inline flex, mobile/tablet displays 3x2 grid) */}
            <div>
              
              {/* Desktop layout: lg and above, sits inline in 1 row for PC */}
               <div className="hidden lg:flex lg:items-center lg:justify-center gap-1.5">
                 {[
                   { id: 'picks', label: 'PUBLIC', icon: <Lock size={12} className="shrink-0" /> },
                   { id: 'vip', label: 'VIP', icon: <Award size={12} className="shrink-0" /> },
                   { id: 'broadcasts', label: 'ANALYSES', icon: <Megaphone size={12} className="shrink-0" /> },
                   { id: 'bankroll', label: 'BANKROLL', icon: <TrendingUp size={12} className="shrink-0" /> },
                   { id: 'tipsters', label: 'TIPSTERS', icon: <Users size={12} className="shrink-0" /> },
                   { id: 'history', label: 'HISTORIQUE', icon: <Folder size={12} className="shrink-0" /> },
                 ].map((item) => {
                   const isSelected = activeTab === item.id;
                   return (
                     <button
                       key={item.id}
                       onClick={() => {
                         setActiveTab(item.id as any);
                         if (item.id === 'vip') {
                           setActivePicksFilter('vip');
                           setPickTypeFilter('simple');
                         } else if (item.id === 'picks') {
                           setActivePicksFilter('all');
                           setPickTypeFilter('all');
                         } else if (item.id === 'bankroll') {
                           setBankrollSelectedId('global');
                         }
                       }}
                      className={`py-1 px-2.5 text-[10px] font-mono uppercase tracking-wider transition-all duration-150 border rounded-md cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#ffdf00] text-[#025a37] border-[#ffdf00] font-black shadow-[0_1px_5px_rgba(255,223,0,0.3)] scale-[1.01]'
                          : 'bg-[#014026] hover:bg-[#01351f] text-white/95 border-[#0d6b41]/45 hover:border-white/20 shadow-sm'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </div>

               {/* Tablet/Mobile layout: hidden on lg, 3 columns x 2 rows, ultra-compact */}
               <div className="grid grid-cols-3 lg:hidden gap-1">
                 {[
                   { id: 'picks', label: 'PUBLIC', icon: <Lock size={11} className="shrink-0" /> },
                   { id: 'vip', label: 'VIP', icon: <Award size={11} className="shrink-0" /> },
                   { id: 'broadcasts', label: 'ANALYSES', icon: <Megaphone size={11} className="shrink-0" /> },
                   { id: 'bankroll', label: 'BANKROLL', icon: <TrendingUp size={11} className="shrink-0" /> },
                   { id: 'tipsters', label: 'TIPSTERS', icon: <Users size={11} className="shrink-0" /> },
                   { id: 'history', label: 'HISTORIQUE', icon: <Folder size={11} className="shrink-0" /> },
                 ].map((item) => {
                   const isSelected = activeTab === item.id;
                   return (
                     <button
                       key={item.id}
                       onClick={() => {
                         setActiveTab(item.id as any);
                         if (item.id === 'vip') {
                           setActivePicksFilter('vip');
                           setPickTypeFilter('simple');
                         } else if (item.id === 'picks') {
                           setActivePicksFilter('all');
                           setPickTypeFilter('all');
                         } else if (item.id === 'bankroll') {
                           setBankrollSelectedId('global');
                         }
                       }}
                      className={`py-1.5 px-1 text-[8.5px] font-mono font-black uppercase tracking-wider transition-all duration-150 border rounded-md cursor-pointer text-center flex items-center justify-center gap-1 ${
                        isSelected
                          ? 'bg-[#ffdf00] text-[#025a37] border-[#ffdf00] font-black shadow-[0_1px_4px_rgba(255,223,0,0.25)]'
                          : 'bg-[#014026] hover:bg-[#01351f] text-white/95 border-[#0d6b41]/50 shadow-sm'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </div>

            </div>

          </div>
        </div>
      </section>

        {/* Carousel de Portefeuilles / Stats Row - Caché sur mobile pour coller le titre des tickets directement sous la bande verte */}
        <section className={`bg-[#0b0b0b] border-b border-[#1f1f1f] py-4 px-4 sm:px-6 relative select-none overflow-hidden ${ (activeTab === 'picks' || activeTab === 'vip') ? 'hidden md:block' : '' }`}>
          <div className="max-w-xl mx-auto relative group">
            {/* Inner Content Card */}
            <div className="bg-[#111111]/90 backdrop-blur border border-[#222] rounded-xl p-4 shadow-xl transition-all duration-300 min-h-[105px] flex flex-col justify-between">
              
              {/* Slide 0: General Consolidé */}
              {carouselIndex === 0 && (
                <div 
                  onClick={navigateToConsolidated}
                  className="animate-fadeIn space-y-1 cursor-pointer hover:opacity-90"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono tracking-widest uppercase text-[#f7c600] font-black flex items-center gap-1.5">
                      📈 CAPITAL GENERAL CONSOLIDÉ
                    </span>
                    <span className="text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                      TOTAL 3 TIPSTERS
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-white font-mono text-xl sm:text-2xl font-black tracking-tight">
                        {totalCurrentBankroll.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} €
                      </p>
                      <p className="text-[9px] text-gray-500 font-mono uppercase">Bankroll de départ : 10 000 €</p>
                    </div>
                    
                    <div className="text-right">
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${(totalCurrentBankroll >= 10000) ? 'bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/15' : 'bg-red-500/10 text-red-500 border border-red-500/15'}`}>
                        {totalCurrentBankroll >= 10000 ? '+' : ''}{((totalCurrentBankroll - 10000) / 100).toFixed(1)}% Net
                      </span>
                      <p className="text-[9px] text-gray-500 font-mono mt-1">Paris Pronostiqués: {picks.length}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Slide 1: Frank */}
              {carouselIndex === 1 && (
                <div 
                  onClick={() => navigateToTipster('foot')}
                  className="animate-fadeIn space-y-1 cursor-pointer hover:opacity-90"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <img referrerPolicy="no-referrer" src={(agents.find(a => a.id === 'foot') || agents[0])?.avatar} alt={(agents.find(a => a.id === 'foot') || agents[0])?.name} className="w-5 h-5 rounded-full object-cover border border-gray-800" />
                       <span className="text-[10px] font-mono tracking-widest uppercase text-[#f7c600] font-black">
                         {(agents.find(a => a.id === 'foot') || agents[0])?.name} (TIPSTER 1)
                       </span>
                    </div>
                    <span className="text-[9px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                      🔥 TIPSTER VIP 1
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-white font-mono text-xl sm:text-2xl font-black tracking-tight">
                        {(agents.find(a => a.id === 'foot') || agents[0])?.bankrollUnits.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} €
                      </p>
                      <p className="text-[9px] text-gray-500 font-mono uppercase">Départ : 3 333 € | Réussite : {(agents.find(a => a.id === 'foot') || agents[0])?.successRate}%</p>
                    </div>
                    
                    <div className="text-right space-y-1">
                      <div className="flex justify-end gap-1">
                        {picks.filter(p => p.agentId === 'foot' && p.status !== 'pending').slice(0, 5).reverse().map((p, idx) => (
                          <span key={idx} className={`w-3.5 h-3.5 rounded-full text-[8px] font-mono font-bold flex items-center justify-center border ${p.status === 'win' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                            {p.status === 'win' ? 'V' : 'D'}
                          </span>
                        ))}
                      </div>
                      <p className="text-[9px] text-gray-500 font-mono mt-1">Forme Recente (5 matches)</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Slide 2: Andy */}
              {carouselIndex === 2 && (
                <div 
                  onClick={() => navigateToTipster('nba')}
                  className="animate-fadeIn space-y-1 cursor-pointer hover:opacity-90"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <img referrerPolicy="no-referrer" src={(agents.find(a => a.id === 'nba') || agents[1])?.avatar} alt={(agents.find(a => a.id === 'nba') || agents[1])?.name} className="w-5 h-5 rounded-full object-cover border border-gray-800" />
                       <span className="text-[10px] font-mono tracking-widest uppercase text-[#f7c600] font-black">
                         {(agents.find(a => a.id === 'nba') || agents[1])?.name} (TIPSTER 2)
                       </span>
                    </div>
                    <span className="text-[9px] bg-orange-500/10 border border-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                      ⚡ TIPSTER VIP 2
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-white font-mono text-xl sm:text-2xl font-black tracking-tight">
                        {(agents.find(a => a.id === 'nba') || agents[1])?.bankrollUnits.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} €
                      </p>
                      <p className="text-[9px] text-gray-500 font-mono uppercase">Départ : 3 333 € | Réussite : {(agents.find(a => a.id === 'nba') || agents[1])?.successRate}%</p>
                    </div>
                    
                    <div className="text-right space-y-1">
                      <div className="flex justify-end gap-1">
                        {picks.filter(p => p.agentId === 'nba' && p.status !== 'pending').slice(0, 5).reverse().map((p, idx) => (
                          <span key={idx} className={`w-3.5 h-3.5 rounded-full text-[8px] font-mono font-bold flex items-center justify-center border ${p.status === 'win' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                            {p.status === 'win' ? 'V' : 'D'}
                          </span>
                        ))}
                      </div>
                      <p className="text-[9px] text-gray-500 font-mono mt-1">Forme Recente (5 matches)</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Slide 3: Marie */}
              {carouselIndex === 3 && (
                <div 
                  onClick={() => navigateToTipster('safe')}
                  className="animate-fadeIn space-y-1 cursor-pointer hover:opacity-90"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <img referrerPolicy="no-referrer" src={(agents.find(a => a.id === 'safe') || agents[2])?.avatar} alt={(agents.find(a => a.id === 'safe') || agents[2])?.name} className="w-5 h-5 rounded-full object-cover border border-gray-800" />
                       <span className="text-[10px] font-mono tracking-widest uppercase text-[#f7c600] font-black">
                         {(agents.find(a => a.id === 'safe') || agents[2])?.name} (TIPSTER 3)
                       </span>
                    </div>
                    <span className="text-[9px] bg-purple-500/10 border border-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                      💎 TIPSTER VIP 3
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-white font-mono text-xl sm:text-2xl font-black tracking-tight">
                        {(agents.find(a => a.id === 'safe') || agents[2])?.bankrollUnits.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} €
                      </p>
                      <p className="text-[9px] text-gray-500 font-mono uppercase">Départ : 3 334 € | Réussite : {(agents.find(a => a.id === 'safe') || agents[2])?.successRate}%</p>
                    </div>
                    
                    <div className="text-right space-y-1">
                      <div className="flex justify-end gap-1">
                        {picks.filter(p => p.agentId === 'safe' && p.status !== 'pending').slice(0, 5).reverse().map((p, idx) => (
                          <span key={idx} className={`w-3.5 h-3.5 rounded-full text-[8px] font-mono font-bold flex items-center justify-center border ${p.status === 'win' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                            {p.status === 'win' ? 'V' : 'D'}
                          </span>
                        ))}
                      </div>
                      <p className="text-[9px] text-gray-500 font-mono mt-1">Forme Recente (5 matches)</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Slide Nav Indicators dots */}
              <div className="flex items-center justify-center gap-1.5 mt-2 border-t border-[#1a1a1a] pt-2">
                {[0, 1, 2, 3].map((idx) => {
                  const titles = ["Consolidé", "Frank (1)", "Andy (2)", "Marie (3)"];
                  return (
                    <button
                      key={idx}
                      onClick={() => setCarouselIndex(idx)}
                      className={`h-1 rounded transition-all duration-150 cursor-pointer ${carouselIndex === idx ? 'w-8 bg-[#f7c600]' : 'w-1.5 bg-gray-600 hover:bg-gray-400'}`}
                      title={titles[idx]}
                    />
                  );
                })}
              </div>

            </div>

            {/* Micro Left & Right Nav Buttons inside hovering state */}
            <button
              onClick={() => setCarouselIndex((prev) => (prev - 1 + 4) % 4)}
              className="absolute left-[-24px] top-[40%] translate-y-[-50%] bg-[#111] hover:bg-[#ffdf00] hover:text-black text-gray-400 border border-[#222] p-1 rounded-full cursor-pointer transition opacity-0 group-hover:opacity-100 duration-150 shadow shadow-black"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setCarouselIndex((prev) => (prev + 1) % 4)}
              className="absolute right-[-24px] top-[40%] translate-y-[-50%] bg-[#111] hover:bg-[#ffdf00] hover:text-black text-gray-400 border border-[#222] p-1 rounded-full cursor-pointer transition opacity-0 group-hover:opacity-100 duration-150 shadow shadow-black"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </section>



        {/* CAROUSEL HORIZONTAL DES ANALYSES & FLASHS INFOS */}
        {recentBroadcasts.length > 0 && (
          <section className="max-w-6xl mx-auto px-6 pt-8 pb-2">
            <div className="flex items-center justify-between border-b border-[#222]/60 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Volume2 className="text-[#f7c600]" size={16} />
                <h3 className="text-xs font-bold uppercase tracking-widest text-white font-mono">
                  📢 INFOS & ANALYSES
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('broadcasts-carousel-track');
                    if (el) el.scrollBy({ left: -300, behavior: 'smooth' });
                  }}
                  className="bg-[#ffdf00] text-black border border-[#ffdf00] p-1.5 rounded-full cursor-pointer transition shadow hover:bg-[#ffdf00]/90 flex items-center justify-center font-bold"
                  title="Précédent"
                >
                  <ChevronLeft size={12} className="stroke-[3px]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('broadcasts-carousel-track');
                    if (el) el.scrollBy({ left: 300, behavior: 'smooth' });
                  }}
                  className="bg-[#ffdf00] text-black border border-[#ffdf00] p-1.5 rounded-full cursor-pointer transition shadow hover:bg-[#ffdf00]/90 flex items-center justify-center font-bold"
                  title="Suivant"
                >
                  <ChevronRight size={12} className="stroke-[3px]" />
                </button>
              </div>
            </div>

            {/* Horizontal Track Container */}
            <div 
              id="broadcasts-carousel-track"
              className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent snap-x scroll-smooth"
            >
              {recentBroadcasts.map((b) => {
                const isVIP = !b.isPublic;
                const author = agents.find(ag => ag.id === b.agentId);
                
                return (
                  <div 
                    key={b.id}
                    onClick={() => {
                      if (isVIP) {
                        setShowVIPTeaserDialog(true);
                      } else {
                        setSelectedBroadcastDetails(b);
                      }
                    }}
                    className="w-[280px] sm:w-[320px] flex-shrink-0 bg-[#111] border border-[#222] hover:border-[#f7c600]/30 rounded-xl overflow-hidden shadow-lg hover:shadow-black/70 transition-all duration-200 snap-start flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      {/* Standardized small Thumbnail */}
                      <div className="relative h-32 bg-black/80 border-b border-[#222]/80 overflow-hidden flex items-center justify-center">
                        {b.imageUrl ? (
                          <img 
                            referrerPolicy="no-referrer"
                            src={b.imageUrl} 
                            alt={b.title} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-[#ffdf00]/40 font-mono gap-1.5">
                            <Volume2 size={30} className="animate-pulse" />
                            <span className="text-[10px] uppercase font-bold tracking-widest">BET OF THE DAY</span>
                          </div>
                        )}
                        
                        {/* Visibility label in top-corner */}
                        <div className="absolute top-2.5 right-2.5 z-10">
                          {isVIP ? (
                            <span className="bg-green-500 text-white font-mono font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow shadow-black border border-green-400/20">
                              👑 VIP 🔒
                            </span>
                          ) : (
                            <span className="bg-[#ffdf00] text-black font-mono font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow shadow-black">
                              🔓 GRATUIT
                            </span>
                          )}
                        </div>

                        {/* Author/Tipster Badge */}
                        <div className="absolute bottom-2.5 left-2.5 z-10 bg-black/70 backdrop-blur-sm border border-[#222] text-white px-2 py-0.5 rounded text-[8.5px] font-mono leading-none flex items-center gap-1">
                          👤 {author ? author.name : 'Général / Global'}
                        </div>
                      </div>

                      {/* Info body */}
                      <div className="p-4 space-y-2 text-left">
                        <div className="flex items-center justify-between text-[8px] text-gray-500 font-mono">
                          <span>COMMUNIQUÉ</span>
                          <span>{new Date(b.dateTime).toLocaleDateString('fr-FR')}</span>
                        </div>
                        <h4 className="text-xs font-mono font-bold text-white uppercase tracking-tight line-clamp-1 hover:text-[#ffdf00] transition">
                          {b.title}
                        </h4>
                        <p className="text-[11px] text-gray-400 font-sans leading-relaxed line-clamp-2">
                          {b.content}
                        </p>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="p-4 pt-0">
                      {isVIP ? (
                        <button
                          type="button"
                          onClick={() => {
                            setShowVIPTeaserDialog(true);
                          }}
                          className="w-full bg-[#162a1c] hover:bg-green-500/20 text-[#22c55e] hover:text-white border border-green-500/25 py-1.5 rounded text-[10px] font-mono font-black uppercase tracking-wider text-center cursor-pointer transition"
                        >
                          🔒 Débloquer VIP
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBroadcastDetails(b);
                          }}
                          className="w-full bg-black hover:bg-[#ffdf00] text-gray-300 hover:text-black border border-[#222]/85 hover:border-[#ffdf00] py-1.5 rounded text-[10px] font-mono font-black uppercase tracking-wider text-center cursor-pointer transition"
                        >
                          💻 Consulter l'Info
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

          {activeTab === 'picks' && (
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-2 sm:pt-4 pb-8 space-y-8">
              {/* Active Public Bets Section */}
              <div className="space-y-6">
              {/* Elegant Encapsulating Border Frame with title and two interactive filter rows, compacted and organized together */}
              <div className="relative z-10 bg-[#070707] py-1.5 -mx-4 px-4 sm:-mx-6 sm:px-6">
                <div className="bg-[#111111] border border-[#1b6144]/40 p-2 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3 shadow-md shadow-black/35 font-mono max-w-6xl mx-auto">
                  {/* Top line of controls */}
                  <div className="flex flex-row items-center justify-between pb-1 sm:pb-3 border-b border-white/5 w-full">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                        <span className="w-1.5 h-3 bg-[#ffdf00] inline-block rounded-xs"></span>
                        Paris du {new Date().toLocaleDateString('fr-FR')}
                      </h3>
                      
                      {/* Socials - compact next to title */}
                      <div className="flex items-center gap-1 bg-[#1a1a1a] border border-[#222] rounded-md px-1 py-0.5 shadow-inner">
                        <a href="https://t.me/betofday" target="_blank" rel="noopener noreferrer" className="p-1 rounded text-[#229ED9] hover:bg-[#229ED9]/15 transition-all" title="Notre Telegram">
                          <Send size={11} className="rotate-[-25deg] translate-x-[0.5px]" />
                        </a>
                        <a href="https://facebook.com/betofday" target="_blank" rel="noopener noreferrer" className="p-1 rounded text-[#1877F2] hover:bg-[#1877F2]/15 transition-all" title="Notre Facebook">
                          <Facebook size={11} />
                        </a>
                        <a href="https://twitter.com/betofday" target="_blank" rel="noopener noreferrer" className="p-1 rounded text-white/90 hover:bg-white/10 transition-all font-sans text-[8px] tracking-tighter" title="Notre X (Twitter)">
                          X
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Type Filters lined up close below the title block */}
                  <div className="flex flex-col gap-1.5 w-full pt-0.5">
                    
                    {/* MOBILE/TABLET VIEW: Smooth horizontal scrolling selector bar */}
                    <div className="md:hidden w-full select-none">
                      <div 
                        ref={visitorFiltersRef}
                        onMouseEnter={() => { visitorFiltersPaused.current = true; }}
                        onMouseLeave={() => { visitorFiltersPaused.current = false; }}
                        onTouchStart={() => { visitorFiltersPaused.current = true; }}
                        onTouchEnd={() => { visitorFiltersPaused.current = false; }}
                        className="flex gap-1.5 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none shrink-0 flex-nowrap w-full"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('all');
                            setPickTypeFilter('all');
                          }}
                          className={`px-3 py-1.5 rounded-md text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                            activePicksFilter === 'all' && pickTypeFilter === 'all'
                              ? 'bg-white text-black border-white shadow-sm font-black'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          Tous ({activePublicPicks.length + activeVipPicks.length})
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('free');
                            setPickTypeFilter('simple');
                          }}
                          className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                            activePicksFilter === 'free' && pickTypeFilter === 'simple'
                              ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          🎯 Simple Public ({activePublicPicks.filter(p => p.pickType !== 'combiné').length})
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('free');
                            setPickTypeFilter('combi');
                          }}
                          className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                            activePicksFilter === 'free' && pickTypeFilter === 'combi'
                              ? 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30 font-black shadow-[0_0_12px_rgba(34,197,94,0.15)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          🔗 Combiné Public ({activePublicPicks.filter(p => p.pickType === 'combiné').length})
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('vip');
                            setPickTypeFilter('simple');
                          }}
                          className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                            activePicksFilter === 'vip' && pickTypeFilter === 'simple'
                              ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          💎 Simple VIP ({activeVipPicks.filter(p => p.pickType !== 'combiné').length})
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('vip');
                            setPickTypeFilter('combi');
                          }}
                          className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                            activePicksFilter === 'vip' && pickTypeFilter === 'combi'
                              ? 'bg-[#22c55e] text-white border-[#22c55e] font-black shadow-[0_0_12px_rgba(34,197,94,0.25)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          👑 Combiné VIP ({activeVipPicks.filter(p => p.pickType === 'combiné').length})
                        </button>
                      </div>
                    </div>

                    {/* DESKTOP VIEW: High-contrast professional horizontal flex layout */}
                    <div className="hidden md:flex flex-row items-center gap-2 select-none">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1 shrink-0">
                        ⚡ TYPE DE PARI :
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('all');
                            setPickTypeFilter('all');
                          }}
                          className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                            activePicksFilter === 'all' && pickTypeFilter === 'all'
                              ? 'bg-white text-black border-white font-black shadow-sm'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          Tous ({activePublicPicks.length + activeVipPicks.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('free');
                            setPickTypeFilter('simple');
                          }}
                          className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                            activePicksFilter === 'free' && pickTypeFilter === 'simple'
                              ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          🎯 Simple Public ({activePublicPicks.filter(p => p.pickType !== 'combiné').length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('free');
                            setPickTypeFilter('combi');
                          }}
                          className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                            activePicksFilter === 'free' && pickTypeFilter === 'combi'
                              ? 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30 font-black shadow-[0_0_12px_rgba(34,197,94,0.15)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          🔗 Combiné Public ({activePublicPicks.filter(p => p.pickType === 'combiné').length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('vip');
                            setPickTypeFilter('simple');
                          }}
                          className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                            activePicksFilter === 'vip' && pickTypeFilter === 'simple'
                              ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          💎 Simple VIP ({activeVipPicks.filter(p => p.pickType !== 'combiné').length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePicksFilter('vip');
                            setPickTypeFilter('combi');
                          }}
                          className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                            activePicksFilter === 'vip' && pickTypeFilter === 'combi'
                              ? 'bg-[#22c55e] text-white border-[#22c55e] font-black shadow-[0_0_12px_rgba(34,197,94,0.25)]'
                              : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                          }`}
                        >
                          👑 Combiné VIP ({activeVipPicks.filter(p => p.pickType === 'combiné').length})
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
              
              {(() => {
                  let list: { pick: Pick; isLocked: boolean }[] = [];
                  if (activePicksFilter === 'all' || activePicksFilter === 'free') {
                    list = [...list, ...activePublicPicks.map(p => ({ pick: p, isLocked: false }))];
                  }
                  if (activePicksFilter === 'all' || activePicksFilter === 'vip') {
                    list = [...list, ...activeVipPicks.map(p => ({ pick: p, isLocked: true }))];
                  }

                  // Chronological order sorting (ascending from oldest to newest)
                  list.sort((a, b) => new Date(a.pick.dateTime).getTime() - new Date(b.pick.dateTime).getTime());

                  // Apply type filtering
                  let filteredList = list;
                  if (pickTypeFilter === 'simple') {
                    filteredList = list.filter(item => item.pick.pickType !== 'combiné');
                  } else if (pickTypeFilter === 'combi') {
                    filteredList = list.filter(item => item.pick.pickType === 'combiné');
                  }

                  if (filteredList.length > 0) {
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start text-left w-full mx-auto justify-center max-w-6xl">
                        {filteredList.map(({ pick, isLocked }) => (
                          <div key={pick.id} className="w-full self-start">
                            {renderPickItem(pick, isLocked)}
                          </div>
                        ))}
                      </div>
                    );
                  } else {
                    return (
                      <div className="bg-[#111111]/80 p-10 border border-[#222]/85 rounded-xl text-center space-y-3 shadow-[0_10px_25px_rgba(0,0,0,0.5)]">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 mb-1 animate-pulse font-bold text-lg">
                          ⏳
                        </div>
                        <p className="text-xs font-extrabold text-[#f7c600] uppercase tracking-wider font-mono">pas de pari encore  analyse en cours</p>
                        <p className="text-[11px] text-gray-400 max-w-sm mx-auto leading-relaxed font-mono">
                          Nos analystes étudient actuellement les cotes de la journée pour vous proposer un pronostic de qualité.
                        </p>
                      </div>
                    );
                  }
                })()}
            </div>

            {/* Grid 2-column + 1-column sidebar split layout for Past bets and side information below Active Bets */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
              {/* Columns 1 & 2: Past Public Bets Section */}
              <div className="lg:col-span-2 space-y-6">
                {/* Past Public Bets Section (Les paris passés) with a fine green border */}
                <div className="border border-[#222] rounded-xl p-5 bg-[#111111]/40 space-y-4 shadow-lg animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#222]/60 pb-3">
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center gap-2 font-mono">
                      <span className="w-1.5 h-3 bg-gray-500 inline-block font-mono"></span>
                      Les derniers paris
                    </h3>
                    <div className="flex items-center gap-2 font-mono text-[9px]">
                      <span className="bg-[#ffdf00]/10 text-[#ffdf00] border border-[#ffdf00]/25 px-2 py-0.5 rounded font-bold uppercase">
                        paris public {activePublicPicks.length}
                      </span>
                      <span className="bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/25 px-2 py-0.5 rounded font-bold uppercase">
                        paris vip {activeVipPicks.length}
                      </span>
                    </div>
                  </div>

                  {pastPublicPicks.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start justify-center">
                      {pastPublicPicks.map((pick) => renderPickItem(pick, false))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-gray-500 font-mono">
                      Aucun historique de pari public archivé pour le moment.
                    </div>
                  )}
                </div>
              </div>

              {/* Column 3: Sidebar block: Capital Trend & Information broadcasts */}
              <div className="space-y-8">
                {/* Real-time Bankroll Graphics */}
                <div className="bg-[#111111] border border-[#222] rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs uppercase tracking-wider font-bold font-mono text-white flex items-center gap-2">
                      📈 Suivi du Capital
                    </span>
                    <span className="text-[9px] bg-[#f7c600]/10 text-[#f7c600] border border-[#f7c600]/20 px-1.5 py-0.5 rounded font-mono font-bold">
                      Evolution
                    </span>
                  </div>
                  
                  {/* Responsive HTML5 canvas mount point */}
                  <div className="relative w-full overflow-hidden bg-black rounded border border-[#222]">
                    <canvas ref={canvasRef}></canvas>
                  </div>
                  <p className="text-[9px] text-[#9ca3af] mt-2 font-mono leading-relaxed">
                    Représentation graphique transparente de notre bankroll depuis le point zéro de départ (10 000 euros). Mis à jour à chaque validation.
                  </p>
                </div>

                {/* Broadcast lists / Actus */}
                <div className="bg-[#111111] border border-[#222] rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#222] pb-3 mb-2">
                    <div className="flex items-center gap-2">
                      <Volume2 size={16} className="text-[#f7c600]" />
                      <span className="text-xs uppercase tracking-wider font-bold font-mono text-white">Fils d'Actualités</span>
                    </div>
                    <span className="text-[9px] bg-red-500/15 text-red-500 font-mono px-1.5 py-0.5 rounded animate-pulse font-black uppercase tracking-tight">Direct</span>
                  </div>

                  {broadcasts.length > 0 ? (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                      {broadcasts.map(b => {
                        const isVIP = !b.isPublic;
                        return (
                          <div 
                            key={b.id} 
                            onClick={() => {
                              if (isVIP) {
                                setShowVIPTeaserDialog(true);
                              } else {
                                setSelectedBroadcastDetails(b);
                              }
                            }}
                            className="border-b border-[#222]/55 pb-2.5 last:border-b-0 space-y-1 cursor-pointer hover:bg-white/[0.03] p-1.5 rounded transition"
                          >
                            <div className="flex items-center justify-between text-[8px] font-mono leading-none">
                              <span className="text-gray-500">{new Date(b.dateTime).toLocaleDateString('fr-FR')}</span>
                              {isVIP ? (
                                <span className="text-green-500 font-black">👑 VIP 🔒</span>
                              ) : (
                                <span className="text-[#f7c600] font-black">🔓 PUBLIC</span>
                              )}
                            </div>
                            <h4 className="text-[11px] font-bold text-white uppercase font-mono tracking-tight hover:text-[#ffdf00] transition line-clamp-1">
                              {b.title}
                            </h4>
                            <p className="text-[10px] text-gray-400 font-sans line-clamp-2 leading-relaxed">
                              {b.content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-[10px] text-gray-500 font-mono">
                      Aucune actualité diffusée.
                    </div>
                  )}
                </div>
              </div>
            </div>
        </section>
      )}

        {activeTab === 'vip' && (
          <section className="max-w-6xl mx-auto px-6 py-6 space-y-6">
            {/* Header Tipster Selector */}
            <div className="bg-[#111111] border border-[#222] p-5 rounded-lg">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] mb-3 font-mono">
                👑 ANALYSES ET PRONOSTICS EXCLUSIFS VIP — SÉLECTIONNEZ UN TIPSTER :
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {agents.map((ag) => (
                  <button
                    key={ag.id}
                    onClick={() => setSelectedTipsterId(ag.id)}
                    className={`flex items-center justify-between p-3.5 rounded-lg border transition font-mono ${
                      selectedTipsterId === ag.id
                        ? 'bg-[#ffdf00]/10 border-[#ffdf00] text-white font-black'
                        : 'bg-black/35 border-[#222]/85 text-gray-400 hover:text-white hover:border-[#444]'
                    }`}
                  >
                    <div className="flex items-center space-x-2 text-left">
                      <img referrerPolicy="no-referrer" src={ag.avatar} className="w-8 h-8 rounded-full border border-gray-800 object-cover" />
                      <div>
                        <p className="text-xs uppercase font-extrabold leading-none">{ag.name}</p>
                        <p className="text-[9px] text-[#f7c600] mt-1 font-bold">
                          {ag.specialty}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs">👑</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Split */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {/* Active VIP Bets Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#222]/60 pb-3">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-[#f5c71a] flex items-center gap-2 font-mono">
                      🔒 Paris VIP Actifs - {(agents.find(a => a.id === selectedTipsterId))?.name}
                    </h3>
                  </div>

                  {(() => {
                    const tipsterPicks = picks.filter(p => p.agentId === selectedTipsterId)
                      .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
                    const pendingTipsterPicks = tipsterPicks.filter(p => p.status === 'pending');
                    const pastTipsterPicks = tipsterPicks.filter(p => p.status !== 'pending');

                    return (
                      <div className="space-y-6">
                        {pendingTipsterPicks.length > 0 ? (
                          <div className="space-y-5">
                            {pendingTipsterPicks.map((pick) => renderPickItem(pick, !pick.isPublic))}
                          </div>
                        ) : (
                          <div className="bg-[#111111]/80 p-10 border border-[#222]/85 rounded-xl text-center space-y-3 shadow-[0_10px_25px_rgba(0,0,0,0.5)]">
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 mb-1 animate-pulse font-bold text-lg">
                              ⏳
                            </div>
                            <p className="text-xs font-extrabold text-[#f7c600] uppercase tracking-wider font-mono">pas de pari encore  analyse en cours</p>
                            <p className="text-[11px] text-gray-400 max-w-sm mx-auto leading-relaxed font-mono">
                              Nos analystes étudient actuellement les cotes de la journée pour vous proposer un pronostic de qualité.
                            </p>
                          </div>
                        )}

                        {/* Past Bets with fine green border */}
                        <div className="border border-green-500/30 rounded-xl p-5 bg-[#111111]/40 space-y-4 shadow-lg animate-fadeIn">
                          <div className="border-b border-[#222]/60 pb-3">
                            <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#22c55e] flex items-center gap-2 font-mono">
                              <span className="w-1.5 h-3 bg-green-500 inline-block"></span>
                              📂 Portfolio : Paris Archivés
                            </h3>
                          </div>

                          {pastTipsterPicks.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 items-start justify-center">
                              {pastTipsterPicks.map((pick) => renderPickItem(pick, !pick.isPublic))}
                            </div>
                          ) : (
                            <div className="text-center py-6 text-xs text-gray-500 font-mono">
                              Aucun historique archivé pour ce tipster pour le moment.
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Sidebar Tipster Info Card */}
              <div className="space-y-6">
                {(() => {
                  const ag = agents.find(a => a.id === selectedTipsterId) || agents[0];
                  if (!ag) return null;
                  return (
                    <div className="bg-gradient-to-b from-[#141414] to-black border border-[#222] p-5 rounded-lg space-y-4 shadow-xl">
                      <div className="flex items-center gap-3 border-b border-[#222]/60 pb-4">
                        <img referrerPolicy="no-referrer" src={ag.avatar} alt={ag.name} className="w-12 h-12 rounded-full border-2 border-[#ffdf00] object-cover" />
                        <div>
                          <h4 className="text-sm font-bold font-mono text-white uppercase">{ag.name}</h4>
                          <span className="text-[10px] bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/25 px-2 py-0.2 rounded font-mono font-bold uppercase">
                            Expert Recrue VIP
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-center py-2">
                        <div className="bg-black/40 border border-[#222] p-2 rounded">
                          <span className="text-[8.5px] text-gray-500 block uppercase font-mono">Réussite</span>
                          <span className="text-sm font-black text-[#22c55e] font-mono">{ag.successRate}%</span>
                        </div>
                        <div className="bg-black/40 border border-[#222] p-2 rounded">
                          <span className="text-[8.5px] text-gray-500 block uppercase font-mono">Régularité</span>
                          <span className="text-sm font-black text-[#ffdf00] font-mono">{ag.streak}</span>
                        </div>
                      </div>

                      <p className="text-xs text-gray-400 leading-relaxed font-sans border-b border-[#222]/60 pb-3">
                        {ag.description}
                      </p>

                      <div className="space-y-3">
                        <h5 className="text-[10px] font-mono font-bold text-gray-300 uppercase tracking-widest">🌟 AVANTAGES INCLUS</h5>
                        <ul className="text-[11px] text-gray-300 font-mono space-y-2.5">
                          <li className="flex gap-2">
                            <span className="text-[#ffdf00]">✔</span>
                            <span>Pronostics en live et combinés sélectifs de {ag.specialty}.</span>
                          </li>
                          <li className="flex gap-2">
                            <span className="text-[#ffdf00]">✔</span>
                            <span>Mise en unités unitaires transparentes.</span>
                          </li>
                          <li className="flex gap-2">
                            <span className="text-[#ffdf00]">✔</span>
                            <span>Assistance via chat privé d'administration.</span>
                          </li>
                        </ul>
                        <button
                          onClick={onOpenRegister}
                          className="w-full mt-2 py-2.5 bg-[#f7c600] hover:bg-yellow-500 text-black font-black text-xs uppercase tracking-wider rounded font-mono hover:scale-102 transition shadow-xl cursor-pointer"
                        >
                          Créer un Compte Privé
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'bankroll' && (
          <section id="bankroll-section-view" className="max-w-6xl mx-auto px-6 py-6 space-y-8 animate-fadeIn">
            {/* Bankroll portfolio selector tabs */}
            <div className="flex flex-col sm:flex-row bg-[#111111] p-4 rounded-lg border border-[#222] gap-3">
              <span className="text-gray-400 text-xs font-mono self-center font-bold uppercase sm:mr-1">Portefeuille :</span>
              <div className="grid grid-cols-2 lg:flex lg:flex-wrap gap-2 flex-grow">
                <button
                  onClick={() => setBankrollSelectedId('global')}
                  className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                    bankrollSelectedId === 'global'
                      ? 'bg-[#ffdf00] text-black border-[#ffdf00]' 
                      : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                  }`}
                >
                  📈 bankroll générale
                </button>
                <button
                  onClick={() => setBankrollSelectedId('foot')}
                  className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                    bankrollSelectedId === 'foot'
                      ? 'bg-[#ffdf00]/10 text-[#ffdf00] border-[#ffdf00]' 
                      : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                  }`}
                >
                  👤 tipster frank
                </button>
                <button
                  onClick={() => setBankrollSelectedId('nba')}
                  className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                    bankrollSelectedId === 'nba'
                      ? 'bg-[#ffdf00]/10 text-[#ffdf00] border-[#ffdf00]' 
                      : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                  }`}
                >
                  👤 tipster andy
                </button>
                <button
                  onClick={() => setBankrollSelectedId('safe')}
                  className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                    bankrollSelectedId === 'safe'
                      ? 'bg-[#ffdf00]/10 text-[#ffdf00] border-[#ffdf00]' 
                      : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                  }`}
                >
                  👤 tipster marie
                </button>
              </div>
            </div>

            <div className="bg-[#111111] border border-[#222] rounded-lg p-5">
              <div className="flex items-center justify-between mb-4 border-b border-[#222] pb-3">
                <span className="text-xs uppercase tracking-wider font-extrabold font-mono text-[#f7c600] flex items-center gap-2">
                  📈 ÉVOLUTION DU CAPITAL {bankrollSelectedId === 'global' ? '(3 TIPSTERS)' : `DE ${(agents.find(a => a.id === bankrollSelectedId))?.name || 'L\'EXPERTE'}`} 
                  ({bankrollSelectedId === 'global' ? 'BASE : 10 000 €' : 'BASE : 3 333 €'})
                </span>
                <span className="text-[10px] bg-green-500/10 text-[#22c55e] border border-green-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase">
                  Stats Réelles Validées
                </span>
              </div>
              
              {/* Responsive HTML5 canvas mount point */}
              <div className="relative w-full overflow-hidden bg-black rounded border border-[#222]/85 p-4">
                <canvas ref={canvasRef}></canvas>
              </div>
              <p className="text-[10.5px] text-gray-400 font-mono mt-3 text-center leading-relaxed">
                ÉVOLUTION DU CAPITAL des 3 tipsters
              </p>
            </div>

            {/* Custom Bankroll Portfolio Strategic Explainer */}
            {(() => {
              const currentBankrollId = bankrollSelectedId;
              const isGlobal = currentBankrollId === 'global';
              const agentDetails = agents.find(a => a.id === currentBankrollId);
              
              // Custom calculated metrics for display depth
              const label = isGlobal ? 'Portefeuille Général' : `Portefeuille de ${agentDetails?.name}`;
              const specialtyText = isGlobal ? 'Multi-sports Consolidation' : agentDetails?.specialty;
              const initialCapital = isGlobal ? 10000 : 3333;
              const currentBalance = isGlobal ? 10000 + agents.reduce((acc, a) => acc + (a.bankrollUnits - (a.id === 'safe' ? 3334 : 3333)), 0) : (agentDetails?.bankrollUnits || 3333);
              const profitNet = currentBalance - initialCapital;
              const hasSettledPicks = picks.some(p => p.status !== 'pending' && (isGlobal ? true : p.agentId === currentBankrollId));
              const roiVal = hasSettledPicks ? (isGlobal ? 11.2 : (agentDetails?.roi || 8.4)) : 0;
              const successVal = hasSettledPicks ? (isGlobal ? 68 : (agentDetails?.successRate || 65)) : 0;
              const totalDraftedPicks = picks.filter(p => isGlobal ? true : p.agentId === currentBankrollId).length;
              
              // Custom text segments explaining risk parameters in high depth as requested
              let descriptionText = "";
              let strategyTitle = "";
              let riskExposureText = "";
              let averageStakeText = "";
              let maxDrawdownText = "";
              
              if (isGlobal) {
                strategyTitle = "🔒 SYNERGIE DE DIVERSIFICATION MULTI-COMPTES (3 BANQUES)";
                descriptionText = "Ce portefeuille consolide de manière indissociable les 3 comptes de trading. Le capital de 10 000 € est segmenté en 3 fractions d'allocation équitables de 33.3%, confiées individuellement à Frank, Andy et Marie. L'objectif de cette structure est d'atténuer le coefficient de variance (les 'drawdowns') en corrélant des sports exclusifs l'un de l'autre (Football européen, Basketball NBA, Doubles combinés de sécurité).";
                riskExposureText = "Faible à Modérée (Co-dépendance minimisée)";
                averageStakeText = "2.8% consolidé par conseil";
                maxDrawdownText = "-5.4% historiques depuis initialisation";
              } else if (currentBankrollId === 'foot') {
                strategyTitle = "⚽ STRATÉGIE DE VALUE BETTING & UNICITÉ DE MISE (FRANK)";
                descriptionText = "Frank pilote son allocation avec une rigueur absolue basée sur l'arbitrage mathématique d'écarts de cotes (Value Betting). Sa règle d'or est le flat staking conventionnel : il applique strictement une mise de 2 à 3 unités fixes (entre 20 € et 30 € par pari) pour absorber en douceur les biais statistiques inhérents aux ligues de football majeures (Ligue 1, Premier League, Champions League).";
                riskExposureText = "Modérée et stable (Strict Flat Betting)";
                averageStakeText = "2.5% du capital (Mise fixe)";
                maxDrawdownText = "-6.2% maximum enregistré";
              } else if (currentBankrollId === 'nba') {
                strategyTitle = "🏀 DYNAMIQUE KELLY PARTIEL & VALEUR INDIVIDUELLE (ANDY)";
                descriptionText = "Andy applique une méthode dynamique d'allocation indexée sur le delta de probabilité versus les bookmakers américains. Son portefeuille NBA tolère un staking modulé de 1.5% à 4.0% de sa banque (selon la confiance analytique éprouvée sur les performances individuelles de joueurs). Ce flux dynamique amplifie la reprise de profit sur les fortes phases de momentum en saison régulière.";
                riskExposureText = "Modérée à Élevée (Staking dynamique)";
                averageStakeText = "3.1% du capital (Modulable)";
                maxDrawdownText = "-8.1% maximum enregistré";
              } else {
                strategyTitle = "🎯 CONSERVATISME DE COUVERTURE & HAUTE MISE DE SÉCURITÉ (MARIE)";
                descriptionText = "Marie maintient un schéma défensif axé sur le long terme. Elle recherche des combinés de 2 sélections maximum ne dépassant pas une cote de 1.60 mais dont la probabilité absolue frôle les 85%. Pour contrebalancer la cote modérée, elle emploie un staking plus élevé (5 a 7 unités, soit entre 50 € et 70 €) générant un rendement résilient et constant, agissant comme l'ancre structurelle de notre club.";
                riskExposureText = "Très sûre (Hit-rate élevé de 80%+)";
                averageStakeText = "6.2% du capital (Sécurisé)";
                maxDrawdownText = "-3.1% maximum enregistré";
              }

              return (
                <div className="bg-[#111111] border border-[#222] rounded-xl p-6 font-mono space-y-6 animate-fadeIn">
                  <div className="border-b border-[#222]/80 pb-4">
                    <h3 className="text-xs font-black text-[#ffdf00] uppercase tracking-widest leading-none mb-1">
                      {strategyTitle}
                    </h3>
                    <p className="text-[11px] text-gray-400 leading-relaxed mt-2 uppercase font-bold">
                      Gestion du risque appliquée au {label} (Spécialité : {specialtyText})
                    </p>
                  </div>

                  {!isGlobal && agentDetails && (
                    <div className="bg-black/40 border border-[#222] p-4 rounded-lg flex flex-col sm:flex-row items-center gap-4 animate-fadeIn">
                      <img 
                        referrerPolicy="no-referrer" 
                        src={agentDetails.avatar} 
                        alt={agentDetails.name} 
                        className="w-12 h-12 rounded-full border border-gray-800 object-cover shrink-0" 
                      />
                      <div className="flex-1 text-center sm:text-left min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-black text-white uppercase">{agentDetails.name}</h4>
                            <span className="text-[9px] text-[#ffdf00] uppercase tracking-wider">{agentDetails.specialty}</span>
                          </div>

                          {/* Social Networks on Portfolios click */}
                          <div className="flex items-center justify-center sm:justify-start gap-1 pb-1">
                            {agentDetails.facebookUrl && (
                              <a href={agentDetails.facebookUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-[#111] hover:bg-white/5 border border-[#222] text-gray-400 hover:text-white transition" title="Facebook">
                                <Facebook size={10} className="text-[#3b5998]" />
                              </a>
                            )}
                            {agentDetails.twitterUrl && (
                              <a href={agentDetails.twitterUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-[#111] hover:bg-white/5 border border-[#222] text-gray-400 hover:text-white transition" title="X">
                                <Twitter size={10} className="text-[#1da1f2]" />
                              </a>
                            )}
                            {agentDetails.instagramUrl && (
                              <a href={agentDetails.instagramUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-[#111] hover:bg-white/5 border border-[#222] text-gray-400 hover:text-white transition" title="Instagram">
                                <Instagram size={10} className="text-[#e1306c]" />
                              </a>
                            )}
                            {agentDetails.tiktokUrl && (
                              <a href={agentDetails.tiktokUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-[#111] hover:bg-white/5 border border-[#222] text-gray-400 hover:text-white transition" title="TikTok">
                                <Music size={10} className="text-[#00f2fe]" />
                              </a>
                            )}
                            {agentDetails.youtubeUrl && (
                              <a href={agentDetails.youtubeUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-[#111] hover:bg-white/5 border border-[#222] text-gray-400 hover:text-white transition" title="YouTube">
                                <Youtube size={10} className="text-[#ff0000]" />
                              </a>
                            )}
                            {agentDetails.telegramUrl && (
                              <a href={agentDetails.telegramUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-[#111] hover:bg-white/5 border border-[#222] text-gray-400 hover:text-white transition" title="Telegram">
                                <svg className="w-2.5 h-2.5 text-[#0088cc] fill-current" viewBox="0 0 24 24">
                                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59 1.5-1.55 2.75-2.92 2.87-3.47.01-.07 0-.25-.11-.32-.11-.08-.28-.05-.4-.02-.17.04-2.85 1.81-8.04 5.3-.76.52-1.45.78-2.07.76-.69-.02-2.02-.39-3-.71-.12-.04-1.21-.63-1.21-1.35 0-.37.51-.76 1.53-1.16 6.01-2.61 10.02-4.34 12.03-5.18 5.73-2.42 6.92-2.84 7.7-.28.16.53.11 1.53-.13 2.53z"/>
                                </svg>
                              </a>
                            )}
                          </div>
                        </div>

                        <p className="text-[10px] text-gray-400 text-left leading-normal italic mt-1.5 bg-[#171717] p-2.5 rounded border border-[#222]">
                          "{agentDetails.description}"
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-black/30 border border-[#222] p-3 rounded-lg text-center">
                      <span className="text-[8px] text-gray-500 uppercase block mb-1">Capital Initial</span>
                      <span className="text-xs font-bold text-gray-300">{initialCapital.toLocaleString('fr-FR')} €</span>
                    </div>
                    <div className="bg-black/30 border border-[#222] p-3 rounded-lg text-center">
                      <span className="text-[8px] text-gray-500 uppercase block mb-1">Profit Net</span>
                      <span className={`text-xs font-extrabold ${profitNet >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {profitNet >= 0 ? '+' : ''}{profitNet.toLocaleString('fr-FR')} €
                      </span>
                    </div>
                    <div className="bg-black/30 border border-[#222] p-3 rounded-lg text-center">
                      <span className="text-[8px] text-gray-500 uppercase block mb-1">ROI Pro estimé</span>
                      <span className="text-xs font-extrabold text-[#ffdf00]">{roiVal}%</span>
                    </div>
                    <div className="bg-[#ffdf00]/5 border border-[#ffdf00]/20 p-3 rounded-lg text-center animate-pulse">
                      <span className="text-[8px] text-[#ffdf00] uppercase block mb-1 font-bold">Taux de Réussite</span>
                      <span className="text-xs font-black text-[#ffdf00]">{successVal}%</span>
                    </div>
                  </div>

                  <div className="bg-[#161616] p-4 rounded-lg border border-[#222]/80 text-[11px] text-gray-300 leading-relaxed font-sans">
                    <span className="text-[#ffdf00] font-mono text-[9px] font-black uppercase tracking-wider block mb-2">📋 COMPORTEMENT ET MÉTHODOLOGIE DU COMPTE</span>
                    <p className="italic leading-normal">"{descriptionText}"</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="flex items-center justify-between p-2.5 bg-black/40 border border-[#222] rounded text-[10px]">
                      <span className="text-gray-500 uppercase">Enjeu par conseil :</span>
                      <span className="text-white font-bold">{averageStakeText}</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 bg-black/40 border border-[#222] rounded text-[10px]">
                      <span className="text-gray-500 uppercase">Stabilité (Variance) :</span>
                      <span className="text-white font-bold">{riskExposureText}</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 bg-black/40 border border-[#222] rounded text-[10px]">
                      <span className="text-gray-500 uppercase">Retrait Max (Drawdown) :</span>
                      <span className="text-red-400 font-bold">{maxDrawdownText}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* General overview cards of each portfolio */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {agents.map((ag) => (
                <div 
                  key={ag.id} 
                  onClick={() => { setBankrollSelectedId(ag.id as any); }}
                  className={`border transition-all duration-200 cursor-pointer rounded-lg p-4 font-mono shadow-md animate-fadeIn ${
                    bankrollSelectedId === ag.id 
                      ? 'bg-gradient-to-b from-[#181818] to-black border-[#ffdf00]'
                      : 'bg-[#111111] border-[#222] hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <img referrerPolicy="no-referrer" src={ag.avatar} alt={ag.name} className="w-10 h-10 rounded-full border border-gray-700 object-cover pointer-events-none" />
                    <div>
                      <h4 className="text-xs font-black text-white uppercase">{ag.name}</h4>
                      <p className="text-[9px] text-[#f7c600] font-bold uppercase">{ag.id === 'foot' ? '🔥 Tipster Soccer' : ag.id === 'nba' ? '⚡ Tipster NBA' : '💎 Safe Combines'}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 bg-black/40 p-2 rounded text-xs">
                    <div>
                      <span className="text-gray-500 text-[8.5px] uppercase">Solde :</span>
                      <p className="font-bold text-[#ffdf00]">{ag.bankrollUnits.toLocaleString('fr-FR')} €</p>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[8.5px] uppercase">Réussite :</span>
                      <p className="font-bold text-[#22c55e]">{ag.successRate}%</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* DISCIPLINE INSIGHTS BANNER FOR BANKROLL */}
            <div className="bg-gradient-to-r from-[#030712] via-[#111111] to-[#030712] p-5 rounded-lg border border-[#333] hover:border-[#ffdf00]/30 transition group font-mono shadow-xl text-left">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-start gap-3 text-left">
                  <span className="text-2xl pt-1">🎯</span>
                  <div>
                    <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                      DISCIPLINE INSIGHTS
                    </h4>
                    <p className="text-[10px] text-gray-400 mt-1 max-w-lg">
                      Nos tipsters se spécialisent sur plusieurs disciplines. Vous pouvez consulter les rendements nets complets cumulés par sport pour optimiser vos capitaux.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowSportsStats(!showSportsStats);
                  }}
                  className="w-full md:w-auto bg-[#ffdf00] hover:bg-white text-black font-black text-[10px] uppercase tracking-wider py-2.5 px-5 rounded transition cursor-pointer shrink-0 font-mono"
                >
                  stat par sports {showSportsStats ? '▲' : '▼'}
                </button>
              </div>
            </div>

            {/* UNCOMPRESSED STATS BY SPORT AND TIPSTER */}
            {showSportsStats && (
              <div className="space-y-4 animate-fadeIn text-left mt-4 font-mono">
                <div className="bg-[#111111] p-3.5 rounded-lg border border-[#222]">
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#f7c600]">
                    📊 stats par sport et par tipster
                  </h3>
                  <p className="text-[9px] text-gray-500 mt-0.5">Données de rendement détaillées et états de forme pour chacun de nos pronostiqueurs.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {agents.map((ag) => {
                    const sportsData = [
                      { key: 'foot', label: 'Football', icon: '⚽️' },
                      { key: 'tennis', label: 'Tennis', icon: '🎾' },
                      { key: 'basket', label: 'Basketball', icon: '🏀' },
                      { key: 'hockey', label: 'Hockey', icon: '🏒' },
                      { key: 'sport_us', label: 'Sport US', icon: '🏈' },
                      { key: 'rugby', label: 'Rugby', icon: '🏉' },
                      { key: 'mma', label: 'Combat / MMA', icon: '🥊' }
                    ];

                    const seeds : Record<string, Record<string, number>> = {
                      foot: { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 },
                      safe: { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 },
                      nba: { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 }
                    };

                    const seedsRate : Record<string, Record<string, number>> = {
                      foot: { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 },
                      safe: { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 },
                      nba: { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 }
                    };

                    const perf = { ...(seeds[ag.id] || { foot: 0, tennis: 0, basket: 0, hockey: 0, sport_us: 0, rugby: 0, mma: 0 }) };
                    const agPicks = picks.filter(p => p.agentId === ag.id);
                    const agSettled = agPicks.filter(p => p.status !== 'pending').sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

                    agSettled.forEach(p => {
                      const sportKey = (p.sport === 'basket') ? 'basket' : (p.sport === 'foot') ? 'foot' : (p.sport === 'tennis') ? 'tennis' : (p.sport === 'hockey') ? 'hockey' : (p.sport === 'rugby') ? 'rugby' : (p.sport === 'sport_us') ? 'sport_us' : 'mma';
                      const amount = p.status === 'win' ? (p.stakeUnits * (p.odds - 1) * 20) : (-p.stakeUnits * 20);
                      if (perf[sportKey] !== undefined) {
                        perf[sportKey] = perf[sportKey] + amount;
                      }
                    });

                    return (
                      <div key={ag.id} className="bg-[#111111] border-2 border-[#ffdf00]/30 rounded-lg overflow-hidden flex flex-col justify-between shadow-lg hover:border-[#ffdf00]/60 transition">
                        {/* Frame header with tipster's main figures */}
                        <div className="p-3 bg-black/60 border-b border-[#222] space-y-2">
                          <div className="flex items-center space-x-2.5">
                            <img referrerPolicy="no-referrer" src={ag.avatar} alt={ag.name} className="w-8 h-8 rounded-full border border-gray-700 object-cover pointer-events-none" />
                            <div>
                              <h4 className="text-[11px] font-black text-white uppercase leading-none">{ag.name}</h4>
                              <p className="text-[8px] text-[#f7c600] font-bold uppercase mt-1 leading-none">{ag.id === 'foot' ? '🔥 Tipster Soccer' : ag.id === 'nba' ? '⚡ Tipster NBA' : '💎 Safe Combines'}</p>
                            </div>
                          </div>
                          
                          {/* Mini framing overview of the numbers as requested! */}
                          <div className="grid grid-cols-2 gap-1.5 bg-black/40 p-1.5 rounded text-[10px] border border-white/[0.02]">
                            <div>
                              <span className="text-gray-500 text-[8px] uppercase block">Solde :</span>
                              <p className="font-extrabold text-[#ffdf00]">{ag.bankrollUnits.toLocaleString('fr-FR')} €</p>
                            </div>
                            <div>
                              <span className="text-gray-500 text-[8px] uppercase block">Réussite :</span>
                              <p className="font-extrabold text-[#22c55e]">{ag.successRate}%</p>
                            </div>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs font-mono">
                            <thead>
                              <tr className="border-b border-[#222]/80 text-[#88938d] text-[8.5px] uppercase">
                                <th className="px-2 py-2 text-center w-8"></th>
                                <th className="px-1.5 py-2 text-right">Profit</th>
                                <th className="px-1.5 py-2 text-right">Succès</th>
                                <th className="px-1.5 py-2 text-right">Vol</th>
                                <th className="px-1.5 py-2 text-center">Forme</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#222]/30">
                              {sportsData.map(s => {
                                const profit = perf[s.key] || 0;
                                const isPositive = profit >= 0;
                                const sportPicks = agSettled.filter(p => {
                                  const mapped = (p.sport === 'basket') ? 'basket' : (p.sport === 'foot') ? 'foot' : (p.sport === 'tennis') ? 'tennis' : (p.sport === 'hockey') ? 'hockey' : (p.sport === 'rugby') ? 'rugby' : (p.sport === 'sport_us') ? 'sport_us' : 'mma';
                                  return mapped === s.key;
                                });
                                const rate = sportPicks.length > 0 
                                  ? Math.round((sportPicks.filter(p => p.status === 'win').length / sportPicks.length) * 100)
                                  : 0;
                                const volume = sportPicks.length > 0 ? sportPicks.length : 0;
                                
                                // use real trends or default to 5 neutral empty ones
                                const trends = sportPicks.length > 0 
                                  ? sportPicks.slice(0, 5).map(p => p.status === 'win')
                                  : [];
                                while (trends.length > 0 && trends.length < 5) {
                                  trends.push(isPositive);
                                }

                                return (
                                  <tr key={s.key} className="hover:bg-[#151515] transition">
                                    <td className="px-2 py-2 text-center text-sm font-black">
                                      {s.icon}
                                    </td>
                                    <td className={`px-1.5 py-2 text-right font-black ${isPositive ? 'text-emerald-400' : 'text-rose-500'} whitespace-nowrap`}>
                                      {isPositive ? '+' : ''}{Math.round(profit)}€
                                    </td>
                                    <td className="px-1.5 py-2 text-right font-bold text-[#ffdf00] whitespace-nowrap">
                                      {rate}%
                                    </td>
                                    <td className="px-1.5 py-2 text-right text-gray-500 font-bold whitespace-nowrap">
                                      {volume}
                                    </td>
                                    <td className="px-1.5 py-2">
                                      <div className="flex gap-0.5 justify-center">
                                        {trends.length > 0 ? (
                                          trends.map((win, dIdx) => (
                                            <span 
                                              key={dIdx} 
                                              className={`w-1.5 h-1.5 rounded-full inline-block ${win ? 'bg-green-500 shadow-[0_0_3px_rgba(34,197,94,0.4)]' : 'bg-red-500 shadow-[0_0_3px_rgba(239,68,68,0.4)]'}`}
                                              title={win ? 'GAGNÉ' : 'PERDU'}
                                            />
                                          ))
                                        ) : (
                                          Array.from({ length: 5 }).map((_, dIdx) => (
                                            <span 
                                              key={dIdx} 
                                              className="w-1.5 h-1.5 rounded-full inline-block bg-neutral-800"
                                              title="Aucun pari"
                                            />
                                          ))
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'tipsters' && (
          <section id="tipsters-section-view" className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6 animate-fadeIn">
            {/* Header Block and Navigation — Compact layout */}
            <div className="bg-gradient-to-r from-[#141414] to-[#0a0a0a] border border-[#222] rounded-xl p-4 sm:p-5 shadow-xl">
              <div className="flex items-center justify-between gap-4 font-mono">
                <div>
                  <h2 className="text-xs sm:text-sm font-mono font-black text-white uppercase flex items-center gap-2">
                    <span className="w-1.5 h-3.5 bg-[#ffdf00] inline-block animate-pulse rounded-xs"></span>
                    👥 Tipsters
                  </h2>
                </div>

              </div>
            </div>

            {/* Selection Grid: Compact & side-by-side on mobile/tablet to avoid scrolling, bento on PC */}
            <div>
              {/* PC layout: lg and above, displays the 3 beautiful complete cards side-by-side */}
              <div className="hidden lg:grid grid-cols-3 gap-6">
                {agents.map((ag) => {
                  const isSelected = selectedTipsterId === ag.id;
                  const initialCap = ag.id === 'safe' ? 3334 : 3333;
                  const profit = ag.bankrollUnits - initialCap;
                  const profitPercent = ((profit / initialCap) * 100).toFixed(1);

                  // Calculate success dots dynamically
                  const agPicks = picks.filter(p => p.agentId === ag.id);
                  const agSettled = agPicks.filter(p => p.status !== 'pending').sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
                  const formDots = agSettled.slice(0, 5).map(p => p.status === 'win');
                  const totalWinner = agSettled.filter(p => p.status === 'win').length;
                  const calcSuccessRate = agSettled.length > 0 ? Math.round((totalWinner / agSettled.length) * 100) : 0;

                  return (
                    <div
                      key={ag.id}
                      onClick={() => setSelectedTipsterId(ag.id as any)}
                      className={`text-left p-4 rounded-xl border transition-all duration-300 w-full relative overflow-hidden flex flex-col justify-between font-mono shadow-md cursor-pointer ${
                        isSelected 
                          ? 'bg-[#181818] border-[#ffdf00] shadow-[0_0_15px_rgba(255,223,0,0.2)] ring-1 ring-[#ffdf00]/30' 
                          : 'bg-[#111111] border-[#222] hover:border-gray-700 hover:bg-[#151515]'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Top Row: Avatar & Specialty */}
                        <div className="flex items-center space-x-3 w-full">
                          <img 
                            referrerPolicy="no-referrer" 
                            src={ag.avatar} 
                            alt={ag.name} 
                            className={`w-11 h-11 rounded-full border-2 object-cover pointer-events-none transition-transform duration-300 ${isSelected ? 'border-[#ffdf00] scale-105' : 'border-gray-800'}`} 
                          />
                          <div className="truncate flex-1 font-sans">
                            <h4 className="text-sm font-black text-white uppercase font-mono mt-1 tracking-tight leading-tight">{ag.name}</h4>
                            <span className="text-[8px] text-gray-500 uppercase font-mono tracking-widest mt-0.5 block truncate leading-none">{ag.specialty}</span>
                          </div>
                        </div>

                        {/* Social Networks Icons list (moved right below top heading row in PC Card!) */}
                        {(() => {
                          const hasFb = !!(ag.facebookUrl && ag.facebookUrl.trim() !== "" && ag.facebookUrl.trim() !== "#");
                          const hasTw = !!(ag.twitterUrl && ag.twitterUrl.trim() !== "" && ag.twitterUrl.trim() !== "#");
                          const hasInsta = !!(ag.instagramUrl && ag.instagramUrl.trim() !== "" && ag.instagramUrl.trim() !== "#");
                          const hasTiktok = !!(ag.tiktokUrl && ag.tiktokUrl.trim() !== "" && ag.tiktokUrl.trim() !== "#");
                          const hasYt = !!(ag.youtubeUrl && ag.youtubeUrl.trim() !== "" && ag.youtubeUrl.trim() !== "#");
                          const hasTg = !!(ag.telegramUrl && ag.telegramUrl.trim() !== "" && ag.telegramUrl.trim() !== "#");
                          const hasAnySocial = hasFb || hasTw || hasInsta || hasTiktok || hasYt || hasTg;
                          if (!hasAnySocial) return null;
                          return (
                            <div className="flex flex-wrap items-center justify-start gap-1 pb-2 border-b border-[#222]/50">
                              {hasFb && (
                                <a href={ag.facebookUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-black/55 border border-[#222] text-gray-400 hover:text-white transition" title="Facebook">
                                  <Facebook size={10} className="text-[#3b5998]" />
                                </a>
                              )}
                              {hasTw && (
                                <a href={ag.twitterUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-black/55 border border-[#222] text-gray-400 hover:text-white transition" title="X">
                                  <Twitter size={10} className="text-[#1da1f2]" />
                                </a>
                              )}
                              {hasInsta && (
                                <a href={ag.instagramUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-black/55 border border-[#222] text-gray-400 hover:text-white transition" title="Instagram">
                                  <Instagram size={10} className="text-[#e1306c]" />
                                </a>
                              )}
                              {hasTiktok && (
                                <a href={ag.tiktokUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-black/55 border border-[#222] text-gray-400 hover:text-white transition" title="TikTok">
                                  <Music size={10} className="text-[#00f2fe]" />
                                </a>
                              )}
                              {hasYt && (
                                <a href={ag.youtubeUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-black/55 border border-[#222] text-gray-400 hover:text-white transition" title="YouTube">
                                  <Youtube size={10} className="text-[#ff0000]" />
                                </a>
                              )}
                              {hasTg && (
                                <a href={ag.telegramUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-black/55 border border-[#222] text-gray-400 hover:text-white transition" title="Telegram">
                                  <svg className="w-2.5 h-2.5 text-[#0088cc] shrink-0 fill-current" viewBox="0 0 24 24">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59 1.5-1.55 2.75-2.92 2.87-3.47.01-.07 0-.25-.11-.32-.11-.08-.28-.05-.4-.02-.17.04-2.85 1.81-8.04 5.3-.76.52-1.45.78-2.07.76-.69-.02-2.02-.39-3-.71-.12-.04-1.21-.63-1.21-1.35 0-.37.51-.76 1.53-1.16 6.01-2.61 10.02-4.34 12.03-5.18 5.73-2.42 6.92-2.84 7.7-.28.16.53.11 1.53-.13 2.53z"/>
                                  </svg>
                                </a>
                              )}
                            </div>
                          );
                        })()}

                        {/* Middle: Bankroll stats */}
                        <div className="text-[11px] w-full flex justify-between items-baseline py-1">
                          <div>
                            <span className="block text-[7.5px] text-gray-500 uppercase leading-none mb-0.5">Capital Actuel :</span>
                            <span className="text-xs font-black text-white">{ag.bankrollUnits.toLocaleString('fr-FR', { minimumFractionDigits: 1 })} €</span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[7.5px] text-gray-500 uppercase leading-none mb-0.5">Fiabilité :</span>
                            <span className="text-[#f7c600] text-xs font-black">{calcSuccessRate}%</span>
                          </div>
                        </div>

                        {/* Form Dots indicators Footer */}
                        <div className="pt-2 border-t border-[#222]/60 w-full flex items-center justify-between">
                          <span className="text-[7.5px] text-gray-500 font-extrabold uppercase tracking-wider">Forme :</span>
                          <div className="flex gap-1 font-mono">
                            {formDots.length === 0 ? (
                              <span className="text-[8px] text-gray-600 lowercase italic">néant</span>
                            ) : (
                              formDots.map((win, dIdx) => (
                                <span 
                                  key={dIdx} 
                                  className={`w-1.5 h-1.5 rounded-full inline-block transition hover:scale-125 duration-150 ${win ? 'bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.7)]' : 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.7)]'}`}
                                  title={win ? 'GAGNÉ' : 'PERDU'}
                                />
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Active Indicator Bar */}
                      <div className={`absolute bottom-0 left-0 h-1 transition-all duration-300 ${isSelected ? 'w-full bg-[#ffdf00]' : 'w-0 bg-transparent'}`} />
                    </div>
                  );
                })}
              </div>

              {/* Tablet & Mobile layout: below lg, displays selection as an extremely compact horizontal row side-by-side to prevent scrolling */}
              <div className="grid grid-cols-3 lg:hidden gap-1.5 select-none font-mono">
                {agents.map((ag) => {
                  const isSelected = selectedTipsterId === ag.id;
                  const initialCap = ag.id === 'safe' ? 3334 : 3333;
                  const profit = ag.bankrollUnits - initialCap;
                  const profitPercentVal = (profit / initialCap) * 100;
                  const profitString = profitPercentVal >= 0 ? `+${profitPercentVal.toFixed(1)}%` : `${profitPercentVal.toFixed(1)}%`;
                  const profitColor = profitPercentVal > 0 ? 'text-emerald-400' : profitPercentVal < 0 ? 'text-rose-500' : 'text-gray-400';

                  // Dynamic success rate
                  const agPicks = picks.filter(p => p.agentId === ag.id);
                  const agSettled = agPicks.filter(p => p.status !== 'pending');
                  const agSettledSorted = [...agSettled].sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
                  const formDots = agSettledSorted.slice(0, 3).map(p => p.status === 'win');
                  const totalWinner = agSettled.filter(p => p.status === 'win').length;
                  const calcSuccessRate = agSettled.length > 0 ? Math.round((totalWinner / agSettled.length) * 100) : 0;

                  return (
                    <button
                      key={ag.id}
                      onClick={() => setSelectedTipsterId(ag.id as any)}
                      className={`text-center p-2 rounded-xl border transition-all duration-150 flex flex-col justify-between items-center relative overflow-hidden focus:outline-none cursor-pointer ${
                        isSelected 
                          ? 'bg-[#181818] border-[#ffdf00] shadow-[0_0_10px_rgba(255,223,0,0.25)] ring-1 ring-[#ffdf00]/30 scale-[1.01]' 
                          : 'bg-[#111111] border-[#222] hover:border-gray-800'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <img 
                          referrerPolicy="no-referrer" 
                          src={ag.avatar} 
                          alt={ag.name} 
                          className={`w-8 h-8 rounded-full border object-cover pointer-events-none transition-transform duration-150 ${isSelected ? 'border-[#ffdf00] scale-105' : 'border-gray-800'}`} 
                        />
                        <div className="leading-tight text-center">
                          <h4 className="text-[10px] font-black text-white uppercase truncate max-w-[65px] sm:max-w-none">{ag.name}</h4>
                        </div>
                      </div>

                      <div className="w-full mt-1.5 pt-1 border-t border-[#222]/50 text-[8.5px] space-y-1">
                        <div className="flex justify-between items-center px-0.5">
                          <span className="text-gray-500 font-medium">Profit :</span>
                          <span className={`font-black ${profitColor}`}>{profitString}</span>
                        </div>
                        <div className="flex justify-between items-center px-0.5">
                          <span className="text-gray-500 font-medium">Chance :</span>
                          <span className="text-[#f7c600] font-black">{calcSuccessRate}%</span>
                        </div>
                        <div className="flex justify-between items-center px-0.5">
                          <span className="text-gray-500 font-medium">Forme :</span>
                          <div className="flex gap-0.5 justify-end">
                            {formDots.length === 0 ? (
                              <span className="text-[7.5px] text-gray-600 italic">néant</span>
                            ) : (
                              formDots.map((win, dIdx) => (
                                <span 
                                  key={dIdx} 
                                  className={`w-1.5 h-1.5 rounded-full inline-block ${win ? 'bg-green-500' : 'bg-red-500'}`}
                                />
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={`absolute bottom-0 left-0 h-0.5 transition-all duration-300 ${isSelected ? 'w-full bg-[#ffdf00]' : 'w-0'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Tipster Detail Workspace */}
            {(() => {
              const activeAgent = agents.find(a => a.id === selectedTipsterId);
              if (!activeAgent) return null;
              
              const isFoot = selectedTipsterId === 'foot';
              const isNba = selectedTipsterId === 'nba';
              const themeColor = isFoot ? '#22c55e' : isNba ? '#f59e0b' : '#00a3ff';

              // Calculate metrics
              const agPicks = picks.filter(p => p.agentId === selectedTipsterId);
              const agSettled = agPicks.filter(p => p.status !== 'pending').sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
              const totalWinner = agSettled.filter(p => p.status === 'win').length;
              const calcSuccessRate = agSettled.length > 0 ? Math.round((totalWinner / agSettled.length) * 100) : 0;
              const initialCap = selectedTipsterId === 'safe' ? 3334 : 3333;
              const netProfit = activeAgent.bankrollUnits - initialCap;

              return (
                <div className="space-y-6 animate-fadeIn">
                  {/* The 5 sub-tab buttons for the active tipster page */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-[#222] pb-3">
                    {[
                      { id: 'pending', label: '🟢 Paris En Cours', icon: '⚡' },
                      { id: 'history', label: '📂 Historique', icon: '🏆' },
                      { id: 'stats', label: '📊 Bankroll (Stats)', icon: '📈' },
                      { id: 'broadcast', label: '📢 Analyse', icon: '📣' },
                    ].map((tabInfo) => {
                      const isSubActive = tipsterSubTab === tabInfo.id;
                      return (
                        <button
                          key={tabInfo.id}
                          onClick={() => setTipsterSubTab(tabInfo.id as any)}
                          className={`px-4 py-2 rounded text-xs font-mono font-black uppercase tracking-wider transition-all duration-150 cursor-pointer border ${
                            isSubActive
                              ? 'bg-[#f7c600] text-black border-[#f7c600] font-extrabold shadow-lg scale-105'
                              : 'bg-[#111] text-gray-400 border-[#222] hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {tabInfo.icon} {tabInfo.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Layout splits */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column (always shown for profile identity to maintain visual balance and great craftsmanship!) — Order 2 on mobile, 1 on desktop */}
                    <div className="space-y-6 order-2 lg:order-1">
                      <div className="bg-[#111111] border border-[#222] rounded-lg p-5 font-mono space-y-4 shadow-md">
                        <div className="flex items-center space-x-3 pb-3 border-b border-[#222]">
                          <img 
                            referrerPolicy="no-referrer" 
                            src={activeAgent.avatar} 
                            alt={activeAgent.name} 
                            className="w-12 h-12 rounded-full border border-gray-800 object-cover pointer-events-none" 
                          />
                          <div>
                            <h3 className="text-xs font-black text-white uppercase">{activeAgent.name}</h3>
                            <span className="text-[9px] text-gray-500 uppercase">{activeAgent.specialty}</span>
                          </div>
                        </div>

                        <p className="text-[11px] text-[#9ca3af] leading-normal font-sans italic">
                          "{activeAgent.description}"
                        </p>

                        {(activeAgent.facebookUrl || activeAgent.twitterUrl || activeAgent.instagramUrl || activeAgent.tiktokUrl || activeAgent.youtubeUrl || activeAgent.telegramUrl) && (
                          <div className="flex flex-wrap items-center justify-start gap-1.5 pt-2 border-t border-[#222]/50">
                            {activeAgent.facebookUrl && (
                              <a href={activeAgent.facebookUrl} target="_blank" rel="noopener noreferrer" className="p-1 px-1.5 rounded bg-black/50 border border-[#222] text-gray-400 hover:text-white hover:border-[#ffdf00]/30 transition text-[9px] flex items-center gap-1 font-mono" title="Facebook">
                                <Facebook size={10} className="text-[#3b5998]" />
                                <span className="text-[8px]">Facebook</span>
                              </a>
                            )}
                            {activeAgent.twitterUrl && (
                              <a href={activeAgent.twitterUrl} target="_blank" rel="noopener noreferrer" className="p-1 px-1.5 rounded bg-black/50 border border-[#222] text-gray-400 hover:text-white hover:border-[#ffdf00]/30 transition text-[9px] flex items-center gap-1 font-mono" title="X (Twitter)">
                                <Twitter size={10} className="text-[#1da1f2]" />
                                <span className="text-[8px]">X</span>
                              </a>
                            )}
                            {activeAgent.instagramUrl && (
                              <a href={activeAgent.instagramUrl} target="_blank" rel="noopener noreferrer" className="p-1 px-1.5 rounded bg-black/50 border border-[#222] text-gray-400 hover:text-white hover:border-[#ffdf00]/30 transition text-[9px] flex items-center gap-1 font-mono" title="Instagram">
                                <Instagram size={10} className="text-[#e1306c]" />
                                <span className="text-[8px]">Instagram</span>
                              </a>
                            )}
                            {activeAgent.tiktokUrl && (
                              <a href={activeAgent.tiktokUrl} target="_blank" rel="noopener noreferrer" className="p-1 px-1.5 rounded bg-black/50 border border-[#222] text-gray-400 hover:text-white hover:border-[#ffdf00]/30 transition text-[9px] flex items-center gap-1 font-mono" title="TikTok">
                                <Music size={10} className="text-[#00f2fe]" />
                                <span className="text-[8px]">TikTok</span>
                              </a>
                            )}
                            {activeAgent.youtubeUrl && (
                              <a href={activeAgent.youtubeUrl} target="_blank" rel="noopener noreferrer" className="p-1 px-1.5 rounded bg-black/50 border border-[#222] text-gray-400 hover:text-white hover:border-[#ffdf00]/30 transition text-[9px] flex items-center gap-1 font-mono" title="YouTube">
                                <Youtube size={10} className="text-[#ff0000]" />
                                <span className="text-[8px]">YouTube</span>
                              </a>
                            )}
                            {activeAgent.telegramUrl && (
                              <a href={activeAgent.telegramUrl} target="_blank" rel="noopener noreferrer" className="p-1 px-1.5 rounded bg-black/50 border border-[#222] text-gray-400 hover:text-white hover:border-[#ffdf00]/30 transition text-[9px] flex items-center gap-1 font-mono" title="Telegram">
                                <svg className="w-2.5 h-2.5 text-[#0088cc] shrink-0 fill-current" viewBox="0 0 24 24">
                                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59 1.5-1.55 2.75-2.92 2.87-3.47.01-.07 0-.25-.11-.32-.11-.08-.28-.05-.4-.02-.17.04-2.85 1.81-8.04 5.3-.76.52-1.45.78-2.07.76-.69-.02-2.02-.39-3-.71-.12-.04-1.21-.63-1.21-1.35 0-.37.51-.76 1.53-1.16 6.01-2.61 10.02-4.34 12.03-5.18 5.73-2.42 6.92-2.84 7.7-.28.16.53.11 1.53-.13 2.53z"/>
                                </svg>
                                <span className="text-[8px]">Telegram</span>
                              </a>
                            )}
                          </div>
                        )}

                        <div className="space-y-3 pt-2">
                          {/* KPI 1: Success rate */}
                          <div className="bg-black/40 p-3 rounded border border-[#222] flex items-center justify-between">
                            <div>
                              <span className="block text-[8px] text-gray-500 uppercase">Fiabilité :</span>
                              <span className="text-md font-black text-[#f7c600]">{calcSuccessRate}%</span>
                            </div>
                            <div className="w-9 h-9 rounded-full border border-yellow-500/15 flex items-center justify-center text-sm bg-yellow-500/10 text-yellow-500">
                              🎯
                            </div>
                          </div>

                          {/* KPI 2: Abs profits */}
                          <div className="bg-black/40 p-3 rounded border border-[#222] flex items-center justify-between">
                            <div>
                              <span className="block text-[8px] text-gray-500 uppercase">Capital :</span>
                              <span className="text-md font-black text-white font-mono">
                                {activeAgent.bankrollUnits.toLocaleString('fr-FR', { minimumFractionDigits: 1 })} €
                              </span>
                            </div>
                            <div className="w-9 h-9 rounded-full border border-gray-800 flex items-center justify-center text-sm bg-[#1a1a1a] text-white">
                              💰
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Columns (Content adapts based on selected subTab) — Order 1 on mobile, 2 on desktop */}
                    <div className="lg:col-span-2 space-y-6 order-1 lg:order-2">

                      {/* SUB TAB 1: PARIS EN COURS */}
                      {tipsterSubTab === 'pending' && (() => {
                        const pendingPicks = agPicks.filter(p => p.status === 'pending');
                        return (
                          <div className="space-y-4">

                            {pendingPicks.length > 0 ? (
                              <div className="space-y-4">
                                {pendingPicks.map((pick) => {
                                  const isPickVip = !pick.isPublic;
                                  return (
                                    <div key={pick.id} className="relative">
                                      {renderPickItem(pick, isPickVip)}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="bg-[#111] border border-[#222] rounded-lg p-8 text-center space-y-3 font-mono">
                                <div className="text-3xl">⏳</div>
                                <h4 className="text-xs font-bold text-white uppercase tracking-wider">C'est en cours d'analyse</h4>
                                <p className="text-[11px] text-gray-400 font-sans max-w-sm mx-auto">
                                  {activeAgent.name} analyse actuellement l'ensemble des données, cotes et conditions d'équipes pour dégager une opportunité Premium. Restez connectés pour la prochaine mise à jour !
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* SUB TAB 2: HISTORIQUE */}
                      {tipsterSubTab === 'history' && (() => {
                        const settledPicks = agPicks.filter(p => p.status !== 'pending');
                        return (
                          <div className="space-y-4">
                            <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">
                              📂 Historique des conseils sportifs clos
                            </h3>

                            {settledPicks.length > 0 ? (
                              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                                {settledPicks.map((pick) => {
                                  const isPickVip = !pick.isPublic;
                                  return (
                                    <div key={pick.id}>
                                      {renderPickItem(pick, isPickVip)}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-center py-8 text-xs text-gray-500 italic font-mono bg-[#111] border border-[#222] rounded-lg">Aucun pari clos archivé actuellement.</p>
                            )}
                          </div>
                        );
                      })()}

                      {/* SUB TAB 3: BANKROLL & STATS */}
                      {tipsterSubTab === 'stats' && (() => {
                        // Calculate sports performance breakdown Dynamically
                        const sportsList = Array.from(new Set(agSettled.map(p => p.sport)));
                        const sportsBreakdown = sportsList.map(sportKey => {
                          const sportPicks = agSettled.filter(p => p.sport === sportKey);
                          const wins = sportPicks.filter(p => p.status === 'win').length;
                          const rate = sportPicks.length > 0 ? Math.round((wins / sportPicks.length) * 100) : 0;
                          let label = 'Autre';
                          let emoji = '🏆';
                          if (sportKey === 'foot') { label = 'Football'; emoji = '⚽️'; }
                          else if (sportKey === 'basket') { label = 'Basketball'; emoji = '🏀'; }
                          else if (sportKey === 'tennis') { label = 'Tennis'; emoji = '🎾'; }
                          else if (sportKey === 'hockey') { label = 'Hockey'; emoji = '🏒'; }
                          else if (sportKey === 'boxe') { label = 'Boxe'; emoji = '🥊'; }
                          else if (sportKey === 'mma') { label = 'MMA'; emoji = '🥋'; }
                          return { sportKey, wins, total: sportPicks.length, rate, label, emoji };
                        }).sort((a, b) => b.total - a.total);

                        return (
                          <div className="space-y-6">
                            <div className="bg-[#111111] border border-[#222] rounded-lg p-5 font-mono shadow-md flex flex-col justify-between">
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222] pb-4 mb-4">
                                  <div>
                                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#f7c600]">
                                      Évolution de Bankroll : {activeAgent.name}
                                    </h3>
                                    <span className="text-[9.5px] text-gray-400">Fluctuations de capital (Départ : {initialCap} €)</span>
                                  </div>
                                  <span 
                                    style={{ borderColor: themeColor + '60', color: themeColor, backgroundColor: themeColor + '10' }}
                                    className="text-[9.5px] border px-2.5 py-0.5 rounded uppercase font-black tracking-wider animate-pulse"
                                  >
                                    Live Feed
                                  </span>
                                </div>

                                {/* Canvas Wrapper */}
                                <div className="relative w-full overflow-hidden bg-black rounded-lg border border-[#222] p-4">
                                  <canvas ref={tipsterCanvasRef} className="w-full h-[180px]"></canvas>
                                </div>
                              </div>

                              <div className="mt-4 pt-4 border-t border-[#222]/80 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-400 gap-3">
                                <p className="font-sans leading-relaxed text-gray-400 text-left">
                                  * Ce graphique suit par point la variation en valeur (€) de notre expert {activeAgent.name}.
                                </p>
                                <span className="text-[10px] bg-[#ffdf00]/10 border border-[#ffdf00]/20 text-[#ffdf00] px-3 py-1 rounded font-mono font-black shrink-0 uppercase tracking-tight">
                                  Compounding ROI
                                </span>
                              </div>
                            </div>

                            {/* Dynamic Sport and Streak Performance breakdown card */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 animate-fadeIn font-mono text-left">
                              {/* Card A: Current Form & Pro Probability */}
                              <div className="bg-[#111111] border border-[#222] p-4 rounded-lg flex flex-col justify-between">
                                <div>
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#ffdf00] mb-3 flex items-center gap-1.5 font-mono">
                                    <span>🔥</span> FORME & PERFORMANCE
                                  </h4>
                                  <p className="text-[10px] text-gray-400 font-mono mb-4">Indicateurs de confiance basés sur les derniers résultats.</p>
                                </div>

                                <div className="space-y-4">
                                  <div className="flex items-center justify-between p-2.5 bg-black/45 border border-[#222] rounded text-xs font-mono">
                                    <span className="text-gray-400">SÉRIE ACTUELLE :</span>
                                    <span className={`font-black text-xs ${activeAgent.streak.includes('W') ? 'text-green-500' : 'text-red-400'}`}>
                                      {activeAgent.streak ? (
                                        activeAgent.streak.includes('W')
                                          ? `${activeAgent.streak.replace('W', '')} Victoires 🔥`
                                          : `${activeAgent.streak.replace('L', '')} Défaites ❄️`
                                      ) : 'Aucune'}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between p-2.5 bg-black/45 border border-[#222] rounded text-xs font-mono">
                                    <span className="text-gray-400">DERNIERS RÉSULTATS :</span>
                                    <div className="flex gap-1.5 bg-black">
                                      {agSettled.slice(0, 10).reverse().map((p, idx) => (
                                        <span 
                                          key={idx} 
                                          className={`w-4 h-4 rounded text-[8.5px] font-black flex items-center justify-center font-mono ${p.status === 'win' ? 'bg-green-500/10 text-green-500 border border-green-500/30' : 'bg-red-500/10 text-red-500 border border-red-500/30'}`}
                                          title={p.status === 'win' ? 'Gagné' : 'Perdu'}
                                        >
                                          {p.status === 'win' ? 'V' : 'D'}
                                        </span>
                                      ))}
                                      {agSettled.length === 0 && <span className="text-gray-600 text-[10px]">néant</span>}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between p-2.5 bg-[#ffdf00]/5 border border-[#ffdf00]/20 rounded text-xs font-mono font-bold">
                                    <span className="text-[#ffdf00]">ACCURACY GLOBALE :</span>
                                    <span className="text-[#ffdf00] font-black text-xs sm:text-sm">{calcSuccessRate}% réussite</span>
                                  </div>
                                </div>
                              </div>

                              {/* Card B: Success Rate per Sport */}
                              <div className="bg-[#111111] border border-[#222] p-4 rounded-lg font-mono">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3 flex items-center gap-1.5">
                                  <span>📊</span> RENDEMENT PAR DISCIPLINE
                                </h4>
                                <p className="text-[10px] text-gray-400 mb-4">Statistiques détaillées par sport du tipster.</p>

                                <div className="space-y-3.5">
                                  {sportsBreakdown.length > 0 ? (
                                    sportsBreakdown.map((sb) => (
                                      <div key={sb.sportKey} className="space-y-1">
                                        <div className="flex items-center justify-between text-[11px]">
                                          <span className="text-gray-200 font-bold uppercase flex items-center gap-1">
                                            <span>{sb.emoji}</span> {sb.label}
                                          </span>
                                          <span className="text-[11px] text-gray-400 font-bold font-mono">
                                            {sb.rate}% <span className="text-[9px] text-gray-500">({sb.wins}/{sb.total})</span>
                                          </span>
                                        </div>
                                        <div className="w-full h-1.5 bg-black rounded-full overflow-hidden border border-[#222]">
                                          <div 
                                            className="h-full rounded-full transition-all duration-500" 
                                            style={{ width: `${sb.rate}%`, backgroundColor: themeColor }}
                                          />
                                        </div>
                                      </div>
                                    ))
                                  ) : (
                                    <p className="text-center py-6 text-[10px] text-gray-600 italic">Aucune donnée sportive enregistrée actuellement.</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* SUB TAB 4: CANAL DE DIFFUSION */}
                      {tipsterSubTab === 'broadcast' && (() => {
                        let agentBroadcasts = broadcasts.filter(b => b.agentId === selectedTipsterId);
                        
                        // Filter by type
                        if (tipsterBroadcastFilter === 'public') {
                          agentBroadcasts = agentBroadcasts.filter(b => b.isPublic);
                        } else if (tipsterBroadcastFilter === 'vip') {
                          agentBroadcasts = agentBroadcasts.filter(b => !b.isPublic);
                        }

                        return (
                          <div className="space-y-4 text-left">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111111] p-4 rounded-lg border border-[#222]">
                              <div>
                                <h3 className="text-xs font-bold uppercase tracking-widest text-white font-mono flex items-center gap-2">
                                  <span>📢</span>
                                  Analyse : {activeAgent.name}
                                </h3>
                                <p className="text-[10px] text-gray-400 font-mono mt-0.5">Filtrez les flashs et analyses de notre expert</p>
                              </div>

                              {/* Filter Buttons */}
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setTipsterBroadcastFilter('all')}
                                  className={`px-3 py-1 rounded text-[10px] font-mono transition cursor-pointer ${tipsterBroadcastFilter === 'all' ? 'bg-[#ffdf00] text-black font-black' : 'bg-black text-gray-400 border border-[#222] hover:text-white'}`}
                                >
                                  Tout ({broadcasts.filter(b => b.agentId === selectedTipsterId).length})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTipsterBroadcastFilter('public')}
                                  className={`px-3 py-1 rounded text-[10px] font-mono transition cursor-pointer ${tipsterBroadcastFilter === 'public' ? 'bg-black text-[#ffdf00] border-2 border-[#ffdf00] font-black' : 'bg-black text-gray-400 border border-[#222] hover:text-white'}`}
                                >
                                  🔓 Publique ({broadcasts.filter(b => b.agentId === selectedTipsterId && b.isPublic).length})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTipsterBroadcastFilter('vip')}
                                  className={`px-3 py-1 rounded text-[10px] font-mono transition cursor-pointer ${tipsterBroadcastFilter === 'vip' ? 'bg-[#14231b] text-green-400 border border-green-500/30' : 'bg-black text-gray-400 border border-[#222] hover:text-white'}`}
                                >
                                  👑 VIP ({broadcasts.filter(b => b.agentId === selectedTipsterId && !b.isPublic).length})
                                </button>
                              </div>
                            </div>

                            {agentBroadcasts.length > 0 ? (
                              <div className="space-y-4 max-h-[550px] overflow-y-auto pr-1">
                                {agentBroadcasts.map((b) => {
                                  const isVIP = !b.isPublic;
                                  return (
                                    <div 
                                      key={b.id} 
                                      onClick={() => {
                                        if (isVIP) {
                                          setShowVIPTeaserDialog(true);
                                        } else {
                                          setSelectedBroadcastDetails(b);
                                        }
                                      }}
                                      className="bg-[#111] p-4 rounded-lg border border-[#222] hover:border-[#ffdf00]/25 transition cursor-pointer space-y-3 font-mono"
                                    >
                                      <div className="flex items-center justify-between border-b border-[#222] pb-2">
                                        <div className="flex items-center gap-2">
                                          <span className="text-[10px] font-bold text-[#f7c600]">⚡ FLASH INFO DIRECT</span>
                                          {isVIP ? (
                                            <span className="bg-green-500 text-white text-[8px] font-bold px-1.5 py-0.2 rounded font-mono uppercase">🔒 VIP 👑</span>
                                          ) : (
                                            <span className="bg-[#ffdf00] text-black text-[8px] font-bold px-1.5 py-0.2 rounded font-mono uppercase">🔓 PUBLIC</span>
                                          )}
                                        </div>
                                        <span className="text-[10px] text-gray-500">{new Date(b.dateTime).toLocaleString('fr-FR')}</span>
                                      </div>
                                      
                                      <h4 className="text-xs font-bold text-white uppercase">{b.title}</h4>
                                      
                                      {isVIP ? (
                                        <div className="space-y-2 pt-1">
                                          <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed font-sans">
                                            {b.content.slice(0, 100)}...
                                          </p>
                                          <div className="bg-[#14231b]/75 border border-green-500/20 rounded p-2.5 flex items-center justify-between text-[10px] text-green-400 font-mono">
                                            <span>🔒 ANALYSE RÉSERVÉE AUX VIP</span>
                                            <span className="text-xs">👉 Débloquer l'accès</span>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <p className="text-[11px] text-gray-300 leading-relaxed font-sans whitespace-pre-wrap">{b.content}</p>

                                          {/* Direct Image Renderer - adapt to full ticket width and height naturally */}
                                          {b.imageUrl && (
                                            <div className="border border-[#222] rounded overflow-hidden max-w-2xl mt-2 bg-black/10">
                                              <img 
                                                referrerPolicy="no-referrer"
                                                src={b.imageUrl} 
                                                alt={b.title} 
                                                className="w-full h-auto object-contain max-h-none" 
                                              />
                                            </div>
                                          )}

                                          {/* Direct Video Renderer */}
                                          {b.videoUrl && (
                                            <div className="max-w-sm mt-2">
                                              <CustomVideoPlayer src={getDirectMediaUrl(b.videoUrl)} />
                                            </div>
                                          )}

                                          {/* Direct Audio Player */}
                                          {b.audioUrl && (
                                            <div className="mt-2 text-left">
                                              <CustomAudioPlayer src={getDirectMediaUrl(b.audioUrl)} />
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="bg-[#111] border border-[#222] rounded-lg p-8 text-center space-y-3 font-mono">
                                <div className="text-3xl">📢</div>
                                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Aucun Flash</h4>
                                <p className="text-[11px] text-gray-400 font-sans max-w-sm mx-auto">
                                  Aucun message correspondant aux filtres n'est disponible pour l'instant de l'expert {activeAgent.name}.
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                    </div>
                  </div>
                </div>
              );
            })()}
          </section>
        )}

        {activeTab === 'history' && (
          <section className="max-w-4xl mx-auto px-6 py-4 space-y-4 animate-fadeIn">
            {historySelectedTipster === 'none' ? (
              <div className="space-y-4">
                <div className="bg-[#111111] py-3 px-4 rounded-xl border border-[#222] text-center space-y-1">
                  <h3 className="text-sm font-extrabold text-white font-mono uppercase tracking-widest text-[#f7c600]">
                    📂 HISTORIQUE GLOBAL DE TOUS LES PARIS
                  </h3>
                  <p className="text-[10px] text-gray-400 font-mono max-w-xl mx-auto">
                    Sélectionnez l'un de nos analystes ci-dessous pour consulter son historique global.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {agents.map((ag) => {
                    const completedPicksCount = picks.filter(p => p.agentId === ag.id && p.status !== 'pending').length;
                    return (
                      <div
                        key={ag.id}
                        onClick={() => { setHistorySelectedTipster(ag.id); }}
                        className="bg-gradient-to-b from-[#141414] to-black border border-[#222] hover:border-[#ffdf00] transition-all duration-300 rounded-xl p-4 font-mono shadow-xl relative group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 border-b border-[#222]/60 pb-3 mb-3">
                          <img referrerPolicy="no-referrer" src={ag.avatar} alt={ag.name} className="w-10 h-10 rounded-full border border-gray-700 object-cover" />
                          <div>
                            <h4 className="text-xs font-black text-white uppercase group-hover:text-[#ffdf00] transition">{ag.name}</h4>
                            <p className="text-[9px] text-[#f7c600] uppercase font-bold">{ag.specialty}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 py-0.5 mb-3 text-center">
                          <div className="bg-black/40 border border-[#222] p-1.5 rounded">
                            <span className="text-[8px] text-gray-500 block uppercase">Picks</span>
                            <span className="text-xs font-bold text-white">{completedPicksCount}</span>
                          </div>
                          <div className="bg-black/40 border border-[#222] p-1.5 rounded">
                            <span className="text-[8px] text-gray-500 block uppercase">Réus.</span>
                            <span className="text-xs font-bold text-green-500">{ag.successRate}%</span>
                          </div>
                          <div className="bg-black/40 border border-[#222] p-1.5 rounded">
                            <span className="text-[8px] text-gray-500 block uppercase">Solde</span>
                            <span className="text-xs font-bold text-[#ffdf00]">{ag.bankrollUnits.toLocaleString('fr-FR')} €</span>
                          </div>
                        </div>

                        <button className="w-full py-1.5 bg-[#ffdf00]/10 hover:bg-[#ffdf00] hover:text-[#003b21] hover:font-black border border-[#ffdf00]/30 text-white font-bold text-[10px] uppercase rounded transition-all font-mono">
                          Consulter l'historique 📂
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Back button and title */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111111] py-2.5 px-4 rounded-lg border border-[#222]/85">
                  <div className="flex items-center gap-3 animate-fadeIn">
                    <button
                      onClick={() => setHistorySelectedTipster('none')}
                      className="px-2.5 py-1 bg-[#222] hover:bg-[#333] hover:text-white text-gray-300 font-mono text-[9px] font-bold rounded uppercase flex items-center gap-1 cursor-pointer transition border border-[#333]"
                    >
                      ⬅️ Retour
                    </button>
                    <div>
                      <h3 className="text-xs font-black text-white uppercase font-mono tracking-wider">
                        📁 Historique : {(agents.find(a => a.id === historySelectedTipster))?.name}
                      </h3>
                      <p className="text-[9.5px] text-gray-400 font-mono mt-0.5 leading-none">
                        Journal de l'expert {(agents.find(a => a.id === historySelectedTipster))?.specialty}.
                      </p>
                    </div>
                  </div>

                  {/* Filters list */}
                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                    <select
                      value={sportFilter}
                      onChange={(e) => { setSportFilter(e.target.value); setCurrentPage(1); }}
                      className="text-[10px] bg-black border border-[#222] rounded px-2 py-1 text-white font-mono focus:outline-none cursor-pointer"
                    >
                      <option value="all">🌍 disciplines</option>
                      <option value="foot">⚽️ Football</option>
                      <option value="basket">🏀 Basketball</option>
                      <option value="tennis">🎾 Tennis</option>
                      <option value="hockey">🏒 Hockey</option>
                      <option value="boxe">🥊 Boxe</option>
                      <option value="mma">🥋 MMA</option>
                    </select>

                    <select
                      value={resultFilter}
                      onChange={(e) => { setResultFilter(e.target.value as any); setCurrentPage(1); }}
                      className="text-[10px] bg-black border border-[#222] rounded px-2 py-1 text-white font-mono focus:outline-none cursor-pointer"
                    >
                      <option value="all">Résultats : Tous</option>
                      <option value="win">Gagnés</option>
                      <option value="loss">Perdus</option>
                    </select>

                    <select
                      value={monthWeekFilter}
                      onChange={(e) => { setMonthWeekFilter(e.target.value); setCurrentPage(1); }}
                      className="text-[10px] bg-black border border-[#222] rounded px-2 py-1 text-white font-mono focus:outline-none cursor-pointer"
                    >
                      <option value="all">Toutes les périodes</option>
                      {uniqueMonths.map((m) => (
                        <option key={m} value={m}>{getMonthNameFR(m)}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Structured Table Months & Weeks */}
                {groupedData.length > 0 ? (
                  <div className="space-y-4">
                    {groupedData.map((monthGroup) => (
                      <div key={monthGroup.monthKey} className="space-y-3 animate-fadeIn">
                        {/* Monthly Header */}
                        <div className="bg-[#121212] border border-[#222] px-3 py-1.5 rounded-lg flex items-center justify-between">
                          <h3 className="text-[11px] font-mono font-extrabold text-white uppercase tracking-wider">{monthGroup.monthText}</h3>
                          <div className="flex items-center space-x-3 text-[9.5px] text-gray-400 font-mono">
                            <span>Volume: <strong>{monthGroup.totalPicks}</strong> paris</span>
                            <span>Bilan: <strong className={monthGroup.totalUnits >= 0 ? "text-green-500" : "text-red-500"}>{monthGroup.totalUnits >= 0 ? '+' : ''}{monthGroup.totalUnits} €</strong></span>
                          </div>
                        </div>

                        {/* Weekly subsections */}
                        {monthGroup.weeks.map((weekGroup) => (
                          <div key={weekGroup.weekKey} className="bg-[#111111] rounded-lg border border-[#222] overflow-hidden ml-0 md:ml-3">
                            <div className="bg-[#161616]/75 px-3 py-1.5 border-b border-[#222] flex items-center justify-between text-[10px] font-mono">
                              <span className="font-bold text-[#f7c600] uppercase">{weekGroup.weekLabel}</span>
                              <div className="flex items-center space-x-3 text-[9.5px] text-gray-500">
                                <span>{weekGroup.wins}W - {weekGroup.losses}L</span>
                                <span className={weekGroup.totalUnits >= 0 ? "text-[#22c55e]" : "text-red-400"}>
                                  Bilan : {weekGroup.totalUnits >= 0 ? '+' : ''}{weekGroup.totalUnits} €
                                </span>
                              </div>
                            </div>

                            {/* Physical Tickets Stacked List */}
                            <div className="flex flex-col gap-4 p-3 bg-black/20 border-t border-[#222]/40 items-center w-full max-w-2xl mx-auto">
                              {weekGroup.picks.map((p) => renderPickItem(p, false))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#111111] p-8 text-center rounded border border-[#222] text-gray-500 font-mono text-[10.5px]">
                    Aucun pari ne correspond à vos filtres de recherche ou n'a encore été archivé.
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === 'broadcasts' && (
          <section className="max-w-6xl mx-auto px-6 py-6 space-y-6 animate-fadeIn">
            {/* Grid of Broadcast Cards */}
            {(() => {
              const filteredList = [...broadcasts].sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

              if (filteredList.length === 0) {
                return (
                  <div className="bg-[#111] border border-[#222] rounded-xl p-12 text-center text-gray-500 text-xs font-mono">
                    Aucune analyse ou information ne correspond à la sélection.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredList.map((b) => {
                    const isVIP = !b.isPublic;
                    const author = agents.find(ag => ag.id === b.agentId);
                    
                    return (
                      <div 
                        key={b.id}
                        onClick={() => {
                          if (isVIP) {
                            setShowVIPTeaserDialog(true);
                          } else {
                            setSelectedBroadcastDetails(b);
                          }
                        }}
                        className="bg-[#111] border border-[#222] hover:border-[#f7c600]/30 rounded-xl overflow-hidden shadow-lg hover:shadow-black/70 transition-all duration-200 flex flex-col justify-between h-full cursor-pointer"
                      >
                        <div>
                          {/* Standardized small Thumbnail */}
                          <div className="relative h-44 bg-black/80 border-b border-[#222]/80 overflow-hidden flex items-center justify-center">
                            {b.imageUrl ? (
                              <img 
                                referrerPolicy="no-referrer"
                                src={b.imageUrl} 
                                alt={b.title} 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center text-[#ffdf00]/30 font-mono gap-1.5">
                                <Volume2 size={36} className="animate-pulse text-[#ffdf00]/50" />
                                <span className="text-[9px] uppercase font-bold tracking-widest text-[#ffdf00]/40">INFOS & ANALYSES</span>
                              </div>
                            )}
                            
                            {/* Visibility label in top-corner */}
                            <div className="absolute top-2.5 right-2.5 z-10">
                              {isVIP ? (
                                <span className="bg-green-500 text-white font-mono font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow shadow-black border border-green-400/20">
                                  👑 VIP 🔒
                                </span>
                              ) : (
                                <span className="bg-[#ffdf00] text-black font-mono font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow shadow-black">
                                  🔓 GRATUIT
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Card Content */}
                          <div className="p-4 space-y-3">
                            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                              <span className="text-[#ffdf00] font-black uppercase tracking-wider">👤 {author?.name || 'ADMIN'}</span>
                              <span>🕒 {new Date(b.dateTime).toLocaleDateString('fr-FR')}</span>
                            </div>
                            
                            <h3 className="font-mono font-extrabold text-xs text-white uppercase tracking-tight leading-snug line-clamp-2">
                              {b.title}
                            </h3>

                            <p className="text-[11px] leading-relaxed text-gray-400 line-clamp-3 font-sans">
                              {b.content}
                            </p>
                          </div>
                        </div>

                        {/* Read/Unlock Actions */}
                        <div className="p-4 border-t border-[#222]/40 bg-black/10">
                          {isVIP ? (
                            <button
                              onClick={() => setShowVIPTeaserDialog(true)}
                              className="w-full py-2 bg-[#22c55e] text-white font-mono text-[10px] uppercase font-black rounded-lg cursor-pointer hover:bg-green-600 transition shadow-[0_2px_6px_rgba(34,197,94,0.3)] flex items-center justify-center gap-1 border border-green-400/10"
                            >
                              👑 DEBLOQUER L'ANALYSE
                            </button>
                          ) : (
                            <div className="flex gap-2 w-full">
                              <button
                                type="button"
                                onClick={() => setSelectedBroadcastDetails(b)}
                                className="flex-grow py-1.5 bg-[#014026] hover:bg-[#01351f] text-white/95 border border-[#0d6b41]/50 shadow-sm text-[9.5px] font-mono uppercase font-black rounded-lg cursor-pointer transition flex items-center justify-center gap-1"
                              >
                                💻 LIRE L'ANALYSE
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSharePick(null);
                                  setSelectedShareBroadcast(b);
                                  setIsShareOpen(true);
                                }}
                                className="px-2.5 py-1.5 bg-[#ffdf00]/15 hover:bg-[#ffdf00] hover:text-[#014026] text-[#ffdf00] border border-[#ffdf00]/20 font-mono text-[9.5px] uppercase font-black rounded-lg cursor-pointer transition flex items-center gap-1 shrink-0"
                              >
                                🔗 Partager
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        )}

        {/* Continuous Ticker Tape of Past Results */}
        {settledPicks.length > 0 && (
          <div className="w-full bg-[#111111]/80 backdrop-blur border-y border-[#222] py-4 mt-8 overflow-hidden whitespace-nowrap relative select-none">
            <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#0a0a0a] to-transparent z-10 pointer-events-none"></div>
            <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#0a0a0a] to-transparent z-10 pointer-events-none"></div>
            <div className="animate-marquee inline-flex gap-8 items-center">
              {[...settledPicks, ...settledPicks, ...settledPicks, ...settledPicks].map((p, idx) => {
                const sportDetail = getSportDetails(p.sport);
                const win = p.status === 'win';
                return (
                  <div key={`${p.id}-${idx}`} className="inline-flex items-center space-x-2 px-4 py-1.5 bg-black/60 border border-[#222]/80 rounded-full font-mono text-[11px] text-gray-300 shadow">
                    <span className="text-xs">{sportDetail.emoji}</span>
                    <span className="font-extrabold text-white tracking-tight">{p.matchName}</span>
                    <span className="text-gray-500">|</span>
                    <span className="text-gray-400">Pari: <strong className="text-gray-200">{p.betType}</strong></span>
                    <span className="text-gray-500">|</span>
                    <span className="text-gray-400">Cote: <strong className="text-[#f7c600]">{p.odds.toFixed(2)}</strong></span>
                    <span className="text-gray-500">|</span>
                    {win ? (
                      <span className="bg-green-500/20 text-green-400 border border-green-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                        ✅ GAGNÉ (+{(p.odds * p.stakeUnits - p.stakeUnits).toFixed(1)}€)
                      </span>
                    ) : (
                      <span className="bg-red-500/20 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                        ❌ PERDU (-{p.stakeUnits}€)
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section: Sport coverage */}
        <section className="bg-[#111111] border-y border-[#222] py-12 px-6">
          <div className="max-w-6xl mx-auto text-center">
            <h2 className="text-md font-bold uppercase text-white mb-8 tracking-wider font-mono">
              ⚽️ SPORTS ANALYSÉS PAR NOS PROFESSIONNELS 🏀
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-[#161616] py-4 rounded border border-[#222] hover:border-[#f7c600] transition">
                <span className="text-2xl block mb-1">⚽️</span>
                <span className="text-[11px] text-[#9ca3af] uppercase font-mono font-bold">Football</span>
              </div>
              <div className="bg-[#161616] py-4 rounded border border-[#222] hover:border-[#f7c600] transition">
                <span className="text-2xl block mb-1">🏀</span>
                <span className="text-[11px] text-[#9ca3af] uppercase font-mono font-bold">Basketball</span>
              </div>
              <div className="bg-[#161616] py-4 rounded border border-[#222] hover:border-[#f7c600] transition">
                <span className="text-2xl block mb-1">🎾</span>
                <span className="text-[11px] text-[#9ca3af] uppercase font-mono font-bold">Tennis</span>
              </div>
              <div className="bg-[#161616] py-4 rounded border border-[#222] hover:border-[#f7c600] transition">
                <span className="text-2xl block mb-1">🏒</span>
                <span className="text-[11px] text-[#9ca3af] uppercase font-mono font-bold">Hockey</span>
              </div>
              <div className="bg-[#161616] py-4 rounded border border-[#222] hover:border-[#f7c600] transition">
                <span className="text-2xl block mb-1">🥊</span>
                <span className="text-[11px] text-[#9ca3af] uppercase font-mono font-bold">Boxe</span>
              </div>
              <div className="bg-[#161616] py-4 rounded border border-[#222] hover:border-[#f7c600] transition">
                <span className="text-2xl block mb-1">🥋</span>
                <span className="text-[11px] text-[#9ca3af] uppercase font-mono font-bold">MMA</span>
              </div>
            </div>
          </div>
        </section>

        {/* Call to action */}
        <section className="bg-gradient-to-t from-[#0a0a0a] to-[#070707] py-16 px-6 text-center">
          <div className="max-w-xl mx-auto">
            <h2 className="text-xl font-mono font-black text-[#f7c600] mb-3 uppercase tracking-tight">
              NE LAISSEZ PLUS LE HASARD DÉCIDER
            </h2>
            <p className="text-xs text-[#9ca3af] mb-6 leading-relaxed font-mono">
              Rejoignez gratuitement dès aujourd'hui et stabilisez vos positions grâce aux combinés rigoureux rédigés par notre équipe.
            </p>
            <button
              id="cta-join-visitor"
              onClick={onOpenRegister}
              className="bg-[#f7c600] text-black font-sans font-black text-xs px-8 py-3.5 rounded uppercase tracking-wider hover:scale-[1.03] transition-all shadow-[0_0_20px_rgba(247,198,0,0.25)] font-mono cursor-pointer"
            >
              Créer mon compte VIP gratuit
            </button>
            <p className="text-[9px] text-[#9ca3af] mt-4 font-mono">
              🛡️ Validation manuelle par l'administrateur. Pas de carte bancaire requise.
            </p>
          </div>
        </section>
      </main>

      {/* Footer / Mentions Légales Obligatoires */}
      <footer className="bg-[#0a0a0a] border-t border-[#1a1a1a] px-6 py-8 text-[10px] text-gray-500">
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-black tracking-widest text-[#f7c600] font-mono">BET OF THE DAY</span>
              <span className="text-[9px] text-gray-600 font-mono">| La rigueur mathématique au service de la bankroll</span>
            </div>
            
            <div className="flex flex-wrap gap-4 text-[9px] uppercase font-bold tracking-widest text-[#9ca3af]">
              <button id="link-mentions-visitor" onClick={() => onSelectPage('mentions')} className="hover:text-[#f7c600] transition font-mono">Mentions</button>
              <button id="link-cgu-visitor" onClick={() => onSelectPage('cgu')} className="hover:text-[#f7c600] transition font-mono">CGU</button>
              <button id="link-confidentialite-visitor" onClick={() => onSelectPage('conf')} className="hover:text-[#f7c600] transition font-mono">Confidentialité</button>
              <a href={`mailto:${dbStore.getContactEmail()}`} className="hover:text-[#f7c600] transition font-mono">Contact</a>
            </div>
          </div>

          <div className="border-t border-[#111] pt-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-[9px] leading-relaxed text-[#9ca3af]">
            <div className="max-w-3xl">
              <span className="text-[#f87171] font-bold uppercase tracking-widest block mb-1">⚠️ ATTENTION DANGER D'ADDICTION :</span>
              Les paris sportifs comportent des risques financiers. Ne pariez que l'argent que vous pouvez vous permettre de perdre. Interdit aux mineurs de moins de 18 ans. Les jeux d’argent et de hasard peuvent être dangereux : pertes d’argent, conflits familiaux, addiction… Retrouvez nos conseils sur <a href="https://www.joueurs-info-service.fr" target="_blank" rel="noopener noreferrer" className="text-[#f7c600] underline">joueurs-info-service.fr</a> ou au <strong className="text-white">09 74 75 13 13</strong>. Ce site ne constitue pas un conseil financier.
            </div>
            <div className="text-left md:text-right shrink-0 font-mono text-gray-700">
              Copyright © 2026 — Tous droits réservés.
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL 0: SYSTEME DE PARTAGE INTERACTIF (TICKETS & ANALYSES PUBLICS) */}
      {isShareOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fadeIn font-mono">
          <div className="bg-[#0c0c0c] border border-[#1b6144]/50 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl relative text-white">
            {/* Top Close x */}
            <button
              type="button"
              onClick={() => {
                setIsShareOpen(false);
                setSelectedSharePick(null);
                setSelectedShareBroadcast(null);
                setCouponCopied(false);
              }}
              className="absolute top-3 right-3 text-gray-500 hover:text-white transition-colors cursor-pointer text-sm font-bold w-6 h-6 rounded-full bg-black/50 border border-[#222] flex items-center justify-center"
            >
              ✕
            </button>

            {/* Brand Logo Header Block */}
            <div className="flex flex-col items-center justify-center py-5 bg-gradient-to-b from-[#126e51]/20 to-black/60 border-b border-[#222]/80">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#ffdf00] to-yellow-500 flex items-center justify-center text-white font-extrabold text-xl shadow-[0_0_15px_rgba(255,223,0,0.3)] animate-pulse border border-[#ffdf00]/30 select-none">
                🎯
              </div>
              <h1 className="text-sm font-black tracking-widest text-[#ffdf00] mt-2.5 uppercase">BET OF DAY</h1>
              <p className="text-[9px] uppercase text-gray-400 font-bold tracking-wider mt-0.5">Partage d'Analyse & Prono Certifié</p>
            </div>

            {/* Modal Body Preview */}
            <div className="p-5 space-y-4">
              {selectedSharePick && (
                <div className="bg-[#111111] border border-[#ffdf00]/10 p-3.5 rounded-xl space-y-3 shadow-inner">
                  <div className="flex items-center justify-between border-b border-[#222]/60 pb-2">
                    <span className="text-[9px] text-[#ffdf00] bg-[#ffdf00]/10 border border-[#ffdf00]/20 px-2 py-0.5 rounded font-black uppercase">
                      🎫 TICKET PUBLIC
                    </span>
                    <span className="text-[8.5px] text-gray-500 font-bold">COTE TRACÉE</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[8.5px] text-gray-500 uppercase tracking-wider block">Événement :</span>
                    <h4 className="text-xs font-black text-white leading-snug">
                      {selectedSharePick.matchName}
                    </h4>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[8.5px] text-gray-500 uppercase tracking-wider block">Choix Recommandé :</span>
                    <p className="text-[11px] font-black text-[#22c55e] uppercase">
                      👉 {selectedSharePick.betType}
                    </p>
                  </div>

                  {/* Quick details row */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1c1c1c] text-center">
                    <div className="bg-black/50 p-1.5 rounded border border-[#222]/80">
                      <span className="text-[8px] text-gray-500 block uppercase">Cote</span>
                      <span className="text-xs font-black text-[#ffdf00]">{selectedSharePick.odds.toFixed(2)}</span>
                    </div>
                    <div className="bg-black/50 p-1.5 rounded border border-[#222]/80">
                      <span className="text-[8px] text-gray-500 block uppercase">Confiance</span>
                      <span className="text-xs font-black text-white">{selectedSharePick.stakeUnits}/10 U</span>
                    </div>
                  </div>
                </div>
              )}

              {selectedShareBroadcast && (
                <div className="bg-[#111111] border border-[#1b6144]/10 p-4 rounded-xl space-y-3 shadow-inner">
                  <div className="flex items-center justify-between border-b border-[#222]/60 pb-2">
                    <span className="text-[9px] text-[#229ED9] bg-[#229ED9]/10 border border-[#229ED9]/20 px-2 py-0.5 rounded font-black uppercase">
                      📡 INFOS & ANALYSES
                    </span>
                    <span className="text-[9px] text-gray-400 font-bold">100% DECRYPTÉ</span>
                  </div>

                  {selectedShareBroadcast.imageUrl && (
                    <div className="relative h-28 bg-black/40 rounded-lg overflow-hidden border border-[#222] shadow-md">
                      <img
                        referrerPolicy="no-referrer"
                        src={selectedShareBroadcast.imageUrl}
                        alt="Analyse preview"
                        className="w-full h-full object-cover opacity-90"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <h4 className="text-xs font-black text-white leading-normal uppercase text-[#ffdf00] tracking-tight">
                      {selectedShareBroadcast.title}
                    </h4>
                    <p className="text-[10px] leading-relaxed text-gray-400 line-clamp-3 font-sans italic mt-1">
                      "{selectedShareBroadcast.content}"
                    </p>
                  </div>
                </div>
              )}

              {/* Share Channels */}
              <div className="space-y-3 pt-2">
                <span className="text-[9px] uppercase text-gray-500 font-bold tracking-widest block text-center">Partager via</span>
                
                <div className="grid grid-cols-4 gap-2">
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(
                      selectedSharePick 
                        ? `🎯 PRONOSTIC EN COURS : ${selectedSharePick.matchName} (Cote: ${selectedSharePick.odds})`
                        : `📡 ANALYSE DU CRU : ${selectedShareBroadcast?.title}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/40 border border-[#222] hover:border-[#229ED9]/50 hover:bg-[#229ED9]/5 transition-all text-gray-400 hover:text-[#229ED9]"
                  >
                    <Send size={15} className="rotate-[-25deg] translate-x-[1px]" />
                    <span className="text-[8px] font-black uppercase mt-1 tracking-wider">Telegram</span>
                  </a>

                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/40 border border-[#222] hover:border-[#1877F2]/50 hover:bg-[#1877F2]/5 transition-all text-gray-400 hover:text-[#1877F2]"
                  >
                    <Facebook size={15} />
                    <span className="text-[8px] font-black uppercase mt-1 tracking-wider">Facebook</span>
                  </a>

                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                      selectedSharePick 
                        ? `🎯 PRONOSTIC EN COURS: ${selectedSharePick.matchName} (Cote: ${selectedSharePick.odds})`
                        : `📡 ANALYSE DU CRU: ${selectedShareBroadcast?.title}`
                    )}&url=${encodeURIComponent(window.location.href)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/40 border border-[#222] hover:border-white/50 hover:bg-white/5 transition-all text-gray-400 hover:text-white"
                  >
                    <Twitter size={15} />
                    <span className="text-[8px] font-black uppercase mt-1 tracking-wider">Twitter X</span>
                  </a>

                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      (selectedSharePick 
                        ? `🎯 PRONOSTIC EN COURS: ${selectedSharePick.matchName} (Cote: ${selectedSharePick.odds}) - ${window.location.href}`
                        : `📡 ANALYSE DU CRU: ${selectedShareBroadcast?.title} - ${window.location.href}`)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-black/40 border border-[#222] hover:border-[#25D366]/50 hover:bg-[#25D366]/5 transition-all text-gray-400 hover:text-[#25D366]"
                  >
                    <span className="text-xs font-black text-[#25D366]">WA</span>
                    <span className="text-[8px] font-black uppercase mt-1.5 tracking-wider">WhatsApp</span>
                  </a>
                </div>

                {/* Direct copy coupons link */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const shareText = selectedSharePick
                        ? `🎯 BET OF DAY - PRONOSTIC SPORTIF : ${selectedSharePick.matchName} (${selectedSharePick.betType}) - Cote: ${selectedSharePick.odds} - Retrouve tous nos pronos sur : ${window.location.href}`
                        : `📡 BET OF DAY - ANALYSE SCIENTIFIQUE : ${selectedShareBroadcast?.title} - Lu sur : ${window.location.href}`;
                      navigator.clipboard.writeText(shareText);
                      setCouponCopied(true);
                      setTimeout(() => setCouponCopied(false), 2500);
                    }}
                    className={`w-full py-2.5 rounded-xl border font-mono text-[9px] uppercase font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      couponCopied
                        ? 'bg-[#22c55e] text-white border-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.3)]'
                        : 'bg-gradient-to-r from-[#ffdf00] to-yellow-500 text-black border-yellow-500 hover:opacity-95'
                    }`}
                  >
                    {couponCopied ? '✅ LIEN DE COUPE-FILE COPIÉ' : '📋 COPIER LE LIEN DIRECT DE PARTAGE'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: DETAILS DU FLASHD'INFO PUBLIC */}
      {selectedBroadcastDetails && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0c0c0c] border border-[#222] rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl my-8 sm:my-12">
            {/* Header */}
            <div className="bg-[#126e51]/10 px-6 py-4 border-b border-[#222] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-[#f7c600]/10 text-[#f7c600] border border-[#f7c600]/20 px-2.5 py-0.5 rounded font-mono font-bold uppercase">
                  📡 Flash Info Public
                </span>
                <span className="text-xs text-gray-500 font-mono">
                  {new Date(selectedBroadcastDetails.dateTime).toLocaleDateString('fr-FR')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBroadcastDetails(null)}
                className="text-gray-400 hover:text-white font-mono text-lg transition p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Container */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 text-left">
              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 font-mono uppercase tracking-widest">
                  Auteur: {agents.find(ag => ag.id === selectedBroadcastDetails.agentId)?.name || 'Général / Global'}
                </p>
                <h3 className="text-base font-bold text-white uppercase font-mono tracking-tight leading-snug">
                  {selectedBroadcastDetails.title}
                </h3>
              </div>

              {/* Text content */}
              <p className="text-xs leading-relaxed text-gray-300 font-sans whitespace-pre-wrap">
                {selectedBroadcastDetails.content}
              </p>

              {/* Full Image - only show if there is no video and no audio to avoid showing it twice */}
              {selectedBroadcastDetails.imageUrl && !selectedBroadcastDetails.videoUrl && !selectedBroadcastDetails.audioUrl && (
                <div className="rounded overflow-hidden border border-[#222]/80 bg-black/40 w-full">
                  <p className="text-[8px] text-gray-500 font-mono mb-1 uppercase">Illustration / Coupon combiné (sans coupure) :</p>
                  <img
                    referrerPolicy="no-referrer"
                    src={selectedBroadcastDetails.imageUrl}
                    alt={selectedBroadcastDetails.title}
                    className="w-full h-auto object-contain max-h-none"
                  />
                </div>
              )}

              {/* Video Player - with grand ecran capability */}
              {selectedBroadcastDetails.videoUrl && (
                <CustomVideoPlayer src={getDirectMediaUrl(selectedBroadcastDetails.videoUrl)} />
              )}

              {/* Audio Player */}
              {selectedBroadcastDetails.audioUrl && (
                <CustomAudioPlayer src={getDirectMediaUrl(selectedBroadcastDetails.audioUrl)} />
              )}

              {/* LIKES & GAGNANT VALIDE (REVIEWS GOOD/BAD VOTE) */}
              <div className="pt-5 border-t border-[#222]/60 mt-4 space-y-4">
                
                {/* Likes Segment */}
                <div className="flex items-center justify-between bg-black/50 p-3 rounded-lg border border-[#222]/80">
                  <div className="text-left">
                    <span className="block text-[9px] text-gray-500 uppercase font-mono tracking-widest">Appréciation de l'analyse :</span>
                    <span className="text-xs text-white font-semibold">{selectedBroadcastDetails.likes || 0} utilisateurs ont aimé</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLikeBroadcast(selectedBroadcastDetails.id)}
                    className="flex items-center gap-1 bg-[#f7c600]/10 hover:bg-[#f7c600] text-[#f7c600] hover:text-black hover:scale-105 transition-all px-3 py-1.5 rounded text-[10px] font-mono font-black uppercase cursor-pointer border border-[#f7c600]/20"
                  >
                    ❤️ LIKER
                  </button>
                </div>

                {/* Analysis evaluation (Good/Bad votes) - only active if isAnalysis is true */}
                {selectedBroadcastDetails.isAnalysis && (
                  <div className="space-y-2 bg-black/40 p-4 rounded-lg border border-[#1b6144]/20 text-left">
                    <div className="flex justify-between items-center border-b border-[#222] pb-2 mb-2">
                      <span className="block text-[9px] text-[#ffdf00] uppercase font-mono font-bold tracking-widest">🧠 Évaluation de l'Analyse :</span>
                      <span className="text-[10px] text-gray-500 font-mono font-bold">Aidez la communauté</span>
                    </div>
                    
                    <p className="text-xs text-gray-400 font-sans mb-3">La projection de l'expert est-elle valide ? Donnez votre avis :</p>
                    
                    <div className="grid grid-cols-2 gap-3 font-mono">
                      {/* Good projection vote */}
                      <button
                        type="button"
                        onClick={() => handleVoteBroadcast(selectedBroadcastDetails.id, 'good')}
                        className="flex flex-col items-center justify-center py-2.5 rounded-lg border bg-green-500/5 hover:bg-green-500/15 border-green-500/15 hover:border-green-500 text-green-400 transition cursor-pointer hover:scale-[1.01]"
                      >
                        <span className="text-[11px] mb-0.5">👍 BIEN VU / PROPRE</span>
                        <span className="text-[10px] font-black bg-green-500/10 text-green-300 px-3 py-1 rounded-full mt-1.5">
                          {selectedBroadcastDetails.votesGood || 0} votes
                        </span>
                      </button>

                      {/* Bad projection vote */}
                      <button
                        type="button"
                        onClick={() => handleVoteBroadcast(selectedBroadcastDetails.id, 'bad')}
                        className="flex flex-col items-center justify-center py-2.5 rounded-lg border bg-red-400/5 hover:bg-red-400/15 border-red-400/15 hover:border-red-400 text-red-400 transition cursor-pointer hover:scale-[1.01]"
                      >
                        <span className="text-[11px] mb-0.5">👎 RISQUÉ / ÉVITER</span>
                        <span className="text-[10px] font-black bg-red-400/10 text-red-300 px-3 py-1 rounded-full mt-1.5">
                          {selectedBroadcastDetails.votesBad || 0} votes
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Social Share Buttons */}
                <div className="pt-4 border-t border-[#222]/50 space-y-2.5 text-left">
                  <span className="block text-[9px] text-[#f7c600] uppercase font-mono font-bold tracking-widest">📢 Partager cette analyse avec vos proches :</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Facebook */}
                    <a 
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded bg-[#3b5998]/10 hover:bg-[#3b5998] text-[#3b5998] hover:text-white border border-[#3b5998]/20 transition text-[9px] font-mono font-bold flex items-center gap-1.5 cursor-pointer hover:scale-105"
                      title="Partager sur Facebook"
                    >
                      <Facebook size={12} />
                      <span>Facebook</span>
                    </a>
                    {/* X (Twitter) */}
                    <a 
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(selectedBroadcastDetails.title)}&url=${encodeURIComponent(window.location.href)}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 hover:text-white text-gray-400 border border-white/10 transition text-[9px] font-mono font-bold flex items-center gap-1.5 cursor-pointer hover:scale-105"
                      title="Partager sur X"
                    >
                      <Twitter size={11} />
                      <span>X</span>
                    </a>
                    {/* Telegram */}
                    <a 
                      href={`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(selectedBroadcastDetails.title)}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded bg-[#0088cc]/10 hover:bg-[#0088cc] text-[#0088cc] hover:text-white border border-[#0088cc]/20 transition text-[9px] font-mono font-bold flex items-center gap-1.5 cursor-pointer hover:scale-105"
                      title="Partager sur Telegram"
                    >
                      <Send size={11} className="-rotate-12" />
                      <span>Telegram</span>
                    </a>
                    {/* WhatsApp */}
                    <a 
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(selectedBroadcastDetails.title + ' ' + window.location.href)}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded bg-[#25d366]/10 hover:bg-[#25d366] text-[#25d366] hover:text-white border border-[#25d366]/20 transition text-[9px] font-mono font-bold flex items-center gap-1.5 cursor-pointer hover:scale-105"
                      title="Partager sur WhatsApp"
                    >
                      <span className="text-xs">💬</span>
                      <span>WhatsApp</span>
                    </a>
                    {/* Copy URL */}
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(`${selectedBroadcastDetails.title} - ${window.location.href}`);
                        alert("Lien complet d'analyse copié ! Envoyez-le sur Instagram ou autre.");
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#e1306c]/10 hover:bg-[#e1306c] text-[#e1306c] hover:text-white border border-[#e1306c]/20 transition text-[9px] font-mono font-bold flex items-center gap-1.5 cursor-pointer hover:scale-105"
                      title="Copier le coupon de partage"
                    >
                      <Instagram size={11} />
                      <span>Copier le Lien</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="bg-black/40 px-6 py-4 border-t border-[#222] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedBroadcastDetails(null)}
                className="bg-[#222] hover:bg-[#333] text-white text-xs font-mono font-bold uppercase tracking-wider px-5 py-2 rounded transition cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: FORCAGE TEASER VIP (ALERT / SUBSCRIPTION TEASER) */}
      {showVIPTeaserDialog && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-[#0b0c0b] border-2 border-green-500/30 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl text-center p-6 space-y-4 my-8 sm:my-12 relative">
            <div className="absolute top-3 right-3 z-10">
              <button
                type="button"
                onClick={() => setShowVIPTeaserDialog(false)}
                className="text-gray-400 hover:text-white font-mono text-sm transition p-1 bg-black/50 rounded-full border border-white/10 w-7 h-7 flex items-center justify-center cursor-pointer hover:border-white/20"
                title="Fermer"
              >
                ✕
              </button>
            </div>

            <div className="w-16 h-16 bg-green-500/10 text-green-500 border border-green-500/20 rounded-full flex items-center justify-center mx-auto text-3xl animate-bounce">
              👑
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#22c55e] font-mono">Contenu Réservé VIP</h3>
              <p className="text-xs text-white uppercase font-mono font-bold">Analyse & Coupons Privés</p>
            </div>

            <p className="text-[11px] text-gray-400 font-sans leading-relaxed">
              Cette analyse ultra-détaillée avec combiné, graphiques de confiance à l'appui, est réservée en temps réel exclusif à nos abonnés VIP payants. Rejoignez l'élite des parieurs !
            </p>

            <div className="border border-green-950/40 rounded-lg p-3 bg-black/40 text-left font-mono space-y-1.5">
              <p className="text-[10px] text-green-400 flex items-center gap-1.5">
                <span>⚡</span> Accès instantané 24h/24
              </p>
              <p className="text-[10px] text-green-400 flex items-center gap-1.5">
                <span>⚡</span> Paris exclusifs de Marie, Andy & Franck
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowVIPTeaserDialog(false);
                  onOpenRegister();
                }}
                className="w-full bg-[#22c55e] hover:bg-green-400 text-black font-mono font-black text-xs uppercase py-2.5 rounded-lg shadow transition cursor-pointer"
              >
                👑 Créer mon compte abonné
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowVIPTeaserDialog(false);
                  onOpenLogin();
                }}
                className="w-full bg-[#111] hover:bg-[#222] text-gray-300 font-mono text-[10px] font-bold uppercase py-2 rounded-lg transition cursor-pointer"
              >
                Déjà VIP ? Me connecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
