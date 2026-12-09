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
let oneSignalInitPromise: Promise<boolean> | null = null;
let foregroundListenerAttached = false;

export const FOREGROUND_PUSH_EVENT = 'betofday:foreground-push';

export interface ForegroundPushPayload {
  title: string;
  body: string;
  url?: string;
}

export function getResolvedOneSignalAppId(): string {
  try {
    const cfg = dbStore.getNotificationsConfig();
    const fromCfg = (cfg.oneSignal?.appId || '').trim();
    if (fromCfg) return fromCfg;
  } catch {
    // ignore
  }
  return String((import.meta as any).env?.VITE_ONESIGNAL_APP_ID || '').trim();
}

export function isIosSafariNeedsHomeScreen(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches || Boolean((navigator as any).standalone);
  return !isStandalone;
}

function initOneSignalCore(appId: string, safariWebId?: string): Promise<boolean> {
  if (typeof window === 'undefined' || !appId) return Promise.resolve(false);
  if (oneSignalInitializedAppId === appId && oneSignalInitPromise) {
    return oneSignalInitPromise;
  }
  oneSignalInitializedAppId = appId;
  window.OneSignalDeferred = window.OneSignalDeferred || [];

  oneSignalInitPromise = new Promise((resolve) => {
    window.OneSignalDeferred!.push(async (OneSignal: any) => {
      try {
        await OneSignal.init({
          appId,
          safari_web_id: (safariWebId || '').trim() || undefined,
          serviceWorkerPath: 'onesignal/OneSignalSDKWorker.js',
          serviceWorkerParam: { scope: '/onesignal/' },
          allowLocalhostAsSecureOrigin: true,
          notifyButton: {
            enable: true,
            size: 'small',
            position: 'bottom-right',
            offset: {
              bottom: '76px',
              right: '14px',
            },
            showCredit: false,
            text: {
              'tip.state.unsubscribed': 'Recevoir les alertes pronostics',
              'tip.state.subscribed': 'Notifications activées',
              'tip.state.blocked': 'Notifications bloquées',
              'message.prenotify': 'Cliquez pour activer les alertes pronostics',
              'message.action.subscribed': 'Merci ! Vous recevrez les prochains pronostics en direct.',
              'message.action.resubscribed': 'Notifications réactivées !',
              'message.action.unsubscribed': 'Vous ne recevrez plus de notifications.',
              'dialog.main.title': 'Alertes Bet of the Day',
              'dialog.main.button.subscribe': 'ACTIVER',
              'dialog.main.button.unsubscribe': 'DÉSACTIVER',
              'dialog.blocked.title': 'Débloquer les notifications',
              'dialog.blocked.message': 'Autorisez les notifications dans les réglages du navigateur pour recevoir les alertes.',
            },
          },
          promptOptions: {
            slidedown: {
              prompts: [
                {
                  type: 'push',
                  autoPrompt: false,
                  text: {
                    actionMessage: 'Recevez nos nouveaux pronostics et alertes VIP en direct sur votre appareil.',
                    acceptButton: 'Autoriser',
                    cancelButton: 'Plus tard',
                  },
                },
              ],
            },
          },
        });

        if (!foregroundListenerAttached && OneSignal?.Notifications?.addEventListener) {
          foregroundListenerAttached = true;
          OneSignal.Notifications.addEventListener('foregroundWillDisplay', (event: any) => {
            try {
              const notif = event?.notification;
              notif?.display?.();
              const title = String(notif?.title || 'Bet of the Day').trim();
              const body = String(notif?.body || '').trim();
              const url = notif?.launchURL ? String(notif.launchURL) : undefined;
              if (title || body) {
                window.dispatchEvent(
                  new CustomEvent<ForegroundPushPayload>(FOREGROUND_PUSH_EVENT, {
                    detail: { title, body, url },
                  })
                );
              }
            } catch {
              // ignore foreground hook errors
            }
          });
        }

        // Auto-repair subscription if user already granted OS/browser permission (e.g. after PWA SW update)
        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          !OneSignal?.User?.PushSubscription?.id
        ) {
          try {
            await OneSignal?.User?.PushSubscription?.optIn?.();
          } catch {
            // ignore
          }
        }

        resolve(true);
      } catch {
        resolve(false);
      }
    });
  });

  return oneSignalInitPromise;
}

export function initOneSignalIfConfigured(): void {
  if (typeof window === 'undefined') return;
  const hasPermissionAlready =
    typeof Notification !== 'undefined' && Notification.permission === 'granted';
  if (getCookieConsentChoice() !== 'accepted' && !hasPermissionAlready) return;
  try {
    const cfg = dbStore.getNotificationsConfig();
    const appId = getResolvedOneSignalAppId();
    if (!cfg.enabled || !appId || oneSignalInitializedAppId === appId) return;
    void initOneSignalCore(appId, cfg.oneSignal?.safariWebId);
  } catch {
    // ignore
  }
}

export interface BrowserPushStatus {
  supported: boolean;
  configured: boolean;
  permission: NotificationPermission | 'unsupported';
  optedIn: boolean;
  subscriptionId: string | null;
  iosNeedsPwa: boolean;
}

export async function getBrowserPushStatus(): Promise<BrowserPushStatus> {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return {
      supported: false,
      configured: Boolean(getResolvedOneSignalAppId()),
      permission: 'unsupported',
      optedIn: false,
      subscriptionId: null,
      iosNeedsPwa: isIosSafariNeedsHomeScreen(),
    };
  }

  const cfg = dbStore.getNotificationsConfig();
  const appId = getResolvedOneSignalAppId();
  const configured = Boolean(cfg.enabled && appId);
  const permission = Notification.permission;
  const iosNeedsPwa = isIosSafariNeedsHomeScreen();

  if (!configured) {
    return {
      supported: true,
      configured: false,
      permission,
      optedIn: false,
      subscriptionId: null,
      iosNeedsPwa,
    };
  }

  await initOneSignalCore(appId, cfg.oneSignal?.safariWebId);

  return new Promise((resolve) => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal: any) => {
      try {
        const optedIn = Boolean(OneSignal?.User?.PushSubscription?.optedIn);
        const subscriptionId = OneSignal?.User?.PushSubscription?.id
          ? String(OneSignal.User.PushSubscription.id)
          : null;
        resolve({
          supported: true,
          configured: true,
          permission: Notification.permission,
          optedIn,
          subscriptionId,
          iosNeedsPwa,
        });
      } catch {
        resolve({
          supported: true,
          configured: true,
          permission: Notification.permission,
          optedIn: false,
          subscriptionId: null,
          iosNeedsPwa,
        });
      }
    });
  });
}

export async function requestBrowserPushPermission(): Promise<'granted' | 'denied' | 'unavailable' | 'unconfigured'> {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return 'unavailable';
  }
  const cfg = dbStore.getNotificationsConfig();
  const appId = getResolvedOneSignalAppId();
  if (!cfg.enabled || !appId) {
    return 'unconfigured';
  }

  const initialized = await initOneSignalCore(appId, cfg.oneSignal?.safariWebId);
  if (!initialized && Notification.permission !== 'granted') {
    const perm = await Notification.requestPermission();
    return perm === 'granted' ? 'granted' : 'denied';
  }

  return new Promise((resolve) => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal: any) => {
      try {
        const wasOptedIn = Boolean(OneSignal?.User?.PushSubscription?.optedIn);
        await OneSignal.Notifications.requestPermission();
        if (Notification.permission === 'granted') {
          try {
            if (wasOptedIn && OneSignal.User?.PushSubscription?.optOut) {
              await OneSignal.User.PushSubscription.optOut();
              await new Promise((r) => setTimeout(r, 250));
            }
            await OneSignal.User?.PushSubscription?.optIn?.();
          } catch {
            // ignore
          }
          resolve('granted');
          return;
        }
        resolve('denied');
      } catch {
        try {
          const perm = await Notification.requestPermission();
          resolve(perm === 'granted' ? 'granted' : 'denied');
        } catch {
          resolve('unavailable');
        }
      }
    });
  });
}

export interface SendPushResult {
  ok: boolean;
  id?: string | null;
  accepted?: boolean;
  recipients?: number;
  totalSubscribed?: number;
  stats?: {
    successful: number;
    remaining: number;
    failed: number;
    errored: number;
  };
  errors?: unknown;
  appIdMismatch?: boolean;
  error?: string;
}

export async function sendPushNotification(params: {
  title: string;
  message: string;
  url?: string;
  segment?: 'all' | 'vip' | 'free';
  testSubscriptionId?: string;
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
        segment: 'all',
        appId: getResolvedOneSignalAppId(),
        testSubscriptionId: params.testSubscriptionId,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      id?: string | null;
      accepted?: boolean;
      recipients?: number;
      totalSubscribed?: number;
      stats?: {
        successful: number;
        remaining: number;
        failed: number;
        errored: number;
      };
      errors?: unknown;
      appIdMismatch?: boolean;
      error?: string;
    };

    if (!res.ok || !data.ok) {
      return {
        ok: false,
        appIdMismatch: data.appIdMismatch,
        error: data.error || 'Échec de l’envoi de la notification Push.',
      };
    }

    return {
      ok: true,
      id: data.id ?? null,
      accepted: Boolean(data.accepted ?? Boolean(data.id)),
      recipients: data.recipients ?? 0,
      totalSubscribed: typeof data.totalSubscribed === 'number' ? data.totalSubscribed : undefined,
      stats: data.stats,
      errors: data.errors,
      appIdMismatch: data.appIdMismatch,
    };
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
      segment: 'all',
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
    segment: 'all',
  });
}

export function triggerAutoPushForSuperBanker(item: SuperBankerItem): void {
  const cfg = dbStore.getNotificationsConfig();
  if (!cfg.enabled || !cfg.oneSignal?.isProduction || !cfg.automatic.onNewVipPick) return;

  void sendPushNotification({
    title: item.isVip ? '⚡ Nouveau Ticket Super Banker VIP' : '⚡ Nouveau Ticket Super Banker',
    message: `${item.title}${item.odds ? ` — Cote ${item.odds}` : ''}`,
    url: '/',
    segment: 'all',
  });
}
