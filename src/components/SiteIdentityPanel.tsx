import React, { useRef, useState } from 'react';
import {
  BADGE_SLOT_META,
  DEFAULT_BADGE_URLS,
  DEFAULT_SITE_CONFIG,
  FooterPageKey,
  SOCIAL_ICON_PATHS,
  SiteBadgeKey,
  SiteBrandingConfig,
  SocialKey,
  getSiteConfig,
  renderCrispSquarePngFile,
  saveAndSyncSiteConfig,
  uploadBrandingAssetToSupabase,
} from '../utils/siteBranding';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Upload,
  FileText,
  Lock,
} from 'lucide-react';

const SOCIAL_FIELDS: Array<{ key: SocialKey; name: string; placeholder: string }> = [
  { key: 'telegram', name: 'Telegram', placeholder: 'https://t.me/...' },
  { key: 'whatsapp', name: 'WhatsApp', placeholder: 'https://wa.me/...' },
  { key: 'instagram', name: 'Instagram', placeholder: 'https://instagram.com/...' },
  { key: 'tiktok', name: 'TikTok', placeholder: 'https://tiktok.com/@...' },
  { key: 'facebook', name: 'Facebook', placeholder: 'https://facebook.com/...' },
  { key: 'twitter', name: 'Twitter / X', placeholder: 'https://x.com/...' },
  { key: 'youtube', name: 'YouTube', placeholder: 'https://youtube.com/@...' },
];

const FOOTER_PAGE_TABS: Array<{ key: FooterPageKey; label: string; path: string }> = [
  { key: 'faqs', label: 'FAQs', path: '/faqs' },
  { key: 'conf', label: 'Confidentialité', path: '/confidentialite' },
  { key: 'cgu', label: 'CGU', path: '/cgu' },
  { key: 'mentions', label: 'Mentions Légales', path: '/mentions-legales' },
  { key: 'about', label: 'À propos', path: '/a-propos' },
  { key: 'contact', label: 'Contact', path: '/contact' },
];

interface SiteIdentityPanelProps {
  onOpenPage?: (page: FooterPageKey) => void;
}

export const SiteIdentityPanel: React.FC<SiteIdentityPanelProps> = ({ onOpenPage }) => {
  const [config, setConfig] = useState<SiteBrandingConfig>(() => getSiteConfig());
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const [activeTextTab, setActiveTextTab] = useState<'authVip' | 'superBanker' | 'locked'>('authVip');
  const [activePageTab, setActivePageTab] = useState<FooterPageKey>('faqs');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const faviconInputRef = useRef<HTMLInputElement | null>(null);
  const googleLogoInputRef = useRef<HTMLInputElement | null>(null);
  const mobileAppIconInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSplashInputRef = useRef<HTMLInputElement | null>(null);

  const basePublicOrigin =
    typeof window !== 'undefined' && window.location.hostname.includes('netlify.app')
      ? window.location.origin
      : 'https://betoftheday.netlify.app';

  const notify = (type: 'ok' | 'warn', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const persistConfig = async (nextConfig: SiteBrandingConfig, successText = 'Configuration enregistrée et synchronisée sur Supabase !') => {
    setSaving(true);
    const res = await saveAndSyncSiteConfig(nextConfig);
    setSaving(false);
    setConfig(res.config);
    if (res.ok) {
      notify('ok', successText);
    } else {
      notify('warn', `Sauvegardé en local uniquement (${res.error || 'Supabase non synchronisé'}).`);
    }
  };

  const handleUploadAsset = async (
    file: File | undefined,
    slotKey: string,
    applyUrl: (url: string) => SiteBrandingConfig
  ) => {
    if (!file) return;
    setUploadingSlot(slotKey);
    const res = await uploadBrandingAssetToSupabase(file, slotKey);
    setUploadingSlot(null);

    const updated = applyUrl(res.url);
    setConfig(updated);
    await persistConfig(
      updated,
      res.storedIn === 'supabase'
        ? 'Visuel envoyé sur Supabase Storage et activé !'
        : 'Visuel activé localement.'
    );
  };

  const handleResetBadge = async (key: SiteBadgeKey) => {
    const updated: SiteBrandingConfig = {
      ...config,
      badges: {
        ...config.badges,
        [key]: DEFAULT_BADGE_URLS[key],
      },
    };
    setConfig(updated);
    await persistConfig(updated, 'Visuel remis sur le SVG d’origine.');
  };

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      notify('warn', 'Copie bloquée — sélectionnez l’adresse manuellement.');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[19px] sm:text-[21px] font-extrabold text-white tracking-tight flex items-center gap-2">
            <Sparkles size={19} className="text-[#ffcc4d]" />
            <span>Identité, Badges SVG &amp; Textes du site</span>
          </h2>
          <p className="text-[12px] text-[#9aa7bd] mt-0.5">
            Modifiez le nom du site, tous les logos SVG, les réseaux sociaux, les textes VIP cachés et vos pages légales (synchronisés sur Supabase).
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => persistConfig(config)}
          className="shrink-0 min-h-[42px] px-4 rounded-xl bg-[#ffcc4d] hover:bg-[#ffd86a] text-[#0e0e11] text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm disabled:opacity-60"
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          <span>Tout sauvegarder</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`text-[12px] px-4 py-2.5 rounded-xl border font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          <Check size={15} className="shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* SECTION 0 : BRANDING DU SITE + GOOGLE AUTH */}
      <section className="bg-[#151518] border border-[#27272c] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-3">
          <div>
            <h3 className="text-[13px] font-extrabold text-[#ffcc4d] uppercase tracking-wider flex items-center gap-2">
              <Globe size={15} />
              <span>Section 0 — Branding du site &amp; Authentification Google</span>
            </h3>
            <p className="text-[11px] text-[#9aa7bd] mt-0.5">
              Nom du site, icône d’onglet (Favicon), logo carré Google Auth (120×120 px) et URLs publiques obligatoires.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => persistConfig(config)}
            className="px-3.5 py-2 rounded-lg bg-[#ffcc4d] hover:bg-[#ffd86a] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Save size={13} />
            <span>Sauvegarder</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Nom du site */}
          <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2">
            <label className="block text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
              Nom du site (onglet &amp; SEO)
            </label>
            <input
              type="text"
              value={config.siteName}
              onChange={(e) => setConfig({ ...config, siteName: e.target.value })}
              placeholder="BET OF THE DAY"
              className="w-full min-h-[40px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[13px] font-bold text-white focus:outline-none focus:border-[#ffcc4d]"
            />
            <p className="text-[11px] text-[#7c8ba3]">
              Met à jour automatiquement le titre de la page navigateur et les textes légaux.
            </p>
          </div>

          {/* Favicon */}
          <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2">
            <label className="block text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
              Favicon du site (onglet navigateur)
            </label>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#151518] border border-[#313137] flex items-center justify-center shrink-0 overflow-hidden">
                {config.faviconUrl ? (
                  <img src={config.faviconUrl} alt="Favicon" className="w-8 h-8 object-contain" />
                ) : (
                  <span className="text-emerald-400 text-lg">★</span>
                )}
              </div>
              <input
                ref={faviconInputRef}
                type="file"
                accept=".png,.svg,.ico,.jpg,.jpeg,image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleUploadAsset(file, 'favicon', (url) => ({
                    ...config,
                    faviconUrl: url,
                  }));
                }}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={uploadingSlot === 'favicon'}
                  onClick={() => faviconInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingSlot === 'favicon' ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                  <span>Choisir</span>
                </button>
                {config.faviconUrl && (
                  <button
                    type="button"
                    onClick={() => persistConfig({ ...config, faviconUrl: '' })}
                    className="p-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#27272c] text-[#9aa7bd] hover:text-white cursor-pointer"
                    title="Réinitialiser"
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-[#ffcc4d]/90">
              Format conseillé : carré <strong className="text-white">32×32 px</strong> ou <strong className="text-white">64×64 px</strong> (PNG/SVG transparent).
            </p>
          </div>

          {/* Logo carré Google OAuth */}
          <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2">
            <label className="block text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
              Logo carré Google Auth (stockage)
            </label>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#151518] border border-[#313137] flex items-center justify-center shrink-0 overflow-hidden">
                {config.googleAppLogoUrl ? (
                  <img src={config.googleAppLogoUrl} alt="Logo Google Auth" className="w-9 h-9 object-contain" />
                ) : (
                  <ImageIcon size={18} className="text-[#7c8ba3]" />
                )}
              </div>
              <input
                ref={googleLogoInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.bmp,image/png,image/jpeg,image/bmp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleUploadAsset(file, 'google-app-logo', (url) => ({
                    ...config,
                    googleAppLogoUrl: url,
                  }));
                }}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={uploadingSlot === 'google-app-logo'}
                  onClick={() => googleLogoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingSlot === 'google-app-logo' ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Upload size={13} />
                  )}
                  <span>Téléverser</span>
                </button>
              </div>
            </div>
            <p className="text-[11px] text-[#ffcc4d]/90">
              Google exige : carré <strong className="text-white">120 × 120 px</strong> · <strong className="text-white">PNG, JPG ou BMP</strong>.
            </p>
          </div>
        </div>

        {/* Application Mobile (Icône Android/iOS sans flou & Image de démarrage sur téléphone) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Icône App Mobile */}
          <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <label className="block text-[11px] font-bold text-[#ffcc4d] uppercase tracking-wider">
                Icône Application Mobile (Écran d’accueil Android / iPhone)
              </label>
              {config.mobileAppIconUrl && (
                <button
                  type="button"
                  onClick={() =>
                    persistConfig(
                      { ...config, mobileAppIconUrl: '', mobileAppIcon192Url: '' },
                      'Icône mobile remise par défaut.'
                    )
                  }
                  className="shrink-0 px-2 py-1 rounded bg-[#1d1d21] hover:bg-[#27272c] text-[10px] font-bold text-[#9aa7bd] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  title="Remettre l'icône par défaut"
                >
                  <RotateCcw size={11} />
                  <span>Défaut</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[#09090b] border border-[#313137] flex items-center justify-center shrink-0 overflow-hidden shadow-md">
                {config.mobileAppIconUrl ? (
                  <img
                    src={config.mobileAppIconUrl}
                    alt="Icône Application Mobile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon size={20} className="text-[#7c8ba3]" />
                )}
              </div>
              <input
                ref={mobileAppIconInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.svg,image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setUploadingSlot('mobile-app-icon');
                  try {
                    const [png512, png192] = await Promise.all([
                      renderCrispSquarePngFile(file, 512),
                      renderCrispSquarePngFile(file, 192),
                    ]);
                    const [res512, res192] = await Promise.all([
                      uploadBrandingAssetToSupabase(png512, 'mobile-app-icon-512'),
                      uploadBrandingAssetToSupabase(png192, 'mobile-app-icon-192'),
                    ]);
                    const updated: SiteBrandingConfig = {
                      ...config,
                      mobileAppIconUrl: res512.url,
                      mobileAppIcon192Url: res192.url,
                    };
                    setConfig(updated);
                    await persistConfig(
                      updated,
                      res512.storedIn === 'supabase'
                        ? 'Icône mobile (512×512 & 192×192 PNG) enregistrée ! Réinstallez l’app sur le téléphone pour la mettre à jour.'
                        : 'Icône mobile enregistrée localement.'
                    );
                  } finally {
                    setUploadingSlot(null);
                  }
                }}
                className="hidden"
              />
              <div className="space-y-1">
                <button
                  type="button"
                  disabled={uploadingSlot === 'mobile-app-icon'}
                  onClick={() => mobileAppIconInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingSlot === 'mobile-app-icon' ? (
                    <Loader2 size={13} className="animate-spin text-[#34d399]" />
                  ) : (
                    <Upload size={13} className="text-[#34d399]" />
                  )}
                  <span>{uploadingSlot === 'mobile-app-icon' ? 'Conversion PNG...' : 'Choisir un logo'}</span>
                </button>
                <p className="text-[10.5px] text-[#9aa7bd] leading-snug">
                  Converti automatiquement en <strong className="text-white">512×512</strong> et <strong className="text-white">192×192 PNG</strong> haute netteté (zéro flou).
                </p>
              </div>
            </div>
          </div>

          {/* Image / Logo de démarrage plein écran sur téléphone (Splash screen) */}
          <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <label className="block text-[11px] font-bold text-[#ffcc4d] uppercase tracking-wider">
                Logo / Écran de démarrage sur téléphone (Ouverture App)
              </label>
              {config.mobileSplashUrl && (
                <button
                  type="button"
                  onClick={() =>
                    persistConfig(
                      { ...config, mobileSplashUrl: '' },
                      'Écran de démarrage mobile désactivé.'
                    )
                  }
                  className="shrink-0 px-2 py-1 rounded bg-[#1d1d21] hover:bg-[#27272c] text-[10px] font-bold text-[#9aa7bd] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  title="Supprimer l'écran de démarrage"
                >
                  <RotateCcw size={11} />
                  <span>Supprimer</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-16 rounded-xl bg-[#09090b] border border-[#313137] flex items-center justify-center shrink-0 overflow-hidden shadow-md">
                {config.mobileSplashUrl ? (
                  <img
                    src={config.mobileSplashUrl}
                    alt="Logo démarrage téléphone"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon size={16} className="text-[#7c8ba3]" />
                )}
              </div>
              <input
                ref={mobileSplashInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleUploadAsset(file, 'mobile-splash', (url) => ({
                    ...config,
                    mobileSplashUrl: url,
                  }));
                }}
                className="hidden"
              />
              <div className="space-y-1">
                <button
                  type="button"
                  disabled={uploadingSlot === 'mobile-splash'}
                  onClick={() => mobileSplashInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingSlot === 'mobile-splash' ? (
                    <Loader2 size={13} className="animate-spin text-[#34d399]" />
                  ) : (
                    <Upload size={13} className="text-[#34d399]" />
                  )}
                  <span>{uploadingSlot === 'mobile-splash' ? 'Envoi...' : 'Choisir image téléphone'}</span>
                </button>
                <p className="text-[10.5px] text-[#9aa7bd] leading-snug">
                  Format taille téléphone conseillé : <strong className="text-white">1080 × 1920 px</strong> (9:16, PNG/JPG/WebP) affiché au lancement sur mobile.
                </p>
              </div>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[#9aa7bd] leading-snug">
          Astuce téléphone : après avoir changé l’icône d’application, désinstallez puis réinstallez le raccourci depuis Chrome pour remplacer l’icône mémorisée par Android.
        </p>

        {/* Liens directs Google Auth à copier */}
        <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
            Adresses publiques prêtes à coller dans Google Cloud (Authentification Google)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {[
              {
                key: 'privacy-url',
                label: 'Règles de confidentialité publiques :',
                url: `${basePublicOrigin}/confidentialite`,
              },
              {
                key: 'terms-url',
                label: "Conditions d'utilisation publiques :",
                url: `${basePublicOrigin}/cgu`,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2 bg-[#151518] border border-[#27272c] rounded-lg px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#9aa7bd]">{item.label}</span>
                  <span className="block text-[12px] font-mono font-bold text-white truncate">
                    {item.url}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(item.key, item.url)}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === item.key ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  <span>{copiedKey === item.key ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 1 : BIBLIOTHÈQUE DES BADGES & BOUTONS SVG */}
      <section className="bg-[#151518] border border-[#27272c] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="border-b border-[#27272c] pb-3">
          <h3 className="text-[13px] font-extrabold text-[#ffcc4d] uppercase tracking-wider flex items-center gap-2">
            <ImageIcon size={15} />
            <span>Section 1 — Logos &amp; Badges SVG du site</span>
          </h3>
          <p className="text-[11px] text-[#9aa7bd] mt-0.5">
            Retrouvez ici chaque badge visuel (en-tête Bet of the Day, menu VIP, Ticket VIP, tickets générés par le formulaire, sceaux animés) avec sa dimension exacte.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {BADGE_SLOT_META.map((slot) => {
            const currentUrl = config.badges[slot.key];
            const isDefault = currentUrl === DEFAULT_BADGE_URLS[slot.key];
            const isUploading = uploadingSlot === slot.key;

            return (
              <div
                key={slot.key}
                className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-[13px] font-extrabold text-white leading-snug">
                      {slot.title}
                    </h4>
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={() => handleResetBadge(slot.key)}
                        className="shrink-0 px-2 py-1 rounded bg-[#1d1d21] hover:bg-[#27272c] text-[10px] font-bold text-[#9aa7bd] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        title="Remettre le SVG par défaut"
                      >
                        <RotateCcw size={11} />
                        <span>Défaut</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#9aa7bd] leading-snug">{slot.hint}</p>
                </div>

                {/* Aperçu sombre + boutons */}
                <div className="flex items-center justify-between gap-3 bg-[#070709] border border-[#1d1d21] rounded-lg px-3 py-2.5">
                  <div className="h-10 flex items-center justify-center min-w-[70px] max-w-[180px] overflow-hidden">
                    <img
                      src={currentUrl}
                      alt={slot.title}
                      className="max-h-9 max-w-full object-contain"
                    />
                  </div>

                  <label className="shrink-0 px-3 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    {isUploading ? <Loader2 size={13} className="animate-spin text-[#34d399]" /> : <Upload size={13} className="text-[#34d399]" />}
                    <span>{isUploading ? 'Envoi...' : 'Choisir'}</span>
                    <input
                      type="file"
                      accept=".svg,.png,.webp,image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void handleUploadAsset(file, `badge-${slot.key}`, (url) => ({
                          ...config,
                          badges: {
                            ...config.badges,
                            [slot.key]: url,
                          },
                        }));
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <p className="text-[11px] text-[#ffcc4d]/90">
                  Dimensions recommandées : <strong className="text-white">{slot.dimensions}</strong>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2 : RÉSEAUX SOCIAUX */}
      <section className="bg-[#151518] border border-[#27272c] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-3">
          <div>
            <h3 className="text-[13px] font-extrabold text-[#ffcc4d] uppercase tracking-wider flex items-center gap-2">
              <Share2 size={15} />
              <span>Section 2 — Réseaux Sociaux</span>
            </h3>
            <p className="text-[11px] text-[#9aa7bd] mt-0.5">
              Renseignez les liens de vos réseaux sociaux. Un réseau ne s’affiche en bas du site que si son lien URL est rempli.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => persistConfig(config, 'Réseaux sociaux sauvegardés !')}
            className="px-3.5 py-2 rounded-lg bg-[#ffcc4d] hover:bg-[#ffd86a] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Save size={13} />
            <span>Sauvegarder</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SOCIAL_FIELDS.map((social) => {
            const entry = config.socials[social.key];
            return (
              <div
                key={social.key}
                className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 ${
                      social.key === 'twitter' ? 'bg-white p-[2px]' : ''
                    }`}
                  >
                    <img
                      src={SOCIAL_ICON_PATHS[social.key]}
                      alt={social.name}
                      className="w-5 h-5 object-contain"
                    />
                  </span>
                  <p className="text-[13px] font-extrabold text-white">{social.name}</p>
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[#7c8ba3] uppercase tracking-wider mb-1">
                      Nom affiché (optionnel)
                    </label>
                    <input
                      type="text"
                      value={entry.label}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          socials: {
                            ...config.socials,
                            [social.key]: { ...entry, label: e.target.value },
                          },
                        })
                      }
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#7c8ba3] uppercase tracking-wider mb-1">
                      Lien URL
                    </label>
                    <input
                      type="url"
                      value={entry.url}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          socials: {
                            ...config.socials,
                            [social.key]: { ...entry, url: e.target.value },
                          },
                        })
                      }
                      placeholder={social.placeholder}
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white placeholder-[#56647d] focus:outline-none focus:border-[#ffcc4d]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3 : TEXTES CACHÉS (CONNEXION, DEVENIR VIP, SUPER BANKER & VERROUILLAGES) */}
      <section className="bg-[#151518] border border-[#27272c] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-3">
          <div>
            <h3 className="text-[13px] font-extrabold text-[#ffcc4d] uppercase tracking-wider flex items-center gap-2">
              <Lock size={15} />
              <span>Section 3 — Textes cachés (Connexion, Devenir VIP &amp; Super Banker)</span>
            </h3>
            <p className="text-[11px] text-[#9aa7bd] mt-0.5">
              Modifiez les textes des fenêtres Connexion / Rejoindre Gratuitement, de la page Super Banker et des contenus verrouillés.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => persistConfig(config, 'Textes du site sauvegardés !')}
            className="px-3.5 py-2 rounded-lg bg-[#ffcc4d] hover:bg-[#ffd86a] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Save size={13} />
            <span>Sauvegarder</span>
          </button>
        </div>

        {/* Bloc directement visible : Super Banker en attente (« Analyse en cours ») */}
        <div className="bg-[#0e0e11] border border-[#fbbf24]/35 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold text-[#fbbf24] uppercase tracking-wider">
              Super Banker — Écran d’attente (« Analyse en cours » quand aucun ticket n’est posté)
            </p>
            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  texts: {
                    ...config.texts,
                    superBankerIdleBadge: DEFAULT_SITE_CONFIG.texts.superBankerIdleBadge,
                    superBankerIdleHeading: DEFAULT_SITE_CONFIG.texts.superBankerIdleHeading,
                    superBankerIdleDescription: DEFAULT_SITE_CONFIG.texts.superBankerIdleDescription,
                  },
                })
              }
              className="text-[11px] font-bold text-[#9aa7bd] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Texte par défaut</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-[#151518] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Mention au-dessus du titre (ex : Super Banker · En attente)
              </label>
              <input
                type="text"
                value={config.texts.superBankerIdleBadge}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    texts: { ...config.texts, superBankerIdleBadge: e.target.value },
                  })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[12px] font-bold text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>

            <div className="bg-[#151518] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Titre principal en attente (ex : Analyse en cours)
              </label>
              <input
                type="text"
                value={config.texts.superBankerIdleHeading}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    texts: { ...config.texts, superBankerIdleHeading: e.target.value },
                  })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[12px] font-bold text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>
          </div>

          <div className="bg-[#151518] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
            <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
              Texte d’attente du ticket Super Banker (« Le Super Banker est une alerte… »)
            </label>
            <textarea
              rows={4}
              value={config.texts.superBankerIdleDescription}
              onChange={(e) =>
                setConfig({
                  ...config,
                  texts: { ...config.texts, superBankerIdleDescription: e.target.value },
                })
              }
              className="w-full p-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[12px] text-white leading-relaxed focus:outline-none focus:border-[#ffcc4d]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#27272c] pb-2">
          {[
            { id: 'authVip' as const, label: 'Connexion & Devenir VIP (Rejoindre)' },
            { id: 'superBanker' as const, label: 'Super Banker verrouillé (VIP)' },
            { id: 'locked' as const, label: 'Contenus verrouillés (VIP)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTextTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition cursor-pointer ${
                activeTextTab === tab.id
                  ? 'bg-[#ffcc4d] text-[#0e0e11]'
                  : 'bg-[#0e0e11] text-[#9aa7bd] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTextTab === 'authVip' && (
          <div className="space-y-4">
            {/* Fenêtre Connexion */}
            <div className="bg-[#0e0e11]/70 border border-[#27272c] rounded-xl p-3.5 space-y-3">
              <p className="text-[11px] font-extrabold text-[#ffcc4d] uppercase tracking-wider">
                Fenêtre « Connexion »
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { key: 'loginTitle' as const, label: 'Titre fenêtre Connexion' },
                  { key: 'loginSubtitle' as const, label: 'Texte sous CONNEXION VIP' },
                  { key: 'loginSubmitLabel' as const, label: 'Texte bouton connexion' },
                ].map((field) => (
                  <div key={field.key} className="bg-[#0e0e11] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
                    <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={config.texts[field.key]}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          texts: { ...config.texts, [field.key]: e.target.value },
                        })
                      }
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Fenêtre Rejoindre Gratuitement / Devenir VIP */}
            <div className="bg-[#0e0e11]/70 border border-[#27272c] rounded-xl p-3.5 space-y-3">
              <p className="text-[11px] font-extrabold text-[#ffcc4d] uppercase tracking-wider">
                Fenêtre « Rejoindre Gratuitement » (Devenir VIP)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { key: 'registerTitle' as const, label: 'Titre (ex: REJOINDRE GRATUITEMENT)' },
                  { key: 'registerSubtitle' as const, label: 'Sous-titre sous le titre' },
                  { key: 'registerInfoTitle' as const, label: 'Titre encadré (⚠️ INFORMATION COMPTE VIP :)' },
                  { key: 'registerSubmitLabel' as const, label: 'Texte bouton validation inscription' },
                ].map((field) => (
                  <div key={field.key} className="bg-[#0e0e11] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
                    <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={config.texts[field.key]}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          texts: { ...config.texts, [field.key]: e.target.value },
                        })
                      }
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
                    />
                  </div>
                ))}

                <div className="md:col-span-2 bg-[#0e0e11] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
                  <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                    Texte encadré information VIP (email valide, ajout gratuit en VIP…)
                  </label>
                  <textarea
                    rows={2}
                    value={config.texts.registerInfoBody}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        texts: { ...config.texts, registerInfoBody: e.target.value },
                      })
                    }
                    className="w-full p-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
                  />
                </div>

                <div className="md:col-span-2 bg-[#0e0e11] border border-[#27272c] rounded-lg p-2.5 space-y-1.5">
                  <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                    Mention 18+ / Renouvellement en bas de la fenêtre
                  </label>
                  <textarea
                    rows={2}
                    value={config.texts.registerLegalNote}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        texts: { ...config.texts, registerLegalNote: e.target.value },
                      })
                    }
                    className="w-full p-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTextTab === 'superBanker' && (
          <div className="space-y-3">
            <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Titre quand le Super Banker est verrouillé (VIP)
              </label>
              <input
                type="text"
                value={config.texts.superBankerLockedTitle}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    texts: { ...config.texts, superBankerLockedTitle: e.target.value },
                  })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>

            <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Message verrouillage VIP sur la page Super Banker
              </label>
              <textarea
                rows={2}
                value={config.texts.superBankerLockedBody}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    texts: { ...config.texts, superBankerLockedBody: e.target.value },
                  })
                }
                className="w-full p-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>
          </div>
        )}

        {activeTextTab === 'locked' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Prono VIP verrouillé (Accueil / Historique)
              </label>
              <input
                type="text"
                value={config.texts.lockedPickText}
                onChange={(e) =>
                  setConfig({ ...config, texts: { ...config.texts, lockedPickText: e.target.value } })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>

            <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Ticket image verrouillé (Actualités)
              </label>
              <input
                type="text"
                value={config.texts.lockedNewsTicketText}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    texts: { ...config.texts, lockedNewsTicketText: e.target.value },
                  })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>

            <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3 space-y-1.5">
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider">
                Analyse / Info verrouillée (Actualités)
              </label>
              <input
                type="text"
                value={config.texts.lockedNewsArticleText}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    texts: { ...config.texts, lockedNewsArticleText: e.target.value },
                  })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#ffcc4d]"
              />
            </div>
          </div>
        )}
      </section>

      {/* SECTION 4 : BAS DE PAGE (PRÉSENTATION + PAGES LÉGALES ÉDITABLES) */}
      <section className="bg-[#151518] border border-[#27272c] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-3">
          <div>
            <h3 className="text-[13px] font-extrabold text-[#ffcc4d] uppercase tracking-wider flex items-center gap-2">
              <FileText size={15} />
              <span>Section 4 — Bas de page (Présentation &amp; Pages légales)</span>
            </h3>
            <p className="text-[11px] text-[#9aa7bd] mt-0.5">
              Modifiez le texte de présentation « Pronostics sportifs gratuits et VIP », l’avertissement 18+ et les pages du pied de page.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenPage && (
              <button
                type="button"
                onClick={() => onOpenPage(activePageTab)}
                className="px-3 py-2 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink size={13} />
                <span>Ouvrir la page</span>
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => persistConfig(config, 'Bas de page sauvegardé et synchronisé !')}
              className="px-3.5 py-2 rounded-lg bg-[#ffcc4d] hover:bg-[#ffd86a] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={13} />
              <span>Sauvegarder</span>
            </button>
          </div>
        </div>

        {/* Bloc directement visible : Texte de présentation & Avertissement bas de page */}
        <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-3">
          <p className="text-[11px] font-extrabold text-[#34d399] uppercase tracking-wider">
            Texte affiché tout en bas du site (au-dessus des liens FAQs / Confidentialité)
          </p>

          <div>
            <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider mb-1">
              Titre de présentation (ex : Pronostics sportifs gratuits et VIP)
            </label>
            <input
              type="text"
              value={config.texts.footerIntroTitle}
              onChange={(e) =>
                setConfig({
                  ...config,
                  texts: { ...config.texts, footerIntroTitle: e.target.value },
                })
              }
              className="w-full min-h-[38px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] font-bold text-white focus:outline-none focus:border-[#34d399]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider mb-1">
              Paragraphe de présentation (ex : Suivez nos pronostics sportifs en temps réel…)
            </label>
            <textarea
              rows={3}
              value={config.texts.footerIntroBody}
              onChange={(e) =>
                setConfig({
                  ...config,
                  texts: { ...config.texts, footerIntroBody: e.target.value },
                })
              }
              className="w-full p-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white leading-relaxed focus:outline-none focus:border-[#34d399]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider mb-1">
              Avertissement jeu responsable (tout en bas)
            </label>
            <textarea
              rows={2}
              value={config.texts.footerWarningText}
              onChange={(e) =>
                setConfig({
                  ...config,
                  texts: { ...config.texts, footerWarningText: e.target.value },
                })
              }
              className="w-full p-3 rounded-lg bg-[#151518] border border-[#313137] text-[12px] text-white focus:outline-none focus:border-[#34d399]"
            />
          </div>
        </div>

        {/* Pages du pied de page */}
        <div className="space-y-3 pt-1">
          <p className="text-[11px] font-extrabold text-[#9aa7bd] uppercase tracking-wider">
            Contenu des 6 pages (aussi éditables directement via le bouton bleu « Modifier »)
          </p>
          <div className="flex flex-wrap gap-2">
            {FOOTER_PAGE_TABS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setActivePageTab(p.key)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition cursor-pointer ${
                  activePageTab === p.key
                    ? 'bg-[#34d399] text-[#0e0e11]'
                    : 'bg-[#0e0e11] text-[#9aa7bd] hover:text-white border border-[#27272c]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="bg-[#0e0e11] border border-[#27272c] rounded-xl p-3.5 space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider mb-1">
                Titre de la page
              </label>
              <input
                type="text"
                value={config.pages[activePageTab].title}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    pages: {
                      ...config.pages,
                      [activePageTab]: { ...config.pages[activePageTab], title: e.target.value },
                    },
                  })
                }
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#151518] border border-[#313137] text-[13px] font-bold text-white focus:outline-none focus:border-[#34d399]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#9aa7bd] uppercase tracking-wider mb-1">
                Contenu de la page
              </label>
              <textarea
                rows={10}
                value={config.pages[activePageTab].content}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    pages: {
                      ...config.pages,
                      [activePageTab]: { ...config.pages[activePageTab], content: e.target.value },
                    },
                  })
                }
                className="w-full p-3 rounded-lg bg-[#151518] border border-[#313137] text-[13px] text-white leading-relaxed focus:outline-none focus:border-[#34d399]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setConfig({
                    ...config,
                    pages: {
                      ...config.pages,
                      [activePageTab]: { ...DEFAULT_SITE_CONFIG.pages[activePageTab] },
                    },
                  })
                }
                className="text-[11px] font-bold text-[#9aa7bd] hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Remettre le texte par défaut</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
