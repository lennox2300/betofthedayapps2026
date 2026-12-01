import { Pick, SportAgent, SportAgentId } from '../types';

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

export function getPickProfit(p: Pick): number {
  if (isPickWon(p.status)) {
    return parseFloat((p.stakeUnits * (p.odds - 1)).toFixed(2));
  }
  if (isPickLost(p.status)) {
    return -p.stakeUnits;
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
  const day = String(d.getDate()).padStart(2, '0');
  const monthIdx = d.getMonth() + 1;
  const monthNum = String(monthIdx).padStart(2, '0');
  const yearShort = String(d.getFullYear()).slice(-2);
  const monthShort = d
    .toLocaleDateString('fr-FR', { month: 'short' })
    .replace('.', '');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');

  return {
    dayMonth: `${d.getDate()} ${monthShort}.`,
    timeStr: `${hours}:${mins}`,
    compactDateTime: `${day}/${monthNum}/${yearShort} ${hours}:${mins}`,
  };
}

export function formatEuroSigned(val: number, decimals: number = 2): string {
  const abs = Math.abs(val).toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (val > 0) return `+${abs} €`;
  if (val < 0) return `-${abs} €`;
  return `${abs} €`;
}

export function formatEuroPlain(val: number, decimals: number = 2): string {
  return `${val.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} €`;
}
