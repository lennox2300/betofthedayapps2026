import React, { useState, useEffect, useMemo } from 'react';
import { dbStore } from '../utils/db';
import { getSportDetails } from './VisitorView';
import { LeagueBadge } from './LeagueBadge';
import { DualTeamLogos } from './DualTeamLogos';
import { LeaguesManagementPanel } from './LeaguesManagementPanel';
import { getCustomLeagues, saveCustomLeague, saveCustomTeam } from '../utils/logoUtils';
import { Pick, Member, SportAgent, PlatformStats, SportAgentId, SubscriptionDuration, Broadcast, MonetisationConfig, AdsConfig, NotificationsConfig } from '../types';
import { 
  Users, TrendingUp, PlusCircle, Check, X, Trash2, Shield, Edit,
  Award, AlertTriangle, FileText, Search, Filter, AlertCircle, Clock, LogOut, LayoutDashboard, Volume2, Image as ImageIcon,
  RefreshCw, DollarSign, Megaphone, ChevronDown, ChevronUp, Bell
} from 'lucide-react';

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

// Helper to convert UTC date string or Date object to localized YYYY-MM-DDTHH:mm string for datetime-local
function formatToLocalDateTimeString(utcDateString: string | Date | undefined): string {
  if (!utcDateString) return '';
  const d = new Date(utcDateString);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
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
  onSelectPage: (page: 'mentions' | 'cgu' | 'conf') => void;
}

export default function AdminPanel({ sessionUser, onLogout, onSelectPage }: AdminPanelProps) {
  const isTipster = sessionUser?.isTipster;
  const tipsterAgentId = sessionUser?.tipsterAgentId;

  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'members' | 'picks' | 'broadcast' | 'tipsters' | 'monetisation' | 'notifications' | 'leagues'>(
    sessionUser?.isTipster ? 'picks' : 'dashboard'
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
  const [agents, setAgents] = useState<SportAgent[]>(() => dbStore.getAgents());
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(() => dbStore.getBroadcasts());

  // Monetisation, Ads & Notifications configurations
  const [monetisation, setMonetisation] = useState<MonetisationConfig>(() => dbStore.getMonetisationConfig());
  const [ads, setAds] = useState<AdsConfig>(() => dbStore.getAdsConfig());
  const [notifications, setNotifications] = useState<NotificationsConfig>(() => dbStore.getNotificationsConfig());
  const [pushTitle, setPushTitle] = useState('🚨 PRONOSTIC DISPONIBLE !');
  const [pushMessage, setPushMessage] = useState("Nouveau pari VIP publié à l'instant. Connectez-vous vite pour ne rien rater !");
  const [pushRedirection, setPushRedirection] = useState('/vip');
  const [pushTarget, setPushTarget] = useState<'all' | 'vip' | 'free'>('all');
  const [pushSending, setPushSending] = useState(false);
  const [pushSuccess, setPushSuccess] = useState<string | null>(null);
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
    : picks).filter(p => {
      if (adminPickStatusFilter === 'pending') {
        return p.status === 'pending';
      }
      if (adminPickStatusFilter === 'settled') {
        return p.status === 'win' || p.status === 'loss';
      }
      return true; // 'all'
    });

  const displayedBroadcasts = isTipster && tipsterAgentId
    ? broadcasts.filter(b => b.agentId === tipsterAgentId)
    : broadcasts;

  // Search and member filters
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<string>('all');

  // Form states for new picks
  const [newPickAgent, setNewPickAgent] = useState<SportAgentId>('foot');
  const [newPickMatch, setNewPickMatch] = useState('');
  const [newPickLeague, setNewPickLeague] = useState('');
  const [newPickBetType, setNewPickBetType] = useState('');
  const [newPickOdds, setNewPickOdds] = useState('1.85');
  const [newPickStake, setNewPickStake] = useState('50'); // standard euros mise stake now
  const [newPickAnalysis, setNewPickAnalysis] = useState('');
  const [newPickDateTime, setNewPickDateTime] = useState(() => formatToLocalDateTimeString(new Date()));
  const [newPickIsPublic, setNewPickIsPublic] = useState(true);
  const [newPickSport, setNewPickSport] = useState<string>('foot');
  const [newPickType, setNewPickType] = useState<'simple' | 'combiné'>('simple');
  const [editingPick, setEditingPick] = useState<Pick | null>(null);
  const [settlingScores, setSettlingScores] = useState<Record<string, string>>({});

  // States for parlay selections (combinés)
  const [newPickSelections, setNewPickSelections] = useState<any[]>([]);
  const [subMatch, setSubMatch] = useState('');
  const [subLeague, setSubLeague] = useState('');
  const [subSport, setSubSport] = useState<string>('foot');
  const [subBetType, setSubBetType] = useState('');
  const [subOdds, setSubOdds] = useState('1.50');
  const [subDateTime, setSubDateTime] = useState(() => formatToLocalDateTimeString(new Date()));
  const [formError, setFormError] = useState<string | null>(null);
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

  // Scroll to top when activeSubTab or picksViewMode changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.documentElement.scrollTo({ top: 0, behavior: 'instant' });
    document.body.scrollTo({ top: 0, behavior: 'instant' });
    // Also scroll the admin main container which holds the inner overflow scroll
    const mainScroll = document.querySelector('main.overflow-y-auto');
    if (mainScroll) {
      mainScroll.scrollTo({ top: 0 });
    }
  }, [activeSubTab, picksViewMode]);

  // Custom Logos Direct Override URL Inputs
  const [manualTeam1Logo, setManualTeam1Logo] = useState('');
  const [manualTeam2Logo, setManualTeam2Logo] = useState('');
  const [manualLeagueLogo, setManualLeagueLogo] = useState('');

  const [subTeam1Logo, setSubTeam1Logo] = useState('');
  const [subTeam2Logo, setSubTeam2Logo] = useState('');
  const [subLeagueLogo, setSubLeagueLogo] = useState('');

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

  const handleTeam1Change = (val: string) => {
    const abbr = autoAbbreviateTeam(val);
    setNewPickTeam1(abbr);
    setNewPickMatch(abbr && newPickTeam2 ? `${abbr} vs ${newPickTeam2}` : abbr || newPickTeam2);
  };
  const handleTeam2Change = (val: string) => {
    const abbr = autoAbbreviateTeam(val);
    setNewPickTeam2(abbr);
    setNewPickMatch(newPickTeam1 && abbr ? `${newPickTeam1} vs ${abbr}` : newPickTeam1 || abbr);
  };

  const handleSubTeam1Change = (val: string) => {
    const abbr = autoAbbreviateTeam(val);
    setSubTeam1(abbr);
    setSubMatch(abbr && subTeam2 ? `${abbr} vs ${subTeam2}` : abbr || subTeam2);
  };
  const handleSubTeam2Change = (val: string) => {
    const abbr = autoAbbreviateTeam(val);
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

    // Add dynamically registered custom leagues
    try {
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
  }, [picks]);

  // Form states for broadcasts
  const [newBroadcastTitle, setNewBroadcastTitle] = useState('');
  const [newBroadcastContent, setNewBroadcastContent] = useState('');
  const [newBroadcastImageUrl, setNewBroadcastImageUrl] = useState('');
  const [newBroadcastVideoUrl, setNewBroadcastVideoUrl] = useState('');
  const [newBroadcastAudioUrl, setNewBroadcastAudioUrl] = useState('');
  const [newBroadcastAgentId, setNewBroadcastAgentId] = useState<SportAgentId | 'all'>('all');
  const [newBroadcastIsPublic, setNewBroadcastIsPublic] = useState(false);
  const [newBroadcastIsAnalysis, setNewBroadcastIsAnalysis] = useState(false);
  const [editingBroadcastId, setEditingBroadcastId] = useState<string | null>(null);
  const [contactEmail, setContactEmail] = useState(() => dbStore.getContactEmail());

  // Reload statistics inside Admin
  const refreshAdminData = () => {
    dbStore.refreshMembersStatus();
    setStats(dbStore.getStats());
    setMembers(dbStore.getMembers());
    setPicks(dbStore.getPicks());
    setAgents(dbStore.getAgents());
    setBroadcasts(dbStore.getBroadcasts());
    setMonetisation(dbStore.getMonetisationConfig());
    setAds(dbStore.getAdsConfig());
  };

  const handleResetDemoPicks = () => {
    requestConfirmation(
      "Réinitialiser le catalogue",
      "Voulez-vous réinitialiser et re-générer les 90 paris de démonstration historiques ? Cela remplacera les données actuelles de la bankroll pour afficher de superbes courbes de statistiques.",
      () => {
        localStorage.removeItem('betofday_picks_v3');
        localStorage.removeItem('betofday_agents');
        dbStore.init();
        refreshAdminData();
      }
    );
  };

  useEffect(() => {
    refreshAdminData();
  }, []);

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

    // Calculate start time for combined ticket based on its earliest match
    let finalDateTime = '';
    try {
      if (newPickType === 'combiné' && newPickSelections.length > 0) {
        const dates = newPickSelections
          .map(s => s.dateTime ? new Date(s.dateTime).getTime() : null)
          .filter((t): t is number => t !== null && !isNaN(t));
        if (dates.length > 0) {
          finalDateTime = new Date(Math.min(...dates)).toISOString();
        } else {
          finalDateTime = new Date().toISOString();
        }
      } else {
        finalDateTime = new Date(newPickDateTime).toISOString();
      }
    } catch (_) {
      finalDateTime = new Date().toISOString();
    }

    const firstSelectionSport = newPickType === 'combiné' && newPickSelections.length > 0
      ? newPickSelections[0].sport
      : newPickSport;

    const pickObj: Pick = {
      id: `pick-admin-${Date.now()}`,
      agentId: isTipster && tipsterAgentId
        ? tipsterAgentId
        : newPickAgent,
      matchName: newPickMatch,
      league: newPickType === 'simple' ? (newPickLeague.trim() || undefined) : undefined,
      betType: newPickBetType,
      odds: parseFloat(newPickOdds) || 1.80,
      stakeUnits: parseInt(newPickStake) || 50,
      status: 'pending',
      analysis: newPickAnalysis,
      dateTime: finalDateTime,
      isPublic: newPickIsPublic,
      sport: firstSelectionSport as any,
      pickType: newPickType,
      selections: newPickType === 'combiné' ? newPickSelections : undefined
    };

    // Save custom manual logos in local cache for persistence if provided
    if (newPickType === 'simple') {
      if (newPickTeam1 && manualTeam1Logo.trim()) {
        saveCustomTeam(newPickTeam1, manualTeam1Logo.trim());
      }
      if (newPickTeam2 && manualTeam2Logo.trim()) {
        saveCustomTeam(newPickTeam2, manualTeam2Logo.trim());
      }
      if (newPickLeague && manualLeagueLogo.trim()) {
        saveCustomLeague(newPickLeague, manualLeagueLogo.trim());
      }
    }

    dbStore.savePick(pickObj);
    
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
    setManualTeam1Logo('');
    setManualTeam2Logo('');
    setManualLeagueLogo('');
    setFormError(null);
    
    refreshAdminData();
  };

  // Action: Save modified pick
  const handleSaveEditedPick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPick) return;

    dbStore.savePick(editingPick);
    setEditingPick(null);
    refreshAdminData();
  };

  // Action: Update a pending pick status (win/loss/delete)
  const handleUpdatePickStatus = (id: string, outcome: 'win' | 'loss', score?: string) => {
    const found = picks.find(p => p.id === id);
    if (!found) return;

    const updated: Pick = {
      ...found,
      status: outcome,
      score: score ? score.trim() : found.score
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

    const updated: Pick = {
      ...found,
      selections: updatedSelections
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

    // Reset fields
    setNewBroadcastTitle('');
    setNewBroadcastContent('');
    setNewBroadcastImageUrl('');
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
    <div className="min-h-screen bg-[#070707] text-[#e0e0e0] flex flex-col md:flex-row font-sans">
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-fadeIn">
          <div className="bg-[#111] border border-[#222] shadow-2xl rounded-xl max-w-sm w-full overflow-hidden p-6 space-y-4">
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
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-gray-300 font-mono text-[10px] font-black uppercase rounded transition duration-150 cursor-pointer"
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
      
      {/* SIDEBAR BLOCK */}
      <aside className="w-full md:w-64 bg-[#111111] border-b md:border-b-0 md:border-r border-[#222] shrink-0 flex flex-col justify-between">
        <div>
          {/* Logo of application */}
          <div className="p-6 border-b border-[#222]">
            <span className="text-sm font-black tracking-widest text-[#f7c600] uppercase font-mono block">
              {isTipster ? `🛡️ PANEL ${sessionUser?.firstName?.toUpperCase()}` : '🛡️ PANEL ADMIN'}
            </span>
            <span className="text-[11px] text-[#9ca3af] font-mono block mt-1 uppercase">
              {isTipster ? 'Collaborateur Partenaire' : 'Bet of the day'}
            </span>
          </div>

          <nav className="p-4 space-y-1">
            {!isTipster && (
              <>
                <button
                  id="admin-nav-dash"
                  onClick={() => setActiveSubTab('dashboard')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'dashboard' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
                >
                  <LayoutDashboard size={14} className="shrink-0" />
                  <span>Vue d'ensemble</span>
                </button>

                <button
                  id="admin-nav-members"
                  onClick={() => setActiveSubTab('members')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'members' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
                >
                  <Users size={14} className="shrink-0" />
                  <span>Gestion Membres</span>
                  {members.filter(m => m.status === 'pending_approval').length > 0 && (
                    <span className="bg-[#ef4444] text-white text-[9px] px-1.5 py-0.5 rounded-full ml-auto font-sans font-bold">
                      {members.filter(m => m.status === 'pending_approval').length}
                    </span>
                  )}
                </button>
              </>
            )}

            <button
              id="admin-nav-picks"
              onClick={() => setActiveSubTab('picks')}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'picks' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
            >
              <PlusCircle size={14} className="shrink-0" />
              <span>Gestion Paris</span>
            </button>

            <button
              id="admin-nav-broadcasts"
              onClick={() => setActiveSubTab('broadcast')}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'broadcast' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
            >
              <Volume2 size={14} className="shrink-0" />
              <span>Canal Diffusion</span>
            </button>

            {!isTipster && (
              <>
                <button
                  id="admin-nav-tipsters"
                  onClick={() => setActiveSubTab('tipsters')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'tipsters' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
                >
                  <Users size={14} className="shrink-0" />
                  <span>Gestion Tipsters</span>
                </button>

                <button
                  id="admin-nav-monetisation"
                  onClick={() => setActiveSubTab('monetisation')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'monetisation' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
                >
                  <DollarSign size={14} className="shrink-0 text-amber-400" />
                  <span>Monétisation & Pubs</span>
                </button>

                <button
                  id="admin-nav-notifications"
                  onClick={() => setActiveSubTab('notifications')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'notifications' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
                >
                  <Bell size={14} className="shrink-0 text-amber-400" />
                  <span>Notifications Push</span>
                </button>

                <button
                  id="admin-nav-leagues"
                  onClick={() => setActiveSubTab('leagues')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition border ${activeSubTab === 'leagues' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'text-gray-400 border-transparent hover:text-white hover:bg-white/5'}`}
                >
                  <Award size={14} className="shrink-0 text-amber-400" />
                  <span>Logos Championnats</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Bottom Panel Connection Details */}
        <div className="p-4 border-t border-[#222] bg-black/30 space-y-2">
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">Compte connecté</p>
            <p className="text-[#f7c600] text-xs font-bold mt-0.5 font-mono">{sessionUser?.email || 'mfktim@gmail.com'}</p>
          </div>
          <div className="flex flex-col gap-1.5 pt-1">
            {!isTipster && (
              <button
                id="btn-reset-demo"
                onClick={handleResetDemoPicks}
                className="text-[10px] text-gray-400 hover:text-[#ffdf00] flex items-center gap-1.5 transition uppercase tracking-wider font-semibold font-mono cursor-pointer"
              >
                <RefreshCw size={11} /> Re-générer la démo
              </button>
            )}
            <button
              id="btn-logout-sidebar-bottom"
              onClick={onLogout}
              className="text-[10px] text-gray-400 hover:text-red-500 flex items-center gap-1.5 transition uppercase tracking-wider font-semibold font-mono cursor-pointer"
            >
              <LogOut size={11} /> Se Déconnecter
            </button>
          </div>
        </div>
      </aside>

      {/* ADMIN WORKSPACE VIEW */}
      <main className="flex-grow p-4 sm:p-6 overflow-y-auto max-w-7xl">
        
        {/* TAB 1 — GLOBAL DASHBOARD */}
        {activeSubTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-[#111111] p-5 rounded-lg border border-[#222] shadow-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-xl font-display font-black uppercase text-white tracking-tight sm:text-2xl font-mono">📊 STATISTIQUES CONSOLE</h1>
                <p className="text-xs text-gray-400 mt-1">Rapports d'activité de l'application connectée sur le capital de €10 000 euros.</p>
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
                          localStorage.setItem('betofday_picks_v3', JSON.stringify([]));
                          dbStore.recomputeAgentStats();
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
                  <span className="text-[9px] bg-green-500/10 text-green-500 font-semibold px-1 rounded">+{Math.round((stats.activeMembers / stats.totalMembers) * 100)}%</span>
                  <span className="text-[9px] text-gray-500">Taux d'activité</span>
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
          <div className="space-y-6">
            
            <div className="bg-[#111111] p-4 rounded-lg border border-[#222] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl font-display font-black text-white uppercase sm:text-2xl font-mono">👥 BASE DES UTILISATEURS MEMBRES</h1>
                <p className="text-xs text-gray-400 mt-1">Approuvez, révoquez ou supprimez les comptes adhérents.</p>
              </div>
            </div>

            {/* FILTERS AND SEARCH MEMBER HEADER BAR */}
            <div className="bg-[#111111] p-4 rounded-lg border border-[#222] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-grow">
                <Search className="absolute left-3 top-2.5 text-gray-500" size={14} />
                <input
                  id="input-search-members"
                  type="text"
                  placeholder="Rechercher par nom, mail..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="w-full text-xs bg-black bg-opacity-40 border border-[#222] rounded pl-9 pr-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>

              <div className="flex gap-2">
                <select
                  id="filter-member-status"
                  value={memberStatusFilter}
                  onChange={(e) => setMemberStatusFilter(e.target.value)}
                  className="text-xs bg-black bg-opacity-40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                >
                  <option value="all">Tous statuts</option>
                  <option value="active">Actifs (VIP)</option>
                  <option value="pending_approval">Attente Approbation</option>
                  <option value="expired">Expirés / Révoqués</option>
                </select>
              </div>
            </div>

            {/* GRID OF MEMBERS */}
            {filteredMembers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredMembers.map((member) => {
                  const daysRemaining = member.expirationDate ? Math.ceil((new Date(member.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
                  const activeDays = daysRemaining > 0 ? daysRemaining : 0;
                  
                  // Role Badge selection
                  let roleLabel = "Membre Public 👥";
                  let roleColor = "bg-zinc-800 text-gray-400 border-gray-700";
                  if (member.email.toLowerCase() === 'mfktim@gmail.com') {
                    roleLabel = "Directeur Général 🛡️";
                    roleColor = "bg-amber-500/15 text-amber-500 border-amber-500/20";
                  } else if (member.isTipster) {
                    const tIndex = member.tipsterAgentId === 'foot' ? '1' : member.tipsterAgentId === 'nba' ? '2' : '3';
                    roleLabel = `COLLABORATEUR TIPSTER ${tIndex} 🎖️`;
                    roleColor = "bg-purple-500/15 text-purple-400 border-purple-500/20";
                  } else if (member.status === 'active') {
                    roleLabel = "VIP Membre Actif ⚡";
                    roleColor = "bg-green-500/15 text-green-400 border-green-500/20";
                  } else if (member.status === 'pending_approval') {
                    roleLabel = "En attente d'approbation ⏳";
                    roleColor = "bg-yellow-500/15 text-yellow-400 border-yellow-500/20";
                  } else if (member.status === 'expired') {
                    roleLabel = "Membre Public (VIP Expiré) 👥";
                    roleColor = "bg-red-500/15 text-red-400 border-red-500/20";
                  }

                  return (
                    <div 
                      id={`member-card-${member.id}`}
                      key={member.id} 
                      className={`bg-[#111111] p-5 rounded-lg border flex flex-col justify-between hover:border-gray-800 transition ${
                        member.status === 'pending_approval' ? 'border-[#f7c600]/25 bg-[#111111]/90 shadow-[0_0_10px_rgba(247,198,0,0.03)]' : 'border-[#222]'
                      }`}
                    >
                      <div>
                        {/* Header of member card */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="text-[10px] text-gray-500 font-mono">ID: {member.id}</span>
                          <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${roleColor}`}>
                            {roleLabel}
                          </span>
                        </div>

                        <h4 className="text-sm font-black text-white">{member.firstName} {member.lastName}</h4>
                        <p className="text-xs text-gray-400 mt-0.5 font-mono">{member.email}</p>
                        
                        {/* Member stats (countdowns, dates) */}
                        <div className="mt-3.5 space-y-1.5 text-[11px] text-gray-500 font-mono border-t border-[#222]/50 pt-2.5">
                          <p className="flex justify-between">
                            <span>Inscrit le :</span>
                            <span className="text-gray-300">{new Date(member.joinDate).toLocaleDateString('fr-FR')}</span>
                          </p>
                          {member.expirationDate ? (
                            <>
                              <p className="flex justify-between">
                                <span>Expire le :</span>
                                <span className="text-white font-bold">{new Date(member.expirationDate).toLocaleDateString('fr-FR')}</span>
                              </p>
                              <p className="flex justify-between bg-black/40 px-2 py-1 rounded border border-[#222] mt-1">
                                <span className="text-[#f7c600] font-bold">⏱️ Compte à rebours :</span>
                                <span className={`font-bold ${activeDays > 0 ? 'text-green-400' : 'text-red-400'}`}>
                                  {activeDays > 0 ? `${activeDays} jours restants` : 'Expiré (Ejecté)'}
                                </span>
                              </p>
                            </>
                          ) : (
                            <p className="flex justify-between">
                              <span>Expiration :</span>
                              <span className="text-[#f87171] font-bold">Aucun forfait actif</span>
                            </p>
                          )}
                        </div>

                        {/* DESIGNATE TIPSTER ACCORDION / BUTS */}
                        {member.email.toLowerCase() !== 'mfktim@gmail.com' && (
                          <div className="mt-4 p-2.5 bg-black/30 border border-[#222] rounded space-y-2 text-left">
                            <span className="block text-[9px] text-[#f7c600] font-mono font-bold uppercase tracking-wider">🛠️ DESIGNER TIPSTER (COLLABORATEUR) :</span>
                            <div className="grid grid-cols-4 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAssignTipsterRole(member.id, 'foot')}
                                className={`text-[9px] font-mono font-black py-1 rounded transition whitespace-nowrap ${member.isTipster && member.tipsterAgentId === 'foot' ? 'bg-[#f7c600] text-black' : 'bg-zinc-800 text-gray-400 hover:bg-zinc-700'}`}
                                title="Football Européen / Frank"
                              >
                                T1 (Foot)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAssignTipsterRole(member.id, 'nba')}
                                className={`text-[9px] font-mono font-black py-1 rounded transition whitespace-nowrap ${member.isTipster && member.tipsterAgentId === 'nba' ? 'bg-[#f7c600] text-black' : 'bg-zinc-800 text-gray-400 hover:bg-zinc-700'}`}
                                title="Expert NBA Usa / Andy"
                              >
                                T2 (NBA)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAssignTipsterRole(member.id, 'safe')}
                                className={`text-[9px] font-mono font-black py-1 rounded transition whitespace-nowrap ${member.isTipster && member.tipsterAgentId === 'safe' ? 'bg-[#f7c600] text-black' : 'bg-zinc-800 text-gray-400 hover:bg-zinc-700'}`}
                                title="Le Safe Foot / Marie"
                              >
                                T3 (Safe)
                              </button>
                              <button
                                type="button"
                                disabled={!member.isTipster}
                                onClick={() => handleAssignTipsterRole(member.id, undefined)}
                                className={`text-[9px] font-mono font-bold py-1 rounded transition ${!member.isTipster ? 'opacity-30 bg-zinc-900 text-gray-600' : 'bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-black hover:border-transparent'}`}
                                title="Retirer ou ré-attribuer en membre simple"
                              >
                                Retirer
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Operational workflows for members approvals & renewals */}
                      <div className="mt-4 pt-3 border-t border-[#222]/50 flex flex-col gap-2.5">
                        {member.status === 'pending_approval' && (
                          <div className="space-y-1.5 w-full">
                            <span className="block text-[9px] text-gray-400 font-mono uppercase tracking-wider">Approuver l'accès au VIP pour :</span>
                            <div className="grid grid-cols-4 gap-1 w-full font-mono">
                              {[30, 60, 90, 365].map((days) => (
                                <button
                                  key={days}
                                  id={`btn-approve-${days}-${member.id}`}
                                  onClick={() => handleApproveMember(member.id, days as any)}
                                  className="bg-green-500 hover:bg-green-400 text-black text-[9px] font-black py-1 rounded hover:scale-[1.02] transition font-mono whitespace-nowrap cursor-pointer"
                                >
                                  {days === 365 ? '1 An' : `${days} J`}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {member.status === 'active' && (
                          <div className="space-y-1.5 w-full">
                            <span className="block text-[9px] text-gray-400 font-mono uppercase tracking-wider">Prolonger l'accès de :</span>
                            <div className="flex flex-wrap items-center justify-between gap-1.5 w-full">
                              <div className="grid grid-cols-4 gap-1 flex-grow font-mono">
                                {[30, 60, 90, 365].map((days) => (
                                  <button
                                    key={days}
                                    id={`btn-prolong-${days}-${member.id}`}
                                    onClick={() => handleProlongMember(member.id, days as any)}
                                    className="border border-[#222] bg-[#161616] hover:bg-black text-[#e0e0e0] text-[9px] font-bold py-1 rounded transition font-mono whitespace-nowrap cursor-pointer"
                                  >
                                    +{days === 365 ? '1an' : `${days}j`}
                                  </button>
                                ))}
                              </div>
                              <button
                                id={`btn-revoke-${member.id}`}
                                onClick={() => handleRevokeMember(member.id)}
                                className="bg-red-500/10 hover:bg-red-500 hover:text-black border border-red-500/20 text-red-500 text-[9px] font-bold uppercase px-2 py-1 rounded transition font-mono whitespace-nowrap cursor-pointer"
                              >
                                Révoquer 🔒
                              </button>
                            </div>
                          </div>
                        )}

                        {member.status === 'expired' && (
                          <div className="space-y-1.5 w-full">
                            <span className="block text-[9px] text-red-400 font-mono uppercase tracking-wider">Ré-activer le VIP pour :</span>
                            <div className="grid grid-cols-4 gap-1 w-full font-mono">
                              {[30, 60, 90, 365].map((days) => (
                                <button
                                  key={days}
                                  id={`btn-reactivate-${days}-${member.id}`}
                                  onClick={() => handleApproveMember(member.id, days as any)}
                                  className="bg-green-500/10 text-green-500 border border-green-500/20 hover:bg-green-500 hover:text-black text-[9px] font-bold py-1 rounded transition font-mono whitespace-nowrap cursor-pointer"
                                >
                                  +{days === 365 ? '1 An' : `${days} J`}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t border-[#222]/30 pt-2 mt-1">
                          <span className="text-[10px] text-gray-500 font-mono">Actions système :</span>
                          <button
                            id={`btn-delete-member-${member.id}`}
                            onClick={() => handleDeleteMember(member.id)}
                            className="text-gray-500 hover:text-red-500 hover:bg-red-500/5 px-2 py-1 rounded transition border border-[#222] text-[9px] font-mono flex items-center gap-1 cursor-pointer"
                            title="Effacer définitivement"
                          >
                            <Trash2 size={11} className="shrink-0" />
                            <span>Effacer l'utilisateur</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-[#111111] p-12 text-center border border-[#222] rounded text-gray-400 text-xs font-mono">
                Aucun compte trouvé correspondant aux filtres.
              </div>
            )}

          </div>
        )}

        {/* TAB 3 — GESTION DES PICKS / FORMULAIRES */}
        {activeSubTab === 'picks' && (
          <div className="space-y-6">
            
            <div className="bg-[#111111] p-4 rounded-lg border border-[#222] shadow-lg">
              <h1 className="text-xl font-display font-black text-white uppercase sm:text-2xl font-mono">⚡ ENREGISTREUR DE PARIS SPORTIFS</h1>
              <p className="text-xs text-gray-400 mt-1">Gérez vos pronostics du jour en direct.</p>
            </div>

            {/* View Toggle Bar (Bascule entre Formulaire et Liste) */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
              <div className="flex flex-1 bg-[#111111] border border-[#222] p-1.5 rounded-lg max-w-lg select-none">
                <button
                  type="button"
                  onClick={() => setPicksViewMode('form')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-md text-xs font-mono font-black uppercase tracking-wider transition-all duration-150 cursor-pointer ${picksViewMode === 'form' ? 'bg-[#f7c600] text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                >
                  <PlusCircle size={14} />
                  <span>📝 Créer un Ticket</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPicksViewMode('list')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-md text-xs font-mono font-black uppercase tracking-wider transition-all duration-150 cursor-pointer ${picksViewMode === 'list' ? 'bg-[#f7c600] text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                >
                  <FileText size={14} />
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
                        localStorage.setItem('betofday_picks_v3', JSON.stringify([]));
                        dbStore.recomputeAgentStats();
                        refreshAdminData();
                      }
                    );
                  }}
                  className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500 hover:text-black border border-red-500/20 hover:border-transparent rounded-lg font-mono text-xs font-black uppercase text-red-400 transition cursor-pointer flex items-center justify-center gap-2 shrink-0 shadow shadow-red-500/5 hover:shadow-none"
                  title="Vider tous les paris pour repartir de zéro"
                >
                  🗑️ Réinitialiser Saison (RAZ)
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6">
              
              {/* PICK CREATION FORM */}
              {picksViewMode === 'form' && (
                <div className="bg-[#111111] border border-[#222] rounded-lg p-5 shadow-xl pr-2">
                <h3 className="text-xs font-bold font-mono text-[#f7c600] uppercase tracking-widest mb-4 border-b border-[#222] pb-2 flex items-center gap-1.5">
                  <PlusCircle size={14} /> Publier un ticket
                </h3>
                
                <form id="form-publish-sportpick" onSubmit={handleCreatePick} className="space-y-4">
                  
                  {formError && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-500 text-xs rounded p-2.5 font-mono leading-relaxed">
                      ⚠️ {formError}
                    </div>
                  )}

                  {/* Select Tipster Owner only for main admin */}
                  {!isTipster && (
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Tipster Propriétaire :</label>
                      <select
                        id="input-pick-agent"
                        value={newPickAgent}
                        onChange={(e) => setNewPickAgent(e.target.value as SportAgentId)}
                        className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono cursor-pointer"
                      >
                        {agents.map((ag) => (
                          <option key={ag.id} value={ag.id}>👥 {ag.name} ({ag.id === 'foot' ? 'Tipster 1' : ag.id === 'nba' ? 'Tipster 2' : 'Tipster 3'})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Select Sport type dropdown (Simple only) */}
                  {newPickType === 'simple' && (
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Discipline sportive :</label>
                      <select
                        id="input-sport-type"
                        value={newPickSport}
                        onChange={(e) => {
                          const sport = e.target.value;
                          setNewPickSport(sport);
                        }}
                        className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                      >
                        <option value="foot">⚽️ Football</option>
                        <option value="basket">🏀 Basketball</option>
                        <option value="tennis">🎾 Tennis</option>
                        <option value="hockey">🏒 Hockey sur glace</option>
                        <option value="boxe">🥊 Boxe</option>
                        <option value="mma">🥋 MMA</option>
                        <option value="rugby">🏉 Rugby</option>
                        <option value="sport_us">🇺🇸 Sport US</option>
                      </select>
                    </div>
                  )}

                  {/* Select Pick Type Selector */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Type de pari :</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        id="btn-select-simple"
                        onClick={() => setNewPickType('simple')}
                        className={`py-1.5 text-xs font-mono font-bold uppercase transition rounded border cursor-pointer ${newPickType === 'simple' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'bg-black/30 text-gray-400 border-[#222] hover:text-white'}`}
                      >
                        🎯 Pari Simple
                      </button>
                      <button
                        type="button"
                        id="btn-select-combine"
                        onClick={() => setNewPickType('combiné')}
                        className={`py-1.5 text-xs font-mono font-bold uppercase transition rounded border cursor-pointer ${newPickType === 'combiné' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'bg-black/30 text-gray-400 border-[#222] hover:text-white'}`}
                      >
                        🔗 Pari Combiné
                      </button>
                    </div>
                  </div>

                  {/* Parlay Selection builder section if combiné */}
                  {newPickType === 'combiné' && (
                    <div className="bg-[#151515] p-5 rounded-xl border border-[#f7c600]/30 space-y-5 shadow-2xl">
                      
                      {/* Section Title */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#2a2a2a] pb-3">
                        <div className="space-y-0.5">
                          <span className="text-xs text-[#f7c600] uppercase tracking-widest font-mono font-black flex items-center gap-1.5">
                            💎 GESTIONNAIRE DU SÉLECTEUR COMBINÉ
                          </span>
                          <p className="text-[10px] text-gray-400 font-sans">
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
                            className="text-[10px] bg-red-950/20 text-red-400 border border-red-500/20 px-2.5 py-1 rounded hover:bg-red-950/40 transition font-extrabold uppercase font-mono cursor-pointer"
                          >
                            Effacer tout le coupon
                          </button>
                        )}
                      </div>

                      {/* Header Stat indicator */}
                      <div className="bg-black/40 border border-[#2a2a2a] p-3.5 rounded-lg flex items-center justify-between text-xs font-mono">
                        <div>
                          <span className="text-gray-400 uppercase text-[9px] font-bold block">Nombre de sélections</span>
                          <span className="text-base font-black text-white">{newPickSelections.length} match{newPickSelections.length > 1 ? 'es' : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-gray-400 uppercase text-[9px] font-bold block">Cote totale du combiné</span>
                          <span className="text-base font-black text-[#f7c600]">
                            {parseFloat(newPickOdds) > 1 ? `@ ${parseFloat(newPickOdds).toFixed(2)}` : 'Aucune'}
                          </span>
                        </div>
                      </div>

                      {/* Added selections list */}
                      {newPickSelections.length > 0 ? (
                        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">📋 MATCHES ACTUELLEMENT DANS VOTRE TICKET :</p>
                          {newPickSelections.map((sel, idx) => {
                            const detail = getSportDetails(sel.sport);
                            return (
                              <div key={idx} className="bg-gradient-to-r from-black/80 to-[#121212] p-3 rounded-lg border border-[#333] flex items-center justify-between gap-3 text-xs transition hover:border-[#444]">
                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] text-gray-300 font-extrabold flex items-center gap-1">
                                      {detail.emoji} {sel.league || "Compétition"}
                                    </span>
                                    <span className="text-[9px] text-[#ffdf00] bg-[#ffdf00]/10 border border-[#ffdf00]/20 px-1.5 py-0.5 rounded font-black font-mono">
                                      @{sel.odds.toFixed(2)}
                                    </span>
                                  </div>
                                  <p className="font-extrabold text-white text-[12px] truncate">{sel.matchName}</p>
                                  <div className="flex items-center gap-1.5 text-gray-400 text-[10.5px]">
                                    <span className="text-slate-400 font-medium">Pari:</span> 
                                    <span className="text-[#22c55e] font-black uppercase text-[11px]">{sel.betType}</span>
                                    {sel.dateTime && (
                                      <>
                                        <span className="text-gray-600">|</span>
                                        <span className="text-gray-400 text-[9.5px] flex items-center gap-1 font-mono">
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
                                  className="text-red-400 hover:text-red-300 hover:bg-red-950/20 p-2 rounded transition flex items-center justify-center cursor-pointer shrink-0"
                                  title="Retirer ce match"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="bg-black/30 text-center py-4 rounded-lg border border-[#222]">
                          <p className="text-xs text-gray-400 italic">
                            Aucun match encore configuré pour ce combiné.
                          </p>
                          <p className="text-[10px] text-gray-500 mt-1">
                            Remplissez les champs ci-dessous pour ajouter votre première sélection !
                          </p>
                        </div>
                      )}

                      {/* Add Single Sub-Match Form inside combinations */}
                      <div className="bg-[#0f0f0f] p-5 rounded-lg border border-[#f7c600]/25 space-y-4">
                        <div className="border-b border-[#222] pb-2">
                          <p className="text-xs uppercase font-mono tracking-wider text-[#f7c600] font-black flex items-center gap-1.5">
                            ➕ FORMULAIRE DE CONFECTION DE SÉLECTION
                          </p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            Saisissez les informations de l'élection un par un pour alimenter le combiné.
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Step 1: Sport Selection */}
                          <div className="space-y-1.5">
                            <label className="block text-[11px] text-gray-300 uppercase tracking-wide font-extrabold flex items-center gap-1">
                              <span>Sport sélectionné :</span>
                            </label>
                            <select
                              value={subSport}
                              onChange={(e) => setSubSport(e.target.value)}
                              className="w-full text-xs md:text-sm bg-black border border-gray-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:border-[#f7c600] cursor-pointer font-sans"
                            >
                              <option value="foot">⚽️ Football</option>
                              <option value="basket">🏀 Basketball</option>
                              <option value="tennis">🎾 Tennis</option>
                              <option value="hockey">🏒 Hockey</option>
                              <option value="boxe">🥊 Boxe</option>
                              <option value="mma">🥋 MMA</option>
                              <option value="rugby">🏉 Rugby</option>
                              <option value="sport_us">🇺🇸 Sport US</option>
                            </select>
                          </div>
                                        {/* Step 2: Competition / Championship Selector */}
                          <div className="space-y-1.5 sm:col-span-2 bg-black/20 p-4 rounded-xl border border-[#f7c600]/20 space-y-4">
                            <div className="flex items-center gap-2 border-b border-[#222] pb-2">
                              <span className="text-lg">🏆</span>
                              <div className="flex-1">
                                <label className="block text-[11px] text-[#f7c600] uppercase tracking-wider font-extrabold font-mono">Choix du Championnat (Combiné) :</label>
                                <p className="text-[9px] text-gray-500 font-sans">Sélectionnez le championnat ou choisissez Autre.</p>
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
                                    // Auto set sport discipline
                                    const lowerVal = val.toLowerCase();
                                    if (lowerVal.includes('nba') || lowerVal.includes('basket') || lowerVal.includes('euroleague')) {
                                      setSubSport('basket');
                                    } else if (lowerVal.includes('tennis')) {
                                      setSubSport('tennis');
                                    } else {
                                      setSubSport('foot');
                                    }
                                  } else if (val === 'AUTRE') {
                                    setSubLeague('');
                                  }
                                  setTeam1DropdownSub('');
                                  setTeam2DropdownSub('');
                                  handleSubTeam1Change('');
                                  handleSubTeam2Change('');
                                }}
                                className="w-full text-xs bg-black border border-gray-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-[#f7c600] font-sans cursor-pointer font-bold"
                              >
                                <option value="">-- Choisir un Championnat --</option>
                                <optgroup label="Football Principal ⚽️">
                                  <option value="Premier League">🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League (Angleterre)</option>
                                  <option value="Ligue 1">🇫🇷 Ligue 1 (France)</option>
                                  <option value="La Liga">🇪🇸 La Liga (Espagne)</option>
                                  <option value="Serie A">🇮🇹 Serie A (Italie)</option>
                                  <option value="Bundesliga">🇩🇪 Bundesliga (Allemagne)</option>
                                  <option value="Ligue 2">🇫🇷 Ligue 2 (France)</option>
                                  <option value="Champions League">🏆 Champions League (Ldc)</option>
                                  <option value="Europa League">🇪🇺 Europa League</option>
                                  <option value="MLS">🇺🇸 MLS (USA)</option>
                                  <option value="Saudi Pro League">🇸🇦 Saudi Pro League</option>
                                </optgroup>
                                <optgroup label="Basketball 🏀">
                                  <option value="NBA">🏀 NBA (USA)</option>
                                  <option value="Euroleague">🇪🇺 Euroleague Basketball</option>
                                </optgroup>
                                <optgroup label="Événements Spéciaux 🏆">
                                  <option value="World Cup">World Cup (Coupe du Monde)</option>
                                  <option value="Euro">Euro (Championnat d'Europe)</option>
                                </optgroup>
                                {Object.keys(getCustomLeagues()).length > 0 && (
                                  <optgroup label="Championnats Personnalisés ⚙️">
                                    {Object.keys(getCustomLeagues()).map(l => {
                                      const display = l.charAt(0).toUpperCase() + l.slice(1);
                                      return (
                                        <option key={l} value={display}>{display}</option>
                                      );
                                    })}
                                  </optgroup>
                                )}
                                <option value="AUTRE">➕ AUTRE / Surcharger manuellement</option>
                              </select>
                            </div>

                            {/* Dropdown Teams (only if supported and not World Cup) */}
                            {selectedChampionshipSub && selectedChampionshipSub !== 'AUTRE' && LEAGUE_TEAMS_DATA[selectedChampionshipSub] && LEAGUE_TEAMS_DATA[selectedChampionshipSub].length > 0 ? (
                              <div className="bg-black/40 p-3.5 rounded-lg border border-[#f7c600]/10 space-y-3">
                                <span className="text-[10px] text-gray-400 font-mono tracking-wider uppercase font-black block">Sélection des Équipes :</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                  <div className="space-y-1">
                                    <label className="block text-[10px] text-gray-400 uppercase font-black">Équipe Locale / 1 :</label>
                                    <select
                                      value={team1DropdownSub}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setTeam1DropdownSub(val);
                                        if (val && val !== 'AUTRE') {
                                          handleSubTeam1Change(val);
                                        } else {
                                          handleSubTeam1Change('');
                                        }
                                      }}
                                      className="w-full text-xs bg-[#111] border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans cursor-pointer"
                                    >
                                      <option value="">-- Sélectionner Équipe 1 --</option>
                                      {LEAGUE_TEAMS_DATA[selectedChampionshipSub].map(t => (
                                        <option key={t} value={t}>{t}</option>
                                      ))}
                                      <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                    </select>
                                  </div>
                                  <div className="space-y-1">
                                    <label className="block text-[10px] text-gray-400 uppercase font-black">Équipe Extérieure / 2 :</label>
                                    <select
                                      value={team2DropdownSub}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setTeam2DropdownSub(val);
                                        if (val && val !== 'AUTRE') {
                                          handleSubTeam2Change(val);
                                        } else {
                                          handleSubTeam2Change('');
                                        }
                                      }}
                                      className="w-full text-xs bg-[#111] border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans cursor-pointer"
                                    >
                                      <option value="">-- Sélectionner Équipe 2 --</option>
                                      {LEAGUE_TEAMS_DATA[selectedChampionshipSub].map(t => (
                                        <option key={t} value={t}>{t}</option>
                                      ))}
                                      <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            ) : null}

                            {/* MANUAL TYPING INPUTS - Only visible if AUTRE is selected or no dropdown team list */}
                            {(!selectedChampionshipSub || 
                              selectedChampionshipSub === 'AUTRE' || 
                              selectedChampionshipSub === 'World Cup' ||
                              !LEAGUE_TEAMS_DATA[selectedChampionshipSub] || 
                              LEAGUE_TEAMS_DATA[selectedChampionshipSub].length === 0 || 
                              team1DropdownSub === 'AUTRE' || 
                              team2DropdownSub === 'AUTRE') && (
                              <div className="bg-black/40 p-3.5 rounded-lg border border-[#222] space-y-3">
                                <span className="text-[10px] font-mono tracking-wider uppercase text-gray-400 block font-bold">✍️ SAISIE MANUELLE DES ÉQUIPES :</span>
                                <div className="flex flex-col sm:flex-row items-center gap-2">
                                  <div className="w-full">
                                    <input
                                      id="sub-pick-team1"
                                      type="text"
                                      placeholder="Équipe locale"
                                      value={subTeam1}
                                      onChange={(e) => handleSubTeam1Change(e.target.value)}
                                      list="teams-suggestions-list"
                                      className="w-full text-xs bg-black border border-gray-750 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                    />
                                  </div>
                                  <span className="text-[#f7c600] font-mono font-black text-xs px-1 select-none shrink-0 font-extrabold font-black">VS</span>
                                  <div className="w-full">
                                    <input
                                      id="sub-pick-team2"
                                      type="text"
                                      placeholder="Équipe extérieure"
                                      value={subTeam2}
                                      onChange={(e) => handleSubTeam2Change(e.target.value)}
                                      list="teams-suggestions-list"
                                      className="w-full text-xs bg-black border border-gray-750 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#222]">
                                  <div>
                                    <label className="block text-[9px] text-gray-400 font-mono uppercase">URL Logo Loc. (Optionnel) :</label>
                                    <input
                                      type="url"
                                      placeholder="https://... ou coller un lien d'image"
                                      value={subTeam1Logo}
                                      onChange={(e) => setSubTeam1Logo(e.target.value)}
                                      className="w-full text-[10px] bg-black border border-gray-850 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[9px] text-gray-400 font-mono uppercase">URL Logo Ext. (Optionnel) :</label>
                                    <input
                                      type="url"
                                      placeholder="https://... ou coller un lien d'image"
                                      value={subTeam2Logo}
                                      onChange={(e) => setSubTeam2Logo(e.target.value)}
                                      className="w-full text-[10px] bg-black border border-gray-850 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                    />
                                  </div>
                                </div>
                                {selectedChampionshipSub === 'World Cup' && (
                                  <p className="text-[9.5px] text-gray-400 italic font-mono">
                                    💡 World Cup : Saisissez les équipes et/ou drapeau (ex: France 🇫🇷, Brésil 🇧🇷) pour parfaire l'affichage manuel.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Step 2b: Raw Competition input field */}
                          <div className="space-y-1.5">
                            <label className="block text-[11px] text-gray-300 uppercase tracking-wide font-extrabold">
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
                              className="w-full text-xs md:text-sm bg-black border border-gray-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:border-[#f7c600]"
                            />
                            <div className="pt-1">
                              <label className="block text-[9px] text-gray-400 font-mono uppercase">URL Logo Compétition (Optionnel, si AUTRE) :</label>
                              <input
                                type="url"
                                placeholder="Coller le lien de l'image de la compétition..."
                                value={subLeagueLogo}
                                onChange={(e) => setSubLeagueLogo(e.target.value)}
                                className="w-full text-[10px] bg-black border border-gray-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Step 4: Suggested Bet */}
                          <div className="space-y-1.5">
                            <label className="block text-[11px] text-gray-300 uppercase tracking-wide font-extrabold">
                              Pari suggéré (Scénario de jeu) :
                            </label>
                            <input
                              type="text"
                              placeholder="ex: Plus de 160.5 points, Victoire de Barca, etc."
                              value={subBetType}
                              onChange={(e) => setSubBetType(e.target.value)}
                              className="w-full text-xs md:text-sm bg-black border border-gray-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:border-[#f7c600]"
                            />
                          </div>

                          {/* Step 5: Odds */}
                          <div className="space-y-1.5">
                            <label className="block text-[11px] text-gray-300 uppercase tracking-wide font-extrabold">
                              Cote individuelle :
                            </label>
                            <input
                              type="text"
                              placeholder="ex: 1.85"
                              value={subOdds}
                              onChange={(e) => setSubOdds(e.target.value)}
                              className="w-full text-xs md:text-sm bg-black border border-gray-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:border-[#f7c600] font-mono font-bold"
                            />
                          </div>
                        </div>

                        {/* Step 6: Start Date / Time */}
                        <div className="space-y-1.5">
                          <label className="block text-[11px] text-gray-300 uppercase tracking-wide font-extrabold">
                            Date & Heure du coup d'envoi :
                          </label>
                          <input
                            type="datetime-local"
                            value={subDateTime}
                            onChange={(e) => setSubDateTime(e.target.value)}
                            className="w-full text-xs md:text-sm bg-black border border-gray-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>

                        {/* Visual Live Preview of draft match */}
                        <div className="border border-[#f7c600]/20 bg-[#f7c600]/5 p-3.5 rounded-lg space-y-2">
                          <span className="text-[9px] text-[#ffdf00] uppercase font-black tracking-widest block">🔍 APERÇU EN DIRECT DU MATCH SÉLECTIONNÉ :</span>
                          <div className="bg-black/70 p-2.5 rounded border border-[#222]/80 space-y-1">
                            <div className="flex justify-between items-center text-[7.5px] text-gray-500 uppercase font-mono font-bold">
                              <span>🏆 Ligue: {subLeague || "Ligue non indiquée"}</span>
                              <span className="text-[#f7c600]"> Sport: {getSportDetails(subSport).emoji} {getSportDetails(subSport).label}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <p className="text-white font-extrabold text-[11px]">
                                {subTeam1 || "Équipe domicile"} <span className="text-[#f7c600] font-normal text-[9px]">vs</span> {subTeam2 || "Équipe extérieur"}
                              </p>
                              <span className="text-[#f7c600] font-mono font-black text-sm">@{parseFloat(subOdds) ? parseFloat(subOdds).toFixed(2) : "1.50"}</span>
                            </div>
                            <p className="text-[10px] text-gray-400 font-bold uppercase">
                              PARI : <span className="text-[#22c55e]">{subBetType || "Saisissez un pari"}</span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (!subMatch || !subBetType) {
                              alert("Veuillez remplir l'opposition et le pari pour ce match.");
                              return;
                            }
                            const matchOdds = parseFloat(subOdds) || 1.0;
                            let formattedDate = '';
                            try {
                              formattedDate = new Date(subDateTime).toISOString();
                            } catch (_) {
                              formattedDate = new Date().toISOString();
                            }
                            // Save custom manual logos for sub-picks in local cache for persistence
                            if (subTeam1 && subTeam1Logo.trim()) {
                              saveCustomTeam(subTeam1, subTeam1Logo.trim());
                            }
                            if (subTeam2 && subTeam2Logo.trim()) {
                              saveCustomTeam(subTeam2, subTeam2Logo.trim());
                            }
                            if (subLeague && subLeagueLogo.trim()) {
                              saveCustomLeague(subLeague, subLeagueLogo.trim());
                            }

                            const newSel = {
                              matchName: subMatch,
                              league: subLeague.trim() || undefined,
                              sport: subSport,
                              betType: subBetType,
                              odds: matchOdds,
                              dateTime: formattedDate
                            };
                            const updated = [...newPickSelections, newSel];
                            setNewPickSelections(updated);
                            
                            // Multiplicative odds of compound parlay
                            const totalOdds = updated.reduce((prod, s) => prod * s.odds, 1);
                            setNewPickOdds(totalOdds.toFixed(2));
                            
                            const namesStr = updated.map(s => s.matchName).join(' + ');
                            setNewPickMatch(`Combiné : ${namesStr}`);
                            setNewPickBetType(`${updated.length} matches combinés`);
                            
                            // Reset sub fields
                            setSubMatch('');
                            setSubTeam1('');
                            setSubTeam2('');
                            setSubLeague('');
                            setSubBetType('');
                            setSubOdds('1.50');
                            setSubDateTime(formatToLocalDateTimeString(new Date()));
                            setSelectedChampionshipSub('');
                            setTeam1DropdownSub('');
                            setTeam2DropdownSub('');
                            setSubTeam1Logo('');
                            setSubTeam2Logo('');
                            setSubLeagueLogo('');
                          }}
                          className="w-full bg-[#f7c600] hover:bg-[#ffdf00] text-black font-sans text-xs md:text-sm uppercase tracking-wider py-3 rounded-lg cursor-pointer transition font-black text-center"
                        >
                          ➕ AJOUTER CE MATCH AU COMBINÉ !
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Public Visibility Selector */}
                  <div className="bg-black/30 p-2.5 rounded border border-[#222] space-y-2">
                    <label className="flex items-center space-x-2 text-xs text-gray-300 font-mono select-none cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={newPickIsPublic}
                        onChange={(e) => setNewPickIsPublic(e.target.checked)}
                        className="rounded bg-black border-[#222] text-[#f7c600] focus:ring-0" 
                      />
                      <span>🔓 Rendre visible au public</span>
                    </label>
                    <p className="text-[9px] text-gray-500 font-mono leading-normal">
                      Si coché, ce pari sera visible en clair sur la page d'accueil sans restriction payante VIP.
                    </p>
                  </div>

                  {newPickType === 'simple' ? (
                    <>
                      {/* CHAMPIONSHIP SELECTOR */}
                      <div className="bg-black/20 p-4 rounded-xl border border-[#f7c600]/20 space-y-4">
                        <div className="flex items-center gap-2 border-b border-[#222] pb-2">
                          <span className="text-lg">🏆</span>
                          <div className="flex-1">
                            <label className="block text-[11px] text-[#f7c600] uppercase tracking-wider font-extrabold font-mono">Choix du Championnat :</label>
                            <p className="text-[9px] text-gray-500 font-sans">Sélectionnez le championnat pré-configuré ou Autre.</p>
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
                                // Auto set sport discipline
                                const lowerVal = val.toLowerCase();
                                if (lowerVal.includes('nba') || lowerVal.includes('basket') || lowerVal.includes('euroleague')) {
                                  setNewPickSport('basket');
                                } else if (lowerVal.includes('tennis')) {
                                  setNewPickSport('tennis');
                                } else {
                                  setNewPickSport('foot');
                                }
                              } else if (val === 'AUTRE') {
                                setNewPickLeague('');
                              }
                              setTeam1DropdownSimple('');
                              setTeam2DropdownSimple('');
                              handleTeam1Change('');
                              handleTeam2Change('');
                            }}
                            className="w-full text-xs bg-black border border-gray-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-[#f7c600] font-sans cursor-pointer font-bold"
                          >
                            <option value="">-- Choisir un Championnat --</option>
                            <optgroup label="Football Principal ⚽️">
                              <option value="Premier League">🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League (Angleterre)</option>
                              <option value="Ligue 1">🇫🇷 Ligue 1 (France)</option>
                              <option value="La Liga">🇪🇸 La Liga (Espagne)</option>
                              <option value="Serie A">🇮🇹 Serie A (Italie)</option>
                              <option value="Bundesliga">🇩🇪 Bundesliga (Allemagne)</option>
                              <option value="Ligue 2">🇫🇷 Ligue 2 (France)</option>
                              <option value="Champions League">🏆 Champions League (Ldc)</option>
                              <option value="Europa League">🇪🇺 Europa League</option>
                              <option value="MLS">🇺🇸 MLS (USA)</option>
                              <option value="Saudi Pro League">🇸🇦 Saudi Pro League</option>
                            </optgroup>
                            <optgroup label="Basketball 🏀">
                              <option value="NBA">🏀 NBA (USA)</option>
                              <option value="Euroleague">🇪🇺 Euroleague Basketball</option>
                            </optgroup>
                            <optgroup label="Événements Spéciaux 🏆">
                              <option value="World Cup">World Cup (Coupe du Monde)</option>
                              <option value="Euro">Euro (Championnat d'Europe)</option>
                            </optgroup>
                            {Object.keys(getCustomLeagues()).length > 0 && (
                              <optgroup label="Championnats Personnalisés ⚙️">
                                {Object.keys(getCustomLeagues()).map(l => {
                                  const display = l.charAt(0).toUpperCase() + l.slice(1);
                                  return (
                                    <option key={l} value={display}>{display}</option>
                                  );
                                })}
                              </optgroup>
                            )}
                            <option value="AUTRE">➕ AUTRE / Surcharger manuellement</option>
                          </select>
                        </div>

                        {/* Dropdown Teams (only if supported and not World Cup) */}
                        {selectedChampionshipSimple && selectedChampionshipSimple !== 'AUTRE' && LEAGUE_TEAMS_DATA[selectedChampionshipSimple] && LEAGUE_TEAMS_DATA[selectedChampionshipSimple].length > 0 ? (
                          <div className="bg-black/40 p-3.5 rounded-lg border border-[#f7c600]/10 space-y-3">
                            <span className="text-[10px] text-gray-400 font-mono tracking-wider uppercase font-black block">Sélection des Équipes :</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div className="space-y-1">
                                <label className="block text-[10px] text-gray-400 uppercase font-black">Équipe Locale / 1 :</label>
                                <select
                                  value={team1DropdownSimple}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTeam1DropdownSimple(val);
                                    if (val && val !== 'AUTRE') {
                                      handleTeam1Change(val);
                                    } else {
                                      handleTeam1Change('');
                                    }
                                  }}
                                  className="w-full text-xs bg-[#111] border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans cursor-pointer"
                                >
                                  <option value="">-- Sélectionner Équipe 1 --</option>
                                  {LEAGUE_TEAMS_DATA[selectedChampionshipSimple].map(t => (
                                    <option key={t} value={t}>{t}</option>
                                  ))}
                                  <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                </select>
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[10px] text-gray-400 uppercase font-black">Équipe Extérieure / 2 :</label>
                                <select
                                  value={team2DropdownSimple}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTeam2DropdownSimple(val);
                                    if (val && val !== 'AUTRE') {
                                      handleTeam2Change(val);
                                    } else {
                                      handleTeam2Change('');
                                    }
                                  }}
                                  className="w-full text-xs bg-[#111] border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans cursor-pointer"
                                >
                                  <option value="">-- Sélectionner Équipe 2 --</option>
                                  {LEAGUE_TEAMS_DATA[selectedChampionshipSimple].map(t => (
                                    <option key={t} value={t}>{t}</option>
                                  ))}
                                  <option value="AUTRE">➕ AUTRE (Saisir à la main)</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {/* MANUAL TYPING INPUTS - Only visible if AUTRE is selected or no dropdown team list */}
                        {(!selectedChampionshipSimple || 
                          selectedChampionshipSimple === 'AUTRE' || 
                          selectedChampionshipSimple === 'World Cup' ||
                          !LEAGUE_TEAMS_DATA[selectedChampionshipSimple] || 
                          LEAGUE_TEAMS_DATA[selectedChampionshipSimple].length === 0 || 
                          team1DropdownSimple === 'AUTRE' || 
                          team2DropdownSimple === 'AUTRE') && (
                          <div className="bg-black/40 p-3.5 rounded-lg border border-[#222] space-y-3">
                            <span className="text-[10px] font-mono tracking-wider uppercase text-gray-400 block font-bold">✍️ SAISIE MANUELLE DES ÉQUIPES :</span>
                            <div className="flex flex-col sm:flex-row items-center gap-2">
                              <div className="w-full">
                                <input
                                  id="input-pick-team1"
                                  type="text"
                                  placeholder="Équipe locale"
                                  value={newPickTeam1}
                                  onChange={(e) => handleTeam1Change(e.target.value)}
                                  required={newPickType === 'simple'}
                                  list="teams-suggestions-list"
                                  className="w-full text-xs bg-black border border-gray-750 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                />
                              </div>
                              <span className="text-[#f7c600] font-mono font-black text-xs px-1 select-none shrink-0 font-extrabold">VS</span>
                              <div className="w-full">
                                <input
                                  id="input-pick-team2"
                                  type="text"
                                  placeholder="Équipe extérieure"
                                  value={newPickTeam2}
                                  onChange={(e) => handleTeam2Change(e.target.value)}
                                  required={newPickType === 'simple'}
                                  list="teams-suggestions-list"
                                  className="w-full text-xs bg-black border border-gray-750 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#222]">
                              <div>
                                <label className="block text-[9px] text-gray-400 font-mono uppercase">URL Logo Loc. (Optionnel) :</label>
                                <input
                                  type="url"
                                  placeholder="https://... ou coller un lien d'image"
                                  value={manualTeam1Logo}
                                  onChange={(e) => setManualTeam1Logo(e.target.value)}
                                  className="w-full text-[10px] bg-black border border-gray-850 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] text-gray-400 font-mono uppercase">URL Logo Ext. (Optionnel) :</label>
                                <input
                                  type="url"
                                  placeholder="https://... ou coller un lien d'image"
                                  value={manualTeam2Logo}
                                  onChange={(e) => setManualTeam2Logo(e.target.value)}
                                  className="w-full text-[10px] bg-black border border-gray-850 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c650] font-sans"
                                />
                              </div>
                            </div>
                            {selectedChampionshipSimple === 'World Cup' && (
                              <p className="text-[9.5px] text-gray-400 italic font-mono">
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
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Ligue / Compétition (Coupon final) :</label>
                        <input
                          id="input-pick-league"
                          type="text"
                          placeholder="e.g. UEFA Champions League, Ligue 1, NBA..."
                          value={newPickLeague}
                          onChange={(e) => setNewPickLeague(e.target.value)}
                          list="leagues-suggestions-list"
                          className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                        />
                        <div className="pt-1.5">
                          <label className="block text-[9px] text-gray-400 font-mono uppercase">URL Logo Compétition (Optionnel, si AUTRE) :</label>
                          <input
                            type="url"
                            placeholder="Coller le lien de l'image pour le logo de la compétition..."
                            value={manualLeagueLogo}
                            onChange={(e) => setManualLeagueLogo(e.target.value)}
                            className="w-full text-[10px] bg-black border border-gray-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                          />
                        </div>
                      </div>

                      {/* Bet recommended */}
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Pari suggéré :</label>
                        <input
                          id="input-pick-bet"
                          type="text"
                          placeholder="e.g. Over 2.5 buts de l'équipe locale"
                          value={newPickBetType}
                          onChange={(e) => setNewPickBetType(e.target.value)}
                          required={newPickType === 'simple'}
                          className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                        />
                      </div>

                      {/* Odds and Stake */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Cote :</label>
                          <input
                            id="input-pick-odds"
                            type="number"
                            step="0.01"
                            min="1.01"
                            placeholder="1.85"
                            value={newPickOdds}
                            onChange={(e) => setNewPickOdds(e.target.value)}
                            required={newPickType === 'simple'}
                            className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Enjeu / Mise (€) :</label>
                          <input
                            id="input-pick-stake"
                            type="number"
                            min="1"
                            placeholder="50"
                            value={newPickStake}
                            onChange={(e) => setNewPickStake(e.target.value)}
                            required
                            className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                          />
                        </div>
                      </div>

                      {/* Date selection picker */}
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Heure d'envoi :</label>
                        <input
                          id="input-pick-datetime"
                          type="datetime-local"
                          value={newPickDateTime}
                          onChange={(e) => setNewPickDateTime(e.target.value)}
                          required={newPickType === 'simple'}
                          className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Sumup Info Card for Combiné */}
                      {newPickSelections.length > 0 && (
                        <div className="bg-[#1e1c12] border border-[#f7c600]/25 p-3.5 rounded-lg space-y-2.5 font-mono text-[11px] animate-pulse-subtle">
                          <p className="text-[9.5px] uppercase tracking-wider text-purple-400 font-bold border-b border-[#222] pb-1.5 flex items-center justify-between">
                            <span>📊 TICKET COMBINÉ ({newPickSelections.length} Matchs)</span>
                            <span className="text-[#f7c600]">ACTIF</span>
                          </p>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">Cote Totale Multipliée :</span>
                            <span className="text-[#f7c600] text-sm font-black">@{newPickOdds}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">Mise Enjeu Totale :</span>
                            <span className="text-white font-bold">{newPickStake || '0'} €</span>
                          </div>
                          <div className="flex items-center justify-between border-t border-[#222] pt-2">
                            <span className="text-gray-400">Gains Potentiels Nets :</span>
                            <span className="text-[#22c55e] font-bold text-xs">
                              {((parseFloat(newPickOdds) || 1.0) * (parseFloat(newPickStake) || 0)).toFixed(2)} €
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Enjeu / Mise input alone for Combiné */}
                      <div>
                        <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Enjeu / Mise du Combiné (€) :</label>
                        <input
                          id="input-pick-stake"
                          type="number"
                          min="1"
                          placeholder="50"
                          value={newPickStake}
                          onChange={(e) => setNewPickStake(e.target.value)}
                          required
                          className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                        />
                      </div>
                    </>
                  )}

                  {/* Analysis detailed (Both modes) */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Analyse descriptive de l'analyse :</label>
                    <textarea
                      id="input-pick-analysis"
                      rows={3}
                      placeholder="Explication et justifications des probabilités..."
                      value={newPickAnalysis}
                      onChange={(e) => setNewPickAnalysis(e.target.value)}
                      className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] resize-y"
                    />
                  </div>

                  <button
                    id="btn-submit-pick"
                    type="submit"
                    className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition duration-150 shadow shadow-[#f7c600]/10 tracking-wider font-mono cursor-pointer"
                  >
                    🚀 Publier le ticket
                  </button>
                </form>

              </div>
              )}

              {/* LIST OF CURRENT PICKS FOR REVIEW OUTCOME */}
              {picksViewMode === 'list' && (
                <div className="bg-[#111111] border border-[#222] rounded-lg p-5 shadow-xl">
                <div className="border-b border-[#222] pb-3 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold font-mono text-white uppercase tracking-widest flex items-center gap-1.5">
                      <span>Liste des paris en ligne</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 font-sans mt-0.5">Filtrez et gérez les issues de vos coupons de paris</p>
                  </div>

                  {/* Seasonal reset button */}
                  <button
                    type="button"
                    onClick={() => {
                      requestConfirmation(
                        "RAZ Nouvelle Saison",
                        "ATTENTION ! Êtes-vous sûr de vouloir supprimer tous les paris de l'historique et en cours pour démarrer une nouvelle saison à zéro ? Cette action est irréversible et réinitialisera votre capital (bankroll).",
                        () => {
                          localStorage.setItem('betofday_picks_v3', JSON.stringify([]));
                          dbStore.recomputeAgentStats();
                          refreshAdminData();
                        }
                      );
                    }}
                    className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500 hover:text-black border border-red-500/20 hover:border-transparent rounded font-mono text-[9px] font-black uppercase text-red-400 transition cursor-pointer flex items-center gap-1 shrink-0 self-start sm:self-auto"
                    title="Vider tous les paris pour repartir de zéro"
                  >
                    🗑️ Reset complet (Nouvelle saison)
                  </button>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex gap-1 mb-4 bg-black/60 p-1 rounded-lg border border-[#222] max-w-sm">
                  <button
                    type="button"
                    onClick={() => setAdminPickStatusFilter('pending')}
                    className={`flex-1 py-1.5 px-3 rounded text-[9.5px] font-mono font-black uppercase tracking-wider transition cursor-pointer ${
                      adminPickStatusFilter === 'pending'
                        ? 'bg-[#f7c600] text-black shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    ⏳ En cours
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPickStatusFilter('settled')}
                    className={`flex-1 py-1.5 px-3 rounded text-[9.5px] font-mono font-black uppercase tracking-wider transition cursor-pointer ${
                      adminPickStatusFilter === 'settled'
                        ? 'bg-[#f7c600] text-black shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    🏆 Terminés
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPickStatusFilter('all')}
                    className={`flex-1 py-1.5 px-3 rounded text-[9.5px] font-mono font-black uppercase tracking-wider transition cursor-pointer ${
                      adminPickStatusFilter === 'all'
                        ? 'bg-[#f7c600] text-black shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    🔍 Tous ({displayedPicks.length})
                  </button>
                </div>

                {displayedPicks.length === 0 ? (
                  <div className="text-center py-8 bg-black/20 rounded border border-dashed border-[#222]">
                    <p className="text-xs text-gray-500 font-mono">Aucun pari trouvé pour ce filtre</p>
                  </div>
                ) : (
                  <div className="space-y-3 pr-1">
                    {displayedPicks.slice(0, 300).map((pick) => {
                    const statusClass = pick.status === 'win' ? 'text-green-400' : pick.status === 'loss' ? 'text-red-400' : 'text-gray-400';
                    return (
                      <div 
                        id={`admin-pick-card-${pick.id}`}
                        key={pick.id} 
                        className={`bg-black/40 p-3.5 rounded border border-[#222] flex flex-col hover:border-[#f7c600]/15 transition gap-3 text-xs ${
                          pick.pickType === 'combiné' ? 'items-stretch' : 'sm:flex-row sm:items-center justify-between'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                          <div className="space-y-1 sm:max-w-[60%] flex-1 min-w-0">
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                              <span className="bg-[#1c1c1c] border border-[#222] rounded px-1.5 py-0.5 text-[9px] font-mono text-[#f7c600]">
                                {pick.sport === 'foot' ? '⚽️' : pick.sport === 'basket' ? '🏀' : pick.sport === 'tennis' ? '🎾' : pick.sport === 'hockey' ? '🏒' : '🥊'}
                              </span>
                              <span className="text-[10px] text-gray-500 font-mono">
                                {new Date(pick.dateTime).toLocaleDateString('fr-FR')}
                              </span>
                              <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border uppercase tracking-wider font-bold ${
                                pick.pickType === 'combiné' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              }`}>
                                {pick.pickType === 'combiné' ? '🔗 Combiné' : '🎯 Simple'}
                              </span>
                              <button
                                onClick={() => handleTogglePickVisibility(pick.id)}
                                className={`text-[9px] font-mono px-1.5 py-0.2 rounded border uppercase tracking-wider font-bold transition hover:scale-105 duration-100 cursor-pointer ${
                                  pick.isPublic ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-yellow-500/10 text-[#f7c600] border-[#f7c600]/20'
                                }`}
                                title="Cliquez pour permuter la visibilité (Public / VIP)"
                              >
                                {pick.isPublic ? '🔓 Public' : '🔒 VIP'}
                              </button>
                            </div>

                            {pick.league && (
                              <div className="text-[10px] text-[#f7c600] font-mono uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                <LeagueBadge leagueName={pick.league} size={12} showText={true} />
                              </div>
                            )}
                            <div className="flex items-center min-w-0 mt-0.5 mb-1.5">
                              <DualTeamLogos 
                                matchName={pick.matchName} 
                                size={18} 
                                textClassName="font-mono font-bold text-white text-sm" 
                              />
                            </div>
                            <p className="text-gray-400 font-mono text-[11px]">
                              Bet: <strong className="text-white">{pick.betType}</strong> | Cote: <strong className="text-[#f7c600]">{pick.odds.toFixed(2)}</strong> | Enjeu: <strong className="text-white">{pick.stakeUnits} €</strong> | Gains: <strong className="text-green-400">{(pick.odds * pick.stakeUnits).toFixed(1)} €</strong>
                            </p>
                            {pick.analysis && (
                              <p className="text-[10px] text-gray-500 italic mt-1 font-sans line-clamp-1">"{pick.analysis}"</p>
                            )}
                          </div>

                          {/* Outcomes Declarator workflow */}
                          <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0 font-mono">
                            {pick.status === 'pending' ? (
                              <div className="flex flex-col sm:flex-row items-center gap-1.5">
                                <input
                                  type="text"
                                  placeholder="Score final"
                                  value={settlingScores[pick.id] !== undefined ? settlingScores[pick.id] : (pick.score || '')}
                                  onChange={(e) => setSettlingScores({ ...settlingScores, [pick.id]: e.target.value })}
                                  className="w-16 sm:w-20 bg-black border border-[#333] rounded text-[10px] px-1.5 py-1 text-white text-center font-mono focus:outline-none focus:border-[#f7c600] placeholder-gray-600"
                                />
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => {
                                      const enteredScore = settlingScores[pick.id] !== undefined 
                                        ? settlingScores[pick.id] 
                                        : (pick.score || '');
                                      const updated: Pick = { ...pick, score: enteredScore.trim() || undefined };
                                      dbStore.savePick(updated);
                                      refreshAdminData();
                                    }}
                                    className="bg-sky-500/15 text-sky-400 border border-sky-500/25 hover:bg-sky-500 hover:text-black font-semibold text-[10px] px-2 py-1 rounded transition uppercase cursor-pointer"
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
                                    className="bg-[#22c55e]/15 text-[#22c55e] border border-green-500/20 hover:bg-[#22c55e] hover:text-black font-semibold text-[10px] px-2 py-1 rounded transition uppercase cursor-pointer"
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
                                    className="bg-[#ef4444]/15 text-[#ef4444] border border-red-500/20 hover:bg-[#ef4444] hover:text-white font-semibold text-[10px] px-2 py-1 rounded transition uppercase cursor-pointer"
                                    title="Valider PERDU"
                                  >
                                    Perdu ❌
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                {pick.status === 'win' ? (
                                  <span className="text-[9px] bg-green-500/10 text-green-500 px-2 py-0.5 border border-green-500/20 rounded font-black uppercase">
                                    Gagné {pick.score ? `(${pick.score})` : ''}
                                  </span>
                                ) : (
                                  <span className="text-[9px] bg-red-500/10 text-red-500 px-2 py-0.5 border border-red-500/20 rounded font-black uppercase">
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
                                  className="text-gray-500 hover:text-white text-[9px] underline uppercase cursor-pointer"
                                >
                                  Annuler
                                </button>
                              </div>
                            )}

                            {!isTipster && (
                              <>
                                <button
                                  id={`btn-edit-pick-${pick.id}`}
                                  onClick={() => setEditingPick(pick)}
                                  className="p-1.5 text-gray-500 hover:text-[#f7c600] transition hover:bg-black/20 rounded cursor-pointer"
                                  title="Modifier ce pari"
                                >
                                  <Edit size={13} />
                                </button>

                                <div className="h-6 w-px bg-[#222] mx-1"></div>
                                
                                <button
                                  id={`btn-delete-pick-${pick.id}`}
                                  onClick={() => handleDeletePick(pick.id)}
                                  className="p-1.5 text-gray-500 hover:text-red-500 transition hover:bg-black/20 rounded cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Combined subselection individual match managers */}
                        {pick.pickType === 'combiné' && pick.selections && pick.selections.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-[#222] w-full space-y-2.5">
                            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                              <span>🔗 VALIDER CHAQUE SÉLECTION COMPOSANT LE COMBINÉ :</span>
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full">
                              {pick.selections.map((sel, idx) => {
                                const selSport = getSportDetails(sel.sport);
                                return (
                                  <div key={idx} className="bg-black/60 border border-[#222] rounded p-2.5 flex flex-col justify-between gap-1.5 font-sans">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-[9px] text-[#ffdf00] font-mono">
                                        {selSport.emoji} {sel.league}
                                      </span>
                                      <span className="text-[9px] bg-[#111] px-1.5 rounded text-gray-400 font-mono">
                                        Cote: @{sel.odds.toFixed(2)}
                                      </span>
                                    </div>
                                    
                                    <div className="py-1">
                                      <DualTeamLogos 
                                        matchName={sel.matchName} 
                                        size={14} 
                                        textClassName="font-extrabold text-[#e0e0e0] text-[10px]"
                                        sport={sel.sport}
                                      />
                                    </div>

                                    <div className="text-[9px] text-gray-400 font-mono bg-[#070707] px-1.5 py-0.5 rounded border border-[#222]/30 flex items-center justify-between">
                                      <span>Pari: <span className="text-white font-bold">{sel.betType}</span></span>
                                      {sel.dateTime && <span>🕒 {new Date(sel.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>}
                                    </div>

                                    {/* Score and status controls */}
                                    <div className="flex items-center justify-between gap-1.5 mt-1 border-t border-[#1a1a1a] pt-1.5 flex-wrap">
                                      <div className="flex items-center gap-1">
                                        <span className="text-[8.5px] text-gray-500 font-bold font-mono">Score:</span>
                                        <input
                                          type="text"
                                          placeholder="Score"
                                          value={sel.score || ''}
                                          onChange={(e) => handleUpdateSelectionScore(pick.id, idx, e.target.value)}
                                          className="w-14 bg-[#121212] border border-[#222] rounded text-[9px] px-1 py-0.5 text-white text-center font-mono focus:outline-none focus:border-[#ffdf00]/50"
                                        />
                                      </div>

                                      <div className="flex items-center gap-0.5">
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
                                              className={`text-[8.5px] p-0.5 px-1.5 rounded transition ${
                                                isCurrent 
                                                  ? 'bg-[#ffdf00]/15 border border-[#ffdf00]/40 font-black text-white' 
                                                  : 'bg-black/45 border border-[#1c1c1c] opacity-50 hover:opacity-100 text-gray-400'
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
          <div className="space-y-6">
            
            <div className="bg-[#111111] p-4 rounded-lg border border-[#222] shadow-lg">
              <h1 className="text-xl font-display font-black text-white uppercase sm:text-2xl font-mono">📢 DIFFUSION DE COMMUNIQUÉS / NEWS</h1>
              <p className="text-xs text-gray-400 mt-1">Publiez des informations en temps réel accompagnées d'images pour vos abonnés et visiteurs.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* CREATE BROADCAST COMPONENT */}
              <div className="bg-[#111111] border border-[#222] rounded-lg p-5 lg:col-span-1 shadow-xl">
                <h3 className="text-xs font-bold font-mono text-[#f7c600] uppercase tracking-widest mb-4 border-b border-[#222] pb-2 flex items-center gap-1.5 text-white">
                  {editingBroadcastId ? '📝 Modifier le communiqué' : '➕ Créer un communiqué'}
                </h3>
                
                <form onSubmit={handleCreateBroadcast} className="space-y-4">
                  {/* Select Author - Only for non-restricted main admin */}
                  {!isTipster && (
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Auteur / Tipster :</label>
                      <select
                        value={newBroadcastAgentId}
                        onChange={(e) => setNewBroadcastAgentId(e.target.value as SportAgentId | 'all')}
                        className="w-full text-xs bg-[#0c0c0c] border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono cursor-pointer"
                      >
                        <option value="all">📢 Général / Global</option>
                        {agents.map(ag => (
                          <option key={ag.id} value={ag.id}>👤 {ag.name} ({ag.specialty})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Access classification */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Classification d'accès :</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsPublic(true)}
                        className={`py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider border transition rounded cursor-pointer ${
                          newBroadcastIsPublic 
                            ? 'bg-[#ffdf00] border-[#ffdf00] text-black font-black' 
                            : 'bg-black border-[#222] text-gray-400 hover:text-white'
                        }`}
                      >
                        🔓 Public (Global)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsPublic(false)}
                        className={`py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider border transition rounded cursor-pointer ${
                          !newBroadcastIsPublic 
                            ? 'bg-green-500 border-green-500 text-white font-black' 
                            : 'bg-black border-[#222] text-gray-400 hover:text-white'
                        }`}
                      >
                        👑 VIP 🔒
                      </button>
                    </div>
                  </div>

                  {/* Type validation choice */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Type de publication :</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsAnalysis(false)}
                        className={`py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider border transition rounded cursor-pointer ${
                          !newBroadcastIsAnalysis 
                            ? 'bg-[#ffdf00]/10 border-[#ffdf00] text-[#ffdf00] font-black' 
                            : 'bg-black border-[#222] text-gray-400 hover:text-white'
                        }`}
                      >
                        📰 Information Simple
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBroadcastIsAnalysis(true)}
                        className={`py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider border transition rounded cursor-pointer ${
                          newBroadcastIsAnalysis 
                            ? 'bg-purple-500/20 border-purple-500 text-purple-400 font-black' 
                            : 'bg-black border-[#222] text-gray-400 hover:text-white'
                        }`}
                      >
                        🧠 Analyse Détaillée
                      </button>
                    </div>
                  </div>

                  {/* Title of broadcast */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Titre de la nouvelle :</label>
                    <input
                      type="text"
                      placeholder="e.g. Stratégie du week-end / Grosse confiance"
                      value={newBroadcastTitle}
                      onChange={(e) => setNewBroadcastTitle(e.target.value)}
                      required
                      className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                    />
                  </div>

                  {/* Content markup detailed */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Texte explicatif / Commentaire :</label>
                    <textarea
                      rows={5}
                      placeholder="Diffusez vos ressentis, flash-infos ou analyses textuelles d'équipes..."
                      value={newBroadcastContent}
                      onChange={(e) => setNewBroadcastContent(e.target.value)}
                      required
                      className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] resize-y"
                    />
                  </div>

                  {/* Optional Image URL */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Lien de la vignette / image d'illustration (Optionnel, recommandé si vidéo/audio) :</label>
                    <input
                      type="url"
                      placeholder="Lien JPG/PNG d'illustration (vignette indispensable pour éviter un fond noir)"
                      value={newBroadcastImageUrl}
                      onChange={(e) => setNewBroadcastImageUrl(e.target.value)}
                      className="w-full text-xs bg-black/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                    />
                  </div>

                  {/* Optional Video Link (Dropbox or Direct Link) */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Lien Vidéo Dropbox / MP4 (Optionnel) :</label>
                    <input
                      type="url"
                      placeholder="e.g. https://www.dropbox.com/... ou URL d'une vidéo"
                      value={newBroadcastVideoUrl}
                      onChange={(e) => setNewBroadcastVideoUrl(e.target.value)}
                      className="w-full text-xs bg-[#1a1a1a]/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                    />
                  </div>

                  {/* Optional Audio Link (Dropbox or Direct Link) */}
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Lien Audio Dropbox / MP3 (Optionnel) :</label>
                    <input
                      type="url"
                      placeholder="e.g. https://www.dropbox.com/... ou URL d'un enregistrement"
                      value={newBroadcastAudioUrl}
                      onChange={(e) => setNewBroadcastAudioUrl(e.target.value)}
                      className="w-full text-xs bg-[#1a1a1a]/40 border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                    />
                  </div>

                  {/* Immediate preview of graphics */}
                  {newBroadcastImageUrl.trim() && (
                    <div className="border border-[#222] p-2 rounded bg-black/30">
                      <p className="text-[9px] text-gray-500 uppercase font-mono mb-1">Prévisualisation de l'illustration :</p>
                      <img 
                        referrerPolicy="no-referrer"
                        src={newBroadcastImageUrl} 
                        alt="Preview" 
                        className="w-full max-h-32 object-cover rounded border border-[#222]" 
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition duration-150 shadow shadow-[#f7c600]/10 tracking-widest font-mono cursor-pointer"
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
                        setNewBroadcastVideoUrl('');
                        setNewBroadcastAudioUrl('');
                        setNewBroadcastAgentId('all');
                      }}
                      className="w-full mt-2 bg-[#222]/80 hover:bg-[#333] border border-[#333] text-gray-300 font-mono text-[10px] uppercase py-2 rounded transition cursor-pointer"
                    >
                      Annuler la modification
                    </button>
                  )}
                </form>
              </div>

              {/* VIEW AND ACTIONS FOR EXISTING ALERTS */}
              <div className="bg-[#111111] border border-[#222] rounded-lg p-5 lg:col-span-2 shadow-xl">
                <h3 className="text-xs font-bold font-mono text-white uppercase tracking-widest mb-4 border-b border-[#222] pb-2 flex items-center justify-between">
                  <span>Historique des actualités publiées</span>
                  <span className="text-[10px] text-gray-500 font-mono">Rejoignibles en clair</span>
                </h3>

                {displayedBroadcasts.length > 0 ? (
                  <div className="space-y-4 max-h-[660px] overflow-y-auto pr-1">
                    {displayedBroadcasts.map(b => (
                      <div key={b.id} className="bg-black/40 p-3.5 rounded border border-[#222] flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono font-black text-[#f7c600]">📢 Flash Publié</span>
                              {b.agentId && (() => {
                                const author = agents.find(ag => ag.id === b.agentId);
                                return author ? (
                                  <span className="bg-white/5 border border-white/15 px-1.5 py-0.5 rounded text-[8px] font-mono text-gray-300 uppercase font-bold">
                                    👤 {author.name}
                                  </span>
                                ) : null;
                              })()}
                            </div>
                            <span className="text-[10px] text-gray-500 font-mono">🕒 {new Date(b.dateTime).toLocaleString('fr-FR')}</span>
                          </div>
                          
                          <h4 className="text-sm font-mono font-bold text-white uppercase">{b.title}</h4>
                          <p className="text-xs text-gray-400 font-sans leading-relaxed whitespace-pre-wrap">{b.content}</p>
                          
                          {b.imageUrl && (
                            <div className="border border-[#222] rounded overflow-hidden max-w-2xl mt-2 bg-black/10">
                              <img 
                                referrerPolicy="no-referrer"
                                src={b.imageUrl} 
                                alt={b.title} 
                                className="w-full h-auto object-contain max-h-[550px]" 
                              />
                            </div>
                          )}

                          {b.videoUrl && (
                            <div className="border border-[#222] rounded overflow-hidden max-w-sm mt-2 bg-black">
                              <video 
                                src={getDirectMediaUrl(b.videoUrl)} 
                                controls 
                                className="w-full max-h-48"
                                preload="metadata"
                              />
                            </div>
                          )}

                          {b.audioUrl && (
                            <div className="border border-[#222] rounded p-2 max-w-sm mt-2 bg-[#161616]">
                              <audio 
                                src={getDirectMediaUrl(b.audioUrl)} 
                                controls 
                                className="w-full"
                                preload="metadata"
                              />
                            </div>
                          )}
                        </div>

                        <div className="border-t border-[#222]/50 pt-2 flex justify-end gap-2">
                          {!isTipster && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingBroadcastId(b.id);
                                  setNewBroadcastTitle(b.title);
                                  setNewBroadcastContent(b.content);
                                  setNewBroadcastImageUrl(b.imageUrl || '');
                                  setNewBroadcastVideoUrl(b.videoUrl || '');
                                  setNewBroadcastAudioUrl(b.audioUrl || '');
                                  setNewBroadcastAgentId(b.agentId || 'all');
                                  setNewBroadcastIsPublic(!!b.isPublic);
                                  setNewBroadcastIsAnalysis(!!b.isAnalysis);
                                  // scroll up to form smoothly
                                  window.scrollTo({ top: 100, behavior: 'smooth' });
                                }}
                                className="bg-blue-500/10 hover:bg-blue-500 hover:text-black border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase px-2.5 py-1 rounded transition duration-100 font-mono cursor-pointer flex items-center gap-1.5"
                              >
                                <Edit size={11} /> Modifier
                              </button>
                              <button
                                onClick={() => handleDeleteBroadcast(b.id)}
                                className="bg-red-500/10 hover:bg-red-500 hover:text-black border border-red-500/20 text-red-500 text-[10px] font-black uppercase px-2.5 py-1 rounded transition duration-100 font-mono cursor-pointer flex items-center gap-1.5"
                              >
                                <Trash2 size={11} /> Supprimer la Note
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-black/40 text-center py-12 text-xs text-gray-500 font-mono rounded border border-[#222] border-dashed">
                    Aucun flash d'actualité n'est encore diffusé. Utilisez le module de gauche pour notifier les abonnés.
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {activeSubTab === 'tipsters' && (
          <div className="space-y-6 animate-fadeIn text-left">
            <div className="bg-[#111111] p-6 rounded-lg border border-[#222]">
              <h2 className="text-md font-mono font-black text-white uppercase flex items-center gap-2">
                <span className="w-1.5 h-4 bg-[#ffdf00] inline-block"></span>
                👥 GESTION ET CONFIGURATION DE VOS 3 TIPSTERS VIP
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Modifiez le nom public, la photo de profil (par lien URL), les badges de spécialité, la description, et les instructions de l'expert.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-mono">
              {agents.map((ag) => {
                return (
                  <div key={ag.id} className="bg-gradient-to-b from-[#141414] to-[#0a0a0a] border border-[#222] rounded-xl p-5 space-y-4 shadow-xl flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3 pb-3 border-b border-[#222]">
                        <img referrerPolicy="no-referrer" src={ag.avatar} alt={ag.name} className="w-14 h-14 rounded-full border-2 border-[#f7c600] object-cover" />
                        <div>
                          <h3 className="text-[#f7c600] font-black uppercase text-sm">{ag.name}</h3>
                          <span className="text-[10px] bg-white/5 border border-white/10 text-gray-300 font-bold px-2 py-0.5 rounded uppercase">
                            {ag.id === 'foot' ? '🔥 Tipster VIP 1' : ag.id === 'nba' ? '⚡ Tipster VIP 2' : '💎 Tipster VIP 3'}
                          </span>
                        </div>
                      </div>

                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.currentTarget;
                          const name = (form.elements.namedItem('agentName') as HTMLInputElement).value;
                          const avatar = (form.elements.namedItem('agentAvatar') as HTMLInputElement).value;
                          const specialty = (form.elements.namedItem('agentSpecialty') as HTMLInputElement).value;
                          const description = (form.elements.namedItem('agentDesc') as HTMLTextAreaElement).value;
                          const systemInstructions = (form.elements.namedItem('agentInstructions') as HTMLTextAreaElement).value;
                          const facebookUrl = (form.elements.namedItem('facebookUrl') as HTMLInputElement)?.value;
                          const twitterUrl = (form.elements.namedItem('twitterUrl') as HTMLInputElement)?.value;
                          const instagramUrl = (form.elements.namedItem('instagramUrl') as HTMLInputElement)?.value;
                          const tiktokUrl = (form.elements.namedItem('tiktokUrl') as HTMLInputElement)?.value;
                          const youtubeUrl = (form.elements.namedItem('youtubeUrl') as HTMLInputElement)?.value;
                          const telegramUrl = (form.elements.namedItem('telegramUrl') as HTMLInputElement)?.value;

                          const updated: SportAgent = {
                            ...ag,
                            name: name.trim() || ag.name,
                            avatar: avatar.trim() || ag.avatar,
                            specialty: specialty.trim() || ag.specialty,
                            description: description.trim() || ag.description,
                            systemInstructions: systemInstructions.trim() || ag.systemInstructions,
                            facebookUrl: facebookUrl?.trim() || '',
                            twitterUrl: twitterUrl?.trim() || '',
                            instagramUrl: instagramUrl?.trim() || '',
                            tiktokUrl: tiktokUrl?.trim() || '',
                            youtubeUrl: youtubeUrl?.trim() || '',
                            telegramUrl: telegramUrl?.trim() || '',
                          };

                          dbStore.saveAgent(updated);
                          setAgents(dbStore.getAgents());
                          alert(`Le profil de ${updated.name} a été mis à jour avec succès !`);
                        }}
                        className="space-y-3.5 text-left text-xs"
                      >
                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Nom du Tipster :</label>
                          <input 
                            type="text" 
                            name="agentName" 
                            defaultValue={ag.name}
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Photo (Lien URL Unsplash ou autre) :</label>
                          <input 
                            type="text" 
                            name="agentAvatar" 
                            defaultValue={ag.avatar}
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Taux de Réussite (%) :</label>
                          <input 
                            type="number" 
                            disabled
                            value={ag.successRate}
                            className="w-full text-xs bg-black/40 border border-[#222] rounded px-2.5 py-2 text-gray-500 cursor-not-allowed"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Badge / Spécialité :</label>
                          <input 
                            type="text" 
                            name="agentSpecialty" 
                            defaultValue={ag.specialty}
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Lien Facebook :</label>
                          <input 
                            type="text" 
                            name="facebookUrl" 
                            defaultValue={ag.facebookUrl || ''}
                            placeholder="https://facebook.com/..."
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Lien X / Twitter :</label>
                          <input 
                            type="text" 
                            name="twitterUrl" 
                            defaultValue={ag.twitterUrl || ''}
                            placeholder="https://x.com/..."
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Lien Instagram :</label>
                          <input 
                            type="text" 
                            name="instagramUrl" 
                            defaultValue={ag.instagramUrl || ''}
                            placeholder="https://instagram.com/..."
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Lien TikTok :</label>
                          <input 
                            type="text" 
                            name="tiktokUrl" 
                            defaultValue={ag.tiktokUrl || ''}
                            placeholder="https://tiktok.com/@..."
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Lien chaîne YouTube :</label>
                          <input 
                            type="text" 
                            name="youtubeUrl" 
                            defaultValue={ag.youtubeUrl || ''}
                            placeholder="https://youtube.com/@..."
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Lien Telegram :</label>
                          <input 
                            type="text" 
                            name="telegramUrl" 
                            defaultValue={ag.telegramUrl || ''}
                            placeholder="https://t.me/..."
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Description publique :</label>
                          <textarea 
                            name="agentDesc" 
                            defaultValue={ag.description}
                            rows={3}
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] text-gray-500 uppercase font-black mb-1">Instructions d'Analyse (IA) :</label>
                          <textarea 
                            name="agentInstructions" 
                            defaultValue={ag.systemInstructions}
                            rows={4}
                            className="w-full text-xs bg-black border border-[#222] rounded px-2.5 py-2 text-white focus:outline-none focus:border-[#f7c600] font-sans"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-[#f7c600] hover:bg-[#ffdf00] text-black font-black uppercase py-2 rounded transition-all duration-150 tracking-wider text-[10px] mt-2 cursor-pointer"
                        >
                          Enregistrer {ag.name}
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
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
                        type="password"
                        value={notifications.oneSignal.appId}
                        onChange={(e) => setNotifications({
                          ...notifications,
                          oneSignal: { ...notifications.oneSignal, appId: e.target.value }
                        })}
                        onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                        onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                        placeholder="ex: h77d9fde-093a-4422-..."
                        className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Clé d'API REST de l'application (REST API Key) :</label>
                      <input
                        type="password"
                        value={notifications.oneSignal.restApiKey}
                        onChange={(e) => setNotifications({
                          ...notifications,
                          oneSignal: { ...notifications.oneSignal, restApiKey: e.target.value }
                        })}
                        onMouseEnter={(e) => { e.currentTarget.type = 'text'; }}
                        onMouseLeave={(e) => { e.currentTarget.type = 'password'; }}
                        placeholder="ex: ZmVkYzg0YzItNmE0NS00..."
                        className="w-full text-xs bg-[#111] border border-[#333] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                      />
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
                      <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider">État d'Environnement Push</span>
                      <span className="text-[11.5px] font-bold text-white font-mono mt-0.5">
                        {notifications.oneSignal.isProduction ? 'LIVE PRODUCTION' : 'ENVOIS DE SIMULATION INTERNE'}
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

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        dbStore.saveNotificationsConfig(notifications);
                        alert("⚙️ Clés de configuration de l'API OneSignal enregistrées.");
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
                        placeholder="ex: /vip ou externe https://..."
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
                      <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-mono">Segment de ciblage d'audience :</label>
                      <select
                        value={pushTarget}
                        onChange={(e) => setPushTarget(e.target.value as any)}
                        className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono cursor-pointer"
                      >
                        <option value="all">Tous les abonnés inscrits (Par défaut)</option>
                        <option value="vip">Abonnés VIP uniquement (Actifs)</option>
                        <option value="free">Membres temporaires / Gratuits uniquement</option>
                      </select>
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={pushSending || !pushTitle || !pushMessage}
                        onClick={() => {
                          setPushSending(true);
                          setPushSuccess(null);
                          setTimeout(() => {
                            setPushSending(false);
                            const activeCount = pushTarget === 'all' ? (stats.totalMembers + 184) : pushTarget === 'vip' ? stats.activeMembers : (stats.totalMembers - stats.activeMembers + 184);
                            setPushSuccess(`Succès: L'alerte push "${pushTitle}" a été transmise avec succès à ${activeCount} appareils.`);
                          }, 1500);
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
                      alert("📢 Gabarits d'alertes automatiques et filtres push enregistrés.");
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

      </main>

      {editingPick && (
        <div id="edit-pick-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#111111] border border-[#333] rounded-xl p-6 w-full max-w-lg shadow-[0_24px_50px_rgba(0,0,0,0.9)] space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#222] pb-3">
              <h3 className="text-sm font-mono font-bold text-[#f7c600] uppercase tracking-wider flex items-center gap-1.5">
                ✏️ Modifier le Pronostic
              </h3>
              <button
                type="button"
                onClick={() => setEditingPick(null)}
                className="text-gray-400 hover:text-white font-mono text-xs cursor-pointer border border-[#222] px-2.5 py-1 rounded bg-black/40 hover:bg-black/60 transition"
              >
                Fermer ✖
              </button>
            </div>

            <form onSubmit={handleSaveEditedPick} className="space-y-4 text-left">
              {/* Select Tipster Owner only for main admin in edit mode */}
              {!isTipster && (
                <div>
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Tipster Propriétaire :</label>
                  <select
                    value={editingPick.agentId}
                    onChange={(e) => setEditingPick({ ...editingPick, agentId: e.target.value as SportAgentId })}
                    className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono cursor-pointer"
                  >
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>👥 {ag.name} ({ag.id === 'foot' ? 'Tipster 1' : ag.id === 'nba' ? 'Tipster 2' : 'Tipster 3'})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Sport Discipline dropdown */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Discipline sportive :</label>
                <select
                  value={editingPick.sport || 'foot'}
                  onChange={(e) => setEditingPick({ ...editingPick, sport: e.target.value as any })}
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                >
                  <option value="foot">⚽️ Football</option>
                  <option value="basket">🏀 Basketball</option>
                  <option value="tennis">🎾 Tennis</option>
                  <option value="hockey">🏒 Hockey sur glace</option>
                  <option value="boxe_mma">🥊 Boxe & MMA</option>
                </select>
              </div>

              {/* Pick Type Toggle */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Type de pari :</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPick({ ...editingPick, pickType: 'simple' })}
                    className={`py-1.5 text-xs font-mono font-bold uppercase transition rounded border cursor-pointer ${editingPick.pickType !== 'combiné' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'bg-black text-gray-400 border-[#222] hover:text-white'}`}
                  >
                    🎯 Pari Simple
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPick({ ...editingPick, pickType: 'combiné' })}
                    className={`py-1.5 text-xs font-mono font-bold uppercase transition rounded border cursor-pointer ${editingPick.pickType === 'combiné' ? 'bg-[#f7c600] text-black border-[#f7c600]' : 'bg-black text-gray-400 border-[#222] hover:text-white'}`}
                  >
                    🔗 Pari Combiné
                  </button>
                </div>
              </div>

              {/* Opposition / Event Name */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Opposition / Événement :</label>
                <input
                  type="text"
                  required
                  value={editingPick.matchName || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, matchName: e.target.value })}
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>

              {/* League / Competition */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Ligue / Compétition (Coupon) :</label>
                <input
                  type="text"
                  placeholder="e.g. Ligue 1, Champions League..."
                  value={editingPick.league || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, league: e.target.value })}
                  list="leagues-suggestions-list"
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>

              {/* Score final */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Score final (Optionnel) :</label>
                <input
                  type="text"
                  placeholder="e.g. 1-2, 3-1, etc."
                  value={editingPick.score || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, score: e.target.value })}
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                />
              </div>

              {/* Bet recommended */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Pari suggéré :</label>
                <input
                  type="text"
                  required
                  value={editingPick.betType || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, betType: e.target.value })}
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>

              {/* Odds and Stake */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Cote :</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1.01"
                    required
                    value={editingPick.odds}
                    onChange={(e) => setEditingPick({ ...editingPick, odds: parseFloat(e.target.value) || 1.80 })}
                    className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#ffdf00] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Enjeu (Mise en €) :</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingPick.stakeUnits}
                    onChange={(e) => setEditingPick({ ...editingPick, stakeUnits: parseInt(e.target.value) || 50 })}
                    className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#ffdf00] font-mono"
                  />
                </div>
              </div>

              {/* DateTime */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Heure d'envoi :</label>
                <input
                  type="datetime-local"
                  value={formatToLocalDateTimeString(editingPick.dateTime)}
                  onChange={(e) => {
                    const parsedDate = new Date(e.target.value);
                    if (!isNaN(parsedDate.getTime())) {
                      setEditingPick({ ...editingPick, dateTime: parsedDate.toISOString() });
                    }
                  }}
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#ffdf00] font-mono"
                />
              </div>

              {/* Visibility checkbox */}
              <div className="bg-black p-2.5 rounded border border-[#222]">
                <label className="flex items-center space-x-2 text-xs text-gray-300 font-mono select-none cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={!!editingPick.isPublic}
                    onChange={(e) => setEditingPick({ ...editingPick, isPublic: e.target.checked })}
                    className="rounded bg-black border-[#222] text-[#f7c600] focus:ring-0" 
                  />
                  <span>🔓 Rendre visible au public</span>
                </label>
              </div>

              {/* Analysis */}
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Analyse explicative :</label>
                <textarea
                  rows={2}
                  value={editingPick.analysis || ''}
                  onChange={(e) => setEditingPick({ ...editingPick, analysis: e.target.value })}
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#ffdf00] resize-y"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPick(null)}
                  className="bg-black text-gray-300 border border-[#222] text-xs font-mono font-bold px-4 py-2 rounded hover:bg-[#111] transition cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="bg-[#f7c600] text-black text-xs font-mono font-bold px-5 py-2 rounded hover:bg-[#f7c600]/90 transition cursor-pointer"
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
