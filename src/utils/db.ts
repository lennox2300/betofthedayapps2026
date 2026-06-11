import { SportAgent, Pick, Member, ChatMessage, PlatformStats, SportAgentId, Broadcast, MonetisationConfig, AdsConfig, NotificationsConfig } from '../types';

// Constants for initial generation
const START_DATE_MS = new Date().getTime() - 90 * 24 * 60 * 60 * 1000; // 90 days ago

// Helper to generate realistic historical picks
function generateHistoricalPicks(): Pick[] {
  return [];
}

// Initial Agent data
const INITIAL_AGENTS: SportAgent[] = [
  {
    id: 'foot',
    name: "Frank",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    specialty: "Sûreté & Analyses (Tipster 1)",
    description: "Analyste senior de notre équipe. Approche stratégique basée sur la forme physique consolidée et les dynamiques de vestiaires.",
    successRate: 74,
    roi: 12.4,
    bankrollUnits: 3333,
    streak: "3-",
    recentPicks: [],
    systemInstructions: "Tu es Frank, fin limier de l'analyse sportive. Analyse tes picks en utilisant les statistiques approfondies et des données de terrain. Exprime-toi de manière concise en français.",
    facebookUrl: "https://facebook.com",
    twitterUrl: "https://x.com",
    instagramUrl: "https://instagram.com",
    tiktokUrl: "https://tiktok.com",
    youtubeUrl: "https://youtube.com",
    telegramUrl: "https://t.me/"
  },
  {
    id: 'nba',
    name: "Andy",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
    specialty: "Projections & Statistiques (Tipster 2)",
    description: "Ancien chercheur en modèle de probabilités. Chasseur d'anomalies de cotes mondiales sur tous types de sports.",
    successRate: 69,
    roi: 9.8,
    bankrollUnits: 3333,
    streak: "2-",
    recentPicks: [],
    systemInstructions: "Tu es Andy, expert en probabilités. Tes analyses doivent être brèves, directes et fondées sur l'avantage mathématique ou une anomalie détectée de cote. Garde un ton pro et confiant.",
    facebookUrl: "https://facebook.com",
    twitterUrl: "https://x.com",
    instagramUrl: "https://instagram.com",
    tiktokUrl: "https://tiktok.com",
    youtubeUrl: "https://youtube.com",
    telegramUrl: "https://t.me/"
  },
  {
    id: 'safe',
    name: "Marie",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
    specialty: "Paris Long-Terme & Combinés (Tipster 3)",
    description: "Spécialiste de la minimisation des risques. Maximise le taux de réussite brut de sa bankroll par une discipline de fer.",
    successRate: 82,
    roi: 15.1,
    bankrollUnits: 3334,
    streak: "5-",
    recentPicks: [],
    systemInstructions: "Tu es Marie, garante de la sécurité financière de la bankroll. Ton ton est très prudent, tu déconseilles les grosses folies de mise et prône la patience statistique. Parle de sang-froid.",
    facebookUrl: "https://facebook.com",
    twitterUrl: "https://x.com",
    instagramUrl: "https://instagram.com",
    tiktokUrl: "https://tiktok.com",
    youtubeUrl: "https://youtube.com",
    telegramUrl: "https://t.me/"
  }
];

// Initial members list
const INITIAL_MEMBERS: Member[] = [
  { id: 'm-1', firstName: 'Jean', lastName: 'Dupont', email: 'jean.dupont@gmail.com', joinDate: '2026-03-10T14:30:00Z', duration: 30, status: 'active', expirationDate: '2026-06-15T00:00:00Z' },
  { id: 'm-2', firstName: 'Sarah', lastName: 'Benamar', email: 'sarah.b@yahoo.fr', joinDate: '2026-02-15T09:12:00Z', duration: 90, status: 'active', expirationDate: '2026-06-28T00:00:00Z' },
  { id: 'm-3', firstName: 'Nicolas', lastName: 'Gérard', email: 'nico.gerard@live.fr', joinDate: '2025-05-20T18:00:00Z', duration: 365, status: 'active', expirationDate: '2026-06-12T00:00:00Z' },
  { id: 'm-4', firstName: 'Antoine', lastName: 'Lemaire', email: 'antoine.lemaire@outlook.com', joinDate: '2026-05-24T11:45:00Z', duration: 30, status: 'expiring', expirationDate: '2026-06-03T00:00:00Z' }, // less than 7 days
  { id: 'm-5', firstName: 'Marine', lastName: 'Vasseur', email: 'marine.vasse@orange.fr', joinDate: '2026-05-26T20:30:00Z', duration: 30, status: 'active', expirationDate: '2026-06-26T00:00:00Z' },
  { id: 'm-6', firstName: 'Kévin', lastName: 'Durand', email: 'kevin.d88@gmail.com', joinDate: '2026-01-10T15:20:00Z', duration: 90, status: 'expired', expirationDate: '2026-05-10T00:00:00Z' },
  { id: 'm-7', firstName: 'Karim', lastName: 'Belfodil', email: 'karim.b@gmail.com', joinDate: '2026-05-27T08:00:00Z', duration: 30, status: 'pending_approval', expirationDate: null },
  { id: 'm-8', firstName: 'Sophie', lastName: 'Duval', email: 'sophie.duval@gmail.com', joinDate: '2026-05-28T07:15:00Z', duration: 90, status: 'pending_approval', expirationDate: null },
  { id: 'm-9', firstName: 'Pierre', lastName: 'Moreau', email: 'pierre.moreau@gmail.com', joinDate: '2026-04-12T13:40:00Z', duration: 30, status: 'active', expirationDate: '2026-06-12T00:00:00Z' },
  { id: 'm-10', firstName: 'Chloé', lastName: 'Rousseau', email: 'chloe.r@gmail.com', joinDate: '2026-03-01T10:10:00Z', duration: 90, status: 'active', expirationDate: '2026-06-01T00:00:00Z' },
  { id: 'm-11', firstName: 'Lucas', lastName: 'Bernard', email: 'lucas.b@gmail.com', joinDate: '2025-12-15T16:50:00Z', duration: 365, status: 'active', expirationDate: '2026-12-15T00:00:00Z' },
  { id: 'm-12', firstName: 'Emma', lastName: 'Petit', email: 'emma.petit@gmail.com', joinDate: '2026-02-12T11:25:00Z', duration: 90, status: 'expired', expirationDate: '2026-05-12T00:00:00Z' },
  { id: 'm-13', firstName: 'Zoe', lastName: 'Faure', email: 'zoe.faure@gmail.com', joinDate: '2026-05-10T14:30:00Z', duration: 30, status: 'active', expirationDate: '2026-06-10T00:00:00Z' },
  { id: 'm-14', firstName: 'Hugo', lastName: 'Blanc', email: 'hugo.blanc@gmail.com', joinDate: '2026-05-22T09:12:00Z', duration: 30, status: 'expiring', expirationDate: '2026-06-02T00:00:00Z' },
  { id: 'm-15', firstName: 'Thomas', lastName: 'Guerin', email: 'thomas.g@gmail.com', joinDate: '2026-05-25T17:40:00Z', duration: 90, status: 'active', expirationDate: '2026-08-25T00:00:00Z' },
];

const INITIAL_MONETISATION: MonetisationConfig = {
  paymentModeEnabled: false,
  plans: [
    { id: '30-days', durationInDays: 30, price: '29.90', label: '30 Jours', discountMessage: '', isPopularMessage: false, isActive: true },
    { id: '60-days', durationInDays: 60, price: '49.90', label: '60 Jours', discountMessage: 'Populaire', isPopularMessage: true, isActive: true },
    { id: '90-days', durationInDays: 90, price: '69.90', label: '90 Jours', discountMessage: 'Meilleur prix', isPopularMessage: false, isActive: true },
    { id: '365-days', durationInDays: 365, price: '199.90', label: '365 Jours', discountMessage: 'Fidélité', isPopularMessage: false, isActive: true },
  ],
  stripe: { publicKey: 'pk_live_sample', secretKey: 'sk_live_sample', webhookSecret: '', isProduction: false },
  paypal: { clientId: 'client_id_sample', clientSecret: 'client_secret_sample', isProduction: false }
};

const INITIAL_ADS: AdsConfig = {
  banners: {
    enabled: false,
    position: 'both',
    size: 'adaptive',
    providers: { admobId: '', appnextId: '', startioId: '', unityGameId: '', unityPlacementId: '', ironsourceId: '', wortiseAppId: '', wortiseUnitId: '', monetagId: '' }
  },
  nativeProfile: {
    enabled: false,
    providers: { admobId: '', appnextId: '', startioId: '', unityGameId: '', unityPlacementId: '', ironsourceId: '', wortiseAppId: '', wortiseUnitId: '', monetagId: '' }
  },
  nativeMenus: {
    enabled: false,
    providers: { admobId: '', appnextId: '', startioId: '', unityGameId: '', unityPlacementId: '', ironsourceId: '', wortiseAppId: '', wortiseUnitId: '', monetagId: '' }
  },
  conversations: {
    enabled: false,
    appnextId: '',
    startioId: '',
    firstInterval: 4,
    nextInterval: 10
  },
  rewardedVideo: {
    enabled: false,
    interval: 'always',
    preVideoMessage: '',
    providers: { admobId: '', appnextId: '', startioId: '', unityGameId: '', unityPlacementId: '', ironsourceId: '', wortiseAppId: '', wortiseUnitId: '', monetagId: '' }
  },
  interstitials: {
    enabled: false,
    monetagId: '',
    frequencyInApp: 3,
    frequencyInDiscussions: 10,
    onLaunchEnabled: false,
    onLaunchType: 'interstitial',
    admobOpenId: '',
    providers: { admobId: '', appnextId: '', startioId: '', unityGameId: '', unityPlacementId: '', ironsourceId: '', wortiseAppId: '', wortiseUnitId: '', monetagId: '' }
  }
};

const INITIAL_NOTIFICATIONS: NotificationsConfig = {
  enabled: false,
  oneSignal: {
    appId: '',
    restApiKey: '',
    safariWebId: '',
    isProduction: false
  },
  automatic: {
    onNewFreePick: true,
    onNewVipPick: true,
    onNewBroadcast: true,
    onNewTipsterMessage: true,
    freePickTemplate: '🎁 Nouveau prono gratuit disponible par {tipster} ! {match}',
    vipPickTemplate: '🔥 [VIP] Nouveau prono VIP publié par {tipster} !',
    broadcastTemplate: '📢 Nouvelle info publiée sur le canal : {title}'
  }
};

function initializeLocalStorage() {
  const cachedAgents = localStorage.getItem('betofday_agents');
  if (!cachedAgents || cachedAgents.includes('Marcus') || cachedAgents.includes('Sophia') || cachedAgents.includes('Football Européen') || !cachedAgents.includes('facebookUrl') || !cachedAgents.includes('telegramUrl')) {
    localStorage.setItem('betofday_agents', JSON.stringify(INITIAL_AGENTS));
  }
  if (!localStorage.getItem('betofday_picks_v3')) {
    localStorage.setItem('betofday_picks_v3', JSON.stringify(generateHistoricalPicks()));
  } else {
    try {
      const parsedPicks: Pick[] = JSON.parse(localStorage.getItem('betofday_picks_v3') || '[]');
      let updated = false;
      parsedPicks.forEach((p, idx) => {
        if (p.isPublic === undefined) {
          p.isPublic = idx % 2 === 0;
          updated = true;
        }
        if (!p.sport) {
          p.sport = p.agentId === 'nba' ? 'basket' : 'foot';
          updated = true;
        }
      });
      if (updated) {
        localStorage.setItem('betofday_picks_v3', JSON.stringify(parsedPicks));
      }
    } catch (e) {
      console.error(e);
    }
  }
  if (!localStorage.getItem('betofday_members')) {
    localStorage.setItem('betofday_members', JSON.stringify(INITIAL_MEMBERS));
  }
  if (!localStorage.getItem('betofday_chats')) {
    const initialChats: ChatMessage[] = [
      { id: 'c-1', agentId: 'nba', sender: 'agent', content: "Salut Boss ! Je viens de repérer une cote de malade à 1.95 sur James Over en points face aux Celtics. Tu veux que je te rédige la preview ?", timestamp: new Date(new Date().getTime() - 2 * 3600 * 1000).toISOString() },
      { id: 'c-2', agentId: 'foot', sender: 'agent', content: "Bonjour ! Grosse confiance aujourd'hui sur la Premier League avec Manchester City qui reçoit Everton. Le xG d'Everton à l'extérieur est catastrophique.", timestamp: new Date(new Date().getTime() - 3 * 3600 * 1000).toISOString() },
      { id: 'c-3', agentId: 'safe', sender: 'agent', content: "Bonjour Patron. Je propose un combiné sécurisé à 1.42 avec le double chance du PSG et les Celtics qui gagnent à domicile. Pas de risque inutile.", timestamp: new Date(new Date().getTime() - 4 * 3600 * 1000).toISOString() }
    ];
    localStorage.setItem('betofday_chats', JSON.stringify(initialChats));
  }
  if (!localStorage.getItem('betofday_monetisation')) {
    localStorage.setItem('betofday_monetisation', JSON.stringify(INITIAL_MONETISATION));
  }
  if (!localStorage.getItem('betofday_ads')) {
    localStorage.setItem('betofday_ads', JSON.stringify(INITIAL_ADS));
  }
  if (!localStorage.getItem('betofday_notifications')) {
    localStorage.setItem('betofday_notifications', JSON.stringify(INITIAL_NOTIFICATIONS));
  }
  if (!localStorage.getItem('betofday_broadcasts')) {
    const initialBroadcasts: Broadcast[] = [
      {
        id: 'b-1',
        agentId: 'foot',
        title: "🔥 Analyse Premium: Réception d'Everton par Man City",
        content: "Manchester City est sur une série de 6 victoires consécutives. En examinant les statistiques d'Expected Goals (xG), City génère en moyenne 2.85 xG par match à domicile, tandis qu'Everton subit énormément à l'extérieur. Je vous conseille vivement d'exploiter la victoire de City avec un handicap de -1.5 buts. Grosse confiance !",
        imageUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=400&q=80",
        dateTime: new Date(new Date().getTime() - 4 * 3600 * 1000).toISOString(),
        isPublic: false
      },
      {
        id: 'b-2',
        agentId: 'safe',
        title: "💡 Infos Bilans et Gestion d'Unités",
        content: "Bonjour à tous membres VIP. Un petit mot de rappel concernant le suivi rigoureux de nos pronostics sportifs. Ne dépassez pas 2% de votre capital total par pari, même sur nos paris labellisés SAFE. La rigueur et la psychologie font la différence.",
        imageUrl: "https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?auto=format&fit=crop&w=400&q=80",
        dateTime: new Date(new Date().getTime() - 24 * 3600 * 1000).toISOString(),
        isPublic: true
      },
      {
        id: 'b-3',
        agentId: 'nba',
        title: "🏀 Focus NBA: Duel Est/Ouest Lakers vs Celtics",
        content: "Pour le choc de la nuit en NBA, mon modèle prévoit un match ultra-défensif. Les Celtics voyagent avec un banc légèrement fatigué et les Lakers ont serré la garde ces derniers matchs. Le Under 224.5 points présente une Value mathématique intéressante.",
        imageUrl: "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=400&q=80",
        dateTime: new Date(new Date().getTime() - 48 * 3600 * 1000).toISOString(),
        isPublic: false
      }
    ];
    localStorage.setItem('betofday_broadcasts', JSON.stringify(initialBroadcasts));
  }
}

export const dbStore = {
  // Initialize
  init: () => {
    initializeLocalStorage();
    dbStore.recomputeAgentStats();
    dbStore.refreshMembersStatus(); // auto updates membership alerts
  },

  // Refresh active/expired/expiring status on dates
  refreshMembersStatus: () => {
    const members = dbStore.getMembers();
    const now = new Date();
    const updated = members.map(m => {
      if (m.status === 'pending_approval' || !m.expirationDate) return m;
      const expDate = new Date(m.expirationDate);
      const diffTime = expDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let newStatus: Member['status'] = m.status;
      if (diffDays <= 0) {
        newStatus = 'expired';
      } else if (diffDays <= 7) {
        newStatus = 'expiring';
      } else {
        newStatus = 'active';
      }
      return { ...m, status: newStatus };
    });
    localStorage.setItem('betofday_members', JSON.stringify(updated));
  },

  // AGENTS
  getAgents: (): SportAgent[] => {
    initializeLocalStorage();
    return JSON.parse(localStorage.getItem('betofday_agents') || '[]');
  },

  getAgent: (id: SportAgentId): SportAgent | undefined => {
    return dbStore.getAgents().find(a => a.id === id);
  },

  saveAgent: (updatedAgent: SportAgent) => {
    const agents = dbStore.getAgents();
    const index = agents.findIndex(a => a.id === updatedAgent.id);
    if (index !== -1) {
      agents[index] = updatedAgent;
      localStorage.setItem('betofday_agents', JSON.stringify(agents));
    }
  },

  // PICKS
  getPicks: (): Pick[] => {
    initializeLocalStorage();
    const raw: Pick[] = JSON.parse(localStorage.getItem('betofday_picks_v3') || '[]');
    return raw.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  },

  savePick: (pick: Pick) => {
    const picks = dbStore.getPicks();
    const index = picks.findIndex(p => p.id === pick.id);
    if (index !== -1) {
      picks[index] = pick;
    } else {
      picks.unshift(pick); // Prepend new pick
    }
    localStorage.setItem('betofday_picks_v3', JSON.stringify(picks));
    dbStore.recomputeAgentStats();
  },

  deletePick: (id: string) => {
    const picks = dbStore.getPicks();
    const filtered = picks.filter(p => p.id !== id);
    localStorage.setItem('betofday_picks_v3', JSON.stringify(filtered));
    dbStore.recomputeAgentStats();
  },

  // MEMBERS
  getMembers: (): Member[] => {
    initializeLocalStorage();
    const raw: Member[] = JSON.parse(localStorage.getItem('betofday_members') || '[]');
    let changed = false;
    const checked = raw.map(m => {
      if (m.status === 'active' && m.expirationDate && new Date(m.expirationDate).getTime() < Date.now()) {
        changed = true;
        return { ...m, status: 'expired' as const };
      }
      return m;
    });
    if (changed) {
      localStorage.setItem('betofday_members', JSON.stringify(checked));
    }
    return checked;
  },

  saveMember: (member: Member) => {
    const members = dbStore.getMembers();
    const index = members.findIndex(m => m.id === member.id);
    if (index !== -1) {
      members[index] = member;
    } else {
      members.unshift(member);
    }
    localStorage.setItem('betofday_members', JSON.stringify(members));
  },

  deleteMember: (id: string) => {
    const members = dbStore.getMembers();
    const filtered = members.filter(m => m.id !== id);
    localStorage.setItem('betofday_members', JSON.stringify(filtered));
  },

  // CHAT
  getChats: (): ChatMessage[] => {
    initializeLocalStorage();
    return JSON.parse(localStorage.getItem('betofday_chats') || '[]');
  },

  addChatMessage: (msg: ChatMessage) => {
    const chats = dbStore.getChats();
    chats.push(msg); // Append to history
    localStorage.setItem('betofday_chats', JSON.stringify(chats));
  },

  clearChats: (agentId: SportAgentId) => {
    const chats = dbStore.getChats();
    const filtered = chats.filter(c => c.agentId !== agentId);
    localStorage.setItem('betofday_chats', JSON.stringify(filtered));
  },

  // DYNAMIC CALCULATORS
  recomputeAgentStats: () => {
    const picks = dbStore.getPicks();
    const agents = dbStore.getAgents();

    const updatedAgents = agents.map(agent => {
      const agentPicks = picks.filter(p => p.agentId === agent.id);
      const settledPicks = agentPicks.filter(p => p.status !== 'pending');
      const wonPicks = settledPicks.filter(p => p.status === 'win');

      const successRate = settledPicks.length > 0
        ? Math.round((wonPicks.length / settledPicks.length) * 100)
        : 0;

      // Compound current units starting at 3333/3334
      let bankroll = agent.id === 'nba' ? 3333 : agent.id === 'foot' ? 3333 : 3334;
      let totalStaked = 0;
      let totalReturned = 0;

      // To construct correct linear compounding stats
      // Process chronologically (oldest first)
      const chronoPicks = [...agentPicks].reverse();
      chronoPicks.forEach(p => {
        if (p.status === 'win') {
          bankroll += p.stakeUnits * (p.odds - 1);
          totalStaked += p.stakeUnits;
          totalReturned += p.stakeUnits * p.odds;
        } else if (p.status === 'loss') {
          bankroll -= p.stakeUnits;
          totalStaked += p.stakeUnits;
        }
      });

      const roi = totalStaked > 0
        ? Math.round(((totalReturned - totalStaked) / totalStaked) * 100 * 10) / 10
        : 0;

      // Calculate current streak
      // Sort resolved picks by date descending
      const resolvedPicksDescending = settledPicks.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
      let streakCount = 0;
      let streakType: 'W' | 'L' | '' = '';
      if (resolvedPicksDescending.length > 0) {
        streakType = resolvedPicksDescending[0].status === 'win' ? 'W' : 'L';
        for (const p of resolvedPicksDescending) {
          const currentType = p.status === 'win' ? 'W' : 'L';
          if (currentType === streakType) {
            streakCount++;
          } else {
            break;
          }
        }
      }
      const streak = streakType ? `${streakCount}${streakType}` : '0-';

      // Last 10 picks
      const recentPicks = resolvedPicksDescending
        .slice(0, 10)
        .map(p => p.status === 'win' ? 'W' as const : 'L' as const)
        .reverse();

      return {
        ...agent,
        successRate,
        roi,
        bankrollUnits: Math.round(bankroll * 10) / 10,
        streak,
        recentPicks
      };
    });

    localStorage.setItem('betofday_agents', JSON.stringify(updatedAgents));
  },

  // BROADCASTS FEATURE
  getBroadcasts: (): Broadcast[] => {
    const raw = JSON.parse(localStorage.getItem('betofday_broadcasts') || '[]');
    const sixtyDaysAgo = new Date().getTime() - 60 * 24 * 60 * 60 * 1000;
    
    // Auto-suppression of posts older than 60 days
    const active = raw.filter((b: any) => new Date(b.dateTime).getTime() >= sixtyDaysAgo);
    
    if (active.length !== raw.length) {
      localStorage.setItem('betofday_broadcasts', JSON.stringify(active));
    }
    return active;
  },

  saveBroadcast: (broadcast: Broadcast) => {
    const broadcasts = dbStore.getBroadcasts();
    const index = broadcasts.findIndex(b => b.id === broadcast.id);
    if (index !== -1) {
      broadcasts[index] = broadcast;
    } else {
      broadcasts.unshift(broadcast);
    }
    localStorage.setItem('betofday_broadcasts', JSON.stringify(broadcasts));
  },

  deleteBroadcast: (id: string) => {
    const broadcasts = dbStore.getBroadcasts();
    const filtered = broadcasts.filter(b => b.id !== id);
    localStorage.setItem('betofday_broadcasts', JSON.stringify(filtered));
  },

  // GET ENGINE FOR BANKROLL CHART
  getBankrollEvolutionData: (days: number): { date: string; nba: number; foot: number; safe: number; total: number }[] => {
    const picks = dbStore.getPicks();
    const now = new Date();
    const data: { date: string; nba: number; foot: number; safe: number; total: number }[] = [];

    // Chronological days loop
    for (let i = days; i >= 0; i--) {
      const dayDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayStr = dayDate.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
      
      // Calculate bankroll up to this day date
      const upToDate = dayDate.getTime();
      
      let nbaBk = 3333;
      let footBk = 3333;
      let safeBk = 3334;

      // Process picks up to that point
      // NBA
      picks.filter(p => p.agentId === 'nba' && new Date(p.dateTime).getTime() <= upToDate)
        .forEach(p => {
          if (p.status === 'win') nbaBk += p.stakeUnits * (p.odds - 1);
          else if (p.status === 'loss') nbaBk -= p.stakeUnits;
        });

      // Foot
      picks.filter(p => p.agentId === 'foot' && new Date(p.dateTime).getTime() <= upToDate)
        .forEach(p => {
          if (p.status === 'win') footBk += p.stakeUnits * (p.odds - 1);
          else if (p.status === 'loss') footBk -= p.stakeUnits;
        });

      // Safe
      picks.filter(p => p.agentId === 'safe' && new Date(p.dateTime).getTime() <= upToDate)
        .forEach(p => {
          if (p.status === 'win') safeBk += p.stakeUnits * (p.odds - 1);
          else if (p.status === 'loss') safeBk -= p.stakeUnits;
        });

      const total = nbaBk + footBk + safeBk;

      data.push({
        date: dayStr,
        nba: Math.round(nbaBk * 10) / 10,
        foot: Math.round(footBk * 10) / 10,
        safe: Math.round(safeBk * 10) / 10,
        total: Math.round(total * 10) / 10,
      });
    }

    return data;
  },

  // STATS COMPILATION
  getStats: (): PlatformStats => {
    const members = dbStore.getMembers();
    const picks = dbStore.getPicks();
    
    const totalMembers = members.length;
    const activeMembers = members.filter(m => m.status === 'active' || m.status === 'expiring').length;
    const expiredMembers = members.filter(m => m.status === 'expired').length;
    
    // Revenue calculations (simulate subscription fee: €29.90/mo, 3-mo: €69.90, 1-yr: €199.90)
    // Dynamic MRR: count only active subscription-paying users
    let estimatedMrr = 0;
    members.filter(m => m.status === 'active' || m.status === 'expiring').forEach(m => {
      if (m.duration === 30) estimatedMrr += 29.9;
      else if (m.duration === 90) estimatedMrr += (69.9 / 3);
      else if (m.duration === 365) estimatedMrr += (199.9 / 12);
    });

    const monthlyRevenue = Math.round(estimatedMrr * 100) / 100;
    const finalMrr = Math.round(estimatedMrr * 100) / 100;
    
    // Visitor signups rate tracker
    const conversionRate = totalMembers > 0
      ? Math.round(((activeMembers + expiredMembers) / (totalMembers + 10)) * 100) // approx
      : 42;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const picksThisMonth = picks.filter(p => {
      const pDate = new Date(p.dateTime);
      return pDate.getMonth() === currentMonth && pDate.getFullYear() === currentYear;
    });

    const wonPicksThisMonth = picksThisMonth.filter(p => p.status === 'win').length;
    const lostPicksThisMonth = picksThisMonth.filter(p => p.status === 'loss').length;

    return {
      totalMembers,
      activeMembers,
      expiredMembers,
      mrr: finalMrr,
      monthlyRevenue,
      conversionRate,
      totalPicksThisMonth: picksThisMonth.length,
      wonPicksThisMonth,
      lostPicksThisMonth
    };
  },

  // MONETISATION
  getMonetisationConfig: (): MonetisationConfig => {
    initializeLocalStorage();
    return JSON.parse(localStorage.getItem('betofday_monetisation') || JSON.stringify(INITIAL_MONETISATION));
  },

  saveMonetisationConfig: (config: MonetisationConfig) => {
    localStorage.setItem('betofday_monetisation', JSON.stringify(config));
  },

  // ADS CONFIG
  getAdsConfig: (): AdsConfig => {
    initializeLocalStorage();
    return JSON.parse(localStorage.getItem('betofday_ads') || JSON.stringify(INITIAL_ADS));
  },

  saveAdsConfig: (config: AdsConfig) => {
    localStorage.setItem('betofday_ads', JSON.stringify(config));
  },

  // NOTIFICATIONS CONFIG
  getNotificationsConfig: (): NotificationsConfig => {
    initializeLocalStorage();
    return JSON.parse(localStorage.getItem('betofday_notifications') || JSON.stringify(INITIAL_NOTIFICATIONS));
  },

  saveNotificationsConfig: (config: NotificationsConfig) => {
    localStorage.setItem('betofday_notifications', JSON.stringify(config));
  },

  // CONTACT EMAIL
  getContactEmail: (): string => {
    return localStorage.getItem('betofday_contact_email') || 'mfktim@gmail.com';
  },

  saveContactEmail: (email: string) => {
    localStorage.setItem('betofday_contact_email', email);
  }
};
