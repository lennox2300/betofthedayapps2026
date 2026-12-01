import React, { useState, useEffect } from 'react';
import { getLeagueLogoUrl } from '../utils/logoUtils';

interface LeagueBadgeProps {
  leagueName: string;
  size?: number;
  circleSize?: number;
  className?: string;
  showText?: boolean;
  inLightCircle?: boolean;
}

// Fallback secondary URLs in case primary CDN fails or is blocked
const FALLBACK_LOGOS: Record<string, string> = {
  'champions league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'uefa champions league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'ldc': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'premier league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'la liga': 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',
  'serie a': 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',
  'bundesliga': 'https://a.espncdn.com/i/leaguelogos/soccer/500/10.png',
  'ligue 1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'nba': 'https://a.espncdn.com/i/teamlogos/leagues/500/nba.png',
};

export const LeagueBadge: React.FC<LeagueBadgeProps> = ({ 
  leagueName, 
  size = 14, 
  circleSize,
  className = "", 
  showText = true,
  inLightCircle = false,
}) => {
  const cleanName = (leagueName || '').trim().toLowerCase();
  const primaryUrl = getLeagueLogoUrl(leagueName);
  const fallbackUrl =
    FALLBACK_LOGOS[cleanName] ||
    (cleanName.includes('ligue 1') || cleanName === 'l1'
      ? 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png'
      : cleanName.includes('champions')
      ? 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png'
      : null);

  const [currentSrc, setCurrentSrc] = useState<string | null>(primaryUrl || fallbackUrl);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setCurrentSrc(primaryUrl || fallbackUrl);
    setHasError(false);
  }, [leagueName, primaryUrl, fallbackUrl]);

  if (!leagueName) return null;

  // Dark monochrome ESPN CL silhouette needs inversion on dark backgrounds, never custom colored logos
  const isChampionsLeague = cleanName.includes('champions') || cleanName === 'ldc' || cleanName === 'cl';
  const isDefaultDarkCl =
    isChampionsLeague && Boolean(currentSrc?.includes('espncdn.com/i/leaguelogos/soccer/500/2.png'));
  const circlePx = circleSize ?? Math.max(20, size + 6);

  const renderIcon = () => {
    if (currentSrc && !hasError) {
      const imgEl = (
        <img
          src={currentSrc}
          alt={leagueName}
          onError={() => {
            if (currentSrc !== fallbackUrl && fallbackUrl) {
              setCurrentSrc(fallbackUrl);
            } else {
              setHasError(true);
            }
          }}
          referrerPolicy="no-referrer"
          style={{ width: `${size}px`, height: `${size}px` }}
          className={`object-contain shrink-0 select-none ${
            !inLightCircle && isDefaultDarkCl
              ? 'brightness-0 invert drop-shadow-[0_0_3px_rgba(255,255,255,0.4)]'
              : !inLightCircle
              ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]'
              : ''
          }`}
        />
      );

      if (inLightCircle) {
        return (
          <span
            style={{ width: `${circlePx}px`, height: `${circlePx}px` }}
            className="rounded-full bg-[#eef2f8] flex items-center justify-center shrink-0 border border-[#cbd5e1]/30 shadow-sm overflow-hidden"
          >
            {imgEl}
          </span>
        );
      }

      return imgEl;
    }

    if (inLightCircle) {
      return (
        <span
          style={{ width: `${circlePx}px`, height: `${circlePx}px` }}
          className={`rounded-full bg-[#eef2f8] flex items-center justify-center shrink-0 border border-[#cbd5e1]/30 text-[#0f172a] font-black select-none ${
            circlePx <= 15 ? 'text-[7px]' : 'text-[10px]'
          }`}
        >
          {isChampionsLeague ? '⭐' : '🏆'}
        </span>
      );
    }

    if (isChampionsLeague) {
      return (
        <span 
          style={{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.max(10, size - 2)}px` }}
          className="inline-flex items-center justify-center shrink-0 leading-none select-none text-[#f7c600] drop-shadow-[0_0_4px_rgba(247,198,0,0.5)] font-mono"
          title="Champions League"
        >
          ⭐
        </span>
      );
    }

    return null;
  };

  return (
    <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
      {renderIcon()}
      {showText && <span className="truncate">{leagueName}</span>}
    </span>
  );
};
