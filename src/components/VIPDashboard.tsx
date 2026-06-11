import React, { useState, useEffect, useRef } from 'react';
import { dbStore } from '../utils/db';
import { Pick, SportAgent, SportAgentId, Broadcast } from '../types';
import { 
  TrendingUp, Calendar, Download, ChevronDown, ChevronUp, User, Award, ShieldAlert, BookOpen, Clock, LogOut, Volume2, ChevronLeft, ChevronRight, Facebook, Twitter, Instagram, Youtube, Music, Send, Lock, Megaphone, Folder, Users
} from 'lucide-react';
import { getSportDetails } from './VisitorView';
import { DualTeamLogos } from './DualTeamLogos';
import { LeagueBadge } from './LeagueBadge';
import { CustomAudioPlayer, CustomVideoPlayer } from './CustomMediaPlayer';

// Helper to convert Dropbox URLs for direct stream playing
function getDirectMediaUrl(url: string | undefined): string | undefined {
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

interface VIPDashboardProps {
  memberEmail: string;
  memberFirstName: string;
  onLogout: () => void;
  onSelectPage: (page: 'mentions' | 'cgu' | 'conf') => void;
}

export default function VIPDashboard({ memberEmail, memberFirstName, onLogout, onSelectPage }: VIPDashboardProps) {
  const [activeTab, setActiveTab] = useState<'public_picks' | 'picks' | 'bankroll' | 'tipsters' | 'history' | 'broadcasts'>('picks');
  const [selectedTipsterId, setSelectedTipsterId] = useState<SportAgentId | null>(null);
  const [tipsterSubTab, setTipsterSubTab] = useState<'pending' | 'history' | 'stats' | 'sports' | 'broadcast'>('pending');
  const [showSportsStats, setShowSportsStats] = useState(true);
  const [agents, setAgents] = useState<SportAgent[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);

  const activeFiltersRef = useRef<HTMLDivElement>(null);
  const activeFiltersPaused = useRef<boolean>(false);
  const publicFiltersRef = useRef<HTMLDivElement>(null);
  const publicFiltersPaused = useRef<boolean>(false);

  // Automated slow scrolling loop for mobile filters
  useEffect(() => {
    let activeInterval: any;
    let publicInterval: any;
    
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

    activeInterval = startScroll(activeFiltersRef, activeFiltersPaused);
    publicInterval = startScroll(publicFiltersRef, publicFiltersPaused);

    return () => {
      clearInterval(activeInterval);
      clearInterval(publicInterval);
    };
  }, []);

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
  const [selectedBroadcastDetails, setSelectedBroadcastDetails] = useState<Broadcast | null>(null);
  const [globalBroadcastFilter, setGlobalBroadcastFilter] = useState<'all' | 'public' | 'vip'>('all');
  const [tipsterBroadcastFilter, setTipsterBroadcastFilter] = useState<'all' | 'public' | 'vip'>('all');
  
  const settledPicks = picks.filter(p => p.status !== 'pending').sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

  // Accordion state for analysis foldables
  const [expandedPickIds, setExpandedPickIds] = useState<Record<string, boolean>>({});

  // Custom confirmation modal state to bypass blocked native window.confirm inside sandboxed iframes
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const requestConfirmation = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(null);
      }
    });
  };

  // Share system for public picks
  const [copiedPickId, setCopiedPickId] = useState<string | null>(null);

  // Filters for historical table
  const [sportFilter, setSportFilter] = useState<string>('all');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss' | 'pending'>('all');
  const [monthWeekFilter, setMonthWeekFilter] = useState<string>('all'); // Month value like "2026-05" or "all"
  const [currentPage, setCurrentPage] = useState(1);
  const [pickTypeFilter, setPickTypeFilter] = useState<'all' | 'simple' | 'combi'>('all');
  const [activePicksFilter, setActivePicksFilter] = useState<'all' | 'free' | 'vip'>('all');
  const [publicPickTypeFilter, setPublicPickTypeFilter] = useState<'all' | 'simple' | 'combi'>('simple');
  const [publicActivePicksFilter, setPublicActivePicksFilter] = useState<'all' | 'free' | 'vip'>('free');

  // Bankroll Graph Filter
  const [bankrollFilterDays, setBankrollFilterDays] = useState<number>(30);
  const [bankrollSelectedTab, setBankrollSelectedTab] = useState<'all' | 'foot' | 'nba' | 'safe'>('all');

  // Load database entities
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
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  const recentBroadcasts = broadcasts.filter(b => {
    const ageMs = new Date().getTime() - new Date(b.dateTime).getTime();
    return ageMs <= 48 * 60 * 60 * 1000;
  });

  useEffect(() => {
    if (recentBroadcasts.length === 0) return;
    const scrollInterval = setInterval(() => {
      const el = document.getElementById('vip-broadcasts-track');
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

  // Filter Picks for VIP picks of the day (only private VIP picks, as public shouldn't show here)
  const todayPicks = picks.filter(p => !p.isPublic).slice(0, 8);

  // Toggle expanded picks
  const toggleExpand = (id: string) => {
    setExpandedPickIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportCSV = (filteredPicksList: Pick[]) => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Match,Pari,Cote,Mise (EUR),Resultat\n";
    
    filteredPicksList.forEach(p => {
      const formattedDate = new Date(p.dateTime).toLocaleDateString('fr-FR');
      const row = `"${formattedDate}","${p.matchName}","${p.betType}",${p.odds},${p.stakeUnits},"${p.status}"`;
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BetOfToday_Export_Picks_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // HTML5 Canvas Line Chart Renderer
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipsterCanvasRef = useRef<HTMLCanvasElement>(null);
  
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

  useEffect(() => {
    if (activeTab !== 'bankroll' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    
    // Set sizing in relation to reactive sizing
    const container = canvas.parentElement;
    if (container) {
      canvas.width = container.clientWidth * 2;
      canvas.height = 360 * 2;
      canvas.style.width = '100%';
      canvas.style.height = '360px';
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fetch chronological historical series
    const rawHistory = dbStore.getBankrollEvolutionData(bankrollFilterDays);
    if (rawHistory.length === 0) return;

    const width = canvas.width;
    const height = canvas.height;
    
    // Margins
    const paddingX = 80 * 2;
    const paddingY = 40 * 2;
    const graphWidth = width - paddingX * 1.5;
    const graphHeight = height - paddingY * 2;

    // Range definitions
    let allValues = rawHistory.flatMap(h => {
      if (bankrollSelectedTab === 'foot') return [h.foot];
      if (bankrollSelectedTab === 'nba') return [h.nba];
      if (bankrollSelectedTab === 'safe') return [h.safe];
      return [h.total];
    });
    let minVal = Math.min(...allValues) - 200;
    let maxVal = Math.max(...allValues) + 200;
    if (minVal < 0) minVal = 0; // prevent visual overflows

    const valRange = maxVal - minVal;

    // Clear background
    ctx.fillStyle = '#0f0f0f';
    ctx.fillRect(0, 0, width, height);

    // Draw horizontal grid lines & vertical values
    const gridLines = 5;
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1 * 2;
    ctx.font = `${10 * 2}px Inter`;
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
      ctx.fillText(rawHistory[idx].date, x, height - paddingY * 0.5);
    });

    // Drawing Curve logic
    const drawLine = (
      extractValue: (h: typeof rawHistory[0]) => number, 
      color: string, 
      lineWidth: number,
      isDashed = false
    ) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth * 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      
      if (isDashed) {
        ctx.setLineDash([4 * 2, 4 * 2]);
      } else {
        ctx.setLineDash([]);
      }

      rawHistory.forEach((h, index) => {
        const val = extractValue(h);
        const x = paddingX + (graphWidth / (rawHistory.length - 1)) * index;
        const y = paddingY + graphHeight - ((val - minVal) / valRange) * graphHeight;

        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
    };

    // Draw decorative ambient gradient glow under the total line
    ctx.beginPath();
    ctx.fillStyle = bankrollSelectedTab === 'all' 
      ? 'rgba(247, 198, 0, 0.05)' 
      : bankrollSelectedTab === 'foot' 
        ? 'rgba(59, 130, 246, 0.05)' 
        : bankrollSelectedTab === 'nba' 
          ? 'rgba(239, 68, 68, 0.05)' 
          : 'rgba(16, 185, 129, 0.05)';
          
    rawHistory.forEach((h, index) => {
      const val = bankrollSelectedTab === 'foot' 
        ? h.foot 
        : bankrollSelectedTab === 'nba' 
          ? h.nba 
          : bankrollSelectedTab === 'safe' 
            ? h.safe 
            : h.total;
      const x = paddingX + (graphWidth / (rawHistory.length - 1)) * index;
      const y = paddingY + graphHeight - ((val - minVal) / valRange) * graphHeight;
      if (index === 0) {
        ctx.moveTo(x, paddingY + graphHeight);
        ctx.lineTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      if (index === rawHistory.length - 1) {
        ctx.lineTo(x, paddingY + graphHeight);
      }
    });
    ctx.closePath();
    ctx.fill();

    // Render single beautiful path for Capital
    const curveColor = bankrollSelectedTab === 'all' 
      ? '#f7c600' 
      : bankrollSelectedTab === 'foot' 
        ? '#3b82f6' 
        : bankrollSelectedTab === 'nba' 
          ? '#ef4444' 
          : '#10b981';

    drawLine(h => {
      if (bankrollSelectedTab === 'foot') return h.foot;
      if (bankrollSelectedTab === 'nba') return h.nba;
      if (bankrollSelectedTab === 'safe') return h.safe;
      return h.total;
    }, curveColor, 3, false);

    // Reset dashed
    ctx.setLineDash([]);

  }, [activeTab, bankrollFilterDays, bankrollSelectedTab, picks]);

  // PROCESS HISTORY WITH FILTERED SUB-GROUPS MONTH & WEEK
  const filteredPicks = picks.filter(p => {
    // Exclude pending picks from general history completely
    if (p.status === 'pending') return false;

    if (sportFilter !== 'all') {
      if (sportFilter === 'boxe' && (p.sport === 'boxe' || p.sport === 'boxe_mma')) {
        // match
      } else if (sportFilter === 'mma' && (p.sport === 'mma' || p.sport === 'boxe_mma')) {
        // match
      } else if (p.sport !== sportFilter) {
        return false;
      }
    }
    if (agentFilter !== 'all' && p.agentId !== agentFilter) return false;
    if (resultFilter !== 'all' && p.status !== resultFilter) return false;
    if (monthWeekFilter !== 'all') {
      const pMonth = p.dateTime.slice(0, 7); // "YYYY-MM"
      if (pMonth !== monthWeekFilter) return false;
    }
    return true;
  }).sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  // Unique Month values in picks metadata for filter - only for non-pending picks
  const uniqueMonths = Array.from(new Set(picks.filter(p => p.status !== 'pending').map(p => p.dateTime.slice(0, 7)))).sort().reverse() as string[];

  // Pagination calculations (20 items per page)
  const itemsPerPage = 20;
  const totalPages = Math.ceil(filteredPicks.length / itemsPerPage) || 1;
  const paginatedPicks = filteredPicks.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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

  // Helper to compile weekly results on active filtered items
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

    paginatedPicks.forEach(pick => {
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

  const publicPicks = picks.filter(p => p.isPublic);
  const vipPicks = picks.filter(p => !p.isPublic);

  const activePublicPicks = picks.filter(p => p.isPublic && p.status === 'pending');
  const activeVipPicks = picks.filter(p => !p.isPublic && p.status === 'pending');

  const renderPickItem = (pick: Pick) => {
    const sportInfo = getSportDetails(pick.sport);
    const resolvedLeagueName = pick.pickType === 'combiné' 
      ? 'COMBINÉ' 
      : (pick.league?.trim() || (pick.sport === 'tennis' ? 'ATP / WTA' : pick.sport === 'basket' ? 'NBA / EURO' : sportInfo.label.toUpperCase()));
    const isExpanded = expandedPickIds[pick.id] || false;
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
        id={`vip-pick-card-${pick.id}`}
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
              onClick={() => {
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

            {/* Ticket Type Badge */}
            <span className="text-zinc-500 font-sans text-[9px] font-bold uppercase tracking-wider select-none shrink-0 ml-1">
              {pick.pickType === 'combiné' ? 'Combiné' : 'Pari simple'}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-grow flex flex-col gap-2 bg-transparent">
          <div className="space-y-2">
            {pick.pickType === 'combiné' && pick.selections && pick.selections.length > 0 ? (
              /* Parlay Selections */
              <div className="space-y-2.5 w-full">
                {pick.selections.map((sel, idx) => {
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
                })}
              </div>
            ) : (
              /* Simple Bet Selection matching stitch AI style */
              <div className="space-y-3.5">
                {/* Team Logos, VS Badge, and Cote block (Row 2) */}
                <div className="flex items-center justify-between gap-3 select-none">
                  <div className="flex-1 min-w-0">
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
                <div className="flex items-center justify-between gap-3">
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

          {/* Expert Analyser Drawer */}
          {pick.analysis && (
            <div className="mt-2 font-sans" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => toggleExpand(pick.id)}
                className="w-full flex items-center justify-center gap-1 text-[8px] uppercase font-bold text-[#faf089] tracking-wider hover:text-white transition-all py-1 bg-zinc-950/40 rounded border border-zinc-900 cursor-pointer font-mono shadow-sm"
              >
                {isExpanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                {isExpanded ? "Fermer l'analyse" : "💡 Voir l'analyse de l'expert"}
              </button>
              {isExpanded && (
                <p className="text-[9.5px] text-zinc-350 bg-zinc-950/60 p-2.5 rounded border border-zinc-900 mt-1 leading-relaxed italic font-sans animate-fade-in">
                  💡 {pick.analysis}
                </p>
              )}
            </div>
          )}

          {/* Stake and Gains footer (Row 4) with double border dividers */}
          <div className="flex items-center justify-between gap-4 border-t border-zinc-800/60 pt-2.5 mt-2.5 select-none">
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
                <span className="font-mono text-[#f7c600] text-xs font-black leading-none">{pick.stakeUnits}</span>
              </div>
              
              <div className={`flex items-center gap-1.5 bg-[#1a1a1a]/40 px-2 py-0.5 rounded-sm border ${isLoss ? 'border-red-500/10' : 'border-zinc-800/60'} font-mono`}>
                <span className="text-[8px] text-zinc-500 font-extrabold uppercase leading-none">Gains</span>
                <span className={`font-mono text-xs font-black leading-none ${isWin ? 'text-[#5adf8f]' : isLoss ? 'text-red-500/50' : 'text-[#5adf8f]'}`}>
                  {isLoss ? '0.00 €' : `${(pick.stakeUnits * pick.odds).toFixed(2)} €`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Basic computed platform summaries
  const activeBankrollData = dbStore.getBankrollEvolutionData(1)[dbStore.getBankrollEvolutionData(1).length - 1] || { total: 10000 };
  const currentTotalUnits = activeBankrollData.total;
  const bankrollGrowthPercent = Math.round(((currentTotalUnits - 10000) / 10000) * 100 * 10) / 10;

  return (
    <div className="min-h-screen bg-[#070707] text-[#e0e0e0] flex flex-col justify-between pb-16 sm:pb-0 font-sans">
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#070707]/90 backdrop-blur-md px-2 py-2 sm:px-4 sm:py-2.5 shrink-0 shadow-lg shadow-black/30">
        <div className="max-w-7xl mx-auto">
          {/* Main Premium Green Card - Tight padding for extreme compactness */}
          <div className="bg-[#025a37] text-white p-2.5 sm:p-3 rounded-xl md:rounded-2xl shadow-xl relative font-sans border border-emerald-800/20 overflow-hidden">
            
            {/* Main content row */}
            <div className="flex flex-row items-center justify-between gap-2 w-full flex-nowrap">
              
              {/* Brand and PC menu container */}
              <div className="flex flex-row items-center gap-2 sm:gap-6 grow shrink min-w-0">
                {/* Logo without DAILY/Daily Bet badge */}
                <div className="flex items-center shrink-0">
                  <span className="text-[11px] sm:text-base md:text-lg font-black tracking-tight flex items-center gap-1 font-sans whitespace-nowrap">
                    <span className="text-white font-black">BET OF</span>
                    <span className="text-[#ffdf00] font-black">THE DAY</span>
                  </span>
                </div>

                {/* PC Menu Layout (lg and above, aligned next to brand) */}
                <div className="hidden lg:flex items-center gap-1 transition-all">
                    {[
                      { id: 'public_picks', label: 'PUBLIC', icon: <Lock size={12} className="shrink-0" /> },
                      { id: 'picks', label: 'VIP', icon: <Award size={12} className="shrink-0" /> },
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
                            setCurrentPage(1);
                            if (item.id === 'public_picks') {
                              setPublicActivePicksFilter('free');
                              setPublicPickTypeFilter('simple');
                            } else if (item.id === 'picks') {
                              setActivePicksFilter('vip');
                              setPickTypeFilter('simple');
                            } else if (item.id === 'bankroll') {
                              setBankrollSelectedTab('all');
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
              </div>

              {/* Right Side Control: Combined Profile and Universal Logout button, ALWAYS inline side-by-side on all devices */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 select-none flex-nowrap">
                <span className="text-[10px] sm:text-xs font-bold text-white tracking-tight font-mono whitespace-nowrap">
                  {memberEmail.toLowerCase() === 'mfktim@gmail.com' ? 'Boss' : (memberFirstName && memberFirstName !== 'Directeur' && memberFirstName.trim() !== '' ? memberFirstName : memberEmail.split('@')[0].charAt(0).toUpperCase() + memberEmail.split('@')[0].slice(1))} 👋
                </span>
                
                <button
                  id="btn-logout-header-premium"
                  onClick={onLogout}
                  className="bg-black/25 text-white hover:bg-black/40 border border-white/20 hover:border-white/45 px-2 py-1 rounded text-[9.5px] sm:text-[10px] font-mono font-black uppercase tracking-wider transition-all duration-150 cursor-pointer shadow-inner shrink-0 whitespace-nowrap"
                >
                  SORTIR
                </button>
              </div>

            </div>

            {/* Mobile / Tablet Menu Layout (below lg, 3 cols x 2 rows, ultra-compact) */}
            <div className="grid grid-cols-3 lg:hidden gap-1 mt-2">
              {[
                { id: 'public_picks', label: 'PUBLIC', icon: <Lock size={11} className="shrink-0" /> },
                { id: 'picks', label: 'VIP', icon: <Award size={11} className="shrink-0" /> },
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
                      setCurrentPage(1);
                      if (item.id === 'public_picks') {
                        setPublicActivePicksFilter('free');
                        setPublicPickTypeFilter('simple');
                      } else if (item.id === 'picks') {
                        setActivePicksFilter('vip');
                        setPickTypeFilter('simple');
                      } else if (item.id === 'bankroll') {
                        setBankrollSelectedTab('all');
                      }
                    }}
                    className={`py-1 px-1 text-[8.5px] font-mono font-black uppercase tracking-wider transition-all duration-150 border rounded-md cursor-pointer text-center flex items-center justify-center gap-1 ${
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
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-6 pt-2 pb-8">
        
        {/* TAB 1 — PARIS DU JOUR & ACTUS */}
        {activeTab === 'picks' && (
          <div className="space-y-6">
            
            {/* Real-time Actualités Feed (Broadcasts Slider Carousel) */}
            {recentBroadcasts.length > 0 && (
              <div className="bg-[#111111] border border-[#222] rounded-lg p-5">
                <div className="flex items-center justify-between border-b border-[#222] pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Volume2 size={16} className="text-[#f7c600]" />
                    <span className="text-xs uppercase tracking-wider font-bold font-mono text-white">INFOS & ANALYSES</span>
                  </div>
                  
                  {/* Control arrows */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('vip-broadcasts-track');
                        if (el) el.scrollBy({ left: -300, behavior: 'smooth' });
                      }}
                      className="bg-[#ffdf00] text-black border border-[#ffdf00] p-1.5 rounded-full cursor-pointer transition shadow hover:bg-[#ffdf00]/90 flex items-center justify-center font-bold"
                    >
                      <ChevronLeft size={12} className="stroke-[3px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('vip-broadcasts-track');
                        if (el) el.scrollBy({ left: 300, behavior: 'smooth' });
                      }}
                      className="bg-[#ffdf00] text-black border border-[#ffdf00] p-1.5 rounded-full cursor-pointer transition shadow hover:bg-[#ffdf00]/90 flex items-center justify-center font-bold"
                    >
                      <ChevronRight size={12} className="stroke-[3px]" />
                    </button>
                  </div>
                </div>
                
                {/* Horizontal Scrolling Track */}
                <div 
                  id="vip-broadcasts-track"
                  className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent snap-x scroll-smooth"
                >
                  {recentBroadcasts.map(b => {
                    const author = agents.find(ag => ag.id === b.agentId);
                    const isVIP = !b.isPublic;
                    
                    return (
                      <div 
                        key={b.id} 
                        onClick={() => setSelectedBroadcastDetails(b)}
                        className="w-[280px] sm:w-[320px] flex-shrink-0 bg-black/45 border border-[#222] hover:border-[#f7c600]/30 rounded-xl overflow-hidden shadow-lg transition flex flex-col justify-between snap-start cursor-pointer"
                      >
                        <div>
                          {/* Standardized small Thumbnail */}
                          <div className="relative h-32 bg-black/95 border-b border-[#222]/80 overflow-hidden flex items-center justify-center">
                            {b.imageUrl ? (
                              <img 
                                referrerPolicy="no-referrer"
                                src={b.imageUrl} 
                                alt={b.title} 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center text-[#ffdf00]/30 font-mono gap-1">
                                <Volume2 size={26} className="animate-pulse" />
                                <span className="text-[9px] uppercase tracking-widest">BET OF THE DAY</span>
                              </div>
                            )}

                            {/* Status label in top corner */}
                            <div className="absolute top-2.5 right-2.5 z-10">
                              {isVIP ? (
                                <span className="bg-green-500 text-white font-mono font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow shadow-black border border-green-400/20">
                                  👑 VIP Access
                                </span>
                              ) : (
                                <span className="bg-[#ffdf00] text-black font-mono font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow shadow-black">
                                  🔓 PUBLIC
                                </span>
                              )}
                            </div>

                            {/* Author Name */}
                            <div className="absolute bottom-2.5 left-2.5 z-10 bg-black/70 backdrop-blur-sm border border-[#222] text-white px-2 py-0.5 rounded text-[8.5px] font-mono leading-none flex items-center gap-1">
                              👤 {author ? author.name : 'Général / Global'}
                            </div>
                          </div>

                          {/* Text summary block */}
                          <div className="p-4 space-y-2 text-left">
                            <div className="text-[8px] text-gray-500 font-mono flex items-center justify-between">
                              <span>FLASH INFO</span>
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

                        {/* Interactive Action Button to read */}
                        <div className="p-4 pt-0">
                          <button
                            type="button"
                            onClick={() => setSelectedBroadcastDetails(b)}
                            className="w-full bg-[#014026] hover:bg-[#01351f] text-white/95 border border-[#0d6b41]/50 py-1.5 rounded-md text-[9.5px] font-mono font-black uppercase tracking-wider text-center cursor-pointer transition-all duration-150 flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            💻 Lire l'Analyse
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Elegant Encapsulating Border Frame with title and interactive filters grouped together */}
            <div className="relative z-10 bg-[#070707] py-1.5 -mx-6 px-6">
              <div className="bg-[#111111] border border-[#1b6144]/40 p-2 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3 shadow-md shadow-black/35 font-mono max-w-6xl mx-auto">
                {/* Top line of controls - extremely compact */}
                <div className="flex flex-row items-center justify-between pb-1 sm:pb-3 border-b border-white/5 w-full">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                      <span className="w-1.5 h-3 bg-[#ffdf00] inline-block rounded-xs"></span>
                      Paris du {new Date().toLocaleDateString('fr-FR')}
                    </h3>
                  </div>
                </div>

                {/* Row 2: Type Filters lined up close below the title block */}
                <div className="flex flex-col gap-1.5 w-full pt-0.5">
                  
                  {/* MOBILE/TABLET VIEW: Smooth horizontal scrolling selector bar */}
                  <div className="md:hidden w-full select-none">
                    <div 
                      ref={activeFiltersRef}
                      onMouseEnter={() => { activeFiltersPaused.current = true; }}
                      onMouseLeave={() => { activeFiltersPaused.current = false; }}
                      onTouchStart={() => { activeFiltersPaused.current = true; }}
                      onTouchEnd={() => { activeFiltersPaused.current = false; }}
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

            {(activePublicPicks.length + activeVipPicks.length) > 0 ? (
              (() => {
                let list: Pick[] = [];
                if (activePicksFilter === 'all' || activePicksFilter === 'free') {
                  list = [...list, ...activePublicPicks];
                }
                if (activePicksFilter === 'all' || activePicksFilter === 'vip') {
                  list = [...list, ...activeVipPicks];
                }

                // Chronological ascending sorting
                list.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

                // Apply type filtering
                let filteredTodayPicks = list;
                if (pickTypeFilter === 'simple') {
                  filteredTodayPicks = list.filter(p => p.pickType !== 'combiné');
                } else if (pickTypeFilter === 'combi') {
                  filteredTodayPicks = list.filter(p => p.pickType === 'combiné');
                }

                if (filteredTodayPicks.length > 0) {
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start text-left mt-3 mx-auto w-full justify-center max-w-6xl">
                      {filteredTodayPicks.map((pick) => (
                        <div key={pick.id} className="w-full self-start">
                          {renderPickItem(pick)}
                        </div>
                      ))}
                    </div>
                  );
                } else {
                  return (
                    <div className="bg-[#111111]/80 p-12 text-center border border-[#222] rounded text-gray-500 text-xs font-mono w-full">
                      Aucun pari correspondant pour ce type actuellement.
                    </div>
                  );
                }
              })()
            ) : (
              <div className="bg-[#111111]/80 p-12 text-center border border-[#222] rounded text-gray-500 text-xs font-mono">
                Aucun pari publié actuellement pour la journée. Revenez plus tard !
              </div>
            )}

            {/* Micro FAQ warning */}
            <div className="bg-[#111111] border border-[#222] p-4 rounded-lg flex items-start space-x-3">
              <ShieldAlert size={18} className="text-[#f7c600] shrink-0 mt-0.5" />
              <div className="text-xs text-gray-400 leading-relaxed">
                <p className="font-bold text-white mb-1">Rappel de discipline VIP :</p>
                Il est fortement proscrit de miser tout votre portefeuille sur un seul pari. Suivez strictement le capital suggéré en face de chaque arbitrage pour maximiser les profits sur le long terme.
              </div>
            </div>
          </div>
        )}

        {/* TAB 0 — PARIS PUBLICS */}
        {activeTab === 'public_picks' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Elegant Encapsulating Border Frame with title and interactive filters grouped together */}
            <div className="relative z-10 bg-[#070707] py-1.5 -mx-6 px-6">
              <div className="bg-[#111111] border border-[#1b6144]/40 p-2 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3 shadow-md shadow-black/35 font-mono max-w-6xl mx-auto">
                {/* Top line of controls - extremely compact */}
                <div className="flex flex-row items-center justify-between pb-1 sm:pb-3 border-b border-white/5 w-full">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                      <span className="w-1.5 h-3 bg-[#ffdf00] inline-block rounded-xs"></span>
                      Paris du {new Date().toLocaleDateString('fr-FR')}
                    </h3>
                  </div>
                </div>

                {/* Row 2: Type Filters lined up close below the title block */}
                <div className="flex flex-col gap-1.5 w-full pt-0.5">
                  
                  {/* MOBILE/TABLET VIEW: Smooth horizontal scrolling selector bar */}
                  <div className="md:hidden w-full select-none">
                    <div 
                      ref={publicFiltersRef}
                      onMouseEnter={() => { publicFiltersPaused.current = true; }}
                      onMouseLeave={() => { publicFiltersPaused.current = false; }}
                      onTouchStart={() => { publicFiltersPaused.current = true; }}
                      onTouchEnd={() => { publicFiltersPaused.current = false; }}
                      className="flex gap-1.5 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none shrink-0 flex-nowrap w-full"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('all');
                          setPublicPickTypeFilter('all');
                        }}
                        className={`px-3 py-1.5 rounded-md text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                          publicActivePicksFilter === 'all' && publicPickTypeFilter === 'all'
                            ? 'bg-white text-black border-white shadow-sm font-black'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        Tous ({activePublicPicks.length + activeVipPicks.length})
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('free');
                          setPublicPickTypeFilter('simple');
                        }}
                        className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                          publicActivePicksFilter === 'free' && publicPickTypeFilter === 'simple'
                            ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        🎯 Simple Public ({activePublicPicks.filter(p => p.pickType !== 'combiné').length})
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('free');
                          setPublicPickTypeFilter('combi');
                        }}
                        className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                          publicActivePicksFilter === 'free' && publicPickTypeFilter === 'combi'
                            ? 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30 font-black shadow-[0_0_12px_rgba(34,197,94,0.15)]'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        🔗 Combiné Public ({activePublicPicks.filter(p => p.pickType === 'combiné').length})
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('vip');
                          setPublicPickTypeFilter('simple');
                        }}
                        className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                          publicActivePicksFilter === 'vip' && publicPickTypeFilter === 'simple'
                            ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        💎 Simple VIP ({activeVipPicks.filter(p => p.pickType !== 'combiné').length})
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('vip');
                          setPublicPickTypeFilter('combi');
                        }}
                        className={`px-3 py-1.5 rounded-md text-[8.5px] font-bold uppercase tracking-wider transition-all cursor-pointer border flex-shrink-0 whitespace-nowrap leading-none ${
                          publicActivePicksFilter === 'vip' && publicPickTypeFilter === 'combi'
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
                          setPublicActivePicksFilter('all');
                          setPublicPickTypeFilter('all');
                        }}
                        className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                          publicActivePicksFilter === 'all' && publicPickTypeFilter === 'all'
                            ? 'bg-white text-black border-white font-black shadow-sm'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        Tous ({activePublicPicks.length + activeVipPicks.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('free');
                          setPublicPickTypeFilter('simple');
                        }}
                        className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                          publicActivePicksFilter === 'free' && publicPickTypeFilter === 'simple'
                            ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        🎯 Simple Public ({activePublicPicks.filter(p => p.pickType !== 'combiné').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('free');
                          setPublicPickTypeFilter('combi');
                        }}
                        className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                          publicActivePicksFilter === 'free' && publicPickTypeFilter === 'combi'
                            ? 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30 font-black shadow-[0_0_12px_rgba(34,197,94,0.15)]'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        🔗 Combiné Public ({activePublicPicks.filter(p => p.pickType === 'combiné').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('vip');
                          setPublicPickTypeFilter('simple');
                        }}
                        className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                          publicActivePicksFilter === 'vip' && publicPickTypeFilter === 'simple'
                            ? 'bg-[#ffdf00] text-black border-[#ffdf00] font-black shadow-[0_0_12px_rgba(255,223,0,0.25)]'
                            : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
                        }`}
                      >
                        💎 Simple VIP ({activeVipPicks.filter(p => p.pickType !== 'combiné').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPublicActivePicksFilter('vip');
                          setPublicPickTypeFilter('combi');
                        }}
                        className={`px-2.5 py-1 rounded text-[9.5px] font-semibold uppercase tracking-wider transition-all cursor-pointer border shrink-0 whitespace-nowrap ${
                          publicActivePicksFilter === 'vip' && publicPickTypeFilter === 'combi'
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

            {(activePublicPicks.length + activeVipPicks.length) > 0 ? (
              (() => {
                let list: Pick[] = [];
                if (publicActivePicksFilter === 'all' || publicActivePicksFilter === 'free') {
                  list = [...list, ...activePublicPicks];
                }
                if (publicActivePicksFilter === 'all' || publicActivePicksFilter === 'vip') {
                  list = [...list, ...activeVipPicks];
                }

                // Chronological ascending sorting
                list.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

                // Apply type filtering
                let filteredTodayPicks = list;
                if (publicPickTypeFilter === 'simple') {
                  filteredTodayPicks = list.filter(p => p.pickType !== 'combiné');
                } else if (publicPickTypeFilter === 'combi') {
                  filteredTodayPicks = list.filter(p => p.pickType === 'combiné');
                }

                if (filteredTodayPicks.length > 0) {
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start text-left mt-3 mx-auto w-full justify-center max-w-6xl">
                      {filteredTodayPicks.map((pick) => (
                        <div key={pick.id} className="w-full self-start">
                          {renderPickItem(pick)}
                        </div>
                      ))}
                    </div>
                  );
                } else {
                  return (
                    <div className="bg-[#111111]/80 p-12 text-center border border-[#222] rounded text-gray-500 text-xs font-mono w-full">
                      Aucun pari correspondant pour ce type actuellement.
                    </div>
                  );
                }
              })()
            ) : (
              <div className="bg-[#111111]/80 p-12 text-center border border-[#222] rounded text-gray-500 text-xs font-mono">
                Aucun pari publié actuellement pour la journée. Revenez plus tard !
              </div>
            )}
          </div>
        )}

        {/* TAB 4 — TIPSTERS DETAILS & PAGES */}
        {activeTab === 'tipsters' && (
          <div className="space-y-4 sm:space-y-6 animate-fadeIn text-left font-mono">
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

                  // Calculate success rate dynamically
                  const agPicks = picks.filter(p => p.agentId === ag.id);
                  const agSettled = agPicks.filter(p => p.status !== 'pending').sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
                  const formDots = agSettled.slice(0, 5).map(p => p.status === 'win');
                  const totalWinner = agSettled.filter(p => p.status === 'win').length;
                  const calcSuccessRate = agSettled.length > 0 ? Math.round((totalWinner / agSettled.length) * 100) : 0;

                  return (
                    <div
                      key={ag.id}
                      onClick={() => setSelectedTipsterId(ag.id)}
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
                      onClick={() => setSelectedTipsterId(ag.id)}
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

            {/* Profile Detail Badge card of Selected Tipster */}
            {(() => {
              const activeAgent = agents.find(a => a.id === selectedTipsterId);
              if (!activeAgent) return null;
              
              const agPicks = picks.filter(p => p.agentId === selectedTipsterId);
              const pendingAgentPicks = agPicks.filter(p => p.status === 'pending');
              const settledAgentPicks = agPicks.filter(p => p.status !== 'pending');
              const agentBroadcasts = broadcasts.filter(b => b.agentId === selectedTipsterId);

              // last rolling 5 outcomes
              const recentSettle = settledAgentPicks.slice(0, 5);

              return (
                <div className="space-y-6 font-mono">
                  {/* Sub tab selectors */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono">
                    <button
                      onClick={() => setTipsterSubTab('pending')}
                      className={`py-2 text-center text-[10px] font-black uppercase tracking-wider transition border cursor-pointer ${
                        tipsterSubTab === 'pending' ? 'bg-[#ffdf00] text-black border-[#ffdf00]' : 'bg-[#111] text-gray-400 border-[#222] hover:text-white'
                      } rounded`}
                    >
                      🎯 Paris en cours ({pendingAgentPicks.length})
                    </button>
                    <button
                      onClick={() => setTipsterSubTab('history')}
                      className={`py-2 text-center text-[10px] font-black uppercase tracking-wider transition border cursor-pointer ${
                        tipsterSubTab === 'history' ? 'bg-[#ffdf00] text-black border-[#ffdf00]' : 'bg-[#111] text-gray-400 border-[#222] hover:text-white'
                      } rounded`}
                    >
                      📂 Historique ({settledAgentPicks.length})
                    </button>
                    <button
                      onClick={() => setTipsterSubTab('stats')}
                      className={`py-2 text-center text-[10px] font-black uppercase tracking-wider transition border cursor-pointer ${
                        tipsterSubTab === 'stats' ? 'bg-[#ffdf00] text-black border-[#ffdf00]' : 'bg-[#111] text-gray-400 border-[#222] hover:text-white'
                      } rounded`}
                    >
                      📊 Bankroll (Stats)
                    </button>
                    <button
                      onClick={() => setTipsterSubTab('broadcast')}
                      className={`py-2 text-center text-[10px] font-black uppercase tracking-wider transition border cursor-pointer ${
                        tipsterSubTab === 'broadcast' ? 'bg-[#ffdf00] text-black border-[#ffdf00]' : 'bg-[#111] text-gray-400 border-[#222] hover:text-white'
                      } rounded`}
                    >
                      📢 Analyse ({agentBroadcasts.length})
                    </button>
                  </div>

                  {/* SUBTAB DETAILS */}
                  <div className="pt-2 space-y-4">

                    {tipsterSubTab === 'pending' && (
                      <div className="animate-fadeIn space-y-4">
                        {pendingAgentPicks.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                            {pendingAgentPicks.map(p => renderPickItem(p))}
                          </div>
                        ) : (
                          <div className="bg-[#111] border border-[#222] border-dashed rounded-lg p-12 text-center font-mono">
                            <p className="text-[#f7c600] text-xs font-black uppercase animate-pulse">L'analyse est en cours...</p>
                            <p className="text-[10px] text-gray-500 mt-1">Dès qu'un pari à haute confiance est validé, il figurera immédiatement ici.</p>
                          </div>
                        )}
                      </div>
                    )}

                    {tipsterSubTab === 'history' && (
                      <div className="animate-fadeIn space-y-4">
                        <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest pb-1 border-b border-[#222]">📂 Arbitrages et Paris passés</h4>
                        {settledAgentPicks.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                            {settledAgentPicks.map(p => renderPickItem(p))}
                          </div>
                        ) : (
                          <div className="bg-[#111] border border-[#222] p-8 text-center text-xs text-gray-500 rounded">
                            Aucun pari n'a encore été clôturé par cet expert.
                          </div>
                        )}
                      </div>
                    )}

                    {tipsterSubTab === 'stats' && (
                      <div className="animate-fadeIn space-y-6 col-span-3">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                          {/* General metadata stats card column */}
                          <div className="lg:col-span-4 bg-[#111] border border-[#222] p-5 rounded-lg space-y-4 shadow-xl text-xs">
                            <h4 className="font-bold text-white uppercase tracking-wider text-[11px] border-b border-[#222] pb-2 flex items-center gap-1.5">
                              📈 BILAN EXPERT : {activeAgent.name}
                            </h4>
                            <div className="space-y-3 font-mono">
                              <div className="flex justify-between border-b border-[#222]/50 pb-2">
                                <span className="text-gray-400">Pariautotal :</span>
                                <span className="font-bold text-white">{agPicks.length}</span>
                              </div>
                              <div className="flex justify-between border-b border-[#222]/50 pb-2">
                                <span className="text-gray-400">Clôturés :</span>
                                <span className="font-bold text-white">{settledAgentPicks.length}</span>
                              </div>
                              <div className="flex justify-between border-b border-[#222]/50 pb-2">
                                <span className="text-gray-400">Réussite calculée :</span>
                                <span className="font-bold text-[#22c55e]">{activeAgent.successRate}%</span>
                              </div>
                            </div>

                            {/* Recent form indicators */}
                            <div className="space-y-2 pt-2">
                              <span className="text-[10px] text-gray-500 uppercase block font-black">État De Forme :</span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {recentSettle.length > 0 ? (
                                  recentSettle.map((p) => (
                                    <span 
                                      key={p.id} 
                                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                                        p.status === 'win' 
                                          ? 'bg-green-500/10 text-green-400 border border-green-500/30' 
                                          : 'bg-red-500/10 text-red-500 border border-red-500/30'
                                      }`}
                                      title={`${p.matchName} - ${p.status === 'win' ? 'Gagné' : 'Perdu'}`}
                                    >
                                      {p.status === 'win' ? 'V' : 'D'}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-gray-600 text-[10px]">Aucune donnée récente</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Interactive line graph canvas rendering container */}
                          <div className="lg:col-span-8 bg-[#111] border border-[#222] p-5 rounded-lg shadow-xl relative min-h-[220px]">
                            <h4 className="font-bold text-white uppercase tracking-wider text-[11px] mb-4 text-left">📈 Graphes d'Évolution (Euros gagnés)</h4>
                            <div>
                              <canvas ref={tipsterCanvasRef} className="rounded" />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {tipsterSubTab === 'broadcast' && (
                      <div className="animate-fadeIn space-y-4 text-left font-sans">
                        <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest pb-1 border-b border-[#222]">📢 ANALYSES</h4>
                        {agentBroadcasts.length > 0 ? (
                          <div className="space-y-4">
                            {agentBroadcasts.map((b) => (
                              <div key={b.id} className="bg-gradient-to-b from-[#111] to-[#0c0c0c] border border-[#222] rounded-xl p-5 shadow-lg text-left">
                                <div className="flex items-center justify-between border-b border-[#222]/80 pb-2 mb-3">
                                  <h4 className="text-xs font-black text-white uppercase flex items-center gap-1.5 font-mono">
                                    <span className="w-1.5 h-1.5 bg-[#f7c600] rounded-full animate-ping"></span>
                                    {b.title}
                                  </h4>
                                  <span className="text-[10px] text-gray-500 font-mono">{new Date(b.dateTime).toLocaleDateString('fr-FR')}</span>
                                </div>
                                
                                <p className="text-xs text-gray-300 leading-relaxed font-sans whitespace-pre-line">{b.content}</p>

                                {b.imageUrl && (
                                  <div className="border border-[#222] rounded overflow-hidden mt-4 inline-block bg-black/10 max-w-md">
                                    <img 
                                      referrerPolicy="no-referrer"
                                      src={getDirectMediaUrl(b.imageUrl)} 
                                      alt={b.title} 
                                      className="w-full h-auto object-contain max-h-[600px] rounded" 
                                    />
                                  </div>
                                )}

                                {b.videoUrl && (
                                  <div className="max-w-md mt-4">
                                    <CustomVideoPlayer src={getDirectMediaUrl(b.videoUrl)} />
                                  </div>
                                )}

                                {b.audioUrl && (
                                  <div className="max-w-sm mt-3 text-left">
                                    <CustomAudioPlayer src={getDirectMediaUrl(b.audioUrl)} />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-[#111] border border-[#222] border-dashed rounded-lg p-10 text-center text-xs text-gray-500 font-mono">
                            Aucune annonce n'a encore été diffusée pour ce canal d'experts.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 2 — BANKROLL LIVE GRAPH */}
        {activeTab === 'bankroll' && (() => {
          const currentBankrollList = dbStore.getBankrollEvolutionData(bankrollFilterDays);
          const lastBkPoint = currentBankrollList[currentBankrollList.length - 1] || { total: 10000, foot: 3333, nba: 3333, safe: 3334 };

          const activeCapital = bankrollSelectedTab === 'foot' 
            ? lastBkPoint.foot 
            : bankrollSelectedTab === 'nba' 
              ? lastBkPoint.nba 
              : bankrollSelectedTab === 'safe' 
                ? lastBkPoint.safe 
                : lastBkPoint.total;

          const startCapital = bankrollSelectedTab === 'foot' 
            ? 3333 
            : bankrollSelectedTab === 'nba' 
              ? 3333 
              : bankrollSelectedTab === 'safe' 
                ? 3334 
                : 10000;

          const netBalance = activeCapital - startCapital;
          const growthPercent = Math.round((netBalance / startCapital) * 100 * 10) / 10;
          const agentDetails = bankrollSelectedTab !== 'all' ? agents.find(a => a.id === bankrollSelectedTab) : null;

          return (
            <div className="space-y-6">
              {/* Bankroll portfolio selector tabs */}
              <div className="flex flex-col sm:flex-row bg-[#111111] p-4 rounded-lg border border-[#222] gap-3">
                <span className="text-gray-400 text-xs font-mono self-center font-bold uppercase sm:mr-1">Portefeuille :</span>
                <div className="grid grid-cols-2 lg:flex lg:flex-wrap gap-2 flex-grow">
                  <button
                    onClick={() => setBankrollSelectedTab('all')}
                    className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                      bankrollSelectedTab === 'all' 
                        ? 'bg-[#ffdf00] text-black border-[#ffdf00]' 
                        : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                    }`}
                  >
                    📈 bankroll générale
                  </button>
                  <button
                    onClick={() => setBankrollSelectedTab('foot')}
                    className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                      bankrollSelectedTab === 'foot' 
                        ? 'bg-[#ffdf00]/10 text-[#ffdf00] border-[#ffdf00]' 
                        : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                    }`}
                  >
                    👤 tipster frank
                  </button>
                  <button
                    onClick={() => setBankrollSelectedTab('nba')}
                    className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                      bankrollSelectedTab === 'nba' 
                        ? 'bg-[#ffdf00]/10 text-[#ffdf00] border-[#ffdf00]' 
                        : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                    }`}
                  >
                    👤 tipster andy
                  </button>
                  <button
                    onClick={() => setBankrollSelectedTab('safe')}
                    className={`text-xs px-3 py-1.5 rounded-md font-mono font-bold uppercase transition text-center cursor-pointer flex items-center justify-center border ${
                      bankrollSelectedTab === 'safe' 
                        ? 'bg-[#ffdf00]/10 text-[#ffdf00] border-[#ffdf00]' 
                        : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50 border-gray-800/40'
                    }`}
                  >
                    👤 tipster marie
                  </button>
                </div>
              </div>

              {agentDetails && (
                <div className="bg-gradient-to-r from-[#141414] to-[#0a0a0a] border border-[#222] p-5 rounded-xl flex flex-col sm:flex-row items-center gap-5 animate-fadeIn font-mono">
                  <img 
                    referrerPolicy="no-referrer" 
                    src={agentDetails.avatar} 
                    alt={agentDetails.name} 
                    className="w-14 h-14 rounded-full border border-gray-800 object-cover shrink-0" 
                  />
                  <div className="flex-grow text-center sm:text-left min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-black text-white uppercase tracking-wider">{agentDetails.name}</h4>
                        <span className="text-[10px] text-[#ffdf00] uppercase font-bold tracking-widest">{agentDetails.specialty}</span>
                      </div>

                      {/* Social Badge links on Click */}
                      <div className="flex justify-center sm:justify-start gap-1 pb-1">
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
                    <p className="text-[10px] text-gray-400 leading-normal italic mt-2.5 bg-[#171717] p-3 rounded border border-[#222] font-sans">
                      "{agentDetails.description}"
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-[#111111] p-6 rounded-lg border border-[#222] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <h1 className="text-lg font-bold text-white uppercase flex items-center gap-2 font-mono">
                    <span className="w-1 h-5 bg-[#f7c600] block"></span>
                    ÉVOLUTION DU CAPITAL {bankrollSelectedTab === 'all' ? '' : bankrollSelectedTab === 'foot' ? 'DE FRANK' : bankrollSelectedTab === 'nba' ? "D'ANDY" : "DE MARIE"}
                  </h1>
                  <p className="text-xs text-[#9ca3af] mt-1 font-mono">ÉVOLUTION DU CAPITAL des 3 tipsters</p>
                </div>

                {/* Day Period Sorter */}
                <div className="flex flex-wrap items-center gap-2">
                  {[7, 30, 90].map((days) => (
                    <button
                      key={days}
                      id={`btn-graph-${days}d`}
                      onClick={() => setBankrollFilterDays(days)}
                      className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition border cursor-pointer ${bankrollFilterDays === days ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'bg-[#1a1a1a] text-gray-400 border-[#222] hover:text-white'}`}
                    >
                      {days} jours
                    </button>
                  ))}
                </div>
              </div>

              {/* Core Stats overview row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono">
                <div className="bg-[#111111] p-5 rounded-lg border border-[#222] hover:border-gray-800 transition">
                  <span className="block text-[9px] text-[#9ca3af] uppercase tracking-widest font-bold">SOLDE ACTUEL PORTEDEUILLE</span>
                  <p className="text-2xl font-black text-[#f7c600] mt-1.5">
                    {activeCapital.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} €
                  </p>
                  <span className="text-[10px] text-gray-500">Mise sécurisée recommandée</span>
                </div>
                <div className="bg-[#111111] p-5 rounded-lg border border-[#222] hover:border-gray-800 transition">
                  <span className="block text-[9px] text-[#9ca3af] uppercase tracking-widest font-bold">BILAN NET SUR PÉRIODE</span>
                  <p className={`text-2xl font-black mt-1.5 ${netBalance >= 0 ? 'text-[#22c55e]' : 'text-red-400'}`}>
                    {netBalance >= 0 ? '+' : ''}{netBalance.toLocaleString('fr-FR', { minimumFractionDigits: 1 })} €
                  </p>
                  <span className="text-[10px] text-gray-500">Initial de départ : {startCapital.toLocaleString('fr-FR')} €</span>
                </div>
                <div className="bg-[#111111] p-5 rounded-lg border border-[#222] hover:border-gray-800 transition">
                  <span className="block text-[9px] text-[#9ca3af] uppercase tracking-widest font-bold">ROI PORTFOLIO STRATÉGIE</span>
                  <p className="text-2xl font-black text-white mt-1.5">
                    {growthPercent >= 0 ? '+' : ''}{growthPercent}%
                  </p>
                  <span className="text-[10px] text-gray-500">Transparence garantie</span>
                </div>
              </div>

              {/* Line Graph Card container */}
              <div className="bg-[#111111] p-5 rounded-lg border border-[#222] shadow-xl overflow-hidden relative">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222] pb-4 mb-4">
                  <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-[#f7c600]">Rapport d'évolution analytique</h3>
                  
                  {/* Graph Legend indicators */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-mono">
                    {bankrollSelectedTab === 'all' && (
                      <span className="flex items-center gap-1.5 text-[#f7c600]">
                        <span className="w-3.5 h-1.5 bg-[#f7c600] rounded"></span> 📈 Évolution du Capital VIP Global
                      </span>
                    )}
                    {bankrollSelectedTab === 'foot' && (
                      <span className="flex items-center gap-1.5 text-[#3b82f6]">
                        <span className="w-3.5 h-1.5 bg-[#3b82f6] rounded"></span> ⚽️ Évolution du Portefeuille de Frank
                      </span>
                    )}
                    {bankrollSelectedTab === 'nba' && (
                      <span className="flex items-center gap-1.5 text-[#ef4444]">
                        <span className="w-3.5 h-1.5 bg-[#ef4444] rounded"></span> 🏀 Évolution du Portefeuille d'Andy
                      </span>
                    )}
                    {bankrollSelectedTab === 'safe' && (
                      <span className="flex items-center gap-1.5 text-[#10b981]">
                        <span className="w-3.5 h-1.5 bg-[#10b981] rounded"></span> 🎾 Évolution du Portefeuille de Marie
                      </span>
                    )}
                  </div>
                </div>

                {/* Canvas viewport container */}
                <div className="relative">
                  <canvas ref={canvasRef} className="w-full h-[360px]" />
                </div>
                
                <p className="text-center text-[10.5px] text-gray-400 font-mono mt-3 leading-relaxed w-full">
                  * Courbe {bankrollSelectedTab === 'all' ? 'jaune' : bankrollSelectedTab === 'foot' ? 'bleue' : bankrollSelectedTab === 'nba' ? 'rouge' : 'verte'} = Évolution {bankrollSelectedTab === 'all' ? 'consolidée' : `spécifique du portefeuille de ${bankrollSelectedTab === 'foot' ? 'Frank' : bankrollSelectedTab === 'nba' ? 'Andy' : 'Marie'}`} en temps réel (Solde de départ : <strong>{startCapital.toLocaleString('fr-FR')} €</strong>).
                </p>
              </div>

              {/* DISCIPLINE INSIGHTS BANNER FOR BANKROLL */}
              <div className="bg-gradient-to-r from-[#030712] via-[#111111] to-[#030712] p-5 rounded-lg border border-[#333] hover:border-[#ffdf00]/30 transition group font-mono shadow-xl">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-left">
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
            </div>
          );
        })()}

        {/* TAB 3 — PARIS HISTORY LIST */}
        {activeTab === 'history' && (
          <div className="max-w-4xl mx-auto space-y-3">
            <div className="bg-[#111111] py-3 px-4 rounded-lg border border-[#222]">
              <h1 className="text-sm font-bold text-white uppercase flex items-center gap-2 font-mono">
                <span className="w-1 h-4 bg-[#f7c600] block"></span>
                HISTORIQUE GLOBAL DE TOUS LES PARIS
              </h1>
              <p className="text-[10px] text-[#9ca3af] mt-0.5 font-mono">Tous les résultats passés archivés.</p>
            </div>

            {/* FILTER CONTROLS FOR TABLE */}
            <div className="bg-[#111111] py-2 px-3 rounded-lg border border-[#222] flex flex-col sm:flex-row gap-2">
               {/* Tipster Filter */}
               <select
                 id="filter-agent-history"
                 value={agentFilter}
                 onChange={(e) => { setAgentFilter(e.target.value); setCurrentPage(1); }}
                 className="text-[10.5px] bg-black/45 border border-[#222] rounded px-2.5 py-1 text-white font-mono focus:outline-none focus:border-[#f7c600] cursor-pointer"
               >
                 <option value="all">👥 Tous les Tipsters</option>
                 {agents.map(ag => (
                   <option key={ag.id} value={ag.id}>👤 {ag.name}</option>
                 ))}
               </select>

               {/* Sport Filter */}
               <select
                 id="filter-sport-history"
                 value={sportFilter}
                 onChange={(e) => { setSportFilter(e.target.value); setCurrentPage(1); }}
                 className="text-[10.5px] bg-black/45 border border-[#222] rounded px-2.5 py-1 text-white font-mono focus:outline-none focus:border-[#f7c600] cursor-pointer"
               >
                 <option value="all">🌍 Toutes disciplines</option>
                 <option value="foot">⚽️ Football</option>
                 <option value="basket">🏀 Basketball</option>
                 <option value="tennis">🎾 Tennis</option>
                 <option value="hockey">🏒 Hockey sur glace</option>
                 <option value="boxe">🥊 Boxe</option>
                 <option value="mma">🥋 MMA</option>
                 <option value="rugby">🏉 Rugby</option>
                 <option value="sport_us">🇺🇸 Sport US</option>
               </select>

              <select
                id="filter-outcome-history"
                value={resultFilter}
                onChange={(e) => { setResultFilter(e.target.value as any); setCurrentPage(1); }}
                className="text-[10.5px] bg-black/45 border border-[#222] rounded px-2.5 py-1 text-white font-mono focus:outline-none focus:border-[#f7c600]"
              >
                <option value="all">Résultats : Tous</option>
                <option value="win">Gagnés uniquement</option>
                <option value="loss">Perdus uniquement</option>
              </select>

              <select
                id="filter-timescale-history"
                value={monthWeekFilter}
                onChange={(e) => { setMonthWeekFilter(e.target.value); setCurrentPage(1); }}
                className="text-[10.5px] bg-black/45 border border-[#222] rounded px-2.5 py-1 text-white font-mono focus:outline-none focus:border-[#f7c600]"
              >
                <option value="all">Toutes les périodes</option>
                {uniqueMonths.map((m) => (
                  <option key={m} value={m}>{getMonthNameFR(m)}</option>
                ))}
              </select>
            </div>

            {/* TABLE GRID ARCHITECTURE GROUPED BY MONTHS & WEEKS */}
            {groupedData.length > 0 ? (
              <div className="space-y-4">
                {groupedData.map((monthGroup) => (
                  <div key={monthGroup.monthKey} id={`month-group-${monthGroup.monthKey}`} className="space-y-3">
                    {/* Monthly Header */}
                    <div className="bg-[#121212] border border-[#222] px-3 py-1.5 rounded-lg flex items-center justify-between">
                      <h3 className="text-[11px] font-mono font-extrabold text-white uppercase tracking-wider">{monthGroup.monthText}</h3>
                      <div className="flex items-center space-x-4 text-[9.5px] text-gray-400 font-mono">
                        <span>Volume: <strong>{monthGroup.totalPicks}</strong> paris</span>
                        <span>Bilan: <strong className={monthGroup.totalUnits >= 0 ? "text-green-500" : "text-red-500"}>{monthGroup.totalUnits >= 0 ? '+' : ''}{monthGroup.totalUnits} €</strong></span>
                      </div>
                    </div>

                    {/* Inside Week subgroups */}
                    {monthGroup.weeks.map((weekGroup) => (
                      <div key={weekGroup.weekKey} id={`week-subgroup-${weekGroup.weekKey}`} className="bg-[#111111] rounded-lg border border-[#222] overflow-hidden ml-0 sm:ml-3">
                        {/* Weekly Title Header */}
                        <div className="bg-[#161616]/75 px-3 py-1.5 border-b border-[#222] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="font-bold text-[#f7c600] uppercase tracking-wider">{weekGroup.weekLabel}</span>
                          <div className="flex items-center space-x-3 text-[9.5px] text-gray-500">
                            <span>{weekGroup.wins}W - {weekGroup.losses}L</span>
                            <span className={weekGroup.totalUnits >= 0 ? "text-[#22c55e]" : "text-red-400"}>
                              Bilan : {weekGroup.totalUnits >= 0 ? '+' : ''}{weekGroup.totalUnits} €
                            </span>
                          </div>
                        </div>

                        {/* Physical Tickets Stacked List */}
                        <div className="flex flex-col gap-4 p-3 bg-black/20 border-t border-[#222]/40 items-center w-full max-w-2xl mx-auto">
                          {weekGroup.picks.map((p) => renderPickItem(p))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}

                {/* PAGINATION INTERACTIVE CONTROLS */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between bg-[#111111] border border-[#222] p-3 rounded-lg">
                    <span className="text-[10px] text-gray-500 font-mono">Page <strong>{currentPage}</strong> sur <strong>{totalPages}</strong></span>
                    
                    <div className="flex items-center space-x-1.5">
                      <button
                        id="btn-prev-page"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        className="bg-black/40 text-xs font-bold px-3 py-1.5 border border-[#222] rounded text-white hover:border-[#f7c600] disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                      >
                        Précédent
                      </button>
                      <button
                        id="btn-next-page"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        className="bg-black/40 text-xs font-bold px-3 py-1.5 border border-[#222] rounded text-white hover:border-[#f7c600] disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                      >
                        Suivant
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-[#111111] p-12 text-center border border-[#222] rounded text-gray-500 text-xs font-mono">
                Aucun pari enregistré avec ces filtres sur cet historique.
              </div>
            )}
          </div>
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
                        onClick={() => setSelectedBroadcastDetails(b)}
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
                                  👑 VIP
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

                        {/* Read Actions */}
                        <div className="p-4 border-t border-[#222]/40 bg-black/10">
                          <button
                            onClick={() => setSelectedBroadcastDetails(b)}
                            className="w-full py-1.5 bg-[#014026] hover:bg-[#01351f] text-white/95 border border-[#0d6b41]/50 text-[9.5px] uppercase font-black font-mono rounded-md cursor-pointer transition-all duration-155 flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            💻 LIRE L'ANALYSE
                          </button>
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
            <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none"></div>
            <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none"></div>
            <div className="animate-marquee inline-flex gap-8 items-center">
              {[...settledPicks, ...settledPicks, ...settledPicks, ...settledPicks].map((p, idx) => {
                const sportDetail = getSportDetails(p.sport);
                const win = p.status === 'win';
                return (
                  <div key={`${p.id}-${idx}`} className="inline-flex items-center space-x-2 px-4 py-1.5 bg-black/60 border border-[#222]/85 rounded-full font-mono text-[11px] text-gray-300 shadow">
                    <span className="text-sm">{sportDetail.emoji}</span>
                    <span className="font-extrabold text-white tracking-tight">{p.matchName}</span>
                    <span className="text-gray-500">|</span>
                    <span className="text-gray-400">Pari: <strong className="text-gray-200">{p.betType}</strong></span>
                    <span className="text-gray-500">|</span>
                    <span className="text-gray-400">Cote: <strong className="text-[#f7c600]">@{p.odds.toFixed(2)}</strong></span>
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

      </main>

      {/* Footer / Compliances */}
      <footer className="bg-[#111111] border-t border-[#222] px-4 py-6 text-center text-[10px] text-gray-500">
        <div className="max-w-6xl mx-auto">
          {/* Logo & Warning */}
          <div className="flex flex-col items-center justify-center space-y-1 mb-3">
            <span className="font-mono text-sm font-black text-[#f7c600] tracking-widest uppercase">
              BET OF THE DAY
            </span>
            <p className="text-[9px] text-[#f87171] font-bold uppercase tracking-wider">
              ⚠️ Le jeu comporte des risques : endettement, isolement, dépendance. Appelez le 09 74 75 13 13 (appel non surtaxé). Interdit aux mineurs.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-x-4 mb-3 text-[10px] text-gray-400 font-mono">
            <button id="link-mentions-vip" onClick={() => onSelectPage('mentions')} className="hover:text-[#f7c600] transition h-9 px-1">Mentions Légales</button>
            <span className="text-gray-700 py-2">|</span>
            <button id="link-cgu-vip" onClick={() => onSelectPage('cgu')} className="hover:text-[#f7c600] transition h-9 px-1">CGU</button>
            <span className="text-gray-700 py-2">|</span>
            <button id="link-confidentialite-vip" onClick={() => onSelectPage('conf')} className="hover:text-[#f7c600] transition h-9 px-1">Confidentialité</button>
            <span className="text-gray-700 py-2">|</span>
            <a href={`mailto:${dbStore.getContactEmail()}`} className="hover:text-[#f7c600] transition h-9 px-1 flex items-center font-mono">Contact Support</a>
          </div>

          <p className="text-[9px] font-mono text-gray-700">
            Copyright © 2026 — Espace Membre VIP exclusif.
          </p>
        </div>
      </footer>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 inset-x-0 bg-[#111111] border-t border-[#222] grid grid-cols-5 py-1.5 text-center sm:hidden z-50 shadow-2xl">
        <button
          id="btn-mobile-public-picks"
          onClick={() => {
            setActiveTab('public_picks');
            setCurrentPage(1);
            setPublicActivePicksFilter('free');
            setPublicPickTypeFilter('simple');
          }}
          className={`flex flex-col items-center justify-center py-1 font-mono text-[9px] font-semibold ${activeTab === 'public_picks' ? 'text-[#f7c600]' : 'text-gray-400'}`}
        >
          <span className="text-base leading-none">🔓</span>
          <span className="text-[7.5px] mt-0.5 tracking-tighter uppercase font-bold">Public</span>
        </button>
        <button
          id="btn-mobile-picks"
          onClick={() => { setActiveTab('picks'); setCurrentPage(1); }}
          className={`flex flex-col items-center justify-center py-1 font-mono text-[9px] font-semibold ${activeTab === 'picks' ? 'text-[#f7c600]' : 'text-gray-400'}`}
        >
          <span className="text-base leading-none">👑</span>
          <span className="text-[7.5px] mt-0.5 tracking-tighter uppercase font-bold">Vip</span>
        </button>
        <button
          id="btn-mobile-bankroll"
          onClick={() => {
            setActiveTab('bankroll');
            setBankrollSelectedTab('all');
          }}
          className={`flex flex-col items-center justify-center py-1 font-mono text-[9px] font-semibold ${activeTab === 'bankroll' ? 'text-[#f7c600]' : 'text-gray-400'}`}
        >
          <span className="text-base leading-none">📈</span>
          <span className="text-[7.5px] mt-0.5 tracking-tighter uppercase font-bold">Bankroll</span>
        </button>
        <button
          id="btn-mobile-tipsters"
          onClick={() => setActiveTab('tipsters')}
          className={`flex flex-col items-center justify-center py-1 font-mono text-[9px] font-semibold ${activeTab === 'tipsters' ? 'text-[#f7c600]' : 'text-gray-400'}`}
        >
          <span className="text-base leading-none">👥</span>
          <span className="text-[7.5px] mt-0.5 tracking-tighter uppercase font-bold">Tipsters</span>
        </button>
        <button
          id="btn-mobile-history"
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center py-1 font-mono text-[9px] font-semibold ${activeTab === 'history' ? 'text-[#f7c600]' : 'text-gray-400'}`}
        >
          <span className="text-base leading-none">📂</span>
          <span className="text-[7.5px] mt-0.5 tracking-tighter uppercase font-bold">Historique</span>
        </button>
      </nav>

      {/* MODAL: DETAILS DE L'ANALYSE VIP DIRECTE (SANS COUPURE DE TICKET) */}
      {selectedBroadcastDetails && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
          <div className="bg-[#0b0c0b] border border-[#222] rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto">
            {/* Header */}
            <div className="bg-[#ffdf00]/10 px-6 py-4 border-b border-[#222] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-green-500/10 text-green-400 border border-green-500/20 px-2.5 py-0.5 rounded font-mono font-bold uppercase">
                  {selectedBroadcastDetails.isPublic ? '📡 Flash Info Public' : '👑 Analyse VIP Exclusive'}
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
                  Auteur de l'analyse : {agents.find(ag => ag.id === selectedBroadcastDetails.agentId)?.name || 'Général / Global'}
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
                <div className="rounded overflow-hidden border border-[#222]/85 bg-black/40 w-full">
                  <p className="text-[8px] text-gray-500 font-mono mb-1 uppercase">Illustration / Coupon de pari complet :</p>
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

                {/* Social Share Buttons (always available for analysis highlights) */}
                <div className="pt-4 border-t border-[#222]/50 space-y-2.5 text-left">
                  <span className="block text-[9px] text-[#ffdf00] uppercase font-mono font-bold tracking-widest">📢 Partager cette analyse avec vos proches :</span>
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
                        alert("Lien complet d'analyse copié pour partage !");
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

      {/* Custom Confirmation Modal */}
      {confirmModal && confirmModal.isOpen && (
        <div id="confirm-modal-overlay" className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#111111] border-2 border-red-500/20 rounded-xl max-w-sm w-full overflow-hidden shadow-2xl font-mono text-white animate-scaleUp">
            <div className="bg-red-950/20 border-b border-[#222] px-5 py-3.5 flex items-center gap-2">
              <span className="text-red-500 text-sm">⚠️</span>
              <h3 className="text-xs font-black uppercase tracking-wider text-white select-none">{confirmModal.title}</h3>
            </div>
            <div className="p-5 font-sans">
              <p className="text-xs text-gray-400 leading-relaxed font-medium">{confirmModal.message}</p>
            </div>
            <div className="bg-black/60 px-5 py-3.5 border-t border-[#222] flex items-center justify-end gap-2.5">
              <button
                type="button"
                id="btn-confirm-cancel"
                onClick={() => setConfirmModal(null)}
                className="bg-[#222] hover:bg-[#333] text-gray-300 font-mono text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-md transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                id="btn-confirm-proceed"
                onClick={confirmModal.onConfirm}
                className="bg-red-600 hover:bg-red-750 text-white font-mono text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-md transition shadow shadow-red-500/10 cursor-pointer"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
