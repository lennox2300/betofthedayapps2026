import React, { useMemo, useState, useEffect } from 'react';
import { Broadcast, Pick, SportAgent } from '../types';
import { Lock, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { VipBadgeIcon } from './VipBadgeIcon';
import { useSiteConfig } from '../utils/siteBranding';
import { sanitizeHttpUrl } from '../utils/urlUtils';

export interface NewsTipsterBadge {
  name: string;
  color: string;
  rubriqueId: 'PUBLIC' | 'VIP';
}

export type NewsMediaInfo =
  | { kind: 'photo'; src: string }
  | { kind: 'video'; src: string; poster?: string }
  | { kind: 'youtube'; youtubeId: string; thumbnailUrl: string };

interface UniverseNewsTabProps {
  articles: Broadcast[];
  imageTickets?: Pick[];
  agents: SportAgent[];
  picks: Pick[];
  rubriqueDisplayName: string;
  accentColor: string;
  isVipUser: boolean;
  onOpenRegister: () => void;
  onNavigateToPick?: (pick: Pick) => void;
  onSelectTipster?: (rubriqueId: 'PUBLIC' | 'VIP') => void;
  openId?: string | null;
  onOpenIdChange?: (nextId: string | null) => void;
  onBackToNewsTop?: () => void;
}

export function normalizeMediaUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes('dropbox.com')) {
    let clean = trimmed;
    if (clean.includes('dl=0')) {
      clean = clean.replace('dl=0', 'raw=1');
    } else if (clean.includes('dl=1')) {
      clean = clean.replace('dl=1', 'raw=1');
    } else if (!clean.includes('raw=1')) {
      clean = clean + (clean.includes('?') ? '&raw=1' : '?raw=1');
    }
    return clean;
  }
  return trimmed;
}

export function extractYouTubeId(url: string | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{6,15}$/.test(vParam)) return vParam;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[A-Za-z0-9_-]{6,15}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    // Fallback regex for non-standard or partial URLs
    const match = trimmed.match(
      /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/
    );
    if (match?.[1]) return match[1];
  }
  return null;
}

export function resolveArticleMedia(article: Broadcast): NewsMediaInfo | null {
  const videoUrl = normalizeMediaUrl(article.videoUrl);
  const imageUrl = normalizeMediaUrl(article.imageUrl);

  const ytFromVideo = extractYouTubeId(videoUrl);
  const ytFromImage = extractYouTubeId(imageUrl);
  const youtubeId = ytFromVideo || ytFromImage;

  if (youtubeId) {
    return {
      kind: 'youtube',
      youtubeId,
      thumbnailUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    };
  }
  if (videoUrl) {
    return {
      kind: 'video',
      src: videoUrl,
      poster: imageUrl,
    };
  }
  if (imageUrl) {
    return {
      kind: 'photo',
      src: imageUrl,
    };
  }
  return null;
}

export function getParisDateKey(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function formatParisArticleDateTime(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  try {
    const datePart = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
    const timePart = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${datePart} · ${timePart}`;
  } catch {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}

export function resolveTipsterBadge(isPublic?: boolean): NewsTipsterBadge {
  if (isPublic === true) {
    return {
      name: 'Public',
      color: '#ffffff',
      rubriqueId: 'PUBLIC',
    };
  }
  return {
    name: 'VIP',
    color: '#fbbf24',
    rubriqueId: 'VIP',
  };
}

export function isArticlePinned(article: Broadcast): boolean {
  const extended = article as Broadcast & { isPinned?: boolean; pinned?: boolean };
  return Boolean(extended.isPinned || extended.pinned);
}

export function isArticleLive(article: Broadcast): boolean {
  const extended = article as Broadcast & { isLive?: boolean; type?: string };
  return Boolean(extended.isLive || String(extended.type || '').toUpperCase() === 'LIVE');
}

export function getArticleLiveUrl(article: Broadcast): { url: string; label: string } | null {
  const extended = article as Broadcast & { liveUrl?: string; liveLabel?: string };
  const safeUrl = sanitizeHttpUrl(extended.liveUrl, { defaultHttps: true });
  if (!safeUrl) return null;
  return {
    url: safeUrl,
    label: extended.liveLabel?.trim() || 'Rejoindre le live ↗',
  };
}

export function sortArticlesForFeed(articles: Broadcast[]): Broadcast[] {
  return [...articles].sort((a, b) => {
    const aPinned = isArticlePinned(a);
    const bPinned = isArticlePinned(b);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
  });
}

function getPickResultBadge(status?: string): { label: string; cls: string } {
  if (status === 'win' || status === 'won') {
    return {
      label: 'GAGNÉ',
      cls: 'text-[#34d399] border-[#34d399] bg-[#34d399]/10',
    };
  }
  if (status === 'loss' || status === 'lost') {
    return {
      label: 'PERDU',
      cls: 'text-[#f87171] border-[#f87171] bg-[#f87171]/10',
    };
  }
  return {
    label: 'EN COURS',
    cls: 'text-[#fbbf24] border-[#fbbf24] bg-[#fbbf24]/10',
  };
}

const INITIAL_PAGE_SIZE = 5;

type FeedEntry =
  | { kind: 'article'; id: string; dateTime: string; isPinned: boolean; article: Broadcast }
  | { kind: 'ticketImage'; id: string; dateTime: string; isPinned: boolean; ticket: Pick };

export const UniverseNewsTab: React.FC<UniverseNewsTabProps> = ({
  articles,
  imageTickets = [],
  agents: _agents,
  picks,
  rubriqueDisplayName,
  accentColor,
  isVipUser,
  onOpenRegister,
  onNavigateToPick,
  onSelectTipster,
  openId: controlledOpenId,
  onOpenIdChange,
  onBackToNewsTop,
}) => {
  const siteConfig = useSiteConfig();
  const [internalOpenId, setInternalOpenId] = useState<string | null>(null);
  const openId = controlledOpenId !== undefined ? controlledOpenId : internalOpenId;
  const setOpenId = (nextId: string | null) => {
    if (onOpenIdChange) {
      onOpenIdChange(nextId);
    } else {
      setInternalOpenId(nextId);
    }
  };
  const articleRefs = React.useRef<Record<string, HTMLElement | null>>({});
  const [isDesktopLg, setIsDesktopLg] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );
  const pageBatchSize = isDesktopLg ? 6 : INITIAL_PAGE_SIZE;
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches ? 6 : INITIAL_PAGE_SIZE
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [ytThumbFailed, setYtThumbFailed] = useState<Record<string, boolean>>({});
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktopLg(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Reset pagination & open item cleanly when article pool or tipster changes
  useEffect(() => {
    setOpenId(null);
    setVisibleCount(isDesktopLg ? 6 : INITIAL_PAGE_SIZE);
    setPlayingVideoId(null);
  }, [rubriqueDisplayName, isDesktopLg]);

  useEffect(() => {
    if (openId === null && playingVideoId !== null) {
      setPlayingVideoId(null);
    }
  }, [openId, playingVideoId]);

  const combinedFeed = useMemo<FeedEntry[]>(() => {
    const articleEntries: FeedEntry[] = articles.map((article) => ({
      kind: 'article',
      id: `art-${article.id}`,
      dateTime: article.dateTime,
      isPinned: isArticlePinned(article),
      article,
    }));

    const ticketEntries: FeedEntry[] = imageTickets.map((ticket) => ({
      kind: 'ticketImage',
      id: `tkt-${ticket.id}`,
      dateTime: ticket.dateTime,
      isPinned: false,
      ticket,
    }));

    return [...articleEntries, ...ticketEntries].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
    });
  }, [articles, imageTickets]);

  const visibleEntries = useMemo(
    () => combinedFeed.slice(0, visibleCount),
    [combinedFeed, visibleCount]
  );

  const isFocusedPcArticleView = isDesktopLg && openId !== null;

  const displayedEntries = useMemo(() => {
    if (!isFocusedPcArticleView) return visibleEntries;
    const matched = combinedFeed.filter((entry) =>
      entry.kind === 'article' ? entry.article.id === openId : entry.ticket.id === openId
    );
    return matched.length > 0 ? matched : visibleEntries;
  }, [isFocusedPcArticleView, combinedFeed, visibleEntries, openId]);

  const hasSingleFocusedPcEntry =
    isFocusedPcArticleView && displayedEntries.length === 1;

  const remainingCount = hasSingleFocusedPcEntry
    ? 0
    : Math.max(0, combinedFeed.length - visibleEntries.length);

  // Règle générale : un seul article ouvert à la fois
  const toggleOpenArticle = (id: string) => {
    const next = openId === id ? null : id;
    if (next !== playingVideoId) {
      setPlayingVideoId(null);
    }
    setOpenId(next);
    if (next) {
      window.requestAnimationFrame(() => {
        if (isDesktopLg) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const el = articleRefs.current[next];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }
  };

  return (
    <div className="space-y-3 md:space-y-4">
      {/* Fil d'articles ou état vide */}
      {combinedFeed.length === 0 ? (
        <div className="py-12 px-5 rounded-[12px] border border-dashed border-[#313137] bg-[#151518]/60 text-center space-y-1.5">
          <p className="text-[14px] font-bold text-[#e8edf5]">
            Aucune publication pour le moment
          </p>
          <p className="text-[13px] text-[#9aa7bd]">
            Les publications ({rubriqueDisplayName}) apparaîtront ici dès leur mise en ligne.
          </p>
        </div>
      ) : (
        <div
          className={
            hasSingleFocusedPcEntry
              ? 'flex flex-col gap-3'
              : 'flex flex-col gap-2.5 md:gap-3 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-4 lg:items-stretch'
          }
        >
          {displayedEntries.map((entry) => {
            if (entry.kind === 'ticketImage') {
              const t = entry.ticket;
              const isPublic = t.isPublic === true;
              const isLocked = !isPublic && !isVipUser;
              const isOpen = openId === t.id;
              const tipsterBadge = resolveTipsterBadge(isPublic);
              const dateLabel = formatParisArticleDateTime(t.dateTime);
              const imgSrc = normalizeMediaUrl(t.imageUrl);
              const isBroken = Boolean(brokenImages[entry.id]);

              return (
                <article
                  key={entry.id}
                  ref={(el) => {
                    articleRefs.current[t.id] = el;
                  }}
                  className={`p-4 rounded-[12px] bg-[#151518] border border-[#27272c] flex flex-col gap-2.5 min-w-0 lg:h-full ${
                    isOpen ? 'lg:col-span-2 xl:col-span-3' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectTipster?.(tipsterBadge.rubriqueId)}
                        style={{ color: tipsterBadge.color }}
                        className="font-extrabold hover:underline cursor-pointer truncate inline-flex items-center"
                      >
                        {tipsterBadge.rubriqueId === 'VIP' ? (
                          <VipBadgeIcon size="mobile" borderless />
                        ) : (
                          tipsterBadge.name
                        )}
                      </button>
                      <span aria-hidden="true" className="text-[#4a5772]">·</span>
                      <span className="mono text-[11px] font-bold text-[#9aa7bd] inline-flex items-center gap-1">
                        <ImageIcon size={12} aria-hidden="true" />
                        <span>Ticket image</span>
                      </span>
                    </div>
                    {dateLabel && (
                      <span className="mono text-[11px] text-[#9aa7bd] whitespace-nowrap">
                        {dateLabel}
                      </span>
                    )}
                  </div>

                  <h5 className="text-[15px] md:text-[16px] font-extrabold leading-[1.35] text-[#e8edf5] break-words">
                    {t.ticketTitle || t.matchName || `Ticket ${tipsterBadge.name}`}
                  </h5>

                  {isLocked ? (
                    <div className="flex items-center gap-2.5 flex-wrap px-3.5 py-2.5 rounded-[10px] bg-[#0e0e11] border border-[#313137]">
                      <Lock size={17} className="text-[#fbbf24] flex-none" aria-hidden="true" />
                      <span className="text-[13px] font-bold text-[#fbbf24] flex-1 min-w-[150px]">
                        {siteConfig.texts.lockedNewsTicketText}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenRegister}
                        aria-label="Accéder au club"
                        className="min-h-[38px] px-1 rounded-[8px] bg-transparent border-0 inline-flex items-center justify-center cursor-pointer hover:brightness-110 transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbf24]"
                      >
                        <span className="sr-only">Accéder au club</span>
                        <img
                          src={siteConfig.badges.accessClubCta}
                          alt="Accéder au club"
                          draggable={false}
                          className="w-[150px] h-[20px] sm:w-[165px] sm:h-[22px] max-w-none shrink-0 object-contain"
                        />
                      </button>
                    </div>
                  ) : (
                    <>
                      {t.analysis && (
                        <p className="text-[13px] leading-[1.55] text-[#c3ccdb] break-words whitespace-pre-line">
                          {t.analysis}
                        </p>
                      )}
                      {imgSrc && !isBroken && (
                        <button
                          type="button"
                          onClick={() => toggleOpenArticle(t.id)}
                          className={`relative rounded-[10px] border border-[#313137] bg-[#070709] overflow-hidden cursor-pointer transition-all text-left ${
                            isOpen ? 'w-full max-w-[560px]' : 'w-full max-w-[340px] max-h-[200px]'
                          }`}
                        >
                          <img
                            src={imgSrc}
                            alt={t.ticketTitle || t.matchName || 'Ticket image'}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [entry.id]: true }))
                            }
                            className="w-full h-full object-contain max-h-[420px]"
                          />
                        </button>
                      )}
                    </>
                  )}
                </article>
              );
            }

            const article = entry.article;
            const isPublic = article.isPublic === true;
            const isLocked = !isPublic && !isVipUser;
            const isOpen = openId === article.id;
            const pinned = isArticlePinned(article);
            const live = isArticleLive(article);
            const liveInfo = getArticleLiveUrl(article);
            const tipsterBadge = resolveTipsterBadge(isPublic);
            const dateLabel = formatParisArticleDateTime(article.dateTime);
            const media = isLocked ? null : resolveArticleMedia(article);
            const isPhotoBroken = Boolean(brokenImages[article.id]);
            const showFoldedMedia = Boolean(
              media && !isOpen && !(media.kind === 'photo' && isPhotoBroken)
            );
            const showExpandedMedia = Boolean(
              media && isOpen && !(media.kind === 'photo' && isPhotoBroken)
            );

            // Linked pick lookup if article carries a pickId
            const extendedArticle = article as Broadcast & { pickId?: string };
            const linkedPick = extendedArticle.pickId
              ? picks.find((p) => p.id === extendedArticle.pickId)
              : undefined;
            const linkedPickResult = linkedPick ? getPickResultBadge(linkedPick.status) : null;

            const audioUrl = !isLocked ? normalizeMediaUrl(article.audioUrl) : undefined;
            const isPlayingThisMedia = playingVideoId === article.id;

            return (
              <article
                key={article.id}
                ref={(el) => {
                  articleRefs.current[article.id] = el;
                }}
                style={{
                  borderColor: pinned ? accentColor : undefined,
                }}
                className={`p-4 rounded-[12px] bg-[#151518] border border-[#27272c] flex flex-col gap-2.5 min-w-0 lg:h-full ${
                  isOpen ? 'lg:col-span-2 xl:col-span-3' : ''
                }`}
              >
                {/* Clean Typographic Meta Row (clickable space + quiet separators) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {pinned && (
                      <>
                        <span
                          style={{ color: accentColor }}
                          className="mono text-[11px] font-extrabold uppercase tracking-wider"
                        >
                          Épinglé
                        </span>
                        <span aria-hidden="true" className="text-[#4a5772]">·</span>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectTipster?.(tipsterBadge.rubriqueId)}
                      style={{ color: tipsterBadge.color }}
                      className="font-extrabold hover:underline cursor-pointer inline-flex items-center"
                      title={`Voir l'espace ${tipsterBadge.name}`}
                    >
                      {tipsterBadge.rubriqueId === 'VIP' ? (
                        <VipBadgeIcon size="mobile" borderless />
                      ) : (
                        tipsterBadge.name
                      )}
                    </button>

                    <span aria-hidden="true" className="text-[#4a5772]">·</span>

                    {live ? (
                      <span className="mono text-[11px] font-extrabold text-[#fb923c]">
                        Live
                      </span>
                    ) : (
                      <span className="mono text-[11px] font-bold text-[#9aa7bd]">
                        {article.isAnalysis ? 'Analyse' : 'Info'}
                      </span>
                    )}
                  </div>

                  {dateLabel && (
                    <span className="mono text-[11px] text-[#9aa7bd] whitespace-nowrap">
                      {dateLabel}
                    </span>
                  )}
                </div>

                {isLocked ? (
                  <>
                    <h5 className="text-[15px] md:text-[16px] font-extrabold leading-[1.35] text-[#e8edf5] break-words">
                      {article.title}
                    </h5>
                    <div className="flex items-center gap-2.5 flex-wrap px-3.5 py-2.5 rounded-[10px] bg-[#0e0e11] border border-[#313137]">
                      <Lock size={17} className="text-[#fbbf24] flex-none" aria-hidden="true" />
                      <span className="text-[13px] font-bold text-[#fbbf24] flex-1 min-w-[150px]">
                        {siteConfig.texts.lockedNewsArticleText}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenRegister}
                        aria-label="Accéder au club"
                        className="min-h-[38px] px-1 rounded-[8px] bg-transparent border-0 inline-flex items-center justify-center cursor-pointer hover:brightness-110 transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbf24]"
                      >
                        <span className="sr-only">Accéder au club</span>
                        <img
                          src={siteConfig.badges.accessClubCta}
                          alt="Accéder au club"
                          draggable={false}
                          className="w-[150px] h-[20px] sm:w-[165px] sm:h-[22px] max-w-none shrink-0 object-contain"
                        />
                      </button>
                    </div>
                  </>
                ) : (() => {
                  const expandedMediaBlock =
                    showExpandedMedia && media ? (
                      <div
                        className={
                          isDesktopLg
                            ? 'float-right ml-5 mb-3 w-[340px] xl:w-[380px] flex flex-col gap-1.5'
                            : 'flex flex-col gap-1.5'
                        }
                      >
                        <div
                          style={{
                            background:
                              media.kind === 'photo'
                                ? 'linear-gradient(135deg,#27406b,#1b2a4a 55%,#3a2a5c)'
                                : media.kind === 'video'
                                ? 'linear-gradient(135deg,#1f3a3a,#16262b 55%,#2a2f4a)'
                                : 'linear-gradient(135deg,#4a2330,#1e1a2b 55%,#2a2f4a)',
                          }}
                          className={
                            isDesktopLg
                              ? 'relative w-full aspect-video rounded-[12px] border border-[#313137] overflow-hidden flex items-center justify-center'
                              : 'relative w-full max-w-full md:max-w-[560px] aspect-video rounded-[12px] border border-[#313137] overflow-hidden flex items-center justify-center'
                          }
                        >
                          {media.kind === 'photo' && (
                            <img
                              src={media.src}
                              alt={article.title}
                              loading="lazy"
                              onError={() =>
                                setBrokenImages((prev) => ({ ...prev, [article.id]: true }))
                              }
                              className="w-full h-full object-contain bg-[#09090b]"
                            />
                          )}

                          {media.kind === 'video' && (
                            isPlayingThisMedia ? (
                              <video
                                src={media.src}
                                poster={
                                  media.poster && !brokenImages[`poster_${article.id}`]
                                    ? media.poster
                                    : undefined
                                }
                                controls
                                autoPlay
                                playsInline
                                className="w-full h-full object-contain bg-black"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPlayingVideoId(article.id)}
                                aria-label="Lire la vidéo"
                                className="relative w-full h-full flex items-center justify-center cursor-pointer p-0 border-0 bg-transparent"
                              >
                                {media.poster && !brokenImages[`poster_${article.id}`] && (
                                  <img
                                    src={media.poster}
                                    alt={article.title}
                                    loading="lazy"
                                    onError={() =>
                                      setBrokenImages((prev) => ({
                                        ...prev,
                                        [`poster_${article.id}`]: true,
                                      }))
                                    }
                                    className="absolute inset-0 w-full h-full object-cover"
                                  />
                                )}
                                <span className="relative z-10 w-[48px] h-[48px] md:w-[52px] md:h-[52px] rounded-full bg-black/60 flex items-center justify-center hover:scale-105 transition">
                                  <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="#ffffff"
                                    aria-hidden="true"
                                  >
                                    <path d="M7 4l13 8-13 8z" />
                                  </svg>
                                </span>
                              </button>
                            )
                          )}

                          {media.kind === 'youtube' && (
                            isPlayingThisMedia ? (
                              <iframe
                                title={article.title}
                                src={`https://www.youtube-nocookie.com/embed/${media.youtubeId}?autoplay=1&rel=0`}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPlayingVideoId(article.id)}
                                aria-label="Lire la vidéo YouTube"
                                className="relative w-full h-full flex items-center justify-center cursor-pointer p-0 border-0 bg-transparent"
                              >
                                {!ytThumbFailed[article.id] && (
                                  <img
                                    src={media.thumbnailUrl}
                                    alt={article.title}
                                    loading="lazy"
                                    onError={() =>
                                      setYtThumbFailed((prev) => ({ ...prev, [article.id]: true }))
                                    }
                                    className="absolute inset-0 w-full h-full object-cover"
                                  />
                                )}
                                <span className="relative z-10 w-[48px] h-[48px] md:w-[52px] md:h-[52px] rounded-full bg-black/60 flex items-center justify-center hover:scale-105 transition">
                                  <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="#ffffff"
                                    aria-hidden="true"
                                  >
                                    <path d="M7 4l13 8-13 8z" />
                                  </svg>
                                </span>
                              </button>
                            )
                          )}

                          {!isPlayingThisMedia && media.kind !== 'photo' && (
                            <span className="pointer-events-none absolute left-2.5 bottom-2.5 mono text-[10px] font-bold px-2 py-[3px] rounded-full bg-black/60 text-white tracking-[0.08em]">
                              {media.kind === 'video' ? 'VIDÉO' : 'YOUTUBE'}
                            </span>
                          )}
                        </div>

                        {media.kind === 'video' && !isPlayingThisMedia && (
                          <span className="text-[12px] text-[#9aa7bd]">
                            La vidéo se lance au clic
                          </span>
                        )}
                        {media.kind === 'youtube' && !isPlayingThisMedia && (
                          <span className="text-[12px] text-[#9aa7bd]">
                            Lecture sur YouTube au clic
                          </span>
                        )}
                      </div>
                    ) : null;

                  return (
                    <>
                      {!isOpen ? (
                        <>
                          {/* Folded Mobile & Tablet (< 1024px) : Titre + extrait + Lire la suite à gauche, vignette agrandie vers la gauche et le bas à droite */}
                          <div className="flex lg:hidden items-start gap-2.5 sm:gap-3 md:gap-4">
                            <div className="flex-1 min-w-0 flex flex-col gap-1.5 md:gap-2">
                              <h5 className="text-[14.5px] sm:text-[15px] md:text-[16px] font-extrabold leading-[1.35] text-[#e8edf5] break-words">
                                {article.title}
                              </h5>
                              <p className="text-[12.5px] sm:text-[13px] leading-[1.55] text-[#c3ccdb] break-words whitespace-pre-line line-clamp-2">
                                {article.content}
                              </p>
                              <button
                                type="button"
                                onClick={() => toggleOpenArticle(article.id)}
                                style={{ color: accentColor }}
                                className="mt-0.5 self-start min-h-[32px] py-0.5 px-0 rounded-[8px] bg-transparent border-0 text-[13px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <span>Lire la suite</span>
                                <ChevronDown size={15} aria-hidden="true" />
                              </button>
                            </div>

                            {showFoldedMedia && media && (
                              <button
                                type="button"
                                onClick={() => toggleOpenArticle(article.id)}
                                aria-label="Agrandir le média"
                                style={{
                                  background:
                                    media.kind === 'photo'
                                      ? 'linear-gradient(135deg,#27406b,#1b2a4a 55%,#3a2a5c)'
                                      : media.kind === 'video'
                                      ? 'linear-gradient(135deg,#1f3a3a,#16262b 55%,#2a2f4a)'
                                      : 'linear-gradient(135deg,#4a2330,#1e1a2b 55%,#2a2f4a)',
                                }}
                                className="relative flex-none w-[136px] h-[88px] sm:w-[154px] sm:h-[96px] md:w-[216px] md:h-[124px] rounded-[10px] border border-[#313137] overflow-hidden flex items-center justify-center p-0 cursor-pointer"
                              >
                                {media.kind === 'photo' && (
                                  <img
                                    src={media.src}
                                    alt={article.title}
                                    width={216}
                                    height={124}
                                    loading="lazy"
                                    onError={() =>
                                      setBrokenImages((prev) => ({ ...prev, [article.id]: true }))
                                    }
                                    className="w-full h-full object-contain bg-[#09090b]"
                                  />
                                )}

                                {media.kind === 'video' && (
                                  <>
                                    {media.poster && !brokenImages[`poster_${article.id}`] && (
                                      <img
                                        src={media.poster}
                                        alt={article.title}
                                        width={216}
                                        height={124}
                                        loading="lazy"
                                        onError={() =>
                                          setBrokenImages((prev) => ({
                                            ...prev,
                                            [`poster_${article.id}`]: true,
                                          }))
                                        }
                                        className="absolute inset-0 w-full h-full object-contain bg-[#09090b]"
                                      />
                                    )}
                                    <span className="relative z-10 w-[26px] h-[26px] md:w-[30px] md:h-[30px] rounded-full bg-black/60 flex items-center justify-center">
                                      <svg
                                        className="w-[11px] h-[11px] md:w-[12px] md:h-[12px]"
                                        viewBox="0 0 24 24"
                                        fill="#ffffff"
                                        aria-hidden="true"
                                      >
                                        <path d="M7 4l13 8-13 8z" />
                                      </svg>
                                    </span>
                                  </>
                                )}

                                {media.kind === 'youtube' && (
                                  <>
                                    {!ytThumbFailed[article.id] && (
                                      <img
                                        src={media.thumbnailUrl}
                                        alt={article.title}
                                        width={112}
                                        height={84}
                                        loading="lazy"
                                        onError={() =>
                                          setYtThumbFailed((prev) => ({ ...prev, [article.id]: true }))
                                        }
                                        className="absolute inset-0 w-full h-full object-cover"
                                      />
                                    )}
                                    <span className="relative z-10 w-[26px] h-[26px] md:w-[30px] md:h-[30px] rounded-full bg-black/60 flex items-center justify-center">
                                      <svg
                                        className="w-[11px] h-[11px] md:w-[12px] md:h-[12px]"
                                        viewBox="0 0 24 24"
                                        fill="#ffffff"
                                        aria-hidden="true"
                                      >
                                        <path d="M7 4l13 8-13 8z" />
                                      </svg>
                                    </span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {/* Folded PC (>= 1024px) : Carte mosaïque éditoriale (vignette 16/9 en haut + titre + extrait structuré) */}
                          <div className="hidden lg:flex lg:flex-col lg:gap-2.5 lg:flex-1 min-w-0">
                            {showFoldedMedia && media && (
                              <button
                                type="button"
                                onClick={() => toggleOpenArticle(article.id)}
                                aria-label="Lire l'article"
                                style={{
                                  background:
                                    media.kind === 'photo'
                                      ? 'linear-gradient(135deg,#27406b,#1b2a4a 55%,#3a2a5c)'
                                      : media.kind === 'video'
                                      ? 'linear-gradient(135deg,#1f3a3a,#16262b 55%,#2a2f4a)'
                                      : 'linear-gradient(135deg,#4a2330,#1e1a2b 55%,#2a2f4a)',
                                }}
                                className="group relative w-full aspect-[16/9] rounded-[10px] border border-[#313137] overflow-hidden flex items-center justify-center p-0 cursor-pointer shrink-0"
                              >
                                {media.kind === 'photo' && (
                                  <img
                                    src={media.src}
                                    alt={article.title}
                                    loading="lazy"
                                    onError={() =>
                                      setBrokenImages((prev) => ({ ...prev, [article.id]: true }))
                                    }
                                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                  />
                                )}

                                {media.kind === 'video' && (
                                  <>
                                    {media.poster && !brokenImages[`poster_${article.id}`] && (
                                      <img
                                        src={media.poster}
                                        alt={article.title}
                                        loading="lazy"
                                        onError={() =>
                                          setBrokenImages((prev) => ({
                                            ...prev,
                                            [`poster_${article.id}`]: true,
                                          }))
                                        }
                                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                      />
                                    )}
                                    <span className="relative z-10 w-[40px] h-[40px] rounded-full bg-black/65 flex items-center justify-center group-hover:scale-105 transition">
                                      <svg
                                        className="w-[15px] h-[15px]"
                                        viewBox="0 0 24 24"
                                        fill="#ffffff"
                                        aria-hidden="true"
                                      >
                                        <path d="M7 4l13 8-13 8z" />
                                      </svg>
                                    </span>
                                  </>
                                )}

                                {media.kind === 'youtube' && (
                                  <>
                                    {!ytThumbFailed[article.id] && (
                                      <img
                                        src={media.thumbnailUrl}
                                        alt={article.title}
                                        loading="lazy"
                                        onError={() =>
                                          setYtThumbFailed((prev) => ({ ...prev, [article.id]: true }))
                                        }
                                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                      />
                                    )}
                                    <span className="relative z-10 w-[40px] h-[40px] rounded-full bg-black/65 flex items-center justify-center group-hover:scale-105 transition">
                                      <svg
                                        className="w-[15px] h-[15px]"
                                        viewBox="0 0 24 24"
                                        fill="#ffffff"
                                        aria-hidden="true"
                                      >
                                        <path d="M7 4l13 8-13 8z" />
                                      </svg>
                                    </span>
                                  </>
                                )}

                                {media.kind !== 'photo' && (
                                  <span className="pointer-events-none absolute left-2 bottom-2 mono text-[9.5px] font-bold px-2 py-[2px] rounded-full bg-black/65 text-white tracking-[0.08em]">
                                    {media.kind === 'video' ? 'VIDÉO' : 'YOUTUBE'}
                                  </span>
                                )}
                              </button>
                            )}

                            <h5 className="text-[15px] font-extrabold leading-[1.35] text-[#e8edf5] break-words line-clamp-2">
                              {article.title}
                            </h5>
                            <p
                              className={`text-[12.5px] leading-[1.55] text-[#c3ccdb] break-words whitespace-pre-line ${
                                showFoldedMedia ? 'line-clamp-3' : 'line-clamp-6'
                              }`}
                            >
                              {article.content}
                            </p>
                          </div>
                        </>
                      ) : isDesktopLg ? (
                        /* Unfolded on PC (>= 1024px): Media expands in place on the right, text wraps around it like a newspaper article */
                        <div className="flow-root">
                          {expandedMediaBlock}
                          <h5 className="text-[16px] font-extrabold leading-[1.35] text-[#e8edf5] break-words mb-2">
                            {article.title}
                          </h5>
                          <p className="text-[13px] leading-[1.55] text-[#c3ccdb] break-words whitespace-pre-line">
                            {article.content}
                          </p>
                        </div>
                      ) : (
                        /* Unfolded on Mobile & Tablet (< 1024px): Media in header at top of article, then Title + Text */
                        <>
                          {expandedMediaBlock}
                          <div className="flex flex-col gap-1.5 md:gap-2">
                            <h5 className="text-[15px] md:text-[16px] font-extrabold leading-[1.35] text-[#e8edf5] break-words">
                              {article.title}
                            </h5>
                            <p className="text-[13px] leading-[1.55] text-[#c3ccdb] break-words whitespace-pre-line">
                              {article.content}
                            </p>
                          </div>
                        </>
                      )}

                    {/* Optional Audio when unfolded */}
                    {isOpen && audioUrl && (
                      <div className="pt-1">
                        <audio controls preload="none" src={audioUrl} className="w-full max-w-[520px]" />
                      </div>
                    )}

                    {/* Card Footer */}
                    <div
                      className={`${
                        !isOpen && !linkedPick && !liveInfo
                          ? 'hidden lg:flex'
                          : 'flex'
                      } flex-wrap items-center gap-2 md:gap-2.5 lg:mt-auto lg:pt-2 lg:border-t lg:border-[#27272c]/70`}
                    >
                      {linkedPick && linkedPickResult && (
                        <>
                          <span
                            className={`mono text-[11px] font-bold px-2.5 py-[5px] rounded-full border ${linkedPickResult.cls}`}
                          >
                            ● {linkedPickResult.label}
                          </span>
                          {onNavigateToPick && (
                            <button
                              type="button"
                              onClick={() => onNavigateToPick(linkedPick)}
                              className="min-h-[44px] md:min-h-[40px] lg:min-h-[34px] px-3 rounded-[10px] bg-transparent border border-[#313137] text-[#e8edf5] text-[13px] lg:text-[12px] font-bold cursor-pointer hover:border-[#404048] transition"
                            >
                              Voir le ticket →
                            </button>
                          )}
                        </>
                      )}

                      {liveInfo && (
                        <a
                          href={liveInfo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] md:min-h-[40px] lg:min-h-[34px] px-3 rounded-[10px] bg-transparent border border-[#fb923c] text-[#fb923c] text-[13px] lg:text-[12px] font-bold inline-flex items-center hover:bg-[#fb923c]/10 transition"
                        >
                          {liveInfo.label}
                        </a>
                      )}

                      {isOpen && onBackToNewsTop && (
                        <button
                          type="button"
                          onClick={onBackToNewsTop}
                          className="min-h-[44px] md:min-h-[40px] lg:min-h-[34px] px-3 rounded-[10px] bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[#e8edf5] text-[12.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <span>← Retour actualités</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleOpenArticle(article.id)}
                        style={{ color: accentColor }}
                        className={`ml-auto min-h-[44px] md:min-h-[40px] lg:min-h-[34px] px-2 md:px-3 rounded-[10px] bg-transparent border-0 text-[13px] font-extrabold items-center gap-1.5 cursor-pointer ${
                          isOpen ? 'inline-flex' : 'hidden lg:inline-flex'
                        }`}
                      >
                        <span>{isOpen ? 'Réduire' : 'Lire la suite'}</span>
                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          className={`transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>
                    </>
                  );
                })()}
              </article>
            );
          })}
        </div>
      )}

      {/* Bouton Voir les articles plus anciens */}
      {remainingCount > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCount((prev) => prev + pageBatchSize)}
          style={{ borderColor: accentColor, color: accentColor }}
          className="w-full min-h-[48px] rounded-[12px] bg-[#151518] border text-[14px] font-extrabold cursor-pointer hover:brightness-110 transition"
        >
          Voir les articles plus anciens ({remainingCount})
        </button>
      )}
    </div>
  );
};
