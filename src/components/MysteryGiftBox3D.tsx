import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

export type BoxOpenPhase = 'idle' | 'tap' | 'anticipation' | 'burst' | 'reveal';

interface MysteryGiftBox3DProps {
  phase: BoxOpenPhase;
  onTap?: () => void;
  interactive?: boolean;
  className?: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  isStar: boolean;
}

const PARTICLE_COLORS = ['#FFF6D6', '#E9D29A', '#FFD166', '#A8DDF5', '#FFFFFF'];

export const MysteryGiftBox3D: React.FC<MysteryGiftBox3DProps> = ({
  phase,
  onTap,
  interactive = true,
  className = '',
}) => {
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<BoxOpenPhase>(phase);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // High-DPI Canvas golden particle & volumetric flare engine
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = canvas.offsetWidth || 460);
    let height = (canvas.height = canvas.offsetHeight || 460);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || 460;
      height = canvas.height = canvas.offsetHeight || 460;
    };
    window.addEventListener('resize', handleResize);

    const particles: BurstParticle[] = [];
    let lastBurstPhase: BoxOpenPhase = 'idle';
    let tick = 0;
    let rafId = 0;

    const spawnAmbient = () => {
      particles.push({
        x: width * (0.2 + Math.random() * 0.6),
        y: height * (0.35 + Math.random() * 0.45),
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.4 - Math.random() * 0.85,
        size: 1.5 + Math.random() * 2.8,
        alpha: 0.9,
        decay: 0.008 + Math.random() * 0.008,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        isStar: Math.random() > 0.72,
      });
    };

    const spawnBurstExplosion = (count: number) => {
      const originX = width * 0.5;
      const originY = height * 0.46;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI + Math.random() * Math.PI * 2;
        const speed = 2.6 + Math.random() * 8.5;
        particles.push({
          x: originX + (Math.random() - 0.5) * 34,
          y: originY + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.8,
          size: 2.2 + Math.random() * 4.5,
          alpha: 1,
          decay: 0.009 + Math.random() * 0.01,
          color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
          isStar: Math.random() > 0.55,
        });
      }
    };

    const drawStar = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.9);
      ctx.lineTo(cx + r * 0.45, cy - r * 0.45);
      ctx.lineTo(cx + r * 1.9, cy);
      ctx.lineTo(cx + r * 0.45, cy + r * 0.45);
      ctx.lineTo(cx, cy + r * 1.9);
      ctx.lineTo(cx - r * 0.45, cy + r * 0.45);
      ctx.lineTo(cx - r * 1.9, cy);
      ctx.lineTo(cx - r * 0.45, cy - r * 0.45);
      ctx.closePath();
      ctx.fill();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.025;
      const curPhase = phaseRef.current;

      if (curPhase === 'burst' && lastBurstPhase !== 'burst') {
        spawnBurstExplosion(prefersReduced ? 35 : 165);
      } else if (curPhase === 'anticipation' && lastBurstPhase !== 'anticipation') {
        spawnBurstExplosion(prefersReduced ? 15 : 45);
      }
      lastBurstPhase = curPhase;

      // Continuous rising embers/sparkles
      const spawnRate =
        curPhase === 'anticipation' ? 0.85 : curPhase === 'burst' ? 0.95 : 0.25;
      if (!prefersReduced && Math.random() < spawnRate && particles.length < 240) {
        spawnAmbient();
        if (curPhase === 'anticipation' || curPhase === 'burst') {
          spawnAmbient();
        }
      }

      // Volumetric golden light rays spilling from under the lid during anticipation & burst
      if (curPhase === 'anticipation' || curPhase === 'burst') {
        const originX = width * 0.5;
        const originY = height * 0.44;
        const rayCount = 9;
        const rayIntensity = curPhase === 'burst' ? 0.42 : 0.28;
        ctx.save();
        for (let i = 0; i < rayCount; i++) {
          const spreadAngle = -Math.PI * 0.85 + (i / (rayCount - 1)) * (Math.PI * 0.7);
          const sway = Math.sin(tick * 1.4 + i) * 0.04;
          const a = spreadAngle + sway;
          const len = curPhase === 'burst' ? width * 0.68 : width * 0.52;
          const w1 = 6;
          const w2 = curPhase === 'burst' ? 68 : 42;
          const grad = ctx.createLinearGradient(
            originX,
            originY,
            originX + Math.cos(a) * len,
            originY + Math.sin(a) * len
          );
          grad.addColorStop(0, `rgba(255, 245, 200, ${rayIntensity})`);
          grad.addColorStop(0.45, `rgba(233, 210, 154, ${rayIntensity * 0.48})`);
          grad.addColorStop(1, 'rgba(233, 210, 154, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          const px = -Math.sin(a);
          const py = Math.cos(a);
          ctx.moveTo(originX + px * w1, originY + py * w1);
          ctx.lineTo(
            originX + Math.cos(a) * len + px * w2,
            originY + Math.sin(a) * len + py * w2
          );
          ctx.lineTo(
            originX + Math.cos(a) * len - px * w2,
            originY + Math.sin(a) * len - py * w2
          );
          ctx.lineTo(originX - px * w1, originY - py * w1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (curPhase === 'burst') {
          p.vy += 0.11; // soft festive arc
        }
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        if (p.isStar) {
          drawStar(p.x, p.y, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isLidLifting = phase === 'anticipation';
  const isBurst = phase === 'burst' || phase === 'reveal';

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Strong Warm Gold Backlight Aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-2 rounded-full transition-all duration-500 blur-3xl ${
          isBurst
            ? 'bg-[radial-gradient(circle,rgba(255,244,194,0.78)_0%,rgba(233,210,154,0.42)_45%,transparent_75%)] scale-125'
            : isLidLifting
            ? 'bg-[radial-gradient(circle,rgba(255,235,173,0.65)_0%,rgba(233,210,154,0.32)_48%,transparent_75%)] scale-110'
            : 'bg-[radial-gradient(circle,rgba(233,210,154,0.38)_0%,rgba(190,30,45,0.22)_50%,transparent_75%)] scale-100'
        }`}
      />

      {/* Interactive Layered Photographic-Style Gift Box */}
      <motion.div
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? 'Tap the magical gift box to open your surprise' : undefined}
        onClick={interactive ? onTap : undefined}
        onKeyDown={(e) => {
          if (interactive && onTap && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onTap();
          }
        }}
        animate={
          phase === 'idle'
            ? { y: [0, -6, 0], scale: 1, rotate: 0 }
            : phase === 'tap'
            ? {
                scale: 1.07,
                rotate: [0, -3.5, 4, -3.5, 3, -1.5, 0],
                y: [0, -5, 2, -4, 0],
              }
            : phase === 'anticipation'
            ? {
                scale: 1.1,
                rotate: [0, -1.2, 1.2, -0.8, 0.8, 0],
                y: -4,
              }
            : { scale: 1.05, y: 8, rotate: 0 }
        }
        transition={
          phase === 'idle'
            ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
            : phase === 'tap'
            ? { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            : phase === 'anticipation'
            ? { duration: 0.5, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
        }
        whileHover={interactive && phase === 'idle' ? { scale: 1.035 } : undefined}
        whileTap={interactive && phase === 'idle' ? { scale: 0.975 } : undefined}
        className={`relative z-10 w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] rounded-3xl ${
          interactive ? 'cursor-pointer' : ''
        }`}
      >
        <svg
          viewBox="0 0 420 420"
          className="h-full w-full overflow-visible drop-shadow-[0_26px_42px_rgba(0,0,0,0.68)]"
          aria-hidden="true"
        >
          <defs>
            {/* Deep Crimson Satin Gradients with Rich Highlights & Shadows */}
            <linearGradient id="boxFrontCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D62839" />
              <stop offset="28%" stopColor="#B01524" />
              <stop offset="72%" stopColor="#7C0A16" />
              <stop offset="100%" stopColor="#4A040B" />
            </linearGradient>

            <linearGradient id="boxSideCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8A0E1B" />
              <stop offset="55%" stopColor="#5D060F" />
              <stop offset="100%" stopColor="#380207" />
            </linearGradient>

            <linearGradient id="boxSatinSheen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="32%" stopColor="#FFB8C0" stopOpacity="0.24" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
            </linearGradient>

            {/* Lid Crimson Satin */}
            <linearGradient id="lidFrontCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EA3546" />
              <stop offset="45%" stopColor="#B81626" />
              <stop offset="100%" stopColor="#6B0813" />
            </linearGradient>

            <linearGradient id="lidTopCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F24B5A" />
              <stop offset="55%" stopColor="#C71D2E" />
              <stop offset="100%" stopColor="#850C18" />
            </linearGradient>

            {/* Glossy Metallic Silver Ribbon Gradients */}
            <linearGradient id="silverRibbonMain" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="18%" stopColor="#E2E8F0" />
              <stop offset="38%" stopColor="#FFFFFF" />
              <stop offset="62%" stopColor="#CBD5E1" />
              <stop offset="85%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>

            <linearGradient id="silverRibbonSide" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="45%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            <linearGradient id="silverBowLoop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#E2E8F0" />
              <stop offset="72%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            <linearGradient id="silverBowInner" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="60%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>

            {/* Champagne Gold Foil & Tag Gradients */}
            <linearGradient id="champagneGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF7DC" />
              <stop offset="45%" stopColor="#E9D29A" />
              <stop offset="100%" stopColor="#AD8234" />
            </linearGradient>

            <radialGradient id="innerGoldEruption" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="28%" stopColor="#FFF0B8" />
              <stop offset="62%" stopColor="#E9D29A" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
            </radialGradient>

            {/* Subtle Snowflake Foil Pattern for Crimson Box */}
            <pattern id="snowflakeFoil" width="44" height="44" patternUnits="userSpaceOnUse">
              <g fill="#E9D29A" fillOpacity="0.22">
                <path d="M22 6L23.2 11.2L27.8 8.8L25.4 13.4L30.6 14.6L25.4 15.8L27.8 20.4L23.2 18L22 23.2L20.8 18L16.2 20.4L18.6 15.8L13.4 14.6L18.6 13.4L16.2 8.8L20.8 11.2Z" />
                <circle cx="6" cy="34" r="1.4" />
                <circle cx="38" cy="36" r="1.1" />
              </g>
            </pattern>
          </defs>

          {/* Ground Snow / Gold Shadow */}
          <ellipse
            cx="210"
            cy="374"
            rx="125"
            ry="20"
            fill="#020813"
            opacity="0.72"
          />
          <ellipse
            cx="210"
            cy="370"
            rx="105"
            ry="13"
            fill="#E9D29A"
            opacity={isLidLifting || isBurst ? '0.35' : '0.16'}
          />

          {/* ==================== BOX BASE (3D Perspective) ==================== */}
          <g>
            {/* Front-Left Face */}
            <polygon
              points="86,184 218,214 218,366 86,332"
              fill="url(#boxFrontCrimson)"
            />
            <polygon
              points="86,184 218,214 218,366 86,332"
              fill="url(#snowflakeFoil)"
            />
            <polygon
              points="86,184 218,214 218,366 86,332"
              fill="url(#boxSatinSheen)"
            />

            {/* Front-Right Face (Shaded Side) */}
            <polygon
              points="218,214 334,184 334,332 218,366"
              fill="url(#boxSideCrimson)"
            />
            <polygon
              points="218,214 334,184 334,332 218,366"
              fill="url(#snowflakeFoil)"
              opacity="0.6"
            />

            {/* Top Rim Cavity (Visible when lid opens!) */}
            <polygon
              points="86,184 202,156 334,184 218,214"
              fill={isLidLifting || isBurst ? '#FFF4C2' : '#4C050C'}
            />

            {/* Bottom Gold Trim */}
            <polyline
              points="86,330 218,364 334,330"
              fill="none"
              stroke="url(#champagneGold)"
              strokeWidth="3.5"
              opacity="0.85"
            />

            {/* Cast Shadow under Lid */}
            <polygon
              points="86,184 218,214 334,184 334,200 218,230 86,200"
              fill="#1E0104"
              opacity={isLidLifting || isBurst ? '0.18' : '0.52'}
            />

            {/* Glossy Silver Vertical Ribbon — Left Face */}
            <polygon
              points="136,195 168,202 168,353 136,345"
              fill="url(#silverRibbonMain)"
            />
            <line
              x1="138"
              y1="196"
              x2="138"
              y2="345"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              opacity="0.7"
            />

            {/* Glossy Silver Vertical Ribbon — Right Face */}
            <polygon
              points="262,202 294,194 294,344 262,353"
              fill="url(#silverRibbonSide)"
            />
            <line
              x1="264"
              y1="202"
              x2="264"
              y2="353"
              stroke="#F8FCFF"
              strokeWidth="1"
              opacity="0.45"
            />

            {/* Subtle Horizontal Silver Cross Band on Base */}
            <polygon
              points="86,262 218,292 218,314 86,284"
              fill="url(#silverRibbonMain)"
              opacity="0.95"
            />
            <polygon
              points="218,292 334,262 334,284 218,314"
              fill="url(#silverRibbonSide)"
              opacity="0.95"
            />

            {/* Dangling Champagne-Gold & Crimson '?' Gift Tag */}
            <motion.g
              animate={{ rotate: [-3, 3.5, -3] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '276px 212px' }}
            >
              {/* Gold Ring & String */}
              <path
                d="M276 205 C280 215, 282 222, 279 232"
                fill="none"
                stroke="url(#champagneGold)"
                strokeWidth="2.4"
              />
              <circle
                cx="276"
                cy="206"
                r="4"
                fill="none"
                stroke="url(#champagneGold)"
                strokeWidth="2"
              />

              {/* Tag Body */}
              <g transform="translate(248, 228) rotate(8)">
                <rect
                  x="0"
                  y="0"
                  width="54"
                  height="72"
                  rx="8"
                  fill="#6B0813"
                  stroke="url(#champagneGold)"
                  strokeWidth="3.5"
                />
                <rect
                  x="5"
                  y="5"
                  width="44"
                  height="62"
                  rx="5"
                  fill="none"
                  stroke="#FFF3CE"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                />
                <circle cx="27" cy="11" r="3" fill="url(#champagneGold)" />
                <text
                  x="27"
                  y="50"
                  textAnchor="middle"
                  fill="url(#champagneGold)"
                  fontFamily="Cinzel, Georgia, serif"
                  fontWeight="800"
                  fontSize="38"
                >
                  ?
                </text>
              </g>
            </motion.g>
          </g>

          {/* ==================== WARM GOLD LIGHT SPILL FROM UNDER LID ==================== */}
          {(isLidLifting || isBurst) && (
            <motion.g
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: isBurst ? 1 : 0.88,
                scale: isBurst ? 1.28 : 1.05,
              }}
              transition={{ duration: 0.45 }}
              style={{ transformOrigin: '210px 185px' }}
            >
              <ellipse cx="210" cy="182" rx="145" ry="78" fill="url(#innerGoldEruption)" />
              <polygon
                points="82,184 205,154 338,184 218,216"
                fill="#FFFCE6"
                opacity="0.92"
              />
            </motion.g>
          )}

          {/* ==================== SEPARABLE LID + BIG GLOSSY SILVER BOW ==================== */}
          <motion.g
            animate={
              isBurst
                ? { y: -175, x: -16, rotate: -22, opacity: 0, scale: 0.9 }
                : isLidLifting
                ? { y: -38, x: -4, rotate: -7, opacity: 1 }
                : { y: 0, x: 0, rotate: 0, opacity: 1 }
            }
            transition={
              isBurst
                ? { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
                : { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
            }
            style={{ transformOrigin: '210px 180px' }}
          >
            {/* Lid Top Plane */}
            <polygon
              points="74,158 206,126 346,158 218,190"
              fill="url(#lidTopCrimson)"
            />
            <polygon
              points="74,158 206,126 346,158 218,190"
              fill="url(#snowflakeFoil)"
            />

            {/* Lid Front-Left Lip */}
            <polygon
              points="74,158 218,190 218,224 74,190"
              fill="url(#lidFrontCrimson)"
            />
            {/* Lid Front-Right Lip */}
            <polygon
              points="218,190 346,158 346,190 218,224"
              fill="url(#boxSideCrimson)"
            />

            {/* Lid Gold Edge Piping */}
            <polyline
              points="74,158 218,190 346,158"
              fill="none"
              stroke="url(#champagneGold)"
              strokeWidth="2.5"
              opacity="0.7"
            />
            <polyline
              points="74,190 218,224 346,190"
              fill="none"
              stroke="url(#champagneGold)"
              strokeWidth="2.5"
              opacity="0.85"
            />

            {/* Silver Ribbons Wrapping Lid Top & Sides */}
            <polygon
              points="126,170 160,178 294,145 262,138"
              fill="url(#silverRibbonMain)"
            />
            <polygon
              points="126,170 160,178 160,210 126,202"
              fill="url(#silverRibbonMain)"
            />
            <polygon
              points="122,145 156,138 298,170 264,178"
              fill="url(#silverRibbonMain)"
            />
            <polygon
              points="264,178 298,170 298,202 264,210"
              fill="url(#silverRibbonSide)"
            />

            {/* Big Sculpted Glossy Silver Satin Bow */}
            <g transform="translate(210, 142)">
              {/* Soft shadow beneath bow */}
              <ellipse cx="0" cy="14" rx="54" ry="12" fill="#2A0308" opacity="0.45" />

              {/* Left & Right Draped Ribbon Tails */}
              <path
                d="M-12 6 C-34 22, -62 34, -84 52 L-66 56 L-56 68 C-38 46, -18 28, -4 14 Z"
                fill="url(#silverRibbonMain)"
                stroke="#64748B"
                strokeWidth="1"
              />
              <path
                d="M12 6 C34 22, 62 34, 84 52 L66 56 L56 68 C38 46, 18 28, 4 14 Z"
                fill="url(#silverRibbonSide)"
                stroke="#475569"
                strokeWidth="1"
              />

              {/* Back Upper Loops */}
              <path
                d="M-4 -4 C-34 -56, -78 -48, -62 -14 C-50 4, -22 4, -4 -4 Z"
                fill="url(#silverBowInner)"
              />
              <path
                d="M4 -4 C34 -56, 78 -48, 62 -14 C50 4, 22 4, 4 -4 Z"
                fill="url(#silverBowInner)"
              />

              {/* Main Front Left Satin Loop */}
              <path
                d="M-6 -2 C-42 -58, -104 -32, -84 6 C-68 32, -26 16, -6 4 Z"
                fill="url(#silverBowLoop)"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              {/* Main Front Right Satin Loop */}
              <path
                d="M6 -2 C42 -58, 104 -32, 84 6 C68 32, 26 16, 6 4 Z"
                fill="url(#silverBowLoop)"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />

              {/* Secondary Inner Highlight Loops */}
              <path
                d="M-5 -6 C-24 -52, -52 -46, -42 -18 C-34 -2, -14 -2, -5 -6 Z"
                fill="url(#silverBowLoop)"
                stroke="#F8FCFF"
                strokeWidth="1"
              />
              <path
                d="M5 -6 C24 -52, 52 -46, 42 -18 C34 -2, 14 -2, 5 -6 Z"
                fill="url(#silverBowLoop)"
                stroke="#F8FCFF"
                strokeWidth="1"
              />

              {/* Center Sculpted Knot */}
              <rect
                x="-16"
                y="-14"
                width="32"
                height="28"
                rx="11"
                fill="url(#silverBowLoop)"
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
              <ellipse cx="-4" cy="-5" rx="6" ry="3.5" fill="#FFFFFF" opacity="0.85" />
            </g>
          </motion.g>
        </svg>
      </motion.div>

      {/* Canvas Golden Particle Explosion & Volumetric Light Rays Overlay */}
      <canvas
        ref={particleCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-22%] z-20 h-[144%] w-[144%]"
      />
    </div>
  );
};
