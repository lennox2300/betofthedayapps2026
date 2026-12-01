import React from 'react';

interface MobileBottomNavLabelProps {
  src: string;
  label: string;
  active: boolean;
}

export const MobileBottomNavLabel: React.FC<MobileBottomNavLabelProps> = ({
  src,
  label,
  active,
}) => {
  return (
    <>
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className={`block w-[74px] h-[22px] shrink-0 transition-colors ${
          active ? 'bg-[#ffcc4d]' : 'bg-white/90 group-hover:bg-white'
        }`}
        style={{
          WebkitMaskImage: `url("${src}")`,
          maskImage: `url("${src}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
        }}
      />
    </>
  );
};
