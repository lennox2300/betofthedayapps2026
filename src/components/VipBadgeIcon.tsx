import React from 'react';
import { useSiteConfig } from '../utils/siteBranding';

interface VipBadgeIconProps {
  size?: 'xs' | 'mobile' | 'sm' | 'pc' | 'md';
  borderless?: boolean;
  className?: string;
}

const PILL_DIMS: Record<NonNullable<VipBadgeIconProps['size']>, string> = {
  xs: 'w-[34px] h-[13px] rounded-[3px]',
  mobile: 'w-[42px] h-[14px] rounded-[3px]',
  sm: 'w-[46px] h-[18px] rounded-[5px]',
  pc: 'w-[48px] h-[19px] rounded-[4px]',
  md: 'w-[56px] h-[22px] rounded-[6px]',
};

const IMG_DIMS: Record<NonNullable<VipBadgeIconProps['size']>, string> = {
  xs: 'w-[30px] h-[10px]',
  mobile: 'w-[36px] h-[12px]',
  sm: 'w-[40px] h-[14px]',
  pc: 'w-[42px] h-[14px]',
  md: 'w-[50px] h-[17px]',
};

const BORDERLESS_IMG_DIMS: Record<NonNullable<VipBadgeIconProps['size']>, string> = {
  xs: 'w-[32px] h-[11px]',
  mobile: 'w-[38px] h-[13px]',
  sm: 'w-[42px] h-[15px]',
  pc: 'w-[46px] h-[16px]',
  md: 'w-[52px] h-[18px]',
};

export const VipBadgeIcon: React.FC<VipBadgeIconProps> = ({
  size = 'mobile',
  borderless = false,
  className = '',
}) => {
  const siteConfig = useSiteConfig();
  const vipSrc = siteConfig.badges.vipMenu;

  if (borderless) {
    return (
      <span
        title="VIP"
        className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      >
        <img
          src={vipSrc}
          alt="VIP"
          draggable={false}
          className={`${BORDERLESS_IMG_DIMS[size]} max-w-none shrink-0 object-contain`}
        />
      </span>
    );
  }

  return (
    <span
      title="VIP"
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-black border border-[#fbbf24]/85 select-none ${PILL_DIMS[size]} ${className}`}
    >
      <img
        src={vipSrc}
        alt="VIP"
        draggable={false}
        className={`${IMG_DIMS[size]} max-w-none shrink-0 translate-y-[0.5px] object-contain`}
      />
    </span>
  );
};

