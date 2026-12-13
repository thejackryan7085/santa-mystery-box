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

const PARTICLE_COLORS = ['#FFF8E1', '#E9D29A', '#F6DF9F', '#D4A853', '#A8DDF5'];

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

  // Lightweight GPU-friendly Canvas golden particle & volumetric ray burst engine (no shadowBlur per particle)
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 420;
    let height = 420;
    let dpr = 1;

    const syncSize = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.offsetWidth || 420;
      height = canvas.offsetHeight || 420;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    window.addEventListener('resize', syncSize, { passive: true });

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const maxParticles = isMobile ? 110 : 180;
    const particles: BurstParticle[] = [];
    let lastBurstPhase: BoxOpenPhase = 'idle';
    let tick = 0;
    let rafId = 0;
    let paused = typeof document !== 'undefined' && document.hidden;

    const spawnAmbient = () => {
      particles.push({
        x: width * (0.24 + Math.random() * 0.52),
        y: height * (0.4 + Math.random() * 0.4),
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.45 - Math.random() * 0.85,
        size: 1.4 + Math.random() * 2.4,
        alpha: 0.85,
        decay: 0.009 + Math.random() * 0.009,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        isStar: Math.random() > 0.7,
      });
    };

    const spawnBurstExplosion = (count: number) => {
      const originX = width * 0.5;
      const originY = height * 0.45;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const speed = 2.4 + Math.random() * 6.8;
        particles.push({
          x: originX + (Math.random() - 0.5) * 42,
          y: originY + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1) * 0.75,
          vy: -Math.abs(Math.sin(angle) * speed) - 1.4,
          size: 2 + Math.random() * 3.8,
          alpha: 1,
          decay: 0.008 + Math.random() * 0.009,
          color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
          isStar: Math.random() > 0.52,
        });
      }
    };

    const drawStar = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.9);
      ctx.lineTo(cx + r * 0.42, cy - r * 0.42);
      ctx.lineTo(cx + r * 1.9, cy);
      ctx.lineTo(cx + r * 0.42, cy + r * 0.42);
      ctx.lineTo(cx, cy + r * 1.9);
      ctx.lineTo(cx - r * 0.42, cy + r * 0.42);
      ctx.lineTo(cx - r * 1.9, cy);
      ctx.lineTo(cx - r * 0.42, cy - r * 0.42);
      ctx.closePath();
      ctx.fill();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.025;
      const curPhase = phaseRef.current;

      if (curPhase === 'burst' && lastBurstPhase !== 'burst') {
        spawnBurstExplosion(prefersReduced ? 24 : isMobile ? 75 : 120);
      } else if (curPhase === 'anticipation' && lastBurstPhase !== 'anticipation') {
        spawnBurstExplosion(prefersReduced ? 10 : isMobile ? 28 : 42);
      }
      lastBurstPhase = curPhase;

      const spawnRate =
        curPhase === 'anticipation' ? 0.72 : curPhase === 'burst' ? 0.9 : 0.22;
      if (!prefersReduced && Math.random() < spawnRate && particles.length < maxParticles) {
        spawnAmbient();
        if (curPhase === 'burst' && particles.length < maxParticles) {
          spawnAmbient();
        }
      }

      // Volumetric warm golden rays rising from inside the hinged lid
      if (curPhase === 'anticipation' || curPhase === 'burst') {
        const originX = width * 0.5;
        const originY = height * 0.44;
        const rayCount = 7;
        const rayIntensity = curPhase === 'burst' ? 0.46 : 0.3;
        ctx.save();
        for (let i = 0; i < rayCount; i++) {
          const spreadAngle = -Math.PI * 0.84 + (i / (rayCount - 1)) * (Math.PI * 0.68);
          const sway = Math.sin(tick * 1.3 + i) * 0.035;
          const a = spreadAngle + sway;
          const len = curPhase === 'burst' ? width * 0.64 : width * 0.48;
          const w1 = 7;
          const w2 = curPhase === 'burst' ? 62 : 38;
          const grad = ctx.createLinearGradient(
            originX,
            originY,
            originX + Math.cos(a) * len,
            originY + Math.sin(a) * len
          );
          grad.addColorStop(0, `rgba(255, 248, 214, ${rayIntensity})`);
          grad.addColorStop(0.45, `rgba(233, 210, 154, ${rayIntensity * 0.46})`);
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
          p.vy += 0.04; // gentle upward float deceleration
        }
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const safeAlpha = Math.max(0, p.alpha);
        // Lightweight outer glow disc (avoids slow shadowBlur on Android)
        ctx.globalAlpha = safeAlpha * 0.24;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = safeAlpha;
        if (p.isStar) {
          drawStar(p.x, p.y, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (!paused) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(render);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    render();

    return () => {
      window.removeEventListener('resize', syncSize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isTapShake = phase === 'tap';
  const isRibbonLoosened = phase === 'anticipation' || phase === 'burst' || phase === 'reveal';
  const isLidHingedOpen = phase === 'anticipation';
  const isBurst = phase === 'burst' || phase === 'reveal';

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Soft Studio Warm Golden Backlight & Ground Bloom */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full blur-3xl transition-all duration-700 ${
          isBurst
            ? 'bg-[radial-gradient(circle,rgba(255,244,196,0.72)_0%,rgba(233,210,154,0.36)_46%,transparent_75%)] scale-125 opacity-100'
            : isLidHingedOpen
            ? 'bg-[radial-gradient(circle,rgba(255,236,178,0.58)_0%,rgba(233,210,154,0.28)_48%,transparent_75%)] scale-110 opacity-95'
            : 'bg-[radial-gradient(circle,rgba(233,210,154,0.34)_0%,rgba(136,19,27,0.18)_48%,transparent_74%)] scale-100 opacity-90'
        }`}
      />

      {/* Interactive 3D Deep Red Velvet & Champagne Gold Gift Box */}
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
            ? { y: [0, -7, 0], scale: 1, rotate: 0 }
            : isTapShake
            ? {
                scale: 1.04,
                rotate: [0, -3.2, 3.6, -2.8, 2.4, -1.2, 0],
                y: [0, -5, 2, -4, 0],
              }
            : isLidHingedOpen
            ? {
                scale: 1.07,
                rotate: [0, -1, 1, -0.6, 0.6, 0],
                y: -4,
              }
            : { scale: 1.06, y: 4, rotate: 0 }
        }
        transition={
          phase === 'idle'
            ? { duration: 4.6, repeat: Infinity, ease: 'easeInOut' }
            : isTapShake
            ? { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            : isLidHingedOpen
            ? { duration: 0.55, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
        }
        whileHover={interactive && phase === 'idle' ? { scale: 1.035 } : undefined}
        whileTap={interactive && phase === 'idle' ? { scale: 0.975 } : undefined}
        style={{ willChange: 'transform' }}
        className={`relative z-10 w-[250px] h-[250px] sm:w-[320px] sm:h-[320px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] rounded-3xl ${
          interactive ? 'cursor-pointer' : ''
        }`}
      >
        <svg
          viewBox="0 0 420 420"
          className="h-full w-full overflow-visible drop-shadow-[0_24px_38px_rgba(3,8,18,0.75)]"
          aria-hidden="true"
        >
          <defs>
            {/* Deep Red Velvet Lighting Gradients (Studio Softbox + Velvet Falloff) */}
            <linearGradient id="velvetFront" x1="8%" y1="0%" x2="95%" y2="100%">
              <stop offset="0%" stopColor="#B81929" />
              <stop offset="32%" stopColor="#8A0D1A" />
              <stop offset="72%" stopColor="#5C050F" />
              <stop offset="100%" stopColor="#350207" />
            </linearGradient>

            <linearGradient id="velvetSide" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6D0813" />
              <stop offset="55%" stopColor="#46030A" />
              <stop offset="100%" stopColor="#260104" />
            </linearGradient>

            {/* Velvet Nap Radial Highlight for Luxurious Tactile Plushness */}
            <radialGradient id="velvetSheen" cx="32%" cy="22%" r="72%">
              <stop offset="0%" stopColor="#FF9CA6" stopOpacity="0.24" />
              <stop offset="48%" stopColor="#E11D48" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#1A0103" stopOpacity="0.34" />
            </radialGradient>

            {/* Lid Velvet Gradients */}
            <linearGradient id="velvetLidFront" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D42234" />
              <stop offset="45%" stopColor="#930E1C" />
              <stop offset="100%" stopColor="#51040C" />
            </linearGradient>

            <linearGradient id="velvetLidTop" x1="10%" y1="5%" x2="92%" y2="95%">
              <stop offset="0%" stopColor="#E6394B" />
              <stop offset="52%" stopColor="#A61221" />
              <stop offset="100%" stopColor="#680610" />
            </linearGradient>

            {/* Rich Brushed Champagne-Gold Metallic Ribbon Gradients */}
            <linearGradient id="goldRibbonMain" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A67B2E" />
              <stop offset="18%" stopColor="#E9D29A" />
              <stop offset="38%" stopColor="#FFF7DE" />
              <stop offset="62%" stopColor="#DFBA6D" />
              <stop offset="84%" stopColor="#9C7126" />
              <stop offset="100%" stopColor="#C9A253" />
            </linearGradient>

            <linearGradient id="goldRibbonSide" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E9D29A" />
              <stop offset="45%" stopColor="#C39848" />
              <stop offset="100%" stopColor="#7C5619" />
            </linearGradient>

            <linearGradient id="goldBowLoop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFBEF" />
              <stop offset="28%" stopColor="#F3DFAF" />
              <stop offset="68%" stopColor="#C89B48" />
              <stop offset="100%" stopColor="#7D581B" />
            </linearGradient>

            <linearGradient id="goldBowInner" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#593B0E" />
              <stop offset="55%" stopColor="#966C24" />
              <stop offset="100%" stopColor="#E9D29A" />
            </linearGradient>

            <linearGradient id="champagneFoil" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF7DC" />
              <stop offset="45%" stopColor="#E9D29A" />
              <stop offset="100%" stopColor="#A97D2E" />
            </linearGradient>

            {/* Warm Interior Light Eruption */}
            <radialGradient id="innerGoldEruption" cx="50%" cy="56%" r="56%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="26%" stopColor="#FFF3C4" />
              <stop offset="62%" stopColor="#E9D29A" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
            </radialGradient>

            {/* Soft Elliptical Shadow + Warm Floor Glow */}
            <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#020712" stopOpacity="0.82" />
              <stop offset="62%" stopColor="#020712" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#020712" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="floorGoldGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E9D29A" stopOpacity="0.42" />
              <stop offset="58%" stopColor="#E9D29A" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E9D29A" stopOpacity="0" />
            </radialGradient>

            {/* Subtle Gold Snowflake Foil Pattern on Deep Red Velvet */}
            <pattern id="goldSnowflakeFoil" width="48" height="48" patternUnits="userSpaceOnUse">
              <g fill="#E9D29A" fillOpacity="0.24">
                <path d="M24 7L25.1 12.2L29.6 9.8L27.2 14.3L32.4 15.4L27.2 16.5L29.6 21L25.1 18.6L24 23.8L22.9 18.6L18.4 21L20.8 16.5L15.6 15.4L20.8 14.3L18.4 9.8L22.9 12.2Z" />
                <circle cx="8" cy="36" r="1.2" />
                <circle cx="40" cy="38" r="1" />
              </g>
            </pattern>
          </defs>

          {/* Soft Elliptical Ground Shadow + Warm Golden Floor Glow */}
          <ellipse cx="210" cy="376" rx="146" ry="25" fill="url(#floorShadow)" />
          <ellipse
            cx="210"
            cy="372"
            rx="124"
            ry="16"
            fill="url(#floorGoldGlow)"
            opacity={isLidHingedOpen || isBurst ? '1' : '0.68'}
          />

          {/* ==================== VELVET BOX BASE (3D Perspective) ==================== */}
          <g>
            {/* Front-Left Velvet Face */}
            <polygon points="86,184 218,214 218,366 86,332" fill="url(#velvetFront)" />
            <polygon points="86,184 218,214 218,366 86,332" fill="url(#goldSnowflakeFoil)" />
            <polygon points="86,184 218,214 218,366 86,332" fill="url(#velvetSheen)" />

            {/* Front-Right Velvet Face (Shaded Side) */}
            <polygon points="218,214 334,184 334,332 218,366" fill="url(#velvetSide)" />
            <polygon
              points="218,214 334,184 334,332 218,366"
              fill="url(#goldSnowflakeFoil)"
              opacity="0.55"
            />

            {/* Crisp Corner Studio Rim Highlight */}
            <line
              x1="218"
              y1="214"
              x2="218"
              y2="365"
              stroke="#FFB3BA"
              strokeWidth="1.2"
              strokeOpacity="0.28"
            />

            {/* Interior Rim Cavity (Illuminates when hinged lid opens!) */}
            <polygon
              points="86,184 202,156 334,184 218,214"
              fill={isLidHingedOpen || isBurst ? '#FFF6CC' : '#320208'}
            />

            {/* Bottom Champagne-Gold Bevel Trim */}
            <polyline
              points="86,331 218,365 334,331"
              fill="none"
              stroke="url(#champagneFoil)"
              strokeWidth="3"
              opacity="0.9"
            />

            {/* Soft Ambient Occlusion Shadow Beneath Lid Overhang */}
            <polygon
              points="86,184 218,214 334,184 334,202 218,232 86,202"
              fill="#190003"
              opacity={isLidHingedOpen || isBurst ? '0.16' : '0.56'}
            />

            {/* Brushed Champagne-Gold Vertical Ribbon — Left Face */}
            <polygon points="136,195 168,202 168,353 136,345" fill="url(#goldRibbonMain)" />
            <line
              x1="138"
              y1="196"
              x2="138"
              y2="345"
              stroke="#FFFBEF"
              strokeWidth="1.2"
              opacity="0.65"
            />

            {/* Brushed Champagne-Gold Vertical Ribbon — Right Face */}
            <polygon points="262,202 294,194 294,344 262,353" fill="url(#goldRibbonSide)" />
            <line
              x1="264"
              y1="202"
              x2="264"
              y2="353"
              stroke="#FFF7DE"
              strokeWidth="1"
              opacity="0.45"
            />

            {/* Horizontal Champagne-Gold Cross Band (Loosens slightly when ribbon unfastens) */}
            <motion.g
              animate={
                isRibbonLoosened
                  ? { y: 12, opacity: 0.25 }
                  : { y: 0, opacity: 0.96 }
              }
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <polygon points="86,262 218,292 218,314 86,284" fill="url(#goldRibbonMain)" />
              <polygon points="218,292 334,262 334,284 218,314" fill="url(#goldRibbonSide)" />
            </motion.g>

            {/* Dangling Champagne-Gold & Velvet '?' Keepsake Tag */}
            <motion.g
              animate={{ rotate: [-2.8, 3.2, -2.8] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '276px 212px' }}
            >
              <path
                d="M276 205 C280 215, 282 222, 279 232"
                fill="none"
                stroke="url(#champagneFoil)"
                strokeWidth="2.4"
              />
              <circle
                cx="276"
                cy="206"
                r="4"
                fill="none"
                stroke="url(#champagneFoil)"
                strokeWidth="2"
              />

              <g transform="translate(248, 228) rotate(7)">
                <rect
                  x="0"
                  y="0"
                  width="54"
                  height="72"
                  rx="8"
                  fill="#5A050E"
                  stroke="url(#champagneFoil)"
                  strokeWidth="3.2"
                />
                <rect
                  x="5"
                  y="5"
                  width="44"
                  height="62"
                  rx="5"
                  fill="none"
                  stroke="#FFF4D1"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                />
                <circle cx="27" cy="11" r="3" fill="url(#champagneFoil)" />
                <text
                  x="27"
                  y="50"
                  textAnchor="middle"
                  fill="url(#champagneFoil)"
                  fontFamily="Cinzel, Georgia, serif"
                  fontWeight="800"
                  fontSize="38"
                >
                  ?
                </text>
              </g>
            </motion.g>
          </g>

          {/* ==================== WARM GOLD LIGHT ERUPTION FROM INSIDE BOX ==================== */}
          {(isLidHingedOpen || isBurst) && (
            <motion.g
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: isBurst ? 1 : 0.9,
                scale: isBurst ? 1.32 : 1.06,
              }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '210px 185px' }}
            >
              <ellipse cx="210" cy="182" rx="148" ry="82" fill="url(#innerGoldEruption)" />
              <polygon
                points="82,184 205,154 338,184 218,216"
                fill="#FFFCE8"
                opacity="0.94"
              />
            </motion.g>
          )}

          {/* ==================== HINGED DEEP RED VELVET LID ==================== */}
          <motion.g
            animate={
              isBurst
                ? { y: -168, x: -24, rotate: -34, opacity: 0, scale: 0.92 }
                : isLidHingedOpen
                ? { y: -44, x: -12, rotate: -22, opacity: 1 }
                : { y: 0, x: 0, rotate: 0, opacity: 1 }
            }
            transition={
              isBurst
                ? { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
                : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformOrigin: '206px 142px' }}
          >
            {/* Lid Top Velvet Plane */}
            <polygon points="74,158 206,126 346,158 218,190" fill="url(#velvetLidTop)" />
            <polygon points="74,158 206,126 346,158 218,190" fill="url(#goldSnowflakeFoil)" />

            {/* Lid Front-Left Lip */}
            <polygon points="74,158 218,190 218,224 74,190" fill="url(#velvetLidFront)" />
            {/* Lid Front-Right Lip */}
            <polygon points="218,190 346,158 346,190 218,224" fill="url(#velvetSide)" />

            {/* Lid Champagne-Gold Piping */}
            <polyline
              points="74,158 218,190 346,158"
              fill="none"
              stroke="url(#champagneFoil)"
              strokeWidth="2.4"
              opacity="0.78"
            />
            <polyline
              points="74,190 218,224 346,190"
              fill="none"
              stroke="url(#champagneFoil)"
              strokeWidth="2.4"
              opacity="0.92"
            />

            {/* Champagne-Gold Cross Ribbons on Lid (Loosen & Lift First!) */}
            <motion.g
              animate={
                isRibbonLoosened
                  ? { y: -42, scale: 1.06, opacity: 0 }
                  : { y: 0, scale: 1, opacity: 1 }
              }
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '210px 160px' }}
            >
              <polygon points="126,170 160,178 294,145 262,138" fill="url(#goldRibbonMain)" />
              <polygon points="126,170 160,178 160,210 126,202" fill="url(#goldRibbonMain)" />
              <polygon points="122,145 156,138 298,170 264,178" fill="url(#goldRibbonMain)" />
              <polygon points="264,178 298,170 298,202 264,210" fill="url(#goldRibbonSide)" />
            </motion.g>

            {/* Sculpted Champagne-Gold Satin Bow (Loosens & Lifts Away Before Lid Hinges) */}
            <motion.g
              animate={
                isRibbonLoosened
                  ? { y: -56, scale: 1.1, rotate: -8, opacity: 0 }
                  : { y: 0, scale: 1, rotate: 0, opacity: 1 }
              }
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '210px 142px' }}
            >
              <g transform="translate(210, 142)">
                {/* Soft shadow beneath bow */}
                <ellipse cx="0" cy="14" rx="54" ry="12" fill="#250206" opacity="0.5" />

                {/* Left & Right Draped Satin Ribbon Tails */}
                <path
                  d="M-12 6 C-34 22, -62 34, -84 52 L-66 56 L-56 68 C-38 46, -18 28, -4 14 Z"
                  fill="url(#goldRibbonMain)"
                  stroke="#8F6722"
                  strokeWidth="1"
                />
                <path
                  d="M12 6 C34 22, 62 34, 84 52 L66 56 L56 68 C38 46, 18 28, 4 14 Z"
                  fill="url(#goldRibbonSide)"
                  stroke="#7A5418"
                  strokeWidth="1"
                />

                {/* Back Upper Loops */}
                <path
                  d="M-4 -4 C-34 -56, -78 -48, -62 -14 C-50 4, -22 4, -4 -4 Z"
                  fill="url(#goldBowInner)"
                />
                <path
                  d="M4 -4 C34 -56, 78 -48, 62 -14 C50 4, 22 4, 4 -4 Z"
                  fill="url(#goldBowInner)"
                />

                {/* Main Front Left Satin Loop */}
                <path
                  d="M-6 -2 C-42 -58, -104 -32, -84 6 C-68 32, -26 16, -6 4 Z"
                  fill="url(#goldBowLoop)"
                  stroke="#FFFBEF"
                  strokeWidth="1.2"
                />
                {/* Main Front Right Satin Loop */}
                <path
                  d="M6 -2 C42 -58, 104 -32, 84 6 C68 32, 26 16, 6 4 Z"
                  fill="url(#goldBowLoop)"
                  stroke="#FFFBEF"
                  strokeWidth="1.2"
                />

                {/* Secondary Inner Highlight Loops */}
                <path
                  d="M-5 -6 C-24 -52, -52 -46, -42 -18 C-34 -2, -14 -2, -5 -6 Z"
                  fill="url(#goldBowLoop)"
                  stroke="#FFFDF4"
                  strokeWidth="1"
                />
                <path
                  d="M5 -6 C24 -52, 52 -46, 42 -18 C34 -2, 14 -2, 5 -6 Z"
                  fill="url(#goldBowLoop)"
                  stroke="#FFFDF4"
                  strokeWidth="1"
                />

                {/* Center Sculpted Knot */}
                <rect
                  x="-16"
                  y="-14"
                  width="32"
                  height="28"
                  rx="11"
                  fill="url(#goldBowLoop)"
                  stroke="#FFFBEF"
                  strokeWidth="1.4"
                />
                <ellipse cx="-4" cy="-5" rx="6" ry="3.5" fill="#FFFFFF" opacity="0.82" />
              </g>
            </motion.g>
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
