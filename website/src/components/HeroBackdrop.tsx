'use client';

import { useEffect, useRef } from 'react';

export function HeroBackdrop() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let t = 0;
    const ptr = { x: 0.5, y: 0.35 };

    const diamonds = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      size: 3 + (i % 4) * 2.2,
      speed: 0.15 + (i % 5) * 0.08,
      phase: i * 0.9,
      color: i % 3 === 0 ? '#3084FF' : i % 3 === 1 ? '#19F2FF' : '#FFFFFF',
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: PointerEvent) => {
      ptr.x = e.clientX / Math.max(1, window.innerWidth);
      ptr.y = e.clientY / Math.max(1, window.innerHeight);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    const draw = () => {
      t += 0.008;
      ctx.clearRect(0, 0, width, height);

      // Luminous ambient radial glows reacting gently to pointer
      const gx1 = width * (0.28 + Math.sin(t * 0.6) * 0.08 + (ptr.x - 0.5) * 0.06);
      const gy1 = height * (0.28 + Math.cos(t * 0.5) * 0.06 + (ptr.y - 0.5) * 0.05);
      const g1 = ctx.createRadialGradient(gx1, gy1, 10, gx1, gy1, Math.max(width, height) * 0.55);
      g1.addColorStop(0, 'rgba(48, 132, 255, 0.34)');
      g1.addColorStop(0.5, 'rgba(48, 132, 255, 0.08)');
      g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const gx2 = width * (0.76 + Math.cos(t * 0.45) * 0.07);
      const gy2 = height * (0.34 + Math.sin(t * 0.55) * 0.07);
      const g2 = ctx.createRadialGradient(gx2, gy2, 10, gx2, gy2, Math.max(width, height) * 0.48);
      g2.addColorStop(0, 'rgba(25, 242, 255, 0.2)');
      g2.addColorStop(0.55, 'rgba(243, 0, 88, 0.07)');
      g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Orbital vector bezier arcs
      ctx.save();
      ctx.translate(width * 0.55, height * 0.38);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 120 + i * 78, 52 + i * 32, t * 0.12 + i * 0.55, 0, Math.PI * 2);
        ctx.strokeStyle = i === 0 ? 'rgba(48,132,255,0.28)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // Floating keyframe diamonds (RMX signature motif)
      for (const d of diamonds) {
        const px = d.x * width + Math.sin(t * d.speed + d.phase) * 18 + (ptr.x - 0.5) * 14 * d.speed;
        const py = d.y * height + Math.cos(t * d.speed + d.phase) * 14;
        const alpha = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4 + d.phase));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
