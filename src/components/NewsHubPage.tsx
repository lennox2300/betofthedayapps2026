import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Broadcast, Pick, SportAgent } from '../types';
import { UniverseNewsTab } from './UniverseNewsTab';
import { UniverseRubriqueId } from './TipsterUniverse';
import { isStandardBetPick } from '../utils/pickDisplay';
import { ArrowLeft } from 'lucide-react';
import { useSiteConfig } from '../utils/siteBranding';
import { MAIN_TAB_PATHS } from '../utils/seo';

type NewsAuthorFilter = 'ALL' | 'VIP';

interface NewsHubPageProps {
  broadcasts: Broadcast[];
  picks: Pick[];
  agents: SportAgent[];
  isVipUser: boolean;
  onOpenRegister: () => void;
  onNavigateToPick?: (pick: Pick) => void;
  onSelectTipster: (rubriqueId: UniverseRubriqueId) => void;
  onBackHome: () => void;
}

const NEWS_FILTERS: Array<{
  id: NewsAuthorFilter;
  label: string;
  color: string;
}> = [
  { id: 'ALL', label: 'Infos', color: '#ffffff' },
  { id: 'VIP', label: 'VIP', color: '#fbbf24' },
];

export const NewsHubPage: React.FC<NewsHubPageProps> = ({
  broadcasts,
  picks,
  agents,
  isVipUser,
  onOpenRegister,
  onNavigateToPick,
  onSelectTipster,
  onBackHome,
}) => {
  const siteConfig = useSiteConfig();
  const [authorFilter, setAuthorFilter] = useState<NewsAuthorFilter>('ALL');
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);
  const pushedArticleHistoryRef = useRef(false);
  const suppressNextPopScrollRef = useRef(false);
  const openArticleIdRef = useRef<string | null>(null);
  openArticleIdRef.current = openArticleId;

  const activeColor = useMemo(
    () => NEWS_FILTERS.find((f) => f.id === authorFilter)?.color || '#ffffff',
    [authorFilter]
  );

  const activeAuthorLabel = useMemo(
    () => (authorFilter === 'VIP' ? 'VIP' : 'Infos'),
    [authorFilter]
  );

  const filteredBroadcasts = useMemo(() => {
    return broadcasts.filter((b) => {
      if (authorFilter === 'ALL') return true;
      return b.isPublic !== true;
    });
  }, [broadcasts, authorFilter]);

  const filteredImageTickets = useMemo(() => {
    return picks.filter((p) => {
      if (isStandardBetPick(p)) return false;
      if (authorFilter === 'ALL') return true;
      return p.isPublic !== true;
    });
  }, [picks, authorFilter]);

  const todayGreeting = useMemo(() => {
    const now = new Date();
    const weekday = now.toLocaleDateString('fr-FR', {
      timeZone: 'Europe/Paris',
      weekday: 'long',
    });
    const dateStr = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(now);
    return `Bonjour, ${weekday} ${dateStr}`;
  }, []);

  const scrollNewsTop = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Synchronise le bouton retour téléphone/navigateur quand un article est ouvert
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = (event: PopStateEvent) => {
      if (openArticleIdRef.current && !event.state?.newsArticleOpen) {
        pushedArticleHistoryRef.current = false;
        setOpenArticleId(null);
        if (suppressNextPopScrollRef.current) {
          suppressNextPopScrollRef.current = false;
        } else {
          scrollNewsTop();
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [scrollNewsTop]);

  const handleOpenArticleIdChange = useCallback((nextId: string | null) => {
    if (nextId === openArticleIdRef.current) return;
    setOpenArticleId(nextId);

    if (typeof window === 'undefined') return;
    const currentUrl =
      window.location.pathname === '/'
        ? MAIN_TAB_PATHS.news
        : `${window.location.pathname}${window.location.search}`;

    if (nextId !== null) {
      if (!pushedArticleHistoryRef.current && !window.history.state?.newsArticleOpen) {
        window.history.pushState({ tab: 'news', newsArticleOpen: true }, '', currentUrl);
        pushedArticleHistoryRef.current = true;
      }
    } else if (pushedArticleHistoryRef.current && window.history.state?.newsArticleOpen) {
      suppressNextPopScrollRef.current = true;
      pushedArticleHistoryRef.current = false;
      window.history.back();
    }
  }, []);

  const handleBackToNewsTop = useCallback(() => {
    setOpenArticleId(null);
    if (typeof window !== 'undefined' && pushedArticleHistoryRef.current && window.history.state?.newsArticleOpen) {
      suppressNextPopScrollRef.current = false;
      pushedArticleHistoryRef.current = false;
      window.history.back();
      return;
    }
    scrollNewsTop();
  }, [scrollNewsTop]);

  const hasOpenArticle = openArticleId !== null;

  return (
    <div className="w-full space-y-1.5 md:space-y-2.5 lg:space-y-3">
      {/* En-tête unifié (Téléphone, Tablette & PC) : même géométrie exacte que Stats & Super Banker */}
      <div className="rounded-xl md:rounded-2xl bg-[#151518] border border-[#27272c] px-2.5 py-1.5 md:px-4 md:py-2 lg:px-5 lg:py-2.5 min-h-[44px] md:min-h-[54px] lg:min-h-[58px] flex items-center justify-between gap-2 md:gap-2.5 lg:gap-3 flex-nowrap">
        <div className="flex items-center gap-1.5 md:gap-2.5 lg:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={hasOpenArticle ? handleBackToNewsTop : onBackHome}
            title={hasOpenArticle ? "Retour au début d'Actualités" : "Retour à l'accueil"}
            aria-label={hasOpenArticle ? "Retour au début d'Actualités" : "Retour à l'accueil"}
            className="w-[28px] h-[28px] md:w-auto md:min-h-[34px] lg:min-h-[36px] md:px-3 rounded-lg md:rounded-xl bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[#e8edf5] text-[12px] lg:text-[12.5px] font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={14} strokeWidth={2.75} />
            <span className="hidden md:inline">{hasOpenArticle ? 'Actualités' : 'Accueil'}</span>
          </button>

          <div className="inline-flex items-center gap-0.5 md:gap-1 p-[2px] md:p-[3px] rounded-lg md:rounded-xl bg-[#0e0e11] border border-[#27272c] shrink-0">
            {NEWS_FILTERS.map((af) => {
              const active = authorFilter === af.id;
              return (
                <button
                  key={af.id}
                  type="button"
                  onClick={() => setAuthorFilter(af.id)}
                  style={
                    af.id === 'VIP'
                      ? undefined
                      : active
                        ? { backgroundColor: af.color, color: '#111827' }
                        : undefined
                  }
                  className={
                    af.id === 'VIP'
                      ? `min-h-[24px] md:min-h-[28px] lg:min-h-[30px] px-1.5 md:px-2 lg:px-2.5 rounded-[6px] md:rounded-[8px] border-0 bg-transparent inline-flex items-center justify-center transition cursor-pointer shrink-0 ${
                          active
                            ? 'bg-white/[0.08] shadow-[inset_0_-2px_0_#fbbf24]'
                            : 'opacity-75 hover:opacity-100'
                        }`
                      : `min-h-[24px] md:min-h-[28px] lg:min-h-[30px] px-2.5 md:px-3.5 lg:px-4 rounded-[6px] md:rounded-[8px] text-[11px] md:text-[12.5px] lg:text-[13px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                          active ? 'shadow-sm' : 'text-[#c3ccdb] hover:text-white'
                        }`
                  }
                >
                  {af.id === 'VIP' ? (
                    <>
                      <span className="sr-only">VIP</span>
                      <img
                        src={siteConfig.badges.vipMenu}
                        alt="VIP"
                        draggable={false}
                        className="w-[38px] md:w-[46px] lg:w-[50px] h-[13px] md:h-[16px] lg:h-[17px] max-w-none shrink-0 object-contain"
                      />
                    </>
                  ) : (
                    <span>{af.label}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <p className="ml-auto text-[10.5px] md:text-[11.5px] text-[#9aa7bd] tabular-nums whitespace-nowrap truncate min-w-0">
          {todayGreeting}
        </p>
      </div>

      {/* Fil unifié : Articles (analyses, infos, vidéos, audios) + Tickets image */}
      <section className="rounded-2xl bg-[#1d1d21] border border-[#27272c] p-3 sm:p-4 lg:p-5">
        <UniverseNewsTab
          articles={filteredBroadcasts}
          imageTickets={filteredImageTickets}
          agents={agents}
          picks={picks}
          rubriqueDisplayName={activeAuthorLabel}
          accentColor={activeColor}
          isVipUser={isVipUser}
          onOpenRegister={onOpenRegister}
          onNavigateToPick={onNavigateToPick}
          onSelectTipster={onSelectTipster}
          openId={openArticleId}
          onOpenIdChange={handleOpenArticleIdChange}
          onBackToNewsTop={handleBackToNewsTop}
        />
      </section>
    </div>
  );
};
