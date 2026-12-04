import React, { useState } from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { FooterPageKey } from '../utils/siteBranding';

export const COOKIE_CONSENT_STORAGE_KEY = 'betofday_cookie_consent_v1';
export type CookieConsentChoice = 'accepted' | 'essential';

export function getCookieConsentChoice(): CookieConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'essential') return val;
    return null;
  } catch {
    return null;
  }
}

interface CookieConsentBannerProps {
  onOpenPrivacy: (page: FooterPageKey) => void;
  onConsentChange?: (choice: CookieConsentChoice) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenPrivacy,
  onConsentChange,
}) => {
  const [choice, setChoice] = useState<CookieConsentChoice | null>(() => getCookieConsentChoice());

  if (choice !== null) return null;

  const handleSelect = (next: CookieConsentChoice) => {
    try {
      localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
    setChoice(next);
    onConsentChange?.(next);
  };

  return (
    <div
      role="dialog"
      aria-label="Préférences de cookies"
      className="fixed bottom-[64px] lg:bottom-4 left-2.5 right-2.5 sm:left-auto sm:right-4 sm:max-w-[430px] z-40 rounded-2xl bg-[#151518]/95 backdrop-blur-md border border-[#fbbf24]/40 shadow-[0_12px_32px_rgba(0,0,0,0.65)] p-3.5 sm:p-4 text-left animate-fadeIn"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#fbbf24]/15 border border-[#fbbf24]/35 text-[#fbbf24] flex items-center justify-center shrink-0 mt-0.5">
          <Cookie size={16} />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12.5px] font-black text-white leading-tight flex items-center gap-1.5">
              <span>Cookies &amp; Confidentialité</span>
              <ShieldCheck size={13} className="text-[#34d399]" />
            </p>
          </div>
          <p className="text-[11px] text-[#cbd5e1] leading-relaxed">
            Nous utilisons des cookies essentiels pour votre connexion et, avec votre accord, les notifications d’alertes sportives.{' '}
            <button
              type="button"
              onClick={() => onOpenPrivacy('conf')}
              className="text-[#fbbf24] hover:underline font-bold cursor-pointer"
            >
              En savoir plus
            </button>
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => handleSelect('accepted')}
              className="min-h-[32px] px-3 py-1 rounded-lg bg-[#fbbf24] hover:bg-[#fcd34d] text-[#111827] text-[11px] font-black transition cursor-pointer"
            >
              Tout accepter
            </button>
            <button
              type="button"
              onClick={() => handleSelect('essential')}
              className="min-h-[32px] px-3 py-1 rounded-lg bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[#cbd5e1] hover:text-white text-[11px] font-bold transition cursor-pointer"
            >
              Essentiels uniquement
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
