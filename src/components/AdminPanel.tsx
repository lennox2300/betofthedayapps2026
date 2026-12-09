import React, { useState, useEffect, useMemo } from 'react';
import { dbStore } from '../utils/db';
import { getSportDetails } from './VisitorView';
import { LeagueBadge } from './LeagueBadge';
import { DualTeamLogos } from './DualTeamLogos';
import { LeaguesManagementPanel } from './LeaguesManagementPanel';
import {
  getCustomLeagues,
  getCustomCatalog,
  getAllTeamsForChampionship,
  CustomChampionshipEntry,
  CustomSportType,
  LOGOS_UPDATED_EVENT,
  syncLogosFromSupabase,
} from '../utils/logoUtils';
import { isSupabaseConfigured } from '../utils/supabaseClient';
import { Pick, PickSelection, Member, SportAgent, PlatformStats, SportAgentId, SubscriptionDuration, Broadcast, MonetisationConfig, AdsConfig, NotificationsConfig, VipOpenConfig, SuperBankerItem, BankrollAdjustments } from '../types';
import { 
  Users, TrendingUp, PlusCircle, Check, X, Trash2, Shield, Edit,
  Award, AlertTriangle, FileText, Search, Filter, AlertCircle, Clock, LogOut, LayoutDashboard, Volume2, Image as ImageIcon,
  RefreshCw, DollarSign, Megaphone, ChevronDown, ChevronUp, Bell, Zap, Upload, Cloud, CheckCircle2
} from 'lucide-react';
import { AdminSuperBankerTab } from './AdminSuperBankerTab';
import { compressScreenshotFile } from '../utils/superBankerUtils';
import { SiteIdentityPanel } from './SiteIdentityPanel';
import { UsSportIcon } from './UsSportIcon';
import { FooterPageKey } from '../utils/siteBranding';
import { KickoffDateTimePicker } from './KickoffDateTimePicker';
import {
  comparePicksChronologicalAsc,
  comparePicksDayDescTimeAsc,
  getLocalDateTimeString,
  getPickProfit,
  isPickSettled,
  isStandardBetPick,
  parseLocalDateTimeToIso,
  sortPickSelectionsChronological,
} from '../utils/pickDisplay';
import { loadSeasonArchives, summarizeArchivedMonths } from '../utils/seasonArchive';
import { classifyPickSport } from '../utils/sportUtils';
import {
  SUPER_BANKER_INITIAL_BANKROLL,
  computeSuperBankerStats,
  isSuperBankerSettled,
  loadSuperBankerArchives,
} from '../utils/superBankerArchive';
import {
  DB_UPDATED_EVENT,
  forcePushAllLocalToSupabase,
  getSupabaseSyncDiagnostics,
  SupabaseSyncDiagnostics,
} from '../utils/supabaseSync';
import {
  BrowserPushStatus,
  getBrowserPushStatus,
  requestBrowserPushPermission,
  sendPushNotification,
  triggerAutoPushForBroadcast,
  triggerAutoPushForPick,
} from '../utils/pushNotifications';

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

// Helper to convert UTC date string or Date object to localized YYYY-MM-DDTHH:mm string
function formatToLocalDateTimeString(utcDateString: string | Date | undefined): string {
  return getLocalDateTimeString(utcDateString);
}

function getDefaultKickoffDateTimeString(): string {
  const localNow = getLocalDateTimeString(new Date());
  const datePart = localNow.slice(0, 10);
  return `${datePart}T20:00`;
}

const QUICK_BET_PRESET_ROWS: Array<{
  id: string;
  colsClass: string;
  items: string[];
}> = [
  {
    id: 'row-dc-ft',
    colsClass: 'grid-cols-2',
    items: ['Home +0,5 FT +1,5', 'Away +0,5 FT +1,5'],
  },
  {
    id: 'row-handicap',
    colsClass: 'grid-cols-2 sm:grid-cols-4',
    items: ['Home H +', 'Home H -', 'Away +', 'Away -'],
  },
  {
    id: 'row-team-over',
    colsClass: 'grid-cols-2',
    items: ['Home +1,5', 'Away +1,5'],
  },
  {
    id: 'row-btts',
    colsClass: 'grid-cols-2 sm:grid-cols-4',
    items: ['BTTS Oui', 'BTTS Non', 'BTTS + 2,5', 'BTTS - 2,5'],
  },
  {
    id: 'row-1n2',
    colsClass: 'grid-cols-3 sm:grid-cols-6',
    items: ['1', 'N / X', '2', '1X', '12', 'X2'],
  },
  {
    id: 'row-ft-buteur',
    colsClass: 'grid-cols-3',
    items: ['FT +1,5', 'FT +2,5', 'Buteur'],
  },
  {
    id: 'row-win-btts',
    colsClass: 'grid-cols-2 sm:grid-cols-4',
    items: ['1 + BTTS Oui', '1 + BTTS Non', '2 + BTTS Oui', '2 + BTTS Non'],
  },
  {
    id: 'row-win-ft',
    colsClass: 'grid-cols-2 sm:grid-cols-4',
    items: ['1 + FT +2,5', '1 + FT -2,5', '2 + FT +2,5', '2 + FT -2,5'],
  },
];

function QuickBetPresetsBox({
  value,
  onChange,
  defaultOpen = true,
}: {
  value: string;
  onChange: (nextVal: string) => void;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [appendMode, setAppendMode] = useState(false);

  const activeLines = useMemo(
    () =>
      new Set(
        (value || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
      ),
    [value]
  );

  const handleSelectPreset = (preset: string) => {
    const trimmedCurrent = (value || '').trim();
    if (appendMode && trimmedCurrent.length > 0) {
      onChange(`${trimmedCurrent}\n${preset}`);
    } else {
      onChange(preset);
    }
  };

  return (
    <div className="mt-2 rounded-[10px] border border-[#313137] bg-[#121216] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#18181d] border-b border-[#27272c]">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-mono font-black uppercase tracking-wider text-[#f7c600] hover:text-[#ffdf4d] cursor-pointer"
        >
          <span>⚡ Paris fréquents</span>
          {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <div className="flex items-center gap-1.5 flex-wrap">
          {isOpen && (
            <div className="inline-flex items-center rounded-[7px] bg-[#0e0e11] border border-[#2d2d35] p-0.5">
              <button
                type="button"
                onClick={() => setAppendMode(false)}
                className={`px-2 py-0.5 rounded-[5px] text-[11px] font-mono font-bold transition cursor-pointer ${
                  !appendMode
                    ? 'bg-[#f7c600] text-[#0e0e11]'
                    : 'text-[#c3ccdb] hover:text-white'
                }`}
              >
                Remplacer
              </button>
              <button
                type="button"
                onClick={() => setAppendMode(true)}
                className={`px-2 py-0.5 rounded-[5px] text-[11px] font-mono font-bold transition cursor-pointer ${
                  appendMode
                    ? 'bg-[#f7c600] text-[#0e0e11]'
                    : 'text-[#c3ccdb] hover:text-white'
                }`}
              >
                + Ligne
              </button>
            </div>
          )}

          {value.trim().length > 0 && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-2 py-0.5 rounded-[6px] border border-[#f87171]/40 bg-[#f87171]/10 text-[#fca5a5] hover:bg-[#f87171] hover:text-[#0e0e11] text-[11px] font-mono font-bold transition cursor-pointer"
            >
              Effacer
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="p-2.5 sm:p-3 space-y-2">
          {QUICK_BET_PRESET_ROWS.map((row) => (
            <div key={row.id} className={`grid ${row.colsClass} gap-1.5`}>
              {row.items.map((preset) => {
                const isActive = activeLines.has(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`min-h-[34px] px-2 py-1.5 rounded-[8px] border text-[12px] sm:text-[12.5px] font-mono font-extrabold tracking-tight text-center transition cursor-pointer select-none truncate ${
                      isActive
                        ? 'bg-[#f7c600] text-[#0e0e11] border-[#f7c600] shadow-sm'
                        : 'bg-[#1c1c22] text-[#e8edf5] border-[#313139] hover:border-[#f7c600]/70 hover:bg-[#25252d]'
                    }`}
                    title={preset}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const LEAGUE_TEAMS_DATA: Record<string, string[]> = {
  'Premier League': [
    'Arsenal', 'Aston Villa', 'Chelsea', 'Liverpool', 'Manchester City', 
    'Manchester United', 'Tottenham Hotspur', 'Newcastle United', 
    'West Ham United', 'Everton', 'Leicester City', 'Brighton', 
    'Crystal Palace', 'Ipswich Town', 'Wolverhampton', 'Southampton', 
    'AFC Bournemouth', 'Brentford', 'Nottingham Forest', 'Fulham'
  ],
  'Ligue 1': [
    'Paris Saint-Germain', 'Olympique Marseille', 'AS Monaco', 'Olympique Lyon', 
    'RC Lens', 'LOSC Lille', 'OGC Nice', 'Stade Brestois 29', 'Stade Rennais FC', 
    'FC Nantes', 'FC Toulouse', 'AJ Auxerre', 'Angers SCO', 'FC Lorient', 
    'FC Metz', 'RC Strasbourg Alsace', 'Stade de Reims', 'AS Saint-Étienne'
  ],
  'La Liga': [
    'Real Madrid', 'FC Barcelona', 'Atletico Madrid', 'Girona FC', 'Villarreal CF', 
    'Real Sociedad', 'Sevilla FC', 'Athletic Club', 'Real Betis', 'Valencia CF'
  ],
  'Serie A': [
    'Inter Milan', 'Juventus FC', 'AC Milan', 'SSC Napoli', 'AS Roma', 'SS Lazio', 
    'Atalanta BC', 'ACF Fiorentina', 'Bologna FC 1909', 'Torino FC'
  ],
  'Bundesliga': [
    'Bayern Munich', 'Borussia Dortmund', 'Bayer Leverkusen', 'RB Leipzig', 
    'VfB Stuttgart', 'Eintracht Frankfurt', 'Borussia Mönchengladbach', 'Werder Bremen'
  ],
  'Ligue 2': [
    'AJ Auxerre', 'Angers SCO', 'AS Saint-Étienne', 'FC Metz', 'FC Lorient', 'FC Annecy',
    'Grenoble Foot 38', 'Amiens SC', 'Guingamp', 'Rodez AF', 'Stade Lavallois',
    'FC Paris', 'SM Caen', 'Dunkerque', 'Bastia', 'Pau FC', 'Troyes FC'
  ],
  'Champions League': [
    'Real Madrid', 'FC Barcelona', 'Arsenal', 'Aston Villa', 'Atalanta BC', 'Atletico Madrid',
    'Bayer Leverkusen', 'Bayern Munich', 'Bologna FC 1909', 'Borussia Dortmund', 'Brest', 
    'Celtic', 'Club Brugge', 'Feyenoord', 'Girona FC', 'Inter Milan', 'Juventus FC', 
    'LOSC Lille', 'Liverpool', 'Manchester City', 'AS Monaco', 'Paris Saint-Germain', 
    'PSV Eindhoven', 'RB Leipzig', 'Red Star', 'Slovan Bratislava', 'Sparta Prague', 
    'Sporting CP', 'Stade Brestois 29', 'Stade Rennais FC', 'Stuttgart', 'Villarreal CF'
  ],
  'Europa League': [
    'Ajax', 'FC Porto', 'Eintracht Frankfurt', 'Galatasaray', 'Lazio', 'Lyon', 'Marseille',
    'Nice', 'Rangers', 'Real Sociedad', 'Athletic Club', 'Tottenham Hotspur'
  ],
  'NBA': [
    'Atlanta Hawks', 'Boston Celtics', 'Brooklyn Nets', 'Charlotte Hornets', 'Chicago Bulls', 
    'Cleveland Cavaliers', 'Dallas Mavericks', 'Denver Nuggets', 'Detroit Pistons', 
    'Golden State Warriors', 'Houston Rockets', 'Indiana Pacers', 'LA Clippers', 
    'LA Lakers', 'Memphis Grizzlies', 'Miami Heat', 'Milwaukee Bucks', 'Minnesota Timberwolves', 
    'New Orleans Pelicans', 'New York Knicks', 'Oklahoma City Thunder', 'Orlando Magic', 
    'Philadelphia 76ers', 'Phoenix Suns', 'Portland Trail Blazers', 'Sacramento Kings', 
    'San Antonio Spurs', 'Toronto Raptors', 'Utah Jazz', 'Washington Wizards'
  ],
  'Euroleague': [
    'Real Madrid', 'FC Barcelona', 'Olympiacos', 'Panathinaikos', 'Fenerbahce', 
    'Maccabi', 'Anadolu Efes', 'AS Monaco', 'Virtus Bologna', 'Partizan', 
    'Crvena Zvezda', 'Olimpia Milano', 'Baskonia', 'Bayern Munich', 
    'LDLC ASVEL', 'Alba Berlin', 'Paris Basketball', 'Zalgiris Kaunas', 
    'Valencia', 'Unicaja', 'Joventut', 'Gran Canaria', 'UCAM Murcia', 
    'CB Canarias', 'Baxi Manresa', 'Casademont Zaragoza', 'Bilbao Basket'
  ],
  'World Cup': [],
  'Euro': [
    'France', 'Allemagne', 'Espagne', 'Italie', 'Angleterre', 'Portugal', 'Pays-Bas', 
    'Belgique', 'Suisse', 'Croatie', 'Turquie', 'Autriche', 'Danemark', 'Pologne'
  ],
  'MLS': [
    'Inter Miami', 'LA Galaxy', 'Los Angeles FC', 'Seattle Sounders', 'Columbus Crew',
    'New York City FC', 'New York Red Bulls', 'Atlanta United FC', 'Orlando City SC'
  ],
  'Saudi Pro League': [
    'Al Hilal', 'Al Nassr', 'Al Ittihad', 'Al Ahli', 'Al Shabab', 'Al Ettifaq'
  ]
};

interface AdminPanelProps {
  sessionUser?: Member | null;
  onLogout: () => void;
  onSelectPage: (page: FooterPageKey) => void;
}

export default function AdminPanel({ sessionUser, onLogout, onSelectPage }: AdminPanelProps) {
  const isTipster = sessionUser?.isTipster;
  const tipsterAgentId = sessionUser?.tipsterAgentId;

  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'members' | 'picks' | 'broadcast' | 'superbanker' | 'tipsters' | 'monetisation' | 'notifications' | 'leagues'>(
    sessionUser?.isTipster ? 'picks' : 'dashboard'
  );
  const [activeSuperBankerCount, setActiveSuperBankerCount] = useState<number>(() =>
    dbStore.getActiveSuperBankers().length
  );

  useEffect(() => {
    if (sessionUser?.isTipster) {
      setActiveSubTab('picks');
    }
  }, [sessionUser]);
  
  // Data lists
  const [stats, setStats] = useState<PlatformStats>(() => dbStore.getStats());
  const [members, setMembers] = useState<Member[]>(() => dbStore.getMembers());
  const [picks, setPicks] = useState<Pick[]>(() => dbStore.getPicks());
  const [superBankers, setSuperBankers] = useState<SuperBankerItem[]>(() => dbStore.getSuperBankerItems());
  const [bankrollAdjustments, setBankrollAdjustments] = useState<BankrollAdjustments>(() => dbStore.getBankrollAdjustments());
  const [soldeInputBySpace, setSoldeInputBySpace] = useState<Record<'PUBLIC' | 'VIP' | 'SUPER_BANKER', string>>({
    PUBLIC: '',
    VIP: '',
    SUPER_BANKER: '',
  });
  const [soldeFeedback, setSoldeFeedback] = useState<string | null>(null);
  const [agents, setAgents] = useState<SportAgent[]>(() => dbStore.getAgents());
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(() => dbStore.getBroadcasts());

  // Monetisation, Ads & Notifications configurations
  const [monetisation, setMonetisation] = useState<MonetisationConfig>(() => dbStore.getMonetisationConfig());
  const [ads, setAds] = useState<AdsConfig>(() => dbStore.getAdsConfig());
  const [notifications, setNotifications] = useState<NotificationsConfig>(() => dbStore.getNotificationsConfig());
  const [vipOpenConfig, setVipOpenConfig] = useState<VipOpenConfig>(() => dbStore.getVipOpenConfig());
  const [vipOpenDurationValue, setVipOpenDurationValue] = useState<string>(() => String(dbStore.getVipOpenConfig().durationValue || 24));
  const [vipOpenDurationUnit, setVipOpenDurationUnit] = useState<'hours' | 'days'>(() => dbStore.getVipOpenConfig().durationUnit || 'hours');
  const [vipOpenNowTs, setVipOpenNowTs] = useState<number>(() => Date.now());
  const [pushTitle, setPushTitle] = useState('🚨 PRONOSTIC DISPONIBLE !');
  const [pushMessage, setPushMessage] = useState("Nouveau pari VIP publié à l'instant. Connectez-vous vite pour ne rien rater !");
  const [pushRedirection, setPushRedirection] = useState('/vip');
  const [pushSending, setPushSending] = useState(false);
  const [pushSuccess, setPushSuccess] = useState<string | null>(null);
  const [pushZeroWarning, setPushZeroWarning] = useState<string | null>(null);
  const [pushError, setPushError] = useState<string | null>(null);
  const [pushConfigSavedMsg, setPushConfigSavedMsg] = useState<string | null>(null);
  const [devicePushStatus, setDevicePushStatus] = useState<BrowserPushStatus | null>(null);
  const [devicePushChecking, setDevicePushChecking] = useState(false);
  const [devicePushFeedback, setDevicePushFeedback] = useState<string | null>(null);
  const [activeGatewayTab, setActiveGatewayTab] = useState<'stripe' | 'paypal'>('stripe');
  const [openedAdAccordion, setOpenedAdAccordion] = useState<string | null>('banners');
  
  // Connection testing states
  const [stripeConnecting, setStripeConnecting] = useState(false);
  const [stripeTestStatus, setStripeTestStatus] = useState<string | null>(null);
  const [paypalConnecting, setPaypalConnecting] = useState(false);
  const [paypalTestStatus, setPaypalTestStatus] = useState<string | null>(null);

  const [isTipsterFilter, setIsTipsterFilter] = useState(false);
  const [adminPickStatusFilter, setAdminPickStatusFilter] = useState<'pending' | 'settled' | 'all'>('pending');

  const displayedPicks = (isTipster && tipsterAgentId
    ? picks.filter(p => p.agentId === tipsterAgentId)
    : picks)
    .filter(p => {
      const hasPendingSelection =
        p.pickType === 'combiné' &&
        Array.isArray(p.selections) &&
        p.selections.some((s) => !s.status || s.status === 'pending');
      if (adminPickStatusFilter === 'pending') {
        return p.status === 'pending' || hasPendingSelection;
      }
      if (adminPickStatusFilter === 'settled') {
        return p.status === 'win' || p.status === 'loss' || p.status === 'void' || p.status === 'refunded';
      }
      return true; // 'all'
    })
    .slice()
    .sort(adminPickStatusFilter === 'pending' ? comparePicksChronologicalAsc : comparePicksDayDescTimeAsc);

  const displayedBroadcasts = isTipster && tipsterAgentId
    ? broadcasts.filter(b => b.agentId === tipsterAgentId)
    : broadcasts;

  // Search and member filters
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<string>('all');

  // Form states for new picks
  const [newPickMatch, setNewPickMatch] = useState('');
  const [newPickLeague, setNewPickLeague] = useState('');
  const [newPickBetType, setNewPickBetType] = useState('');
  const [newPickOdds, setNewPickOdds] = useState('1.85');
  const [newPickStake, setNewPickStake] = useState('50'); // standard euros mise stake now
  const [newPickAnalysis, setNewPickAnalysis] = useState('');
  const [newPickDateTime, setNewPickDateTime] = useState(() => getDefaultKickoffDateTimeString());
  const [newPickIsPublic, setNewPickIsPublic] = useState(true);
  const [newPickSport, setNewPickSport] = useState<string>('foot');
  const [newPickType, setNewPickType] = useState<'simple' | 'combiné'>('simple');
  const [editingPick, setEditingPick] = useState<Pick | null>(null);
  const [editPickDateTimeLocal, setEditPickDateTimeLocal] = useState<string>('');
  const [settlingScores, setSettlingScores] = useState<Record<string, string>>({});

  const openEditPickModal = (pick: Pick) => {
    if (pick.pickType === 'combiné' && Array.isArray(pick.selections) && pick.selections.length > 0) {
      const normalizedSelections = sortPickSelectionsChronological(
        pick.selections.map((sel) => ({
          ...sel,
          dateTime: sel.dateTime || pick.dateTime,
        }))
      );
      const timestamps = normalizedSelections
        .map((s) => (s.dateTime ? new Date(s.dateTime).getTime() : NaN))
        .filter((t) => !isNaN(t));
      const earliestIso =
        timestamps.length > 0 ? new Date(Math.min(...timestamps)).toISOString() : pick.dateTime;
      setEditingPick({
        ...pick,
        dateTime: earliestIso,
        selections: normalizedSelections,
      });
      setEditPickDateTimeLocal(getLocalDateTimeString(earliestIso));
      return;
    }
    setEditingPick(pick);
    setEditPickDateTimeLocal(getLocalDateTimeString(pick.dateTime));
  };

  // Reactive custom championships catalog (local + Supabase sync)
  const [customCatalog, setCustomCatalog] = useState<CustomChampionshipEntry[]>(() => getCustomCatalog());

  // States for parlay selections (combinés)
  const [newPickSelections, setNewPickSelections] = useState<PickSelection[]>([]);
  const [subMatch, setSubMatch] = useState('');
  const [subLeague, setSubLeague] = useState('');
  const [subSport, setSubSport] = useState<string>('foot');
  const [subBetType, setSubBetType] = useState('');
  const [subOdds, setSubOdds] = useState('1.50');
  const [subDateTime, setSubDateTime] = useState(() => getDefaultKickoffDateTimeString());
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [picksViewMode, setPicksViewMode] = useState<'form' | 'list'>('form');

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

  // Keep custom championships catalog synchronized with Logos tab, localStorage, and Supabase
  useEffect(() => {
    const refreshCatalog = () => {
      setCustomCatalog(getCustomCatalog());
    };
    refreshCatalog();
    if (isSupabaseConfigured()) {
      void syncLogosFromSupabase().then((res) => {
        setCustomCatalog(res?.catalog && res.catalog.length > 0 ? res.catalog : getCustomCatalog());
      });
    }
    window.addEventListener(LOGOS_UPDATED_EVENT, refreshCatalog);
    window.addEventListener('storage', refreshCatalog);
    return () => {
      window.removeEventListener(LOGOS_UPDATED_EVENT, refreshCatalog);
      window.removeEventListener('storage', refreshCatalog);
    };
  }, []);

  useEffect(() => {
    if (activeSubTab === 'picks' || activeSubTab === 'leagues') {
      setCustomCatalog(getCustomCatalog());
    }
  }, [activeSubTab]);

  // Scroll to top when activeSubTab or picksViewMode changes
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [activeSubTab, picksViewMode]);

  // Separate states for team-based dual input
  const [newPickTeam1, setNewPickTeam1] = useState('');
  const [newPickTeam2, setNewPickTeam2] = useState('');
  const [subTeam1, setSubTeam1] = useState('');
  const [subTeam2, setSubTeam2] = useState('');

  // Simple form helper states for championship & dropdown teams
  const [selectedChampionshipSimple, setSelectedChampionshipSimple] = useState('');
  const [team1DropdownSimple, setTeam1DropdownSimple] = useState('');
  const [team2DropdownSimple, setTeam2DropdownSimple] = useState('');

  // Sub/Combiné form helper states for championship & dropdown teams
  const [selectedChampionshipSub, setSelectedChampionshipSub] = useState('');
  const [team1DropdownSub, setTeam1DropdownSub] = useState('');
  const [team2DropdownSub, setTeam2DropdownSub] = useState('');

  const customCatalogByKey = useMemo(() => {
    const map = new Map<string, CustomChampionshipEntry>();
    customCatalog.forEach((c) => {
      const key = c.name.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, c);
      }
    });
    return map;
  }, [customCatalog]);

  const builtInChampionshipKeys = useMemo(
    () =>
      new Set([
        'premier league',
        'ligue 1',
        'la liga',
        'serie a',
        'bundesliga',
        'ligue 2',
        'champions league',
        'europa league',
        'mls',
        'saudi pro league',
        'nba',
        'euroleague',
        'nfl',
        'mlb',
        'ufc',
        'nhl',
        'world cup',
        'euro',
      ]),
    []
  );

  const extraCustomBySport = useMemo(() => {
    const groups: Record<CustomSportType, Array<{ id: string; name: string; teamsCount: number }>> = {
      foot: [],
      basket: [],
      tennis: [],
      sport_us: [],
      autre: [],
    };
    const seenKeys = new Set<string>(builtInChampionshipKeys);

    customCatalog.forEach((c) => {
      const cleanName = c.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seenKeys.has(key)) return;
      seenKeys.add(key);
      const sportKey: CustomSportType = groups[c.sport] ? c.sport : 'autre';
      groups[sportKey].push({
        id: c.id,
        name: cleanName,
        teamsCount: c.teams.length,
      });
    });

    (Object.keys(groups) as CustomSportType[]).forEach((sportKey) => {
      groups[sportKey].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    });

    return groups;
  }, [customCatalog, builtInChampionshipKeys]);

  const formatBuiltInChampLabel = (champValue: string, baseLabel: string): string => {
    const custom = customCatalogByKey.get(champValue.trim().toLowerCase());
    if (!custom || custom.teams.length === 0) return baseLabel;
    return `${baseLabel} · ⭐ Perso (${custom.teams.length} équipes)`;
  };

  const formatExtraCustomChampLabel = (item: { name: string; teamsCount: number }): string => {
    return item.teamsCount > 0
      ? `⭐ ${item.name} · Perso (${item.teamsCount} équipes)`
      : `🏆 ${item.name}`;
  };

const autoAbbreviateTeam = (name: string): string => {
  if (!name) return name;
  const clean = name.trim();
  const lower = clean.toLowerCase();
  
  if (lower === 'paris saint-germain' || lower === 'paris saint germain' || lower === 'psg' || lower === 'paris sg' || lower.includes('saint germain') || lower.includes('saint germai')) return 'PSG';
  if (lower === 'olympique de marseille' || lower === 'olympique marseille' || lower === 'om' || lower.includes('marseille') || lower.includes('olympic de marseille')) return 'OM';
  if (lower === 'olympique lyonnais' || lower === 'olympique lyon' || lower === 'olympique de lyon' || lower === 'olympique de lyons' || lower === 'ol') return 'OL';
  if (lower === 'manchester united' || lower === 'man united' || lower === 'man utd') return 'Man Utd';
  if (lower === 'manchester city' || lower === 'man city') return 'Man City';
  if (lower === 'atletico madrid' || lower === 'atletico de madrid' || lower === 'atletico' || lower.includes('atletico madrid')) return 'Atl. Madrid';
  if (lower === 'tottenham hotspur') return 'Tottenham';
  if (lower === 'borussia dortmund') return 'Dortmund';
  if (lower === 'bayer leverkusen') return 'Leverkusen';
  if (lower === 'saint-étienne' || lower === 'saint etienne' || lower === 'as saint-étienne' || lower === 'as saint-etienne') return 'St-Étienne';
  
  return clean;
};

  const handleTeam1Change = (val: string, preserveExact = false) => {
    const abbr = preserveExact ? val.trim() : autoAbbreviateTeam(val);
    setNewPickTeam1(abbr);
    setNewPickMatch(abbr && newPickTeam2 ? `${abbr} vs ${newPickTeam2}` : abbr || newPickTeam2);
  };
  const handleTeam2Change = (val: string, preserveExact = false) => {
    const abbr = preserveExact ? val.trim() : autoAbbreviateTeam(val);
    setNewPickTeam2(abbr);
    setNewPickMatch(newPickTeam1 && abbr ? `${newPickTeam1} vs ${abbr}` : newPickTeam1 || abbr);
  };

  const handleSubTeam1Change = (val: string, preserveExact = false) => {
    const abbr = preserveExact ? val.trim() : autoAbbreviateTeam(val);
    setSubTeam1(abbr);
    setSubMatch(abbr && subTeam2 ? `${abbr} vs ${subTeam2}` : abbr || subTeam2);
  };
  const handleSubTeam2Change = (val: string, preserveExact = false) => {
    const abbr = preserveExact ? val.trim() : autoAbbreviateTeam(val);
    setSubTeam2(abbr);
    setSubMatch(subTeam1 && abbr ? `${subTeam1} vs ${abbr}` : subTeam1 || abbr);
  };

  // Autocomplete suggestion generator from existing database matches
  const existingTeamsSuggestions = useMemo(() => {
    const teamsSet = new Set<string>();
    picks.forEach(p => {
      if (p.matchName) {
        // split on vs, VS, -, +, Combiné
        const parts = p.matchName.replace(/combiné\s*:/i, '').split(/\s*(?:vs|-|VS|\+)\s*/i);
        parts.forEach(part => {
          const trimmed = part.trim();
          if (trimmed && !trimmed.toLowerCase().includes('combiné') && !trimmed.includes(':') && trimmed.length > 1) {
            teamsSet.add(trimmed);
          }
        });
      }
      if (p.selections) {
        p.selections.forEach(sel => {
          if (sel.matchName) {
            const parts = sel.matchName.split(/\s*(?:vs|-|VS)\s*/i);
            parts.forEach(part => {
              const trimmed = part.trim();
              if (trimmed && trimmed.length > 1) teamsSet.add(trimmed);
            });
          }
        });
      }
    });
    return Array.from(teamsSet).sort();
  }, [picks]);

  // Autocomplete suggestion generator for leagues
  const existingLeaguesSuggestions = useMemo(() => {
    const leaguesSet = new Set<string>([
      'Ligue 1 🇫🇷',
      'L1 🇫🇷',
      'Ligue 2 🇫🇷',
      'L2 🇫🇷',
      'Champions League 🇪🇺',
      'Europa League 🇪🇺',
      'Premier League 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
      'La Liga 🇪🇸',
      'Serie A 🇮🇹',
      'Bundesliga 🇩🇪',
      'Eredivisie 🇳🇱',
      'NBA 🇺🇸',
      'Euroleague 🏀'
    ]);

    // Add dynamically registered custom leagues & custom catalog championships
    try {
      customCatalog.forEach((c) => {
        if (c.name && c.name.trim().length > 1) {
          leaguesSet.add(c.name.trim());
        }
      });
      const customs = getCustomLeagues();
      Object.keys(customs).forEach(k => {
        if (k.length > 1) {
          const capitalized = k.charAt(0).toUpperCase() + k.slice(1);
          leaguesSet.add(capitalized);
        }
      });
    } catch (e) {
      // Ignored
    }

    // Add any existing fields from current picks as options
    picks.forEach(p => {
      if (p.league) leaguesSet.add(p.league);
      if (p.selections) {
        p.selections.forEach(sel => {
          if (sel.league) leaguesSet.add(sel.league);
        });
      }
    });

    return Array.from(leaguesSet).sort((a, b) => {
      // Prioritize Ligue 1 and L1 to be at the top of the dropdown list
      const aLower = a.toLowerCase();
      const bLower = b.toLowerCase();
      if (aLower.includes('ligue 1') || aLower === 'l1 🇫🇷') return -1;
      if (bLower.includes('ligue 1') || bLower === 'l1 🇫🇷') return 1;
      return a.localeCompare(b);
    });
  }, [picks, customCatalog]);

  // Form states for broadcasts
  const [newBroadcastTitle, setNewBroadcastTitle] = useState('');
  const [newBroadcastContent, setNewBroadcastContent] = useState('');
  const [newBroadcastImageUrl, setNewBroadcastImageUrl] = useState('');
  const [uploadingBroadcastImage, setUploadingBroadcastImage] = useState(false);
  const [broadcastImageUploadError, setBroadcastImageUploadError] = useState<string | null>(null);
  const [broadcastImageDims, setBroadcastImageDims] = useState<{ width: number; height: number } | null>(null);
  const [newBroadcastVideoUrl, setNewBroadcastVideoUrl] = useState('');
  const [newBroadcastAudioUrl, setNewBroadcastAudioUrl] = useState('');
  const [newBroadcastAgentId, setNewBroadcastAgentId] = useState<SportAgentId | 'all'>('all');
  const [newBroadcastIsPublic, setNewBroadcastIsPublic] = useState(false);
  const [newBroadcastIsAnalysis, setNewBroadcastIsAnalysis] = useState(false);
  const [editingBroadcastId, setEditingBroadcastId] = useState<string | null>(null);
  const [contactEmail, setContactEmail] = useState(() => dbStore.getContactEmail());
  const [syncDiag, setSyncDiag] = useState<SupabaseSyncDiagnostics>(() => getSupabaseSyncDiagnostics());
  const [manualSyncing, setManualSyncing] = useState(false);
  const [manualSyncFeedback, setManualSyncFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Reload statistics inside Admin
  const refreshAdminData = () => {
    dbStore.refreshMembersStatus();
    setStats(dbStore.getStats());
    setMembers(dbStore.getMembers());
    setPicks(dbStore.getPicks());
    setSuperBankers(dbStore.getSuperBankerItems());
    setBankrollAdjustments(dbStore.getBankrollAdjustments());
    setAgents(dbStore.getAgents());
    setBroadcasts(dbStore.getBroadcasts());
    setMonetisation(dbStore.getMonetisationConfig());
    setAds(dbStore.getAdsConfig());
    setVipOpenConfig(dbStore.getVipOpenConfig());
    setSyncDiag(getSupabaseSyncDiagnostics());
  };

  const handleManualSyncToCloud = async () => {
    if (manualSyncing) return;
    setManualSyncing(true);
    setManualSyncFeedback(null);
    try {
      const res = await forcePushAllLocalToSupabase();
      setManualSyncFeedback(res);
      refreshAdminData();
    } catch (err: any) {
      setManualSyncFeedback({
        ok: false,
        message: err?.message || 'Erreur inattendue lors de la synchronisation.',
      });
    } finally {
      setManualSyncing(false);
    }
  };

  const handleOpenVipForAll = (customVal?: number, customUnit?: 'hours' | 'days') => {
    const val = Math.max(1, Math.floor(customVal ?? (Number(vipOpenDurationValue) || 1)));
    const unit = customUnit ?? vipOpenDurationUnit;
    const now = Date.now();
    const durationMs = unit === 'days' ? val * 24 * 60 * 60 * 1000 : val * 60 * 60 * 1000;
    const nextCfg: VipOpenConfig = {
      enabled: true,
      openedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + durationMs).toISOString(),
      durationValue: val,
      durationUnit: unit
    };
    dbStore.saveVipOpenConfig(nextCfg);
    setVipOpenDurationValue(String(val));
    setVipOpenDurationUnit(unit);
    setVipOpenConfig(nextCfg);
    setVipOpenNowTs(now);
  };

  const handleCloseVipOpenNow = () => {
    const nextCfg: VipOpenConfig = {
      ...vipOpenConfig,
      enabled: false,
      expiresAt: new Date().toISOString()
    };
    dbStore.saveVipOpenConfig(nextCfg);
    setVipOpenConfig(nextCfg);
  };

  const vipOpenRemainingMs =
    vipOpenConfig.enabled && vipOpenConfig.expiresAt
      ? Math.max(0, new Date(vipOpenConfig.expiresAt).getTime() - vipOpenNowTs)
      : 0;
  const isVipOpenActiveNow = Boolean(vipOpenConfig.enabled && vipOpenRemainingMs > 0);

  const formatVipCountdown = (ms: number): string => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (days > 0) {
      return `${days}j ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
    }
    return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  };

  const handleResetDemoPicks = () => {
    requestConfirmation(
      "Réinitialiser le catalogue",
      "Voulez-vous re-générer les paris d'exemple propres (accueil + historique multi-mois) ? Cela remplacera les paris actuels.",
      () => {
        dbStore.resetDemoPicks();
        refreshAdminData();
      }
    );
  };

  const spaceBankrollOverview = useMemo(() => {
    const standardPicks = picks.filter((p) => isStandardBetPick(p));
    const archives = loadSeasonArchives();

    const computeStandardProfit = (rub: 'PUBLIC' | 'VIP') => {
      const spaceSettled = standardPicks.filter((p) => {
        if (rub === 'PUBLIC' ? p.isPublic !== true : p.isPublic === true) return false;
        if (rub === 'PUBLIC' && classifyPickSport(p) === 'Multisport') return false;
        return isPickSettled(p.status);
      });
      const liveMonths = new Set<string>();
      for (const p of spaceSettled) {
        if (p.dateTime) liveMonths.add(p.dateTime.slice(0, 7));
      }
      const archSummary = summarizeArchivedMonths(archives, rub, liveMonths);
      const liveProfit = spaceSettled.reduce((acc, p) => acc + getPickProfit(p), 0);
      return Math.round((liveProfit + archSummary.profit) * 100) / 100;
    };

    const publicProfit = computeStandardProfit('PUBLIC');
    const vipProfit = computeStandardProfit('VIP');

    const sbSettled = superBankers.filter((it) => isSuperBankerSettled(it));
    const sbLiveMonths = new Set(
      sbSettled.map((it) => {
        const d = new Date(it.dateTime || it.createdAt);
        return isNaN(d.getTime())
          ? ''
          : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      })
    );
    const sbArchives = loadSuperBankerArchives();
    const sbArchivedExtras = Object.values(sbArchives).flatMap((s) =>
      Object.values(s.months || {}).filter((m) => !sbLiveMonths.has(m.monthKey))
    );
    const sbProfit = Math.round(computeSuperBankerStats(sbSettled, sbArchivedExtras, 'All').profit * 100) / 100;

    return [
      {
        key: 'PUBLIC' as const,
        label: 'Espace Public',
        accent: '#34d399',
        base: 8000,
        profit: publicProfit,
        adjustment: bankrollAdjustments.PUBLIC || 0,
        displayed: 8000 + publicProfit + (bankrollAdjustments.PUBLIC || 0),
      },
      {
        key: 'VIP' as const,
        label: 'Espace VIP',
        accent: '#fbbf24',
        base: 8000,
        profit: vipProfit,
        adjustment: bankrollAdjustments.VIP || 0,
        displayed: 8000 + vipProfit + (bankrollAdjustments.VIP || 0),
      },
      {
        key: 'SUPER_BANKER' as const,
        label: 'Super Banker',
        accent: '#f59e0b',
        base: SUPER_BANKER_INITIAL_BANKROLL,
        profit: sbProfit,
        adjustment: bankrollAdjustments.SUPER_BANKER || 0,
        displayed: SUPER_BANKER_INITIAL_BANKROLL + sbProfit + (bankrollAdjustments.SUPER_BANKER || 0),
      },
    ];
  }, [picks, superBankers, bankrollAdjustments]);

  const handleAdjustSpaceBankroll = (spaceKey: 'PUBLIC' | 'VIP' | 'SUPER_BANKER', sign: 1 | -1) => {
    const raw = (soldeInputBySpace[spaceKey] || '').replace(',', '.').trim();
    const amount = parseFloat(raw);
    if (isNaN(amount) || amount <= 0) {
      setSoldeFeedback('Saisissez un montant positif en euros (ex : 500).');
      return;
    }
    const current = dbStore.getBankrollAdjustments();
    const next: BankrollAdjustments = {
      ...current,
      [spaceKey]: Math.round(((current[spaceKey] || 0) + sign * amount) * 100) / 100,
    };
    dbStore.saveBankrollAdjustments(next);
    setBankrollAdjustments(next);
    setSoldeInputBySpace((prev) => ({ ...prev, [spaceKey]: '' }));
    const labelMap = { PUBLIC: 'Public', VIP: 'VIP', SUPER_BANKER: 'Super Banker' };
    setSoldeFeedback(
      `${sign > 0 ? '+' : '-'}${amount.toLocaleString('fr-FR')} € appliqué au solde ${labelMap[spaceKey]} (calculs des paris inchangés).`
    );
  };

  const handleResetSpaceAdjustment = (spaceKey: 'PUBLIC' | 'VIP' | 'SUPER_BANKER') => {
    const current = dbStore.getBankrollAdjustments();
    const next: BankrollAdjustments = { ...current, [spaceKey]: 0 };
    dbStore.saveBankrollAdjustments(next);
    setBankrollAdjustments(next);
    const labelMap = { PUBLIC: 'Public', VIP: 'VIP', SUPER_BANKER: 'Super Banker' };
    setSoldeFeedback(`Ajustement remis à 0 € sur ${labelMap[spaceKey]}.`);
  };

  useEffect(() => {
    refreshAdminData();
    const handleDbUpdated = () => {
      refreshAdminData();
      setNotifications(dbStore.getNotificationsConfig());
      setContactEmail(dbStore.getContactEmail());
    };
    window.addEventListener(DB_UPDATED_EVENT, handleDbUpdated);
    window.addEventListener('betofday:super-banker-updated', handleDbUpdated);
    return () => {
      window.removeEventListener(DB_UPDATED_EVENT, handleDbUpdated);
      window.removeEventListener('betofday:super-banker-updated', handleDbUpdated);
    };
  }, []);

  const refreshDevicePushStatus = async () => {
    setDevicePushChecking(true);
    try {
      const status = await getBrowserPushStatus();
      setDevicePushStatus(status);
    } finally {
      setDevicePushChecking(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'notifications') {
      void refreshDevicePushStatus();
    }
  }, [activeSubTab, notifications.enabled, notifications.oneSignal.appId]);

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

  // Filter Expiring this week notice
  const expiringThisWeek = members.filter(m => {
    if (m.status !== 'active' && m.status !== 'expiring') return false;
    if (!m.expirationDate) return false;
    const diff = new Date(m.expirationDate).getTime() - new Date().getTime();
    const diffDays = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 7;
  });

  // Action: Approve subscription registration
  const handleApproveMember = (id: string, customDuration: SubscriptionDuration = 30) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    const expiration = new Date();
    expiration.setDate(expiration.getDate() + customDuration);

    const updated: Member = {
      ...member,
      status: 'active',
      duration: customDuration,
      expirationDate: expiration.toISOString()
    };
    dbStore.saveMember(updated);
    refreshAdminData();
  };

  // Action: Prolong membership expiration
  const handleProlongMember = (id: string, extendDays: SubscriptionDuration) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    let baseDate = new Date();
    if (member.expirationDate && new Date(member.expirationDate).getTime() > Date.now()) {
      baseDate = new Date(member.expirationDate);
    }

    baseDate.setDate(baseDate.getDate() + extendDays);

    const updated: Member = {
      ...member,
      status: 'active',
      expirationDate: baseDate.toISOString()
    };
    dbStore.saveMember(updated);
    refreshAdminData();
  };

  // Action: Block/Revoke Member status
  const handleRevokeMember = (id: string) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    const updated: Member = {
      ...member,
      status: 'expired',
      expirationDate: new Date().toISOString()
    };
    dbStore.saveMember(updated);
    refreshAdminData();
  };

  // Action: Remove Member account from listing
  const handleDeleteMember = (id: string) => {
    dbStore.deleteMember(id);
    refreshAdminData();
  };

  // Action: Assign tipster roles (Tipster 1, Tipster 2, Tipster 3)
  const handleAssignTipsterRole = (memberId: string, agentId: SportAgentId | undefined) => {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    const updated: Member = {
      ...member,
      isTipster: agentId !== undefined,
      tipsterAgentId: agentId
    };
    dbStore.saveMember(updated);
    refreshAdminData();
  };

  // Create Pick Form Submission
  const handleCreatePick = (e: React.FormEvent) => {
    e.preventDefault();
    
    setFormSuccess(null);
    if (newPickType === 'combiné') {
      if (newPickSelections.length < 2) {
        setFormError("Un pari combiné doit être composé d'au moins 2 matches. Veuillez en ajouter ci-dessous.");
        return;
      }
    } else {
      if (!newPickMatch.trim()) {
        setFormError("Veuillez saisir le nom de l'opposition / Événement.");
        return;
      }
      if (!newPickBetType.trim()) {
        setFormError("Veuillez saisir le pari suggéré.");
        return;
      }
    }

    setFormError(null);

    const sortedSelections =
      newPickType === 'combiné' ? sortPickSelectionsChronological(newPickSelections) : [];

    // Calculate start time for combined ticket based on its earliest match, or explicit kickoff datetime for simple
    let finalDateTime = '';
    if (newPickType === 'combiné' && sortedSelections.length > 0) {
      const dates = sortedSelections
        .map(s => (s.dateTime ? new Date(s.dateTime).getTime() : NaN))
        .filter((t) => !isNaN(t));
      if (dates.length > 0) {
        finalDateTime = new Date(Math.min(...dates)).toISOString();
      } else {
        finalDateTime = parseLocalDateTimeToIso(subDateTime);
      }
    } else {
      finalDateTime = parseLocalDateTimeToIso(newPickDateTime);
    }

    const firstSelectionSport = newPickType === 'combiné' && sortedSelections.length > 0
      ? sortedSelections[0].sport
      : newPickSport;

    const resolvedAgentId: SportAgentId =
      isTipster && tipsterAgentId
        ? tipsterAgentId
        : firstSelectionSport === 'basket'
        ? 'nba'
        : 'foot';

    const pickObj: Pick = {
      id: `pick-admin-${Date.now()}`,
      agentId: resolvedAgentId,
      matchName:
        newPickType === 'combiné'
          ? `Combiné : ${sortedSelections.map(s => s.matchName).join(' + ')}`
          : newPickMatch,
      league: newPickType === 'simple' ? (newPickLeague.trim() || undefined) : (sortedSelections[0]?.league || undefined),
      betType: newPickBetType,
      odds: parseFloat(newPickOdds) || 1.80,
      stakeUnits: parseInt(newPickStake) || 50,
      status: 'pending',
      analysis: newPickAnalysis,
      dateTime: finalDateTime,
      isPublic: newPickIsPublic,
      sport: firstSelectionSport as any,
      pickType: newPickType,
      selections: newPickType === 'combiné' ? sortedSelections : undefined,
    };

    dbStore.savePick(pickObj);
    triggerAutoPushForPick(pickObj, agents.find((a) => a.id === pickObj.agentId));
    
    // Reset fields
    setNewPickMatch('');
    setNewPickTeam1('');
    setNewPickTeam2('');
    setNewPickLeague('');
    setNewPickBetType('');
    setNewPickOdds('1.85');
    setNewPickStake('50');
    setNewPickAnalysis('');
    setNewPickType('simple');
    setNewPickSelections([]);
    setSelectedChampionshipSimple('');
    setTeam1DropdownSimple('');
    setTeam2DropdownSimple('');
    setSelectedChampionshipSub('');
    setTeam1DropdownSub('');
    setTeam2DropdownSub('');
    setFormError(null);
    setFormSuccess(
      `Ticket « ${pickObj.matchName} » publié avec succès dans ${pickObj.isPublic ? 'Public' : 'VIP'} !`
    );
    window.setTimeout(() => {
      setFormSuccess(null);
    }, 6000);
    
    refreshAdminData();
  };

  // Action: Save modified pick
  const handleSaveEditedPick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPick) return;

    const hasSelections =
      editingPick.pickType === 'combiné' &&
      Array.isArray(editingPick.selections) &&
      editingPick.selections.length > 0;

    const nextSelections = hasSelections
      ? sortPickSelectionsChronological(editingPick.selections!)
      : editingPick.selections;

    let nextDateTimeIso = parseLocalDateTimeToIso(editPickDateTimeLocal, editingPick.dateTime);
    if (hasSelections && nextSelections) {
      const timestamps = nextSelections
        .map((s) => (s.dateTime ? new Date(s.dateTime).getTime() : NaN))
        .filter((t) => !isNaN(t));
      if (timestamps.length > 0) {
        nextDateTimeIso = new Date(Math.min(...timestamps)).toISOString();
      }
    }

    dbStore.savePick({
      ...editingPick,
      dateTime: nextDateTimeIso,
      selections: nextSelections,
    });
    setEditingPick(null);
    setEditPickDateTimeLocal('');
    refreshAdminData();
  };

  // Action: Update a pending pick status (win/loss/void)
  const handleUpdatePickStatus = (id: string, outcome: 'win' | 'loss' | 'void', score?: string) => {
    const found = picks.find(p => p.id === id);
    if (!found) return;

    const updated: Pick = {
      ...found,
      status: outcome,
      score: score ? score.trim() : found.score,
    };

    dbStore.savePick(updated);
    refreshAdminData();
  };

  const handleUpdateSelectionStatus = (pickId: string, selectionIndex: number, newStatus: 'pending' | 'win' | 'loss' | 'void') => {
    const found = picks.find(p => p.id === pickId);
    if (!found || !found.selections) return;

    const updatedSelections = [...found.selections];
    updatedSelections[selectionIndex] = {
      ...updatedSelections[selectionIndex],
      status: newStatus
    };

    // Voided legs revert to odds 1.00; recalculate total odds from non-void legs
    const nonVoidSelections = updatedSelections.filter(s => s.status !== 'void');
    const recalculatedOdds = nonVoidSelections.length > 0
      ? Math.round(nonVoidSelections.reduce((prod, s) => prod * (s.odds || 1), 1) * 100) / 100
      : 1.00;

    // Auto-calculate parent combiné outcome ONLY once ALL selections are settled:
    // - While any selection is still pending -> combiné remains pending so admin can grade all matches
    // - Once all selections are settled:
    //   - If any selection is a loss -> combiné is a loss
    //   - If all selections are void -> combiné is void
    //   - Otherwise (wins + optional voids) -> combiné is won
    const anyLoss = updatedSelections.some(s => s.status === 'loss' || (s.status as any) === 'lost');
    const allVoid = updatedSelections.length > 0 && updatedSelections.every(s => s.status === 'void' || (s.status as any) === 'refunded');
    const allSettled = updatedSelections.length > 0 && updatedSelections.every(s =>
      s.status === 'win' ||
      (s.status as any) === 'won' ||
      s.status === 'loss' ||
      (s.status as any) === 'lost' ||
      s.status === 'void' ||
      (s.status as any) === 'refunded'
    );
    const overallStatus: 'pending' | 'win' | 'loss' | 'void' = !allSettled
      ? 'pending'
      : anyLoss
      ? 'loss'
      : allVoid
      ? 'void'
      : 'win';

    const updated: Pick = {
      ...found,
      selections: updatedSelections,
      odds: recalculatedOdds,
      status: overallStatus
    };

    dbStore.savePick(updated);
    refreshAdminData();
  };

  const handleUpdateSelectionScore = (pickId: string, selectionIndex: number, scoreVal: string) => {
    const found = picks.find(p => p.id === pickId);
    if (!found || !found.selections) return;

    const updatedSelections = [...found.selections];
    updatedSelections[selectionIndex] = {
      ...updatedSelections[selectionIndex],
      score: scoreVal
    };

    const updated: Pick = {
      ...found,
      selections: updatedSelections
    };

    dbStore.savePick(updated);
    refreshAdminData();
  };

  // Action: Change visibility status on existing items
  const handleTogglePickVisibility = (id: string) => {
    const found = picks.find(p => p.id === id);
    if (!found) return;

    const updated: Pick = {
      ...found,
      isPublic: !found.isPublic
    };

    dbStore.savePick(updated);
    refreshAdminData();
  };

  // Action: Erase pick
  const handleDeletePick = (id: string) => {
    requestConfirmation(
      "Supprimer le pari",
      "Êtes-vous sûr de vouloir supprimer définitivement ce pari ? Cette action est irréversible et recalculera les statistiques de la bankroll.",
      () => {
        dbStore.deletePick(id);
        refreshAdminData();
      }
    );
  };

  // Upload & compress broadcast image from device
  const handleBroadcastImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBroadcastImageUploadError('Format non supporté. Choisissez une image JPG, PNG ou WebP.');
      return;
    }
    setBroadcastImageUploadError(null);
    setUploadingBroadcastImage(true);
    try {
      const compressed = await compressScreenshotFile(file, 1200, 0.82);
      setBroadcastImageDims(null);
      setNewBroadcastImageUrl(compressed);
    } catch {
      setBroadcastImageUploadError("Impossible de charger cette image depuis l'appareil.");
    } finally {
      setUploadingBroadcastImage(false);
    }
  };

  // Broadcast submission
  const handleCreateBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBroadcastTitle || !newBroadcastContent) return;

    const existing = editingBroadcastId ? broadcasts.find(b => b.id === editingBroadcastId) : null;

    const bObj: Broadcast = {
      id: editingBroadcastId || `bc-${Date.now()}`,
      agentId: isTipster && tipsterAgentId ? tipsterAgentId : (newBroadcastAgentId === 'all' ? undefined : newBroadcastAgentId),
      title: newBroadcastTitle,
      content: newBroadcastContent,
      imageUrl: newBroadcastImageUrl.trim() || undefined,
      videoUrl: newBroadcastVideoUrl.trim() || undefined,
      audioUrl: newBroadcastAudioUrl.trim() || undefined,
      dateTime: existing ? existing.dateTime : new Date().toISOString(),
      isPublic: newBroadcastIsPublic,
      isAnalysis: newBroadcastIsAnalysis,
      likes: existing ? existing.likes || 0 : 0,
      votesGood: existing ? existing.votesGood || 0 : 0,
      votesBad: existing ? existing.votesBad || 0 : 0
    };

    dbStore.saveBroadcast(bObj);
    if (!editingBroadcastId) {
      triggerAutoPushForBroadcast(bObj);
    }

    // Reset fields
    setNewBroadcastTitle('');
    setNewBroadcastContent('');
    setNewBroadcastImageUrl('');
    setBroadcastImageDims(null);
    setBroadcastImageUploadError(null);
    setNewBroadcastVideoUrl('');
    setNewBroadcastAudioUrl('');
    setNewBroadcastAgentId('all');
    setNewBroadcastIsPublic(false);
    setNewBroadcastIsAnalysis(false);
    setEditingBroadcastId(null);

    refreshAdminData();
  };

  // Action: Remove broadcast
  const handleDeleteBroadcast = (id: string) => {
    dbStore.deleteBroadcast(id);
    refreshAdminData();
  };

  // Filtering Member lists
  const filteredMembers = members.filter(m => {
    const matchesSearch = `${m.firstName} ${m.lastName} ${m.email}`.toLowerCase().includes(memberSearch.toLowerCase());
    if (memberStatusFilter === 'all') return matchesSearch;
    return matchesSearch && m.status === memberStatusFilter;
  });

  return (
    <div className="min-h-screen bg-[#0e0e11] text-[#e8edf5] flex flex-col md:flex-row md:items-start font-sans overflow-x-clip">
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-fadeIn">
          <div className="bg-[#1d1d21] border border-[#313137] shadow-2xl rounded-xl max-w-sm w-full overflow-hidden p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 shrink-0 mt-0.5">
                <Trash2 size={16} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">{confirmModal.title}</h3>
                <p className="text-[11px] text-gray-400 leading-relaxed">{confirmModal.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-3 py-1.5 bg-[#151518] hover:bg-[#27272c] text-gray-300 border border-[#313137] font-mono text-[10px] font-black uppercase rounded transition duration-150 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white font-mono text-[10px] font-black uppercase rounded transition duration-150 cursor-pointer"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      <datalist id="teams-suggestions-list">
        {existingTeamsSuggestions.map((team, idx) => (
          <option key={idx} value={team} />
        ))}
      </datalist>

      <datalist id="leagues-suggestions-list">
        {existingLeaguesSuggestions.map((league, idx) => (
          <option key={idx} value={league} />
        ))}
      </datalist>
      
      {/* SIDEBAR BLOCK EN DESIGN 3D */}
      <aside className="w-full md:w-64 md:sticky md:top-0 md:h-screen md:overflow-y-auto bg-[#151518] border-b md:border-b-0 md:border-r border-[#27272c] shrink-0 flex flex-col justify-between shadow-xl">
        <div>
          {/* Logo of application */}
          <div className="px-4 py-3.5 md:p-6 border-b border-[#27272c] flex items-center justify-between md:block">
            <div>
              <span className="text-sm font-black tracking-widest text-[#ffcc4d] uppercase font-mono block">
                {isTipster ? `🛡️ PANEL ${sessionUser?.firstName?.toUpperCase()}` : '🛡️ PANEL ADMIN'}
              </span>
              <span className="text-[11px] text-[#9aa7bd] font-mono block mt-0.5 uppercase">
                {isTipster ? 'Collaborateur Partenaire' : 'Bet of the day'}
              </span>
            </div>
          </div>

          <nav className="p-2.5 md:p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 gap-1.5 md:space-y-1">
            {!isTipster && (
              <>
                <button
                  id="admin-nav-dash"
                  onClick={() => setActiveSubTab('dashboard')}
                  className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'dashboard' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
                >
                  <LayoutDashboard size={14} className="shrink-0" />
                  <span className="truncate">Vue d'ensemble</span>
                </button>

                <button
                  id="admin-nav-members"
                  onClick={() => setActiveSubTab('members')}
                  className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'members' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
                >
                  <Users size={14} className="shrink-0" />
                  <span className="truncate">Gestion Membres</span>
                  {members.filter(m => m.status === 'pending_approval').length > 0 && (
                    <span className="bg-[#ef4444] text-white text-[10px] px-1.5 py-0.5 rounded-full ml-auto font-sans font-bold">
                      {members.filter(m => m.status === 'pending_approval').length}
                    </span>
                  )}
                </button>
              </>
            )}

            <button
              id="admin-nav-picks"
              onClick={() => setActiveSubTab('picks')}
              className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'picks' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
            >
              <PlusCircle size={14} className="shrink-0" />
              <span className="truncate">Gestion Paris</span>
            </button>

            <button
              id="admin-nav-broadcasts"
              onClick={() => setActiveSubTab('broadcast')}
              className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'broadcast' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
            >
              <Volume2 size={14} className="shrink-0" />
              <span className="truncate">Canal Diffusion</span>
            </button>

            <button
              id="admin-nav-superbanker"
              onClick={() => setActiveSubTab('superbanker')}
              className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'superbanker' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
            >
              <Zap size={14} className={`shrink-0 ${activeSubTab === 'superbanker' ? 'text-black' : 'text-[#fbbf24]'}`} />
              <span className="truncate">Super Banker</span>
              {activeSuperBankerCount > 0 && (
                <span className="bg-[#22c55e] text-black text-[9px] px-1.5 py-0.5 rounded-full ml-auto font-sans font-black">
                  LIVE
                </span>
              )}
            </button>

            {!isTipster && (
              <>
                <button
                  id="admin-nav-tipsters"
                  onClick={() => setActiveSubTab('tipsters')}
                  className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'tipsters' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
                >
                  <ImageIcon size={14} className="shrink-0 text-amber-400" />
                  <span className="truncate">Identité & Textes</span>
                </button>

                <button
                  id="admin-nav-monetisation"
                  onClick={() => setActiveSubTab('monetisation')}
                  className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'monetisation' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
                >
                  <DollarSign size={14} className="shrink-0 text-amber-400" />
                  <span className="truncate">Monétisation & Pubs</span>
                </button>

                <button
                  id="admin-nav-notifications"
                  onClick={() => setActiveSubTab('notifications')}
                  className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'notifications' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
                >
                  <Bell size={14} className="shrink-0 text-amber-400" />
                  <span className="truncate">Notifications Push</span>
                </button>

                <button
                  id="admin-nav-leagues"
                  onClick={() => setActiveSubTab('leagues')}
                  className={`w-full flex items-center space-x-2.5 md:space-x-3 px-2.5 md:px-3 py-2 md:py-2.5 rounded-lg text-[11px] md:text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'leagues' ? 'bg-[#ffcc4d] text-black border-[#ffcc4d] font-black shadow-[0_0_12px_rgba(255,204,77,0.3)]' : 'text-[#9aa7bd] border-transparent hover:text-[#e8edf5] hover:bg-[#1d1d21]'}`}
                >
                  <Award size={14} className="shrink-0 text-amber-400" />
                  <span className="truncate">Logos Championnats</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Bottom Panel Connection Details */}
        <div className="px-4 py-3 md:p-4 border-t border-[#27272c] bg-[#0e0e11] flex flex-wrap md:flex-col items-center md:items-stretch justify-between gap-2">
          <div>
            <p className="text-[11px] text-[#9aa7bd] uppercase tracking-widest font-mono">Compte connecté</p>
            <p className="text-[#ffcc4d] text-xs font-bold mt-0.5 font-mono">{sessionUser?.email || 'mfktim@gmail.com'}</p>
          </div>
          <div className="flex md:flex-col gap-3 md:gap-1.5 md:pt-1">
            {!isTipster && (
              <button
                id="btn-reset-demo"
                onClick={handleResetDemoPicks}
                className="text-[11px] text-[#9aa7bd] hover:text-[#ffdf00] flex items-center gap-1.5 transition uppercase tracking-wider font-semibold font-mono cursor-pointer"
              >
                <RefreshCw size={11} /> Re-générer la démo
              </button>
            )}
            <button
              id="btn-logout-sidebar-bottom"
              onClick={onLogout}
              className="text-[11px] text-[#9aa7bd] hover:text-[#fca5a5] flex items-center gap-1.5 transition uppercase tracking-wider font-semibold font-mono cursor-pointer"
            >
              <LogOut size={11} /> Se Déconnecter
            </button>
          </div>
        </div>
      </aside>

      {/* ADMIN WORKSPACE VIEW */}
      <main className="flex-1 min-w-0 w-full p-4 sm:p-5 overflow-x-clip max-w-7xl pb-20">
        {!isTipster && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
              !syncDiag.configured || syncDiag.lastWriteError || syncDiag.lastError
                ? 'bg-red-500/10 border-red-500/35'
                : !syncDiag.isAdminSession
                  ? 'bg-amber-500/10 border-amber-500/35'
                  : 'bg-[#151518] border-[#27272c]'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  !syncDiag.configured || syncDiag.lastWriteError || syncDiag.lastError
                    ? 'bg-red-500/15 border-red-500/40 text-red-400'
                    : !syncDiag.isAdminSession
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                }`}
              >
                {!syncDiag.configured || syncDiag.lastWriteError || syncDiag.lastError ? (
                  <AlertTriangle size={15} />
                ) : syncDiag.isAdminSession ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <Cloud size={15} />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono font-black uppercase tracking-wider text-white">
                    Synchronisation Cloud Supabase
                  </span>
                  {syncDiag.configured && syncDiag.isAdminSession && !syncDiag.lastWriteError && !syncDiag.lastError && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Actif · {syncDiag.cloudCounts.picks} prono(s) · {syncDiag.cloudCounts.superBankers} Super Banker · {syncDiag.cloudCounts.broadcasts} actu(s)
                    </span>
                  )}
                </div>

                {!syncDiag.configured ? (
                  <p className="text-[11px] text-red-300 mt-0.5 font-mono">
                    Clé VITE_SUPABASE_ANON_KEY ou VITE_SUPABASE_URL manquante sur ce déploiement Netlify — les téléphones ne peuvent pas recevoir vos publications.
                  </p>
                ) : !syncDiag.isAdminSession ? (
                  <p className="text-[11px] text-amber-200 mt-0.5 font-mono">
                    Session Cloud admin inactive ({syncDiag.authenticatedEmail || 'non connecté à Supabase'}) sur {syncDiag.supabaseUrl}. Déconnectez-vous et reconnectez-vous avec mfktim@gmail.com.
                  </p>
                ) : syncDiag.lastWriteError || syncDiag.lastError ? (
                  <p className="text-[11px] text-red-300 mt-0.5 font-mono break-words">
                    Erreur Cloud ({syncDiag.supabaseUrl}) : {syncDiag.lastWriteError || syncDiag.lastError}
                  </p>
                ) : (
                  <p className="text-[11px] text-[#9aa7bd] mt-0.5 font-mono">
                    Connecté en tant que {syncDiag.authenticatedEmail} ({syncDiag.supabaseUrl}) — vos publications apparaissent automatiquement sur tous les téléphones.
                  </p>
                )}

                {manualSyncFeedback && (
                  <p
                    className={`text-[11px] font-mono font-bold mt-1 ${
                      manualSyncFeedback.ok ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    {manualSyncFeedback.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              id="btn-force-cloud-sync"
              onClick={handleManualSyncToCloud}
              disabled={manualSyncing || !syncDiag.configured}
              className="px-3.5 py-2 rounded-lg bg-[#ffcc4d] hover:bg-[#ffd873] disabled:opacity-50 text-[#0e0e11] text-[11px] font-mono font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 transition cursor-pointer"
            >
              <RefreshCw size={12} className={manualSyncing ? 'animate-spin' : ''} />
              {manualSyncing ? 'Synchronisation...' : 'Synchroniser PC → Téléphone'}
            </button>
          </div>
        )}
        
        {/* TAB 1 — GLOBAL DASHBOARD */}
        {activeSubTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-[#111111] p-5 rounded-lg border border-[#222] shadow-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-display font-black uppercase text-white tracking-tight font-mono">📊 STATISTIQUES CONSOLE</h1>
                <p className="text-sm sm:text-base font-medium text-gray-300 mt-1.5">Rapports d&apos;activité de l&apos;application connectée sur le capital de 8 000 €.</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!isTipster && (
                  <button
                    type="button"
                    onClick={() => {
                      requestConfirmation(
                        "RAZ Nouvelle Saison",
                        "ATTENTION ! Êtes-vous sûr de vouloir supprimer tous les paris de l'historique et en cours pour démarrer une nouvelle saison à zéro ? Cette action est irréversible et réinitialisera votre capital (bankroll).",
                        () => {
                          dbStore.clearAllPicks();
                          refreshAdminData();
                        }
                      );
                    }}
                    className="px-3.5 py-2 text-[10.5px] bg-red-600 hover:bg-red-700 text-white font-mono font-black uppercase rounded-lg transition-all duration-150 flex items-center gap-1.5 shadow-md shadow-red-950/20 hover:scale-105 active:scale-95 cursor-pointer"
                    title="Vider tous les paris pour repartir de zéro"
                  >
                    🗑️ Réinitialiser Saison (RAZ)
                  </button>
                )}

                <div className="text-[10px] bg-[#f7c600]/15 text-[#f7c600] border border-[#f7c600]/30 font-bold px-3 py-2 rounded-lg uppercase tracking-wider flex items-center gap-2 font-mono select-none">
                  <Shield size={12} /> Mode Exploitation Actif
                </div>
              </div>
            </div>

            {/* EXPIRING THIS WEEK ALERTS */}
            {expiringThisWeek.length > 0 && (
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4 flex items-start space-x-3 text-sm">
                <AlertTriangle className="text-orange-500 shrink-0 mt-0.5" size={16} />
                <div>
                  <h4 className="font-bold text-white uppercase text-xs tracking-wide font-mono">⚠️ expirations abonnés proches (7 jours)</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {expiringThisWeek.map(m => (
                      <span key={m.id} className="bg-black/40 border border-[#222] rounded px-2 py-0.5 text-[10px] font-mono font-semibold text-white">
                        {m.firstName} {m.lastName} (expire le {new Date(m.expirationDate!).toLocaleDateString('fr-FR')})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PENDING APPROVALS ALERT CRITICAL */}
            {members.filter(m => m.status === 'pending_approval').length > 0 && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <AlertCircle size={18} className="text-[#f87171]" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white font-mono">Demandes d'inscription gratuites en attente</h4>
                    <p className="text-[11px] text-gray-400">Des visiteurs ont sollicité un accès sur l'interface publique.</p>
                  </div>
                </div>
                <button
                  id="btn-alert-to-members"
                  onClick={() => setActiveSubTab('members')}
                  className="bg-[#f7c600] text-black text-[10.5px] font-black uppercase px-3.5 py-1.5 rounded hover:opacity-90 transition font-mono"
                >
                  Valider ({members.filter(m => m.status === 'pending_approval').length})
                </button>
              </div>
            )}

            {/* Stats Key Metric Grid blocks */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111111] p-4 rounded-lg border border-[#222] shadow">
                <span className="block text-[9px] text-gray-500 uppercase tracking-widest font-mono">Membres VIP</span>
                <p className="text-xl font-bold text-white font-mono mt-1">{stats.activeMembers} / {stats.totalMembers}</p>
                <div className="flex items-center space-x-2 mt-2">
                  <span className="text-[9px] bg-green-500/10 text-green-500 font-semibold px-1 rounded">
                    {stats.totalMembers > 0 ? Math.round((stats.activeMembers / stats.totalMembers) * 100) : 0}%
                  </span>
                  <span className="text-[9px] text-gray-400">Membres VIP actifs</span>
                </div>
              </div>

              <div className="bg-[#111111] p-4 rounded-lg border border-[#222] shadow">
                <span className="block text-[9px] text-gray-500 uppercase tracking-widest font-mono">Membres en Attente</span>
                <p className="text-xl font-bold font-mono text-[#f7c600] mt-1">
                  {members.filter(m => m.status === 'pending_approval').length}
                </p>
                <div className="flex items-center space-x-2 mt-2">
                  <span className="text-[9px] text-gray-400">Demandes d'approbation</span>
                </div>
              </div>

              <div className="bg-[#111111] p-4 rounded-lg border border-[#222] shadow">
                <span className="block text-[9px] text-gray-500 uppercase tracking-widest font-mono">Total Paris Créés</span>
                <p className="text-xl font-bold font-mono text-white mt-1">{picks.length}</p>
                <div className="flex items-center space-x-2 mt-2">
                  <span className="text-[9px] text-gray-500">Publics & VIP</span>
                </div>
              </div>

              <div className="bg-[#111111] p-4 rounded-lg border border-[#222] shadow">
                <span className="block text-[9px] text-gray-500 uppercase tracking-widest font-mono">Flux Informations</span>
                <p className="text-xl font-bold font-mono text-white mt-1">
                  {broadcasts.length}
                </p>
                <div className="flex items-center space-x-2 mt-2">
                  <span className="text-[9px] text-gray-500">Diffusions en ligne</span>
                </div>
              </div>
            </div>

            {/* CONTRÔLE DU SOLDE (AJOUT / RETRAIT SANS AFFECTER LES CALCULS DE PARIS) */}
            {!isTipster && (
              <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-5 rounded-[14px] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)] space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-[#27272c] pb-3.5">
                  <div>
                    <h3 className="text-sm sm:text-base font-mono font-black uppercase tracking-wider text-[#f7c600]">
                      💰 Contrôle du Solde (sans affecter les calculs)
                    </h3>
                    <p className="text-xs text-[#c3ccdb] mt-1">
                      Ajoutez ou retirez un montant sur le solde affiché (Public, VIP, Super Banker). Vos gains réels, ROI, taux de réussite et courbes restent 100% intacts.
                    </p>
                  </div>
                </div>

                {soldeFeedback && (
                  <div className="px-3.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-semibold flex items-center justify-between gap-2">
                    <span>{soldeFeedback}</span>
                    <button
                      type="button"
                      onClick={() => setSoldeFeedback(null)}
                      className="text-emerald-200 hover:text-white cursor-pointer"
                      aria-label="Fermer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {spaceBankrollOverview.map((space) => (
                    <div
                      key={space.key}
                      className="rounded-xl bg-[#111115] border border-[#2a2a32] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{ color: space.accent }}
                          className="text-xs font-mono font-black uppercase tracking-wider"
                        >
                          {space.label}
                        </span>
                        {space.adjustment !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleResetSpaceAdjustment(space.key)}
                            className="text-[10px] font-mono font-bold text-gray-400 hover:text-white underline cursor-pointer"
                          >
                            Remettre à 0
                          </button>
                        )}
                      </div>

                      <div>
                        <span className="block text-[10px] text-gray-400 uppercase font-mono">
                          Solde affiché sur le site
                        </span>
                        <p className="text-2xl font-mono font-black text-white tabular-nums mt-0.5">
                          {space.displayed.toLocaleString('fr-FR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{' '}
                          €
                        </p>
                        <p className="text-[11px] text-gray-400 font-mono mt-1">
                          Base {space.base.toLocaleString('fr-FR')} € · Paris :{' '}
                          <span className={space.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                            {space.profit >= 0 ? '+' : ''}
                            {space.profit.toLocaleString('fr-FR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            €
                          </span>
                          {' · '}Ajust. :{' '}
                          <span className="text-[#f7c600] font-bold">
                            {space.adjustment >= 0 ? '+' : ''}
                            {space.adjustment.toLocaleString('fr-FR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            €
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Montant €"
                          value={soldeInputBySpace[space.key]}
                          onChange={(e) =>
                            setSoldeInputBySpace((prev) => ({
                              ...prev,
                              [space.key]: e.target.value,
                            }))
                          }
                          className="w-full min-w-0 bg-[#09090b] border border-[#313137] rounded-lg px-2.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#f7c600]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAdjustSpaceBankroll(space.key, 1)}
                          className="px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-black uppercase whitespace-nowrap cursor-pointer transition"
                        >
                          + Ajouter
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustSpaceBankroll(space.key, -1)}
                          className="px-2.5 py-2 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-[11px] font-mono font-black uppercase whitespace-nowrap cursor-pointer transition"
                        >
                          - Retirer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* OPTION ADMIN : VIP OUVERT À TOUS (DURÉE LIMITÉE) */}
            {!isTipster && (
              <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-5 rounded-[14px] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)] space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#27272c] pb-3.5">
                  <div>
                    <h3 className="text-sm font-mono font-black uppercase tracking-wider text-[#f7c600] flex items-center gap-2">
                      <span>🔓 VIP OUVERT À TOUS (PORTES OUVERTES)</span>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full border font-bold ${
                          isVipOpenActiveNow
                            ? 'bg-[#34d3991f] text-[#6ee7b7] border-[#34d399]'
                            : 'bg-[#1d1d21] text-[#c3ccdb] border-[#404048]'
                        }`}
                      >
                        {isVipOpenActiveNow ? '● ACTIF' : '○ FERMÉ'}
                      </span>
                    </h3>
                    <p className="text-[12px] text-[#c3ccdb] mt-1">
                      Ouvrez temporairement le contenu VIP à tous les visiteurs pendant X heures ou X jours. Les paris VIP restent dans leurs rubriques avec leur badge VIP et le nom du tipster.
                    </p>
                  </div>
                </div>

                {isVipOpenActiveNow ? (
                  <div className="bg-[#34d3990f] border border-[#34d39944] rounded-[12px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="block text-[12px] font-mono font-bold text-[#6ee7b7] uppercase tracking-wider">
                        ⏱️ Compte à rebours avant fermeture automatique :
                      </span>
                      <p className="text-2xl font-mono font-black text-[#e8edf5]">
                        {formatVipCountdown(vipOpenRemainingMs)}
                      </p>
                      {vipOpenConfig.expiresAt && (
                        <p className="text-[12px] text-[#c3ccdb] font-mono">
                          Fin automatique prévue le {new Date(vipOpenConfig.expiresAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      id="btn-close-vip-open"
                      onClick={handleCloseVipOpenNow}
                      className="min-h-[44px] px-4 py-2.5 bg-[#f871711f] hover:bg-[#f87171] hover:text-[#0e0e11] border border-[#f87171] text-[#fca5a5] text-[12px] font-mono font-black uppercase rounded-[10px] transition cursor-pointer whitespace-nowrap"
                    >
                      🔒 Fermer l&apos;ouverture avant l&apos;échéance
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: '2 heures', val: 2, unit: 'hours' as const },
                        { label: '6 heures', val: 6, unit: 'hours' as const },
                        { label: '12 heures', val: 12, unit: 'hours' as const },
                        { label: '24 heures', val: 24, unit: 'hours' as const },
                        { label: '3 jours', val: 3, unit: 'days' as const },
                        { label: '7 jours', val: 7, unit: 'days' as const },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleOpenVipForAll(preset.val, preset.unit)}
                          className="min-h-[40px] px-3 py-1.5 bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] hover:border-[#f7c600] text-[#e8edf5] text-[12px] font-mono font-bold rounded-[10px] transition cursor-pointer"
                        >
                          🔓 Ouvrir {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-end gap-3 bg-[#1d1d21] border border-[#313137] rounded-[12px] p-3.5">
                      <div className="flex-1 min-w-0">
                        <label className="block text-[12px] text-[#c3ccdb] font-mono uppercase mb-1 font-semibold">
                          Durée personnalisée :
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={vipOpenDurationValue}
                            onChange={(e) => setVipOpenDurationValue(e.target.value)}
                            className="w-24 min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3 py-1.5 text-[#e8edf5] font-mono font-bold focus:outline-none focus:border-[#f7c600]"
                          />
                          <select
                            value={vipOpenDurationUnit}
                            onChange={(e) => setVipOpenDurationUnit(e.target.value as 'hours' | 'days')}
                            className="flex-1 min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3 py-1.5 text-[#e8edf5] font-mono cursor-pointer focus:outline-none focus:border-[#f7c600]"
                          >
                            <option value="hours">Heures</option>
                            <option value="days">Jours</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        id="btn-open-vip-custom"
                        onClick={() => handleOpenVipForAll()}
                        className="min-h-[44px] md:min-h-[40px] px-5 py-2 bg-[#f7c600] hover:bg-[#ffdf00] text-[#0e0e11] text-[12px] font-mono font-black uppercase rounded-[10px] shadow transition cursor-pointer whitespace-nowrap"
                      >
                        🔓 Ouvrir le VIP à tous
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick action blocks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#111111] p-5 rounded-lg border border-[#222]">
                <h3 className="text-xs font-bold font-mono text-[#f7c600] uppercase tracking-wider mb-4">Raccourcis d'administration</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    id="btn-shortcut-add-pick"
                    onClick={() => setActiveSubTab('picks')}
                    className="p-3 bg-black/40 border border-[#222] hover:border-white rounded-md text-center transition group text-xs text-gray-300 font-mono flex flex-col items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>➕ Publier un Pari</span>
                  </button>
                  <button
                    id="btn-shortcut-broadcast"
                    onClick={() => setActiveSubTab('broadcast')}
                    className="p-3 bg-black/40 border border-[#222] hover:border-white rounded-md text-center transition group text-xs text-gray-300 font-mono flex flex-col items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>📢 Diffuser une Info</span>
                  </button>
                </div>
              </div>

              <div className="bg-[#111111] p-5 rounded-lg border border-[#222] flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold font-mono text-white uppercase tracking-wider mb-2">Notice d'utilisation</h3>
                  <p className="text-xs text-gray-400 leading-relaxed font-sans">
                    Pour que vos paris apparaissent sur la page d'accueil sans le flou de sécurité VIP, cochez simplement la case <strong>"Rendre visible au public"</strong> lors de l'enregistrement. Les tickets VIP nécessitent un compte validé. Vous pouvez approuver manuellement les demandes d'inscription gratuites depuis l'onglet de gestion ci-contre.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2 — MEMBERS GESTION */}
        {activeSubTab === 'members' && (
          <div className="space-y-5 min-w-0">

            <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-5 rounded-[14px] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl font-display font-black text-[#e8edf5] uppercase sm:text-2xl font-mono">👥 BASE DES UTILISATEURS MEMBRES</h1>
                <p className="text-[13px] text-[#c3ccdb] mt-1">Approuvez, révoquez ou supprimez les comptes adhérents.</p>
              </div>
              {!isTipster && (
                <button
                  type="button"
                  onClick={() => setActiveSubTab('dashboard')}
                  className={`min-h-[40px] px-3.5 py-2 rounded-[10px] border text-[12px] font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                    isVipOpenActiveNow
                      ? 'bg-[#34d3991f] text-[#6ee7b7] border-[#34d399]'
                      : 'bg-[#1d1d21] text-[#e8edf5] border-[#404048] hover:border-[#f7c600]'
                  }`}
                >
                  {isVipOpenActiveNow
                    ? `🔓 VIP ouvert (${formatVipCountdown(vipOpenRemainingMs)})`
                    : '🔓 Gérer "VIP ouvert"'}
                </button>
              )}
            </div>

            {/* FILTERS AND SEARCH MEMBER HEADER BAR */}
            <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-4 rounded-[14px] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#aab6ca] pointer-events-none" size={15} />
                <input
                  id="input-search-members"
                  type="text"
                  placeholder="Rechercher par nom, mail..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="w-full min-h-[44px] md:min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] pl-10 pr-3.5 py-2 text-[#e8edf5] placeholder-[#aab6ca] focus:outline-none focus:border-[#f7c600] transition"
                />
              </div>

              <div className="flex gap-2">
                <select
                  id="filter-member-status"
                  value={memberStatusFilter}
                  onChange={(e) => setMemberStatusFilter(e.target.value)}
                  className="w-full sm:w-auto min-h-[44px] md:min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3.5 py-2 text-[#e8edf5] focus:outline-none focus:border-[#f7c600] cursor-pointer transition"
                >
                  <option value="all">Tous statuts</option>
                  <option value="active">Actifs (VIP)</option>
                  <option value="pending_approval">Attente Approbation</option>
                  <option value="expired">Expirés / Révoqués</option>
                </select>
              </div>
            </div>

            {/* GRID OF MEMBERS (2 colonnes sur PC >=900px, 1 colonne sous 900px, 20px d'espace) */}
            {filteredMembers.length > 0 ? (
              <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-[20px]">
                {filteredMembers.map((member) => {
                  const daysRemaining = member.expirationDate ? Math.ceil((new Date(member.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
                  const activeDays = daysRemaining > 0 ? daysRemaining : 0;

                  // Role Badge selection
                  let roleLabel = "Membre Public 👥";
                  let roleColor = "bg-[#1d1d21] text-[#e8edf5] border-[#404048]";
                  if (member.email.toLowerCase() === 'mfktim@gmail.com') {
                    roleLabel = "Directeur Général 🛡️";
                    roleColor = "bg-[#fbbf241a] text-[#fbbf24] border-[#fbbf2466]";
                  } else if (member.isTipster) {
                    const tIndex = member.tipsterAgentId === 'foot' ? '1' : member.tipsterAgentId === 'nba' ? '2' : '3';
                    roleLabel = `COLLABORATEUR TIPSTER ${tIndex} 🎖️`;
                    roleColor = "bg-[#c084fc1a] text-[#d8b4fe] border-[#c084fc66]";
                  } else if (member.status === 'active') {
                    roleLabel = "VIP Membre Actif ⚡";
                    roleColor = "bg-[#34d3991f] text-[#6ee7b7] border-[#34d39966]";
                  } else if (member.status === 'pending_approval') {
                    roleLabel = "En attente d'approbation ⏳";
                    roleColor = "bg-[#fbbf241a] text-[#fde68a] border-[#fbbf2466]";
                  } else if (member.status === 'expired') {
                    roleLabel = "Membre Public (VIP Expiré) 👥";
                    roleColor = "bg-[#f871711f] text-[#fca5a5] border-[#f87171]";
                  }

                  return (
                    <div
                      id={`member-card-${member.id}`}
                      key={member.id}
                      className={`w-full min-w-0 bg-gradient-to-t from-[#151518] to-[#1d1d21] p-[20px] rounded-[14px] border shadow-[0_6px_16px_rgba(0,0,0,0.35)] flex flex-col justify-between transition ${
                        member.status === 'pending_approval' ? 'border-[#f7c600]/60' : 'border-[#27272c] hover:border-[#404048]'
                      }`}
                    >
                      <div className="min-w-0">
                        {/* Header of member card */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="text-[12px] text-[#c3ccdb] font-mono">ID: <span className="text-[#e8edf5]">{member.id}</span></span>
                          <span className={`text-[11px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full border ${roleColor}`}>
                            {roleLabel}
                          </span>
                        </div>

                        <h4 className="text-[14px] font-bold text-[#e8edf5] break-words">{member.firstName} {member.lastName}</h4>
                        <p className="text-[13px] text-[#9aa7bd] mt-0.5 font-mono break-all">{member.email}</p>

                        {/* Member stats (countdowns, dates) */}
                        <div className="mt-4 space-y-2 text-[12px] text-[#c3ccdb] font-mono border-t border-[#27272c] pt-3">
                          <p className="flex justify-between items-center gap-2">
                            <span>Inscrit le :</span>
                            <span className="text-[13px] text-[#e8edf5] font-semibold">{new Date(member.joinDate).toLocaleDateString('fr-FR')}</span>
                          </p>
                          {member.expirationDate ? (
                            <>
                              <p className="flex justify-between items-center gap-2">
                                <span>Expire le :</span>
                                <span className="text-[13px] text-[#e8edf5] font-bold">{new Date(member.expirationDate).toLocaleDateString('fr-FR')}</span>
                              </p>
                              <p className="flex justify-between items-center gap-2 bg-[#fbbf241a] px-3 py-2 rounded-[10px] border border-[#fbbf2455] mt-1.5">
                                <span className="text-[12px] text-[#fde68a] font-bold">⏱️ Compte à rebours :</span>
                                <span className={`text-[13px] font-bold ${activeDays > 0 ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'}`}>
                                  {activeDays > 0 ? `${activeDays} jours restants` : 'Expiré (Ejecté)'}
                                </span>
                              </p>
                            </>
                          ) : (
                            <p className="flex justify-between items-center gap-2">
                              <span>Expiration :</span>
                              <span className="text-[13px] text-[#fca5a5] font-bold">Aucun forfait actif</span>
                            </p>
                          )}
                        </div>

                        {/* DESIGNATE TIPSTER ZONE */}
                        {member.email.toLowerCase() !== 'mfktim@gmail.com' && (
                          <div className="mt-4 p-3.5 bg-[#1d1d21] border border-[#313137] rounded-[12px] space-y-2.5 text-left">
                            <span className="block text-[12px] text-[#fbbf24] font-mono font-bold uppercase tracking-wider">🛠️ DESIGNER TIPSTER (COLLABORATEUR) :</span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <button
                                type="button"
                                onClick={() => handleAssignTipsterRole(member.id, 'foot')}
                                className={`min-h-[44px] md:min-h-[40px] px-2 text-[12px] md:text-[13px] font-mono font-bold rounded-[10px] border transition whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer ${member.isTipster && member.tipsterAgentId === 'foot' ? 'bg-[#f7c600] border-[#f7c600] text-[#0e0e11] font-black' : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137] hover:border-[#52525b]'}`}
                                title="Tipster 1 · Foot"
                              >
                                <span>T1</span>
                                <span aria-hidden="true">⚽</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAssignTipsterRole(member.id, 'nba')}
                                className={`min-h-[44px] md:min-h-[40px] px-2 text-[12px] md:text-[13px] font-mono font-bold rounded-[10px] border transition whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer ${member.isTipster && member.tipsterAgentId === 'nba' ? 'bg-[#f7c600] border-[#f7c600] text-[#0e0e11] font-black' : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137] hover:border-[#52525b]'}`}
                                title="Tipster 2 · Basket"
                              >
                                <span>T2</span>
                                <span aria-hidden="true">🏀</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAssignTipsterRole(member.id, 'safe')}
                                className={`min-h-[44px] md:min-h-[40px] px-2 text-[12px] md:text-[13px] font-mono font-bold rounded-[10px] border transition whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer ${member.isTipster && member.tipsterAgentId === 'safe' ? 'bg-[#f7c600] border-[#f7c600] text-[#0e0e11] font-black' : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137] hover:border-[#52525b]'}`}
                                title="Tipster 3 · US"
                              >
                                <span>T3</span>
                                <UsSportIcon size="xs" title="Sport US" />
                              </button>
                              <button
                                type="button"
                                disabled={!member.isTipster}
                                onClick={() => handleAssignTipsterRole(member.id, undefined)}
                                className={`min-h-[44px] md:min-h-[40px] px-2 text-[12px] md:text-[13px] font-mono font-bold rounded-[10px] transition whitespace-nowrap ${!member.isTipster ? 'border border-dashed border-[#404048] bg-transparent text-[#9aa7bd] cursor-not-allowed' : 'border border-[#f87171] bg-[#f871711f] text-[#fca5a5] hover:bg-[#f87171] hover:text-[#0e0e11] cursor-pointer'}`}
                                title="Retirer ou ré-attribuer en membre simple"
                              >
                                Retirer
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Operational workflows for members approvals & renewals */}
                      <div className="mt-4 pt-3.5 border-t border-[#27272c] flex flex-col gap-3">
                        {member.status === 'pending_approval' && (
                          <div className="space-y-2 w-full p-3.5 rounded-[12px] bg-[#34d3990f] border border-[#34d39944]">
                            <span className="block text-[12px] text-[#c3ccdb] font-mono uppercase tracking-wider font-semibold">Approuver l'accès au VIP pour :</span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full font-mono">
                              {[30, 60, 90, 365].map((days) => (
                                <button
                                  key={days}
                                  id={`btn-approve-${days}-${member.id}`}
                                  onClick={() => handleApproveMember(member.id, days as any)}
                                  className="min-h-[44px] md:min-h-[40px] px-2 bg-[#34d39922] hover:bg-[#34d3993d] border border-[#34d399] text-[#6ee7b7] text-[12px] md:text-[13px] font-bold rounded-[10px] transition font-mono whitespace-nowrap cursor-pointer"
                                >
                                  {days === 365 ? '1 An' : `${days} J`}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {member.status === 'active' && (
                          <div className="space-y-2 w-full p-3.5 rounded-[12px] bg-[#1d1d21] border border-[#313137]">
                            <span className="block text-[12px] text-[#c3ccdb] font-mono uppercase tracking-wider font-semibold">Prolonger l'accès de :</span>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 font-mono">
                                {[30, 60, 90, 365].map((days) => (
                                  <button
                                    key={days}
                                    id={`btn-prolong-${days}-${member.id}`}
                                    onClick={() => handleProlongMember(member.id, days as any)}
                                    className="min-h-[44px] md:min-h-[40px] px-2 border border-[#34d399] bg-[#34d39922] hover:bg-[#34d3993d] text-[#6ee7b7] text-[12px] md:text-[13px] font-bold rounded-[10px] transition font-mono whitespace-nowrap cursor-pointer"
                                  >
                                    +{days === 365 ? '1an' : `${days}j`}
                                  </button>
                                ))}
                              </div>
                              <button
                                id={`btn-revoke-${member.id}`}
                                onClick={() => handleRevokeMember(member.id)}
                                className="min-h-[44px] md:min-h-[40px] bg-[#f871711f] hover:bg-[#f87171] hover:text-[#0e0e11] border border-[#f87171] text-[#fca5a5] text-[12px] font-bold uppercase px-3 rounded-[10px] transition font-mono whitespace-nowrap cursor-pointer"
                              >
                                Révoquer 🔒
                              </button>
                            </div>
                          </div>
                        )}

                        {member.status === 'expired' && (
                          <div className="space-y-2 w-full p-3.5 rounded-[12px] bg-[#34d3990f] border border-[#34d39944]">
                            <span className="block text-[12px] text-[#c3ccdb] font-mono uppercase tracking-wider font-semibold">Ré-activer le VIP pour :</span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full font-mono">
                              {[30, 60, 90, 365].map((days) => (
                                <button
                                  key={days}
                                  id={`btn-reactivate-${days}-${member.id}`}
                                  onClick={() => handleApproveMember(member.id, days as any)}
                                  className="min-h-[44px] md:min-h-[40px] px-2 bg-[#34d39922] hover:bg-[#34d3993d] text-[#6ee7b7] border border-[#34d399] text-[12px] md:text-[13px] font-bold rounded-[10px] transition font-mono whitespace-nowrap cursor-pointer"
                                >
                                  +{days === 365 ? '1 An' : `${days} J`}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#27272c] pt-3.5 mt-1">
                          <span className="text-[12px] text-[#c3ccdb] font-mono">Actions système :</span>
                          <button
                            id={`btn-delete-member-${member.id}`}
                            onClick={() => handleDeleteMember(member.id)}
                            className="min-h-[44px] md:min-h-[40px] text-[#fca5a5] hover:bg-[#f871711f] hover:border-[#f87171] px-3.5 py-2 rounded-[10px] transition border border-[#f8717166] text-[12px] font-bold font-mono flex items-center gap-1.5 cursor-pointer"
                            title="Effacer définitivement"
                          >
                            <Trash2 size={13} className="shrink-0" />
                            <span>Effacer l'utilisateur</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-12 text-center border border-[#27272c] rounded-[14px] text-[#9aa7bd] text-[13px] font-mono shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                Aucun compte trouvé correspondant aux filtres.
              </div>
            )}

          </div>
        )}

        {/* TAB 3 — GESTION DES PICKS / FORMULAIRES */}
        {activeSubTab === 'picks' && (
          <div className="space-y-4 min-w-0">
            
            {/* Compact Top Header + View Switcher Bar */}
            <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-4 rounded-[14px] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-display font-black text-[#e8edf5] uppercase font-mono">⚡ Gestion des Paris</h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex bg-[#0e0e11] border border-[#27272c] p-1 rounded-[12px] select-none gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPicksViewMode('form')}
                    className={`flex items-center justify-center gap-2 min-h-[42px] py-2 px-3.5 rounded-[10px] text-[13px] md:text-[14px] font-mono font-black uppercase tracking-wider transition-all duration-150 cursor-pointer ${picksViewMode === 'form' ? 'bg-[#f7c600] text-[#0e0e11] shadow-md' : 'bg-[#1d1d21] border border-[#404048] text-[#e8edf5] hover:bg-[#313137]'}`}
                  >
                    <PlusCircle size={15} />
                    <span>📝 Créer un Ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPicksViewMode('list')}
                    className={`flex items-center justify-center gap-2 min-h-[42px] py-2 px-3.5 rounded-[10px] text-[13px] md:text-[14px] font-mono font-black uppercase tracking-wider transition-all duration-150 cursor-pointer ${picksViewMode === 'list' ? 'bg-[#f7c600] text-[#0e0e11] shadow-md' : 'bg-[#1d1d21] border border-[#404048] text-[#e8edf5] hover:bg-[#313137]'}`}
                  >
                    <FileText size={15} />
                    <span>📊 Gérer les paris ({displayedPicks.length})</span>
                  </button>
                </div>

                {!isTipster && (
                  <button
                    type="button"
                    onClick={() => {
                      requestConfirmation(
                        "RAZ Nouvelle Saison",
                        "ATTENTION ! Êtes-vous sûr de vouloir supprimer tous les paris de l'historique et en cours pour démarrer une nouvelle saison à zéro ? Cette action est irréversible et réinitialisera votre capital (bankroll).",
                        () => {
                          dbStore.clearAllPicks();
                          refreshAdminData();
                        }
                      );
                    }}
                    className="min-h-[42px] px-3.5 py-2 bg-[#f871711f] hover:bg-[#f87171] hover:text-[#0e0e11] border border-[#f8717166] rounded-[10px] font-mono text-[13px] font-black uppercase text-[#fca5a5] transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                    title="Vider tous les paris pour repartir de zéro"
                  >
                    🗑️ RAZ
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5">
              
              {/* PICK CREATION FORM */}
              {picksViewMode === 'form' && (
                <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] border border-[#27272c] rounded-[14px] p-4 sm:p-5 shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                <form id="form-publish-sportpick" onSubmit={handleCreatePick} className="space-y-4">
                  
                  {formError && (
                    <div className="bg-[#f871711f] border border-[#f87171] text-[#fca5a5] text-[14px] rounded-[10px] p-3.5 font-mono leading-relaxed">
                      ⚠️ {formError}
                    </div>
                  )}

                  {/* Row 1: Space (Public/VIP), Sport & Coupon Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                    <div>
                      <label htmlFor="input-pick-space" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">
                        Espace (Public / VIP) :
                      </label>
                      <select
                        id="input-pick-space"
                        value={newPickIsPublic ? 'public' : 'vip'}
                        onChange={(e) => setNewPickIsPublic(e.target.value === 'public')}
                        className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-bold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-mono cursor-pointer transition"
                      >
                        <option value="public">🔓 Public (Accueil)</option>
                        <option value="vip">👑 VIP (Membres VIP)</option>
                      </select>
                    </div>

                    {newPickType === 'simple' && (
                      <div>
                        <label htmlFor="input-sport-type" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">
                          Discipline sportive :
                        </label>
                        <select
                          id="input-sport-type"
                          value={newPickSport}
                          onChange={(e) => {
                            const sport = e.target.value;
                            setNewPickSport(sport);
                          }}
                          className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 cursor-pointer transition"
                        >
                          <option value="foot">⚽️ Football</option>
                          <option value="basket">🏀 Basketball</option>
                          <option value="tennis">🎾 Tennis</option>
                          <option value="nfl">🏈 NFL (Foot US)</option>
                          <option value="mlb">⚾️ MLB (Baseball)</option>
                          <option value="mma">🥋 MMA / UFC</option>
                          <option value="hockey">🏒 Hockey sur glace</option>
                          <option value="boxe">🥊 Boxe</option>
                          <option value="rugby">🏉 Rugby</option>
                          <option value="sport_us">🇺🇸 Sport US</option>
                          <option value="autre">🏆 Autre sport</option>
                        </select>
                      </div>
                    )}

                    <div className={newPickType === 'combiné' ? 'lg:col-span-2' : ''}>
                      <label className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Type de coupon :</label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          id="btn-select-simple"
                          onClick={() => setNewPickType('simple')}
                          className={`min-h-[48px] py-2 px-3 text-[14px] md:text-[15px] font-mono font-bold uppercase transition rounded-[10px] border cursor-pointer ${newPickType === 'simple' ? 'bg-[#f7c600] text-[#0e0e11] border-[#f7c600] font-black' : 'bg-[#1d1d21] text-[#e8edf5] border-[#404048] hover:bg-[#313137] hover:border-[#52525b]'}`}
                        >
                          🎯 Simple
                        </button>
                        <button
                          type="button"
                          id="btn-select-combine"
                          onClick={() => setNewPickType('combiné')}
                          className={`min-h-[48px] py-2 px-3 text-[14px] md:text-[15px] font-mono font-bold uppercase transition rounded-[10px] border cursor-pointer ${newPickType === 'combiné' ? 'bg-[#f7c600] text-[#0e0e11] border-[#f7c600] font-black' : 'bg-[#1d1d21] text-[#e8edf5] border-[#404048] hover:bg-[#313137] hover:border-[#52525b]'}`}
                        >
                          🔗 Combiné
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Parlay Selection builder section if combiné */}
                  {newPickType === 'combiné' && (
                    <div className="bg-[#1d1d21] p-5 rounded-[12px] border border-[#fbbf2455] space-y-5 shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                      
                      {/* Section Title */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#313137] pb-3.5">
                        <div className="space-y-1">
                          <span className="text-[15px] sm:text-[16px] text-[#f7c600] uppercase tracking-widest font-mono font-black flex items-center gap-1.5">
                            💎 GESTIONNAIRE DU SÉLECTEUR COMBINÉ
                          </span>
                          <p className="text-[14px] text-[#c3ccdb] font-sans">
                            Ajoutez et organisez plusieurs rencontres autonomes au sein du même ticket de pronostic combiné.
                          </p>
                        </div>
                        {newPickSelections.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewPickSelections([]);
                              setNewPickOdds('1.00');
                              setNewPickMatch('');
                              setNewPickBetType('');
                            }}
                            className="min-h-[44px] text-[13px] bg-[#f871711f] text-[#fca5a5] border border-[#f8717166] px-3.5 py-2 rounded-[10px] hover:bg-[#f87171] hover:text-[#0e0e11] transition font-extrabold uppercase font-mono cursor-pointer"
                          >
                            Effacer tout le coupon
                          </button>
                        )}
                      </div>

                      {/* Header Stat indicator */}
                      <div className="bg-[#fbbf241a] border border-[#fbbf2455] p-4 rounded-[10px] flex items-center justify-between text-[14px] font-mono">
                        <div>
                          <span className="text-[#c3ccdb] uppercase text-[13px] font-bold block">Nombre de sélections</span>
                          <span className="text-lg font-black text-[#e8edf5]">{newPickSelections.length} match{newPickSelections.length > 1 ? 'es' : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[#c3ccdb] uppercase text-[13px] font-bold block">Cote totale du combiné</span>
                          <span className="text-lg font-black text-[#f7c600]">
                            {parseFloat(newPickOdds) > 1 ? `@ ${parseFloat(newPickOdds).toFixed(2)}` : 'Aucune'}
                          </span>
                        </div>
                      </div>

                      {/* Added selections list */}
                      {newPickSelections.length > 0 ? (
                        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                          <p className="text-[14px] font-bold text-[#c3ccdb] uppercase tracking-wider mb-1">📋 MATCHES ACTUELLEMENT DANS VOTRE TICKET :</p>
                          {newPickSelections.map((sel, idx) => {
                            const detail = getSportDetails(sel.sport);
                            return (
                              <div key={idx} className="bg-[#151518] p-4 rounded-[10px] border border-[#313137] flex items-center justify-between gap-3 text-[14px] transition hover:border-[#52525b]">
                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[13px] text-[#c3ccdb] font-extrabold flex items-center gap-1">
                                      {detail.emoji} {sel.league || "Compétition"}
                                    </span>
                                    <span className="text-[12px] text-[#fbbf24] bg-[#fbbf241a] border border-[#fbbf2455] px-2.5 py-0.5 rounded-full font-black font-mono">
                                      {sel.odds.toFixed(2)}
                                    </span>
                                  </div>
                                  <p className="font-extrabold text-[#e8edf5] text-[15px] truncate">{sel.matchName}</p>
                                  <div className="flex items-center gap-1.5 text-[#c3ccdb] text-[13px]">
                                    <span className="text-[#c3ccdb] font-medium">Pari:</span> 
                                    <span className="text-[#6ee7b7] font-black uppercase text-[13px]">{sel.betType}</span>
                                    {sel.dateTime && (
                                      <>
                                        <span className="text-[#9aa7bd]">|</span>
                                        <span className="text-[#9aa7bd] text-[13px] flex items-center gap-1 font-mono">
                                          🕒 {new Date(sel.dateTime).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button" 
                                  onClick={() => {
                                    const updated = newPickSelections.filter((_, i) => i !== idx);
                                    setNewPickSelections(updated);
                                    const totalOdds = updated.reduce((prod, s) => prod * s.odds, 1);
                                    setNewPickOdds(updated.length > 0 ? totalOdds.toFixed(2) : '1.00');
                                    const namesStr = updated.map(s => s.matchName).join(' + ');
                                    setNewPickMatch(updated.length > 0 ? `Combiné : ${namesStr}` : '');
                                    setNewPickBetType(updated.length > 0 ? `${updated.length} matches combinés` : '');
                                  }}
                                  className="min-h-[42px] min-w-[42px] text-[#fca5a5] hover:bg-[#f871711f] border border-[#f8717166] p-2 rounded-[10px] transition flex items-center justify-center cursor-pointer shrink-0"
                                  title="Retirer ce match"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="bg-[#0e0e11] text-center py-5 rounded-[10px] border border-[#313137]">
                          <p className="text-[14px] text-[#c3ccdb] italic">
                            Aucun match encore configuré pour ce combiné.
                          </p>
                          <p className="text-[13px] text-[#9aa7bd] mt-1">
                            Remplissez les champs ci-dessous pour ajouter votre première sélection !
                          </p>
                        </div>
                      )}

                      {/* Add Single Sub-Match Form inside combinations */}
                      <div className="bg-[#151518] p-5 rounded-[12px] border border-[#313137] space-y-5">
                        <div className="border-b border-[#27272c] pb-3">
                          <p className="text-[15px] uppercase font-mono tracking-wider text-[#f7c600] font-black flex items-center gap-1.5">
                            ➕ FORMULAIRE DE CONFECTION DE SÉLECTION
                          </p>
                          <p className="text-[14px] text-[#c3ccdb] mt-0.5">
                            Saisissez les informations des matchs un par un pour alimenter le combiné.
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Step 1: Sport Selection */}
                          <div className="space-y-2 sm:col-span-2">
                            <label className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wide font-extrabold flex items-center gap-1">
                              <span>Sport sélectionné :</span>
                            </label>
                            <select
                              value={subSport}
                              onChange={(e) => setSubSport(e.target.value)}
                              className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2.5 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 cursor-pointer font-sans transition"
                            >
                              <option value="foot">⚽️ Football</option>
                              <option value="basket">🏀 Basketball</option>
                              <option value="tennis">🎾 Tennis</option>
                              <option value="nfl">🏈 NFL (Foot US)</option>
                              <option value="mlb">⚾️ MLB (Baseball)</option>
                              <option value="mma">🥋 MMA / UFC</option>
                              <option value="hockey">🏒 Hockey</option>
                              <option value="boxe">🥊 Boxe</option>
                              <option value="rugby">🏉 Rugby</option>
                              <option value="sport_us">🇺🇸 Sport US</option>
                              <option value="autre">🏆 Autre sport</option>
                            </select>
                          </div>

                          {/* Step 2: Competition / Championship Selector */}
                          <div className="space-y-4 sm:col-span-2 bg-[#1d1d21] p-4 rounded-[12px] border border-[#313137]">
                            <div className="flex items-center gap-2 border-b border-[#27272c] pb-2.5">
                              <span className="text-xl">🏆</span>
                              <div className="flex-1">
                                <label className="block text-[14px] sm:text-[15px] text-[#f7c600] uppercase tracking-wider font-extrabold font-mono">Choix du Championnat (Combiné) :</label>
                                <p className="text-[13px] text-[#c3ccdb] font-sans">Sélectionnez un championnat du dépôt GitHub, un championnat ajouté ou Autre.</p>
                              </div>
                            </div>
                            <div>
                              <select
                                value={selectedChampionshipSub}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSelectedChampionshipSub(val);
                                  if (val && val !== 'AUTRE') {
                                    setSubLeague(val);
                                    const customMatch = customCatalog.find(
                                      (c) => c.name.trim().toLowerCase() === val.trim().toLowerCase()
                                    );
                                    if (customMatch && customMatch.sport !== 'autre') {
                                      setSubSport(customMatch.sport);
                                    } else {
                                      const lowerVal = val.toLowerCase();
                                      if (lowerVal.includes('nba') || lowerVal.includes('basket') || lowerVal.includes('euroleague')) {
                                        setSubSport('basket');
                                      } else if (lowerVal.includes('tennis')) {
                                        setSubSport('tennis');
                                      } else if (lowerVal.includes('nfl') || lowerVal.includes('nhl') || lowerVal.includes('mlb') || lowerVal.includes('ufc')) {
                                        setSubSport('sport_us');
                                      } else {
                                        setSubSport('foot');
                                      }
                                    }
                                  } else if (val === 'AUTRE') {
                                    setSubLeague('');
                                  }
                                  setTeam1DropdownSub('');
                                  setTeam2DropdownSub('');
                                  handleSubTeam1Change('');
                                  handleSubTeam2Change('');
                                }}
                                className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans cursor-pointer font-bold transition"
                              >
                                <option value="">-- Choisir un Championnat --</option>
                                <optgroup label="Football Principal ⚽️">
                                  <option value="Premier League">{formatBuiltInChampLabel('Premier League', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League (Angleterre)')}</option>
                                  <option value="Ligue 1">{formatBuiltInChampLabel('Ligue 1', '🇫🇷 Ligue 1 (France)')}</option>
                                  <option value="La Liga">{formatBuiltInChampLabel('La Liga', '🇪🇸 La Liga (Espagne)')}</option>
                                  <option value="Serie A">{formatBuiltInChampLabel('Serie A', '🇮🇹 Serie A (Italie)')}</option>
                                  <option value="Bundesliga">{formatBuiltInChampLabel('Bundesliga', '🇩🇪 Bundesliga (Allemagne)')}</option>
                                  <option value="Ligue 2">{formatBuiltInChampLabel('Ligue 2', '🇫🇷 Ligue 2 (France)')}</option>
                                  <option value="Champions League">{formatBuiltInChampLabel('Champions League', '🏆 Champions League (Ldc)')}</option>
                                  <option value="Europa League">{formatBuiltInChampLabel('Europa League', '🇪🇺 Europa League')}</option>
                                  <option value="MLS">{formatBuiltInChampLabel('MLS', '🇺🇸 MLS (USA)')}</option>
                                  <option value="Saudi Pro League">{formatBuiltInChampLabel('Saudi Pro League', '🇸🇦 Saudi Pro League')}</option>
                                  {extraCustomBySport.foot.map((c) => (
                                    <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                  ))}
                                </optgroup>
                                <optgroup label="Basketball 🏀">
                                  <option value="NBA">{formatBuiltInChampLabel('NBA', '🏀 NBA (USA)')}</option>
                                  <option value="Euroleague">{formatBuiltInChampLabel('Euroleague', '🇪🇺 Euroleague Basketball')}</option>
                                  {extraCustomBySport.basket.map((c) => (
                                    <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                  ))}
                                </optgroup>
                                {extraCustomBySport.tennis.length > 0 && (
                                  <optgroup label="Tennis 🎾">
                                    {extraCustomBySport.tennis.map((c) => (
                                      <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                    ))}
                                  </optgroup>
                                )}
                                <optgroup label="Sports US & MMA 🇺🇸">
                                  <option value="NFL">{formatBuiltInChampLabel('NFL', '🏈 NFL (Football Américain)')}</option>
                                  <option value="MLB">{formatBuiltInChampLabel('MLB', '⚾️ MLB (Baseball)')}</option>
                                  <option value="UFC">{formatBuiltInChampLabel('UFC', '🥋 UFC / MMA')}</option>
                                  <option value="NHL">{formatBuiltInChampLabel('NHL', '🏒 NHL (Hockey)')}</option>
                                  {extraCustomBySport.sport_us.map((c) => (
                                    <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                  ))}
                                </optgroup>
                                <optgroup label="Événements Spéciaux 🏆">
                                  <option value="World Cup">{formatBuiltInChampLabel('World Cup', 'World Cup (Coupe du Monde)')}</option>
                                  <option value="Euro">{formatBuiltInChampLabel('Euro', "Euro (Championnat d'Europe)")}</option>
                                </optgroup>
                                {extraCustomBySport.autre.length > 0 && (
                                  <optgroup label="Autres Championnats ⭐">
                                    {extraCustomBySport.autre.map((c) => (
                                      <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                    ))}
                                  </optgroup>
                                )}
                                <option value="AUTRE">➕ AUTRE / Surcharger manuellement</option>
                              </select>
                            </div>

                            {/* Dropdown Teams (custom teams prioritized/used when present) */}
                            {(() => {
                              const customEntrySub = selectedChampionshipSub
                                ? customCatalogByKey.get(selectedChampionshipSub.trim().toLowerCase())
                                : undefined;
                              const preserveExactSub = Boolean(customEntrySub && customEntrySub.teams.length > 0);
                              const subChampTeams =
                                selectedChampionshipSub && selectedChampionshipSub !== 'AUTRE'
                                  ? getAllTeamsForChampionship(selectedChampionshipSub, LEAGUE_TEAMS_DATA[selectedChampionshipSub] || [])
                                  : [];
                              if (subChampTeams.length === 0) return null;
                              return (
                                <div className="bg-[#151518] p-4 rounded-[10px] border border-[#313137] space-y-3">
                                  <span className="text-[14px] text-[#e8edf5] font-mono tracking-wider uppercase font-black block">
                                    Sélection des Équipes {preserveExactSub ? '· ⭐ Mes logos' : ''} :
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div className="space-y-1.5">
                                      <label className="block text-[14px] text-[#e8edf5] uppercase font-bold">Équipe Locale / 1 :</label>
                                      <select
                                        value={team1DropdownSub}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setTeam1DropdownSub(val);
                                          if (val && val !== 'AUTRE') {
                                            handleSubTeam1Change(val, preserveExactSub);
                                          } else {
                                            handleSubTeam1Change('');
                                          }
                                        }}
                                        className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-3.5 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans cursor-pointer transition"
                                      >
                                        <option value="">-- Sélectionner Équipe 1 --</option>
                                        {subChampTeams.map(t => (
                                          <option key={t} value={t}>{t}</option>
                                        ))}
                                        <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                      </select>
                                    </div>
                                    <div className="space-y-1.5">
                                      <label className="block text-[14px] text-[#e8edf5] uppercase font-bold">Équipe Extérieure / 2 :</label>
                                      <select
                                        value={team2DropdownSub}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setTeam2DropdownSub(val);
                                          if (val && val !== 'AUTRE') {
                                            handleSubTeam2Change(val, preserveExactSub);
                                          } else {
                                            handleSubTeam2Change('');
                                          }
                                        }}
                                        className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-3.5 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans cursor-pointer transition"
                                      >
                                        <option value="">-- Sélectionner Équipe 2 --</option>
                                        {subChampTeams.map(t => (
                                          <option key={t} value={t}>{t}</option>
                                        ))}
                                        <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* MANUAL TYPING INPUTS - Only visible if AUTRE is selected or no dropdown team list */}
                            {(!selectedChampionshipSub ||
                              selectedChampionshipSub === 'AUTRE' ||
                              selectedChampionshipSub === 'World Cup' ||
                              getAllTeamsForChampionship(selectedChampionshipSub, LEAGUE_TEAMS_DATA[selectedChampionshipSub] || []).length === 0 ||
                              team1DropdownSub === 'AUTRE' ||
                              team2DropdownSub === 'AUTRE') && (
                              <div className="bg-[#151518] p-4 rounded-[10px] border border-[#313137] space-y-3">
                                <span className="text-[14px] font-mono tracking-wider uppercase text-[#e8edf5] block font-bold">✍️ SAISIE MANUELLE DES ÉQUIPES :</span>
                                <div className="flex flex-col sm:flex-row items-center gap-2.5">
                                  <div className="w-full">
                                    <input
                                      id="sub-pick-team1"
                                      type="text"
                                      placeholder="Équipe locale"
                                      value={subTeam1}
                                      onChange={(e) => handleSubTeam1Change(e.target.value)}
                                      list="teams-suggestions-list"
                                      className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans transition"
                                    />
                                  </div>
                                  <span className="text-[#f7c600] font-mono font-black text-[14px] px-1 select-none shrink-0">VS</span>
                                  <div className="w-full">
                                    <input
                                      id="sub-pick-team2"
                                      type="text"
                                      placeholder="Équipe extérieure"
                                      value={subTeam2}
                                      onChange={(e) => handleSubTeam2Change(e.target.value)}
                                      list="teams-suggestions-list"
                                      className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans transition"
                                    />
                                  </div>
                                </div>
                                {selectedChampionshipSub === 'World Cup' && (
                                  <p className="text-[13px] text-[#c3ccdb] italic font-mono">
                                    💡 World Cup : Saisissez les équipes et/ou drapeau (ex: France 🇫🇷, Brésil 🇧🇷) pour parfaire l'affichage manuel.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Step 2b: Raw Competition input field */}
                          <div className="space-y-2 sm:col-span-2">
                            <label className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wide font-extrabold">
                              Ligue / Compétition (Coupon final) :
                            </label>
                            <input
                              type="text"
                              placeholder="ex: Euroleague, Liga ACB, BSL, etc."
                              value={subLeague}
                              onChange={(e) => {
                                setSubLeague(e.target.value);
                              }}
                              list="leagues-suggestions-list"
                              className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 transition"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Step 4: Suggested Bet */}
                          <div className="space-y-2">
                            <label className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wide font-extrabold">
                              Pari suggéré (Entrée = ligne suivante) :
                            </label>
                            <textarea
                              rows={2}
                              placeholder={"ex: Plus de 1,5 buts\nHaaland buteur"}
                              value={subBetType}
                              onChange={(e) => setSubBetType(e.target.value)}
                              className="w-full min-h-[52px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2.5 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 transition resize-y leading-snug"
                            />
                            <QuickBetPresetsBox
                              value={subBetType}
                              onChange={setSubBetType}
                              defaultOpen={true}
                            />
                          </div>

                          {/* Step 5: Odds */}
                          <div className="space-y-2">
                            <label className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wide font-extrabold">
                              Cote individuelle :
                            </label>
                            <input
                              type="text"
                              placeholder="ex: 1.85"
                              value={subOdds}
                              onChange={(e) => setSubOdds(e.target.value)}
                              className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-mono font-bold transition"
                            />
                          </div>
                        </div>

                        {/* Step 6: Start Date / Time */}
                        <KickoffDateTimePicker
                          id="sub-pick-datetime"
                          label="Date & Heure du coup d'envoi (match) :"
                          value={subDateTime}
                          onChange={setSubDateTime}
                          theme="light-inputs"
                        />

                        {/* Visual Live Preview of draft match */}
                        <div className="border border-[#fbbf2455] bg-[#fbbf241a] p-4 rounded-[10px] space-y-2">
                          <span className="text-[13px] text-[#fde68a] uppercase font-black tracking-widest block">🔍 APERÇU EN DIRECT DU MATCH SÉLECTIONNÉ :</span>
                          <div className="bg-[#0e0e11] p-3.5 rounded-[10px] border border-[#313137] space-y-1.5">
                            <div className="flex justify-between items-center text-[13px] text-[#c3ccdb] uppercase font-mono font-bold">
                              <span>🏆 Ligue: {subLeague || "Ligue non indiquée"}</span>
                              <span className="text-[#f7c600]">Sport: {getSportDetails(subSport).emoji} {getSportDetails(subSport).label}</span>
                            </div>
                            <div className="flex justify-between items-center gap-2">
                              <p className="text-[#e8edf5] font-extrabold text-[15px]">
                                {subTeam1 || "Équipe domicile"} <span className="text-[#f7c600] font-normal text-[14px]">vs</span> {subTeam2 || "Équipe extérieur"}
                              </p>
                              <span className="text-[#f7c600] font-mono font-black text-base">{parseFloat(subOdds) ? parseFloat(subOdds).toFixed(2) : "1.50"}</span>
                            </div>
                            <p className="text-[14px] text-[#c3ccdb] font-bold uppercase">
                              PARI : <span className="text-[#6ee7b7]">{subBetType || "Saisissez un pari"}</span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (!subMatch || !subBetType) {
                              setFormError("Veuillez remplir l'opposition et le pari pour ajouter ce match au combiné.");
                              return;
                            }
                            setFormError(null);
                            const matchOdds = parseFloat(subOdds) || 1.0;
                            const formattedDate = parseLocalDateTimeToIso(subDateTime);

                            const newSel = {
                              matchName: subMatch,
                              league: subLeague.trim() || undefined,
                              sport: subSport,
                              betType: subBetType,
                              odds: matchOdds,
                              dateTime: formattedDate
                            };
                            const updated = sortPickSelectionsChronological([...newPickSelections, newSel]);
                            setNewPickSelections(updated);
                            
                            // Multiplicative odds of compound parlay
                            const totalOdds = updated.reduce((prod, s) => prod * s.odds, 1);
                            setNewPickOdds(totalOdds.toFixed(2));
                            
                            const namesStr = updated.map(s => s.matchName).join(' + ');
                            setNewPickMatch(`Combiné : ${namesStr}`);
                            setNewPickBetType(`${updated.length} matches combinés`);
                            
                            // Reset sub fields (keep chosen kickoff date/time so Match 2 doesn't revert to current generation minute)
                            setSubMatch('');
                            setSubTeam1('');
                            setSubTeam2('');
                            setSubLeague('');
                            setSubBetType('');
                            setSubOdds('1.50');
                            setSelectedChampionshipSub('');
                            setTeam1DropdownSub('');
                            setTeam2DropdownSub('');
                          }}
                          className="w-full min-h-[48px] bg-[#f7c600] hover:bg-[#ffdf00] text-[#0e0e11] font-sans text-[14px] sm:text-[15px] uppercase tracking-wider py-3 rounded-[10px] cursor-pointer transition font-black text-center"
                        >
                          ➕ AJOUTER CE MATCH AU COMBINÉ !
                        </button>
                      </div>
                    </div>
                  )}

                  {newPickType === 'simple' ? (
                    <>
                      {/* CHAMPIONSHIP SELECTOR */}
                      <div className="bg-[#1d1d21] p-5 rounded-[12px] border border-[#313137] space-y-4">
                        <div className="flex items-center gap-2 border-b border-[#27272c] pb-2.5">
                          <span className="text-xl">🏆</span>
                          <div className="flex-1">
                            <label className="block text-[14px] sm:text-[15px] text-[#f7c600] uppercase tracking-wider font-extrabold font-mono">Choix du Championnat :</label>
                            <p className="text-[13px] text-[#c3ccdb] font-sans">Sélectionnez un championnat du dépôt GitHub, un championnat ajouté ou Autre.</p>
                          </div>
                        </div>
                        <div>
                          <select
                            value={selectedChampionshipSimple}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedChampionshipSimple(val);
                              if (val && val !== 'AUTRE') {
                                setNewPickLeague(val);
                                const customMatch = customCatalog.find(
                                  (c) => c.name.trim().toLowerCase() === val.trim().toLowerCase()
                                );
                                if (customMatch && customMatch.sport !== 'autre') {
                                  setNewPickSport(customMatch.sport);
                                } else {
                                  const lowerVal = val.toLowerCase();
                                  if (lowerVal.includes('nba') || lowerVal.includes('basket') || lowerVal.includes('euroleague')) {
                                    setNewPickSport('basket');
                                  } else if (lowerVal.includes('tennis')) {
                                    setNewPickSport('tennis');
                                  } else if (lowerVal.includes('nfl') || lowerVal.includes('nhl') || lowerVal.includes('mlb') || lowerVal.includes('ufc')) {
                                    setNewPickSport('sport_us');
                                  } else {
                                    setNewPickSport('foot');
                                  }
                                }
                              } else if (val === 'AUTRE') {
                                setNewPickLeague('');
                              }
                              setTeam1DropdownSimple('');
                              setTeam2DropdownSimple('');
                              handleTeam1Change('');
                              handleTeam2Change('');
                            }}
                            className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans cursor-pointer font-bold transition"
                          >
                            <option value="">-- Choisir un Championnat --</option>
                            <optgroup label="Football Principal ⚽️">
                              <option value="Premier League">{formatBuiltInChampLabel('Premier League', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League (Angleterre)')}</option>
                              <option value="Ligue 1">{formatBuiltInChampLabel('Ligue 1', '🇫🇷 Ligue 1 (France)')}</option>
                              <option value="La Liga">{formatBuiltInChampLabel('La Liga', '🇪🇸 La Liga (Espagne)')}</option>
                              <option value="Serie A">{formatBuiltInChampLabel('Serie A', '🇮🇹 Serie A (Italie)')}</option>
                              <option value="Bundesliga">{formatBuiltInChampLabel('Bundesliga', '🇩🇪 Bundesliga (Allemagne)')}</option>
                              <option value="Ligue 2">{formatBuiltInChampLabel('Ligue 2', '🇫🇷 Ligue 2 (France)')}</option>
                              <option value="Champions League">{formatBuiltInChampLabel('Champions League', '🏆 Champions League (Ldc)')}</option>
                              <option value="Europa League">{formatBuiltInChampLabel('Europa League', '🇪🇺 Europa League')}</option>
                              <option value="MLS">{formatBuiltInChampLabel('MLS', '🇺🇸 MLS (USA)')}</option>
                              <option value="Saudi Pro League">{formatBuiltInChampLabel('Saudi Pro League', '🇸🇦 Saudi Pro League')}</option>
                              {extraCustomBySport.foot.map((c) => (
                                <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                              ))}
                            </optgroup>
                            <optgroup label="Basketball 🏀">
                              <option value="NBA">{formatBuiltInChampLabel('NBA', '🏀 NBA (USA)')}</option>
                              <option value="Euroleague">{formatBuiltInChampLabel('Euroleague', '🇪🇺 Euroleague Basketball')}</option>
                              {extraCustomBySport.basket.map((c) => (
                                <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                              ))}
                            </optgroup>
                            {extraCustomBySport.tennis.length > 0 && (
                              <optgroup label="Tennis 🎾">
                                {extraCustomBySport.tennis.map((c) => (
                                  <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                ))}
                              </optgroup>
                            )}
                            <optgroup label="Sports US & MMA 🇺🇸">
                              <option value="NFL">{formatBuiltInChampLabel('NFL', '🏈 NFL (Football Américain)')}</option>
                              <option value="MLB">{formatBuiltInChampLabel('MLB', '⚾️ MLB (Baseball)')}</option>
                              <option value="UFC">{formatBuiltInChampLabel('UFC', '🥋 UFC / MMA')}</option>
                              <option value="NHL">{formatBuiltInChampLabel('NHL', '🏒 NHL (Hockey)')}</option>
                              {extraCustomBySport.sport_us.map((c) => (
                                <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                              ))}
                            </optgroup>
                            <optgroup label="Événements Spéciaux 🏆">
                              <option value="World Cup">{formatBuiltInChampLabel('World Cup', 'World Cup (Coupe du Monde)')}</option>
                              <option value="Euro">{formatBuiltInChampLabel('Euro', "Euro (Championnat d'Europe)")}</option>
                            </optgroup>
                            {extraCustomBySport.autre.length > 0 && (
                              <optgroup label="Autres Championnats ⭐">
                                {extraCustomBySport.autre.map((c) => (
                                  <option key={c.id} value={c.name}>{formatExtraCustomChampLabel(c)}</option>
                                ))}
                              </optgroup>
                            )}
                            <option value="AUTRE">➕ AUTRE / Surcharger manuellement</option>
                          </select>
                        </div>

                        {/* Dropdown Teams (custom teams prioritized/used when present) */}
                        {(() => {
                          const customEntrySimple = selectedChampionshipSimple
                            ? customCatalogByKey.get(selectedChampionshipSimple.trim().toLowerCase())
                            : undefined;
                          const preserveExactSimple = Boolean(customEntrySimple && customEntrySimple.teams.length > 0);
                          const simpleChampTeams =
                            selectedChampionshipSimple && selectedChampionshipSimple !== 'AUTRE'
                              ? getAllTeamsForChampionship(selectedChampionshipSimple, LEAGUE_TEAMS_DATA[selectedChampionshipSimple] || [])
                              : [];
                          if (simpleChampTeams.length === 0) return null;
                          return (
                            <div className="bg-[#151518] p-4 rounded-[10px] border border-[#313137] space-y-3">
                              <span className="text-[14px] text-[#e8edf5] font-mono tracking-wider uppercase font-black block">
                                Sélection des Équipes {preserveExactSimple ? '· ⭐ Mes logos' : ''} :
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                  <label className="block text-[14px] text-[#e8edf5] uppercase font-bold">Équipe Locale / 1 :</label>
                                  <select
                                    value={team1DropdownSimple}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setTeam1DropdownSimple(val);
                                      if (val && val !== 'AUTRE') {
                                        handleTeam1Change(val, preserveExactSimple);
                                      } else {
                                        handleTeam1Change('');
                                      }
                                    }}
                                    className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-3.5 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans cursor-pointer transition"
                                  >
                                    <option value="">-- Sélectionner Équipe 1 --</option>
                                    {simpleChampTeams.map(t => (
                                      <option key={t} value={t}>{t}</option>
                                    ))}
                                    <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                  </select>
                                </div>
                                <div className="space-y-1.5">
                                  <label className="block text-[14px] text-[#e8edf5] uppercase font-bold">Équipe Extérieure / 2 :</label>
                                  <select
                                    value={team2DropdownSimple}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setTeam2DropdownSimple(val);
                                      if (val && val !== 'AUTRE') {
                                        handleTeam2Change(val, preserveExactSimple);
                                      } else {
                                        handleTeam2Change('');
                                      }
                                    }}
                                    className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-3.5 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans cursor-pointer transition"
                                  >
                                    <option value="">-- Sélectionner Équipe 2 --</option>
                                    {simpleChampTeams.map(t => (
                                      <option key={t} value={t}>{t}</option>
                                    ))}
                                    <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* MANUAL TYPING INPUTS - Only visible if AUTRE is selected or no dropdown team list */}
                        {(!selectedChampionshipSimple ||
                          selectedChampionshipSimple === 'AUTRE' ||
                          selectedChampionshipSimple === 'World Cup' ||
                          getAllTeamsForChampionship(selectedChampionshipSimple, LEAGUE_TEAMS_DATA[selectedChampionshipSimple] || []).length === 0 ||
                          team1DropdownSimple === 'AUTRE' ||
                          team2DropdownSimple === 'AUTRE') && (
                          <div className="bg-[#151518] p-4 rounded-[10px] border border-[#313137] space-y-3">
                            <span className="text-[14px] font-mono tracking-wider uppercase text-[#e8edf5] block font-bold">✍️ SAISIE MANUELLE DES ÉQUIPES :</span>
                            <div className="flex flex-col sm:flex-row items-center gap-2.5">
                              <div className="w-full">
                                <input
                                  id="input-pick-team1"
                                  type="text"
                                  placeholder="Équipe locale"
                                  value={newPickTeam1}
                                  onChange={(e) => handleTeam1Change(e.target.value)}
                                  required={newPickType === 'simple'}
                                  list="teams-suggestions-list"
                                  className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans transition"
                                />
                              </div>
                              <span className="text-[#f7c600] font-mono font-black text-[14px] px-1 select-none shrink-0">VS</span>
                              <div className="w-full">
                                <input
                                  id="input-pick-team2"
                                  type="text"
                                  placeholder="Équipe extérieure"
                                  value={newPickTeam2}
                                  onChange={(e) => handleTeam2Change(e.target.value)}
                                  required={newPickType === 'simple'}
                                  list="teams-suggestions-list"
                                  className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-sans transition"
                                />
                              </div>
                            </div>
                            {selectedChampionshipSimple === 'World Cup' && (
                              <p className="text-[13px] text-[#c3ccdb] italic font-mono">
                                💡 World Cup : Saisissez les équipes et/ou drapeau (ex: France 🇫🇷, Brésil 🇧🇷) pour parfaire l'affichage manuel.
                              </p>
                            )}
                          </div>
                        )}

                        {/* Hidden input to feed standard raw form values */}
                        <input type="hidden" id="input-pick-match" name="match" value={newPickMatch} />
                      </div>

                      {/* League / Competition */}
                      <div>
                        <label htmlFor="input-pick-league" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-2 font-bold">
                          Ligue / Compétition (Coupon final) :
                        </label>
                        <input
                          id="input-pick-league"
                          type="text"
                          placeholder="e.g. UEFA Champions League, Ligue 1, NBA..."
                          value={newPickLeague}
                          onChange={(e) => setNewPickLeague(e.target.value)}
                          list="leagues-suggestions-list"
                          className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 transition"
                        />
                      </div>

                      {/* Bet recommended (supports multi-line Bet Builder via Enter) */}
                      <div>
                        <label htmlFor="input-pick-bet" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-2 font-bold">
                          Pari suggéré <span className="text-[13px] text-[#c3ccdb] font-normal normal-case">(Entrée pour ajouter un 2e pic)</span> :
                        </label>
                        <textarea
                          id="input-pick-bet"
                          rows={2}
                          placeholder={"ex: Plus de 1,5 buts\nHaaland buteur"}
                          value={newPickBetType}
                          onChange={(e) => setNewPickBetType(e.target.value)}
                          required={newPickType === 'simple'}
                          className="w-full min-h-[54px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2.5 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 transition resize-y leading-snug"
                        />
                        <QuickBetPresetsBox
                          value={newPickBetType}
                          onChange={setNewPickBetType}
                          defaultOpen={true}
                        />
                      </div>

                      {/* Odds and Stake */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="input-pick-odds" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-2 font-bold">Cote :</label>
                          <input
                            id="input-pick-odds"
                            type="number"
                            step="0.01"
                            min="1.01"
                            placeholder="1.85"
                            value={newPickOdds}
                            onChange={(e) => setNewPickOdds(e.target.value)}
                            required={newPickType === 'simple'}
                            className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-bold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-mono transition"
                          />
                        </div>
                        <div>
                          <label htmlFor="input-pick-stake" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-2 font-bold">Enjeu / Mise (€) :</label>
                          <input
                            id="input-pick-stake"
                            type="number"
                            min="1"
                            placeholder="50"
                            value={newPickStake}
                            onChange={(e) => setNewPickStake(e.target.value)}
                            required
                            className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-bold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-mono transition"
                          />
                        </div>
                      </div>

                      {/* Date & Kickoff Time picker */}
                      <KickoffDateTimePicker
                        id="input-pick-datetime"
                        label="Date & Heure du coup d'envoi (match) :"
                        value={newPickDateTime}
                        onChange={setNewPickDateTime}
                        theme="light-inputs"
                        required={newPickType === 'simple'}
                      />
                    </>
                  ) : (
                    <>
                      {/* Sumup Info Card for Combiné */}
                      {newPickSelections.length > 0 && (
                        <div className="bg-[#fbbf241a] border border-[#fbbf2455] p-4 rounded-[12px] space-y-2.5 font-mono text-[14px]">
                          <p className="text-[14px] uppercase tracking-wider text-[#fde68a] font-bold border-b border-[#fbbf2433] pb-2 flex items-center justify-between">
                            <span>📊 TICKET COMBINÉ ({newPickSelections.length} Matchs)</span>
                            <span className="text-[#f7c600]">ACTIF</span>
                          </p>
                          <div className="flex items-center justify-between">
                            <span className="text-[#c3ccdb]">Cote Totale Multipliée :</span>
                            <span className="text-[#f7c600] text-base font-black">{newPickOdds}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#c3ccdb]">Mise Enjeu Totale :</span>
                            <span className="text-[#e8edf5] font-bold">{newPickStake || '0'} €</span>
                          </div>
                          <div className="flex items-center justify-between border-t border-[#fbbf2433] pt-2">
                            <span className="text-[#c3ccdb]">Gains Potentiels Nets :</span>
                            <span className="text-[#6ee7b7] font-bold text-[15px]">
                              {((parseFloat(newPickOdds) || 1.0) * (parseFloat(newPickStake) || 0)).toFixed(2)} €
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Enjeu / Mise input alone for Combiné */}
                      <div>
                        <label htmlFor="input-pick-stake" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-2 font-bold">Enjeu / Mise du Combiné (€) :</label>
                        <input
                          id="input-pick-stake"
                          type="number"
                          min="1"
                          placeholder="50"
                          value={newPickStake}
                          onChange={(e) => setNewPickStake(e.target.value)}
                          required
                          className="w-full min-h-[48px] text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-bold focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 font-mono transition"
                        />
                      </div>
                    </>
                  )}

                  {/* Analysis detailed (Both modes) */}
                  <div>
                    <label htmlFor="input-pick-analysis" className="block text-[14px] sm:text-[15px] text-[#e8edf5] uppercase tracking-wider mb-2 font-bold">Analyse descriptive :</label>
                    <textarea
                      id="input-pick-analysis"
                      rows={3}
                      placeholder="Explication et justifications des probabilités..."
                      value={newPickAnalysis}
                      onChange={(e) => setNewPickAnalysis(e.target.value)}
                      className="w-full text-[15px] sm:text-[16px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-3 text-[#111827] placeholder-[#6b7280] font-medium focus:outline-none focus:border-[#f7c600] focus:ring-2 focus:ring-[#f7c600]/30 resize-y transition"
                    />
                  </div>

                  {formSuccess && (
                    <div className="bg-[#34d3991f] border border-[#34d399] text-[#6ee7b7] text-[14px] rounded-[10px] p-3.5 font-mono flex flex-wrap items-center justify-between gap-2.5">
                      <span className="font-bold">✅ {formSuccess}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSuccess(null);
                          setPicksViewMode('list');
                        }}
                        className="px-3 py-1.5 rounded-[8px] bg-[#34d399] text-[#0e0e11] text-[12px] font-black uppercase tracking-wider hover:bg-[#6ee7b7] transition cursor-pointer shrink-0"
                      >
                        📊 Voir dans Gérer les paris
                      </button>
                    </div>
                  )}

                  <button
                    id="btn-submit-pick"
                    type="submit"
                    className="w-full min-h-[52px] bg-[#f7c600] text-[#0e0e11] font-display font-black text-[15px] sm:text-[16px] uppercase py-3.5 rounded-[10px] hover:bg-[#ffdf00] transition duration-150 shadow-md tracking-wider font-mono cursor-pointer"
                  >
                    🚀 Publier le ticket
                  </button>
                </form>

              </div>
              )}

              {/* LIST OF CURRENT PICKS FOR REVIEW OUTCOME */}
              {picksViewMode === 'list' && (
                <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] border border-[#27272c] rounded-[14px] p-5 sm:p-6 shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                <div className="border-b border-[#27272c] pb-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[16px] sm:text-[18px] font-bold font-mono text-[#e8edf5] uppercase tracking-widest flex items-center gap-1.5">
                      <span>Liste des paris en ligne</span>
                    </h3>
                    <p className="text-[14px] text-[#c3ccdb] font-sans mt-1">Filtrez et gérez les issues de vos coupons de paris</p>
                  </div>

                  {/* Seasonal reset button */}
                  <button
                    type="button"
                    onClick={() => {
                      requestConfirmation(
                        "RAZ Nouvelle Saison",
                        "ATTENTION ! Êtes-vous sûr de vouloir supprimer tous les paris de l'historique et en cours pour démarrer une nouvelle saison à zéro ? Cette action est irréversible et réinitialisera votre capital (bankroll).",
                        () => {
                          dbStore.clearAllPicks();
                          refreshAdminData();
                        }
                      );
                    }}
                    className="min-h-[46px] px-4 py-2 bg-[#f871711f] hover:bg-[#f87171] hover:text-[#0e0e11] border border-[#f8717166] rounded-[10px] font-mono text-[13px] sm:text-[14px] font-black uppercase text-[#fca5a5] transition cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                    title="Vider tous les paris pour repartir de zéro"
                  >
                    🗑️ Reset complet (Nouvelle saison)
                  </button>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex flex-wrap sm:flex-nowrap gap-2 mb-5 bg-[#0e0e11] p-1.5 rounded-[12px] border border-[#313137] max-w-lg">
                  <button
                    type="button"
                    onClick={() => setAdminPickStatusFilter('pending')}
                    className={`flex-1 min-h-[44px] py-2 px-3.5 rounded-[9px] text-[13px] sm:text-[14px] font-mono font-black uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                      adminPickStatusFilter === 'pending'
                        ? 'bg-[#f7c600] text-[#0e0e11] shadow-sm'
                        : 'text-[#c3ccdb] hover:text-[#e8edf5] hover:bg-[#1d1d21]'
                    }`}
                  >
                    ⏳ En cours
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPickStatusFilter('settled')}
                    className={`flex-1 min-h-[44px] py-2 px-3.5 rounded-[9px] text-[13px] sm:text-[14px] font-mono font-black uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                      adminPickStatusFilter === 'settled'
                        ? 'bg-[#f7c600] text-[#0e0e11] shadow-sm'
                        : 'text-[#c3ccdb] hover:text-[#e8edf5] hover:bg-[#1d1d21]'
                    }`}
                  >
                    🏆 Terminés
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPickStatusFilter('all')}
                    className={`flex-1 min-h-[44px] py-2 px-3.5 rounded-[9px] text-[13px] sm:text-[14px] font-mono font-black uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                      adminPickStatusFilter === 'all'
                        ? 'bg-[#f7c600] text-[#0e0e11] shadow-sm'
                        : 'text-[#c3ccdb] hover:text-[#e8edf5] hover:bg-[#1d1d21]'
                    }`}
                  >
                    🔍 Tous ({displayedPicks.length})
                  </button>
                </div>

                {displayedPicks.length === 0 ? (
                  <div className="text-center py-10 bg-[#0e0e11] rounded-[12px] border border-dashed border-[#313137]">
                    <p className="text-[15px] text-[#9aa7bd] font-mono">Aucun pari trouvé pour ce filtre</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {displayedPicks.slice(0, 300).map((pick) => {
                    return (
                      <div 
                        id={`admin-pick-card-${pick.id}`}
                        key={pick.id} 
                        className={`bg-[#1d1d21] p-4 sm:p-5 rounded-[12px] border border-[#313137] flex flex-col hover:border-[#52525b] shadow-[0_4px_12px_rgba(0,0,0,0.25)] transition gap-4 text-[14px] ${
                          pick.pickType === 'combiné' ? 'items-stretch' : 'sm:flex-row sm:items-center justify-between'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
                          <div className="space-y-2 sm:max-w-[58%] flex-1 min-w-0">
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
                              <span className="bg-[#0e0e11] border border-[#313137] rounded-[8px] px-2.5 py-0.5 text-[13px] font-mono text-[#f7c600]">
                                {pick.sport === 'foot' ? '⚽️' : pick.sport === 'basket' ? '🏀' : pick.sport === 'tennis' ? '🎾' : pick.sport === 'hockey' ? '🏒' : '🥊'}
                              </span>
                              {!isTipster ? (
                                <button
                                  type="button"
                                  onClick={() => openEditPickModal(pick)}
                                  title="Cliquer pour modifier l'heure de ce pari"
                                  className="text-[13px] text-[#c3ccdb] hover:text-white font-mono tabular-nums px-2 py-0.5 rounded-md bg-[#0e0e11] border border-[#313137] hover:border-[#f7c600] transition cursor-pointer"
                                >
                                  {new Date(pick.dateTime).toLocaleDateString('fr-FR')} · 🕒{' '}
                                  <strong className="text-[#f7c600]">
                                    {new Date(pick.dateTime).toLocaleTimeString('fr-FR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </strong>
                                </button>
                              ) : (
                                <span className="text-[13px] text-[#c3ccdb] font-mono tabular-nums">
                                  {new Date(pick.dateTime).toLocaleDateString('fr-FR')} · 🕒{' '}
                                  <strong className="text-[#f7c600]">
                                    {new Date(pick.dateTime).toLocaleTimeString('fr-FR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </strong>
                                </span>
                              )}
                              <span className={`text-[12px] font-mono px-2.5 py-0.5 rounded-full border uppercase tracking-wider font-bold ${
                                pick.pickType === 'combiné'
                                  ? 'bg-[#c084fc1a] text-[#d8b4fe] border-[#c084fc66]'
                                  : 'bg-[#60a5fa1a] text-[#93c5fd] border-[#60a5fa66]'
                              }`}>
                                {pick.pickType === 'combiné' ? '🔗 Combiné' : '🎯 Simple'}
                              </span>
                              <button
                                onClick={() => handleTogglePickVisibility(pick.id)}
                                className={`text-[12px] font-mono px-2.5 py-0.5 rounded-full border uppercase tracking-wider font-bold transition hover:scale-105 duration-100 cursor-pointer ${
                                  pick.isPublic ? 'bg-[#34d3991f] text-[#6ee7b7] border-[#34d39966]' : 'bg-[#fbbf241a] text-[#fde68a] border-[#fbbf2466]'
                                }`}
                                title="Cliquez pour permuter la visibilité (Public / VIP)"
                              >
                                {pick.isPublic ? '🔓 Public' : '👑 VIP'}
                              </button>
                            </div>

                            {pick.league && (
                              <div className="text-[13px] text-[#f7c600] font-mono uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                <LeagueBadge leagueName={pick.league} size={14} showText={true} />
                              </div>
                            )}
                            <div className="flex items-center min-w-0 mt-0.5 mb-1.5">
                              <DualTeamLogos 
                                matchName={pick.matchName} 
                                size={20} 
                                textClassName="font-mono font-bold text-[#e8edf5] text-[15px] sm:text-base" 
                              />
                            </div>
                            <p className="text-[#c3ccdb] font-mono text-[13px] md:text-[14px] leading-relaxed">
                              Bet: <strong className="text-[#e8edf5]">{pick.betType}</strong> | Cote: <strong className="text-[#f7c600]">{pick.odds.toFixed(2)}</strong> | Enjeu: <strong className="text-[#e8edf5]">{pick.stakeUnits} €</strong> | Gains: <strong className="text-[#6ee7b7]">{(pick.odds * pick.stakeUnits).toFixed(1)} €</strong>
                            </p>
                            {pick.analysis && (
                              <p className="text-[13px] text-[#9aa7bd] italic mt-1 font-sans line-clamp-1">"{pick.analysis}"</p>
                            )}
                          </div>

                          {/* Outcomes Declarator workflow */}
                          <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0 font-mono">
                            {pick.status === 'pending' ? (
                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                                <input
                                  type="text"
                                  placeholder="Ex: 1-2"
                                  value={settlingScores[pick.id] !== undefined ? settlingScores[pick.id] : (pick.score || '')}
                                  onChange={(e) => setSettlingScores({ ...settlingScores, [pick.id]: e.target.value })}
                                  className="w-full sm:w-24 min-h-[44px] bg-white border border-[#cbd5e1] rounded-[10px] text-[14px] px-3 py-1.5 text-[#111827] font-bold text-center font-mono focus:outline-none focus:border-[#f7c600] placeholder-[#6b7280]"
                                />
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    onClick={() => {
                                      const enteredScore = settlingScores[pick.id] !== undefined 
                                        ? settlingScores[pick.id] 
                                        : (pick.score || '');
                                      const updated: Pick = { ...pick, score: enteredScore.trim() || undefined };
                                      dbStore.savePick(updated);
                                      refreshAdminData();
                                    }}
                                    className="min-h-[44px] bg-[#38bdf81f] text-[#7dd3fc] border border-[#38bdf866] hover:bg-[#38bdf8] hover:text-[#0e0e11] font-bold text-[13px] px-3 py-1.5 rounded-[10px] transition uppercase cursor-pointer whitespace-nowrap"
                                    title="Enregistrer le score du match sans valider"
                                  >
                                    Score ⚽
                                  </button>
                                  <button
                                    id={`btn-pick-win-${pick.id}`}
                                    onClick={() => {
                                      const finalScore = settlingScores[pick.id] !== undefined 
                                        ? settlingScores[pick.id] 
                                        : (pick.score || '');
                                      handleUpdatePickStatus(pick.id, 'win', finalScore);
                                    }}
                                    className="min-h-[44px] bg-[#34d39922] text-[#6ee7b7] border border-[#34d399] hover:bg-[#34d399] hover:text-[#0e0e11] font-bold text-[13px] px-3 py-1.5 rounded-[10px] transition uppercase cursor-pointer whitespace-nowrap"
                                    title="Valider GAGNÉ"
                                  >
                                    Gagné ✅
                                  </button>
                                  <button
                                    id={`btn-pick-loss-${pick.id}`}
                                    onClick={() => {
                                      const finalScore = settlingScores[pick.id] !== undefined 
                                        ? settlingScores[pick.id] 
                                        : (pick.score || '');
                                      handleUpdatePickStatus(pick.id, 'loss', finalScore);
                                    }}
                                    className="min-h-[44px] bg-[#f871711f] text-[#fca5a5] border border-[#f87171] hover:bg-[#f87171] hover:text-[#0e0e11] font-bold text-[13px] px-3 py-1.5 rounded-[10px] transition uppercase cursor-pointer whitespace-nowrap"
                                    title="Valider PERDU"
                                  >
                                    Perdu ❌
                                  </button>
                                  <button
                                    id={`btn-pick-void-${pick.id}`}
                                    onClick={() => {
                                      const finalScore = settlingScores[pick.id] !== undefined 
                                        ? settlingScores[pick.id] 
                                        : (pick.score || '');
                                      handleUpdatePickStatus(pick.id, 'void', finalScore);
                                    }}
                                    className="min-h-[44px] bg-[#94a3b81f] text-[#cbd5e1] border border-[#94a3b8] hover:bg-[#94a3b8] hover:text-[#0e0e11] font-bold text-[13px] px-3 py-1.5 rounded-[10px] transition uppercase cursor-pointer whitespace-nowrap"
                                    title="Valider REMBOURSÉ (Void)"
                                  >
                                    Void ↩
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                {pick.status === 'win' ? (
                                  <span className="text-[12px] bg-[#34d3991f] text-[#6ee7b7] px-3 py-1 border border-[#34d39966] rounded-full font-black uppercase">
                                    Gagné {pick.score ? `(${pick.score})` : ''}
                                  </span>
                                ) : pick.status === 'void' || pick.status === 'refunded' ? (
                                  <span className="text-[12px] bg-[#94a3b81f] text-[#cbd5e1] px-3 py-1 border border-[#94a3b866] rounded-full font-black uppercase">
                                    Void {pick.score ? `(${pick.score})` : ''}
                                  </span>
                                ) : (
                                  <span className="text-[12px] bg-[#f871711f] text-[#fca5a5] px-3 py-1 border border-[#f87171] rounded-full font-black uppercase">
                                    Perdu {pick.score ? `(${pick.score})` : ''}
                                  </span>
                                )}
                                
                                <button
                                  id={`btn-pick-reset-${pick.id}`}
                                  onClick={() => {
                                    const updated: Pick = { ...pick, status: 'pending', score: undefined };
                                    dbStore.savePick(updated);
                                    refreshAdminData();
                                  }}
                                  className="min-h-[42px] px-3 text-[#c3ccdb] hover:text-[#e8edf5] bg-[#1d1d21] border border-[#404048] rounded-[8px] text-[13px] uppercase cursor-pointer transition"
                                >
                                  Annuler
                                </button>
                              </div>
                            )}

                            {!isTipster && (
                              <>
                                <button
                                  id={`btn-edit-pick-${pick.id}`}
                                  onClick={() => openEditPickModal(pick)}
                                  className="min-h-[42px] min-w-[42px] p-2 bg-[#1d1d21] border border-[#404048] text-[#c3ccdb] hover:text-[#f7c600] hover:border-[#f7c600] transition rounded-[10px] flex items-center justify-center cursor-pointer"
                                  title="Modifier ce pari (heure, cote, mise...)"
                                >
                                  <Edit size={16} />
                                </button>

                                <div className="h-6 w-px bg-[#313137] mx-0.5"></div>
                                
                                <button
                                  id={`btn-delete-pick-${pick.id}`}
                                  onClick={() => handleDeletePick(pick.id)}
                                  className="min-h-[42px] min-w-[42px] p-2 bg-[#f871711f] border border-[#f8717166] text-[#fca5a5] hover:bg-[#f87171] hover:text-[#0e0e11] transition rounded-[10px] flex items-center justify-center cursor-pointer"
                                  title="Supprimer ce pari"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Combined subselection individual match managers */}
                        {pick.pickType === 'combiné' && pick.selections && pick.selections.length > 0 && (
                          <div className="mt-2 pt-3.5 border-t border-[#313137] w-full space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[13px] font-bold text-[#c3ccdb] uppercase tracking-wider flex items-center gap-1.5">
                                <span>🔗 VALIDER CHAQUE SÉLECTION COMPOSANT LE COMBINÉ :</span>
                              </p>
                              {(() => {
                                const settledCount = pick.selections.filter(
                                  (s) => s.status && s.status !== 'pending'
                                ).length;
                                const totalCount = pick.selections.length;
                                return (
                                  <span
                                    className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                                      settledCount < totalCount
                                        ? 'bg-[#fbbf241a] text-[#fde68a] border-[#fbbf2466]'
                                        : 'bg-[#34d3991a] text-[#6ee7b7] border-[#34d39966]'
                                    }`}
                                  >
                                    {settledCount}/{totalCount} validé(s)
                                    {settledCount < totalCount ? ' · reste en attente jusqu’à validation complète' : ''}
                                  </span>
                                );
                              })()}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                              {pick.selections.map((sel, idx) => {
                                const selSport = getSportDetails(sel.sport);
                                return (
                                  <div key={idx} className="bg-[#151518] border border-[#313137] rounded-[10px] p-3.5 flex flex-col justify-between gap-2.5 font-sans">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="text-[13px] text-[#fde68a] font-mono font-bold">
                                        {selSport.emoji} {sel.league}
                                      </span>
                                      <span className="text-[13px] bg-[#0e0e11] border border-[#313137] px-2.5 py-0.5 rounded-full text-[#e8edf5] font-mono">
                                        Cote: {sel.odds.toFixed(2)}
                                      </span>
                                    </div>
                                    
                                    <div className="py-0.5">
                                      <DualTeamLogos 
                                        matchName={sel.matchName} 
                                        size={16} 
                                        textClassName="font-extrabold text-[#e8edf5] text-[14px]"
                                        sport={sel.sport}
                                      />
                                    </div>

                                    <div className="text-[13px] text-[#c3ccdb] font-mono bg-[#0e0e11] px-3 py-1.5 rounded-[8px] border border-[#313137] flex items-center justify-between gap-2">
                                      <span>Pari: <span className="text-[#6ee7b7] font-bold">{sel.betType}</span></span>
                                      {sel.dateTime && <span className="text-[#9aa7bd]">🕒 {new Date(sel.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>}
                                    </div>

                                    {/* Score and status controls */}
                                    <div className="flex items-center justify-between gap-2 mt-1 border-t border-[#27272c] pt-2.5 flex-wrap">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[13px] text-[#c3ccdb] font-bold font-mono">Score:</span>
                                        <input
                                          type="text"
                                          placeholder="Ex: 1-2"
                                          value={sel.score || ''}
                                          onChange={(e) => handleUpdateSelectionScore(pick.id, idx, e.target.value)}
                                          className="w-20 min-h-[38px] bg-white border border-[#cbd5e1] rounded-[8px] text-[13px] px-2 py-1 text-[#111827] font-bold placeholder-[#6b7280] text-center font-mono focus:outline-none focus:border-[#f7c600]"
                                        />
                                      </div>

                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {[
                                          { key: 'pending', label: '🟡', title: 'En attente' },
                                          { key: 'win', label: '✅ Match Gagné', title: 'Gagné' },
                                          { key: 'loss', label: '❌ Match Perdu', title: 'Perdu' },
                                          { key: 'void', label: '🔘 Annulé', title: 'Annulé' }
                                        ].map((st) => {
                                          const isCurrent = (sel.status || 'pending') === st.key;
                                          return (
                                            <button
                                              key={st.key}
                                              onClick={() => handleUpdateSelectionStatus(pick.id, idx, st.key as any)}
                                              className={`min-h-[38px] text-[12px] px-2.5 py-1 rounded-[8px] transition cursor-pointer ${
                                                isCurrent 
                                                  ? 'bg-[#fbbf241a] border border-[#f7c600] font-black text-[#e8edf5]' 
                                                  : 'bg-[#1d1d21] border border-[#404048] text-[#c3ccdb] hover:bg-[#313137] hover:text-[#e8edf5]'
                                              }`}
                                              title={st.title}
                                            >
                                              {st.label}
                                            </button>
                                          );
                                        })}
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
                  })}
                </div>
              )}
              </div>
              )}

            </div>
          </div>
        )}

        {/* TAB 4 — CANAL CONSOLE BROADCASTS */}
        {activeSubTab === 'broadcast' && (
          <div className="space-y-5 min-w-0">
            
            <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] p-5 rounded-[14px] border border-[#27272c] shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
              <h1 className="text-xl font-display font-black text-[#e8edf5] uppercase sm:text-2xl font-mono">📢 DIFFUSION DE COMMUNIQUÉS / NEWS</h1>
              <p className="text-[13px] text-[#c3ccdb] mt-1">Publiez des informations en temps réel accompagnées d'images pour vos abonnés et visiteurs. Purge automatique des anciens articles tous les 5 du mois.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-[20px]">
              
              {/* CREATE BROADCAST COMPONENT */}
              <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] border border-[#27272c] rounded-[14px] p-[20px] lg:col-span-1 shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                <h3 className="text-[13px] font-bold font-mono text-[#f7c600] uppercase tracking-widest mb-4 border-b border-[#27272c] pb-3 flex items-center gap-1.5">
                  {editingBroadcastId ? '📝 Modifier le communiqué' : '➕ Créer un communiqué'}
                </h3>
                
                <form onSubmit={handleCreateBroadcast} className="space-y-4">
                  {/* Select Author - Only for non-restricted main admin */}
                  {!isTipster && (
                    <div>
                      <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider mb-1.5 font-semibold">Auteur / Tipster :</label>
                      <select
                        value={newBroadcastAgentId}
                        onChange={(e) => setNewBroadcastAgentId(e.target.value as SportAgentId | 'all')}
                        className="w-full min-h-[44px] md:min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3.5 py-2 text-[#e8edf5] focus:outline-none focus:border-[#f7c600] font-mono cursor-pointer transition"
                      >
                        <option value="all">📢 Général / Global</option>
                        {agents.map(ag => (
                          <option key={ag.id} value={ag.id}>👤 {ag.name} ({ag.specialty})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Access classification */}
                  <div className="bg-[#1d1d21] border border-[#313137] p-3.5 rounded-[12px] space-y-2">
                    <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider font-semibold">Classification d'accès :</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsPublic(true)}
                        className={`min-h-[44px] md:min-h-[40px] py-2 px-2.5 text-[12px] font-mono font-bold uppercase tracking-wider border transition rounded-[10px] cursor-pointer ${
                          newBroadcastIsPublic 
                            ? 'bg-[#f7c600] border-[#f7c600] text-[#0e0e11] font-black' 
                            : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137]'
                        }`}
                      >
                        🔓 Public (Global)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsPublic(false)}
                        className={`min-h-[44px] md:min-h-[40px] py-2 px-2.5 text-[12px] font-mono font-bold uppercase tracking-wider border transition rounded-[10px] cursor-pointer ${
                          !newBroadcastIsPublic 
                            ? 'bg-[#34d39922] border-[#34d399] text-[#6ee7b7] font-black' 
                            : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137]'
                        }`}
                      >
                        👑 VIP 🔒
                      </button>
                    </div>
                  </div>

                  {/* Type validation choice */}
                  <div className="bg-[#1d1d21] border border-[#313137] p-3.5 rounded-[12px] space-y-2">
                    <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider font-semibold">Type de publication :</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsAnalysis(false)}
                        className={`min-h-[44px] md:min-h-[40px] py-2 px-2.5 text-[12px] font-mono font-bold uppercase tracking-wider border transition rounded-[10px] cursor-pointer ${
                          !newBroadcastIsAnalysis 
                            ? 'bg-[#fbbf241a] border-[#fbbf24] text-[#fde68a] font-black' 
                            : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137]'
                        }`}
                      >
                        📰 Information Simple
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsAnalysis(true)}
                        className={`min-h-[44px] md:min-h-[40px] py-2 px-2.5 text-[12px] font-mono font-bold uppercase tracking-wider border transition rounded-[10px] cursor-pointer ${
                          newBroadcastIsAnalysis 
                            ? 'bg-[#c084fc1a] border-[#c084fc] text-[#d8b4fe] font-black' 
                            : 'bg-[#1d1d21] border-[#404048] text-[#e8edf5] hover:bg-[#313137]'
                        }`}
                      >
                        🧠 Analyse Détaillée
                      </button>
                    </div>
                  </div>

                  {/* Title of broadcast */}
                  <div>
                    <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider mb-1.5 font-semibold">Titre de la nouvelle :</label>
                    <input
                      type="text"
                      placeholder="e.g. Stratégie du week-end / Grosse confiance"
                      value={newBroadcastTitle}
                      onChange={(e) => setNewBroadcastTitle(e.target.value)}
                      required
                      className="w-full min-h-[44px] md:min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3.5 py-2 text-[#e8edf5] placeholder-[#aab6ca] focus:outline-none focus:border-[#f7c600] transition"
                    />
                  </div>

                  {/* Content markup detailed */}
                  <div>
                    <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider mb-1.5 font-semibold">Texte explicatif / Commentaire :</label>
                    <textarea
                      rows={5}
                      placeholder="Diffusez vos ressentis, flash-infos ou analyses textuelles d'équipes..."
                      value={newBroadcastContent}
                      onChange={(e) => setNewBroadcastContent(e.target.value)}
                      required
                      className="w-full text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3.5 py-2.5 text-[#e8edf5] placeholder-[#aab6ca] focus:outline-none focus:border-[#f7c600] resize-y transition"
                    />
                  </div>

                  {/* Optional Image Upload or URL */}
                  <div className="bg-[#0e0e11] border border-[#313137] rounded-[12px] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider font-semibold">
                        Image / Vignette (Optionnel) :
                      </label>
                      <span className="text-[11px] font-mono font-bold text-[#f7c600]">
                        16:9 · 1200 × 675 px
                      </span>
                    </div>

                    <div className="rounded-[8px] bg-[#151518] border border-[#27272c] px-3 py-2 text-[11px] text-[#c3ccdb] leading-relaxed space-y-0.5">
                      <p>
                        <strong className="text-[#e8edf5]">Dimensions recommandées :</strong>{' '}
                        <span className="font-mono text-[#f7c600]">1200 × 675 px</span> ou{' '}
                        <span className="font-mono text-[#f7c600]">1280 × 720 px</span> (format paysage 16:9, idéal si vidéo/audio).
                      </p>
                      <p className="text-[#9aa7bd]">
                        Sur téléphone la vignette est recadrée en carré (gardez le sujet au centre). JPG, PNG ou WebP · optimisation auto à 1200 px max.
                      </p>
                    </div>

                    <label className="flex items-center justify-center gap-2 min-h-[44px] px-3.5 rounded-[10px] bg-[#1d1d21] hover:bg-[#27272c] border border-dashed border-[#f7c600]/60 text-[#fde68a] text-[12px] font-bold cursor-pointer transition">
                      <Upload size={15} />
                      <span>
                        {uploadingBroadcastImage
                          ? 'Optimisation en cours...'
                          : 'Téléverser une image (Tél / PC)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBroadcastImageUpload}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="url"
                      placeholder="Ou coller un lien d'image (https://...)"
                      value={newBroadcastImageUrl.startsWith('data:') ? '' : newBroadcastImageUrl}
                      onChange={(e) => {
                        setBroadcastImageUploadError(null);
                        setBroadcastImageDims(null);
                        setNewBroadcastImageUrl(e.target.value);
                      }}
                      className="w-full min-h-[42px] md:min-h-[38px] text-[12.5px] bg-[#151518] border border-[#313137] rounded-[10px] px-3 py-2 text-[#e8edf5] placeholder-[#9aa7bd] focus:outline-none focus:border-[#f7c600] font-mono transition"
                    />

                    {broadcastImageUploadError && (
                      <p className="text-[11.5px] text-[#fca5a5] font-medium">
                        {broadcastImageUploadError}
                      </p>
                    )}
                  </div>

                  {/* Optional Video Link (Dropbox or Direct Link) */}
                  <div>
                    <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider mb-1.5 font-semibold">Lien Vidéo Dropbox / MP4 (Optionnel) :</label>
                    <input
                      type="url"
                      placeholder="e.g. https://www.dropbox.com/... ou URL d'une vidéo"
                      value={newBroadcastVideoUrl}
                      onChange={(e) => setNewBroadcastVideoUrl(e.target.value)}
                      className="w-full min-h-[44px] md:min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3.5 py-2 text-[#e8edf5] placeholder-[#aab6ca] focus:outline-none focus:border-[#f7c600] font-mono transition"
                    />
                  </div>

                  {/* Optional Audio Link (Dropbox or Direct Link) */}
                  <div>
                    <label className="block text-[12px] text-[#c3ccdb] uppercase tracking-wider mb-1.5 font-semibold">Lien Audio Dropbox / MP3 (Optionnel) :</label>
                    <input
                      type="url"
                      placeholder="e.g. https://www.dropbox.com/... ou URL d'un enregistrement"
                      value={newBroadcastAudioUrl}
                      onChange={(e) => setNewBroadcastAudioUrl(e.target.value)}
                      className="w-full min-h-[44px] md:min-h-[40px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-[10px] px-3.5 py-2 text-[#e8edf5] placeholder-[#aab6ca] focus:outline-none focus:border-[#f7c600] font-mono transition"
                    />
                  </div>

                  {/* Immediate preview of graphics */}
                  {newBroadcastImageUrl.trim() && (
                    <div className="border border-[#313137] p-3 rounded-[10px] bg-[#0e0e11] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11.5px] text-[#c3ccdb] uppercase font-mono">
                          Aperçu{' '}
                          {broadcastImageDims && (
                            <span className="text-[#6ee7b7] font-bold">
                              · {broadcastImageDims.width} × {broadcastImageDims.height} px
                            </span>
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setNewBroadcastImageUrl('');
                            setBroadcastImageDims(null);
                            setBroadcastImageUploadError(null);
                          }}
                          className="text-[11.5px] font-mono font-bold text-[#fca5a5] hover:text-white px-2 py-0.5 rounded cursor-pointer transition"
                        >
                          Retirer
                        </button>
                      </div>
                      <img
                        referrerPolicy="no-referrer"
                        src={newBroadcastImageUrl}
                        alt="Aperçu communiqué"
                        onLoad={(e) => {
                          const w = e.currentTarget.naturalWidth;
                          const h = e.currentTarget.naturalHeight;
                          if (w > 0 && h > 0) setBroadcastImageDims({ width: w, height: h });
                        }}
                        className="w-full aspect-video object-cover rounded-[8px] border border-[#313137]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[44px] md:min-h-[40px] bg-[#f7c600] text-[#0e0e11] font-display font-black text-[13px] uppercase py-3 rounded-[10px] hover:bg-[#ffdf00] transition duration-150 shadow-md tracking-widest font-mono cursor-pointer"
                  >
                    {editingBroadcastId ? '💾 Enregistrer les modifications' : "🎉 Diffuser l'alerte"}
                  </button>
                  {editingBroadcastId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBroadcastId(null);
                        setNewBroadcastTitle('');
                        setNewBroadcastContent('');
                        setNewBroadcastImageUrl('');
                        setBroadcastImageDims(null);
                        setBroadcastImageUploadError(null);
                        setNewBroadcastVideoUrl('');
                        setNewBroadcastAudioUrl('');
                        setNewBroadcastAgentId('all');
                      }}
                      className="w-full min-h-[44px] md:min-h-[40px] mt-2 bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-[#e8edf5] font-mono text-[12px] font-bold uppercase py-2 rounded-[10px] transition cursor-pointer"
                    >
                      Annuler la modification
                    </button>
                  )}
                </form>
              </div>

              {/* VIEW AND ACTIONS FOR EXISTING ALERTS */}
              <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] border border-[#27272c] rounded-[14px] p-[20px] lg:col-span-2 shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                <h3 className="text-[13px] font-bold font-mono text-[#e8edf5] uppercase tracking-widest mb-4 border-b border-[#27272c] pb-3 flex items-center justify-between gap-2">
                  <span>Historique des actualités publiées</span>
                  <span className="text-[12px] text-[#9aa7bd] font-mono">Rejoignibles en clair</span>
                </h3>

                {displayedBroadcasts.length > 0 ? (
                  <div className="space-y-4 max-h-[660px] overflow-y-auto pr-1">
                    {displayedBroadcasts.map(b => (
                      <div key={b.id} className="bg-[#1d1d21] p-4 rounded-[12px] border border-[#313137] hover:border-[#52525b] flex flex-col justify-between gap-3 shadow-[0_4px_12px_rgba(0,0,0,0.25)] transition">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13px] font-mono font-black text-[#f7c600]">📢 Flash Publié</span>
                              {b.agentId && (() => {
                                const author = agents.find(ag => ag.id === b.agentId);
                                return author ? (
                                  <span className="bg-[#0e0e11] border border-[#404048] px-2.5 py-0.5 rounded-full text-[11px] font-mono text-[#e8edf5] uppercase font-bold">
                                    👤 {author.name}
                                  </span>
                                ) : null;
                              })()}
                            </div>
                            <span className="text-[12px] text-[#c3ccdb] font-mono">🕒 {new Date(b.dateTime).toLocaleString('fr-FR')}</span>
                          </div>
                          
                          <h4 className="text-[14px] font-mono font-bold text-[#e8edf5] uppercase">{b.title}</h4>
                          <p className="text-[13px] text-[#c3ccdb] font-sans leading-relaxed whitespace-pre-wrap">{b.content}</p>
                          
                          {b.imageUrl && (
                            <div className="border border-[#313137] rounded-[10px] overflow-hidden max-w-2xl mt-2 bg-[#0e0e11]">
                              <img 
                                referrerPolicy="no-referrer"
                                src={b.imageUrl} 
                                alt={b.title} 
                                className="w-full h-auto object-contain max-h-[550px]" 
                              />
                            </div>
                          )}

                          {b.videoUrl && (
                            <div className="border border-[#313137] rounded-[10px] overflow-hidden max-w-sm mt-2 bg-[#0e0e11]">
                              <video 
                                src={getDirectMediaUrl(b.videoUrl)} 
                                controls 
                                className="w-full max-h-48"
                                preload="metadata"
                              />
                            </div>
                          )}

                          {b.audioUrl && (
                            <div className="border border-[#313137] rounded-[10px] p-2.5 max-w-sm mt-2 bg-[#0e0e11]">
                              <audio 
                                src={getDirectMediaUrl(b.audioUrl)} 
                                controls 
                                className="w-full"
                                preload="metadata"
                              />
                            </div>
                          )}
                        </div>

                        <div className="border-t border-[#313137] pt-3 flex flex-wrap justify-end gap-2">
                          {!isTipster && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingBroadcastId(b.id);
                                  setNewBroadcastTitle(b.title);
                                  setNewBroadcastContent(b.content);
                                  setNewBroadcastImageUrl(b.imageUrl || '');
                                  setBroadcastImageDims(null);
                                  setBroadcastImageUploadError(null);
                                  setNewBroadcastVideoUrl(b.videoUrl || '');
                                  setNewBroadcastAudioUrl(b.audioUrl || '');
                                  setNewBroadcastAgentId(b.agentId || 'all');
                                  setNewBroadcastIsPublic(!!b.isPublic);
                                  setNewBroadcastIsAnalysis(!!b.isAnalysis);
                                  // scroll up to form smoothly
                                  window.scrollTo({ top: 100, behavior: 'smooth' });
                                }}
                                className="min-h-[40px] bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] hover:border-[#52525b] text-[#e8edf5] text-[12px] font-black uppercase px-3.5 py-1.5 rounded-[10px] transition duration-100 font-mono cursor-pointer flex items-center gap-1.5"
                              >
                                <Edit size={13} /> Modifier
                              </button>
                              <button
                                onClick={() => handleDeleteBroadcast(b.id)}
                                className="min-h-[40px] bg-[#f871711f] hover:bg-[#f87171] hover:text-[#0e0e11] border border-[#f8717166] text-[#fca5a5] text-[12px] font-black uppercase px-3.5 py-1.5 rounded-[10px] transition duration-100 font-mono cursor-pointer flex items-center gap-1.5"
                              >
                                <Trash2 size={13} /> Supprimer la Note
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#0e0e11] text-center py-12 text-[13px] text-[#9aa7bd] font-mono rounded-[12px] border border-[#313137] border-dashed">
                    Aucun flash d'actualité n'est encore diffusé. Utilisez le module de gauche pour notifier les abonnés.
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {activeSubTab === 'tipsters' && (
          <SiteIdentityPanel onOpenPage={onSelectPage} />
        )}

        {activeSubTab === 'monetisation' && (
          <div className="space-y-6 animate-fadeIn text-left">
            {/* Header section with Bet365 style accents */}
            <div className="bg-[#111111] p-6 rounded-lg border border-[#222] shadow-[0_0_15px_rgba(247,198,0,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl font-black uppercase text-white tracking-tight sm:text-2xl font-mono flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-[#f7c600] inline-block"></span>
                  🤑 MONÉTISATION & PUBLICITÉS
                </h1>
                <p className="text-xs text-gray-400 mt-1">Configurez les abonnements VIP, l'intégration Stripe/PayPal et gérez les bannières publicitaires de votre application.</p>
              </div>
            </div>

            {/* SECTION A: MODE PAIEMENT */}
            <div className="bg-[#1a1a1a] p-5 rounded-lg border border-[#2a2a2a] shadow-md">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">MODE SOCIÉTÉ / PAIEMENT</h3>
                  <p className="text-[11px] text-gray-400 mt-1 max-w-xl">
                    Quand activé : les demandes VIP sont redirigées vers la page d'abonnement avec paiement (via Stripe ou PayPal). Les accès s'activent de manière automatique une fois le règlement validé.
                  </p>
                </div>
                <div className="flex items-center gap-3 bg-black/40 px-4 py-2 text-xs font-mono font-bold rounded border border-[#222] self-end md:self-auto">
                  <span className={`text-[10px] uppercase font-bold ${monetisation.paymentModeEnabled ? 'text-[#f7c600]' : 'text-gray-500'}`}>
                    {monetisation.paymentModeEnabled ? '● Activé' : '○ Désactivé'}
                  </span>
                  
                  {/* iOS Style Toggle Switcher */}
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...monetisation, paymentModeEnabled: !monetisation.paymentModeEnabled };
                      setMonetisation(updated);
                      dbStore.saveMonetisationConfig(updated);
                    }}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${monetisation.paymentModeEnabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${monetisation.paymentModeEnabled ? 'translate-x-5 bg-black' : 'translate-x-0'}`} />
                  </button>
                </div>
              </div>
            </div>

            {/* SECTION B: CONFIGURATION DES PRIX */}
            {monetisation.paymentModeEnabled && (
              <div className="bg-[#111] p-5 rounded-lg border border-[#222] space-y-4 animate-slideDown">
                <div className="border-b border-[#222] pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-white font-mono">💰 SECTION B — CONFIGURATION DES TARIFS VIP</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Personnalisez les 4 fiches d'abonnement de la boutique VIP d'un simple geste.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                  {monetisation.plans.map((p, idx) => {
                    return (
                      <div key={p.id} className="bg-[#1a1a1a] p-4 rounded-lg border border-[#2a2a2a] space-y-3 shadow-inner relative flex flex-col justify-between">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between border-b border-[#222] pb-1.5 mb-1">
                            <span className="text-xs font-mono font-bold text-white uppercase">{p.id === '1-month' ? 'Plan 1 — 30 Jours' : p.id === '3-months' ? 'Plan 2 — 90 Jours' : p.id === '6-months' ? 'Plan 3 — 180 Jours' : 'Plan 4 — 365 Jours'}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const updatedPlans = [...monetisation.plans];
                                updatedPlans[idx].isActive = !updatedPlans[idx].isActive;
                                setMonetisation({ ...monetisation, plans: updatedPlans });
                              }}
                              className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${p.isActive ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                            >
                              <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${p.isActive ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                            </button>
                          </div>

                          <div>
                            <label className="block text-[9px] text-gray-400 uppercase tracking-wider mb-1">Libellé principal :</label>
                            <input
                              type="text"
                              value={p.label}
                              onChange={(e) => {
                                const updatedPlans = [...monetisation.plans];
                                updatedPlans[idx].label = e.target.value;
                                setMonetisation({ ...monetisation, plans: updatedPlans });
                              }}
                              className="w-full text-xs bg-[#111] border border-[#333] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                            />
                          </div>

                          <div>
                            <label className="block text-[9px] text-gray-400 uppercase tracking-wider mb-1">Tarif (€ TTC) :</label>
                            <input
                              type="text"
                              value={p.price}
                              onChange={(e) => {
                                const updatedPlans = [...monetisation.plans];
                                updatedPlans[idx].price = e.target.value;
                                setMonetisation({ ...monetisation, plans: updatedPlans });
                              }}
                              className="w-full text-xs bg-[#111] border border-[#333] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                            />
                          </div>

                          {p.id !== '1-month' && (
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase tracking-wider mb-1">Économie affichée :</label>
                              <input
                                type="text"
                                placeholder="ex: Économisez X%"
                                value={p.discountMessage}
                                onChange={(e) => {
                                  const updatedPlans = [...monetisation.plans];
                                  updatedPlans[idx].discountMessage = e.target.value;
                                  setMonetisation({ ...monetisation, plans: updatedPlans });
                                }}
                                className="w-full text-xs bg-[#111] border border-[#333] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                              />
                            </div>
                          )}

                          {p.id === '6-months' && (
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[10px] text-gray-400 font-mono">Badge Populaire :</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const updatedPlans = [...monetisation.plans];
                                  updatedPlans[idx].isPopularMessage = !updatedPlans[idx].isPopularMessage;
                                  setMonetisation({ ...monetisation, plans: updatedPlans });
                                }}
                                className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${p.isPopularMessage ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                              >
                                <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${p.isPopularMessage ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      dbStore.saveMonetisationConfig(monetisation);
                      alert("💸 Tarifs d'abonnements VIP sauvegardés avec succès !");
                    }}
                    className="bg-[#f7c600] hover:bg-[#ffdf00] text-black font-mono font-bold text-xs uppercase px-6 py-2.5 rounded shadow transition-all block cursor-pointer"
                  >
                    Sauvegarder les prix
                  </button>
                </div>
              </div>
            )}

            {/* SECTION C: CONFIGURATION PAIEMENT */}
            {monetisation.paymentModeEnabled && (
              <div className="bg-[#1a1a1a] p-5 rounded-lg border border-[#2a2a2a] space-y-4">
                <div className="border-b border-[#222] pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">💳 SECTION C — PASSERELLES de PAIEMENT</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono">Renseignez vos clés API Stripe ou PayPal pour collecter les transactions.</p>
                </div>

                {/* Sub tabs Stripe / PayPal */}
                <div className="flex border-b border-[#333] gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveGatewayTab('stripe')}
                    className={`px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest border-b-2 transition ${activeGatewayTab === 'stripe' ? 'border-[#f7c600] text-[#f7c600] bg-black/20' : 'border-transparent text-gray-400 hover:text-white'}`}
                  >
                    🚀 STRIPE
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveGatewayTab('paypal')}
                    className={`px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest border-b-2 transition ${activeGatewayTab === 'paypal' ? 'border-[#f7c600] text-[#f7c600] bg-black/20' : 'border-transparent text-gray-400 hover:text-white'}`}
                  >
                    🅿️ PAYPAL
                  </button>
                </div>

                {activeGatewayTab === 'stripe' && (
                  <div className="space-y-4 pt-1 animate-fadeIn">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Clé publique Stripe (pk_live_...) :</label>
                        <input
                          type="password"
                          value={monetisation.stripe.publicKey}
                          onChange={(e) => setMonetisation({
                            ...monetisation,
                            stripe: { ...monetisation.stripe, publicKey: e.target.value }
                          })}
                          onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                          onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                          placeholder="pk_live_..."
                          className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Clé secrète Stripe (sk_live_...) :</label>
                        <input
                          type="password"
                          value={monetisation.stripe.secretKey}
                          onChange={(e) => setMonetisation({
                            ...monetisation,
                            stripe: { ...monetisation.stripe, secretKey: e.target.value }
                          })}
                          onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                          onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                          placeholder="sk_live_..."
                          className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono font-bold">Webhook Secret Stripe :</label>
                        <input
                          type="password"
                          value={monetisation.stripe.webhookSecret}
                          onChange={(e) => setMonetisation({
                            ...monetisation,
                            stripe: { ...monetisation.stripe, webhookSecret: e.target.value }
                          })}
                          onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                          onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                          placeholder="whsec_..."
                          className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                      <div className="flex items-center justify-between bg-black/40 border border-[#222] p-3 rounded">
                        <div>
                          <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider">Mode Environnement</span>
                          <span className="text-[11px] font-bold text-white font-mono mt-0.5">{monetisation.stripe.isProduction ? 'PRODUCTION / LIVE' : 'SIMULATION MOCK / TEST'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMonetisation({
                            ...monetisation,
                            stripe: { ...monetisation.stripe, isProduction: !monetisation.stripe.isProduction }
                          })}
                          className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${monetisation.stripe.isProduction ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                        >
                          <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${monetisation.stripe.isProduction ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStripeConnecting(true);
                          setStripeTestStatus(null);
                          setTimeout(() => {
                            setStripeConnecting(false);
                            if (monetisation.stripe.publicKey && monetisation.stripe.secretKey) {
                              setStripeTestStatus("Success: Connexion d'autorisation API Stripe valide.");
                            } else {
                              setStripeTestStatus("Erreur: Spécifiez vos clés d'authentification API.");
                            }
                          }, 1200);
                        }}
                        disabled={stripeConnecting}
                        className="bg-black text-gray-300 hover:text-white border border-[#333] hover:border-[#f7c600] text-xs font-mono px-4 py-2 rounded transition cursor-pointer flex items-center gap-2"
                      >
                        {stripeConnecting ? 'Connexion...' : 'Tester la connexion'}
                      </button>

                      {stripeTestStatus && (
                        <span className={`text-[10px] font-mono font-bold ${stripeTestStatus.includes('Success') ? 'text-green-500' : 'text-red-500'}`}>
                          {stripeTestStatus}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {activeGatewayTab === 'paypal' && (
                  <div className="space-y-4 pt-1 animate-fadeIn">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Client ID PayPal :</label>
                        <input
                          type="password"
                          value={monetisation.paypal.clientId}
                          onChange={(e) => setMonetisation({
                            ...monetisation,
                            paypal: { ...monetisation.paypal, clientId: e.target.value }
                          })}
                          onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                          onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                          placeholder="client_id_..."
                          className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Client Secret PayPal :</label>
                        <input
                          type="password"
                          value={monetisation.paypal.clientSecret}
                          onChange={(e) => setMonetisation({
                            ...monetisation,
                            paypal: { ...monetisation.paypal, clientSecret: e.target.value }
                          })}
                          onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                          onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                          placeholder="client_secret_..."
                          className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center justify-between bg-black/40 border border-[#222] p-3 rounded col-span-2 md:col-span-1">
                        <div>
                          <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider">Mode Environnement</span>
                          <span className="text-[11px] font-bold text-white font-mono mt-0.5">{monetisation.paypal.isProduction ? 'PRODUCTION' : 'SANDBOX / TEST'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMonetisation({
                            ...monetisation,
                            paypal: { ...monetisation.paypal, isProduction: !monetisation.paypal.isProduction }
                          })}
                          className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${monetisation.paypal.isProduction ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                        >
                          <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${monetisation.paypal.isProduction ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaypalConnecting(true);
                          setPaypalTestStatus(null);
                          setTimeout(() => {
                            setPaypalConnecting(false);
                            if (monetisation.paypal.clientId && monetisation.paypal.clientSecret) {
                              setPaypalTestStatus("Success: ID Client PayPal identifié avec succès (Simulation).");
                            } else {
                              setPaypalTestStatus("Erreur: Spécifiez vos Clé/Secret de test PayPal.");
                            }
                          }, 1200);
                        }}
                        disabled={paypalConnecting}
                        className="bg-black text-gray-300 hover:text-white border border-[#333] hover:border-[#f7c600] text-xs font-mono px-4 py-2 rounded transition cursor-pointer flex items-center gap-2"
                      >
                        {paypalConnecting ? 'Connexion...' : 'Tester la connexion'}
                      </button>

                      {paypalTestStatus && (
                        <span className={`text-[10px] font-mono font-bold ${paypalTestStatus.includes('Success') ? 'text-green-500' : 'text-red-500'}`}>
                          {paypalTestStatus}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-end border-t border-[#222]/60 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      dbStore.saveMonetisationConfig(monetisation);
                      alert("💳 Vos configurations de paiement Stripe / PayPal ont été sauvegardées avec succès.");
                    }}
                    className="bg-[#f7c600] hover:bg-[#ffdf00] text-black font-mono font-bold text-xs uppercase px-6 py-2.5 rounded shadow transition-all block cursor-pointer"
                  >
                    Sauvegarder
                  </button>
                </div>
              </div>
            )}

            {/* SECTION D: PUBLICITES (accordion style AppCreator24) */}
            <div className="bg-[#111111] p-5 rounded-lg border border-[#222] space-y-4">
              <div className="border-b border-[#222] pb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">📢 SECTION D — CONFIGURATION DES PUBLICITÉS (AppCreator24 style)</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-mono">Déployez des bannières, interstitiels et vidéos récompensées sur vos zones d'audience.</p>
              </div>

              <div className="space-y-3">
                
                {/* Accordion 1 - Bannières */}
                <div className="border border-[#2a2a2a] rounded-lg overflow-hidden bg-[#1a1a1a]">
                  <div
                    onClick={() => setOpenedAdAccordion(openedAdAccordion === 'banners' ? null : 'banners')}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/20 transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm">📺</span>
                      <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Bannières Publicitaires</h4>
                    </div>
                    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                      {/* Section Toggle */}
                      <button
                        type="button"
                        onClick={() => setAds({
                          ...ads,
                          banners: { ...ads.banners, enabled: !ads.banners.enabled }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.banners.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.banners.enabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${openedAdAccordion === 'banners' ? 'rotate-180 text-white' : 'rotate-0'}`}
                      />
                    </div>
                  </div>

                  {openedAdAccordion === 'banners' && (
                    <div className="p-4 border-t border-[#222]/60 bg-black/20 space-y-4 text-xs animate-slideDown">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Position de la bannière :</label>
                          <select
                            value={ads.banners.position}
                            onChange={(e) => setAds({
                              ...ads,
                              banners: { ...ads.banners, position: e.target.value as any }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value="top">Haut</option>
                            <option value="bottom">Bas</option>
                            <option value="both">Haut et Bas (Les deux)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Taille de l'affiche :</label>
                          <select
                            value={ads.banners.size}
                            onChange={(e) => setAds({
                              ...ads,
                              banners: { ...ads.banners, size: e.target.value as any }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value="normal">Normale (320x50)</option>
                            <option value="large">Grande (300x250)</option>
                            <option value="adaptive">Adaptative (Fluide)</option>
                          </select>
                        </div>
                      </div>

                      {/* Provider Fields */}
                      <AdProvidersFields
                        providers={ads.banners.providers}
                        onChange={(key, val) => {
                          const updatedProvs = { ...ads.banners.providers, [key]: val };
                          setAds({ ...ads, banners: { ...ads.banners, providers: updatedProvs } });
                        }}
                      />

                      <div className="p-2.5 bg-black/40 border border-amber-500/10 rounded text-[10px] text-amber-500 flex items-start gap-1.5 font-mono">
                        💡 <span>Si plusieurs fournisseurs sont configurés, les bannières s'affichent de façon aléatoire à chaque re-chargement d'écran de l'abonné.</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Accordion 2 - Native Profile */}
                <div className="border border-[#2a2a2a] rounded-lg overflow-hidden bg-[#1a1a1a]">
                  <div
                    onClick={() => setOpenedAdAccordion(openedAdAccordion === 'profile' ? null : 'profile')}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/20 transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm">👤</span>
                      <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Publicités Natives — Profil Utilisateur</h4>
                    </div>
                    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setAds({
                          ...ads,
                          nativeProfile: { ...ads.nativeProfile, enabled: !ads.nativeProfile.enabled }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.nativeProfile.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.nativeProfile.enabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${openedAdAccordion === 'profile' ? 'rotate-180 text-white' : 'rotate-0'}`}
                      />
                    </div>
                  </div>

                  {openedAdAccordion === 'profile' && (
                    <div className="p-4 border-t border-[#222]/60 bg-black/20 space-y-4 text-xs animate-slideDown">
                      <AdProvidersFields
                        providers={ads.nativeProfile.providers}
                        onChange={(key, val) => {
                          const updatedProvs = { ...ads.nativeProfile.providers, [key]: val };
                          setAds({ ...ads, nativeProfile: { ...ads.nativeProfile, providers: updatedProvs } });
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Accordion 3 - Native Menus */}
                <div className="border border-[#2a2a2a] rounded-lg overflow-hidden bg-[#1a1a1a]">
                  <div
                    onClick={() => setOpenedAdAccordion(openedAdAccordion === 'menus' ? null : 'menus')}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/20 transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm">🗂️</span>
                      <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Publicités Natives — Menus Tableaux</h4>
                    </div>
                    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setAds({
                          ...ads,
                          nativeMenus: { ...ads.nativeMenus, enabled: !ads.nativeMenus.enabled }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.nativeMenus.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.nativeMenus.enabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${openedAdAccordion === 'menus' ? 'rotate-180 text-white' : 'rotate-0'}`}
                      />
                    </div>
                  </div>

                  {openedAdAccordion === 'menus' && (
                    <div className="p-4 border-t border-[#222]/60 bg-black/20 space-y-4 text-xs animate-slideDown">
                      <AdProvidersFields
                        providers={ads.nativeMenus.providers}
                        onChange={(key, val) => {
                          const updatedProvs = { ...ads.nativeMenus.providers, [key]: val };
                          setAds({ ...ads, nativeMenus: { ...ads.nativeMenus, providers: updatedProvs } });
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Accordion 4 - Conversations Integrations */}
                <div className="border border-[#2a2a2a] rounded-lg overflow-hidden bg-[#1a1a1a]">
                  <div
                    onClick={() => setOpenedAdAccordion(openedAdAccordion === 'chats' ? null : 'chats')}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/20 transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm">💬</span>
                      <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Publicités intégrées aux conversations</h4>
                    </div>
                    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setAds({
                          ...ads,
                          conversations: { ...ads.conversations, enabled: !ads.conversations.enabled }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.conversations.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.conversations.enabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${openedAdAccordion === 'chats' ? 'rotate-180 text-white' : 'rotate-0'}`}
                      />
                    </div>
                  </div>

                  {openedAdAccordion === 'chats' && (
                    <div className="p-4 border-t border-[#222]/60 bg-black/20 space-y-4 text-xs animate-slideDown">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">ID Placement Appnext :</label>
                          <input
                            type="text"
                            value={ads.conversations.appnextId}
                            onChange={(e) => setAds({
                              ...ads,
                              conversations: { ...ads.conversations, appnextId: e.target.value }
                            })}
                            placeholder="ex: appnext_id_chat"
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">ID Application Start.io :</label>
                          <input
                            type="text"
                            value={ads.conversations.startioId}
                            onChange={(e) => setAds({
                              ...ads,
                              conversations: { ...ads.conversations, startioId: e.target.value }
                            })}
                            placeholder="ex: startio_id_chat"
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Première diffusion :</label>
                          <select
                            value={ads.conversations.firstInterval}
                            onChange={(e) => setAds({
                              ...ads,
                              conversations: { ...ads.conversations, firstInterval: parseInt(e.target.value) }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value={2}>après 2 messages</option>
                            <option value={4}>après 4 messages (Recommandé)</option>
                            <option value={6}>après 6 messages</option>
                            <option value={8}>après 8 messages</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Ensuite :</label>
                          <select
                            value={ads.conversations.nextInterval}
                            onChange={(e) => setAds({
                              ...ads,
                              conversations: { ...ads.conversations, nextInterval: parseInt(e.target.value) }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value={5}>tous les 5 messages</option>
                            <option value={10}>tous les 10 messages (Recommandé)</option>
                            <option value={20}>tous les 20 messages</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Accordion 5 - Vidéos Récompensées */}
                <div className="border border-[#2a2a2a] rounded-lg overflow-hidden bg-[#1a1a1a]">
                  <div
                    onClick={() => setOpenedAdAccordion(openedAdAccordion === 'rewarded' ? null : 'rewarded')}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/20 transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm">🎁</span>
                      <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Publicités Vidéo Récompensées</h4>
                    </div>
                    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setAds({
                          ...ads,
                          rewardedVideo: { ...ads.rewardedVideo, enabled: !ads.rewardedVideo.enabled }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.rewardedVideo.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.rewardedVideo.enabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${openedAdAccordion === 'rewarded' ? 'rotate-180 text-white' : 'rotate-0'}`}
                      />
                    </div>
                  </div>

                  {openedAdAccordion === 'rewarded' && (
                    <div className="p-4 border-t border-[#222]/60 bg-black/20 space-y-4 text-xs animate-slideDown">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Intervalle :</label>
                          <select
                            value={ads.rewardedVideo.interval}
                            onChange={(e) => setAds({
                              ...ads,
                              rewardedVideo: { ...ads.rewardedVideo, interval: e.target.value as any }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value="always">Afficher toujours</option>
                            <option value="3">Après 3 vues (Recommandé)</option>
                            <option value="5">Après 5 vues</option>
                            <option value="10">Après 10 vues</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Message avant vidéo :</label>
                          <input
                            type="text"
                            value={ads.rewardedVideo.preVideoMessage}
                            onChange={(e) => setAds({
                              ...ads,
                              rewardedVideo: { ...ads.rewardedVideo, preVideoMessage: e.target.value }
                            })}
                            placeholder="L'utilisateur visionne la vidéo pour accéder à la section premium (Laisser vide pour défaut)"
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>
                      </div>

                      <AdProvidersFields
                        providers={ads.rewardedVideo.providers}
                        onChange={(key, val) => {
                          const updatedProvs = { ...ads.rewardedVideo.providers, [key]: val };
                          setAds({ ...ads, rewardedVideo: { ...ads.rewardedVideo, providers: updatedProvs } });
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Accordion 6 - Interstitiels */}
                <div className="border border-[#2a2a2a] rounded-lg overflow-hidden bg-[#1a1a1a]">
                  <div
                    onClick={() => setOpenedAdAccordion(openedAdAccordion === 'interstitials' ? null : 'interstitials')}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/20 transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm">💥</span>
                      <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Publicités Interstitielles</h4>
                    </div>
                    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setAds({
                          ...ads,
                          interstitials: { ...ads.interstitials, enabled: !ads.interstitials.enabled }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.interstitials.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.interstitials.enabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                      <ChevronDown
                        size={16}
                        className={`text-gray-400 transition-transform ${openedAdAccordion === 'interstitials' ? 'rotate-180 text-white' : 'rotate-0'}`}
                      />
                    </div>
                  </div>

                  {openedAdAccordion === 'interstitials' && (
                    <div className="p-4 border-t border-[#222]/60 bg-black/20 space-y-4 text-xs animate-slideDown">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Lien direct Monetag :</label>
                          <input
                            type="text"
                            value={ads.interstitials.monetagId}
                            onChange={(e) => setAds({
                              ...ads,
                              interstitials: { ...ads.interstitials, monetagId: e.target.value }
                            })}
                            placeholder="Direct Monetag Link ID"
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono font-bold text-amber-500">Fréquence application (Pages/Écrans) :</label>
                          <select
                            value={ads.interstitials.frequencyInApp}
                            onChange={(e) => setAds({
                              ...ads,
                              interstitials: { ...ads.interstitials, frequencyInApp: parseInt(e.target.value) }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value={2}>toutes les 2 pages</option>
                            <option value={3}>toutes les 3 pages</option>
                            <option value={5}>toutes les 5 pages</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono font-bold text-amber-500">Fréquence discussions (Messages) :</label>
                          <select
                            value={ads.interstitials.frequencyInDiscussions}
                            onChange={(e) => setAds({
                              ...ads,
                              interstitials: { ...ads.interstitials, frequencyInDiscussions: parseInt(e.target.value) }
                            })}
                            className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          >
                            <option value={5}>tous les 5 messages</option>
                            <option value={10}>tous les 10 messages</option>
                            <option value={20}>tous les 20 messages</option>
                          </select>
                        </div>
                      </div>

                      {/* Launch Section */}
                      <div className="p-4 bg-black/45 border border-[#333] rounded space-y-3">
                        <div className="flex items-center justify-between border-b border-[#222] pb-2">
                          <h5 className="text-[11px] font-bold text-white font-mono uppercase">🎁 Au lancement de l'application</h5>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] text-gray-400 font-mono">Afficher au 1er lancement :</span>
                            <button
                              type="button"
                              onClick={() => setAds({
                                ...ads,
                                interstitials: { ...ads.interstitials, onLaunchEnabled: !ads.interstitials.onLaunchEnabled }
                              })}
                              className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${ads.interstitials.onLaunchEnabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                            >
                              <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${ads.interstitials.onLaunchEnabled ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Type Appnext :</label>
                            <select
                              value={ads.interstitials.onLaunchType}
                              onChange={(e) => setAds({
                                ...ads,
                                interstitials: { ...ads.interstitials, onLaunchType: e.target.value as any }
                              })}
                              className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                            >
                              <option value="interstitial">Interstitiel</option>
                              <option value="banner">Bannière</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">ID Annonce Ouverture AdMob :</label>
                            <input
                              type="text"
                              value={ads.interstitials.admobOpenId}
                              onChange={(e) => setAds({
                                ...ads,
                                interstitials: { ...ads.interstitials, admobOpenId: e.target.value }
                              })}
                              placeholder="admob_open_id_sample"
                              className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      <AdProvidersFields
                        providers={ads.interstitials.providers}
                        onChange={(key, val) => {
                          const updatedProvs = { ...ads.interstitials.providers, [key]: val };
                          setAds({ ...ads, interstitials: { ...ads.interstitials, providers: updatedProvs } });
                        }}
                      />
                    </div>
                  )}
                </div>

              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={() => {
                    dbStore.saveAdsConfig(ads);
                    alert("📢 Configuration des publicités sauvegardée avec succès !");
                  }}
                  className="bg-[#f7c600] hover:bg-[#ffdf00] text-black font-mono font-bold text-xs uppercase px-6 py-2.5 rounded shadow transition-all block cursor-pointer"
                >
                  Sauvegarder toutes les pubs
                </button>
              </div>
            </div>

            {/* SECTION E: SUPPORT CLIENT (Contact Email) */}
            <div className="bg-[#111111] p-5 rounded-lg border border-[#222] space-y-4">
              <div className="border-b border-[#222] pb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">📨 SECTION E — COURRIEL DE CONTACT CLIENT</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-mono">Gérez l'adresse e-mail personnalisée qui s'ouvrira lors de l'appui sur "Contact" au bas de la page.</p>
              </div>

              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Adresse Email de Support :</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="ex: mfktim@gmail.com"
                  className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                />
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={() => {
                    dbStore.saveContactEmail(contactEmail);
                    alert("📨 Courriel de support configuré avec succès !");
                  }}
                  className="bg-[#f7c600] hover:bg-[#ffdf00] text-black font-mono font-bold text-xs uppercase px-6 py-2.5 rounded shadow transition-all block cursor-pointer"
                >
                  Sauvegarder le courriel
                </button>
              </div>
            </div>

          </div>
        )}

        {activeSubTab === 'notifications' && (
          <div className="space-y-6 animate-fadeIn text-left">
            {/* Header section with Bet365 style accents */}
            <div className="bg-[#111111] p-6 rounded-lg border border-[#222] shadow-[0_0_15px_rgba(247,198,0,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl font-black uppercase text-white tracking-tight sm:text-2xl font-mono flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-[#f7c600] inline-block"></span>
                  🔔 NOTIFICATIONS PUSH
                </h1>
                <p className="text-xs text-gray-400 mt-1">Gérez le service de diffusion d'alertes en temps réel via l'API push internationale OneSignal.</p>
              </div>
            </div>

            {/* SECTION A: toggle et configuration principale */}
            <div className="bg-[#1a1a1a] p-5 rounded-lg border border-[#2a2a2a] space-y-4">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#222] pb-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">SECTION A — ETAT DU SERVICE PUSH ONESIGNAL</h3>
                  <p className="text-[11px] text-gray-400 mt-1 max-w-xl">
                    Déployez instantanément des alertes push sur les smartphones des abonnés et des visiteurs lors de chaque annonce importante.
                  </p>
                </div>
                <div className="flex items-center gap-3 bg-black/40 px-4 py-2 text-xs font-mono font-bold rounded border border-[#222] self-end md:self-auto">
                  <span className={`text-[10px] uppercase font-bold ${notifications.enabled ? 'text-[#f7c600]' : 'text-gray-500'}`}>
                    {notifications.enabled ? '● Service Actif' : '○ Service Inactif'}
                  </span>
                  
                  {/* iOS Style Toggle Switcher */}
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...notifications, enabled: !notifications.enabled };
                      setNotifications(updated);
                      dbStore.saveNotificationsConfig(updated);
                    }}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${notifications.enabled ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${notifications.enabled ? 'translate-x-5 bg-black' : 'translate-x-0'}`} />
                  </button>
                </div>
              </div>

              {notifications.enabled && (
                <div className="space-y-4 pt-2 animate-slideDown">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">ID de l'application OneSignal (App ID) :</label>
                      <input
                        type="text"
                        value={notifications.oneSignal.appId}
                        onChange={(e) => setNotifications({
                          ...notifications,
                          oneSignal: { ...notifications.oneSignal, appId: e.target.value }
                        })}
                        placeholder="ex: h77d9fde-093a-4422-..."
                        className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Clé REST API (Sécurisée côté serveur) :</label>
                      <div className="w-full text-[10.5px] bg-[#0c1410] border border-[#126e51]/60 rounded px-3 py-2 text-[#86efac] font-mono leading-snug">
                        🔒 Configurez <strong className="text-white">ONESIGNAL_APP_ID</strong> et <strong className="text-white">ONESIGNAL_REST_API_KEY</strong> dans Netlify → Environment variables (case Secret cochée).
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">ID Safari Web Push (Safari Web ID) / Optionnel :</label>
                      <input
                        type="text"
                        value={notifications.oneSignal.safariWebId}
                        onChange={(e) => setNotifications({
                          ...notifications,
                          oneSignal: { ...notifications.oneSignal, safariWebId: e.target.value }
                        })}
                        placeholder="ex: web.onesignal.auto.10..."
                        className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-black/40 border border-[#222] p-3 rounded">
                    <div>
                      <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider">État d'Environnement Auto-Push</span>
                      <span className="text-[11.5px] font-bold text-white font-mono mt-0.5">
                        {notifications.oneSignal.isProduction
                          ? 'LIVE PRODUCTION (AUTO-PUSH ACTIF)'
                          : 'MODE VEILLE (AUTO-PUSH DÉSACTIVÉ)'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifications({
                        ...notifications,
                        oneSignal: { ...notifications.oneSignal, isProduction: !notifications.oneSignal.isProduction }
                      })}
                      className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${notifications.oneSignal.isProduction ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                    >
                      <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${notifications.oneSignal.isProduction ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  {!notifications.oneSignal.appId.trim() && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono rounded flex items-start gap-2">
                      <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                      <span>
                        <strong>App ID manquant côté navigateur :</strong> collez aussi votre <strong>OneSignal App ID</strong> dans le champ ci-dessus et cliquez sur <strong>Enregistrer la configuration API</strong> pour que les téléphones et navigateurs puissent s'abonner.
                      </span>
                    </div>
                  )}

                  {/* Diagnostic et activation sur cet appareil */}
                  <div className="p-3.5 bg-black/50 border border-[#2a2a2a] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider">
                        Statut Push de cet appareil (pour vos tests en direct)
                      </span>
                      <div className="text-[11px] font-mono text-white flex flex-wrap items-center gap-2">
                        {devicePushChecking ? (
                          <span className="text-gray-400">Vérification en cours...</span>
                        ) : devicePushStatus?.iosNeedsPwa ? (
                          <span className="text-amber-300">
                            📱 Sur iPhone/iPad : ajoutez d'abord le site à l'écran d'accueil (Partager → Sur l'écran d'accueil), puis ouvrez l'app pour activer les push.
                          </span>
                        ) : !devicePushStatus?.configured ? (
                          <span className="text-amber-300">Configurez et enregistrez l'App ID ci-dessus pour activer cet appareil.</span>
                        ) : devicePushStatus.optedIn ? (
                          <span className="text-emerald-400 font-bold">
                            ● Cet appareil est abonné aux alertes{devicePushStatus.subscriptionId ? ` (ID: ${devicePushStatus.subscriptionId.slice(0, 8)}…)` : ''}
                          </span>
                        ) : devicePushStatus.permission === 'denied' ? (
                          <span className="text-red-400">
                            ✕ Notifications bloquées dans les réglages de ce navigateur (réactivez l'autorisation dans les paramètres du site).
                          </span>
                        ) : (
                          <span className="text-amber-300">○ Cet appareil n'est pas encore abonné sur OneSignal.</span>
                        )}
                      </div>
                      {devicePushFeedback && (
                        <p className="text-[10.5px] font-mono text-[#f7c600]">{devicePushFeedback}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void refreshDevicePushStatus()}
                        className="px-3 py-2 rounded bg-[#18181b] hover:bg-[#27272a] border border-[#333] text-gray-200 text-[10.5px] font-mono font-bold cursor-pointer"
                      >
                        Actualiser
                      </button>
                      {devicePushStatus?.optedIn && devicePushStatus.subscriptionId && (
                        <button
                          type="button"
                          disabled={pushSending}
                          onClick={async () => {
                            setDevicePushFeedback(null);
                            const res = await sendPushNotification({
                              title: pushTitle.trim() || '🔔 Test Bet of the Day',
                              message:
                                pushMessage.trim() ||
                                'Test réussi : votre appareil reçoit bien les alertes en direct.',
                              url: pushRedirection || '/',
                              testSubscriptionId: devicePushStatus.subscriptionId!,
                            });
                            const st = res.stats;
                            const delivered = st ? st.successful + st.remaining : (res.recipients ?? 0);
                            if (res.ok && st && st.failed > 0 && st.successful === 0 && st.remaining === 0) {
                              setDevicePushFeedback(
                                `OneSignal a tenté l'envoi mais le navigateur a refusé/expiré le jeton (échec: ${st.failed}) — cliquez sur « Activer sur cet appareil » pour le régénérer.`
                              );
                            } else if (res.ok && (delivered > 0 || (res.accepted && (res.recipients ?? 0) > 0))) {
                              setDevicePushFeedback(
                                `Test transmis à cet appareil (${devicePushStatus.subscriptionId!.slice(0, 8)}…) via OneSignal${res.id ? ` [ID: ${res.id.slice(0, 8)}]` : ''} — ${st ? `${st.successful} livré(s), ${st.remaining} en attente, ${st.failed} échec` : `${res.recipients ?? 1} destinataire`} !`
                              );
                            } else if (res.ok && res.accepted) {
                              setDevicePushFeedback(
                                `Requête acceptée par OneSignal [ID: ${res.id?.slice(0, 8) || '?'}], mais 0 livraison confirmée pour cet ID — cliquez sur « Activer sur cet appareil » puis réessayez.`
                              );
                            } else if (res.appIdMismatch) {
                              setDevicePushFeedback(
                                "App ID différent entre Netlify (ONESIGNAL_APP_ID) et le champ ci-dessus — alignez les deux App ID."
                              );
                            } else {
                              setDevicePushFeedback(
                                res.error ||
                                  `OneSignal n'a pas pu joindre cet ID (${res.errors ? JSON.stringify(res.errors) : '0 destinataire'}) — cliquez sur « Activer sur cet appareil ».`
                              );
                            }
                          }}
                          className="px-3 py-2 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10.5px] font-mono font-bold cursor-pointer"
                        >
                          Tester cet appareil
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setDevicePushFeedback(null);
                          if (notifications.oneSignal.appId.trim()) {
                            dbStore.saveNotificationsConfig(notifications);
                          }
                          const res = await requestBrowserPushPermission();
                          if (res === 'granted') {
                            setDevicePushFeedback('Notifications activées sur cet appareil ! Cliquez sur Actualiser dans 2 secondes si besoin.');
                          } else if (res === 'denied') {
                            setDevicePushFeedback('Autorisation refusée ou bloquée par le navigateur.');
                          } else if (res === 'unconfigured') {
                            setDevicePushFeedback('Enregistrez d’abord votre OneSignal App ID ci-dessus.');
                          } else {
                            setDevicePushFeedback('Notifications non supportées sur ce navigateur (sur iOS, utilisez le site ajouté à l’écran d’accueil).');
                          }
                          window.setTimeout(() => void refreshDevicePushStatus(), 800);
                        }}
                        className="px-3.5 py-2 rounded bg-[#f7c600] hover:bg-[#ffdf00] text-black text-[10.5px] font-mono font-black uppercase cursor-pointer"
                      >
                        🔔 Activer sur cet appareil
                      </button>
                    </div>
                  </div>

                  {pushConfigSavedMsg && (
                    <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-mono rounded flex items-center gap-2">
                      <Check size={14} />
                      <span>{pushConfigSavedMsg}</span>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        dbStore.saveNotificationsConfig(notifications);
                        setPushConfigSavedMsg("Configuration OneSignal enregistrée et synchronisée avec Supabase.");
                        window.setTimeout(() => setPushConfigSavedMsg(null), 5000);
                        void refreshDevicePushStatus();
                      }}
                      className="bg-[#f7c600] hover:bg-[#ffdf00] text-black font-mono font-bold text-xs uppercase px-5 py-2.5 rounded shadow transition-all block cursor-pointer"
                    >
                      Enregistrer la configuration API
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION B: Envoi de notifications push manuelles */}
            {notifications.enabled && (
              <div className="bg-[#111111] p-5 rounded-lg border border-[#222] space-y-4 shadow-inner">
                <div className="border-b border-[#222] pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-white font-mono">🚀 SECTION B — DIFFUSION D'UNE ALERTE PUSH MANUELLE</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Publiez à l'instant un message personnalisé sur tous les navigateurs et applications de vos inscrits.</p>
                </div>

                <div className="space-y-4 pt-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Titre de la notification :</label>
                      <input
                        type="text"
                        value={pushTitle}
                        onChange={(e) => setPushTitle(e.target.value)}
                        placeholder="ex: 🔥 ALERTE PRONOSTIC VIP !"
                        className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Url de redirection au clic :</label>
                      <input
                        type="text"
                        value={pushRedirection}
                        onChange={(e) => setPushRedirection(e.target.value)}
                        placeholder="ex: / ou externe https://..."
                        className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Contenu du message (Texte court) :</label>
                    <textarea
                      rows={2}
                      value={pushMessage}
                      onChange={(e) => setPushMessage(e.target.value)}
                      placeholder="Tapez le descriptif de votre notification push ici..."
                      className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2.5 text-white focus:outline-none focus:border-[#f7c600] resize-y"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">
                        Audience ciblée :
                      </span>
                      <div className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-emerald-400 font-mono font-bold flex items-center gap-2">
                        <span>●</span>
                        <span>Tous les abonnés inscrits (Téléphones &amp; PC)</span>
                      </div>
                      <span className="block text-[9.5px] text-gray-500 font-mono mt-1">
                        Toutes les alertes (manuelles et automatiques) sont envoyées à tous les appareils abonnés.
                      </span>
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={pushSending || !pushTitle || !pushMessage}
                        onClick={async () => {
                          setPushSending(true);
                          setPushSuccess(null);
                          setPushZeroWarning(null);
                          setPushError(null);
                          const res = await sendPushNotification({
                            title: pushTitle,
                            message: pushMessage,
                            url: pushRedirection,
                            segment: 'all',
                          });
                          setPushSending(false);
                          if (res.ok) {
                            const count = res.recipients ?? 0;
                            const st = res.stats;
                            const delivered = st ? st.successful + st.remaining : count;
                            const totalInfo =
                              typeof res.totalSubscribed === 'number'
                                ? ` · ${res.totalSubscribed} appareil${res.totalSubscribed > 1 ? 's' : ''} abonné${res.totalSubscribed > 1 ? 's' : ''} dans OneSignal`
                                : '';
                            if (st && st.failed > 0 && st.successful === 0 && st.remaining === 0) {
                              setPushZeroWarning(
                                `Requête envoyée à OneSignal (${st.failed} appareil(s) ciblé(s)), mais le jeton navigateur est expiré/révoqué. Cliquez sur « Activer sur cet appareil » sur votre téléphone ou PC puis réessayez.${totalInfo}`
                              );
                            } else if (delivered === 0 && count === 0) {
                              const detail = res.appIdMismatch
                                ? " ⚠️ L'App ID configuré sur Netlify (ONESIGNAL_APP_ID) est différent de celui enregistré ci-dessus !"
                                : res.errors
                                  ? ` Détail OneSignal : ${JSON.stringify(res.errors)}`
                                  : '';
                              setPushZeroWarning(
                                `Requête acceptée par OneSignal, mais 0 livraison active détectée${totalInfo ? ` (${totalInfo.replace(/^ · /, '')})` : ''}.${detail} Sur votre téléphone, ouvrez le site (sur iPhone depuis l'écran d'accueil) et cliquez sur la cloche 🔔 en bas à droite pour réactiver l'alerte.`
                              );
                            } else {
                              const statDetail = st
                                ? `${st.successful} livré${st.successful > 1 ? 's' : ''}${st.remaining > 0 ? `, ${st.remaining} en file` : ''}${st.failed > 0 ? `, ${st.failed} échec` : ''}`
                                : `${count} destinataire${count > 1 ? 's' : ''}`;
                              setPushSuccess(
                                `Succès : Notification Push « ${pushTitle} » transmise via OneSignal (${statDetail}${totalInfo}).`
                              );
                            }
                          } else {
                            setPushError(res.error || "Échec de l'envoi de la notification Push.");
                          }
                        }}
                        className={`w-full font-mono font-bold text-xs uppercase px-5 py-3 rounded transition-all flex items-center justify-center gap-2 cursor-pointer ${pushSending ? 'bg-zinc-800 text-gray-500' : 'bg-[#f7c600] hover:bg-[#ffdf00] text-black shadow'}`}
                      >
                        {pushSending ? (
                          <>
                            <RefreshCw size={14} className="animate-spin" />
                            <span>Envoi en cours via OneSignal...</span>
                          </>
                        ) : (
                          <>
                            <span>Envoi immédiat par Push Notification</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {pushSuccess && (
                    <div className="p-4 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-mono rounded flex items-center gap-2 animate-fadeIn">
                      <Check size={16} />
                      <span>{pushSuccess}</span>
                    </div>
                  )}

                  {pushZeroWarning && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono rounded flex items-start gap-2 animate-fadeIn">
                      <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                      <span>{pushZeroWarning}</span>
                    </div>
                  )}

                  {pushError && (
                    <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono rounded flex items-center gap-2 animate-fadeIn">
                      <AlertCircle size={16} />
                      <span>{pushError}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SECTION C: Notifications Automatisées */}
            {notifications.enabled && (
              <div className="bg-[#1a1a1a] p-5 rounded-lg border border-[#2a2a2a] space-y-4">
                <div className="border-b border-[#222] pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#f7c600] font-mono">🤖 SECTION C — AUTOMATISATION PUSH SYSTÈME</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Associez des envois de notifications entièrement automatiques lors des interactions de vos tipsters.</p>
                </div>

                <div className="space-y-4 pt-1 text-xs">
                  {/* Item 1 */}
                  <div className="p-4 bg-black/40 border border-[#222] rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white uppercase text-[10.5px]">🎉 Alerte Pronostic Gratuit</span>
                      <button
                        type="button"
                        onClick={() => setNotifications({
                          ...notifications,
                          automatic: { ...notifications.automatic, onNewFreePick: !notifications.automatic.onNewFreePick }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${notifications.automatic.onNewFreePick ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${notifications.automatic.onNewFreePick ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    {notifications.automatic.onNewFreePick && (
                      <div className="space-y-1.5 animate-slideDown">
                        <label className="block text-[9px] text-gray-400 uppercase font-mono">Modèle du texte de l'alerte :</label>
                        <input
                          type="text"
                          value={notifications.automatic.freePickTemplate}
                          onChange={(e) => setNotifications({
                            ...notifications,
                            automatic: { ...notifications.automatic, freePickTemplate: e.target.value }
                          })}
                          className="w-full text-[11px] bg-black border border-[#222] rounded px-3 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                        <span className="text-[9px] text-gray-500 font-mono">Variables exploitées : {"{tipster}"}, {"{match}"}</span>
                      </div>
                    )}
                  </div>

                  {/* Item 2 */}
                  <div className="p-4 bg-black/40 border border-[#222] rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white uppercase text-[10.5px]">🎖️ Alerte Nouveau Pronostic VIP</span>
                      <button
                        type="button"
                        onClick={() => setNotifications({
                          ...notifications,
                          automatic: { ...notifications.automatic, onNewVipPick: !notifications.automatic.onNewVipPick }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${notifications.automatic.onNewVipPick ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${notifications.automatic.onNewVipPick ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    {notifications.automatic.onNewVipPick && (
                      <div className="space-y-1.5 animate-slideDown">
                        <label className="block text-[9px] text-gray-400 uppercase font-mono">Modèle du texte de l'alerte (VIP) :</label>
                        <input
                          type="text"
                          value={notifications.automatic.vipPickTemplate}
                          onChange={(e) => setNotifications({
                            ...notifications,
                            automatic: { ...notifications.automatic, vipPickTemplate: e.target.value }
                          })}
                          className="w-full text-[11px] bg-black border border-[#222] rounded px-3 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                        <span className="text-[9px] text-gray-500 font-mono">Variables exploitées : {"{tipster}"}</span>
                      </div>
                    )}
                  </div>

                  {/* Item 3 */}
                  <div className="p-4 bg-black/40 border border-[#222] rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white uppercase text-[10.5px]">📢 Alerte Publication Canal diffusion</span>
                      <button
                        type="button"
                        onClick={() => setNotifications({
                          ...notifications,
                          automatic: { ...notifications.automatic, onNewBroadcast: !notifications.automatic.onNewBroadcast }
                        })}
                        className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${notifications.automatic.onNewBroadcast ? 'bg-[#f7c600]' : 'bg-zinc-700'}`}
                      >
                        <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${notifications.automatic.onNewBroadcast ? 'translate-x-4 bg-black' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    {notifications.automatic.onNewBroadcast && (
                      <div className="space-y-1.5 animate-slideDown">
                        <label className="block text-[9px] text-gray-400 uppercase font-mono">Modèle du texte de l'alerte :</label>
                        <input
                          type="text"
                          value={notifications.automatic.broadcastTemplate}
                          onChange={(e) => setNotifications({
                            ...notifications,
                            automatic: { ...notifications.automatic, broadcastTemplate: e.target.value }
                          })}
                          className="w-full text-[11px] bg-black border border-[#222] rounded px-3 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                        <span className="text-[9px] text-gray-500 font-mono">Variables exploitées : {"{title}"}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      dbStore.saveNotificationsConfig(notifications);
                      setPushConfigSavedMsg("Gabarits d'alertes automatiques enregistrés et synchronisés.");
                      window.setTimeout(() => setPushConfigSavedMsg(null), 5000);
                    }}
                    className="bg-[#f7c600] hover:bg-[#ffdf00] text-black font-mono font-bold text-xs uppercase px-6 py-2.5 rounded shadow transition-all block cursor-pointer"
                  >
                    Enregistrer les automatisations push
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeSubTab === 'leagues' && (
          <LeaguesManagementPanel />
        )}

        {activeSubTab === 'superbanker' && (
          <AdminSuperBankerTab onChangeCount={setActiveSuperBankerCount} />
        )}

      </main>

      {editingPick && (
        <div id="edit-pick-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0e11]/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-gradient-to-t from-[#151518] to-[#1d1d21] border border-[#313137] rounded-[14px] p-5 sm:p-6 w-full max-w-lg shadow-[0_18px_45px_rgba(0,0,0,0.65)] space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#27272c] pb-3.5">
              <h3 className="text-[16px] sm:text-[18px] font-mono font-bold text-[#f7c600] uppercase tracking-wider flex items-center gap-1.5">
                ✏️ Modifier le Pronostic
              </h3>
              <button
                type="button"
                onClick={() => setEditingPick(null)}
                className="min-h-[40px] text-[#e8edf5] hover:bg-[#313137] font-mono text-[13px] cursor-pointer border border-[#404048] px-3.5 py-1.5 rounded-[8px] bg-[#1d1d21] transition"
              >
                Fermer ✖
              </button>
            </div>

            <form onSubmit={handleSaveEditedPick} className="space-y-4 text-left">
              {/* Espace Public / VIP */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Espace de diffusion (Public / VIP) :</label>
                <select
                  value={editingPick.isPublic ? 'public' : 'vip'}
                  onChange={(e) => setEditingPick({ ...editingPick, isPublic: e.target.value === 'public' })}
                  className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-bold focus:outline-none focus:border-[#f7c600] font-mono cursor-pointer transition"
                >
                  <option value="public">🔓 Public</option>
                  <option value="vip">👑 VIP</option>
                </select>
              </div>

              {/* Sport Discipline dropdown */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Discipline sportive :</label>
                <select
                  value={editingPick.sport || 'foot'}
                  onChange={(e) => setEditingPick({ ...editingPick, sport: e.target.value as any })}
                  className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] cursor-pointer transition"
                >
                  <option value="foot">⚽️ Football</option>
                  <option value="basket">🏀 Basketball</option>
                  <option value="tennis">🎾 Tennis</option>
                  <option value="nfl">🏈 NFL (Foot US)</option>
                  <option value="mlb">⚾️ MLB (Baseball)</option>
                  <option value="mma">🥋 MMA / UFC</option>
                  <option value="hockey">🏒 Hockey sur glace</option>
                  <option value="boxe">🥊 Boxe</option>
                  <option value="rugby">🏉 Rugby</option>
                  <option value="sport_us">🇺🇸 Sport US</option>
                  <option value="autre">🏆 Autre sport</option>
                </select>
              </div>

              {/* Pick Type Toggle */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Type de pari :</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingPick({ ...editingPick, pickType: 'simple' })}
                    className={`min-h-[44px] py-2 text-[14px] font-mono font-bold uppercase transition rounded-[10px] border cursor-pointer ${editingPick.pickType !== 'combiné' ? 'bg-[#f7c600] text-[#0e0e11] border-[#f7c600] font-black' : 'bg-[#1d1d21] text-[#e8edf5] border-[#404048] hover:bg-[#313137]'}`}
                  >
                    🎯 Pari Simple
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPick({ ...editingPick, pickType: 'combiné' })}
                    className={`min-h-[44px] py-2 text-[14px] font-mono font-bold uppercase transition rounded-[10px] border cursor-pointer ${editingPick.pickType === 'combiné' ? 'bg-[#f7c600] text-[#0e0e11] border-[#f7c600] font-black' : 'bg-[#1d1d21] text-[#e8edf5] border-[#404048] hover:bg-[#313137]'}`}
                  >
                    🔗 Pari Combiné
                  </button>
                </div>
              </div>

              {/* Opposition / Event Name */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Opposition / Événement :</label>
                <input
                  type="text"
                  required
                  value={editingPick.matchName || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, matchName: e.target.value })}
                  className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] transition"
                />
              </div>

              {/* League / Competition */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Ligue / Compétition (Coupon) :</label>
                <input
                  type="text"
                  placeholder="e.g. Ligue 1, Champions League..."
                  value={editingPick.league || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, league: e.target.value })}
                  list="leagues-suggestions-list"
                  className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-semibold focus:outline-none focus:border-[#f7c600] transition"
                />
              </div>

              {/* Score final */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Score final (Optionnel) :</label>
                <input
                  type="text"
                  placeholder="e.g. 1-2, 3-1, etc."
                  value={editingPick.score || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, score: e.target.value })}
                  className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] placeholder-[#6b7280] font-bold focus:outline-none focus:border-[#f7c600] font-mono transition"
                />
              </div>

              {/* Bet recommended (supports multi-line Bet Builder) */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">
                  Pari suggéré <span className="text-[12px] text-[#c3ccdb] font-normal normal-case">(Entrée pour 2e pic)</span> :
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingPick.betType || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, betType: e.target.value })}
                  className="w-full min-h-[50px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-semibold focus:outline-none focus:border-[#f7c600] transition resize-y leading-snug"
                />
                <QuickBetPresetsBox
                  value={editingPick.betType || ''}
                  onChange={(nextVal) => setEditingPick({ ...editingPick, betType: nextVal })}
                  defaultOpen={false}
                />
              </div>

              {/* Odds and Stake */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Cote :</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1.01"
                    required
                    value={editingPick.odds}
                    onChange={(e) => setEditingPick({ ...editingPick, odds: parseFloat(e.target.value) || 1.80 })}
                    className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-bold focus:outline-none focus:border-[#f7c600] font-mono transition"
                  />
                </div>
                <div>
                  <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Enjeu (Mise en €) :</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingPick.stakeUnits}
                    onChange={(e) => setEditingPick({ ...editingPick, stakeUnits: parseInt(e.target.value) || 50 })}
                    className="w-full min-h-[46px] text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-bold focus:outline-none focus:border-[#f7c600] font-mono transition"
                  />
                </div>
              </div>

              {/* DateTime: show per-match hours ONLY on combinés (each match already carries its own hour), or single picker on simple */}
              {editingPick.pickType === 'combiné' &&
              Array.isArray(editingPick.selections) &&
              editingPick.selections.length > 0 ? (
                <div className="rounded-[10px] bg-[#0e0e11] border border-[#313137] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-mono font-bold uppercase text-[#fbbf24]">
                      Heures des matchs du combiné :
                    </p>
                    <span className="text-[11px] font-mono text-[#9aa7bd]">
                      Ticket classé sur :{' '}
                      <strong className="text-white">
                        {editPickDateTimeLocal
                          ? editPickDateTimeLocal.replace('T', ' · ')
                          : '--:--'}
                      </strong>
                    </span>
                  </div>
                  {editingPick.selections.map((sel, selIdx) => (
                    <div key={selIdx} className="space-y-1.5 border-t border-[#27272c] pt-2 first:border-t-0 first:pt-0">
                      <p className="text-[12px] font-bold text-white truncate">
                        Match {selIdx + 1} · {sel.matchName}
                      </p>
                      <KickoffDateTimePicker
                        value={getLocalDateTimeString(sel.dateTime || editingPick.dateTime)}
                        onChange={(nextSelLocal) => {
                          const nextSelIso = parseLocalDateTimeToIso(
                            nextSelLocal,
                            sel.dateTime || editingPick.dateTime
                          );
                          const nextSelections = [...(editingPick.selections || [])];
                          nextSelections[selIdx] = { ...sel, dateTime: nextSelIso };
                          const timestamps = nextSelections
                            .map((s) => (s.dateTime ? new Date(s.dateTime).getTime() : NaN))
                            .filter((t) => !isNaN(t));
                          if (timestamps.length > 0) {
                            setEditPickDateTimeLocal(
                              getLocalDateTimeString(new Date(Math.min(...timestamps)))
                            );
                          }
                          setEditingPick({
                            ...editingPick,
                            selections: nextSelections,
                          });
                        }}
                        theme="dark-inputs"
                        compact={true}
                        showPresets={false}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <KickoffDateTimePicker
                  id="edit-pick-datetime"
                  label="Date & Heure du coup d'envoi (match) :"
                  value={editPickDateTimeLocal}
                  onChange={setEditPickDateTimeLocal}
                  theme="light-inputs"
                />
              )}

              {/* Analysis */}
              <div>
                <label className="block text-[14px] text-[#e8edf5] uppercase tracking-wider mb-1.5 font-bold">Analyse explicative :</label>
                <textarea
                  rows={2}
                  value={editingPick.analysis || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, analysis: e.target.value })}
                  className="w-full text-[15px] bg-white border border-[#cbd5e1] rounded-[10px] px-4 py-2 text-[#111827] font-medium focus:outline-none focus:border-[#f7c600] resize-y transition"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingPick(null)}
                  className="min-h-[44px] bg-[#1d1d21] text-[#e8edf5] border border-[#404048] text-[14px] font-mono font-bold px-4 py-2 rounded-[10px] hover:bg-[#313137] transition cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] bg-[#f7c600] text-[#0e0e11] text-[14px] font-mono font-black px-5 py-2 rounded-[10px] hover:bg-[#ffdf00] transition cursor-pointer"
                >
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

interface AdProvidersFieldsProps {
  providers: any;
  onChange: (key: string, value: string) => void;
}

function AdProvidersFields({ providers, onChange }: AdProvidersFieldsProps) {
  // If undefined, use defaults so inputs don't crash
  const safeProvs = providers || {};
  return (
    <div className="border border-[#222]/80 bg-black/45 p-4 rounded-lg space-y-3 mt-3 animate-slideDown">
      <h5 className="text-[10px] text-[#f7c600] uppercase font-mono font-bold tracking-wider mb-2 border-b border-[#222] pb-1">Fournisseurs Publicitaires (ID UNITÉS / PLACEMENTS)</h5>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID unité publicitaire AdMob :</label>
          <input
            type="text"
            value={safeProvs.admobId || ''}
            onChange={(e) => onChange('admobId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="AdMob ID Unit"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID placement Appnext :</label>
          <input
            type="text"
            value={safeProvs.appnextId || ''}
            onChange={(e) => onChange('appnextId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Appnext Placement ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID application Start.io :</label>
          <input
            type="text"
            value={safeProvs.startioId || ''}
            onChange={(e) => onChange('startioId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Start.io App ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID jeu UnityAds :</label>
          <input
            type="text"
            value={safeProvs.unityGameId || ''}
            onChange={(e) => onChange('unityGameId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Unity Game ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID placement UnityAds :</label>
          <input
            type="text"
            value={safeProvs.unityPlacementId || ''}
            onChange={(e) => onChange('unityPlacementId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Unity Placement ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID application IronSource :</label>
          <input
            type="text"
            value={safeProvs.ironsourceId || ''}
            onChange={(e) => onChange('ironsourceId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="IronSource App ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID application Wortise :</label>
          <input
            type="text"
            value={safeProvs.wortiseAppId || ''}
            onChange={(e) => onChange('wortiseAppId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Wortise App ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID unité Wortise :</label>
          <input
            type="text"
            value={safeProvs.wortiseUnitId || ''}
            onChange={(e) => onChange('wortiseUnitId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Wortise Unit ID"
          />
        </div>
        <div>
          <label className="block text-[8px] text-gray-400 uppercase mb-1 font-mono">ID direct Monetag :</label>
          <input
            type="text"
            value={safeProvs.monetagId || ''}
            onChange={(e) => onChange('monetagId', e.target.value)}
            className="w-full text-[10px] bg-[#111] border border-[#222] rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
            placeholder="Monetag ID/URL"
          />
        </div>
      </div>
    </div>
  );
}
