const DEFAULT_NAME = 'BET OF THE DAY';
const DEFAULT_DESCRIPTION =
  "Pronostics sportifs quotidiens Foot, Basket, Tennis et US, analyses d'experts et suivi de bankroll transparent.";

function toShortName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) return 'BetOfTheDay';
  if (clean.length <= 12) return clean;
  if (/^bet\s*of\s*the\s*day$/i.test(clean)) return 'BetOfTheDay';
  return clean.slice(0, 12).trim();
}

function decodeDataUrl(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  try {
    const bin = atob(match[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return { mime: match[1], bytes };
  } catch {
    return null;
  }
}

export default async (req: Request): Promise<Response> => {
  const reqUrl = new URL(req.url);
  const origin = reqUrl.origin;
  const requestedIcon = reqUrl.searchParams.get('icon');
  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://ionezxlqdjhviugozwme.supabase.co').replace(/\/+$/, '');
  const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

  let siteName = DEFAULT_NAME;
  let customIcon512 = '';
  let customIcon192 = '';
  let rawIcon512 = '';
  let rawIcon192 = '';

  if (supabaseAnonKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/logo_catalog?select=catalog&id=eq.site_config&limit=1`,
        {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ catalog?: Array<Record<string, any>> }>;
        const cfg = rows?.[0]?.catalog?.[0];
        if (cfg && typeof cfg === 'object') {
          if (typeof cfg.siteName === 'string' && cfg.siteName.trim()) {
            siteName = cfg.siteName.trim();
          }
          if (typeof cfg.mobileAppIconUrl === 'string' && cfg.mobileAppIconUrl.trim()) {
            rawIcon512 = cfg.mobileAppIconUrl.trim();
          }
          if (typeof cfg.mobileAppIcon192Url === 'string' && cfg.mobileAppIcon192Url.trim()) {
            rawIcon192 = cfg.mobileAppIcon192Url.trim();
          }
        }
      }
    } catch {
      // Fallback to default static icons
    }
  }

  if (requestedIcon === '512' || requestedIcon === '192') {
    const candidate = requestedIcon === '192' ? (rawIcon192 || rawIcon512) : (rawIcon512 || rawIcon192);
    if (candidate.startsWith('data:')) {
      const decoded = decodeDataUrl(candidate);
      if (decoded) {
        return new Response(decoded.bytes, {
          status: 200,
          headers: {
            'Content-Type': decoded.mime,
            'Cache-Control': 'no-cache, no-store, must-revalidate',
          },
        });
      }
    }
    if (/^https?:\/\//i.test(candidate)) {
      return Response.redirect(candidate, 302);
    }
    return Response.redirect(
      `${origin}/${requestedIcon === '192' ? 'pwa-192x192.png' : 'pwa-512x512.png'}`,
      302
    );
  }

  if (/^https?:\/\//i.test(rawIcon512)) {
    customIcon512 = rawIcon512;
  } else if (rawIcon512.startsWith('data:image/')) {
    customIcon512 = `${origin}/.netlify/functions/manifest?icon=512`;
  }

  if (/^https?:\/\//i.test(rawIcon192)) {
    customIcon192 = rawIcon192;
  } else if (rawIcon192.startsWith('data:image/')) {
    customIcon192 = `${origin}/.netlify/functions/manifest?icon=192`;
  }

  const icon192 = customIcon192 || customIcon512 || `${origin}/pwa-192x192.png`;
  const icon512 = customIcon512 || `${origin}/pwa-512x512.png`;
  const iconMaskable = customIcon512 || `${origin}/pwa-maskable-512x512.png`;

  const manifest = {
    id: '/',
    name: siteName,
    short_name: toShortName(siteName),
    description: DEFAULT_DESCRIPTION,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#09090b',
    theme_color: '#09090b',
    lang: 'fr',
    icons: [
      {
        src: icon192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: icon512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: iconMaskable,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
};
