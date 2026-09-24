import React from 'react';

interface PneumoScanLogoProps {
  className?: string;
  size?: number | string;
  showText?: boolean;
  textSize?: 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';
}

export function PneumoScanLogo({
  className = '',
  size = 36,
  showText = false,
  textSize = 'xl'
}: PneumoScanLogoProps) {
  const pixelSize = typeof size === 'number' ? `${size}px` : size;

  const fontSizes = {
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl'
  };

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div 
        className="relative shrink-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-red-500/10 via-[#151a23] to-blue-500/10 border border-gray-800 shadow-md overflow-hidden p-1 group"
        style={{ width: pixelSize, height: pixelSize }}
      >
        <img
          src="/images/pneumoscan_lungs_logo.svg"
          alt="PneumoScan - Pulmão Vermelho e Azul"
          className="w-full h-full object-contain filter drop-shadow-[0_0_8px_rgba(59,130,246,0.3)] group-hover:scale-105 transition-transform"
          referrerPolicy="no-referrer"
        />
      </div>

      {showText && (
        <span className={`font-black tracking-tight ${fontSizes[textSize]}`}>
          <span className="text-white">Pneumo</span>
          <span className="text-blue-500">Scan</span>
        </span>
      )}
    </div>
  );
}

export default PneumoScanLogo;
