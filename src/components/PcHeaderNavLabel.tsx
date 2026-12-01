import React from 'react';

interface PcHeaderNavLabelProps {
  src: string;
  label: string;
  active: boolean;
  widthClass: string;
}

export const PcHeaderNavLabel: React.FC<PcHeaderNavLabelProps> = ({
  src,
  label,
  active,
  widthClass,
}) => {
  return (
    <>
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className={`block ${widthClass} h-[22px] shrink-0 transition-colors ${
          active ? 'bg-[#ffcc4d]' : 'bg-white/90 group-hover:bg-white'
        }`}
        style={{
          WebkitMaskImage: `url("${src}")`,
          maskImage: `url("${src}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: '100px 24px',
          maskSize: '100px 24px',
        }}
      />
    </>
  );
};
