import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion';

interface SnowfallProps {
  className?: string;
  density?: number;
  seed?: number;
  maxSize?: number;
  opacity?: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
}

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft, slow snowfall used behind the site sections. Pauses when off-screen. */
export default function Snowfall({
  className = '',
  density = 70,
  seed = 1225,
  maxSize = 2.8,
  opacity = 0.75,
}: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rng = rand(seed);
    const flakes: Flake[] = Array.from({ length: density }, () => ({
      x: rng(),
      y: rng(),
      r: 0.7 + Math.pow(rng(), 1.8) * maxSize,
      speed: 0.012 + rng() * 0.028,
      sway: 0.006 + rng() * 0.02,
      phase: rng() * Math.PI * 2,
      alpha: 0.3 + rng() * 0.55,
    }));

    let width = 1;
    let height = 1;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let last = 0;
    const started = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    const draw = (now: number) => {
      raf = 0;
      const t = (now - started) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const f of flakes) {
        const yf = ((f.y + t * f.speed) % 1.12) - 0.06;
        const x = (f.x + Math.sin(t * 0.32 + f.phase) * f.sway) * width;
        const y = yf * height;
        const tw = 0.72 + 0.28 * Math.sin(t * 0.9 + f.phase);
        ctx.fillStyle = `rgba(246, 240, 228, ${f.alpha * tw * opacity})`;
        ctx.beginPath();
        ctx.arc(x, y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      if (!visible) return;
      // ~30fps is plenty for slow snow and keeps the main thread cool.
      if (now - last >= 30) {
        last = now;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (raf || reduced) return;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(performance.now());
    });
    ro.observe(canvas);

    if (reduced) {
      draw(performance.now());
      return () => {
        ro.disconnect();
        stop();
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) start();
        else stop();
      },
      { threshold: 0.01 },
    );
    io.observe(canvas);
    start();

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [density, maxSize, opacity, reduced, seed]);

  return <canvas ref={canvasRef} className={`snowfall ${className}`} aria-hidden="true" />;
}
