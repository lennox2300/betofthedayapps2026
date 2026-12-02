import { supabase, isSupabaseConfigured } from './supabaseClient';
import {
  AdsConfig,
  Broadcast,
  Member,
  NotificationsConfig,
  Pick,
  SportAgent,
  SuperBankerItem,
  VipOpenConfig,
} from '../types';
import { SEASON_ARCHIVES_STORAGE_KEY } from './seasonArchive';
import { SUPER_BANKER_ARCHIVES_STORAGE_KEY } from './superBankerArchive';

export const DB_UPDATED_EVENT = 'betofday:db-updated';

let recomputeStatsCallback: (() => void) | null = null;
let realtimeChannel: any = null;
let syncInFlight: Promise<boolean> | null = null;
let realtimeDebounceTimer: number | null = null;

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
    odds: p.odds,
    stake_units: p.stakeUnits,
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
    match_name: item.title,
    title: item.title,
    sport: item.sport || 'foot',
    odds: item.odds ?? 1.85,
    stake_euros: item.stakeUnits ?? 100,
    stake_units: item.stakeUnits ?? 100,
    image_url: item.imageUrl,
    date_time: item.dateTime,
    expires_at: item.expiresAt,
    is_vip: Boolean(item.isVip),
    is_active: Boolean(item.isActive),
    result_status: item.resultStatus || 'live',
    created_at: item.createdAt || item.dateTime,
  };
}

// =========================================================================
// INITIALIZATION SYNC + REALTIME SUBSCRIPTION
// =========================================================================

export async function syncAllFromSupabase(): Promise<boolean> {
  if (!isSupabaseConfigured() || typeof window === 'undefined') return false;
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

      // Prevent one-time local wipe from discarding freshly pulled cloud data
      localStorage.setItem('betofday_clean_launch_20261201_v1', 'true');
      localStorage.setItem('betofday_picks_v4_seeded', 'true');

      if (!agentsRes.error && Array.isArray(agentsRes.data) && agentsRes.data.length > 0) {
        localStorage.setItem('betofday_agents', JSON.stringify(agentsRes.data.map(mapAgentFromRow)));
      }

      if (!picksRes.error && Array.isArray(picksRes.data)) {
        localStorage.setItem('betofday_picks_v3', JSON.stringify(picksRes.data.map(mapPickFromRow)));
      }

      if (!broadcastsRes.error && Array.isArray(broadcastsRes.data)) {
        localStorage.setItem('betofday_broadcasts', JSON.stringify(broadcastsRes.data.map(mapBroadcastFromRow)));
      }

      let syncedBankers: SuperBankerItem[] =
        !bankersRes.error && Array.isArray(bankersRes.data)
          ? bankersRes.data.map(mapSuperBankerFromRow)
          : [];

      if (!configsRes.error && Array.isArray(configsRes.data)) {
        const cfgMap = new Map<string, any>();
        configsRes.data.forEach((row: any) => cfgMap.set(row.key, row.value));

        if (cfgMap.has('ads')) {
          localStorage.setItem('betofday_ads', JSON.stringify(cfgMap.get('ads') as AdsConfig));
        }
        if (cfgMap.has('vip_open')) {
          localStorage.setItem('betofday_vip_open', JSON.stringify(cfgMap.get('vip_open') as VipOpenConfig));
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
              restApiKey: String(existing?.oneSignal?.restApiKey || ''),
              safariWebId: String(pubNotif.safariWebId || existing?.oneSignal?.safariWebId || ''),
              isProduction: Boolean(pubNotif.isProduction ?? existing?.oneSignal?.isProduction),
            },
            automatic: pubNotif.automatic || existing?.automatic,
          };
          localStorage.setItem('betofday_notifications', JSON.stringify(merged));
        }

        // Merge locked VIP Super Banker teaser items when RLS hides private image_url from non-VIPs
        const teasers = cfgMap.get('superbanker_public_teaser');
        if (Array.isArray(teasers)) {
          const existingIds = new Set(syncedBankers.map((b) => b.id));
          teasers.forEach((t: any) => {
            if (t?.id && !existingIds.has(t.id)) {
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

      if (!bankersRes.error || syncedBankers.length > 0) {
        localStorage.setItem('betofday_super_banker_v1', JSON.stringify(syncedBankers));
      }

      // Authenticated members list (RLS automatically filters own record vs full list for Admin)
      if (sessionRes.data?.session?.user) {
        const membersRes = await supabase.from('members').select('*').order('join_date', { ascending: false });
        if (!membersRes.error && Array.isArray(membersRes.data) && membersRes.data.length > 0) {
          localStorage.setItem('betofday_members', JSON.stringify(membersRes.data.map(mapMemberFromRow)));
        }
      }

      if (recomputeStatsCallback) {
        recomputeStatsCallback();
      }
      notifyLocalListeners(true);
      return true;
    } catch {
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
    if (realtimeDebounceTimer) {
      window.clearTimeout(realtimeDebounceTimer);
    }
    realtimeDebounceTimer = window.setTimeout(() => {
      void syncAllFromSupabase();
    }, 250);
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
// WRITE-THROUGH HELPERS TO SUPABASE
// =========================================================================

export async function pushAgentToSupabase(agent: SportAgent): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('sport_agents').upsert(mapAgentToRow(agent), { onConflict: 'id' });
  } catch {
    // non-blocking
  }
}

export async function pushPickToSupabase(pick: Pick): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('picks').upsert(mapPickToRow(pick), { onConflict: 'id' });
  } catch {
    // non-blocking
  }
}

export async function deletePickFromSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('picks').delete().eq('id', id);
  } catch {
    // non-blocking
  }
}

export async function clearAllPicksInSupabase(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('picks').delete().neq('id', '');
  } catch {
    // non-blocking
  }
}

export async function pushBroadcastToSupabase(broadcast: Broadcast): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('broadcasts').upsert(mapBroadcastToRow(broadcast), { onConflict: 'id' });
  } catch {
    // non-blocking
  }
}

export async function deleteBroadcastFromSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('broadcasts').delete().eq('id', id);
  } catch {
    // non-blocking
  }
}

export async function pushMemberToSupabase(member: Member): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('members').upsert(mapMemberToRow(member), { onConflict: 'id' });
  } catch {
    // non-blocking
  }
}

export async function deleteMemberFromSupabase(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('members').delete().eq('id', id);
  } catch {
    // non-blocking
  }
}

export async function syncSuperBankersListToSupabase(allItems: SuperBankerItem[]): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    if (allItems.length > 0) {
      await supabase
        .from('super_bankers')
        .upsert(allItems.map(mapSuperBankerToRow), { onConflict: 'id' });
    }

    // Update safe public teaser (never exposes image_url)
    const nowMs = Date.now();
    const activeTeasers = allItems
      .filter((i) => i.isActive && (!i.expiresAt || new Date(i.expiresAt).getTime() > nowMs))
      .map((i) => ({
        id: i.id,
        title: i.title,
        sport: i.sport,
        dateTime: i.dateTime,
        odds: i.odds,
        stakeUnits: i.stakeUnits,
        isVip: i.isVip,
        isActive: true,
        expiresAt: i.expiresAt,
        createdAt: i.createdAt,
      }));
    await pushAppConfigToSupabase('superbanker_public_teaser', activeTeasers);
  } catch {
    // non-blocking
  }
}

export async function deleteSuperBankerFromSupabase(
  id: string,
  remainingItems: SuperBankerItem[]
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('super_bankers').delete().eq('id', id);
    await syncSuperBankersListToSupabase(remainingItems);
  } catch {
    // non-blocking
  }
}

export async function pushAppConfigToSupabase(key: string, value: unknown): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('app_configurations').upsert({ key, value }, { onConflict: 'key' });
  } catch {
    // non-blocking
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
