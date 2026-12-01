import React from 'react';
import { OutcomeCode } from '../utils/pickDisplay';

interface OutcomeStatusBadgeProps {
  code: OutcomeCode;
  variant: 'mobile' | 'pc';
  title?: string;
}

export const OutcomeStatusBadge: React.FC<OutcomeStatusBadgeProps> = ({
  code,
  variant,
  title,
}) => {
  const isMobile = variant === 'mobile';

  const containerCls = isMobile
    ? {
        W: 'bg-transparent border-0',
        L: 'bg-transparent border-0',
        V: 'text-[#94a3b8] bg-[#94a3b8]/20 border border-[#94a3b8]/55',
        P: 'text-[#fbbf24] bg-[#fbbf24]/20 border border-[#fbbf24]/60',
      }[code]
    : {
        W: 'bg-transparent border-0',
        L: 'bg-transparent border-0',
        V: 'text-[#cbd5e1] border border-[#94a3b8]/60 bg-[#94a3b8]/15',
        P: 'text-[#fbbf24] border border-[#fbbf24]/60 bg-[#fbbf24]/15',
      }[code];

  const boxDims = isMobile
    ? 'inline-flex items-center justify-center w-[20px] h-[16px] rounded-[3px] text-[9px] font-extrabold leading-none overflow-hidden shrink-0 select-none'
    : 'inline-flex items-center justify-center w-[28px] h-[26px] rounded-[7px] text-[12px] font-black overflow-hidden shrink-0 select-none';

  const imgDims = isMobile ? 'w-[54px] h-[18px]' : 'w-[72px] h-[24px]';

  if (code === 'W') {
    return (
      <span title={title || 'Gagné (Win)'} className={`${boxDims} ${containerCls}`}>
        <img
          src="/assets/aistudio/W-vert-144x48_f6ba209c.svg"
          alt="W"
          draggable={false}
          className={`${imgDims} max-w-none shrink-0 translate-y-[0.5px] object-contain`}
        />
      </span>
    );
  }

  if (code === 'L') {
    return (
      <span title={title || 'Perdu (Loss)'} className={`${boxDims} ${containerCls}`}>
        <img
          src="/assets/aistudio/L-144x48_080f7c01.svg"
          alt="L"
          draggable={false}
          className={`${imgDims} max-w-none shrink-0 object-contain`}
        />
      </span>
    );
  }

  return (
    <span title={title} className={`${boxDims} ${containerCls}`}>
      {code}
    </span>
  );
};
