import React from 'react';

interface FestiveGarlandProps {
  className?: string;
}

/**
 * Elegant evergreen pine garland & warm fairy-light trim for header edges.
 */
export const FestiveGarland: React.FC<FestiveGarlandProps> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden select-none ${className}`}
    >
      <svg
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        className="h-6 sm:h-7 w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="garlandPine" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0E4A36" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#166534" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0E4A36" stopOpacity="0.85" />
          </linearGradient>
          <radialGradient id="bulbGold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7DC" />
            <stop offset="55%" stopColor="#E9D29A" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bulbRed" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FCA5A5" />
            <stop offset="55%" stopColor="#B91C1C" />
            <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Draped Pine Swag Curves */}
        <path
          d="M0,4 Q75,20 150,4 T300,4 T450,4 T600,4 T750,4 T900,4 T1050,4 T1200,4"
          stroke="url(#garlandPine)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M0,3 Q75,18 150,3 T300,3 T450,3 T600,3 T750,3 T900,3 T1050,3 T1200,3"
          stroke="#E9D29A"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        {/* Warm Christmas Bulbs & Holly Accents */}
        {[75, 150, 225, 300, 375, 450, 525, 600, 675, 750, 825, 900, 975, 1050, 1125].map(
          (x, i) => {
            const isCrest = x % 150 === 0;
            const y = isCrest ? 7 : 14;
            const isGold = i % 3 !== 1;
            return (
              <g key={x}>
                <circle
                  cx={x}
                  cy={y}
                  r={isGold ? 7 : 6}
                  fill={isGold ? 'url(#bulbGold)' : 'url(#bulbRed)'}
                  opacity="0.7"
                />
                <circle
                  cx={x}
                  cy={y}
                  r={isGold ? 2.6 : 2.3}
                  fill={isGold ? '#FFF4CE' : '#DC2626'}
                />
              </g>
            );
          }
        )}
      </svg>
    </div>
  );
};

/**
 * Refined evergreen & champagne-gold Christmas tree filigree motif.
 */
export const ChristmasTreeMotif: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 80"
    className={className}
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="treeGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF5D6" />
        <stop offset="50%" stopColor="#E9D29A" />
        <stop offset="100%" stopColor="#B8934A" />
      </linearGradient>
      <linearGradient id="treeGreen" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#166534" />
        <stop offset="100%" stopColor="#0B3B24" />
      </linearGradient>
    </defs>
    {/* Top Star */}
    <path
      d="M32 3L34.2 8.8L40 10L35.4 13.8L36.8 19.6L32 16.4L27.2 19.6L28.6 13.8L24 10L29.8 8.8Z"
      fill="url(#treeGold)"
    />
    {/* Layered Pine Tiers */}
    <path
      d="M32 16L45 34H19L32 16Z"
      fill="url(#treeGreen)"
      stroke="url(#treeGold)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M32 28L51 50H13L32 28Z"
      fill="url(#treeGreen)"
      stroke="url(#treeGold)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M32 42L56 66H8L32 42Z"
      fill="url(#treeGreen)"
      stroke="url(#treeGold)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {/* Trunk */}
    <rect x="28" y="66" width="8" height="10" rx="1.5" fill="#78350F" stroke="url(#treeGold)" strokeWidth="1" />
    {/* Subtle Ornaments */}
    <circle cx="32" cy="28" r="2.1" fill="#DC2626" />
    <circle cx="25" cy="43" r="2.2" fill="#E9D29A" />
    <circle cx="39" cy="45" r="2.1" fill="#DC2626" />
    <circle cx="22" cy="59" r="2.3" fill="#E9D29A" />
    <circle cx="34" cy="57" r="2.1" fill="#DC2626" />
    <circle cx="44" cy="60" r="2.2" fill="#E9D29A" />
  </svg>
);
