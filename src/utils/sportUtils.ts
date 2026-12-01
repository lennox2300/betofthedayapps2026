import { Pick } from '../types';

export type MainSportCategory = 'Foot' | 'Basket' | 'Tennis' | 'Multisport';

export const ALL_MANAGED_SPORTS: MainSportCategory[] = ['Foot', 'Basket', 'Tennis', 'Multisport'];
export const PUBLIC_MANAGED_SPORTS: MainSportCategory[] = ['Foot', 'Basket', 'Tennis'];

export function getMainSportLabel(sport: MainSportCategory): string {
  return sport === 'Multisport' ? 'US' : sport;
}

/**
 * Normalise une chaîne sport unitaire vers une des 4 catégories principales.
 * Retourne null pour les étiquettes génériques (ex: ticket_perso) qui ne désignent pas un sport.
 */
export function normalizeSingleSport(sport?: string): MainSportCategory | null {
  if (!sport) return null;
  const s = sport.toLowerCase().trim();
  if (!s || s === 'ticket_perso' || s === 'perso' || s === 'ticket') {
    return null;
  }
  if (s.includes('foot') || s === 'soccer') return 'Foot';
  if (s.includes('basket') || s === 'nba') return 'Basket';
  if (s.includes('tennis')) return 'Tennis';
  if (
    s.includes('nfl') ||
    s.includes('mlb') ||
    s.includes('mma') ||
    s.includes('ufc') ||
    s.includes('hockey') ||
    s.includes('boxe') ||
    s.includes('rugby') ||
    s.includes('sport_us') ||
    s.includes('multisport') ||
    s.includes('us')
  ) {
    return 'Multisport';
  }
  return 'Multisport';
}

/**
 * Classe un ticket (Pick) dans UNE SEULE catégorie parmi : Foot, Basket, Tennis ou Multisport.
 * - Un ticket sur un seul sport va dans la carte de ce sport.
 * - Un ticket combiné qui mélange plusieurs sports va dans Multisport.
 * - Un ticket de sport US / autre sport reste dans Multisport.
 * - Le bookmaker et le tag Ticket / Ticket perso ne servent jamais à classer.
 */
export function classifyPickSport(p: Pick): MainSportCategory {
  if (p.selections && p.selections.length > 0) {
    const distinctSports = new Set<MainSportCategory>();
    for (const sel of p.selections) {
      const resolved = normalizeSingleSport(sel.sport) ?? normalizeSingleSport(p.sport);
      if (resolved) {
        distinctSports.add(resolved);
      }
    }
    if (distinctSports.size > 1 || distinctSports.has('Multisport')) {
      return 'Multisport';
    }
    if (distinctSports.size === 1) {
      return Array.from(distinctSports)[0];
    }
    return 'Multisport';
  }

  const single = normalizeSingleSport(p.sport);
  if (single) return single;

  return 'Multisport';
}

export function getSportEmoji(sport: string): string {
  switch (sport) {
    case 'Foot': return '⚽';
    case 'Basket': return '🏀';
    case 'Tennis': return '🎾';
    case 'Multisport': return '🏆';
    default: return '🏆';
  }
}

export function isGenericUsSport(sport?: string): boolean {
  if (!sport) return true;
  const s = sport.toLowerCase().trim();
  if (!s) return true;
  if (
    s.includes('foot') ||
    s === 'soccer' ||
    s.includes('basket') ||
    s === 'nba' ||
    s.includes('tennis') ||
    s.includes('hockey') ||
    s.includes('nhl') ||
    s.includes('boxe') ||
    s.includes('mma') ||
    s.includes('ufc') ||
    s.includes('rugby') ||
    s.includes('mlb') ||
    s.includes('baseball') ||
    s.includes('nfl')
  ) {
    return false;
  }
  return (
    s.includes('sport_us') ||
    s.includes('multisport') ||
    s === 'us' ||
    s === 'ticket_perso' ||
    s === 'perso' ||
    s === 'ticket'
  );
}

export function getSelectionSportEmoji(sport?: string): string {
  if (!sport) return '🏆';
  const s = sport.toLowerCase().trim();
  if (s.includes('foot') || s === 'soccer') return '⚽';
  if (s.includes('basket') || s === 'nba') return '🏀';
  if (s.includes('tennis')) return '🎾';
  if (s.includes('hockey') || s.includes('nhl')) return '🏒';
  if (s.includes('boxe')) return '🥊';
  if (s.includes('mma') || s.includes('ufc')) return '🥋';
  if (s.includes('rugby')) return '🏉';
  if (s.includes('mlb') || s.includes('baseball')) return '⚾️';
  if (s.includes('nfl') || s.includes('sport_us')) return '🏈';
  return '🏆';
}

export type DetailedSportCategory =
  | 'Foot'
  | 'Tennis'
  | 'Basket'
  | 'NHL'
  | 'NFL'
  | 'MMA'
  | 'Rugby'
  | 'MLB'
  | 'Multi';

export const PUBLIC_DETAILED_SPORTS: DetailedSportCategory[] = [
  'Foot',
  'Tennis',
  'Basket',
];

export const CORE_DETAILED_SPORTS: DetailedSportCategory[] = [
  'Foot',
  'Tennis',
  'Basket',
  'NHL',
  'MMA',
];

export const DYNAMIC_DETAILED_SPORTS: DetailedSportCategory[] = [
  'Rugby',
  'NFL',
  'MLB',
  'Multi',
];

export const ALL_DETAILED_SPORTS: DetailedSportCategory[] = [
  'Foot',
  'Tennis',
  'Basket',
  'NHL',
  'NFL',
  'MMA',
  'Rugby',
  'MLB',
  'Multi',
];

export function getDetailedSportMeta(sport: DetailedSportCategory): {
  key: DetailedSportCategory;
  label: string;
  shortLabel: string;
  emoji: string;
} {
  switch (sport) {
    case 'Foot':
      return { key: 'Foot', label: 'Football', shortLabel: 'Foot', emoji: '⚽' };
    case 'Tennis':
      return { key: 'Tennis', label: 'Tennis', shortLabel: 'Tennis', emoji: '🎾' };
    case 'Basket':
      return { key: 'Basket', label: 'Basketball', shortLabel: 'Basket', emoji: '🏀' };
    case 'NHL':
      return { key: 'NHL', label: 'NHL / Hockey', shortLabel: 'NHL', emoji: '🏒' };
    case 'NFL':
      return { key: 'NFL', label: 'NFL / Foot US', shortLabel: 'NFL', emoji: '🏈' };
    case 'MMA':
      return { key: 'MMA', label: 'MMA / Boxe', shortLabel: 'MMA', emoji: '🥋' };
    case 'Rugby':
      return { key: 'Rugby', label: 'Rugby', shortLabel: 'Rugby', emoji: '🏉' };
    case 'MLB':
      return { key: 'MLB', label: 'MLB / Baseball', shortLabel: 'MLB', emoji: '⚾️' };
    case 'Multi':
      return { key: 'Multi', label: 'Autres sports / Multi', shortLabel: 'Multi', emoji: '🏆' };
  }
}

export function resolveSingleDetailedSport(
  sport?: string,
  league?: string,
  matchName?: string
): DetailedSportCategory | null {
  const s = (sport || '').toLowerCase().trim();
  const ctx = `${league || ''} ${matchName || ''}`.toLowerCase();

  if (s && s !== 'ticket_perso' && s !== 'perso' && s !== 'ticket') {
    if (s.includes('foot') || s === 'soccer') return 'Foot';
    if (s.includes('tennis')) return 'Tennis';
    if (s.includes('basket') || s === 'nba') return 'Basket';
    if (s.includes('hockey') || s.includes('nhl')) return 'NHL';
    if (s.includes('nfl')) return 'NFL';
    if (s.includes('mlb') || s.includes('baseball')) return 'MLB';
    if (s.includes('mma') || s.includes('ufc') || s.includes('boxe')) return 'MMA';
    if (s.includes('rugby')) return 'Rugby';
    if (s.includes('sport_us') || s === 'us') {
      if (ctx.includes('nhl') || ctx.includes('hockey') || ctx.includes('khl')) return 'NHL';
      if (ctx.includes('mlb') || ctx.includes('baseball')) return 'MLB';
      if (ctx.includes('ufc') || ctx.includes('mma') || ctx.includes('bellator')) return 'MMA';
      if (ctx.includes('nba') || ctx.includes('basket')) return 'Basket';
      return 'NFL';
    }
    if (s.includes('multisport') || s === 'autre' || s === 'other' || s.includes('autre')) return 'Multi';
  }

  // Context clues if sport tag is empty or generic ticket_perso
  if (ctx.includes('nhl') || ctx.includes('hockey')) return 'NHL';
  if (ctx.includes('nfl') || ctx.includes('super bowl')) return 'NFL';
  if (ctx.includes('ufc') || ctx.includes('mma') || ctx.includes('boxe')) return 'MMA';
  if (ctx.includes('mlb') || ctx.includes('baseball')) return 'MLB';
  if (ctx.includes('rugby') || ctx.includes('top 14') || ctx.includes('six nations')) return 'Rugby';

  return null;
}

/**
 * Classe un ticket (Pick) dans son sport détaillé individuel
 * (Football, Tennis, Basket, NHL, NFL, MMA, Rugby, MLB, ou Multi pour combinés mixtes).
 */
export function classifyDetailedPickSport(p: Pick): DetailedSportCategory {
  if (p.selections && p.selections.length > 0) {
    const distinct = new Set<DetailedSportCategory>();
    for (const sel of p.selections) {
      const resolved =
        resolveSingleDetailedSport(sel.sport, sel.league, sel.matchName) ??
        resolveSingleDetailedSport(p.sport, p.league, p.matchName);
      if (resolved) distinct.add(resolved);
    }
    if (distinct.size === 1) return Array.from(distinct)[0];
    if (distinct.size > 1) return 'Multi';
  }

  const single = resolveSingleDetailedSport(p.sport, p.league, p.matchName);
  return single ?? 'Multi';
}

