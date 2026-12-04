import React from 'react';
import { useSiteConfig } from '../utils/siteBranding';

interface UsSportIconProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}

const SIZE_MAP: Record<NonNullable<UsSportIconProps['size']>, { box: string; img: string }> = {
  xs: { box: 'w-[15px] h-[11px]', img: 'w-[17px] h-[17px]' },
  sm: { box: 'w-[20px] h-[14px]', img: 'w-[23px] h-[23px]' },
  md: { box: 'w-[22px] h-[15px]', img: 'w-[25px] h-[25px]' },
  lg: { box: 'w-[26px] h-[18px]', img: 'w-[30px] h-[30px]' },
};

export const UsSportIcon: React.FC<UsSportIconProps> = ({
  size = 'sm',
  className = '',
  title = 'Sport US',
}) => {
  const siteConfig = useSiteConfig();
  const dims = SIZE_MAP[size];
  return (
    <span
      title={title}
      className={`inline-flex items-center justify-center shrink-0 overflow-visible select-none align-middle -translate-y-[1.5px] ${dims.box} ${className}`}
    >
      <img
        src={siteConfig.badges.usSportMenu}
        alt="US"
        draggable={false}
        className={`${dims.img} max-w-none shrink-0 object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]`}
      />
    </span>
  );
};
