import { SuperBankerItem, SuperBankerSport } from '../types';
import {
  SEASON_MONTH_NUMBERS,
  SeasonInfo,
  getSeasonInfoForDate,
  getSeasonInfoForMonthKey,
  getSeasonInfoForYearPair,
} from './seasonArchive';
import { deleteSuperBankerImageIfSupabase } from './superBankerUtils';

export const SUPER_BANKER_INITIAL_BANKROLL = 8000;
export const SUPER_BANKER_ARCHIVES_STORAGE_KEY = 'betofday_superbanker_archives_v1';

export const MANAGED_SUPER_BANKER_SPORTS: SuperBankerSport[] = [
  'foot',
  'basket',
  'tennis',
  'sport_us',
];

export const ALL_SUPER_BANKER_SPORTS: SuperBankerSport[] = [
  'foot',
  'basket',
  'tennis',
  'sport_us',
  'autre',
];

export function normalizeSuperBankerSport(sport?: SuperBankerSport | string): SuperBankerSport {
  if (sport === 'foot' || sport === 'basket' || sport === 'tennis' || sport === 'sport_us') {
    return sport;
  }
  return 'sport_us';
}

export interface SuperBankerSportStat {
  count: number;
  wins: number;
  losses: number;
  voids: number;
  profit: number;
  wlMises: number;
  recentOutcomes: Array<{ ts: number; outcome: 'W' | 'L' | 'V'; id?: string }>;
}

export interface SuperBankerDayStat {
  count: number;
  profit: number;
  bySport: Partial<Record<SuperBankerSport, { count: number; profit: number }>>;
}

export interface ArchivedSuperBankerMonth {
  monthKey: string; // 'YYYY-MM'
  settledCount: number;
  wins: number;
  losses: number;
  voids: number;
  profit: number;
  wlMises: number;
  oddsSum: number;
  oddsCount: number;
  sports: Partial<Record<SuperBankerSport, SuperBankerSportStat>>;
  days: Record<number, SuperBankerDayStat>;
}

export interface ArchivedSuperBankerSeason {
  seasonId: string;
  startYear: number;
  endYear: number;
  label: string;
  closedAt: string;
  months: Record<string, ArchivedSuperBankerMonth>;
}

export type SuperBankerArchiveStore = Record<string, ArchivedSuperBankerSeason>;

export function isSuperBankerWon(item: Pick<SuperBankerItem, 'resultStatus'>): boolean {
  return item.resultStatus === 'win';
}

export function isSuperBankerLost(item: Pick<SuperBankerItem, 'resultStatus'>): boolean {
  return item.resultStatus === 'loss';
}

export function isSuperBankerVoid(item: Pick<SuperBankerItem, 'resultStatus'>): boolean {
  return item.resultStatus === 'void';
}

export function isSuperBankerSettled(item: Pick<SuperBankerItem, 'resultStatus'>): boolean {
  return (
    item.resultStatus === 'win' ||
    item.resultStatus === 'loss' ||
    item.resultStatus === 'void'
  );
}

export function getSuperBankerOdds(item: SuperBankerItem): number {
  return typeof item.odds === 'number' && !isNaN(item.odds) && item.odds > 0 ? item.odds : 0;
}

export function getSuperBankerStake(item: SuperBankerItem): number {
  return typeof item.stakeUnits === 'number' && !isNaN(item.stakeUnits) && item.stakeUnits > 0
    ? item.stakeUnits
    : 0;
}

export function getSuperBankerProfit(item: SuperBankerItem): number {
  const stake = getSuperBankerStake(item);
  const odds = getSuperBankerOdds(item);
  if (isSuperBankerWon(item)) {
    if (stake <= 0 || odds <= 1) return 0;
    return parseFloat((stake * (odds - 1)).toFixed(2));
  }
  if (isSuperBankerLost(item)) {
    return stake > 0 ? parseFloat((-stake).toFixed(2)) : 0;
  }
  return 0;
}

export function getSuperBankerOutcomeCode(item: SuperBankerItem): 'W' | 'L' | 'V' | 'P' {
  if (isSuperBankerWon(item)) return 'W';
  if (isSuperBankerLost(item)) return 'L';
  if (isSuperBankerVoid(item)) return 'V';
  return 'P';
}

export function getSuperBankerOutcomeLabel(item: SuperBankerItem): string {
  if (isSuperBankerWon(item)) return 'Gagné';
  if (isSuperBankerLost(item)) return 'Perdu';
  if (isSuperBankerVoid(item)) return 'Remboursé';
  return 'En attente';
}

function formatParisDateParts(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')}`;
  }
}

export function getLocalMonthKeyFromIso(dateTime?: string): string {
  if (!dateTime) return '';
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) return dateTime.slice(0, 7);
  return formatParisDateParts(d).slice(0, 7);
}

export function getLocalDateIsoFromDateTime(dateTime?: string): string {
  if (!dateTime) return '';
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) return dateTime.slice(0, 10);
  return formatParisDateParts(d);
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  return formatParisDateParts(now).slice(0, 7);
}

export function loadSuperBankerArchives(): SuperBankerArchiveStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SUPER_BANKER_ARCHIVES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SuperBankerArchiveStore) : {};
  } catch {
    return {};
  }
}

export function saveSuperBankerArchives(store: SuperBankerArchiveStore): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SUPER_BANKER_ARCHIVES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Règle de conservation mensuelle (utilisée par Actualités le 5 du mois) :
 */
export function getSuperBankerPurgeCutoffMonthKey(now: Date = new Date()): string {
  const day = now.getDate();
  const ref =
    day >= 5
      ? new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0)
      : new Date(now.getFullYear(), now.getMonth() - 1, 1, 12, 0, 0, 0);
  return `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Règle de conservation Super Banker (3 mois complets dans Historique) :
 * Les tickets réglés d'un mois M restent conservés en détail pendant 3 mois après sa fin (M+1, M+2, M+3),
 * puis sont archivés en chiffres seuls (seules les 2 cartes restent) à l'entrée de M+4.
 */
export function getSuperBankerRetentionCutoffMonthKey(now: Date = new Date()): string {
  const ref = new Date(now.getFullYear(), now.getMonth() - 3, 1, 12, 0, 0, 0);
  return `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
}

export function getSuperBankerRetentionPurgeDateLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10) || new Date().getFullYear();
  const monthIdx = (parseInt(mStr, 10) || 1) - 1;
  const purgeDate = new Date(year, monthIdx + 4, 1, 12, 0, 0, 0);
  return purgeDate.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getSuperBankerNextPurgeDateLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10) || new Date().getFullYear();
  const monthIdx = (parseInt(mStr, 10) || 1) - 1;
  const purgeDate = new Date(year, monthIdx + 1, 5, 12, 0, 0, 0);
  return purgeDate.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getLocalMonthAndDay(
  dateTime?: string
): { monthKey: string; dayNum: number; ts: number } | null {
  if (!dateTime) return null;
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) return null;
  const iso = formatParisDateParts(d);
  return {
    monthKey: iso.slice(0, 7),
    dayNum: parseInt(iso.slice(8, 10), 10) || d.getDate(),
    ts: d.getTime(),
  };
}

export function archiveSuperBankerItemsIntoStore(
  itemsToArchive: SuperBankerItem[],
  store: SuperBankerArchiveStore
): boolean {
  let modified = false;

  for (const item of itemsToArchive) {
    if (!isSuperBankerSettled(item)) continue;
    const parsed = getLocalMonthAndDay(item.dateTime || item.createdAt);
    if (!parsed) continue;

    const seasonInfo = getSeasonInfoForMonthKey(parsed.monthKey);
    if (!store[seasonInfo.seasonId]) {
      store[seasonInfo.seasonId] = {
        seasonId: seasonInfo.seasonId,
        startYear: seasonInfo.startYear,
        endYear: seasonInfo.endYear,
        label: seasonInfo.label,
        closedAt: `${seasonInfo.endYear}-08-31T23:59:59.000Z`,
        months: {},
      };
    }

    const seasonRec = store[seasonInfo.seasonId];
    if (!seasonRec.months[parsed.monthKey]) {
      seasonRec.months[parsed.monthKey] = {
        monthKey: parsed.monthKey,
        settledCount: 0,
        wins: 0,
        losses: 0,
        voids: 0,
        profit: 0,
        wlMises: 0,
        oddsSum: 0,
        oddsCount: 0,
        sports: {},
        days: {},
      };
    }

    const mRec = seasonRec.months[parsed.monthKey];
    const profit = getSuperBankerProfit(item);
    const won = isSuperBankerWon(item);
    const lost = isSuperBankerLost(item);
    const isVoid = isSuperBankerVoid(item);
    const stake = getSuperBankerStake(item);
    const odds = getSuperBankerOdds(item);
    const sportKey: SuperBankerSport = item.sport || 'autre';

    mRec.settledCount += 1;
    if (won) mRec.wins += 1;
    else if (lost) mRec.losses += 1;
    else if (isVoid) mRec.voids += 1;

    if (!isVoid && (won || lost) && stake > 0) {
      mRec.wlMises += stake;
    }
    mRec.profit = parseFloat((mRec.profit + profit).toFixed(2));

    if (odds > 1) {
      mRec.oddsSum += odds;
      mRec.oddsCount += 1;
    }

    if (!mRec.sports[sportKey]) {
      mRec.sports[sportKey] = {
        count: 0,
        wins: 0,
        losses: 0,
        voids: 0,
        profit: 0,
        wlMises: 0,
        recentOutcomes: [],
      };
    }
    const spStat = mRec.sports[sportKey]!;
    spStat.count += 1;
    if (won) spStat.wins += 1;
    else if (lost) spStat.losses += 1;
    else if (isVoid) spStat.voids += 1;
    if (!isVoid && (won || lost) && stake > 0) {
      spStat.wlMises += stake;
    }
    spStat.profit = parseFloat((spStat.profit + profit).toFixed(2));
    spStat.recentOutcomes.push({
      ts: parsed.ts,
      outcome: won ? 'W' : lost ? 'L' : 'V',
      id: item.id,
    });
    spStat.recentOutcomes.sort(
      (a, b) => a.ts - b.ts || (a.id || '').localeCompare(b.id || '')
    );
    if (spStat.recentOutcomes.length > 10) {
      spStat.recentOutcomes = spStat.recentOutcomes.slice(-10);
    }

    if (!mRec.days[parsed.dayNum]) {
      mRec.days[parsed.dayNum] = { count: 0, profit: 0, bySport: {} };
    }
    mRec.days[parsed.dayNum].count += 1;
    mRec.days[parsed.dayNum].profit = parseFloat(
      (mRec.days[parsed.dayNum].profit + profit).toFixed(2)
    );
    if (!mRec.days[parsed.dayNum].bySport[sportKey]) {
      mRec.days[parsed.dayNum].bySport[sportKey] = { count: 0, profit: 0 };
    }
    mRec.days[parsed.dayNum].bySport[sportKey]!.count += 1;
    mRec.days[parsed.dayNum].bySport[sportKey]!.profit = parseFloat(
      (mRec.days[parsed.dayNum].bySport[sportKey]!.profit + profit).toFixed(2)
    );

    modified = true;
  }

  return modified;
}

export function archiveAndPurgeExpiredSuperBankers(
  items: SuperBankerItem[],
  now: Date = new Date()
): { keptItems: SuperBankerItem[]; purgedCount: number; changed: boolean } {
  const cutoffMonthKey = getSuperBankerRetentionCutoffMonthKey(now);
  const keptItems: SuperBankerItem[] = [];
  const expiredItems: SuperBankerItem[] = [];

  for (const item of items) {
    // Un ticket actif reste toujours conservé
    if (item.isActive) {
      keptItems.push(item);
      continue;
    }
    const refMonth = getLocalMonthKeyFromIso(item.dateTime || item.createdAt);
    if (refMonth && refMonth < cutoffMonthKey) {
      expiredItems.push(item);
    } else {
      keptItems.push(item);
    }
  }

  if (expiredItems.length === 0) {
    return { keptItems: items, purgedCount: 0, changed: false };
  }

  const archiveStore = loadSuperBankerArchives();
  const storeUpdated = archiveSuperBankerItemsIntoStore(expiredItems, archiveStore);
  if (storeUpdated) {
    saveSuperBankerArchives(archiveStore);
  }

  expiredItems.forEach((item) => {
    void deleteSuperBankerImageIfSupabase(item.imageUrl);
  });

  return {
    keptItems,
    purgedCount: expiredItems.length,
    changed: true,
  };
}

export interface SuperBankerAggregatedStats {
  total: number;
  wins: number;
  losses: number;
  voids: number;
  profit: number;
  wlMises: number;
  roi: number;
  winrate: number;
  avgOdds: number;
  oddsSum: number;
  oddsCount: number;
  bySport: Record<SuperBankerSport, SuperBankerSportStat>;
}

export function createEmptySuperBankerSportMap(): Record<SuperBankerSport, SuperBankerSportStat> {
  return {
    foot: { count: 0, wins: 0, losses: 0, voids: 0, profit: 0, wlMises: 0, recentOutcomes: [] },
    basket: { count: 0, wins: 0, losses: 0, voids: 0, profit: 0, wlMises: 0, recentOutcomes: [] },
    tennis: { count: 0, wins: 0, losses: 0, voids: 0, profit: 0, wlMises: 0, recentOutcomes: [] },
    sport_us: { count: 0, wins: 0, losses: 0, voids: 0, profit: 0, wlMises: 0, recentOutcomes: [] },
    autre: { count: 0, wins: 0, losses: 0, voids: 0, profit: 0, wlMises: 0, recentOutcomes: [] },
  };
}

export function computeSuperBankerStats(
  liveItems: SuperBankerItem[],
  archivedMonths: ArchivedSuperBankerMonth[] = [],
  sportFilter: 'All' | SuperBankerSport = 'All'
): SuperBankerAggregatedStats {
  const bySport = createEmptySuperBankerSportMap();
  let total = 0;
  let wins = 0;
  let losses = 0;
  let voids = 0;
  let profit = 0;
  let wlMises = 0;
  let oddsSum = 0;
  let oddsCount = 0;

  // 1. Live non-purged settled items
  for (const item of liveItems) {
    if (!isSuperBankerSettled(item)) continue;
    const sKey: SuperBankerSport = normalizeSuperBankerSport(item.sport);
    const itemProfit = getSuperBankerProfit(item);
    const won = isSuperBankerWon(item);
    const lost = isSuperBankerLost(item);
    const isVoid = isSuperBankerVoid(item);
    const stake = getSuperBankerStake(item);
    const odds = getSuperBankerOdds(item);
    const ts = new Date(item.dateTime || item.createdAt).getTime() || 0;

    // Sport breakdown always tracks each sport cleanly
    bySport[sKey].count += 1;
    if (won) bySport[sKey].wins += 1;
    else if (lost) bySport[sKey].losses += 1;
    else if (isVoid) bySport[sKey].voids += 1;
    if (!isVoid && (won || lost) && stake > 0) bySport[sKey].wlMises += stake;
    bySport[sKey].profit = parseFloat((bySport[sKey].profit + itemProfit).toFixed(2));
    bySport[sKey].recentOutcomes.push({
      ts,
      outcome: won ? 'W' : lost ? 'L' : 'V',
      id: item.id,
    });

    if (sportFilter !== 'All' && sKey !== normalizeSuperBankerSport(sportFilter)) continue;

    total += 1;
    if (won) wins += 1;
    else if (lost) losses += 1;
    else if (isVoid) voids += 1;
    if (!isVoid && (won || lost) && stake > 0) wlMises += stake;
    profit = parseFloat((profit + itemProfit).toFixed(2));
    if (odds > 1) {
      oddsSum += odds;
      oddsCount += 1;
    }
  }

  // 2. Archived purged months
  for (const mData of archivedMonths) {
    for (const rawKey of ALL_SUPER_BANKER_SPORTS) {
      const sp = mData.sports?.[rawKey];
      if (!sp) continue;
      const targetKey = normalizeSuperBankerSport(rawKey);
      bySport[targetKey].count += sp.count;
      bySport[targetKey].wins += sp.wins;
      bySport[targetKey].losses += sp.losses;
      bySport[targetKey].voids += sp.voids || 0;
      bySport[targetKey].wlMises += sp.wlMises || 0;
      bySport[targetKey].profit = parseFloat((bySport[targetKey].profit + sp.profit).toFixed(2));
      if (sp.recentOutcomes?.length) {
        bySport[targetKey].recentOutcomes.push(...sp.recentOutcomes);
      }
    }

    if (sportFilter === 'All') {
      total += mData.settledCount;
      wins += mData.wins;
      losses += mData.losses;
      voids += mData.voids || 0;
      wlMises += mData.wlMises || 0;
      profit = parseFloat((profit + mData.profit).toFixed(2));
      oddsSum += mData.oddsSum || 0;
      oddsCount += mData.oddsCount || 0;
    } else {
      const normalizedFilter = normalizeSuperBankerSport(sportFilter);
      const keysToRead: SuperBankerSport[] =
        normalizedFilter === 'sport_us' ? ['sport_us', 'autre'] : [normalizedFilter];
      for (const k of keysToRead) {
        const sp = mData.sports?.[k];
        if (sp) {
          total += sp.count;
          wins += sp.wins;
          losses += sp.losses;
          voids += sp.voids || 0;
          wlMises += sp.wlMises || 0;
          profit = parseFloat((profit + sp.profit).toFixed(2));
        }
      }
    }
  }

  for (const sKey of ALL_SUPER_BANKER_SPORTS) {
    bySport[sKey].recentOutcomes.sort(
      (a, b) => a.ts - b.ts || (a.id || '').localeCompare(b.id || '')
    );
    if (bySport[sKey].recentOutcomes.length > 10) {
      bySport[sKey].recentOutcomes = bySport[sKey].recentOutcomes.slice(-10);
    }
  }

  const wlTotal = wins + losses;
  const winrate = wlTotal > 0 ? Math.round((wins / wlTotal) * 100) : 0;
  const roi = wlMises > 0 ? (profit / wlMises) * 100 : 0;
  const avgOdds = oddsCount > 0 ? oddsSum / oddsCount : 0;

  return {
    total,
    wins,
    losses,
    voids,
    profit,
    wlMises,
    roi,
    winrate,
    avgOdds,
    oddsSum,
    oddsCount,
    bySport,
  };
}

export interface SuperBankerSeasonGroup {
  info: SeasonInfo;
  isCurrent: boolean;
  count: number;
  wins: number;
  losses: number;
  voids: number;
  profit: number;
  roi: number;
  winrate: number;
  defaultMonthKey: string;
  months: Array<{
    num: string;
    monthKey: string;
    fullLabel: string;
    shortLabel: string;
    count: number;
    wins: number;
    losses: number;
    profit: number;
  }>;
}

export function buildSuperBankerSeasonGroups(
  allSettledItems: SuperBankerItem[],
  archiveStore: SuperBankerArchiveStore,
  now: Date = new Date()
): SuperBankerSeasonGroup[] {
  const currentSeasonInfo = getSeasonInfoForDate(now);
  const currentMonthKey = getCurrentMonthKey(now);

  const seasonIds = new Set<string>([currentSeasonInfo.seasonId]);
  Object.keys(archiveStore).forEach((sId) => seasonIds.add(sId));
  allSettledItems.forEach((item) => {
    const mKey = getLocalMonthKeyFromIso(item.dateTime || item.createdAt);
    if (mKey) {
      seasonIds.add(getSeasonInfoForMonthKey(mKey).seasonId);
    }
  });

  const sortedIds = Array.from(seasonIds).sort((a, b) => b.localeCompare(a));

  return sortedIds.map((seasonId) => {
    const startYear = parseInt(seasonId.split('-')[0], 10) || currentSeasonInfo.startYear;
    const info = getSeasonInfoForYearPair(startYear);
    const isCurrent = seasonId === currentSeasonInfo.seasonId;
    const archivedSeason = archiveStore[seasonId];

    let seasonCount = 0;
    let seasonWins = 0;
    let seasonLosses = 0;
    let seasonVoids = 0;
    let seasonProfit = 0;
    let seasonWlMises = 0;

    const months = info.months.map((mDesc) => {
      const liveForMonth = allSettledItems.filter(
        (it) => getLocalMonthKeyFromIso(it.dateTime || it.createdAt) === mDesc.monthKey
      );
      const archMonth = archivedSeason?.months?.[mDesc.monthKey];

      if (liveForMonth.length > 0) {
        const st = computeSuperBankerStats(liveForMonth, [], 'All');
        seasonCount += st.total;
        seasonWins += st.wins;
        seasonLosses += st.losses;
        seasonVoids += st.voids;
        seasonProfit += st.profit;
        seasonWlMises += st.wlMises;
        return {
          num: mDesc.num,
          monthKey: mDesc.monthKey,
          fullLabel: mDesc.fullLabel,
          shortLabel: mDesc.shortLabel,
          count: st.total,
          wins: st.wins,
          losses: st.losses,
          profit: st.profit,
        };
      }

      if (archMonth) {
        seasonCount += archMonth.settledCount;
        seasonWins += archMonth.wins;
        seasonLosses += archMonth.losses;
        seasonVoids += archMonth.voids || 0;
        seasonProfit += archMonth.profit;
        seasonWlMises += archMonth.wlMises || 0;
        return {
          num: mDesc.num,
          monthKey: mDesc.monthKey,
          fullLabel: mDesc.fullLabel,
          shortLabel: mDesc.shortLabel,
          count: archMonth.settledCount,
          wins: archMonth.wins,
          losses: archMonth.losses,
          profit: archMonth.profit,
        };
      }

      return {
        num: mDesc.num,
        monthKey: mDesc.monthKey,
        fullLabel: mDesc.fullLabel,
        shortLabel: mDesc.shortLabel,
        count: 0,
        wins: 0,
        losses: 0,
        profit: 0,
      };
    });

    const wlTotal = seasonWins + seasonLosses;
    const winrate = wlTotal > 0 ? Math.round((seasonWins / wlTotal) * 100) : 0;
    const roi = seasonWlMises > 0 ? (seasonProfit / seasonWlMises) * 100 : 0;

    const latestWithBets = [...months].reverse().find((m) => m.count > 0);
    const defaultMonthKey = isCurrent
      ? currentMonthKey
      : latestWithBets?.monthKey || info.months[0].monthKey;

    return {
      info,
      isCurrent,
      count: seasonCount,
      wins: seasonWins,
      losses: seasonLosses,
      voids: seasonVoids,
      profit: parseFloat(seasonProfit.toFixed(2)),
      roi,
      winrate,
      defaultMonthKey,
      months,
    };
  });
}

export { SEASON_MONTH_NUMBERS };
