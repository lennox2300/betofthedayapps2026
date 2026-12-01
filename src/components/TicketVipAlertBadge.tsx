import React from 'react';
import { useSiteConfig } from '../utils/siteBranding';

interface TicketVipAlertBadgeProps {
  onClick: () => void;
  active?: boolean;
}

/**
 * Médaillon animé « Ticket Membre VIP » (contour + solide superposés)
 * affiché devant le titre du site sur Téléphone, Tablette et PC lorsqu'un
 * Ticket VIP dernière minute est en ligne.
 */
export const TicketVipAlertBadge: React.FC<TicketVipAlertBadgeProps> = ({
  onClick,
  active = false,
}) => {
  const siteConfig = useSiteConfig();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Ticket Membre VIP en direct — Ouvrir le ticket"
      title="Ticket Membre VIP en direct disponible"
      className={`relative inline-flex items-center justify-center w-[36px] h-[36px] md:w-[44px] md:h-[44px] lg:w-[54px] lg:h-[54px] shrink-0 rounded-full cursor-pointer select-none transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbf24] ${
        active ? 'ring-2 ring-[#fbbf24]/80 ring-offset-2 ring-offset-[#09090b]' : ''
      }`}
    >
      <span className="sr-only">Ticket Membre VIP en direct</span>
      {/* Couche 1 : Contour or */}
      <img
        src={siteConfig.badges.ticketVipSealContour}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="ticket-vip-seal-contour absolute inset-0 w-full h-full object-contain pointer-events-none"
      />
      {/* Couche 2 : Médaillon or solide superposé qui clignote en alternance */}
      <img
        src={siteConfig.badges.ticketVipSealSolid}
        alt="Ticket Membre VIP"
        draggable={false}
        className="ticket-vip-seal-solid relative w-full h-full object-contain pointer-events-none"
      />
    </button>
  );
};

