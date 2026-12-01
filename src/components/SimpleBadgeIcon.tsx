import React from 'react';

interface SimpleBadgeIconProps {
  size?: 'mobile' | 'pc';
  className?: string;
}

export const SimpleBadgeIcon: React.FC<SimpleBadgeIconProps> = ({
  size = 'mobile',
  className = '',
}) => {
  const pillDims =
    size === 'pc'
      ? 'w-[48px] h-[19px] rounded-[4px]'
      : 'w-[42px] h-[14px] rounded-[3px]';
  const imgDims =
    size === 'pc'
      ? 'w-[48px] h-[16px]'
      : 'w-[42px] h-[14px]';

  return (
    <span
      title="Simple"
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#070709]/60 border border-[#313137] select-none ${pillDims} ${className}`}
    >
      <img
        src="/assets/aistudio/Simple-144x48_1__eb2c5a65.svg"
        alt="Simple"
        draggable={false}
        className={`${imgDims} max-w-none shrink-0 object-contain opacity-70`}
      />
    </span>
  );
};
