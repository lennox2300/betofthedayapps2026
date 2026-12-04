import { Broadcast, Pick, SportAgent, SuperBankerItem } from '../types';
import { dbStore } from './db';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { getCookieConsentChoice } from '../components/CookieConsentBanner';

declare global {
  interface Window {
    OneSignalDeferred?: Array<(OneSignal: any) => void | Promise<void>>;
  }
}

let oneSignalInitializedAppId: string | null = null;

export function initOneSignalIfConfigured(): void {
  if (typeof window === 'undefined') return;
  if (getCookieConsentChoice() !== 'accepted') return;
  try {
    const cfg = dbStore.getNotificationsConfig();
    const appId = (cfg.oneSignal?.appId || '').trim();
    if (!cfg.enabled || !appId || oneSignalInitializedAppId === appId) return;

    oneSignalInitializedAppId = appId;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal: any) => {
      try {
        await OneSignal.init({
          appId,
          safari_web_id: (cfg.oneSignal?.safariWebId || '').trim() || undefined,
          serviceWorkerPath: 'OneSignalSDKWorker.js',
          serviceWorkerParam: { scope: '/' },
          allowLocalhostAsSecureOrigin: true,
          notifyButton: {
            enable: true,
          },
        });
      } catch {
        // Ignore duplicate init or blocked browser contexts
      }
    });
  } catch {
    // ignore
  }
}

export async function requestBrowserPushPermission(): Promise<'granted' | 'denied' | 'unavailable'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unavailable';
  }
  const cfg = dbStore.getNotificationsConfig();
  if (cfg.enabled && cfg.oneSignal?.appId && window.OneSignalDeferred) {
    return new Promise((resolve) => {
      window.OneSignalDeferred!.push(async (OneSignal: any) => {
        try {
          await OneSignal.Notifications.requestPermission();
          resolve(Notification.permission === 'granted' ? 'granted' : 'denied');
        } catch {
          resolve('unavailable');
        }
      });
    });
  }
  const perm = await Notification.requestPermission();
  return perm === 'granted' ? 'granted' : 'denied';
}

export interface SendPushResult {
  ok: boolean;
  recipients?: number;
  error?: string;
}

export async function sendPushNotification(params: {
  title: string;
  message: string;
  url?: string;
  segment?: 'all' | 'vip' | 'free';
}): Promise<SendPushResult> {
  const cfg = dbStore.getNotificationsConfig();
  if (!cfg.enabled) {
    return { ok: false, error: 'Le service de notifications est désactivé.' };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: 'L’envoi réel de notifications Push nécessite le site déployé avec Supabase + Netlify.',
    };
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      return { ok: false, error: 'Session administrateur requise pour envoyer une notification Push.' };
    }

    const res = await fetch('/.netlify/functions/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        title: params.title,
        message: params.message,
        url: params.url || '/',
        segment: params.segment || 'all',
        appId: cfg.oneSignal?.appId || '',
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      recipients?: number;
      error?: string;
    };

    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || 'Échec de l’envoi de la notification Push.',
      };
    }

    return { ok: true, recipients: data.recipients ?? 0 };
  } catch {
    return { ok: false, error: 'Impossible de joindre le service d’envoi Push.' };
  }
}

export function triggerAutoPushForPick(pick: Pick, agent?: SportAgent): void {
  const cfg = dbStore.getNotificationsConfig();
  if (!cfg.enabled || !cfg.oneSignal?.isProduction) return;

  const tipsterName = agent?.name || 'Notre Expert';
  if (pick.isPublic && cfg.automatic.onNewFreePick) {
    const msg = (cfg.automatic.freePickTemplate || 'Nouveau pronostic gratuit sur {match}')
      .replace(/\{tipster\}/g, tipsterName)
      .replace(/\{match\}/g, pick.matchName);
    void sendPushNotification({
      title: '🎯 Nouveau Pronostic Gratuit',
      message: msg,
      url: '/',
      segment: 'all',
    });
  } else if (!pick.isPublic && cfg.automatic.onNewVipPick) {
    const msg = (cfg.automatic.vipPickTemplate || 'Nouveau pronostic VIP disponible !')
      .replace(/\{tipster\}/g, tipsterName)
      .replace(/\{match\}/g, pick.matchName);
    void sendPushNotification({
      title: '👑 Nouveau Pronostic VIP',
      message: msg,
      url: '/',
      segment: 'vip',
    });
  }
}

export function triggerAutoPushForBroadcast(broadcast: Broadcast): void {
  const cfg = dbStore.getNotificationsConfig();
  if (!cfg.enabled || !cfg.oneSignal?.isProduction || !cfg.automatic.onNewBroadcast) return;

  const msg = (cfg.automatic.broadcastTemplate || 'Nouvelle info : {title}')
    .replace(/\{title\}/g, broadcast.title);
  void sendPushNotification({
    title: `📢 ${broadcast.title}`,
    message: msg,
    url: '/',
    segment: broadcast.isPublic ? 'all' : 'vip',
  });
}

export function triggerAutoPushForSuperBanker(item: SuperBankerItem): void {
  const cfg = dbStore.getNotificationsConfig();
  if (!cfg.enabled || !cfg.oneSignal?.isProduction || !cfg.automatic.onNewVipPick) return;

  void sendPushNotification({
    title: '⚡ Nouveau Ticket VIP',
    message: `${item.title}${item.odds ? ` — Cote ${item.odds}` : ''}`,
    url: '/',
    segment: item.isVip ? 'vip' : 'all',
  });
}
