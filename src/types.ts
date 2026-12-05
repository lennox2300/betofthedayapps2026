export type SportAgentId = 'nba' | 'foot' | 'safe';

export interface SportAgent {
  id: SportAgentId;
  name: string;
  avatar: string;
  specialty: string;
  description: string;
  successRate: number; // e.g. 68
  roi: number; // e.g. 12.4
  bankrollUnits: number; // initial eg 100, current eg 124.5
  streak: string; // e.g. "3W" or "1L"
  recentPicks: ('W' | 'L')[]; // last 10 picks
  systemInstructions: string;
  facebookUrl?: string;
  twitterUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  youtubeUrl?: string;
  telegramUrl?: string;
}

export interface PickSelection {
  matchName: string;
  league?: string;
  sport?: string;
  betType: string;
  odds: number;
  dateTime?: string;
  status?: 'pending' | 'win' | 'loss' | 'void';
  score?: string;
}

export interface Pick {
  id: string;
  agentId: SportAgentId;
  matchName: string;
  betType: string;
  odds: number;
  stakeUnits: number;
  status: 'pending' | 'win' | 'loss' | 'won' | 'lost' | 'void' | 'refunded';
  analysis: string;
  dateTime: string; // ISO format
  isPublic?: boolean;
  sport?: 'foot' | 'basket' | 'tennis' | 'hockey' | 'boxe' | 'mma' | 'rugby' | 'sport_us' | 'boxe_mma' | 'nfl' | 'mlb' | 'ticket_perso';
  pickType?: 'simple' | 'combiné' | 'perso';
  league?: string;
  selections?: PickSelection[];
  score?: string;
  imageUrl?: string; // Captured ticket or BetBuilder image URL
  ticketTitle?: string; // Custom ticket title e.g. "Ticket perso frank"
}

export interface Broadcast {
  id: string;
  agentId?: SportAgentId; // associated tipster agent, undefined if global
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  dateTime: string;
  isPublic?: boolean;
  isAnalysis?: boolean; // If true, display like and vote buttons at the bottom
  likes?: number;
  votesGood?: number;
  votesBad?: number;
}

export type SubscriptionDuration = 30 | 60 | 90 | 365;

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  joinDate: string;
  duration: number; // dynamically supports any subscription duration
  status: 'active' | 'expiring' | 'expired' | 'pending_approval';
  expirationDate: string | null;
  isTipster?: boolean; // if true, this is a tipster partner login
  tipsterAgentId?: SportAgentId; // has access to this agent actions only
}

export interface StripeConfig {
  publicKey: string;
  secretKey: string;
  webhookSecret: string;
  isProduction: boolean;
}

export interface PayPalConfig {
  clientId: string;
  clientSecret: string;
  isProduction: boolean;
}

export interface PricingPlan {
  id: string;
  durationInDays: number;
  price: string;
  label: string;
  discountMessage: string;
  isPopularMessage: boolean;
  isActive: boolean;
}

export interface MonetisationConfig {
  paymentModeEnabled: boolean;
  plans: PricingPlan[];
  stripe: StripeConfig;
  paypal: PayPalConfig;
}

export interface AdProviders {
  admobId: string;
  appnextId: string;
  startioId: string;
  unityGameId: string;
  unityPlacementId: string;
  ironsourceId: string;
  wortiseAppId: string;
  wortiseUnitId: string;
  monetagId: string;
}

export interface AdSection {
  enabled: boolean;
  providers: AdProviders;
}

export interface AdsConfig {
  banners: AdSection & {
    position: 'top' | 'bottom' | 'both';
    size: 'normal' | 'large' | 'adaptive';
  };
  nativeProfile: AdSection;
  nativeMenus: AdSection;
  conversations: {
    enabled: boolean;
    appnextId: string;
    startioId: string;
    firstInterval: number; // 2 / 4 / 6 / 8
    nextInterval: number; // 5 / 10 / 20
  };
  rewardedVideo: AdSection & {
    interval: 'always' | '3' | '5' | '10'; // Toujours / après X vues
    preVideoMessage: string;
  };
  interstitials: AdSection & {
    monetagId: string;
    frequencyInApp: number; // 2 / 3 / 5 page-changes
    frequencyInDiscussions: number; // 5 / 10 / 20 messages
    onLaunchEnabled: boolean;
    onLaunchType: 'interstitial' | 'banner';
    admobOpenId: string;
  };
}

export interface OneSignalConfig {
  appId: string;
  restApiKey: string;
  safariWebId: string;
  isProduction: boolean;
}

export interface AutomaticPushConfig {
  onNewFreePick: boolean;
  onNewVipPick: boolean;
  onNewBroadcast: boolean;
  onNewTipsterMessage: boolean;
  freePickTemplate: string;
  vipPickTemplate: string;
  broadcastTemplate: string;
}

export interface NotificationsConfig {
  enabled: boolean;
  oneSignal: OneSignalConfig;
  automatic: AutomaticPushConfig;
}

export interface ChatMessage {
  id: string;
  agentId: SportAgentId;
  sender: 'user' | 'agent';
  content: string;
  timestamp: string;
}

export interface PlatformStats {
  totalMembers: number;
  activeMembers: number;
  expiredMembers: number;
  mrr: number;
  monthlyRevenue: number;
  conversionRate: number; // e.g. 45
  totalPicksThisMonth: number;
  wonPicksThisMonth: number;
  lostPicksThisMonth: number;
}

export interface VipOpenConfig {
  enabled: boolean;
  openedAt: string | null;
  expiresAt: string | null;
  durationValue: number;
  durationUnit: 'hours' | 'days';
}

export type SuperBankerSport = 'foot' | 'basket' | 'tennis' | 'sport_us' | 'autre';

export interface SuperBankerItem {
  id: string;
  title: string;
  sport: SuperBankerSport;
  dateTime: string; // ISO string
  imageUrl: string; // Data URL or hosted/Supabase URL
  odds?: number; // Cote du ticket (ex: 1.95)
  stakeUnits?: number; // Somme misée en € (ex: 100)
  isVip: boolean;
  isActive: boolean;
  expiresAt: string | null;
  resultStatus?: 'live' | 'win' | 'loss' | 'void' | 'archived' | 'pending';
  createdAt: string;
}

export interface BankrollAdjustments {
  PUBLIC: number;
  VIP: number;
  SUPER_BANKER: number;
}


