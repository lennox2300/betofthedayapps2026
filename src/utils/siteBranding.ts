import { useEffect, useState } from 'react';
import { resolveSeoRouteFromPath, updateRouteSeoMeta } from './seo';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { LOGO_CATALOG_TABLE, LOGOS_BUCKET } from './logoUtils';

export type FooterPageKey = 'faqs' | 'conf' | 'cgu' | 'mentions' | 'about' | 'contact';

export type SiteBadgeKey =
  | 'headerLogo'
  | 'vipMenu'
  | 'usSportMenu'
  | 'ticketVipTab'
  | 'vipFormTicket'
  | 'ticketVipSealSolid'
  | 'ticketVipSealContour'
  | 'accessClubCta';

export type SocialKey =
  | 'telegram'
  | 'whatsapp'
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'twitter'
  | 'youtube';

export const SOCIAL_ICON_PATHS: Record<SocialKey, string> = {
  telegram: '/assets/aistudio/telegram_4c13c70d.svg',
  whatsapp: '/assets/aistudio/whatsapp_92dbd961.png',
  instagram: '/assets/aistudio/instagram_e2e9b21f.png',
  tiktok: '/assets/aistudio/tic-tac_72ca04e2.png',
  facebook: '/assets/aistudio/facebook_dcf80880.svg',
  twitter: '/assets/aistudio/reseaux-sociaux_1fe924a0.png',
  youtube: '/assets/aistudio/youtube__1__8593ddf2.png',
};

export interface SocialLinkEntry {
  label: string;
  url: string;
}

export interface SiteBrandingConfig {
  siteName: string;
  faviconUrl: string;
  googleAppLogoUrl: string;
  mobileAppIconUrl: string;
  mobileAppIcon192Url: string;
  mobileSplashUrl: string;
  badges: Record<SiteBadgeKey, string>;
  socials: Record<SocialKey, SocialLinkEntry>;
  texts: {
    lockedNewsTicketText: string;
    lockedNewsArticleText: string;
    lockedPickText: string;
    loginTitle: string;
    loginSubtitle: string;
    loginSubmitLabel: string;
    registerTitle: string;
    registerSubtitle: string;
    registerInfoTitle: string;
    registerInfoBody: string;
    registerSubmitLabel: string;
    registerLegalNote: string;
    superBankerIdleBadge: string;
    superBankerIdleHeading: string;
    superBankerIdleDescription: string;
    superBankerLiveSubtitle: string;
    superBankerLockedTitle: string;
    superBankerLockedBody: string;
    footerIntroTitle: string;
    footerIntroBody: string;
    footerWarningText: string;
  };
  pages: Record<FooterPageKey, { title: string; content: string }>;
}

const SITE_CONFIG_STORAGE_KEY = 'betofday_site_config';
const SITE_CONFIG_SUPABASE_ROW_ID = 'site_config';
export const SITE_CONFIG_UPDATED_EVENT = 'betofday:site-config-updated';

export const DEFAULT_BADGE_URLS: Record<SiteBadgeKey, string> = {
  headerLogo: '/assets/aistudio/Bet-Of-The-Day-320x48_1__95c99d04.svg',
  vipMenu: '/assets/aistudio/Vip2-144x48_copie_3_8fef6e02.svg',
  usSportMenu: '/assets/aistudio/Us-Sport_effb61fc.svg',
  ticketVipTab: '/assets/aistudio/ticket-vip-oneline-320x48_a77f58cc.svg',
  vipFormTicket: '/assets/aistudio/prono-vip-naturel-320x48_5c3054ca.svg',
  ticketVipSealSolid: '/assets/aistudio/Badge-Solide-480x480_aaea7831.svg',
  ticketVipSealContour: '/assets/aistudio/Badge-Contour-480x480_e4359bf4.svg',
  accessClubCta: '/assets/aistudio/acceder-au-club-360x48_1f9faa56.svg',
};

export const BADGE_SLOT_META: Array<{
  key: SiteBadgeKey;
  title: string;
  hint: string;
  dimensions: string;
}> = [
  {
    key: 'headerLogo',
    title: 'Logo en-tête du site (Bet of the Day)',
    hint: 'Affiché tout en haut à gauche dans la barre de navigation (Mobile, Tablette, PC).',
    dimensions: '320 × 48 px · SVG ou PNG transparent',
  },
  {
    key: 'vipMenu',
    title: 'Logo VIP à l’intérieur du menu (Stats, Actualités, Cartes)',
    hint: 'Utilisé dans la barre de menu VIP, les filtres Accueil / Historique / Stats et le badge VIP des cartes.',
    dimensions: '144 × 48 px · SVG ou PNG transparent',
  },
  {
    key: 'usSportMenu',
    title: 'Logo US à l’intérieur du menu (Sport US / Multisport)',
    hint: 'Affiché dans le menu VIP après Tennis (US), dans Stats, Historique, Super Banker et les fiches Multisport.',
    dimensions: '64 × 64 px · SVG ou PNG transparent',
  },
  {
    key: 'vipFormTicket',
    title: 'Logo VIP sur les tickets générés par le formulaire',
    hint: 'Affiché sur les pronostics VIP verrouillés générés depuis le formulaire Admin.',
    dimensions: '320 × 48 px · SVG ou PNG transparent',
  },
  {
    key: 'ticketVipTab',
    title: 'Logo bouton Ticket VIP (ex-Banker)',
    hint: 'Affiché en emplacement fixe après US sur Accueil/Historique (PC & Tablette) et dans Stats pour ouvrir le Ticket VIP.',
    dimensions: '320 × 48 px · SVG ou PNG transparent',
  },
  {
    key: 'ticketVipSealSolid',
    title: 'Sceau clignotant Ticket VIP — Plein (Solide)',
    hint: 'Médaillon animé après le titre du site lorsqu’un Ticket VIP est en ligne (s’arrête au coup d’envoi).',
    dimensions: '480 × 480 px · SVG ou PNG transparent',
  },
  {
    key: 'ticketVipSealContour',
    title: 'Sceau clignotant Ticket VIP — Contour',
    hint: 'Deuxième couche (contour or) qui alterne avec le médaillon plein.',
    dimensions: '480 × 480 px · SVG ou PNG transparent',
  },
  {
    key: 'accessClubCta',
    title: 'Bouton « Accéder au club »',
    hint: 'Bouton jaune affiché sur les analyses et tickets VIP verrouillés dans Actualités.',
    dimensions: '360 × 48 px · SVG ou PNG transparent',
  },
];

export const DEFAULT_SITE_CONFIG: SiteBrandingConfig = {
  siteName: 'BET OF THE DAY',
  faviconUrl: '',
  googleAppLogoUrl: '',
  mobileAppIconUrl: '',
  mobileAppIcon192Url: '',
  mobileSplashUrl: '',
  badges: { ...DEFAULT_BADGE_URLS },
  socials: {
    telegram: { label: 'Telegram', url: '' },
    whatsapp: { label: 'WhatsApp', url: '' },
    instagram: { label: 'Instagram', url: '' },
    tiktok: { label: 'TikTok', url: '' },
    facebook: { label: 'Facebook', url: '' },
    twitter: { label: 'Twitter / X', url: '' },
    youtube: { label: 'YouTube', url: '' },
  },
  texts: {
    lockedNewsTicketText: 'Ticket VIP réservé aux membres',
    lockedNewsArticleText: 'Réservé aux membres VIP',
    lockedPickText: 'Pronostic VIP verrouillé',
    loginTitle: 'CONNEXION VIP',
    loginSubtitle: 'Connectez-vous pour accéder à vos pronostics et analyses VIP.',
    loginSubmitLabel: "S'authentifier",
    registerTitle: 'REJOINDRE GRATUITEMENT',
    registerSubtitle: "L'administrateur validera immédiatement votre accès VIP.",
    registerInfoTitle: '⚠️ INFORMATION COMPTE VIP :',
    registerInfoBody:
      "Il faut obligatoirement s'inscrire avec un email valide pour que l'admin prenne contact avec vous afin de vous rajouter gratuitement en VIP !",
    registerSubmitLabel: 'Créer mon compte Gratuit',
    registerLegalNote:
      "En vous inscrivant, vous confirmez être majeur (18+) et acceptez d'être recontacté pour d'éventuels renouvellements de période VIP.",
    superBankerIdleBadge: 'Super Banker · En attente',
    superBankerIdleHeading: 'Analyse en cours',
    superBankerIdleDescription:
      "Le Super Banker est une alerte sporadique déclenchée uniquement lorsqu’une vraie opportunité de dernière minute se présente (30 min à 1 h avant le coup d’envoi : compo officielle, absence clé ou chute anormale de cote). Dès qu’un vrai ticket est joué et capturé par notre équipe, le bouton Ticket VIP se met à clignoter et la capture remplace cet écran instantanément.",
    superBankerLiveSubtitle: '',
    superBankerLockedTitle: 'Super Banker réservé au VIP',
    superBankerLockedBody:
      'Un ticket dernière minute vient d’être posté. Débloquez l’accès VIP pour afficher la capture complète.',
    footerIntroTitle: 'Pronostics sportifs gratuits et VIP',
    footerIntroBody:
      "Suivez nos pronostics sportifs en temps réel avec un historique transparent et vérifiable. Football, tennis, basketball, sports US : chaque pari est suivi de A à Z avec mise, cote et résultat. Rejoignez l'espace VIP pour accéder aux analyses complètes et tickets combinés.",
    footerWarningText:
      "ATTENTION DANGER D'ADDICTION :\nLes paris sportifs comportent des risques financiers. Ne pariez que l'argent que vous pouvez vous permettre de perdre. Interdit aux mineurs de moins de 18 ans. Les jeux d’argent et de hasard peuvent être dangereux : pertes d’argent, conflits familiaux, addiction… Retrouvez nos conseils sur joueurs-info-service.fr ou au 09 74 75 13 13. Ce site ne constitue pas un conseil financier.",
  },
  pages: {
    faqs: {
      title: 'FAQs — Foire aux questions',
      content: `1. Comment fonctionne Bet of the Day ?
Nous publions chaque jour nos pronostics publics et nos analyses VIP détaillées sur le football, le basketball, le tennis et les sports US, avec un suivi transparent de la bankroll.

2. L'inscription est-elle gratuite ?
Oui, la création d'un compte membre est gratuite. L'accès à l'espace VIP peut être activé par l'administrateur ou lors des journées Portes Ouvertes VIP.

3. Comment est calculé le bilan (W / L) ?
Chaque ticket publié indique la mise en euros et la cote exacte. Tous les résultats gagnants, perdants ou remboursés sont archivés dans la page Historique et Statistiques.`,
    },
    conf: {
      title: 'Politique de Confidentialité',
      content: `1. Données Collectées
Lors de l'inscription ou de la connexion (classique ou via Google), nous collectons uniquement votre prénom, votre nom, votre adresse e-mail et vos préférences de compte.

2. Utilisation et Partage des Données
Vos données servent exclusivement à gérer votre accès à l'application Bet of the Day, votre statut VIP et, si vous l'acceptez, les alertes de nouveaux pronostics. Nous ne revendons ni ne partageons aucune donnée personnelle à des tiers publicitaires.

3. Durée de Conservation
Les comptes inactifs sont conservés pendant une durée maximale de 3 ans, puis supprimés sur simple demande.

4. Vos Droits (RGPD)
Conformément au RGPD, vous disposez d'un droit d'accès, de rectification et de suppression de vos données en écrivant à : mfktim@gmail.com.`,
    },
    cgu: {
      title: "Conditions Générales d'Utilisation (CGU)",
      content: `1. Objet et acceptation des CGU
Les présentes Conditions Générales d'Utilisation (CGU) définissent les règles d'accès et d'utilisation de la plateforme Bet of the Day. Toute navigation ou inscription implique l'acceptation pleine et entière des présentes conditions.

2. Description des Services
Bet of the Day propose des analyses sportives, des statistiques et des pronostics à titre purement informatif. Nous ne sommes pas un opérateur de jeux d'argent ou de paris sportifs au sens de l'ANJ.

3. Obligations de l'Utilisateur
L'utilisateur déclare être majeur (18 ans révolus) et s'engage à ne pas rediffuser publiquement les analyses réservées aux membres VIP.

4. Responsabilité
Les paris sportifs comportent des risques financiers. L'utilisateur reste seul responsable de ses choix de jeu et de sa gestion de capital.`,
    },
    mentions: {
      title: 'Mentions Légales',
      content: `1. Éditeur du Site
Le site Bet of the Day (https://betoftheday.netlify.app) est édité par Bet of the Day / Administration : mfktim@gmail.com.

2. Hébergement
L'application web est hébergée sur Netlify (Netlify, Inc., San Francisco, États-Unis) et les données techniques associées sur Supabase (infrastructure cloud sécurisée).

3. Propriété Intellectuelle
L'ensemble des contenus, visuels, analyses, logos et éléments graphiques présents sur le site sont protégés. Toute reproduction sans autorisation préalable est interdite.`,
    },
    about: {
      title: 'À propos de Bet of the Day',
      content: `Bet of the Day est une plateforme dédiée à l'analyse sportive rigoureuse et au suivi transparent des performances.

Notre priorité : proposer une lecture claire des cotes, une gestion stricte des mises et un historique vérifiable jour après jour pour tous les passionnés de sport.`,
    },
    contact: {
      title: 'Contact',
      content: `Vous avez une question sur votre accès VIP, un partenariat ou vos données personnelles ?

Écrivez-nous directement par e-mail à : mfktim@gmail.com

Nous répondons généralement sous 24 heures.`,
    },
  },
};

const LEGACY_FOOTER_WARNING_TEXT =
  "Les jeux d'argent et de hasard sont interdits aux mineurs. Jouez de manière responsable. Ne misez que des sommes que vous pouvez vous permettre de perdre.";

function mergeSiteConfig(raw: any): SiteBrandingConfig {
  const safe = raw && typeof raw === 'object' ? raw : {};
  const mergedTexts = {
    ...DEFAULT_SITE_CONFIG.texts,
    ...(safe.texts && typeof safe.texts === 'object' ? safe.texts : {}),
  };
  const currentWarning = typeof mergedTexts.footerWarningText === 'string' ? mergedTexts.footerWarningText.trim() : '';
  if (!currentWarning || currentWarning === LEGACY_FOOTER_WARNING_TEXT) {
    mergedTexts.footerWarningText = DEFAULT_SITE_CONFIG.texts.footerWarningText;
  }

  return {
    siteName: typeof safe.siteName === 'string' && safe.siteName.trim() ? safe.siteName : DEFAULT_SITE_CONFIG.siteName,
    faviconUrl: typeof safe.faviconUrl === 'string' ? safe.faviconUrl : DEFAULT_SITE_CONFIG.faviconUrl,
    googleAppLogoUrl:
      typeof safe.googleAppLogoUrl === 'string' ? safe.googleAppLogoUrl : DEFAULT_SITE_CONFIG.googleAppLogoUrl,
    mobileAppIconUrl:
      typeof safe.mobileAppIconUrl === 'string' ? safe.mobileAppIconUrl : DEFAULT_SITE_CONFIG.mobileAppIconUrl,
    mobileAppIcon192Url:
      typeof safe.mobileAppIcon192Url === 'string'
        ? safe.mobileAppIcon192Url
        : DEFAULT_SITE_CONFIG.mobileAppIcon192Url,
    mobileSplashUrl:
      typeof safe.mobileSplashUrl === 'string' ? safe.mobileSplashUrl : DEFAULT_SITE_CONFIG.mobileSplashUrl,
    badges: {
      ...DEFAULT_SITE_CONFIG.badges,
      ...(safe.badges && typeof safe.badges === 'object' ? safe.badges : {}),
    },
    socials: {
      telegram: { ...DEFAULT_SITE_CONFIG.socials.telegram, ...(safe.socials?.telegram || {}) },
      whatsapp: { ...DEFAULT_SITE_CONFIG.socials.whatsapp, ...(safe.socials?.whatsapp || {}) },
      instagram: { ...DEFAULT_SITE_CONFIG.socials.instagram, ...(safe.socials?.instagram || {}) },
      tiktok: { ...DEFAULT_SITE_CONFIG.socials.tiktok, ...(safe.socials?.tiktok || {}) },
      facebook: { ...DEFAULT_SITE_CONFIG.socials.facebook, ...(safe.socials?.facebook || {}) },
      twitter: { ...DEFAULT_SITE_CONFIG.socials.twitter, ...(safe.socials?.twitter || {}) },
      youtube: { ...DEFAULT_SITE_CONFIG.socials.youtube, ...(safe.socials?.youtube || {}) },
    },
    texts: mergedTexts,
    pages: {
      faqs: { ...DEFAULT_SITE_CONFIG.pages.faqs, ...(safe.pages?.faqs || {}) },
      conf: { ...DEFAULT_SITE_CONFIG.pages.conf, ...(safe.pages?.conf || {}) },
      cgu: { ...DEFAULT_SITE_CONFIG.pages.cgu, ...(safe.pages?.cgu || {}) },
      mentions: { ...DEFAULT_SITE_CONFIG.pages.mentions, ...(safe.pages?.mentions || {}) },
      about: { ...DEFAULT_SITE_CONFIG.pages.about, ...(safe.pages?.about || {}) },
      contact: { ...DEFAULT_SITE_CONFIG.pages.contact, ...(safe.pages?.contact || {}) },
    },
  };
}

export function getSiteConfig(): SiteBrandingConfig {
  try {
    if (typeof window === 'undefined') return DEFAULT_SITE_CONFIG;
    const raw = localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONFIG;
    return mergeSiteConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function applyDocumentBranding(config: SiteBrandingConfig) {
  if (typeof document === 'undefined') return;
  const cleanTitle = config.siteName.trim() || 'Bet of the day';
  const activeRoute =
    typeof window !== 'undefined' ? resolveSeoRouteFromPath(window.location.pathname) : 'home';
  updateRouteSeoMeta(activeRoute, cleanTitle);

  const effectiveFavicon = config.faviconUrl || config.mobileAppIcon192Url || config.mobileAppIconUrl;
  if (effectiveFavicon) {
    const iconLinks = Array.from(document.querySelectorAll("link[rel='icon']")) as HTMLLinkElement[];
    if (iconLinks.length === 0) {
      const iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.href = effectiveFavicon;
      document.head.appendChild(iconLink);
    } else {
      iconLinks.forEach((linkEl) => {
        linkEl.removeAttribute('type');
        linkEl.removeAttribute('sizes');
        linkEl.href = effectiveFavicon;
      });
    }
  }

  const effectiveAppleIcon = config.mobileAppIconUrl || config.faviconUrl;
  if (effectiveAppleIcon) {
    let appleLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
    if (!appleLink) {
      appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      document.head.appendChild(appleLink);
    }
    appleLink.href = effectiveAppleIcon;
  }

  const appleTitleMeta = document.querySelector("meta[name='apple-mobile-web-app-title']") as HTMLMetaElement | null;
  if (appleTitleMeta) {
    const shortTitle =
      cleanTitle.length <= 12
        ? cleanTitle
        : /^bet\s*of\s*the\s*day$/i.test(cleanTitle)
          ? 'BetOfTheDay'
          : cleanTitle.slice(0, 12).trim();
    appleTitleMeta.content = shortTitle;
  }
}

export function saveSiteConfigLocal(config: SiteBrandingConfig): SiteBrandingConfig {
  const merged = mergeSiteConfig(config);
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(merged));
      applyDocumentBranding(merged);
      window.dispatchEvent(new CustomEvent(SITE_CONFIG_UPDATED_EVENT));
    }
  } catch (e) {
    console.error('Error saving site config:', e);
  }
  return merged;
}

export async function syncSiteConfigToSupabase(
  configOverride?: SiteBrandingConfig
): Promise<{ ok: boolean; error?: string }> {
  const config = configOverride ?? getSiteConfig();
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Clé VITE_SUPABASE_ANON_KEY absente.' };
  }
  try {
    const { error } = await supabase
      .from(LOGO_CATALOG_TABLE)
      .upsert(
        {
          id: SITE_CONFIG_SUPABASE_ROW_ID,
          catalog: [config],
          standalone_teams: {},
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Erreur réseau Supabase.' };
  }
}

export async function syncSiteConfigFromSupabase(): Promise<{
  ok: boolean;
  config: SiteBrandingConfig;
  error?: string;
}> {
  const local = getSiteConfig();
  if (!isSupabaseConfigured()) {
    return { ok: false, config: local, error: 'Supabase non configuré.' };
  }
  try {
    const { data, error } = await supabase
      .from(LOGO_CATALOG_TABLE)
      .select('catalog')
      .eq('id', SITE_CONFIG_SUPABASE_ROW_ID)
      .maybeSingle();

    if (error) {
      return { ok: false, config: local, error: error.message };
    }

    if (Array.isArray(data?.catalog) && data.catalog.length > 0) {
      const merged = saveSiteConfigLocal(data.catalog[0]);
      return { ok: true, config: merged };
    }

    return { ok: true, config: local };
  } catch (err: any) {
    return { ok: false, config: local, error: err?.message || 'Erreur synchro Supabase.' };
  }
}

export async function saveAndSyncSiteConfig(
  config: SiteBrandingConfig
): Promise<{ ok: boolean; config: SiteBrandingConfig; error?: string }> {
  const saved = saveSiteConfigLocal(config);
  const syncRes = await syncSiteConfigToSupabase(saved);
  return {
    ok: syncRes.ok,
    config: saved,
    error: syncRes.error,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadBrandingAssetToSupabase(
  file: File,
  slotName: string
): Promise<{ url: string; storedIn: 'supabase' | 'local'; errorMessage?: string }> {
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const contentType =
    ext === 'svg'
      ? 'image/svg+xml'
      : file.type || (ext === 'webp' ? 'image/webp' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png');

  if (isSupabaseConfigured()) {
    try {
      const cleanSlot = slotName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const objectPath = `branding/${cleanSlot}-${uniqueSuffix}.${ext}`;

      const { error } = await supabase.storage.from(LOGOS_BUCKET).upload(objectPath, file, {
        cacheControl: '31536000',
        contentType,
        upsert: false,
      });

      if (!error) {
        const { data } = supabase.storage.from(LOGOS_BUCKET).getPublicUrl(objectPath);
        if (data?.publicUrl) {
          return { url: data.publicUrl, storedIn: 'supabase' };
        }
      }

      const fallbackUrl = await readFileAsDataUrl(file);
      return {
        url: fallbackUrl,
        storedIn: 'local',
        errorMessage: error?.message || 'Bucket Supabase « logos » inaccessible.',
      };
    } catch (err: any) {
      const fallbackUrl = await readFileAsDataUrl(file);
      return {
        url: fallbackUrl,
        storedIn: 'local',
        errorMessage: err?.message || 'Erreur lors de l’envoi sur Supabase Storage.',
      };
    }
  }

  const fallbackUrl = await readFileAsDataUrl(file);
  return {
    url: fallbackUrl,
    storedIn: 'local',
    errorMessage: 'Clé VITE_SUPABASE_ANON_KEY absente — sauvegardé localement.',
  };
}

export async function renderCrispSquarePngFile(
  file: File,
  targetSize: number,
  backgroundColor = '#09090b'
): Promise<File> {
  if (typeof document === 'undefined') return file;
  const dataUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, targetSize, targetSize);

      const pad = Math.round(targetSize * 0.06);
      const maxBox = targetSize - pad * 2;
      const ratio = Math.min(maxBox / Math.max(1, img.width), maxBox / Math.max(1, img.height));
      const drawW = Math.round(img.width * ratio);
      const drawH = Math.round(img.height * ratio);
      const drawX = Math.round((targetSize - drawW) / 2);
      const drawY = Math.round((targetSize - drawH) / 2);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], `app-icon-${targetSize}.png`, { type: 'image/png' }));
        },
        'image/png',
        1
      );
    };
    img.onerror = () => resolve(file);
    img.src = dataUrl;
  });
}

export function useSiteConfig(): SiteBrandingConfig {
  const [config, setConfig] = useState<SiteBrandingConfig>(() => getSiteConfig());

  useEffect(() => {
    const sync = () => setConfig(getSiteConfig());
    window.addEventListener(SITE_CONFIG_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SITE_CONFIG_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return config;
}

export const FOOTER_PAGE_PATHS: Record<FooterPageKey, string> = {
  faqs: '/faqs',
  conf: '/confidentialite',
  cgu: '/cgu',
  mentions: '/mentions-legales',
  about: '/a-propos',
  contact: '/contact',
};

export function resolveFooterPageFromPath(pathname: string): FooterPageKey | null {
  const clean = (pathname || '').toLowerCase().replace(/\/+$/, '');
  if (clean === '/faqs' || clean === '/faq') return 'faqs';
  if (clean === '/confidentialite' || clean === '/privacy' || clean === '/privacy-policy') return 'conf';
  if (clean === '/cgu' || clean === '/terms' || clean === '/terms-of-use') return 'cgu';
  if (clean === '/mentions' || clean === '/mentions-legales') return 'mentions';
  if (clean === '/a-propos' || clean === '/about' || clean === '/about-us') return 'about';
  if (clean === '/contact' || clean === '/contact-us') return 'contact';
  return null;
}
