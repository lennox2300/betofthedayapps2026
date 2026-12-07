import { Pick, SuperBankerItem, SuperBankerSport } from '../types';
import { isPickWon } from './pickDisplay';
import { getParisDateKey } from '../components/UniverseNewsTab';
import { supabase, isSupabaseConfigured } from './supabaseClient';

export function getSuperBankerSportMeta(sport?: SuperBankerSport | string): {
  label: string;
  emoji: string;
} {
  switch (sport) {
    case 'foot':
      return { label: 'Football', emoji: '⚽️' };
    case 'basket':
      return { label: 'Basketball', emoji: '🏀' };
    case 'tennis':
      return { label: 'Tennis', emoji: '🎾' };
    case 'sport_us':
    default:
      return { label: 'Multisport', emoji: '🏆' };
  }
}

export function isSuperBankerAlertActive(
  item: SuperBankerItem | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!item || !item.isActive) return false;
  if (
    item.resultStatus === 'win' ||
    item.resultStatus === 'loss' ||
    item.resultStatus === 'void'
  ) {
    return false;
  }
  if (!item.imageUrl || !item.imageUrl.trim()) return false;
  if (item.expiresAt) {
    const stopMs = new Date(item.expiresAt).getTime();
    if (!isNaN(stopMs) && nowMs >= stopMs) {
      return false;
    }
  }
  return true;
}

export function formatParisDateTimeFull(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '';
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return '';
  try {
    const datePart = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
    const timePart = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
    return `${datePart} · ${timePart}`;
  } catch {
    return d.toLocaleString('fr-FR');
  }
}

export function formatParisDateTimeCompact(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '';
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return '';
  try {
    const datePart = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(d);
    const timePart = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
    return `${datePart} · ${timePart}`;
  } catch {
    return d.toLocaleDateString('fr-FR');
  }
}

export function formatParisDayLabel(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '';
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return '';
  try {
    const raw = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return d.toLocaleDateString('fr-FR');
  }
}

export function formatRemainingTimeShort(expiresAt: string | null, nowMs: number): string | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - nowMs;
  if (diff <= 0) return 'Expiré';
  const totalMin = Math.floor(diff / 60000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m`;
  return `${Math.max(1, mins)} min`;
}

/**
 * Compresses an uploaded screenshot image file into a crisp WebP/JPEG data URL
 * so it stays fast and well within browser storage quotas.
 */
export async function compressScreenshotFile(
  file: File,
  maxWidth = 1100,
  quality = 0.82
): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') return rawDataUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

/**
 * Optional best-effort upload to Supabase Storage bucket `super-banker` when configured.
 * Falls back cleanly to the provided dataUrl if bucket/policies are not set up yet.
 */
export async function uploadSuperBankerImageIfConfigured(
  file: File,
  fallbackDataUrl: string
): Promise<string> {
  if (!isSupabaseConfigured()) return fallbackDataUrl;
  try {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `banker-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('super-banker').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) return fallbackDataUrl;
    const { data } = supabase.storage.from('super-banker').getPublicUrl(path);
    return data?.publicUrl || fallbackDataUrl;
  } catch {
    return fallbackDataUrl;
  }
}

export async function deleteSuperBankerImageIfSupabase(imageUrl?: string): Promise<void> {
  if (!imageUrl || !isSupabaseConfigured()) return;
  try {
    const marker = '/storage/v1/object/public/super-banker/';
    const idx = imageUrl.indexOf(marker);
    if (idx === -1) return;
    const objectPath = decodeURIComponent(imageUrl.slice(idx + marker.length).split('?')[0]);
    if (objectPath) {
      await supabase.storage.from('super-banker').remove([objectPath]);
    }
  } catch {
    // Ignore storage cleanup errors silently
  }
}

export interface YesterdayWinnersSummary {
  dateKey: string;
  dateLabel: string;
  isYesterday: boolean;
  winningPicks: Pick[];
  wonBankers: SuperBankerItem[];
}

/**
 * Aggregates yesterday's winning tickets (and falls back to the latest day with winning picks
 * if yesterday had none) so the Super Banker idle showcase is never empty.
 */
export function getYesterdayWinnersData(
  picks: Pick[],
  superBankers: SuperBankerItem[]
): YesterdayWinnersSummary {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getParisDateKey(yesterday);

  const allWinningPicks = picks
    .filter((p) => isPickWon(p.status) && Boolean(p.dateTime))
    .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const allWonBankers = superBankers
    .filter(
      (b) =>
        b.resultStatus === 'win' &&
        Boolean(b.imageUrl) &&
        new Date(b.createdAt || b.dateTime).getTime() >= thirtyDaysAgoMs
    )
    .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  const yesterdayPicks = allWinningPicks.filter((p) => getParisDateKey(p.dateTime) === yesterdayKey);

  const formatDayLabel = (dateKey: string): string => {
    if (!dateKey) return '';
    const d = new Date(`${dateKey}T12:00:00`);
    if (isNaN(d.getTime())) return dateKey;
    return d.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    });
  };

  if (yesterdayPicks.length > 0 || allWonBankers.length > 0) {
    return {
      dateKey: yesterdayKey,
      dateLabel: formatDayLabel(yesterdayKey),
      isYesterday: true,
      winningPicks: yesterdayPicks,
      wonBankers: allWonBankers,
    };
  }

  // Fallback to most recent resolved winning day
  const latestPickKey = allWinningPicks[0] ? getParisDateKey(allWinningPicks[0].dateTime) : '';
  if (!latestPickKey) {
    return {
      dateKey: yesterdayKey,
      dateLabel: formatDayLabel(yesterdayKey),
      isYesterday: true,
      winningPicks: [],
      wonBankers: allWonBankers,
    };
  }

  return {
    dateKey: latestPickKey,
    dateLabel: formatDayLabel(latestPickKey),
    isYesterday: latestPickKey === yesterdayKey,
    winningPicks: allWinningPicks.filter((p) => getParisDateKey(p.dateTime) === latestPickKey),
    wonBankers: allWonBankers,
  };
}
