"use client";

import { useEffect, useRef } from "react";

export type BackgroundTheme = "dark" | "light";
export type BackgroundIntensity = "hero" | "section" | "subtle";
export type BackgroundVariant = "default" | "modules";

/**
 * Unified Animated Background System for NurseMate AI.
 * Combines slow-moving Aurora gradients, Tech Grid, Scroll Parallax layers,
 * Cursor Spotlight, autonomous Neural Network / Data Particles & Data Streams,
 * Orbital Holographic Rings, Biosignal Waves, Synapse Pulses,
 * and smooth light/dark section transition bridges.
 *
 * Automatically pauses off-screen via IntersectionObserver and respects
 * prefers-reduced-motion.
 */
export function AnimatedBackground({
  theme = "dark",
  intensity = "section",
  variant = "default",
  blendTop = "none",
  blendBottom = "none",
  className = "",
}: {
  theme?: BackgroundTheme;
  intensity?: BackgroundIntensity;
  variant?: BackgroundVariant;
  blendTop?: "none" | "from-dark" | "from-light";
  blendBottom?: "none" | "to-dark" | "to-light";
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Cursor spotlight + scroll parallax (lightweight rAF, paused when off-screen)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    let visible = true;
    let scrollRaf = 0;
    let spotRaf = 0;
    let spotX = 50;
    let spotY = 35;

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(root);

    const updateParallax = () => {
      scrollRaf = 0;
      if (!visible || intensity === "subtle") return;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centered = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const clamped = Math.max(-1, Math.min(1, centered));
      root.style.setProperty("--bg-py", clamped.toFixed(4));
    };

    const onScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateParallax);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!visible || isTouch) return;
      const rect = root.getBoundingClientRect();
      if (
        e.clientY < rect.top - 120 ||
        e.clientY > rect.bottom + 120 ||
        rect.width === 0 ||
        rect.height === 0
      ) {
        return;
      }
      spotX = ((e.clientX - rect.left) / rect.width) * 100;
      spotY = ((e.clientY - rect.top) / rect.height) * 100;
      if (!spotRaf) {
        spotRaf = requestAnimationFrame(() => {
          root.style.setProperty("--spot-x", `${spotX.toFixed(1)}%`);
          root.style.setProperty("--spot-y", `${spotY.toFixed(1)}%`);
          spotRaf = 0;
        });
      }
    };

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      if (spotRaf) cancelAnimationFrame(spotRaf);
    };
  }, [intensity]);

  // Autonomous Neural Network, Data Particles & Data Streams Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999 };

    const isModules = variant === "modules";
    const nodeCount = isModules
      ? 36
      : intensity === "hero"
        ? 38
        : intensity === "section"
          ? 26
          : 14;
    const streamCount = isModules
      ? 4
      : theme === "dark" && intensity !== "subtle"
        ? 5
        : 0;

    const nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * (isModules ? 0.00032 : 0.00024),
      vy: (Math.random() - 0.5) * (isModules ? 0.00032 : 0.00024),
      r: (isModules ? 1.6 : 1.2) + Math.random() * 1.9,
      cyan: Math.random() > 0.42,
      pulseOffset: Math.random() * Math.PI * 2,
    }));

    const streams = Array.from({ length: streamCount }, (_, i) => ({
      y: 0.14 + (i / Math.max(1, streamCount)) * 0.74,
      x: Math.random(),
      speed: 0.001 + Math.random() * 0.0014,
      len: (isModules ? 110 : 70) + Math.random() * 90,
    }));

    const pulses = isModules
      ? Array.from({ length: 8 }, () => ({
          a: Math.floor(Math.random() * nodeCount),
          b: Math.floor(Math.random() * nodeCount),
          t: Math.random(),
          speed: 0.007 + Math.random() * 0.008,
        }))
      : [];

    const resize = () => {
      const rect = root.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    io.observe(root);

    const onPointerMove = (e: PointerEvent) => {
      if (!visible) return;
      const rect = root.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });

    const maxLinkDist = isModules ? 168 : intensity === "subtle" ? 110 : 140;
    let time = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible || width === 0 || height === 0) return;

      time += 0.012;
      ctx.clearRect(0, 0, width, height);

      // Modules variant: flowing dual biosignal / neural carrier waves
      if (isModules) {
        for (let w = 0; w < 2; w++) {
          const baseY = height * (w === 0 ? 0.28 : 0.74);
          const amp = w === 0 ? 22 : 18;
          const freq = w === 0 ? 0.0052 : 0.0068;
          const phase = time * (w === 0 ? 1.15 : -0.9);
          const waveGrad = ctx.createLinearGradient(0, baseY, width, baseY);
          waveGrad.addColorStop(0, "rgba(13, 148, 136, 0)");
          waveGrad.addColorStop(0.25, "rgba(13, 148, 136, 0.16)");
          waveGrad.addColorStop(0.55, "rgba(103, 217, 232, 0.28)");
          waveGrad.addColorStop(0.85, "rgba(13, 148, 136, 0.14)");
          waveGrad.addColorStop(1, "rgba(13, 148, 136, 0)");

          ctx.strokeStyle = waveGrad;
          ctx.lineWidth = w === 0 ? 1.6 : 1.25;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 14) {
            const y =
              baseY +
              Math.sin(x * freq + phase) * amp +
              Math.cos(x * freq * 1.9 - phase * 0.7) * (amp * 0.35);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Flowing horizontal data streams
      for (const s of streams) {
        s.x += s.speed;
        if (s.x > 1.2) s.x = -0.2;
        const sx = s.x * width;
        const sy = s.y * height;
        const grad = ctx.createLinearGradient(sx - s.len, sy, sx, sy);
        if (theme === "dark") {
          grad.addColorStop(0, "rgba(103, 217, 232, 0)");
          grad.addColorStop(0.75, "rgba(103, 217, 232, 0.22)");
          grad.addColorStop(1, "rgba(103, 217, 232, 0.55)");
        } else {
          grad.addColorStop(0, "rgba(13, 148, 136, 0)");
          grad.addColorStop(0.68, "rgba(103, 217, 232, 0.26)");
          grad.addColorStop(1, "rgba(13, 148, 136, 0.44)");
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = isModules ? 1.5 : 1.2;
        ctx.beginPath();
        ctx.moveTo(sx - s.len, sy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      // Neural network nodes & connection filaments
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;

        const px = n.x * width;
        const py = n.y * height;

        // Gentle pointer attraction + interactive constellation links
        const dxp = pointer.x - px;
        const dyp = pointer.y - py;
        const distP = Math.hypot(dxp, dyp);
        if (distP < 180 && distP > 1) {
          n.x += (dxp / distP) * 0.00014;
          n.y += (dyp / distP) * 0.00014;
          if (isModules) {
            const pAlpha = (1 - distP / 180) * 0.28;
            ctx.strokeStyle = `rgba(13, 148, 136, ${pAlpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const mx = m.x * width;
          const my = m.y * height;
          const dist = Math.hypot(px - mx, py - my);
          if (dist < maxLinkDist) {
            const baseAlpha =
              theme === "dark"
                ? intensity === "subtle"
                  ? 0.14
                  : 0.2
                : isModules
                  ? 0.22
                  : intensity === "subtle"
                    ? 0.09
                    : 0.14;
            const alpha = (1 - dist / maxLinkDist) * baseAlpha;
            ctx.strokeStyle =
              theme === "dark"
                ? `rgba(103, 217, 232, ${alpha.toFixed(3)})`
                : `rgba(13, 148, 136, ${alpha.toFixed(3)})`;
            ctx.lineWidth = isModules ? 1 : 0.85;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(mx, my);
            ctx.stroke();
          }
        }

        const pulse = isModules
          ? 0.8 + 0.35 * Math.sin(time * 2.4 + n.pulseOffset)
          : 1;

        if (isModules && n.cyan) {
          ctx.fillStyle = "rgba(103, 217, 232, 0.2)";
          ctx.beginPath();
          ctx.arc(px, py, n.r * 2.6 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }

        if (theme === "dark") {
          ctx.fillStyle = n.cyan
            ? "rgba(103, 217, 232, 0.72)"
            : "rgba(13, 148, 136, 0.68)";
        } else {
          ctx.fillStyle = n.cyan
            ? isModules
              ? "rgba(13, 148, 136, 0.54)"
              : "rgba(13, 148, 136, 0.34)"
            : isModules
              ? "rgba(14, 165, 233, 0.56)"
              : "rgba(103, 217, 232, 0.52)";
        }

        ctx.beginPath();
        ctx.arc(px, py, n.r * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Travelling synapse data packets between nearby nodes (modules variant)
      if (isModules) {
        for (const p of pulses) {
          p.t += p.speed;
          if (p.t >= 1) {
            p.t = 0;
            p.a = Math.floor(Math.random() * nodes.length);
            // Pick a nearby partner node so packet rides along an edge
            let bestIdx = (p.a + 1) % nodes.length;
            let bestDist = Infinity;
            const na = nodes[p.a];
            for (let k = 0; k < nodes.length; k++) {
              if (k === p.a) continue;
              const d = Math.hypot(
                (nodes[k].x - na.x) * width,
                (nodes[k].y - na.y) * height,
              );
              if (d < bestDist && d > 30) {
                bestDist = d;
                bestIdx = k;
              }
            }
            p.b = bestIdx;
          }
          const na = nodes[p.a];
          const nb = nodes[p.b];
          const ax = na.x * width;
          const ay = na.y * height;
          const bx = nb.x * width;
          const by = nb.y * height;
          if (Math.hypot(ax - bx, ay - by) < maxLinkDist * 1.35) {
            const x = ax + (bx - ax) * p.t;
            const y = ay + (by - ay) * p.t;
            ctx.fillStyle = "rgba(13, 148, 136, 0.78)";
            ctx.beginPath();
            ctx.arc(x, y, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(103, 217, 232, 0.34)";
            ctx.beginPath();
            ctx.arc(x, y, 6.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [theme, intensity, variant]);

  return (
    <div
      ref={rootRef}
      className={`anim-bg anim-bg-${theme} anim-bg-${intensity} ${variant === "modules" ? "anim-bg-modules" : ""} ${className}`}
      aria-hidden="true"
    >
      <div className="anim-bg-aurora anim-bg-aurora-a" />
      <div className="anim-bg-aurora anim-bg-aurora-b" />
      {variant === "modules" && (
        <>
          <div className="anim-bg-aurora anim-bg-aurora-c" />
          <div className="anim-bg-beam" />
          <div className="anim-bg-orbit anim-bg-orbit-left" />
          <div className="anim-bg-orbit anim-bg-orbit-right" />
        </>
      )}
      <div className="anim-bg-grid" />
      <canvas ref={canvasRef} className="anim-bg-canvas" />
      <div className="anim-bg-spotlight" />
      {blendTop !== "none" && (
        <div className={`anim-bg-blend-top anim-bg-${blendTop}`} />
      )}
      {blendBottom !== "none" && (
        <div className={`anim-bg-blend-bottom anim-bg-${blendBottom}`} />
      )}
    </div>
  );
}
