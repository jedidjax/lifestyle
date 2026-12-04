import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 'md',
  showText = false,
}) => {
  const px = size === 'sm' ? 28 : size === 'lg' ? 48 : size === 'xl' ? 64 : 36;
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/assets/aistudio/IMG-20261120-WA0028_1797c014.jpg"
        alt="HPG Logo"
        referrerPolicy="no-referrer"
        style={{ width: px, height: px }}
        className="rounded-xl object-cover shadow-sm shrink-0 border border-slate-200"
      />
      {showText && (
        <div className="flex flex-col">
          <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-base">
            HPG COACH
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
            Pédagogie &amp; Encadrement
          </span>
        </div>
      )}
    </div>
  );
};
