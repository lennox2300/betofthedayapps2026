const ADMIN_EMAIL = 'mfktim@gmail.com';

interface PushRequestBody {
  title?: string;
  message?: string;
  url?: string;
  segment?: 'all' | 'vip' | 'free';
  appId?: string;
}

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Méthode non autorisée.' }, { status: 405 });
  }

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || 'https://ionezxlqdjhviugozwme.supabase.co').replace(/\/+$/, '');
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || '';
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token || !supabaseAnonKey) {
    return Response.json(
      { ok: false, error: 'Session administrateur Supabase requise pour envoyer une notification.' },
      { status: 401 }
    );
  }

  // Verify caller JWT via Supabase Auth
  let callerEmail = '';
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
    });
    if (!userRes.ok) {
      return Response.json({ ok: false, error: 'Jeton Supabase invalide ou expiré.' }, { status: 401 });
    }
    const userData = (await userRes.json()) as { email?: string };
    callerEmail = String(userData.email || '').trim().toLowerCase();
  } catch {
    return Response.json({ ok: false, error: 'Impossible de vérifier la session Supabase.' }, { status: 401 });
  }

  if (!callerEmail) {
    return Response.json({ ok: false, error: 'Utilisateur non identifié.' }, { status: 403 });
  }

  let isAuthorized = callerEmail === ADMIN_EMAIL;
  if (!isAuthorized) {
    try {
      const mRes = await fetch(
        `${supabaseUrl}/rest/v1/members?select=is_tipster,status&email=eq.${encodeURIComponent(callerEmail)}&limit=1`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            apikey: supabaseAnonKey,
          },
        }
      );
      if (mRes.ok) {
        const rows = (await mRes.json()) as Array<{ is_tipster?: boolean; status?: string }>;
        if (rows[0]?.is_tipster && rows[0]?.status === 'active') {
          isAuthorized = true;
        }
      }
    } catch {
      // deny by default
    }
  }

  if (!isAuthorized) {
    return Response.json({ ok: false, error: 'Accès réservé à l’administrateur.' }, { status: 403 });
  }

  let body: PushRequestBody = {};
  try {
    body = (await req.json()) as PushRequestBody;
  } catch {
    return Response.json({ ok: false, error: 'Corps JSON invalide.' }, { status: 400 });
  }

  const title = String(body.title || '').trim().slice(0, 120);
  const message = String(body.message || '').trim().slice(0, 500);
  const rawUrl = String(body.url || '').trim();
  const safeUrl = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : rawUrl.startsWith('/')
      ? `${new URL(req.url).origin}${rawUrl}`
      : new URL(req.url).origin;

  if (!title || !message) {
    return Response.json({ ok: false, error: 'Titre et message requis.' }, { status: 400 });
  }

  const oneSignalAppId = (process.env.ONESIGNAL_APP_ID || body.appId || '').trim();
  const oneSignalRestKey = (process.env.ONESIGNAL_REST_API_KEY || '').trim();

  if (!oneSignalAppId || !oneSignalRestKey) {
    return Response.json(
      {
        ok: false,
        error:
          'Ajoutez ONESIGNAL_APP_ID et ONESIGNAL_REST_API_KEY dans Netlify → Environment variables (case Secret cochée) pour activer l’envoi réel.',
      },
      { status: 400 }
    );
  }

  const segmentMap: Record<string, string[]> = {
    all: ['Total Subscriptions'],
    vip: ['VIP', 'Active Subscriptions'],
    free: ['Total Subscriptions'],
  };

  try {
    const osRes = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Key ${oneSignalRestKey}`,
      },
      body: JSON.stringify({
        app_id: oneSignalAppId,
        target_channel: 'push',
        included_segments: segmentMap[body.segment || 'all'] || ['Total Subscriptions'],
        headings: { fr: title, en: title },
        contents: { fr: message, en: message },
        url: safeUrl,
      }),
    });

    const osData = (await osRes.json()) as { id?: string; recipients?: number; errors?: unknown };
    if (!osRes.ok) {
      return Response.json(
        { ok: false, error: `Erreur OneSignal: ${JSON.stringify(osData.errors || osData)}` },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      id: osData.id || null,
      recipients: typeof osData.recipients === 'number' ? osData.recipients : 0,
      errors: osData.errors || null,
    });
  } catch {
    return Response.json({ ok: false, error: 'Erreur réseau lors de l’appel OneSignal.' }, { status: 502 });
  }
};
