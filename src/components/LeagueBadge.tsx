import React, { useState } from 'react';
import { getLeagueLogoUrl } from '../utils/logoUtils';

interface LeagueBadgeProps {
  leagueName: string;
  size?: number;
  className?: string;
  showText?: boolean;
}

export const LeagueBadge: React.FC<LeagueBadgeProps> = ({ 
  leagueName, 
  size = 14, 
  className = "", 
  showText = true 
}) => {
  const [error, setError] = useState(false);
  const logoUrl = getLeagueLogoUrl(leagueName);

  if (!leagueName) return null;

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {logoUrl && !error && (
        <img
          src={logoUrl}
          alt={leagueName}
          onError={() => setError(true)}
          referrerPolicy="no-referrer"
          style={{ width: `${size}px`, height: `${size}px` }}
          className="object-contain filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] shrink-0 select-none"
        />
      )}
      {showText && <span className="truncate">{leagueName}</span>}
    </span>
  );
};
