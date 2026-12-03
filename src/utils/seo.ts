import type { FooterPageKey } from './siteBranding';

export type MainTabKey = 'home' | 'news' | 'tipsters' | 'history' | 'banker';
export type SeoRouteKey = MainTabKey | FooterPageKey;

export const MAIN_TAB_PATHS: Record<MainTabKey, string> = {
  home: '/',
  news: '/actualites',
  tipsters: '/stats',
  history: '/historique',
  banker: '/super-banker',
};

export function resolveMainTabFromPath(pathname: string): MainTabKey | null {
  const clean = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/pronostics') return 'home';
  if (clean === '/actualites' || clean === '/news') return 'news';
  if (clean === '/stats' || clean === '/statistiques' || clean === '/tipsters') return 'tipsters';
  if (clean === '/historique' || clean === '/history') return 'history';
  if (clean === '/super-banker' || clean === '/ticket-vip' || clean === '/banker') return 'banker';
  return null;
}

export function resolveSeoRouteFromPath(pathname: string): SeoRouteKey {
  const clean = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/faqs' || clean === '/faq') return 'faqs';
  if (clean === '/confidentialite' || clean === '/privacy' || clean === '/privacy-policy') return 'conf';
  if (clean === '/cgu' || clean === '/terms' || clean === '/terms-of-use') return 'cgu';
  if (clean === '/mentions' || clean === '/mentions-legales') return 'mentions';
  if (clean === '/a-propos' || clean === '/about' || clean === '/about-us') return 'about';
  if (clean === '/contact' || clean === '/contact-us') return 'contact';
  return resolveMainTabFromPath(clean) || 'home';
}

const ROUTE_PATHS: Record<SeoRouteKey, string> = {
  ...MAIN_TAB_PATHS,
  faqs: '/faqs',
  conf: '/confidentialite',
  cgu: '/cgu',
  mentions: '/mentions-legales',
  about: '/a-propos',
  contact: '/contact',
};

function getRouteMetaContent(routeKey: SeoRouteKey, siteName: string): { title: string; description: string } {
  const brand = (siteName || '').trim() || 'Bet of the day';

  switch (routeKey) {
    case 'news':
      return {
        title: `Actualités & Analyses Matchs — ${brand}`,
        description: `Retrouvez toutes les actualités sportives, analyses détaillées d'avant-match, absences et infos exclusives publiées sur ${brand}.`,
      };
    case 'tipsters':
      return {
        title: `Statistiques & ROI Tipsters — ${brand}`,
        description: `Consultez les performances vérifiées, taux de réussite, ROI et profit détaillé par sport de nos tipsters sur ${brand}.`,
      };
    case 'history':
      return {
        title: `Historique des Pronostics — ${brand}`,
        description: `Parcourez l'historique complet et vérifié de tous les pronostics Public et VIP par date, sport et résultat sur ${brand}.`,
      };
    case 'banker':
      return {
        title: `Ticket VIP & Super Banker — ${brand}`,
        description: `Découvrez le Ticket VIP Super Banker du jour, nos sélections exclusives haute confiance et l'historique des tickets sur ${brand}.`,
      };
    case 'faqs':
      return {
        title: `FAQ & Aide — ${brand}`,
        description: `Toutes les réponses à vos questions sur le fonctionnement des pronostics, l'abonnement VIP et la gestion de bankroll ${brand}.`,
      };
    case 'about':
      return {
        title: `À propos de ${brand} — Expertise Sportive`,
        description: `Découvrez l'équipe ${brand}, notre méthodologie d'analyse sportive et notre engagement pour une transparence totale des résultats.`,
      };
    case 'contact':
      return {
        title: `Contact & Support — ${brand}`,
        description: `Contactez l'équipe ${brand} pour toute question sur votre accès membre VIP, un pronostic ou un partenariat sportif.`,
      };
    case 'mentions':
      return {
        title: `Mentions Légales — ${brand}`,
        description: `Consultez les mentions légales officielles, les informations d'édition et d'hébergement de la plateforme sportive ${brand}.`,
      };
    case 'cgu':
      return {
        title: `Conditions Générales (CGU) — ${brand}`,
        description: `Lisez les conditions générales d'utilisation de ${brand}, les règles d'accès VIP et la politique de jeu responsable.`,
      };
    case 'conf':
      return {
        title: `Politique de Confidentialité — ${brand}`,
        description: `Consultez notre politique de confidentialité et la gestion sécurisée de vos données personnelles sur la plateforme ${brand}.`,
      };
    case 'home':
    default:
      return {
        title: `${brand} — Pronostics Sportifs & Analyses VIP`,
        description: `Pronostics sportifs quotidiens Foot, Basket, Tennis et US, analyses d'experts et suivi de bankroll transparent sur ${brand}.`,
      };
  }
}

function upsertMetaTag(attrName: 'name' | 'property', attrValue: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

export function updateRouteSeoMeta(routeKey: SeoRouteKey, siteName?: string) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const { title, description } = getRouteMetaContent(routeKey, siteName || 'Bet of the day');
  const routePath = ROUTE_PATHS[routeKey] || '/';
  const canonicalUrl = `${window.location.origin}${routePath}`;

  document.title = title;
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
  upsertCanonicalLink(canonicalUrl);
}

const OAUTH_HASH_KEYS = [
  'access_token=',
  'refresh_token=',
  'provider_token=',
  'expires_in=',
  'token_type=',
  'error_description=',
  'error=',
  'type=recovery',
  'type=signup',
  'type=magiclink',
];

export function hasOAuthHashParams(hash: string): boolean {
  const normalized = (hash || '').toLowerCase();
  if (!normalized || normalized === '#') return false;
  return OAUTH_HASH_KEYS.some((key) => normalized.includes(key));
}

export function cleanBareUrlHash() {
  if (typeof window === 'undefined') return;
  if (hasOAuthHashParams(window.location.hash)) return;
  if (window.location.href.includes('#') || window.location.hash !== '') {
    const cleanUrl = `${window.location.pathname || '/'}${window.location.search}`;
    window.history.replaceState(window.history.state, '', cleanUrl);
  }
}
