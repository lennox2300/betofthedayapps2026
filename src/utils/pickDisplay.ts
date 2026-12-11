import { Pick, PickSelection, SportAgent, SportAgentId } from '../types';

export type OutcomeCode = 'W' | 'L' | 'V' | 'P';
export type RubriqueKey = 'PUBLIC' | 'VIP';

export function isPickWon(status?: string): boolean {
  return status === 'win' || status === 'won';
}

export function isPickLost(status?: string): boolean {
  return status === 'loss' || status === 'lost';
}

export function isPickVoid(status?: string): boolean {
  return status === 'void' || status === 'refunded';
}

export function isPickPending(status?: string): boolean {
  return !status || status === 'pending';
}

export function isPickSettled(status?: string): boolean {
  return isPickWon(status) || isPickLost(status) || isPickVoid(status);
}

export function isStandardBetPick(p: Pick): boolean {
  return p.pickType !== 'perso' && !p.imageUrl && p.sport !== 'ticket_perso';
}

export function getPickOutcomeCode(status?: string): OutcomeCode {
  if (isPickWon(status)) return 'W';
  if (isPickLost(status)) return 'L';
  if (isPickVoid(status)) return 'V';
  return 'P';
}

export function getPickOutcomeLabel(status?: string): string {
  if (isPickWon(status)) return 'Gagné';
  if (isPickLost(status)) return 'Perdu';
  if (isPickVoid(status)) return 'Remboursé';
  return 'En attente';
}

export function roundEuroCents(val: number): number {
  const rounded = Math.round((Number(val) || 0) * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

export function formatCompactExactEuro(val: number, forcePlusOnZero: boolean = true): string {
  const clean = roundEuroCents(val);
  const sign = clean > 0 || (clean === 0 && forcePlusOnZero) ? '+' : '';
  return `${sign}${clean.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function getPickProfit(p: Pick): number {
  if (isPickWon(p.status)) {
    return roundEuroCents(p.stakeUnits * (p.odds - 1));
  }
  if (isPickLost(p.status)) {
    return roundEuroCents(-p.stakeUnits);
  }
  return 0;
}

export interface SpaceMeta {
  rubriqueId: RubriqueKey;
  name: string;
  color: string;
}

export function getSpaceMeta(isPublic?: boolean): SpaceMeta {
  if (isPublic === true) {
    return {
      rubriqueId: 'PUBLIC',
      name: 'Public',
      color: '#ffffff',
    };
  }
  return {
    rubriqueId: 'VIP',
    name: 'VIP',
    color: '#fbbf24',
  };
}

export function formatParisDateIso(date: Date): string {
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

export function getParisDateIso(dateTime?: string): string {
  if (!dateTime) return '';
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) return dateTime.slice(0, 10);
  return formatParisDateIso(d);
}

export function getParisMonthKey(dateTime?: string): string {
  if (!dateTime) return '';
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) return dateTime.slice(0, 7);
  return formatParisDateIso(d).slice(0, 7);
}

export function getParisTodayIso(now: Date = new Date()): string {
  return formatParisDateIso(now);
}

export function getCurrentParisMonthKey(now: Date = new Date()): string {
  return formatParisDateIso(now).slice(0, 7);
}

export function formatPickDateParts(dateTime?: string): {
  dayMonth: string;
  timeStr: string;
  compactDateTime: string;
} {
  if (!dateTime) {
    return { dayMonth: '--', timeStr: '--:--', compactDateTime: '--/--/-- --:--' };
  }
  const d = new Date(dateTime);
  if (isNaN(d.getTime())) {
    return { dayMonth: '--', timeStr: '--:--', compactDateTime: '--/--/-- --:--' };
  }
  const iso = formatParisDateIso(d);
  const [yearStr, , dayStr] = iso.split('-');
  const dayNum = parseInt(dayStr, 10);
  const monthNum = iso.slice(5, 7);
  const yearShort = yearStr.slice(-2);
  const monthShort = d
    .toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', month: 'short' })
    .replace('.', '');
  const timeParts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);

  return {
    dayMonth: `${dayNum} ${monthShort}.`,
    timeStr: timeParts,
    compactDateTime: `${dayStr}/${monthNum}/${yearShort} ${timeParts}`,
  };
}

export function formatEuroSigned(val: number, decimals: number = 2): string {
  const clean = roundEuroCents(val);
  const abs = Math.abs(clean).toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (clean > 0) return `+${abs} €`;
  if (clean < 0) return `-${abs} €`;
  return `${abs} €`;
}

export function formatEuroPlain(val: number, decimals: number = 2): string {
  const clean = roundEuroCents(val);
  return `${clean.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} €`;
}

export function getLocalDateTimeString(input?: string | Date): string {
  const d = input instanceof Date ? input : input ? new Date(input) : new Date();
  const safe = isNaN(d.getTime()) ? new Date() : d;
  const year = safe.getFullYear();
  const month = String(safe.getMonth() + 1).padStart(2, '0');
  const day = String(safe.getDate()).padStart(2, '0');
  const hours = String(safe.getHours()).padStart(2, '0');
  const minutes = String(safe.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function parseLocalDateTimeToIso(localVal?: string, fallbackIso?: string): string {
  const raw = (localVal || '').trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10) - 1;
    const day = parseInt(m[3], 10);
    const hour = parseInt(m[4], 10);
    const minute = parseInt(m[5], 10);
    const second = m[6] ? parseInt(m[6], 10) : 0;
    const localDate = new Date(year, month, day, hour, minute, second, 0);
    if (!isNaN(localDate.getTime())) {
      return localDate.toISOString();
    }
  }
  if (raw) {
    const parsed = new Date(raw);
    if (!isNaN(parsed.getTime())) return parsed.toISOString();
  }
  if (fallbackIso) {
    const fb = new Date(fallbackIso);
    if (!isNaN(fb.getTime())) return fb.toISOString();
  }
  return new Date().toISOString();
}

export function getPickTimestamp(dateTime?: string, fallback?: string): number {
  const raw = dateTime || fallback;
  if (!raw) return 0;
  const ms = new Date(raw).getTime();
  return isNaN(ms) ? 0 : ms;
}

export function getPickLocalDayKey(dateTime?: string, fallback?: string): string {
  const raw = dateTime || fallback;
  if (!raw) return '';
  return getParisDateIso(raw);
}

/** Chronological ASC: earliest kickoff first (e.g. 18:00 before 20:00 before 21:00) */
export function compareDateTimesAsc(
  aIso?: string,
  bIso?: string,
  aFallback?: string,
  bFallback?: string
): number {
  return getPickTimestamp(aIso, aFallback) - getPickTimestamp(bIso, bFallback);
}

/** Strict Chronological DESC: newest kickoff date & hour first (e.g. 06 dec 16:00 above 06 dec 01:30 above 05 dec 21:00) */
export function compareDateTimesDesc(
  aIso?: string,
  bIso?: string,
  aFallback?: string,
  bFallback?: string
): number {
  const diff = getPickTimestamp(bIso, bFallback) - getPickTimestamp(aIso, aFallback);
  if (diff !== 0) return diff;
  return getPickTimestamp(bFallback) - getPickTimestamp(aFallback);
}

/** Multi-day history ordering: latest day first, and within each day chronological hour ASC (18:00 before 20:00) */
export function compareDateTimesDayDescTimeAsc(
  aIso?: string,
  bIso?: string,
  aFallback?: string,
  bFallback?: string
): number {
  const dayA = getPickLocalDayKey(aIso, aFallback);
  const dayB = getPickLocalDayKey(bIso, bFallback);
  if (dayA !== dayB) {
    return dayB.localeCompare(dayA);
  }
  return getPickTimestamp(aIso, aFallback) - getPickTimestamp(bIso, bFallback);
}

export function getPagedFormCount(
  totalCount: number,
  maxSlots: number = 10,
  restartAt: number = 6
): number {
  if (totalCount <= 0) return 0;
  if (totalCount <= maxSlots) return totalCount;
  const cycleLen = Math.max(1, maxSlots - restartAt + 1);
  return ((totalCount - (maxSlots + 1)) % cycleLen) + restartAt;
}

export function slicePagedFormSequence<T>(
  items: T[],
  totalCount?: number,
  maxSlots: number = 10,
  restartAt: number = 6
): T[] {
  const effectiveTotal =
    typeof totalCount === 'number' && totalCount > items.length ? totalCount : items.length;
  const visibleCount = getPagedFormCount(effectiveTotal, maxSlots, restartAt);
  return visibleCount > 0 ? items.slice(-visibleCount) : [];
}

export function comparePicksChronologicalAsc(
  a: { dateTime?: string; id?: string },
  b: { dateTime?: string; id?: string }
): number {
  const diff = compareDateTimesAsc(a.dateTime, b.dateTime);
  if (diff !== 0) return diff;
  return (a.id || '').localeCompare(b.id || '');
}

export function comparePicksChronologicalDesc(
  a: { dateTime?: string; createdAt?: string; id?: string },
  b: { dateTime?: string; createdAt?: string; id?: string }
): number {
  const diff = compareDateTimesDesc(a.dateTime, b.dateTime, a.createdAt, b.createdAt);
  if (diff !== 0) return diff;
  return (b.id || '').localeCompare(a.id || '');
}

export function comparePicksDayDescTimeAsc(
  a: { dateTime?: string; id?: string },
  b: { dateTime?: string; id?: string }
): number {
  const diff = compareDateTimesDayDescTimeAsc(a.dateTime, b.dateTime);
  if (diff !== 0) return diff;
  return (a.id || '').localeCompare(b.id || '');
}

export function sortPickSelectionsChronological(
  selections?: PickSelection[]
): PickSelection[] {
  if (!Array.isArray(selections) || selections.length === 0) return [];
  return [...selections].sort((a, b) => {
    const tsA = getPickTimestamp(a.dateTime);
    const tsB = getPickTimestamp(b.dateTime);
    if (tsA === 0 && tsB === 0) return 0;
    if (tsA === 0) return 1;
    if (tsB === 0) return -1;
    return tsA - tsB;
  });
}
