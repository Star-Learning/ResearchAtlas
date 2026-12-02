'use client';

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  phase: number;
}

const PALETTE = ['#38bdf8', '#2dd4bf', '#818cf8', '#60a5fa', '#a78bfa'];

export function AmbientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let frame = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = width < 768 ? 24 : 46;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: ((i * 197.3) % 100) * 0.01 * width,
      y: ((i * 313.7) % 100) * 0.01 * height,
      vx: (((i % 7) - 3) * 0.06 + (i % 2 ? 0.05 : -0.05)),
      vy: (((i % 5) - 2) * 0.05 + (i % 3 ? -0.04 : 0.04)),
      r: 1.1 + (i % 4) * 0.45,
      color: PALETTE[i % PALETTE.length],
      alpha: 0.22 + (i % 5) * 0.08,
      phase: i * 0.9,
    }));

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      // Slow drifting volumetric aurora orbs
      const shiftX = Math.sin(t * 0.00018) * 90;
      const shiftY = Math.cos(t * 0.00014) * 55;

      const g1 = ctx.createRadialGradient(
        width * 0.68 + shiftX,
        height * 0.12 + shiftY,
        20,
        width * 0.68 + shiftX,
        height * 0.12 + shiftY,
        Math.max(width * 0.45, 360),
      );
      g1.addColorStop(0, 'rgba(56, 189, 248, 0.085)');
      g1.addColorStop(0.5, 'rgba(45, 212, 191, 0.032)');
      g1.addColorStop(1, 'rgba(8, 12, 22, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(
        width * 0.18 - shiftX * 0.7,
        height * 0.55 - shiftY * 0.6,
        20,
        width * 0.18 - shiftX * 0.7,
        height * 0.55 - shiftY * 0.6,
        Math.max(width * 0.4, 320),
      );
      g2.addColorStop(0, 'rgba(139, 92, 246, 0.075)');
      g2.addColorStop(0.55, 'rgba(56, 189, 248, 0.024)');
      g2.addColorStop(1, 'rgba(8, 12, 22, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Subtle geospatial orbital coordinate arcs
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 10]);
      ctx.beginPath();
      ctx.ellipse(
        width * 0.52,
        height * 0.36,
        Math.min(width * 0.44, 620),
        Math.min(height * 0.34, 290),
        Math.sin(t * 0.00007) * 0.06,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();

      // Starlight particles + gossamer constellation bridges
      const linkDist = width < 768 ? 110 : 155;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(t * 0.0012 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < linkDist) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = '#38bdf8';
            ctx.globalAlpha = (1 - d / linkDist) * 0.08;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (t: number) => {
      if (!document.hidden) {
        // Render at ~30fps for ultra-smooth ambience with minimal CPU overhead
        if (frame % 2 === 0) draw(t);
        frame++;
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    draw(0);
    if (!prefersReduced) {
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="ambient-canvas"
      aria-hidden="true"
    />
  );
}
