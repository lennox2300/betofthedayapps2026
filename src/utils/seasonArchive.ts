import { Pick, SportAgentId } from '../types';
import {
  ALL_DETAILED_SPORTS,
  DetailedSportCategory,
  MainSportCategory,
  classifyDetailedPickSport,
  classifyPickSport,
} from './sportUtils';
import {
  RubriqueKey,
  formatParisDateIso,
  getParisDateIso,
  getPickProfit,
  isPickLost,
  isPickSettled,
  isPickVoid,
  isPickWon,
  isStandardBetPick,
  roundEuroCents,
} from './pickDisplay';

export const SEASON_ARCHIVES_STORAGE_KEY = 'betofday_season_archives_v1';

// Ordre des 12 mois d'une saison (1er septembre -> 31 août)
export const SEASON_MONTH_NUMBERS = [
  '09',
  '10',
  '11',
  '12',
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
] as const;

export interface SeasonMonthDescriptor {
  num: string; // '09' .. '08'
  monthKey: string; // 'YYYY-MM'
  year: number;
  monthIndex: number; // 0 .. 11
  fullLabel: string; // 'Novembre 2026'
  shortLabel: string; // 'Nov'
}

export interface SeasonInfo {
  seasonId: string; // e.g. '2026-2027'
  label: string; // e.g. 'Saison 2026/2027'
  startYear: number;
  endYear: number;
  startMonthKey: string; // e.g. '2026-09'
  endMonthKey: string; // e.g. '2027-08'
  endDateLabel: string; // e.g. '31 août 2027'
  months: SeasonMonthDescriptor[];
}

export interface ArchivedOutcomeEntry {
  ts: number;
  won?: boolean;
  outcome?: 'W' | 'L' | 'V';
  id?: string;
}

export function resolveArchivedOutcome(entry: ArchivedOutcomeEntry): 'W' | 'L' | 'V' {
  if (entry.outcome === 'W' || entry.outcome === 'L' || entry.outcome === 'V') {
    return entry.outcome;
  }
  return entry.won ? 'W' : 'L';
}

export interface ArchivedSportStat {
  count: number;
  wins: number;
  losses: number;
  profit: number;
  wlMises?: number;
  oddsSum?: number;
  oddsCount?: number;
  recentOutcomes: ArchivedOutcomeEntry[];
}

export interface ArchivedDayStat {
  count: number;
  profit: number;
  bySport?: Partial<Record<MainSportCategory, { count: number; profit: number }>>;
}

export interface ArchivedAtomicBucket {
  settledCount: number;
  wins: number;
  losses: number;
  profit: number;
  wlMises?: number;
  oddsSum?: number;
  oddsCount?: number;
  sports: Partial<Record<DetailedSportCategory, ArchivedSportStat>>;
  days: Record<number, ArchivedDayStat>;
}

export type AtomicBucketKey = `${SportAgentId}_pub` | `${SportAgentId}_vip`;

export interface ArchivedMonthData {
  monthKey: string;
  buckets: Partial<Record<AtomicBucketKey, ArchivedAtomicBucket>>;
}

export interface ArchivedSeasonRecord {
  seasonId: string;
  startYear: number;
  endYear: number;
  label: string;
  closedAt: string;
  months: Record<string, ArchivedMonthData>;
}

export type SeasonArchiveStore = Record<string, ArchivedSeasonRecord>;

export function getSeasonInfoForYearPair(startYear: number): SeasonInfo {
  const endYear = startYear + 1;
  const months: SeasonMonthDescriptor[] = SEASON_MONTH_NUMBERS.map((num) => {
    const mNum = parseInt(num, 10);
    const year = mNum >= 9 ? startYear : endYear;
    const monthIndex = mNum - 1;
    const ref = new Date(year, monthIndex, 1, 12, 0, 0, 0);
    const rawFull = ref.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const fullLabel = rawFull.charAt(0).toUpperCase() + rawFull.slice(1);
    const rawShort = ref.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
    const shortLabel = rawShort.charAt(0).toUpperCase() + rawShort.slice(1);

    return {
      num,
      monthKey: `${year}-${num}`,
      year,
      monthIndex,
      fullLabel,
      shortLabel,
    };
  });

  return {
    seasonId: `${startYear}-${endYear}`,
    label: `Saison ${startYear}/${endYear}`,
    startYear,
    endYear,
    startMonthKey: `${startYear}-09`,
    endMonthKey: `${endYear}-08`,
    endDateLabel: `31 août ${endYear}`,
    months,
  };
}

/**
 * Règle officielle de saison : du 31 août au 31 août (1er sept N -> 31 août N+1).
 * Exemple : novembre 2026 -> Saison 2026/2027 (se termine le 31 août 2027).
 */
export function getSeasonInfoForDate(date: Date = new Date()): SeasonInfo {
  const parisIso = formatParisDateIso(date);
  const year = parseInt(parisIso.slice(0, 4), 10) || date.getFullYear();
  const monthNum = parseInt(parisIso.slice(5, 7), 10) || date.getMonth() + 1; // 1..12
  const startYear = monthNum >= 9 ? year : year - 1;
  return getSeasonInfoForYearPair(startYear);
}

export function getSeasonInfoForMonthKey(monthKey: string): SeasonInfo {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10) || new Date().getFullYear();
  const month = parseInt(mStr, 10) || 1;
  const startYear = month >= 9 ? year : year - 1;
  return getSeasonInfoForYearPair(startYear);
}

export function loadSeasonArchives(): SeasonArchiveStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SEASON_ARCHIVES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SeasonArchiveStore) : {};
  } catch {
    return {};
  }
}

export function saveSeasonArchives(store: SeasonArchiveStore): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SEASON_ARCHIVES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSeasonArchives(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SEASON_ARCHIVES_STORAGE_KEY);
}

function getLocalMonthAndDay(dateTime?: string): { monthKey: string; dayNum: number; ts: number } | null {
  if (!dateTime) return null;
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) return null;
  const parisIso = getParisDateIso(dateTime);
  if (!parisIso || parisIso.length < 10) return null;
  const dayNum = parseInt(parisIso.slice(8, 10), 10);
  return {
    monthKey: parisIso.slice(0, 7),
    dayNum,
    ts: d.getTime(),
  };
}

function ensureBucket(monthData: ArchivedMonthData, key: AtomicBucketKey): ArchivedAtomicBucket {
  if (!monthData.buckets[key]) {
    monthData.buckets[key] = {
      settledCount: 0,
      wins: 0,
      losses: 0,
      profit: 0,
      sports: {},
      days: {},
    };
  }
  return monthData.buckets[key]!;
}

/**
 * Règle d'effacement mensuel (le 5 de M+2) :
 * Chaque mois reste visible tout le mois suivant (M+1) dans l'historique (ses 2 cartes + ses paris),
 * puis la liste brute des matchs est archivée et effacée le 5 de M+2
 * (ex : décembre reste tout janvier et s'efface le 5 février, ne laissant que les 2 cartes en Saison).
 * - Du 5 au 31 d'un mois M : tout mois < (M - 1) est purgé.
 * - Du 1er au 4 d'un mois M : tout mois < (M - 2) est purgé.
 */
export function getPurgeCutoffMonthKey(now: Date = new Date()): string {
  const parisIso = formatParisDateIso(now);
  const year = parseInt(parisIso.slice(0, 4), 10) || now.getFullYear();
  const monthIdx = (parseInt(parisIso.slice(5, 7), 10) || now.getMonth() + 1) - 1;
  const day = parseInt(parisIso.slice(8, 10), 10) || now.getDate();
  const monthsBack = day >= 5 ? 1 : 2;
  const ref = new Date(year, monthIdx - monthsBack, 1, 12, 0, 0, 0);
  return `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
}

export function getNextPurgeDateLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10) || new Date().getFullYear();
  const monthIdx = (parseInt(mStr, 10) || 1) - 1;
  const purgeDate = new Date(year, monthIdx + 2, 5, 12, 0, 0, 0);
  return purgeDate.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function archiveAndPurgeExpiredMonths(
  picks: Pick[],
  now: Date = new Date()
): { activePicks: Pick[]; purgedCount: number } {
  const cutoffMonthKey = getPurgeCutoffMonthKey(now);
  const activePicks: Pick[] = [];
  const expiredPicks: Pick[] = [];

  for (const p of picks) {
    const parsed = getLocalMonthAndDay(p.dateTime);
    if (!parsed) {
      activePicks.push(p);
      continue;
    }
    if (parsed.monthKey < cutoffMonthKey) {
      expiredPicks.push(p);
    } else {
      activePicks.push(p);
    }
  }

  if (expiredPicks.length === 0) {
    return { activePicks: picks, purgedCount: 0 };
  }

  const archiveStore = loadSeasonArchives();

  for (const p of expiredPicks) {
    // Only standard settled picks contribute to monthly recap cards & global stats
    if (!isStandardBetPick(p)) continue;
    if (!isPickSettled(p.status)) continue;

    const parsedDate = getLocalMonthAndDay(p.dateTime);
    if (!parsedDate) continue;

    const seasonInfo = getSeasonInfoForMonthKey(parsedDate.monthKey);
    if (!archiveStore[seasonInfo.seasonId]) {
      archiveStore[seasonInfo.seasonId] = {
        seasonId: seasonInfo.seasonId,
        startYear: seasonInfo.startYear,
        endYear: seasonInfo.endYear,
        label: seasonInfo.label,
        closedAt: `${seasonInfo.endYear}-08-31T23:59:59.000Z`,
        months: {},
      };
    }

    const seasonRec = archiveStore[seasonInfo.seasonId];
    if (!seasonRec.months[parsedDate.monthKey]) {
      seasonRec.months[parsedDate.monthKey] = {
        monthKey: parsedDate.monthKey,
        buckets: {},
      };
    }
    const monthRec = seasonRec.months[parsedDate.monthKey];
    const bucketKey: AtomicBucketKey = `${p.agentId}_${p.isPublic === true ? 'pub' : 'vip'}`;
    const bucket = ensureBucket(monthRec, bucketKey);

    const profit = getPickProfit(p);
    const won = isPickWon(p.status);
    const lost = isPickLost(p.status);
    const isVoid = isPickVoid(p.status);

    bucket.settledCount += 1;
    if (!isVoid) {
      if (won) bucket.wins += 1;
      else if (lost) bucket.losses += 1;
      if (won || lost) {
        bucket.wlMises = roundEuroCents((bucket.wlMises || 0) + p.stakeUnits);
      }
    }
    bucket.profit = roundEuroCents(bucket.profit + profit);
    if (p.odds && p.odds > 1) {
      bucket.oddsSum = (bucket.oddsSum || 0) + p.odds;
      bucket.oddsCount = (bucket.oddsCount || 0) + 1;
    }

    const sportCat = classifyDetailedPickSport(p);
    if (!bucket.sports[sportCat]) {
      bucket.sports[sportCat] = {
        count: 0,
        wins: 0,
        losses: 0,
        profit: 0,
        wlMises: 0,
        oddsSum: 0,
        oddsCount: 0,
        recentOutcomes: [],
      };
    }
    const spStat = bucket.sports[sportCat]!;
    spStat.count += 1;
    if (won) spStat.wins += 1;
    else if (lost) spStat.losses += 1;
    if (!isVoid && (won || lost)) {
      spStat.wlMises = roundEuroCents((spStat.wlMises || 0) + p.stakeUnits);
    }
    if (p.odds && p.odds > 1) {
      spStat.oddsSum = (spStat.oddsSum || 0) + p.odds;
      spStat.oddsCount = (spStat.oddsCount || 0) + 1;
    }
    spStat.profit = roundEuroCents(spStat.profit + profit);
    spStat.recentOutcomes.push({
      ts: parsedDate.ts,
      won,
      outcome: won ? 'W' : lost ? 'L' : 'V',
      id: p.id,
    });
    spStat.recentOutcomes.sort(
      (a, b) => a.ts - b.ts || (a.id || '').localeCompare(b.id || '')
    );
    if (spStat.recentOutcomes.length > 10) {
      spStat.recentOutcomes = spStat.recentOutcomes.slice(-10);
    }

    if (!bucket.days[parsedDate.dayNum]) {
      bucket.days[parsedDate.dayNum] = { count: 0, profit: 0, bySport: {} };
    }
    bucket.days[parsedDate.dayNum].count += 1;
    bucket.days[parsedDate.dayNum].profit = roundEuroCents(bucket.days[parsedDate.dayNum].profit + profit);
    const mainSport = classifyPickSport(p);
    if (!bucket.days[parsedDate.dayNum].bySport) {
      bucket.days[parsedDate.dayNum].bySport = {};
    }
    if (!bucket.days[parsedDate.dayNum].bySport![mainSport]) {
      bucket.days[parsedDate.dayNum].bySport![mainSport] = { count: 0, profit: 0 };
    }
    bucket.days[parsedDate.dayNum].bySport![mainSport]!.count += 1;
    bucket.days[parsedDate.dayNum].bySport![mainSport]!.profit = roundEuroCents(
      bucket.days[parsedDate.dayNum].bySport![mainSport]!.profit + profit
    );
  }

  saveSeasonArchives(archiveStore);
  return { activePicks, purgedCount: expiredPicks.length };
}

export function archiveAndPurgeEndedSeasons(
  picks: Pick[],
  now: Date = new Date()
): { activePicks: Pick[]; purgedCount: number } {
  return archiveAndPurgeExpiredMonths(picks, now);
}

export function getMatchingBucketKeys(
  rubrique: RubriqueKey | 'ALL',
  visibility: 'all' | 'public' | 'vip'
): AtomicBucketKey[] {
  const agents: SportAgentId[] = ['foot', 'nba', 'safe'];

  const visList: Array<'pub' | 'vip'> =
    rubrique === 'PUBLIC'
      ? ['pub']
      : rubrique === 'VIP'
      ? ['vip']
      : visibility === 'public'
      ? ['pub']
      : visibility === 'vip'
      ? ['vip']
      : ['pub', 'vip'];

  const keys: AtomicBucketKey[] = [];
  for (const ag of agents) {
    for (const v of visList) {
      keys.push(`${ag}_${v}`);
    }
  }
  return keys;
}

export interface ResolvedMonthSummary {
  totalSettled: number;
  wins: number;
  losses: number;
  profit: number;
  wlMises: number;
  oddsSum: number;
  oddsCount: number;
  winrate: number;
  sports: Record<DetailedSportCategory, ArchivedSportStat>;
  days: Record<number, ArchivedDayStat>;
}

export function mergeArchivedMonthForScope(
  monthData: ArchivedMonthData | undefined,
  rubrique: RubriqueKey | 'ALL',
  visibility: 'all' | 'public' | 'vip'
): ResolvedMonthSummary {
  const emptySports = {} as Record<DetailedSportCategory, ArchivedSportStat>;
  const allSports: DetailedSportCategory[] = ALL_DETAILED_SPORTS;
  for (const s of allSports) {
    emptySports[s] = {
      count: 0,
      wins: 0,
      losses: 0,
      profit: 0,
      wlMises: 0,
      oddsSum: 0,
      oddsCount: 0,
      recentOutcomes: [],
    };
  }

  const summary: ResolvedMonthSummary = {
    totalSettled: 0,
    wins: 0,
    losses: 0,
    profit: 0,
    wlMises: 0,
    oddsSum: 0,
    oddsCount: 0,
    winrate: 0,
    sports: emptySports,
    days: {},
  };

  if (!monthData) return summary;

  const bucketKeys = getMatchingBucketKeys(rubrique, visibility);
  for (const key of bucketKeys) {
    const b = monthData.buckets[key];
    if (!b) continue;
    summary.totalSettled += b.settledCount;
    summary.wins += b.wins;
    summary.losses += b.losses;
    summary.profit = roundEuroCents(summary.profit + b.profit);
    summary.wlMises = roundEuroCents(summary.wlMises + (b.wlMises || 0));
    summary.oddsSum += b.oddsSum || 0;
    summary.oddsCount += b.oddsCount || 0;

    for (const s of allSports) {
      const sp = b.sports[s];
      if (!sp) continue;
      summary.sports[s].count += sp.count;
      summary.sports[s].wins += sp.wins;
      summary.sports[s].losses += sp.losses;
      summary.sports[s].profit = roundEuroCents(summary.sports[s].profit + sp.profit);
      summary.sports[s].wlMises = roundEuroCents((summary.sports[s].wlMises || 0) + (sp.wlMises || 0));
      summary.sports[s].oddsSum = (summary.sports[s].oddsSum || 0) + (sp.oddsSum || 0);
      summary.sports[s].oddsCount = (summary.sports[s].oddsCount || 0) + (sp.oddsCount || 0);
      summary.sports[s].recentOutcomes.push(...sp.recentOutcomes);
    }

    for (const [dayKeyStr, dayVal] of Object.entries(b.days)) {
      const dayNum = Number(dayKeyStr);
      if (!summary.days[dayNum]) {
        summary.days[dayNum] = { count: 0, profit: 0, bySport: {} };
      }
      summary.days[dayNum].count += dayVal.count;
      summary.days[dayNum].profit = roundEuroCents(summary.days[dayNum].profit + dayVal.profit);
      if (dayVal.bySport) {
        if (!summary.days[dayNum].bySport) {
          summary.days[dayNum].bySport = {};
        }
        for (const [spKey, spVal] of Object.entries(dayVal.bySport) as Array<
          [MainSportCategory, { count: number; profit: number } | undefined]
        >) {
          if (!spVal) continue;
          if (!summary.days[dayNum].bySport![spKey]) {
            summary.days[dayNum].bySport![spKey] = { count: 0, profit: 0 };
          }
          summary.days[dayNum].bySport![spKey]!.count += spVal.count;
          summary.days[dayNum].bySport![spKey]!.profit = roundEuroCents(
            summary.days[dayNum].bySport![spKey]!.profit + spVal.profit
          );
        }
      }
    }
  }

  for (const s of allSports) {
    summary.sports[s].recentOutcomes.sort(
      (a, b) => a.ts - b.ts || (a.id || '').localeCompare(b.id || '')
    );
    if (summary.sports[s].recentOutcomes.length > 10) {
      summary.sports[s].recentOutcomes = summary.sports[s].recentOutcomes.slice(-10);
    }
  }

  const wl = summary.wins + summary.losses;
  summary.winrate = wl > 0 ? Math.round((summary.wins / wl) * 100) : 0;
  return summary;
}

export interface GlobalArchiveTotals {
  totalSettled: number;
  wins: number;
  losses: number;
  profit: number;
  wlMises: number;
  oddsSum: number;
  oddsCount: number;
  byMainSport: Record<
    MainSportCategory,
    {
      count: number;
      wins: number;
      losses: number;
      profit: number;
      wlMises: number;
      oddsSum: number;
      oddsCount: number;
    }
  >;
  byDetailedSport: Record<DetailedSportCategory, ArchivedSportStat>;
}

export function summarizeArchivedMonths(
  store: SeasonArchiveStore,
  rubrique: RubriqueKey,
  excludedMonthKeys: Set<string>,
  maxMonthKey?: string
): GlobalArchiveTotals {
  const detailedKeys: DetailedSportCategory[] = ALL_DETAILED_SPORTS;
  const byDetailedSport = {} as Record<DetailedSportCategory, ArchivedSportStat>;
  for (const dk of detailedKeys) {
    byDetailedSport[dk] = {
      count: 0,
      wins: 0,
      losses: 0,
      profit: 0,
      wlMises: 0,
      oddsSum: 0,
      oddsCount: 0,
      recentOutcomes: [],
    };
  }

  const byMainSport: GlobalArchiveTotals['byMainSport'] = {
    Foot: { count: 0, wins: 0, losses: 0, profit: 0, wlMises: 0, oddsSum: 0, oddsCount: 0 },
    Basket: { count: 0, wins: 0, losses: 0, profit: 0, wlMises: 0, oddsSum: 0, oddsCount: 0 },
    Tennis: { count: 0, wins: 0, losses: 0, profit: 0, wlMises: 0, oddsSum: 0, oddsCount: 0 },
    Multisport: { count: 0, wins: 0, losses: 0, profit: 0, wlMises: 0, oddsSum: 0, oddsCount: 0 },
  };

  const totals: GlobalArchiveTotals = {
    totalSettled: 0,
    wins: 0,
    losses: 0,
    profit: 0,
    wlMises: 0,
    oddsSum: 0,
    oddsCount: 0,
    byMainSport,
    byDetailedSport,
  };

  const vis = rubrique === 'PUBLIC' ? 'public' : 'vip';

  for (const season of Object.values(store) as ArchivedSeasonRecord[]) {
    for (const [mKey, mData] of Object.entries(season.months || {}) as Array<[string, ArchivedMonthData]>) {
      if (excludedMonthKeys.has(mKey)) continue;
      if (maxMonthKey && mKey > maxMonthKey) continue;

      const merged = mergeArchivedMonthForScope(mData, rubrique, vis);
      if (merged.totalSettled <= 0 && merged.profit === 0) continue;

      totals.totalSettled += merged.totalSettled;
      totals.wins += merged.wins;
      totals.losses += merged.losses;
      totals.profit = roundEuroCents(totals.profit + merged.profit);
      totals.wlMises = roundEuroCents(totals.wlMises + merged.wlMises);
      totals.oddsSum += merged.oddsSum;
      totals.oddsCount += merged.oddsCount;

      for (const dk of detailedKeys) {
        const sp = merged.sports[dk];
        if (!sp) continue;
        byDetailedSport[dk].count += sp.count;
        byDetailedSport[dk].wins += sp.wins;
        byDetailedSport[dk].losses += sp.losses;
        byDetailedSport[dk].profit = roundEuroCents(byDetailedSport[dk].profit + sp.profit);
        byDetailedSport[dk].wlMises = roundEuroCents(
          (byDetailedSport[dk].wlMises || 0) + (sp.wlMises || 0)
        );
        byDetailedSport[dk].oddsSum = (byDetailedSport[dk].oddsSum || 0) + (sp.oddsSum || 0);
        byDetailedSport[dk].oddsCount = (byDetailedSport[dk].oddsCount || 0) + (sp.oddsCount || 0);
        byDetailedSport[dk].recentOutcomes.push(...sp.recentOutcomes);

        const mainCat: MainSportCategory =
          dk === 'Foot' ? 'Foot' : dk === 'Basket' ? 'Basket' : dk === 'Tennis' ? 'Tennis' : 'Multisport';
        if (rubrique === 'PUBLIC' && mainCat === 'Multisport') continue;
        byMainSport[mainCat].count += sp.count;
        byMainSport[mainCat].wins += sp.wins;
        byMainSport[mainCat].losses += sp.losses;
        byMainSport[mainCat].profit = roundEuroCents(byMainSport[mainCat].profit + sp.profit);
        byMainSport[mainCat].wlMises = roundEuroCents(
          byMainSport[mainCat].wlMises + (sp.wlMises || 0)
        );
        byMainSport[mainCat].oddsSum += sp.oddsSum || 0;
        byMainSport[mainCat].oddsCount += sp.oddsCount || 0;
      }
    }
  }

  for (const dk of detailedKeys) {
    byDetailedSport[dk].recentOutcomes.sort(
      (a, b) => a.ts - b.ts || (a.id || '').localeCompare(b.id || '')
    );
    if (byDetailedSport[dk].recentOutcomes.length > 10) {
      byDetailedSport[dk].recentOutcomes = byDetailedSport[dk].recentOutcomes.slice(-10);
    }
  }

  return totals;
}

