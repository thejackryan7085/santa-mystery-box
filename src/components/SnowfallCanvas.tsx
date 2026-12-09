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
  density = 85,
  withGoldSparkles = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const count = prefersReduced ? Math.min(25, density) : density;
    const flakes: Flake[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.4 + 0.8,
      vx: (Math.random() - 0.5) * 0.45,
      vy: Math.random() * 0.9 + 0.35,
      alpha: Math.random() * 0.65 + 0.25,
      gold: withGoldSparkles && i % 7 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.015;

      for (const f of flakes) {
        if (!prefersReduced) {
          f.x += f.vx + Math.sin(tick + f.phase) * 0.25;
          f.y += f.vy;

          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        if (f.gold) {
          const glowAlpha = f.alpha * (0.65 + 0.35 * Math.sin(tick * 2 + f.phase));
          ctx.fillStyle = `rgba(233, 210, 154, ${glowAlpha.toFixed(2)})`;
          ctx.shadowColor = 'rgba(233, 210, 154, 0.85)';
          ctx.shadowBlur = 8;
        } else {
          ctx.fillStyle = `rgba(248, 252, 255, ${f.alpha.toFixed(2)})`;
          ctx.shadowColor = 'rgba(168, 221, 245, 0.4)';
          ctx.shadowBlur = 4;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [density, withGoldSparkles]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
