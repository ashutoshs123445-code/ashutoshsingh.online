import { useEffect, useRef } from 'react';

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const MAX_DIST = 150;
const MAX_DIST_SQ = MAX_DIST * MAX_DIST;
const BUCKET_STYLES = [
  'rgba(109,63,224,0.03)',
  'rgba(109,63,224,0.06)',
  'rgba(109,63,224,0.09)',
  'rgba(109,63,224,0.12)',
];

export function NeuralCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let nodes: NodePoint[] = [];
    let rafId = 0;
    let resizeTimer = 0;
    let lastFrameTime = 0;
    const FRAME_INTERVAL = 1000 / 45;
    const buckets: number[][] = [[], [], [], []];

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    const initNodes = () => {
      const count = Math.min(36, Math.max(14, Math.floor((w * h) / 36000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.34,
        vy: (Math.random() - 0.5) * 0.34,
        r: Math.random() * 1.6 + 0.8,
      }));
    };

    const draw = (now = 0) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!reduced && now - lastFrameTime < FRAME_INTERVAL) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }
      lastFrameTime = now;

      ctx.clearRect(0, 0, w, h);

      for (let b = 0; b < 4; b++) {
        buckets[b].length = 0;
      }

      const len = nodes.length;
      for (let i = 0; i < len; i++) {
        const n = nodes[i];
        if (!reduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0) {
            n.x = 0;
            n.vx *= -1;
          } else if (n.x > w) {
            n.x = w;
            n.vx *= -1;
          }
          if (n.y < 0) {
            n.y = 0;
            n.vy *= -1;
          } else if (n.y > h) {
            n.y = h;
            n.vy *= -1;
          }
        }

        for (let j = i + 1; j < len; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < MAX_DIST_SQ) {
            const ratio = 1 - Math.sqrt(distSq) / MAX_DIST;
            const bucketIdx = Math.min(3, Math.floor(ratio * 4));
            buckets[bucketIdx].push(n.x, n.y, m.x, m.y);
          }
        }
      }

      ctx.lineWidth = 1;
      for (let b = 0; b < 4; b++) {
        const coords = buckets[b];
        if (coords.length === 0) continue;
        ctx.beginPath();
        ctx.strokeStyle = BUCKET_STYLES[b];
        for (let k = 0; k < coords.length; k += 4) {
          ctx.moveTo(coords[k], coords[k + 1]);
          ctx.lineTo(coords[k + 2], coords[k + 3]);
        }
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.fillStyle = 'rgba(14,143,166,0.6)';
      for (let i = 0; i < len; i++) {
        const n = nodes[i];
        ctx.moveTo(n.x + n.r, n.y);
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      }
      ctx.fill();

      if (!reduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    initNodes();
    draw();

    const handleResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        initNodes();
        if (reduced) draw();
      }, 120);
    };

    const handleVisibility = () => {
      if (!document.hidden && !reduced && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        id="net"
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-0 h-full w-full opacity-55 will-change-transform"
      />
      <div aria-hidden="true" className="grain-overlay" />
    </>
  );
}
