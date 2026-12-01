import React from 'react';

export const MiseLabelIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    title="Mise"
    className={`inline-flex items-center justify-center shrink-0 overflow-hidden select-none w-[22px] h-[10px] ${className}`}
  >
    <img
      src="/assets/aistudio/Mise-144x48_1__f85b34ee.svg"
      alt="MISE"
      draggable={false}
      className="w-[39px] h-[13px] max-w-none shrink-0 translate-y-[0.5px] object-contain opacity-65"
    />
  </span>
);

export const CoteLabelIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    title="Cote"
    className={`inline-flex items-center justify-center shrink-0 overflow-hidden select-none w-[24px] h-[10px] ${className}`}
  >
    <img
      src="/assets/aistudio/cote-144x48_f8829fa1.svg"
      alt="COTE"
      draggable={false}
      className="w-[39px] h-[13px] max-w-none shrink-0 object-contain opacity-65"
    />
  </span>
);
