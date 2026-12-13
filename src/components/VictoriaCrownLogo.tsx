import React, { useState } from 'react';
import { ASSET_PATHS } from '../constants/assets';

interface VictoriaCrownLogoProps {
  compact?: boolean;
  centered?: boolean;
  showImage?: boolean;
  brandName?: string;
  className?: string;
}

export function getVictoriaLogoUrl(): string {
  return ASSET_PATHS.victoriaLogo();
}

export const VictoriaCrownLogo: React.FC<VictoriaCrownLogoProps> = ({
  compact = false,
  centered = false,
  showImage = true,
  brandName = 'VICTORIA SMITH',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`inline-flex items-center gap-2 sm:gap-3 ${
        centered ? 'justify-center text-center' : 'justify-start'
      } select-none min-w-0 ${className}`}
    >
      {showImage && !imgError && (
        <div
          className={`shrink-0 overflow-hidden rounded-xl border border-[#E9D29A]/45 bg-[#071426] shadow-[inset_0_1px_0_rgba(233,210,154,0.25),0_6px_20px_rgba(7,20,38,0.65)] ${
            compact ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-9 w-9 sm:h-11 sm:w-11'
          }`}
        >
          <img
            src={getVictoriaLogoUrl()}
            alt="Victoria Smith crest logo"
            width={44}
            height={44}
            decoding="async"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-[50%_25%]"
            draggable={false}
          />
        </div>
      )}

      <div
        className={`inline-flex flex-col min-w-0 ${
          centered && !showImage ? 'items-center text-center' : 'items-start'
        }`}
      >
        {/* Ornate Crown Emblem when image is omitted or failed */}
        {(!showImage || imgError) && (
          <svg
            viewBox="0 0 64 32"
            className={compact ? 'h-4 w-8 mb-0.5' : 'h-5 w-10 mb-0.5'}
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="vsGoldCrown" x1="0" y1="0" x2="64" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F8FCFF" />
                <stop offset="50%" stopColor="#E9D29A" />
                <stop offset="100%" stopColor="#C8A152" />
              </linearGradient>
            </defs>
            <path
              d="M8 25L4 10L18 17L32 5L46 17L60 10L56 25H8Z"
              fill="url(#vsGoldCrown)"
              stroke="#E9D29A"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <rect x="8" y="26.5" width="48" height="2.6" rx="1.3" fill="url(#vsGoldCrown)" />
            <circle cx="32" cy="3.5" r="2" fill="#F8FCFF" />
            <circle cx="4" cy="8.5" r="1.6" fill="#E9D29A" />
            <circle cx="60" cy="8.5" r="1.6" fill="#E9D29A" />
          </svg>
        )}

        {/* Wordmark */}
        <span
          className={`font-display font-bold tracking-[0.11em] sm:tracking-[0.18em] bg-gradient-to-b from-[#F8FCFF] via-[#E9D29A] to-[#C8A152] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(233,210,154,0.22)] whitespace-nowrap ${
            compact ? 'text-[11px] sm:text-sm' : 'text-xs sm:text-[15px]'
          }`}
        >
          {brandName.trim() || 'VICTORIA SMITH'}
        </span>

        {/* Delicate snowflake hairline accent */}
        {!compact && (
          <div className="hidden sm:flex items-center gap-1.5 mt-0.5 opacity-80" aria-hidden="true">
            <span className="h-px w-5 bg-gradient-to-r from-transparent to-[#E9D29A]/60" />
            <svg viewBox="0 0 16 16" className="h-2 w-2 text-[#E9D29A]" fill="currentColor">
              <path d="M8 0L9.2 4.8L13.6 2.4L11.2 6.8L16 8L11.2 9.2L13.6 13.6L9.2 11.2L8 16L6.8 11.2L2.4 13.6L4.8 9.2L0 8L4.8 6.8L2.4 2.4L6.8 4.8L8 0Z" />
            </svg>
            <span className="h-px w-5 bg-gradient-to-l from-transparent to-[#E9D29A]/60" />
          </div>
        )}
      </div>
    </div>
  );
};
