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

export default async (req: Request): Promise<Response> => {
  const origin = new URL(req.url).origin;
  const supabaseUrl = (process.env.VITE_SUPABASE_URL || 'https://ionezxlqdjhviugozwme.supabase.co').replace(/\/+$/, '');
  const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();

  let siteName = DEFAULT_NAME;
  let customIcon512 = '';
  let customIcon192 = '';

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
          if (typeof cfg.mobileAppIconUrl === 'string' && /^https?:\/\//i.test(cfg.mobileAppIconUrl.trim())) {
            customIcon512 = cfg.mobileAppIconUrl.trim();
          }
          if (typeof cfg.mobileAppIcon192Url === 'string' && /^https?:\/\//i.test(cfg.mobileAppIcon192Url.trim())) {
            customIcon192 = cfg.mobileAppIcon192Url.trim();
          }
        }
      }
    } catch {
      // Fallback to default static icons
    }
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
