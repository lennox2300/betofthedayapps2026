import React from 'react';
import { useSiteConfig } from '../utils/siteBranding';

interface BankerButtonProps {
  isLive: boolean;
  onClick: () => void;
  active?: boolean;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

/**
 * Bouton Ticket VIP (ex-Super Banker) réutilisable :
 * clignotant lorsqu'un ticket dernière minute est actif, fixe sinon.
 */
export const BankerButton: React.FC<BankerButtonProps> = ({
  isLive,
  onClick,
  active = false,
  size = 'md',
  className = '',
}) => {
  const siteConfig = useSiteConfig();

  const buttonSizeClasses =
    size === 'xs'
      ? 'min-h-[28px] px-1.5 rounded-[6px]'
      : size === 'sm'
        ? 'min-h-[30px] px-2 rounded-[8px]'
        : 'min-h-[34px] px-2.5 rounded-lg';

  const imgSizeClasses =
    size === 'xs'
      ? 'w-[86px] h-[13px]'
      : size === 'sm'
        ? 'w-[100px] h-[15px]'
        : 'w-[114px] h-[17px]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isLive ? 'Ticket VIP en direct — Ouvrir le ticket' : 'Ticket VIP'}
      title={isLive ? 'Ticket VIP LIVE disponible' : 'Ticket VIP'}
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 transition cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbf24] ${buttonSizeClasses} ${
        isLive
          ? 'banker-live-blink bg-[#0e0e11] border border-[#fbbf24]'
          : active
            ? 'bg-[#1d1d21] border border-[#fbbf24]/80'
            : 'bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] hover:border-[#fbbf24]/60'
      } ${className}`}
    >
      <span className="sr-only">{isLive ? 'Ticket VIP LIVE' : 'Ticket VIP'}</span>
      <img
        src={siteConfig.badges.ticketVipTab}
        alt="Ticket VIP"
        draggable={false}
        className={`${imgSizeClasses} max-w-none shrink-0 object-contain`}
      />
    </button>
  );
};

