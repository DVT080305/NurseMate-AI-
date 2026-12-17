"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isTouchDevice() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

/**
 * Global/Section subtle ambient cursor spotlight (tracks pointer via CSS variables).
 */
export function CursorSpotlight({
  className = "",
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || isTouchDevice()) return;

    let raf = 0;
    let targetX = 50;
    let targetY = 30;

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetX = ((e.clientX - rect.left) / rect.width) * 100;
      targetY = ((e.clientY - rect.top) / rect.height) * 100;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          el.style.setProperty("--spot-x", `${targetX.toFixed(2)}%`);
          el.style.setProperty("--spot-y", `${targetY.toFixed(2)}%`);
          raf = 0;
        });
      }
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={`spotlight-zone ${className}`}>
      <div className="spotlight-glow" aria-hidden="true" />
      {children}
    </div>
  );
}

/**
 * Magnetic wrapper for primary buttons and interactive pills.
 */
export function Magnetic({
  children,
  strength = 0.24,
  className = "",
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion() || isTouchDevice()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "translate3d(0, 0, 0)";
  }

  return (
    <div
      ref={ref}
      className={`magnetic-wrap ${className}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </div>
  );
}

/**
 * 3D Tilt surface with dynamic internal light sheen.
 */
export function TiltCard({
  children,
  className = "",
  maxTilt = 6,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion() || isTouchDevice()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    el.style.setProperty("--tilt-rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--tilt-ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--sheen-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--sheen-y", `${(py * 100).toFixed(1)}%`);
    el.classList.add("tilt-active");
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-rx", "0deg");
    el.style.setProperty("--tilt-ry", "0deg");
    el.classList.remove("tilt-active");
  }

  return (
    <div
      ref={ref}
      className={`tilt-card ${className}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </div>
  );
}

/**
 * Mouse Parallax container that shifts child layer smoothly based on viewport pointer.
 */
export function MouseParallax({
  children,
  depth = 18,
  className = "",
}: {
  children: React.ReactNode;
  depth?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || isTouchDevice()) return;

    let raf = 0;
    let nx = 0;
    let ny = 0;

    const onMove = (e: PointerEvent) => {
      nx = (e.clientX / window.innerWidth - 0.5) * 2;
      ny = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          el.style.transform = `translate3d(${(nx * depth).toFixed(1)}px, ${(ny * depth).toFixed(1)}px, 0)`;
          raf = 0;
        });
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [depth]);

  return (
    <div ref={ref} className={`parallax-layer ${className}`}>
      {children}
    </div>
  );
}

/**
 * Cinematic Scroll container: computes normalized scroll progress (0..1)
 * and binds it to CSS custom properties for smooth image scale/translate choreography.
 */
export function CinematicScrollStage({
  children,
  className = "",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) {
      el?.style.setProperty("--scroll-p", "0.5");
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = vh + rect.height;
      const raw = (vh - rect.top) / total;
      const progress = Math.max(0, Math.min(1, raw));
      el.style.setProperty("--scroll-p", progress.toFixed(4));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={ref} id={id} className={`cinematic-stage ${className}`}>
      {children}
    </section>
  );
}

/**
 * Living Image / Animated Photography container:
 * Subtle autonomous breathing zoom + ambient light sweep even when idle.
 */
export function LivingImage({
  src,
  alt,
  width,
  height,
  priority = false,
  className = "",
  imgClassName = "",
  children,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`living-photo ${className}`}>
      <div className="living-photo-motion">
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          priority={priority}
          className={`living-photo-img ${imgClassName}`}
        />
      </div>
      <div className="living-photo-sheen" aria-hidden="true" />
      {children}
    </div>
  );
}

/**
 * 3D AI Robot Mascot Stage with autonomous levitation, gentle 3D sway,
 * holographic sage-teal aura ring, and subtle interactive response.
 */
export function MascotStage({
  size = "md",
  caption,
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  caption?: string;
  className?: string;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`mascot-stage mascot-${size} ${hovered ? "mascot-active" : ""} ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="mascot-aura" aria-hidden="true" />
      <div className="mascot-orbit" aria-hidden="true">
        <span className="mascot-orbit-dot" />
      </div>
      <div className="mascot-body">
        <Image
          src="/images/nursemate-mascot.jpg"
          alt="Linh vật robot AI NurseMate đồng hành cùng sinh viên điều dưỡng"
          width={420}
          height={420}
          className="mascot-img"
        />
      </div>
      <div className="mascot-shadow" aria-hidden="true" />
      {caption && (
        <div className="mascot-badge">
          <span className="status-dot" />
          <span>{caption}</span>
        </div>
      )}
    </div>
  );
}
