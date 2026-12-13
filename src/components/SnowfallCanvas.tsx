import React, { useEffect, useRef } from 'react';

interface SnowfallCanvasProps {
  density?: number;
  withGoldSparkles?: boolean;
  className?: string;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  gold: boolean;
  phase: number;
}

export const SnowfallCanvas: React.FC<SnowfallCanvasProps> = ({
  density = 68,
  withGoldSparkles = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const syncSize = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.offsetWidth || window.innerWidth;
      height = canvas.offsetHeight || window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    window.addEventListener('resize', syncSize, { passive: true });

    const isMobileViewport = width < 640;
    const targetDensity = isMobileViewport
      ? Math.min(density, 42)
      : Math.min(density, 68);
    const count = prefersReduced ? Math.min(20, targetDensity) : targetDensity;

    const flakes: Flake[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.1 + 0.85,
      vx: (Math.random() - 0.5) * 0.35,
      vy: Math.random() * 0.75 + 0.3,
      alpha: Math.random() * 0.55 + 0.25,
      gold: withGoldSparkles && i % 7 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;
    let paused = typeof document !== 'undefined' && document.hidden;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.014;

      for (const f of flakes) {
        if (!prefersReduced) {
          f.x += f.vx + Math.sin(tick + f.phase) * 0.22;
          f.y += f.vy;

          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;
        }

        if (f.gold) {
          const glowAlpha = f.alpha * (0.62 + 0.34 * Math.sin(tick * 1.6 + f.phase));
          // Lightweight outer golden bokeh halo (avoids expensive shadowBlur on mid-range mobile GPUs)
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(233, 210, 154, ${(glowAlpha * 0.18).toFixed(2)})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 1.05, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(249, 232, 186, ${glowAlpha.toFixed(2)})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(248, 252, 255, ${(f.alpha * 0.88).toFixed(2)})`;
          ctx.fill();
        }
      }

      if (!prefersReduced && !paused) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibilityChange = () => {
      paused = document.hidden;
      if (!paused && !prefersReduced) {
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    drawFrame();

    return () => {
      window.removeEventListener('resize', syncSize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [density, withGoldSparkles]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className}`}
    />
  );
};
