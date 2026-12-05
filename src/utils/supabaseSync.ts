import { supabase, supabaseUrl, isSupabaseConfigured } from './supabaseClient';
import {
  AdsConfig,
  BankrollAdjustments,
  Broadcast,
  Member,
  NotificationsConfig,
  Pick,
  SportAgent,
  SuperBankerItem,
  VipOpenConfig,
} from '../types';
import { SEASON_ARCHIVES_STORAGE_KEY, loadSeasonArchives } from './seasonArchive';
import { SUPER_BANKER_ARCHIVES_STORAGE_KEY, loadSuperBankerArchives } from './superBankerArchive';

export const DB_UPDATED_EVENT = 'betofday:db-updated';
const ADMIN_EMAIL = 'mfktim@gmail.com';

export interface SupabaseSyncDiagnostics {
  configured: boolean;
  supabaseUrl: string;
  authenticatedEmail: string | null;
  isAdminSession: boolean;
  lastSyncAt: string | null;
  lastError: string | null;
  lastWriteError: string | null;
  cloudCounts: {
    picks: number;
    superBankers: number;
    broadcasts: number;
    agents: number;
    members: number;
  };
}

let syncDiagnostics: SupabaseSyncDiagnostics = {
  configured: isSupabaseConfigured(),
  supabaseUrl,
  authenticatedEmail: null,
  isAdminSession: false,
  lastSyncAt: null,
  lastError: null,
  lastWriteError: null,
  cloudCounts: {
    picks: 0,
    superBankers: 0,
    broadcasts: 0,
    agents: 0,
    members: 0,
  },
};

export function getSupabaseSyncDiagnostics(): SupabaseSyncDiagnostics {
  return {
    ...syncDiagnostics,
    configured: isSupabaseConfigured(),
    supabaseUrl,
    cloudCounts: { ...syncDiagnostics.cloudCounts },
  };
}

let recomputeStatsCallback: (() => void) | null = null;
let realtimeChannel: any = null;
let syncInFlight: Promise<boolean> | null = null;
let realtimeDebounceTimer: number | null = null;
let activeLocalWrites = 0;
let suppressRealtimeUntil = 0;

function beginLocalWrite() {
  activeLocalWrites += 1;
  suppressRealtimeUntil = Date.now() + 2500;
  if (realtimeDebounceTimer) {
    window.clearTimeout(realtimeDebounceTimer);
    realtimeDebounceTimer = null;
  }
}

function endLocalWrite() {
  activeLocalWrites = Math.max(0, activeLocalWrites - 1);
  suppressRealtimeUntil = Date.now() + 1800;
}

export function registerRecomputeStatsCallback(cb: () => void) {
  recomputeStatsCallback = cb;
}

function notifyLocalListeners(includeSuperBanker = false) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DB_UPDATED_EVENT));
  if (includeSuperBanker) {
    window.dispatchEvent(new CustomEvent('betofday:super-banker-updated'));
  }
}

function safeReadLocalArray<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeReadLocalObject<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as T) : null;
  } catch {
    return null;
  }
}

// =========================================================================
// ROW MAPPERS (Supabase snake_case <-> TypeScript camelCase)
// =========================================================================

function mapAgentFromRow(r: any): SportAgent {
  return {
    id: r.id,
    name: r.name || r.id,
    avatar: r.avatar || '',
    specialty: r.specialty || '',
    description: r.description || '',
    successRate: Number(r.success_rate) || 0,
    roi: Number(r.roi) || 0,
    bankrollUnits: Number(r.bankroll_units) || 3333,
    streak: r.streak || '0-',
    recentPicks: Array.isArray(r.recent_picks) ? r.recent_picks : [],
    systemInstructions: r.system_instructions || '',
    facebookUrl: r.facebook_url || undefined,
    twitterUrl: r.twitter_url || undefined,
    instagramUrl: r.instagram_url || undefined,
    tiktokUrl: r.tiktok_url || undefined,
    youtubeUrl: r.youtube_url || undefined,
    telegramUrl: r.telegram_url || undefined,
  };
}

function mapAgentToRow(a: SportAgent) {
  return {
    id: a.id,
    name: a.name,
    avatar: a.avatar,
    specialty: a.specialty,
    description: a.description,
    success_rate: a.successRate,
    roi: a.roi,
    bankroll_units: a.bankrollUnits,
    streak: a.streak,
    recent_picks: a.recentPicks,
    system_instructions: a.systemInstructions,
    facebook_url: a.facebookUrl || null,
    twitter_url: a.twitterUrl || null,
    instagram_url: a.instagramUrl || null,
    tiktok_url: a.tiktokUrl || null,
    youtube_url: a.youtubeUrl || null,
    telegram_url: a.telegramUrl || null,
  };
}

function mapPickFromRow(r: any): Pick {
  return {
    id: r.id,
    agentId: r.agent_id,
    matchName: r.match_name,
    betType: r.bet_type,
    odds: Number(r.odds) || 1.0,
    stakeUnits: Number(r.stake_units) || 0,
    status: r.status || 'pending',
    analysis: r.analysis || '',
    dateTime: r.date_time || new Date().toISOString(),
    isPublic: Boolean(r.is_public),
    sport: (r.sport || 'foot') as any,
    pickType: (r.pick_type || 'simple') as any,
    league: r.league || undefined,
    selections: Array.isArray(r.selections) && r.selections.length > 0 ? r.selections : undefined,
    score: r.score || undefined,
    imageUrl: r.image_url || undefined,
    ticketTitle: r.ticket_title || undefined,
  };
}

function mapPickToRow(p: Pick) {
  return {
    id: p.id,
    agent_id: p.agentId,
    match_name: p.matchName,
    bet_type: p.betType,
    odds: Number(p.odds) || 1.0,
    stake_units: Math.round(Number(p.stakeUnits) || 0),
    status: p.status,
    analysis: p.analysis || '',
    date_time: p.dateTime,
    is_public: Boolean(p.isPublic),
    sport: p.sport || 'foot',
    pick_type: p.pickType || 'simple',
    league: p.league || null,
    selections: p.selections || [],
    score: p.score || null,
    image_url: p.imageUrl || null,
    ticket_title: p.ticketTitle || null,
  };
}

function mapBroadcastFromRow(r: any): Broadcast {
  return {
    id: r.id,
    agentId: r.agent_id || undefined,
    title: r.title,
    content: r.content,
    imageUrl: r.image_url || undefined,
    videoUrl: r.video_url || undefined,
    audioUrl: r.audio_url || undefined,
    dateTime: r.date_time || new Date().toISOString(),
    isPublic: Boolean(r.is_public),
    isAnalysis: Boolean(r.is_analysis),
    likes: Number(r.likes) || 0,
    votesGood: Number(r.votes_good) || 0,
    votesBad: Number(r.votes_bad) || 0,
  };
}

function mapBroadcastToRow(b: Broadcast) {
  return {
    id: b.id,
    agent_id: b.agentId || null,
    title: b.title,
    content: b.content,
    image_url: b.imageUrl || null,
    video_url: b.videoUrl || null,
    audio_url: b.audioUrl || null,
    date_time: b.dateTime,
    is_public: Boolean(b.isPublic),
    is_analysis: Boolean(b.isAnalysis),
    likes: b.likes || 0,
    votes_good: b.votesGood || 0,
    votes_bad: b.votesBad || 0,
  };
}

function mapMemberFromRow(r: any): Member {
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    joinDate: r.join_date || new Date().toISOString(),
    duration: Number(r.duration) || 30,
    status: r.status || 'pending_approval',
    expirationDate: r.expiration_date || null,
    isTipster: Boolean(r.is_tipster),
    tipsterAgentId: r.tipster_agent_id || undefined,
  };
}

function mapMemberToRow(m: Member) {
  return {
    id: m.id,
    first_name: m.firstName,
    last_name: m.lastName,
    email: m.email.trim().toLowerCase(),
    join_date: m.joinDate,
    duration: m.duration,
    status: m.status,
    expiration_date: m.expirationDate,
    is_tipster: Boolean(m.isTipster),
    tipster_agent_id: m.tipsterAgentId || null,
  };
}

function mapSuperBankerFromRow(r: any): SuperBankerItem {
  return {
    id: r.id,
    title: r.title || r.match_name || 'Super Banker',
    sport: (r.sport || 'foot') as any,
    dateTime: r.date_time || new Date().toISOString(),
    imageUrl: r.image_url || '',
    odds: r.odds !== null && r.odds !== undefined ? Number(r.odds) : undefined,
    stakeUnits:
      r.stake_units !== null && r.stake_units !== undefined
        ? Number(r.stake_units)
        : r.stake_euros !== null && r.stake_euros !== undefined
          ? Number(r.stake_euros)
          : undefined,
    isVip: r.is_vip !== undefined ? Boolean(r.is_vip) : true,
    isActive: r.is_active !== undefined ? Boolean(r.is_active) : r.result_status === 'live',
    expiresAt: r.expires_at || null,
    resultStatus: (r.result_status || 'live') as any,
    createdAt: r.created_at || r.date_time || new Date().toISOString(),
  };
}

function mapSuperBankerToRow(item: SuperBankerItem) {
  return {
    id: item.id,
    match_name: item.title || 'Super Banker',
    title: item.title || 'Super Banker',
    sport: item.sport || 'foot',
    odds: Number(item.odds) || 1.85,
    stake_euros: Number(item.stakeUnits) || 100,
    stake_units: Number(item.stakeUnits) || 100,
    image_url: item.imageUrl,
    date_time: item.dateTime,
    expires_at: item.expiresAt,
    is_vip: Boolean(item.isVip),
    is_active: Boolean(item.isActive),
    result_status: item.resultStatus || 'live',
    created_at: item.createdAt || item.dateTime,
  };
}

function buildPublicTeasersPayload(
  bankersInput?: SuperBankerItem[],
  picksInput?: Pick[]
): any[] {
  const bankers = (bankersInput ?? safeReadLocalArray<SuperBankerItem>('betofday_super_banker_v1')).filter(
    (i) => i.imageUrl && i.imageUrl !== '__LOCKED_VIP__'
  );
  const picks = (picksInput ?? safeReadLocalArray<Pick>('betofday_picks_v3')).filter(
    (p) => !p.id.startsWith('pick-fut')
  );

  const bankerTeasers = bankers
    .filter(
      (i) =>
        i.isActive &&
        i.resultStatus !== 'win' &&
        i.resultStatus !== 'loss' &&
        i.resultStatus !== 'void'
    )
    .map((i) => ({
      kind: 'super_banker',
      id: i.id,
      title: i.title,
      sport: i.sport,
      dateTime: i.dateTime,
      odds: i.odds,
      stakeUnits: i.stakeUnits,
      isVip: i.isVip,
      isActive: true,
      expiresAt: i.expiresAt || null,
      createdAt: i.createdAt,
    }));

  const settledBankerTeasers = bankers
    .filter(
      (i) =>
        i.resultStatus === 'win' ||
        i.resultStatus === 'loss' ||
        i.resultStatus === 'void' ||
        (i.resultStatus as string) === 'refund'
    )
    .map((i) => ({
      kind: 'super_banker_settled',
      id: i.id,
      title: i.title,
      sport: i.sport,
      dateTime: i.dateTime,
      imageUrl: i.imageUrl,
      odds: i.odds,
      stakeUnits: i.stakeUnits,
      isVip: i.isVip,
      isActive: false,
      expiresAt: null,
      resultStatus: i.resultStatus,
      createdAt: i.createdAt,
    }));

  const vipPickTeasers = picks
    .filter(
      (p) =>
        !p.isPublic &&
        p.status === 'pending' &&
        (p.matchName !== 'Pronostic VIP' || Boolean(p.betType))
    )
    .map((p) => ({
      kind: 'vip_pick',
      id: p.id,
      agentId: p.agentId,
      sport: p.sport || 'foot',
      league: p.league || '',
      pickType: p.pickType || 'simple',
      odds: Number(p.odds) || 1.5,
      stakeUnits: Number(p.stakeUnits) || 50,
      dateTime: p.dateTime,
      selectionsCount: Array.isArray(p.selections) ? p.selections.length : 0,
    }));

  return [...bankerTeasers, ...settledBankerTeasers, ...vipPickTeasers];
}

function getTeasersSignature(entries: unknown): string {
  if (!Array.isArray(entries)) return 'none';
  return entries
    .map((e: any) => {
      if (!e || !e.id) return '';
      if (e.kind === 'vip_pick') {
        return `vp:${e.id}:${e.agentId || ''}:${e.sport || ''}:${e.league || ''}:${e.pickType || ''}:${e.odds || ''}:${e.stakeUnits || ''}:${e.dateTime || ''}:${e.selectionsCount || 0}`;
      }
      if (e.kind === 'super_banker_settled') {
        return `sbs:${e.id}:${e.resultStatus || ''}:${e.title || ''}:${e.sport || ''}:${e.odds || ''}:${e.stakeUnits || ''}:${e.isVip ? 1 : 0}:${e.dateTime || ''}:${typeof e.imageUrl === 'string' ? e.imageUrl.length : 0}`;
      }
      return `sb:${e.id}:${e.title || ''}:${e.sport || ''}:${e.odds || ''}:${e.stakeUnits || ''}:${e.isVip ? 1 : 0}:${e.dateTime || ''}:${e.expiresAt || ''}`;
    })
    .filter(Boolean)
    .sort()
    .join('|');
}

// =========================================================================
// INITIALIZATION SYNC + REALTIME SUBSCRIPTION
// =========================================================================

export async function syncAllFromSupabase(): Promise<boolean> {
  if (!isSupabaseConfigured() || typeof window === 'undefined') {
    syncDiagnostics = {
      ...syncDiagnostics,
      configured: false,
      lastError: 'VITE_SUPABASE_ANON_KEY manquant ou invalide.',
    };
    return false;
  }
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    try {
      const [agentsRes, picksRes, broadcastsRes, bankersRes, configsRes, sessionRes] = await Promise.all([
        supabase.from('sport_agents').select('*'),
        supabase.from('picks').select('*').order('date_time', { ascending: false }),
        supabase.from('broadcasts').select('*').order('date_time', { ascending: false }),
        supabase.from('super_bankers').select('*').order('date_time', { ascending: false }),
        supabase.from('app_configurations').select('key, value'),
        supabase.auth.getSession(),
      ]);

      const authEmail = sessionRes.data?.session?.user?.email?.trim().toLowerCase() || null;
      const isAdmin = authEmail === ADMIN_EMAIL;

      const errors: string[] = [];
      if (agentsRes.error) errors.push(`agents: ${agentsRes.error.message}`);
      if (picksRes.error) errors.push(`picks: ${picksRes.error.message}`);
      if (broadcastsRes.error) errors.push(`broadcasts: ${broadcastsRes.error.message}`);
      if (bankersRes.error) errors.push(`super_bankers: ${bankersRes.error.message}`);
      if (configsRes.error) errors.push(`configs: ${configsRes.error.message}`);

      // Prevent one-time local wipe from discarding freshly pulled cloud data
      localStorage.setItem('betofday_clean_launch_20261201_v1', 'true');
      localStorage.setItem('betofday_picks_v4_seeded', 'true');

      // Ensure agents exist before migrating picks
      let cloudAgentsCount = Array.isArray(agentsRes.data) ? agentsRes.data.length : 0;
      if (!agentsRes.error && Array.isArray(agentsRes.data)) {
        if (agentsRes.data.length > 0) {
          localStorage.setItem('betofday_agents', JSON.stringify(agentsRes.data.map(mapAgentFromRow)));
        } else if (isAdmin) {
          const localAgents = safeReadLocalArray<SportAgent>('betofday_agents');
          if (localAgents.length > 0) {
            const { error } = await supabase
              .from('sport_agents')
              .upsert(localAgents.map(mapAgentToRow), { onConflict: 'id' });
            if (!error) cloudAgentsCount = localAgents.length;
            else errors.push(`upload agents: ${error.message}`);
          }
        }
      }

      // Picks: rescue local admin picks if Supabase picks table is still empty
      let picksReadSucceeded = false;
      let syncedPicks: Pick[] = [];
      let cloudPicksCount = Array.isArray(picksRes.data) ? picksRes.data.length : 0;
      if (!picksRes.error && Array.isArray(picksRes.data)) {
        picksReadSucceeded = true;
        const localPicks = safeReadLocalArray<Pick>('betofday_picks_v3').filter((p) => !p.id.startsWith('pick-fut'));
        if (picksRes.data.length === 0 && isAdmin && localPicks.length > 0) {
          const { error } = await supabase
            .from('picks')
            .upsert(localPicks.map(mapPickToRow), { onConflict: 'id' });
          if (!error) {
            cloudPicksCount = localPicks.length;
            syncedPicks = localPicks;
          } else {
            errors.push(`upload picks: ${error.message}`);
            syncedPicks = localPicks;
          }
        } else {
          syncedPicks = picksRes.data.map(mapPickFromRow);
        }
      }

      // Broadcasts: rescue local admin broadcasts if Supabase table is empty
      let cloudBroadcastsCount = Array.isArray(broadcastsRes.data) ? broadcastsRes.data.length : 0;
      if (!broadcastsRes.error && Array.isArray(broadcastsRes.data)) {
        const localBroadcasts = safeReadLocalArray<Broadcast>('betofday_broadcasts');
        if (broadcastsRes.data.length === 0 && isAdmin && localBroadcasts.length > 0) {
          const { error } = await supabase
            .from('broadcasts')
            .upsert(localBroadcasts.map(mapBroadcastToRow), { onConflict: 'id' });
          if (!error) {
            cloudBroadcastsCount = localBroadcasts.length;
          } else {
            errors.push(`upload broadcasts: ${error.message}`);
          }
        } else {
          localStorage.setItem('betofday_broadcasts', JSON.stringify(broadcastsRes.data.map(mapBroadcastFromRow)));
        }
      }

      // Super Bankers: rescue local admin super bankers if Supabase table is empty,
      // and auto-restore any legacy auto-expired unsettled ticket back to live
      let migratedLegacyBankers = false;
      let syncedBankers: SuperBankerItem[] =
        !bankersRes.error && Array.isArray(bankersRes.data)
          ? bankersRes.data.map((row) => {
              const mapped = mapSuperBankerFromRow(row);
              const isSettled =
                mapped.resultStatus === 'win' ||
                mapped.resultStatus === 'loss' ||
                mapped.resultStatus === 'void';
              const isLegacyArchived = !isSettled && mapped.resultStatus === 'archived';
              if (isLegacyArchived) {
                migratedLegacyBankers = true;
                return {
                  ...mapped,
                  isActive: true,
                  resultStatus: 'live' as const,
                };
              }
              return mapped;
            })
          : [];
      let cloudBankersCount = syncedBankers.length;

      if (!bankersRes.error && syncedBankers.length === 0 && isAdmin) {
        const localBankers = safeReadLocalArray<SuperBankerItem>('betofday_super_banker_v1').filter(
          (b) => b.imageUrl && b.imageUrl !== '__LOCKED_VIP__'
        );
        if (localBankers.length > 0) {
          await syncSuperBankersListToSupabase(localBankers);
          syncedBankers = localBankers;
          cloudBankersCount = localBankers.length;
        }
      }

      if (!configsRes.error && Array.isArray(configsRes.data)) {
        const cfgMap = new Map<string, any>();
        configsRes.data.forEach((row: any) => cfgMap.set(row.key, row.value));

        if (cfgMap.has('ads')) {
          localStorage.setItem('betofday_ads', JSON.stringify(cfgMap.get('ads') as AdsConfig));
        } else if (isAdmin) {
          const localAds = safeReadLocalObject<AdsConfig>('betofday_ads');
          if (localAds) void pushAppConfigToSupabase('ads', localAds);
        }

        if (cfgMap.has('vip_open')) {
          localStorage.setItem('betofday_vip_open', JSON.stringify(cfgMap.get('vip_open') as VipOpenConfig));
        } else if (isAdmin) {
          const localVipOpen = safeReadLocalObject<VipOpenConfig>('betofday_vip_open');
          if (localVipOpen) void pushAppConfigToSupabase('vip_open', localVipOpen);
        }

        if (cfgMap.has('bankroll_adjustments')) {
          localStorage.setItem(
            'betofday_bankroll_adjustments',
            JSON.stringify(cfgMap.get('bankroll_adjustments') as BankrollAdjustments)
          );
        } else if (isAdmin) {
          const localBankrollAdj = safeReadLocalObject<BankrollAdjustments>('betofday_bankroll_adjustments');
          if (localBankrollAdj) void pushAppConfigToSupabase('bankroll_adjustments', localBankrollAdj);
        }

        if (cfgMap.has('contact_email') && typeof cfgMap.get('contact_email') === 'string') {
          localStorage.setItem('betofday_contact_email', cfgMap.get('contact_email'));
        }

        if (cfgMap.has('season_archives')) {
          localStorage.setItem(SEASON_ARCHIVES_STORAGE_KEY, JSON.stringify(cfgMap.get('season_archives')));
        }
        if (cfgMap.has('superbanker_archives')) {
          localStorage.setItem(
            SUPER_BANKER_ARCHIVES_STORAGE_KEY,
            JSON.stringify(cfgMap.get('superbanker_archives'))
          );
        }
        if (cfgMap.has('notifications_public')) {
          const pubNotif = cfgMap.get('notifications_public') || {};
          const existingRaw = localStorage.getItem('betofday_notifications');
          const existing = existingRaw ? (JSON.parse(existingRaw) as NotificationsConfig) : ({} as any);
          const merged: NotificationsConfig = {
            enabled: Boolean(pubNotif.enabled),
            oneSignal: {
              appId: String(pubNotif.appId || existing?.oneSignal?.appId || ''),
              restApiKey: '',
              safariWebId: String(pubNotif.safariWebId || existing?.oneSignal?.safariWebId || ''),
              isProduction: Boolean(pubNotif.isProduction ?? existing?.oneSignal?.isProduction),
            },
            automatic: pubNotif.automatic || existing?.automatic,
          };
          localStorage.setItem('betofday_notifications', JSON.stringify(merged));
        } else if (isAdmin) {
          const localNotif = safeReadLocalObject<NotificationsConfig>('betofday_notifications');
          if (localNotif?.oneSignal?.appId) void pushNotificationsPublicToSupabase(localNotif);
        }

        // Ensure public teasers (active Super Bankers + pending VIP picks) stay persisted to Supabase when admin syncs
        const combinedTeasers = buildPublicTeasersPayload(syncedBankers, syncedPicks);
        const existingTeaserRaw = cfgMap.get('superbanker_public_teaser');
        const expectedSig = getTeasersSignature(combinedTeasers);
        const existingSig = getTeasersSignature(existingTeaserRaw);

        if (isAdmin && migratedLegacyBankers) {
          await syncSuperBankersListToSupabase(syncedBankers, syncedPicks);
        } else if (isAdmin && expectedSig !== existingSig) {
          await pushAppConfigToSupabase('superbanker_public_teaser', combinedTeasers);
        }

        // Merge locked VIP Super Banker & pending VIP Pick teaser items ONLY for visitors / non-Admin
        // (Admin already receives all real rows directly via RLS; merging teasers for Admin can resurrect deleted rows)
        const teasers = existingTeaserRaw;
        if (!isAdmin && Array.isArray(teasers)) {
          const existingBankerIds = new Set(syncedBankers.map((b) => b.id));
          const existingPickIds = new Set(syncedPicks.map((p) => p.id));
          teasers.forEach((t: any) => {
            if (!t?.id) return;
            if (t.kind === 'vip_pick') {
              if (!existingPickIds.has(t.id)) {
                existingPickIds.add(t.id);
                syncedPicks.push({
                  id: t.id,
                  agentId: (t.agentId || 'foot') as any,
                  matchName: 'Pronostic VIP',
                  betType: '',
                  odds: Number(t.odds) || 1.5,
                  stakeUnits: Number(t.stakeUnits) || 50,
                  status: 'pending',
                  analysis: '',
                  dateTime: t.dateTime || new Date().toISOString(),
                  isPublic: false,
                  sport: (t.sport || 'foot') as any,
                  pickType: (t.pickType || 'simple') as any,
                  league: t.league || undefined,
                  selections:
                    t.pickType === 'combiné' && Number(t.selectionsCount) > 0
                      ? Array.from({ length: Number(t.selectionsCount) }, () => ({
                          matchName: 'Pronostic VIP',
                          betType: '',
                          odds: 1,
                        }))
                      : undefined,
                });
              }
            } else if (t.kind === 'super_banker_settled') {
              if (!existingBankerIds.has(t.id)) {
                existingBankerIds.add(t.id);
                syncedBankers.push({
                  id: t.id,
                  title: t.title || 'Super Banker',
                  sport: t.sport || 'foot',
                  dateTime: t.dateTime || new Date().toISOString(),
                  imageUrl: t.imageUrl || '',
                  odds: typeof t.odds === 'number' ? t.odds : undefined,
                  stakeUnits: typeof t.stakeUnits === 'number' ? t.stakeUnits : undefined,
                  isVip: t.isVip !== undefined ? Boolean(t.isVip) : true,
                  isActive: false,
                  expiresAt: null,
                  resultStatus: (t.resultStatus || 'win') as any,
                  createdAt: t.createdAt || t.dateTime || new Date().toISOString(),
                });
              }
            } else if (!existingBankerIds.has(t.id)) {
              existingBankerIds.add(t.id);
              syncedBankers.push({
                id: t.id,
                title: t.title || 'Ticket VIP',
                sport: t.sport || 'foot',
                dateTime: t.dateTime || new Date().toISOString(),
                imageUrl: '__LOCKED_VIP__',
                odds: typeof t.odds === 'number' ? t.odds : undefined,
                stakeUnits: typeof t.stakeUnits === 'number' ? t.stakeUnits : undefined,
                isVip: true,
                isActive: Boolean(t.isActive),
                expiresAt: t.expiresAt || null,
                resultStatus: 'live',
                createdAt: t.createdAt || t.dateTime || new Date().toISOString(),
              });
            }
          });
        }
      }

      if (picksReadSucceeded || syncedPicks.length > 0) {
        localStorage.setItem('betofday_picks_v3', JSON.stringify(syncedPicks));
      }
      if (!bankersRes.error || syncedBankers.length > 0) {
        localStorage.setItem('betofday_super_banker_v1', JSON.stringify(syncedBankers));
      }

      // Authenticated members list (RLS automatically filters own record vs full list for Admin)
      let cloudMembersCount = 0;
      if (sessionRes.data?.session?.user) {
        const membersRes = await supabase.from('members').select('*').order('join_date', { ascending: false });
        if (!membersRes.error && Array.isArray(membersRes.data)) {
          cloudMembersCount = membersRes.data.length;
          if (membersRes.data.length > 0) {
            localStorage.setItem('betofday_members', JSON.stringify(membersRes.data.map(mapMemberFromRow)));
          }
        } else if (membersRes.error) {
          errors.push(`members: ${membersRes.error.message}`);
        }
      }

      syncDiagnostics = {
        configured: true,
        supabaseUrl,
        authenticatedEmail: authEmail,
        isAdminSession: isAdmin,
        lastSyncAt: new Date().toISOString(),
        lastError: errors.length > 0 ? errors.join(' | ') : null,
        lastWriteError: syncDiagnostics.lastWriteError,
        cloudCounts: {
          picks: cloudPicksCount,
          superBankers: cloudBankersCount,
          broadcasts: cloudBroadcastsCount,
          agents: cloudAgentsCount,
          members: cloudMembersCount,
        },
      };

      if (recomputeStatsCallback) {
        recomputeStatsCallback();
      }
      notifyLocalListeners(true);
      return errors.length === 0;
    } catch (err: any) {
      syncDiagnostics = {
        ...syncDiagnostics,
        configured: isSupabaseConfigured(),
        lastError: err?.message || 'Erreur réseau Supabase.',
      };
      notifyLocalListeners(false);
      return false;
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export function subscribeToRealtimeUpdates(): () => void {
  if (!isSupabaseConfigured() || typeof window === 'undefined') {
    return () => {};
  }

  if (realtimeChannel) {
    try {
      void supabase.removeChannel(realtimeChannel);
    } catch {
      // ignore cleanup error
    }
    realtimeChannel = null;
  }

  const scheduleResync = () => {
    if (activeLocalWrites > 0 || Date.now() < suppressRealtimeUntil) {
      return;
    }
    if (realtimeDebounceTimer) {
      window.clearTimeout(realtimeDebounceTimer);
    }
    realtimeDebounceTimer = window.setTimeout(() => {
      if (activeLocalWrites > 0 || Date.now() < suppressRealtimeUntil) return;
      void syncAllFromSupabase();
    }, 350);
  };

  realtimeChannel = supabase
    .channel('betofday-live-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'picks' }, scheduleResync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcasts' }, scheduleResync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'super_bankers' }, scheduleResync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sport_agents' }, scheduleResync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_configurations' }, scheduleResync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, scheduleResync)
    .subscribe();

  const handleVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      scheduleResync();
    }
  };
  window.addEventListener('focus', scheduleResync);
  document.addEventListener('visibilitychange', handleVisibilityOrFocus);

  return () => {
    window.removeEventListener('focus', scheduleResync);
    document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    if (realtimeDebounceTimer) {
      window.clearTimeout(realtimeDebounceTimer);
    }
    if (realtimeChannel) {
      try {
        void supabase.removeChannel(realtimeChannel);
      } catch {
        // ignore
      }
      realtimeChannel = null;
    }
  };
}

// =========================================================================
// WRITE-THROUGH HELPERS TO SUPABASE (WITH DIAGNOSTIC ERROR REPORTING)
// =========================================================================

function recordWriteResult(context: string, error: { message?: string } | null) {
  if (error) {
    syncDiagnostics = {
      ...syncDiagnostics,
      lastWriteError: `${context}: ${error.message || 'Erreur Supabase'}`,
    };
  } else {
    syncDiagnostics = {
      ...syncDiagnostics,
      lastWriteError: null,
    };
  }
  notifyLocalListeners(false);
}

export async function pushAgentToSupabase(agent: SportAgent): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await supabase.from('sport_agents').upsert(mapAgentToRow(agent), { onConflict: 'id' });
    recordWriteResult('sport_agents', error);
  } catch (e: any) {
    recordWriteResult('sport_agents', { message: e?.message });
  }
}

export async function pushPickToSupabase(pick: Pick): Promise<void> {
  if (!isSupabaseConfigured()) return;
  beginLocalWrite();
  try {
    const { error } = await supabase.from('picks').upsert(mapPickToRow(pick), { onConflict: 'id' });
    if (error) {
      recordWriteResult('picks', error);
    } else {
      await pushAppConfigToSupabase('superbanker_public_teaser', buildPublicTeasersPayload());
      syncDiagnostics = {
        ...syncDiagnostics,
        lastWriteError: null,
        cloudCounts: { ...syncDiagnostics.cloudCounts, picks: Math.max(1, syncDiagnostics.cloudCounts.picks) },
      };
      notifyLocalListeners(false);
    }
  } catch (e: any) {
    recordWriteResult('picks', { message: e?.message });
  } finally {
    endLocalWrite();
  }
}

export async function deletePickFromSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  beginLocalWrite();
  try {
    const { error } = await supabase.from('picks').delete().eq('id', id);
    if (!error) {
      await pushAppConfigToSupabase('superbanker_public_teaser', buildPublicTeasersPayload());
    }
    recordWriteResult('picks delete', error);
  } catch (e: any) {
    recordWriteResult('picks delete', { message: e?.message });
  } finally {
    endLocalWrite();
  }
}

export async function clearAllPicksInSupabase(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  beginLocalWrite();
  try {
    const { error } = await supabase.from('picks').delete().neq('id', '');
    if (!error) {
      await pushAppConfigToSupabase('superbanker_public_teaser', buildPublicTeasersPayload(undefined, []));
    }
    recordWriteResult('picks clear', error);
  } catch (e: any) {
    recordWriteResult('picks clear', { message: e?.message });
  } finally {
    endLocalWrite();
  }
}

export async function pushBroadcastToSupabase(broadcast: Broadcast): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await supabase.from('broadcasts').upsert(mapBroadcastToRow(broadcast), { onConflict: 'id' });
    recordWriteResult('broadcasts', error);
  } catch (e: any) {
    recordWriteResult('broadcasts', { message: e?.message });
  }
}

export async function deleteBroadcastFromSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await supabase.from('broadcasts').delete().eq('id', id);
    recordWriteResult('broadcasts delete', error);
  } catch (e: any) {
    recordWriteResult('broadcasts delete', { message: e?.message });
  }
}

export async function pushMemberToSupabase(member: Member): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await supabase.from('members').upsert(mapMemberToRow(member), { onConflict: 'id' });
    recordWriteResult('members', error);
  } catch (e: any) {
    recordWriteResult('members', { message: e?.message });
  }
}

export async function deleteMemberFromSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await supabase.from('members').delete().eq('id', id);
    recordWriteResult('members delete', error);
  } catch (e: any) {
    recordWriteResult('members delete', { message: e?.message });
  }
}

export async function syncSuperBankersListToSupabase(
  allItems: SuperBankerItem[],
  allPicks?: Pick[]
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  beginLocalWrite();
  try {
    const validItems = allItems.filter((i) => i.imageUrl && i.imageUrl !== '__LOCKED_VIP__');
    if (validItems.length > 0) {
      const { error } = await supabase
        .from('super_bankers')
        .upsert(validItems.map(mapSuperBankerToRow), { onConflict: 'id' });
      if (error) {
        recordWriteResult('super_bankers', error);
        return;
      }
    }

    // Update safe public teasers (active Super Bankers + pending VIP picks, never exposes secrets)
    const activeTeasers = buildPublicTeasersPayload(validItems, allPicks);
    await pushAppConfigToSupabase('superbanker_public_teaser', activeTeasers);
    syncDiagnostics = {
      ...syncDiagnostics,
      lastWriteError: null,
      cloudCounts: { ...syncDiagnostics.cloudCounts, superBankers: validItems.length },
    };
    recordWriteResult('super_bankers', null);
  } catch (e: any) {
    recordWriteResult('super_bankers', { message: e?.message });
  } finally {
    endLocalWrite();
  }
}

export async function deleteSuperBankerFromSupabase(
  id: string,
  remainingItems: SuperBankerItem[]
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  beginLocalWrite();
  try {
    const validRemaining = remainingItems.filter((i) => i.imageUrl && i.imageUrl !== '__LOCKED_VIP__');
    // Update public teaser FIRST so visitors & Realtime never read a stale teaser for a deleted row
    await pushAppConfigToSupabase('superbanker_public_teaser', buildPublicTeasersPayload(validRemaining));

    const { error } = await supabase.from('super_bankers').delete().eq('id', id);
    if (error) {
      recordWriteResult('super_bankers delete', error);
      return;
    }

    if (validRemaining.length > 0) {
      const { error: upsertErr } = await supabase
        .from('super_bankers')
        .upsert(validRemaining.map(mapSuperBankerToRow), { onConflict: 'id' });
      if (upsertErr) {
        recordWriteResult('super_bankers', upsertErr);
        return;
      }
    }
    syncDiagnostics = {
      ...syncDiagnostics,
      lastWriteError: null,
      cloudCounts: { ...syncDiagnostics.cloudCounts, superBankers: validRemaining.length },
    };
    recordWriteResult('super_bankers', null);
  } catch (e: any) {
    recordWriteResult('super_bankers delete', { message: e?.message });
  } finally {
    endLocalWrite();
  }
}

export async function pushAppConfigToSupabase(key: string, value: unknown): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await supabase.from('app_configurations').upsert({ key, value }, { onConflict: 'key' });
    recordWriteResult(`config:${key}`, error);
  } catch (e: any) {
    recordWriteResult(`config:${key}`, { message: e?.message });
  }
}

export async function pushNotificationsPublicToSupabase(config: NotificationsConfig): Promise<void> {
  // Security: NEVER sync restApiKey to public app_configurations!
  const safePayload = {
    enabled: Boolean(config.enabled),
    appId: String(config.oneSignal?.appId || '').trim(),
    safariWebId: String(config.oneSignal?.safariWebId || '').trim(),
    isProduction: Boolean(config.oneSignal?.isProduction),
    automatic: config.automatic,
  };
  await pushAppConfigToSupabase('notifications_public', safePayload);
}

// =========================================================================
// MANUAL FORCE PUSH (LOCAL PC -> SUPABASE) FOR ADMIN DIAGNOSTICS
// =========================================================================

export async function forcePushAllLocalToSupabase(): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: 'Clé VITE_SUPABASE_ANON_KEY absente sur ce déploiement Netlify.',
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const email = session?.user?.email?.trim().toLowerCase() || '';

  if (email !== ADMIN_EMAIL) {
    return {
      ok: false,
      message: email
        ? `Connecté en tant que ${email} (seul ${ADMIN_EMAIL} peut synchroniser vers Supabase).`
        : 'Aucune session Supabase Auth active. Déconnectez-vous et reconnectez-vous avec mfktim@gmail.com.',
    };
  }

  const errors: string[] = [];

  const localAgents = safeReadLocalArray<SportAgent>('betofday_agents');
  if (localAgents.length > 0) {
    const { error } = await supabase.from('sport_agents').upsert(localAgents.map(mapAgentToRow), { onConflict: 'id' });
    if (error) errors.push(`Agents: ${error.message}`);
  }

  const localPicks = safeReadLocalArray<Pick>('betofday_picks_v3').filter((p) => !p.id.startsWith('pick-fut'));
  if (localPicks.length > 0) {
    const { error } = await supabase.from('picks').upsert(localPicks.map(mapPickToRow), { onConflict: 'id' });
    if (error) errors.push(`Pronos: ${error.message}`);
  }

  const localBankers = safeReadLocalArray<SuperBankerItem>('betofday_super_banker_v1')
    .filter((b) => b.imageUrl && b.imageUrl !== '__LOCKED_VIP__')
    .map((b) => {
      const isSettled = b.resultStatus === 'win' || b.resultStatus === 'loss' || b.resultStatus === 'void';
      if (!isSettled && b.resultStatus === 'archived') {
        return { ...b, isActive: true, resultStatus: 'live' as const };
      }
      return b;
    });
  if (localBankers.length > 0) {
    const { error } = await supabase
      .from('super_bankers')
      .upsert(localBankers.map(mapSuperBankerToRow), { onConflict: 'id' });
    if (error) errors.push(`Super Banker: ${error.message}`);
  }
  const activeTeasers = buildPublicTeasersPayload(localBankers, localPicks);
  const { error: tErr } = await supabase
    .from('app_configurations')
    .upsert({ key: 'superbanker_public_teaser', value: activeTeasers }, { onConflict: 'key' });
  if (tErr) errors.push(`Teaser VIP: ${tErr.message}`);

  const localBroadcasts = safeReadLocalArray<Broadcast>('betofday_broadcasts');
  if (localBroadcasts.length > 0) {
    const { error } = await supabase
      .from('broadcasts')
      .upsert(localBroadcasts.map(mapBroadcastToRow), { onConflict: 'id' });
    if (error) errors.push(`Actus: ${error.message}`);
  }

  const localAds = safeReadLocalObject<AdsConfig>('betofday_ads');
  if (localAds) {
    await supabase.from('app_configurations').upsert({ key: 'ads', value: localAds }, { onConflict: 'key' });
  }
  const localVipOpen = safeReadLocalObject<VipOpenConfig>('betofday_vip_open');
  if (localVipOpen) {
    await supabase.from('app_configurations').upsert({ key: 'vip_open', value: localVipOpen }, { onConflict: 'key' });
  }
  const localBankrollAdj = safeReadLocalObject<BankrollAdjustments>('betofday_bankroll_adjustments');
  if (localBankrollAdj) {
    await supabase
      .from('app_configurations')
      .upsert({ key: 'bankroll_adjustments', value: localBankrollAdj }, { onConflict: 'key' });
  }
  const localNotif = safeReadLocalObject<NotificationsConfig>('betofday_notifications');
  if (localNotif) {
    await pushNotificationsPublicToSupabase(localNotif);
  }
  const seasonArchives = loadSeasonArchives();
  if (Object.keys(seasonArchives).length > 0) {
    await pushAppConfigToSupabase('season_archives', seasonArchives);
  }
  const sbArchives = loadSuperBankerArchives();
  if (Object.keys(sbArchives).length > 0) {
    await pushAppConfigToSupabase('superbanker_archives', sbArchives);
  }

  await syncAllFromSupabase();

  if (errors.length > 0) {
    return {
      ok: false,
      message: `Erreur Supabase : ${errors.join(' | ')}`,
    };
  }

  const d = getSupabaseSyncDiagnostics();
  return {
    ok: true,
    message: `Synchronisé avec Supabase : ${d.cloudCounts.picks} prono(s), ${d.cloudCounts.superBankers} ticket(s) Super Banker, ${d.cloudCounts.broadcasts} actu(s).`,
  };
}
