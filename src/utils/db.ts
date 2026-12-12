import { SportAgent, Pick, Member, ChatMessage, PlatformStats, SportAgentId, Broadcast, MonetisationConfig, AdsConfig, NotificationsConfig, VipOpenConfig, SuperBankerItem, BankrollAdjustments } from '../types';
import { archiveAndPurgeExpiredMonths, clearSeasonArchives, loadSeasonArchives, SeasonArchiveStore } from './seasonArchive';
import { deleteSuperBankerImageIfSupabase } from './superBankerUtils';
import {
  archiveAndPurgeExpiredSuperBankers,
  archiveSuperBankerItemsIntoStore,
  getLocalMonthKeyFromIso,
  getSuperBankerPurgeCutoffMonthKey,
  loadSuperBankerArchives,
  saveSuperBankerArchives,
} from './superBankerArchive';
import { compareDateTimesDesc } from './pickDisplay';

import {
  DB_UPDATED_EVENT,
  clearAllPicksInSupabase,
  deleteBroadcastFromSupabase,
  deleteMemberFromSupabase,
  deletePickFromSupabase,
  deleteSuperBankerFromSupabase,
  pushAgentToSupabase,
  pushAppConfigToSupabase,
  pushBroadcastToSupabase,
  pushMemberToSupabase,
  pushNotificationsPublicToSupabase,
  pushPickToSupabase,
  registerRecomputeStatsCallback,
  syncSuperBankersListToSupabase,
} from './supabaseSync';
import { initOneSignalIfConfigured } from './pushNotifications';

function dispatchDbUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DB_UPDATED_EVENT));
  }
}

// Constants for initial generation
const START_DATE_MS = new Date().getTime() - 90 * 24 * 60 * 60 * 1000; // 90 days ago

// Helper to generate realistic historical picks
// Helper to generate realistic historical picks
function generateHistoricalPicks(): Pick[] {
  const now = new Date();
  const createDate = (dayOffset: number, hour: number = 20, minute: number = 45) => {
    const d = new Date(now);
    d.setDate(now.getDate() + dayOffset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  return [
    // --- TODAY (Day 0) ---
    {
      id: 'pick-today-1',
      agentId: 'foot',
      matchName: 'Manchester City vs Arsenal',
      betType: 'Plus de 1,5 buts',
      odds: 1.42,
      stakeUnits: 50,
      status: 'pending',
      analysis: 'Choc au sommet de Premier League. Statistiques xG offensif très élevées (City 2.4, Arsenal 1.9). Le over 1.5 est un verrou statistique majeur.',
      dateTime: createDate(0, 21, 0),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'PREMIER LEAGUE',
      score: '.-.'
    },
    {
      id: 'pick-today-2',
      agentId: 'foot',
      matchName: 'Real Madrid vs FC Séville',
      betType: 'Victoire Real Madrid',
      odds: 1.55,
      stakeUnits: 60,
      status: 'win',
      analysis: 'Le Real Madrid au Santiago Bernabéu est intraitable face aux équipes de milieu de tableau. Séville privé de ses 2 défenseurs centraux.',
      dateTime: createDate(0, 17, 0),
      isPublic: false,
      sport: 'foot',
      pickType: 'simple',
      league: 'LA LIGA',
      score: '3 - 1'
    },
    {
      id: 'pick-today-3',
      agentId: 'nba',
      matchName: 'Boston Celtics vs Miami Heat',
      betType: 'Celtics -4.5 Handicap',
      odds: 1.88,
      stakeUnits: 40,
      status: 'pending',
      analysis: 'TD Garden à guichets fermés. Miami en back-to-back avec fatigue physique prononcée en deuxième mi-temps.',
      dateTime: createDate(0, 23, 30),
      isPublic: false,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '.-.'
    },
    {
      id: 'pick-today-4',
      agentId: 'safe',
      matchName: 'Paris SG vs Olympique de Marseille',
      betType: '1X (PSG ou Nul) & Plus de 1.5 buts',
      odds: 1.38,
      stakeUnits: 70,
      status: 'win',
      analysis: 'Le classique français. Le PSG n a plus perdu au Parc des Princes contre l OM depuis plus de 4 ans. Très forte sécurité.',
      dateTime: createDate(0, 15, 0),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'LIGUE 1',
      score: '2 - 0'
    },

    // --- YESTERDAY (Day -1) ---
    {
      id: 'pick-yest-1',
      agentId: 'foot',
      matchName: 'Liverpool vs Chelsea',
      betType: 'Plus de 2.5 buts',
      odds: 1.68,
      stakeUnits: 50,
      status: 'win',
      analysis: 'Attaques en feu et défenses fébriles. Anfield pousse fort dès les premières minutes.',
      dateTime: createDate(-1, 20, 45),
      isPublic: false,
      sport: 'foot',
      pickType: 'simple',
      league: 'PREMIER LEAGUE',
      score: '3 - 2'
    },
    {
      id: 'pick-yest-2',
      agentId: 'nba',
      matchName: 'LA Lakers vs Golden State Warriors',
      betType: 'LeBron James Over 24.5 Points',
      odds: 1.90,
      stakeUnits: 45,
      status: 'win',
      analysis: 'Match à forte intensité télévisé en prime time national. LeBron tourne à 27.4 pts de moyenne face aux Warriors.',
      dateTime: createDate(-1, 22, 0),
      isPublic: true,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '118 - 112'
    },
    {
      id: 'pick-yest-3',
      agentId: 'safe',
      matchName: 'Bayern Munich vs Borussia Dortmund',
      betType: 'Victoire Bayern Munich',
      odds: 1.48,
      stakeUnits: 60,
      status: 'win',
      analysis: 'Der Klassiker. Le Bayern à l Allianz Arena domine historiquement Dortmund dans 82% des confrontations directes.',
      dateTime: createDate(-1, 18, 30),
      isPublic: false,
      sport: 'foot',
      pickType: 'simple',
      league: 'BUNDESLIGA',
      score: '4 - 1'
    },

    // --- DAY -2 ---
    {
      id: 'pick-d2-1',
      agentId: 'foot',
      matchName: 'Atletico Madrid vs Villarreal',
      betType: 'Victoire Atletico Madrid',
      odds: 1.75,
      stakeUnits: 40,
      status: 'win',
      analysis: 'Le bloc solide de Simeone à domicile. Villarreal encaisse systématiquement sur phases arrêtées.',
      dateTime: createDate(-2, 21, 0),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'LA LIGA',
      score: '2 - 0'
    },
    {
      id: 'pick-d2-2',
      agentId: 'nba',
      matchName: 'Dallas Mavericks vs Phoenix Suns',
      betType: 'Luka Doncic Over 8.5 Passes',
      odds: 1.82,
      stakeUnits: 40,
      status: 'win',
      analysis: 'Phoenix double prise systématiquement Luka à la sortie du pick & roll, libérant des shoots ouverts pour ses ailiers.',
      dateTime: createDate(-2, 23, 0),
      isPublic: false,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '112 - 108'
    },
    {
      id: 'pick-d2-3',
      agentId: 'safe',
      matchName: 'Inter Milan + Arsenal Combiné',
      betType: 'Victoire Inter & Arsenal',
      odds: 1.85,
      stakeUnits: 50,
      status: 'loss',
      analysis: 'Combiné deux favoris européens. Inter neutralisé sur un score nul surprise 1-1 en fin de match.',
      dateTime: createDate(-2, 19, 0),
      isPublic: false,
      sport: 'foot',
      pickType: 'combiné',
      league: 'COMBINÉ',
      score: '1 - 1',
      selections: [
        {
          matchName: 'Inter Milan vs AS Roma',
          league: 'SERIE A',
          sport: 'foot',
          betType: 'Victoire Inter Milan',
          odds: 1.45,
          score: '1 - 1',
          status: 'loss'
        },
        {
          matchName: 'Arsenal vs Everton',
          league: 'PREMIER LEAGUE',
          sport: 'foot',
          betType: 'Victoire Arsenal',
          odds: 1.28,
          score: '2 - 0',
          status: 'win'
        }
      ]
    },

    // --- DAY -3 ---
    {
      id: 'pick-d3-1',
      agentId: 'foot',
      matchName: 'Juventus vs AC Milan',
      betType: 'Moins de 2.5 buts',
      odds: 1.65,
      stakeUnits: 45,
      status: 'win',
      analysis: 'Deux défenses de fer en Italie. Tendance historique nette au Under 2.5 lors des chocs directs.',
      dateTime: createDate(-3, 20, 45),
      isPublic: false,
      sport: 'foot',
      pickType: 'simple',
      league: 'SERIE A',
      score: '1 - 0'
    },
    {
      id: 'pick-d3-2',
      agentId: 'nba',
      matchName: 'Novak Djokovic vs Carlos Alcaraz',
      betType: 'Plus de 21.5 Jeux',
      odds: 1.78,
      stakeUnits: 50,
      status: 'win',
      analysis: 'Finale Masters 1000. Deux monstres physiques. Très forte probabilité d un set décisif ou d un tie-break serré.',
      dateTime: createDate(-3, 16, 0),
      isPublic: true,
      sport: 'tennis',
      pickType: 'simple',
      league: 'ATP MASTERS',
      score: '6-4, 4-6, 7-6'
    },

    // --- DAY -4 ---
    {
      id: 'pick-d4-1',
      agentId: 'foot',
      matchName: 'Lyon vs Lille',
      betType: 'Les deux équipes marquent',
      odds: 1.70,
      stakeUnits: 40,
      status: 'loss',
      analysis: 'Match ouvert attendu au Groupama Stadium, mais Lille s est montré inhabituellement stérile en attaque.',
      dateTime: createDate(-4, 21, 0),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'LIGUE 1',
      score: '1 - 0'
    },
    {
      id: 'pick-d4-2',
      agentId: 'safe',
      matchName: 'Man City ou Nul + Real Madrid ou Nul',
      betType: 'Double Chance Sécurisée',
      odds: 1.40,
      stakeUnits: 80,
      status: 'win',
      analysis: 'Stratégie long terme à risque minimal. Victoire de City 3-0 et nul du Real 1-1.',
      dateTime: createDate(-4, 18, 0),
      isPublic: false,
      sport: 'foot',
      pickType: 'combiné',
      league: 'COMBINÉ',
      score: 'Validé',
      selections: [
        {
          matchName: 'Manchester City vs Chelsea',
          league: 'PREMIER LEAGUE',
          sport: 'foot',
          betType: 'Double Chance: 1X (Man City ou Nul)',
          odds: 1.18,
          score: '3 - 0',
          status: 'win'
        },
        {
          matchName: 'Real Madrid vs Atletico Madrid',
          league: 'LA LIGA',
          sport: 'foot',
          betType: 'Double Chance: 1X (Real Madrid ou Nul)',
          odds: 1.19,
          score: '1 - 1',
          status: 'win'
        }
      ]
    },

    // --- DAY -5 ---
    {
      id: 'pick-d5-1',
      agentId: 'foot',
      matchName: 'Monaco vs Rennes',
      betType: 'Victoire Monaco',
      odds: 1.95,
      stakeUnits: 35,
      status: 'win',
      analysis: 'Monaco impressionne offensivement à Louis II. Belle cote value détectée par notre algorithme.',
      dateTime: createDate(-5, 17, 0),
      isPublic: false,
      sport: 'foot',
      pickType: 'simple',
      league: 'LIGUE 1',
      score: '3 - 2'
    },
    {
      id: 'pick-d5-2',
      agentId: 'nba',
      matchName: 'Denver Nuggets vs LA Clippers',
      betType: 'Jokic 29 points',
      odds: 2.10,
      stakeUnits: 30,
      status: 'win',
      analysis: 'Jokic affronte les Clippers qui manquent de pivot protecteur de cercle. Triple double rentré dès le 3ème quart-temps !',
      dateTime: createDate(-5, 23, 30),
      isPublic: true,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '100 - 100'
    },

    // --- DAY -6 ---
    {
      id: 'pick-d6-1',
      agentId: 'safe',
      matchName: 'Jannik Sinner vs Daniil Medvedev',
      betType: 'Victoire Jannik Sinner',
      odds: 1.45,
      stakeUnits: 65,
      status: 'win',
      analysis: 'Sinner sur dur indoor est actuellement le joueur le plus dominateur du circuit ATP.',
      dateTime: createDate(-6, 15, 30),
      isPublic: false,
      sport: 'tennis',
      pickType: 'simple',
      league: 'ATP FINALS',
      score: '6-3, 6-4'
    },
    {
      id: 'pick-d6-2',
      agentId: 'foot',
      matchName: 'Aston Villa vs Tottenham',
      betType: 'Plus de 2.5 buts',
      odds: 1.58,
      stakeUnits: 45,
      status: 'win',
      analysis: 'Deux blocs offensifs qui jouent haut sur le terrain. Festival de buts confirmé.',
      dateTime: createDate(-6, 17, 30),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'PREMIER LEAGUE',
      score: '2 - 2'
    },

    // --- DAY -7 ---
    {
      id: 'pick-d7-1',
      agentId: 'nba',
      matchName: 'New York Knicks vs Philadelphia 76ers',
      betType: 'Moins de 218.5 Points',
      odds: 1.92,
      stakeUnits: 40,
      status: 'loss',
      analysis: 'Rythme lent et bagarre au Madison Square Garden mais prolongation inattendue qui fait basculer le over.',
      dateTime: createDate(-7, 21, 0),
      isPublic: false,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '115 - 110 (OT)'
    },

    // --- OLDER ARCHIVES (15+ days ago, for October / September 2026 archives) ---
    {
      id: 'pick-arch-1',
      agentId: 'foot',
      matchName: 'Arsenal vs Paris SG',
      betType: 'Victoire Arsenal',
      odds: 1.85,
      stakeUnits: 60,
      status: 'win',
      analysis: 'Domination tactique d Arteta face au bloc parisien à l Emirates.',
      dateTime: createDate(-22, 21, 0),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'LIGUE DES CHAMPIONS',
      score: '2 - 0'
    },
    {
      id: 'pick-arch-2',
      agentId: 'nba',
      matchName: 'Golden State Warriors vs Portland Trail Blazers',
      betType: 'Warriors -6.5',
      odds: 1.90,
      stakeUnits: 50,
      status: 'win',
      analysis: 'Curry intouchable derrière l arc avec 7 tirs primés.',
      dateTime: createDate(-25, 22, 30),
      isPublic: false,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '124 - 106'
    },
    {
      id: 'pick-arch-3',
      agentId: 'safe',
      matchName: 'Real Madrid vs Borussia Dortmund',
      betType: 'Real Madrid gagne',
      odds: 1.50,
      stakeUnits: 75,
      status: 'win',
      analysis: 'Remontada légendaire en seconde période au Bernabéu.',
      dateTime: createDate(-28, 21, 0),
      isPublic: false,
      sport: 'foot',
      pickType: 'simple',
      league: 'LIGUE DES CHAMPIONS',
      score: '5 - 2'
    },
    {
      id: 'pick-arch-4',
      agentId: 'foot',
      matchName: 'Marseille vs Montpellier',
      betType: 'Victoire Marseille & Over 1.5',
      odds: 1.72,
      stakeUnits: 45,
      status: 'win',
      analysis: 'OM en démonstration offensive à l extérieur.',
      dateTime: createDate(-35, 20, 45),
      isPublic: true,
      sport: 'foot',
      pickType: 'simple',
      league: 'LIGUE 1',
      score: '5 - 0'
    },
    {
      id: 'pick-arch-5',
      agentId: 'nba',
      matchName: 'Celtics vs Knicks',
      betType: 'Celtics gagne & Over 215.5',
      odds: 2.10,
      stakeUnits: 40,
      status: 'win',
      analysis: 'Match d ouverture NBA avec record historique de shoots à 3 points égalé par Boston.',
      dateTime: createDate(-42, 23, 0),
      isPublic: false,
      sport: 'basket',
      pickType: 'simple',
      league: 'NBA',
      score: '132 - 109'
    }
  ];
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
  stripe: { publicKey: '', secretKey: '', webhookSecret: '', isProduction: false },
  paypal: { clientId: '', clientSecret: '', isProduction: false }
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

const INITIAL_VIP_OPEN: VipOpenConfig = {
  enabled: false,
  openedAt: null,
  expiresAt: null,
  durationValue: 24,
  durationUnit: 'hours'
};

const INITIAL_BANKROLL_ADJUSTMENTS: BankrollAdjustments = {
  PUBLIC: 0,
  VIP: 0,
  SUPER_BANKER: 0,
};

function initializeLocalStorage() {
  const cachedAgents = localStorage.getItem('betofday_agents');
  if (!cachedAgents || cachedAgents.includes('Marcus') || cachedAgents.includes('Sophia') || cachedAgents.includes('Football Européen') || !cachedAgents.includes('facebookUrl') || !cachedAgents.includes('telegramUrl')) {
    localStorage.setItem('betofday_agents', JSON.stringify(INITIAL_AGENTS));
  }
  // One-time clean launch wipe before Dec 2026 real bets (strictly preserves NBA logos, catalogs, branding, notifications & members)
  if (!localStorage.getItem('betofday_clean_launch_20261201_v1')) {
    localStorage.setItem('betofday_picks_v3', JSON.stringify([]));
    localStorage.setItem('betofday_picks_v4_seeded', 'true');
    clearSeasonArchives();
    localStorage.setItem('betofday_super_banker_v1', JSON.stringify([]));
    localStorage.removeItem('betofday_superbanker_archives_v1');

    // Remove only demo broadcasts (b-1, b-2, b-3) while keeping any user-created posts
    const existingBroadcastsRaw = localStorage.getItem('betofday_broadcasts');
    if (existingBroadcastsRaw) {
      try {
        const parsedB = JSON.parse(existingBroadcastsRaw);
        if (Array.isArray(parsedB)) {
          const demoIds = new Set(['b-1', 'b-2', 'b-3']);
          const keptB = parsedB.filter((b: any) => !demoIds.has(b?.id));
          localStorage.setItem('betofday_broadcasts', JSON.stringify(keptB));
        }
      } catch {
        localStorage.setItem('betofday_broadcasts', JSON.stringify([]));
      }
    } else {
      localStorage.setItem('betofday_broadcasts', JSON.stringify([]));
    }

    localStorage.setItem('betofday_clean_launch_20261201_v1', 'true');
  }

  if (!localStorage.getItem('betofday_picks_v4_seeded')) {
    localStorage.setItem('betofday_picks_v3', JSON.stringify([]));
    localStorage.setItem('betofday_picks_v4_seeded', 'true');
  } else if (localStorage.getItem('betofday_picks_v3')) {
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

      const cleaned = parsedPicks.filter((p) => !p.id.startsWith('pick-fut'));
      const { activePicks, purgedCount } = archiveAndPurgeExpiredMonths(cleaned);
      if (updated || cleaned.length !== parsedPicks.length || purgedCount > 0) {
        localStorage.setItem('betofday_picks_v3', JSON.stringify(activePicks));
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
    localStorage.setItem('betofday_broadcasts', JSON.stringify([]));
  }
}

export const dbStore = {
  // Initialize
  init: () => {
    initializeLocalStorage();
    dbStore.recomputeAgentStats(false);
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
      void pushAgentToSupabase(updatedAgent);
      dispatchDbUpdated();
    }
  },

  // PICKS
  getPicks: (): Pick[] => {
    initializeLocalStorage();
    const raw: Pick[] = JSON.parse(localStorage.getItem('betofday_picks_v3') || '[]');
    const validPicks = raw.filter((p) => !p.id.startsWith('pick-fut'));
    const { activePicks, purgedCount } = archiveAndPurgeExpiredMonths(validPicks);
    if (purgedCount > 0 || validPicks.length !== raw.length) {
      localStorage.setItem('betofday_picks_v3', JSON.stringify(activePicks));
    }
    return activePicks.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  },

  getSeasonArchives: (): SeasonArchiveStore => {
    return loadSeasonArchives();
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
    dbStore.recomputeAgentStats(true);
    void pushPickToSupabase(pick);
    dispatchDbUpdated();
  },

  deletePick: (id: string) => {
    const picks = dbStore.getPicks();
    const filtered = picks.filter(p => p.id !== id);
    localStorage.setItem('betofday_picks_v3', JSON.stringify(filtered));
    dbStore.recomputeAgentStats(true);
    void deletePickFromSupabase(id);
    dispatchDbUpdated();
  },

  clearAllPicks: () => {
    localStorage.setItem('betofday_picks_v4_seeded', 'true');
    localStorage.setItem('betofday_picks_v3', JSON.stringify([]));
    clearSeasonArchives();
    dbStore.recomputeAgentStats(true);
    void clearAllPicksInSupabase();
    void pushAppConfigToSupabase('season_archives', {});
    dispatchDbUpdated();
  },

  resetDemoPicks: () => {
    localStorage.removeItem('betofday_picks_v4_seeded');
    localStorage.removeItem('betofday_picks_v3');
    localStorage.removeItem('betofday_agents');
    clearSeasonArchives();
    dbStore.init();
    dispatchDbUpdated();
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

  saveMember: (member: Member, options?: { skipCloudSync?: boolean }) => {
    const members = dbStore.getMembers();
    const index = members.findIndex(m => m.id === member.id);
    if (index !== -1) {
      members[index] = member;
    } else {
      members.unshift(member);
    }
    localStorage.setItem('betofday_members', JSON.stringify(members));
    if (!options?.skipCloudSync) {
      void pushMemberToSupabase(member);
    }
    dispatchDbUpdated();
  },

  deleteMember: (id: string) => {
    const members = dbStore.getMembers();
    const filtered = members.filter(m => m.id !== id);
    localStorage.setItem('betofday_members', JSON.stringify(filtered));
    void deleteMemberFromSupabase(id);
    dispatchDbUpdated();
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
  recomputeAgentStats: (syncToCloud = false) => {
    const picks = dbStore.getPicks();
    const agents = dbStore.getAgents();

    const updatedAgents = agents.map(agent => {
      const agentPicks = picks.filter(p => p.agentId === agent.id && p.pickType !== 'perso' && !p.imageUrl);
      const resolvedWL = agentPicks.filter(p => p.status === 'win' || p.status === 'won' || p.status === 'loss' || p.status === 'lost');
      const wonPicks = resolvedWL.filter(p => p.status === 'win' || p.status === 'won');

      const successRate = resolvedWL.length > 0
        ? Math.round((wonPicks.length / resolvedWL.length) * 100)
        : 0;

      // Compound current units starting at 3333/3334
      let bankroll = agent.id === 'nba' ? 3333 : agent.id === 'foot' ? 3333 : 3334;
      let totalStaked = 0;
      let totalReturned = 0;

      // Process chronologically (oldest first)
      const chronoPicks = [...agentPicks].reverse();
      chronoPicks.forEach(p => {
        if (p.status === 'win' || p.status === 'won') {
          bankroll += p.stakeUnits * (p.odds - 1);
          totalStaked += p.stakeUnits;
          totalReturned += p.stakeUnits * p.odds;
        } else if (p.status === 'loss' || p.status === 'lost') {
          bankroll -= p.stakeUnits;
          totalStaked += p.stakeUnits;
        }
      });

      const roi = totalStaked > 0
        ? Math.round(((totalReturned - totalStaked) / totalStaked) * 100 * 10) / 10
        : 0;

      // Calculate current streak (ignoring pending and void)
      const resolvedPicksDescending = [...resolvedWL].sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
      let streakCount = 0;
      let streakType: 'W' | 'L' | '' = '';
      if (resolvedPicksDescending.length > 0) {
        const isFirstWin = resolvedPicksDescending[0].status === 'win' || resolvedPicksDescending[0].status === 'won';
        streakType = isFirstWin ? 'W' : 'L';
        for (const p of resolvedPicksDescending) {
          const currentType = (p.status === 'win' || p.status === 'won') ? 'W' : 'L';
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
        .map(p => (p.status === 'win' || p.status === 'won') ? 'W' as const : 'L' as const)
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
    if (syncToCloud) {
      updatedAgents.forEach((ag) => {
        void pushAgentToSupabase(ag);
      });
    }
  },

  // BROADCASTS FEATURE (Purge auto tous les 5 du mois suivant, alignée sur Super Banker)
  getBroadcasts: (): Broadcast[] => {
    try {
      const raw = JSON.parse(localStorage.getItem('betofday_broadcasts') || '[]');
      if (!Array.isArray(raw)) return [];
      const cutoffMonthKey = getSuperBankerPurgeCutoffMonthKey(new Date());
      const kept: Broadcast[] = [];
      const expired: Broadcast[] = [];

      for (const b of raw as Broadcast[]) {
        const mKey = getLocalMonthKeyFromIso(b?.dateTime);
        if (mKey && mKey < cutoffMonthKey) {
          expired.push(b);
        } else {
          kept.push(b);
        }
      }

      if (expired.length > 0) {
        localStorage.setItem('betofday_broadcasts', JSON.stringify(kept));
        expired.forEach((b) => {
          if (b?.id) {
            void deleteBroadcastFromSupabase(b.id);
          }
        });
      }
      return kept;
    } catch {
      return [];
    }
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
    void pushBroadcastToSupabase(broadcast);
    dispatchDbUpdated();
  },

  deleteBroadcast: (id: string) => {
    const broadcasts = dbStore.getBroadcasts();
    const filtered = broadcasts.filter(b => b.id !== id);
    localStorage.setItem('betofday_broadcasts', JSON.stringify(filtered));
    void deleteBroadcastFromSupabase(id);
    dispatchDbUpdated();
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
      const standardPicks = picks.filter(p => p.pickType !== 'perso' && !p.imageUrl);
      // NBA
      standardPicks.filter(p => p.agentId === 'nba' && new Date(p.dateTime).getTime() <= upToDate)
        .forEach(p => {
          if (p.status === 'win' || p.status === 'won') nbaBk += p.stakeUnits * (p.odds - 1);
          else if (p.status === 'loss' || p.status === 'lost') nbaBk -= p.stakeUnits;
        });

      // Foot
      standardPicks.filter(p => p.agentId === 'foot' && new Date(p.dateTime).getTime() <= upToDate)
        .forEach(p => {
          if (p.status === 'win' || p.status === 'won') footBk += p.stakeUnits * (p.odds - 1);
          else if (p.status === 'loss' || p.status === 'lost') footBk -= p.stakeUnits;
        });

      // Safe
      standardPicks.filter(p => p.agentId === 'safe' && new Date(p.dateTime).getTime() <= upToDate)
        .forEach(p => {
          if (p.status === 'win' || p.status === 'won') safeBk += p.stakeUnits * (p.odds - 1);
          else if (p.status === 'loss' || p.status === 'lost') safeBk -= p.stakeUnits;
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
    void pushAppConfigToSupabase('ads', config);
    dispatchDbUpdated();
  },

  // NOTIFICATIONS CONFIG
  getNotificationsConfig: (): NotificationsConfig => {
    initializeLocalStorage();
    return JSON.parse(localStorage.getItem('betofday_notifications') || JSON.stringify(INITIAL_NOTIFICATIONS));
  },

  saveNotificationsConfig: (config: NotificationsConfig) => {
    const sanitized: NotificationsConfig = {
      ...config,
      oneSignal: {
        ...config.oneSignal,
        restApiKey: '', // REST API Key is kept exclusively in server-side Netlify env vars
      },
    };
    localStorage.setItem('betofday_notifications', JSON.stringify(sanitized));
    void pushNotificationsPublicToSupabase(sanitized);
    initOneSignalIfConfigured();
    dispatchDbUpdated();
  },

  // CONTACT EMAIL
  getContactEmail: (): string => {
    return localStorage.getItem('betofday_contact_email') || 'mfktim@gmail.com';
  },

  saveContactEmail: (email: string) => {
    localStorage.setItem('betofday_contact_email', email);
    void pushAppConfigToSupabase('contact_email', email);
    dispatchDbUpdated();
  },

  // VIP OUVERT (PORTES OUVERTES TEMPORAIRES)
  getVipOpenConfig: (): VipOpenConfig => {
    try {
      const raw = localStorage.getItem('betofday_vip_open');
      if (!raw) return { ...INITIAL_VIP_OPEN };
      const parsed = JSON.parse(raw) as VipOpenConfig;
      if (parsed.enabled && parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now()) {
        const expiredCfg: VipOpenConfig = { ...parsed, enabled: false };
        localStorage.setItem('betofday_vip_open', JSON.stringify(expiredCfg));
        return expiredCfg;
      }
      return parsed;
    } catch {
      return { ...INITIAL_VIP_OPEN };
    }
  },

  saveVipOpenConfig: (config: VipOpenConfig) => {
    localStorage.setItem('betofday_vip_open', JSON.stringify(config));
    void pushAppConfigToSupabase('vip_open', config);
    dispatchDbUpdated();
  },

  isVipOpenActive: (): boolean => {
    const cfg = dbStore.getVipOpenConfig();
    return Boolean(cfg.enabled && cfg.expiresAt && new Date(cfg.expiresAt).getTime() > Date.now());
  },

  // AJUSTEMENTS MANUELS DU SOLDE (AFFICHAGE UNIQUEMENT, SANS AFFECTER LES CALCULS DE PARIS)
  getBankrollAdjustments: (): BankrollAdjustments => {
    try {
      const raw = localStorage.getItem('betofday_bankroll_adjustments');
      if (!raw) return { ...INITIAL_BANKROLL_ADJUSTMENTS };
      const parsed = JSON.parse(raw) as Partial<BankrollAdjustments>;
      return {
        PUBLIC: Number.isFinite(Number(parsed.PUBLIC)) ? Number(parsed.PUBLIC) : 0,
        VIP: Number.isFinite(Number(parsed.VIP)) ? Number(parsed.VIP) : 0,
        SUPER_BANKER: Number.isFinite(Number(parsed.SUPER_BANKER)) ? Number(parsed.SUPER_BANKER) : 0,
      };
    } catch {
      return { ...INITIAL_BANKROLL_ADJUSTMENTS };
    }
  },

  saveBankrollAdjustments: (adjustments: BankrollAdjustments) => {
    const sanitized: BankrollAdjustments = {
      PUBLIC: Math.round((Number(adjustments.PUBLIC) || 0) * 100) / 100,
      VIP: Math.round((Number(adjustments.VIP) || 0) * 100) / 100,
      SUPER_BANKER: Math.round((Number(adjustments.SUPER_BANKER) || 0) * 100) / 100,
    };
    localStorage.setItem('betofday_bankroll_adjustments', JSON.stringify(sanitized));
    void pushAppConfigToSupabase('bankroll_adjustments', sanitized);
    dispatchDbUpdated();
  },

  // SUPER BANKER (AFFICHAGE LIVE PERMANENT JUSQU'À RÉSULTAT/SUPPRESSION — PURGE AUTO LE 5 DU MOIS)
  getSuperBankerItems: (): SuperBankerItem[] => {
    try {
      const raw = localStorage.getItem('betofday_super_banker_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SuperBankerItem[];
      if (!Array.isArray(parsed)) return [];
      const nowMs = Date.now();
      let changed = false;

      const updated: SuperBankerItem[] = parsed.map((item) => {
        const isSettled = item.resultStatus === 'win' || item.resultStatus === 'loss' || item.resultStatus === 'void';
        const isLegacyArchived = !isSettled && item.resultStatus === 'archived';
        if (isLegacyArchived) {
          changed = true;
          return {
            ...item,
            isActive: true,
            resultStatus: 'live',
          };
        }
        return item;
      });

      const purgeRes = archiveAndPurgeExpiredSuperBankers(updated, new Date(nowMs));
      if (purgeRes.changed) {
        changed = true;
      }

      const normalized = purgeRes.keptItems.sort((a, b) => {
        const cmp = compareDateTimesDesc(a.dateTime, b.dateTime, a.createdAt, b.createdAt);
        if (cmp !== 0) return cmp;
        return (b.id || '').localeCompare(a.id || '');
      });

      if (changed) {
        localStorage.setItem('betofday_super_banker_v1', JSON.stringify(normalized));
      }
      return normalized;
    } catch {
      return [];
    }
  },

  getActiveSuperBankers: (): SuperBankerItem[] => {
    const items = dbStore.getSuperBankerItems();
    return items.filter(
      (item) =>
        item.isActive &&
        item.resultStatus !== 'win' &&
        item.resultStatus !== 'loss' &&
        item.resultStatus !== 'void' &&
        Boolean(item.imageUrl && item.imageUrl.trim().length > 0)
    );
  },

  getActiveSuperBanker: (): SuperBankerItem | null => {
    return dbStore.getActiveSuperBankers()[0] || null;
  },

  saveSuperBankerItem: (item: SuperBankerItem, options?: { deactivateOthers?: boolean }) => {
    const items = dbStore.getSuperBankerItems();
    const prevExisting = items.find((existing) => existing.id === item.id);
    if (prevExisting && prevExisting.imageUrl && prevExisting.imageUrl !== item.imageUrl) {
      void deleteSuperBankerImageIfSupabase(prevExisting.imageUrl);
    }

    const shouldDeactivateOthers = options?.deactivateOthers !== false && item.isActive;
    const base = shouldDeactivateOthers
      ? items.map((existing) =>
          existing.id !== item.id && existing.isActive
            ? {
                ...existing,
                isActive: false,
                resultStatus: existing.resultStatus === 'live' ? ('pending' as const) : existing.resultStatus,
              }
            : existing
        )
      : items;

    const index = base.findIndex((existing) => existing.id === item.id);
    if (index !== -1) {
      base[index] = item;
    } else {
      base.unshift(item);
    }

    const sortedBase = [...base].sort((a, b) => {
      const cmp = compareDateTimesDesc(a.dateTime, b.dateTime, a.createdAt, b.createdAt);
      if (cmp !== 0) return cmp;
      return (b.id || '').localeCompare(a.id || '');
    });

    localStorage.setItem('betofday_super_banker_v1', JSON.stringify(sortedBase));
    void syncSuperBankersListToSupabase(sortedBase);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('betofday:super-banker-updated'));
    }
    dispatchDbUpdated();
  },

  deactivateAllSuperBankers: () => {
    const items = dbStore.getSuperBankerItems();
    const updated = items.map((item) =>
      item.isActive
        ? {
            ...item,
            isActive: false,
            resultStatus: item.resultStatus === 'live' ? ('pending' as const) : item.resultStatus,
          }
        : item
    );
    localStorage.setItem('betofday_super_banker_v1', JSON.stringify(updated));
    void syncSuperBankersListToSupabase(updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('betofday:super-banker-updated'));
    }
    dispatchDbUpdated();
  },

  deleteSuperBankerItem: (id: string) => {
    const items = dbStore.getSuperBankerItems();
    const target = items.find((item) => item.id === id);
    if (target) {
      void deleteSuperBankerImageIfSupabase(target.imageUrl);
    }
    const filtered = items.filter((item) => item.id !== id);
    localStorage.setItem('betofday_super_banker_v1', JSON.stringify(filtered));
    void deleteSuperBankerFromSupabase(id, filtered);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('betofday:super-banker-updated'));
    }
    dispatchDbUpdated();
  },

  purgeArchivedSuperBankers: (): number => {
    const items = dbStore.getSuperBankerItems();
    const toRemove = items.filter((item) => !item.isActive);
    if (toRemove.length > 0) {
      const store = loadSuperBankerArchives();
      if (archiveSuperBankerItemsIntoStore(toRemove, store)) {
        saveSuperBankerArchives(store);
      }
      void pushAppConfigToSupabase('superbanker_archives', store);
      toRemove.forEach((item) => {
        void deleteSuperBankerImageIfSupabase(item.imageUrl);
      });
    }
    const remaining = items.filter((item) => item.isActive);
    localStorage.setItem('betofday_super_banker_v1', JSON.stringify(remaining));
    if (toRemove.length > 0) {
      void Promise.all(toRemove.map((r) => deleteSuperBankerFromSupabase(r.id, remaining)));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('betofday:super-banker-updated'));
    }
    dispatchDbUpdated();
    return toRemove.length;
  }
};

registerRecomputeStatsCallback(() => dbStore.recomputeAgentStats(false));
