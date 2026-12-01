import React from 'react';

interface PublicBadgeIconProps {
  size?: 'mobile' | 'pc';
  className?: string;
}

export const PublicBadgeIcon: React.FC<PublicBadgeIconProps> = ({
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
      title="Public"
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-white/15 border border-white/40 select-none ${pillDims} ${className}`}
    >
      <img
        src="/assets/aistudio/Public-144x48_1__777ed6fc.svg"
        alt="Public"
        draggable={false}
        className={`${imgDims} max-w-none shrink-0 object-contain`}
      />
    </span>
  );
};
