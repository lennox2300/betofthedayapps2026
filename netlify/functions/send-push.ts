const ADMIN_EMAIL = 'mfktim@gmail.com';

interface PushRequestBody {
  title?: string;
  message?: string;
  url?: string;
  segment?: 'all' | 'vip' | 'free';
  appId?: string;
  testSubscriptionId?: string;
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

  const envAppId = (process.env.ONESIGNAL_APP_ID || '').trim();
  const reqAppId = (body.appId || '').trim();
  const oneSignalAppId = envAppId || reqAppId;
  const oneSignalRestKey = (process.env.ONESIGNAL_REST_API_KEY || '').trim();
  const appIdMismatch = Boolean(envAppId && reqAppId && envAppId !== reqAppId);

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

  const testSubId = String(body.testSubscriptionId || '').trim();

  const callOneSignal = async (targetPayload: Record<string, unknown>) => {
    const osRes = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Key ${oneSignalRestKey}`,
      },
      body: JSON.stringify({
        app_id: oneSignalAppId,
        target_channel: 'push',
        headings: { fr: title, en: title },
        contents: { fr: message, en: message },
        url: safeUrl,
        ...targetPayload,
      }),
    });
    const osData = (await osRes.json().catch(() => ({}))) as {
      id?: string;
      recipients?: number;
      errors?: unknown;
    };
    return { ok: osRes.ok, data: osData };
  };

  try {
    // 1. Direct test to a specific browser/device subscription ID if requested
    if (testSubId) {
      const directRes = await callOneSignal({ include_subscription_ids: [testSubId] });
      if (!directRes.ok) {
        return Response.json(
          {
            ok: false,
            error: `Erreur OneSignal: ${JSON.stringify(directRes.data.errors || directRes.data)}`,
            appIdMismatch,
          },
          { status: 502 }
        );
      }
      return Response.json({
        ok: true,
        id: directRes.data.id || null,
        recipients: typeof directRes.data.recipients === 'number' ? directRes.data.recipients : 0,
        errors: directRes.data.errors || null,
        usedSegment: 'direct_device',
        appIdMismatch,
      });
    }

    // 2. Broadcast to ALL subscribers reliably across OneSignal segment naming conventions
    const candidateSegments = ['Total Subscriptions', 'Subscribed Users', 'Active Subscriptions'];
    let lastData: { id?: string; recipients?: number; errors?: unknown } = {};
    let lastErrorText = '';
    let usedSegment = candidateSegments[0];

    for (const seg of candidateSegments) {
      usedSegment = seg;
      const attempt = await callOneSignal({ included_segments: [seg] });
      if (!attempt.ok) {
        lastErrorText = JSON.stringify(attempt.data.errors || attempt.data);
        continue;
      }
      lastData = attempt.data;
      const count = typeof attempt.data.recipients === 'number' ? attempt.data.recipients : 0;
      if (count > 0) {
        return Response.json({
          ok: true,
          id: attempt.data.id || null,
          recipients: count,
          errors: attempt.data.errors || null,
          usedSegment: seg,
          appIdMismatch,
        });
      }
    }

    if (lastErrorText && Object.keys(lastData).length === 0) {
      return Response.json(
        { ok: false, error: `Erreur OneSignal: ${lastErrorText}`, appIdMismatch },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      id: lastData.id || null,
      recipients: typeof lastData.recipients === 'number' ? lastData.recipients : 0,
      errors: lastData.errors || null,
      usedSegment,
      appIdMismatch,
    });
  } catch {
    return Response.json({ ok: false, error: 'Erreur réseau lors de l’appel OneSignal.' }, { status: 502 });
  }
};
