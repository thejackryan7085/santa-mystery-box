import React from 'react';
import type { Reward } from '../types/christmas';

interface RewardArtBadgeProps {
  imageKey: Reward['imageKey'] | null;
  size?: 'sm' | 'lg';
}

export const RewardArtBadge: React.FC<RewardArtBadgeProps> = ({
  imageKey,
  size = 'lg',
}) => {
  const isLarge = size === 'lg';
  const dim = isLarge ? 'h-24 w-24' : 'h-10 w-10';

  const paletteMap: Record<Reward['imageKey'], { from: string; to: string; accent: string }> = {
    'winter-wonderland': { from: '#991B1B', to: '#450A0A', accent: '#E9D29A' },
    'cozy-set': { from: '#881337', to: '#3B0718', accent: '#F3E3B6' },
    snowflake: { from: '#164E63', to: '#082F49', accent: '#A8DDF5' },
    aurora: { from: '#0F4C5C', to: '#102B4C', accent: '#7DD3FC' },
    'golden-bell': { from: '#78350F', to: '#451A03', accent: '#E9D29A' },
    custom: { from: '#7F1D1D', to: '#102B4C', accent: '#E9D29A' },
  };

  const p = paletteMap[imageKey || 'winter-wonderland'];

  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl border border-[#E9D29A]/50 shadow-[inset_0_1px_0_rgba(255,248,225,0.22),0_12px_36px_rgba(233,210,154,0.2)] overflow-hidden shrink-0 ${dim}`}
      style={{
        background: `radial-gradient(circle at 35% 25%, ${p.from}, ${p.to})`,
      }}
      aria-hidden="true"
    >
      {/* Metallic Rim Glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.24),transparent_65%)]" />
      <svg viewBox="0 0 64 64" className={isLarge ? 'h-16 w-16' : 'h-6 w-6'} fill="none">
        {/* Luxury Gift Box Base */}
        <rect
          x="12"
          y="26"
          width="40"
          height="28"
          rx="3"
          fill="#A11B24"
          stroke={p.accent}
          strokeWidth="1.8"
        />
        {/* Lid */}
        <rect
          x="9"
          y="18"
          width="46"
          height="10"
          rx="2.5"
          fill="#BD202B"
          stroke={p.accent}
          strokeWidth="1.8"
        />
        {/* Metallic Silver/Gold Vertical Ribbon */}
        <rect x="28" y="18" width="8" height="36" fill={p.accent} opacity="0.92" />
        {/* Ribbon Bow Loops */}
        <path
          d="M32 18C26 9 16 11 19 17C21 20 28 19 32 18Z"
          fill={p.accent}
          stroke="#FFF7E2"
          strokeWidth="1"
        />
        <path
          d="M32 18C38 9 48 11 45 17C43 20 36 19 32 18Z"
          fill={p.accent}
          stroke="#FFF7E2"
          strokeWidth="1"
        />
        {/* Glowing Halo Star */}
        <circle cx="32" cy="17" r="3.5" fill="#FFF8E7" />
        <path
          d="M52 10L53.2 13L56.2 14.2L53.2 15.4L52 18.4L50.8 15.4L47.8 14.2L50.8 13L52 10Z"
          fill="#FFF8E7"
        />
      </svg>
    </div>
  );
};
