"use client";

import { useEffect, useRef } from "react";

/**
 * Lightweight ambient 3D-inspired Neural Particle Constellation Canvas.
 * Moves autonomously and subtly responds to pointer coordinates.
 */
export function NeuralCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    const pointer = { x: -9999, y: -9999 };

    const nodes = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00028,
      vy: (Math.random() - 0.5) * 0.00028,
      r: 1.3 + Math.random() * 1.8,
      teal: Math.random() > 0.45,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;

        const px = n.x * width;
        const py = n.y * height;

        // Subtle pointer attraction
        const dxp = pointer.x - px;
        const dyp = pointer.y - py;
        const distP = Math.hypot(dxp, dyp);
        if (distP < 180 && distP > 1) {
          n.x += (dxp / distP) * 0.00018;
          n.y += (dyp / distP) * 0.00018;
        }

        // Connect nearby neural filaments
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const mx = m.x * width;
          const my = m.y * height;
          const dist = Math.hypot(px - mx, py - my);
          if (dist < 145) {
            const alpha = (1 - dist / 145) * 0.22;
            ctx.strokeStyle = `rgba(103, 217, 232, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(mx, my);
            ctx.stroke();
          }
        }

        ctx.fillStyle = n.teal
          ? "rgba(13, 148, 136, 0.72)"
          : "rgba(103, 217, 232, 0.78)";
        ctx.beginPath();
        ctx.arc(px, py, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className={`neural-canvas ${className}`} aria-hidden="true" />;
}
