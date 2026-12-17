"use client";

import { useEffect, useRef, useState } from "react";

export type RobotExpression = "analytical" | "empathetic" | "processing";

const EXPRESSIONS: { id: RobotExpression; label: string; status: string }[] = [
  {
    id: "analytical",
    label: "Phân tích",
    status: "CLINICAL SCAN · ACTIVE",
  },
  {
    id: "empathetic",
    label: "Đồng cảm",
    status: "CARE PROTOCOL · READY",
  },
  {
    id: "processing",
    label: "Xử lý AI",
    status: "NEURAL SYNTHESIS · 99.4%",
  },
];

/**
 * Articulated High-Craft Humanoid Medical AI Assistant.
 * Features autonomous head scan, natural blinking, cursor eye/head tracking,
 * articulated shoulder/arm gesturing, live ECG chest core, holographic HUD,
 * and interactive expression switching.
 */
export function HumanoidRobot({
  variant = "hero",
  interactive = true,
  className = "",
}: {
  variant?: "hero" | "compact";
  interactive?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const pupilsRef = useRef<SVGGElement | null>(null);
  const leftArmRef = useRef<SVGGElement | null>(null);
  const rightArmRef = useRef<SVGGElement | null>(null);
  const hudRef = useRef<SVGGElement | null>(null);

  const [expression, setExpression] = useState<RobotExpression>("analytical");
  const [blinking, setBlinking] = useState(false);
  const [hovered, setHovered] = useState(false);
  const hoveredRef = useRef(false);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  // Natural irregular autonomous blinking cycle
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let timeoutId: number;
    let blinkEndId: number;

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2800;
      timeoutId = window.setTimeout(() => {
        setBlinking(true);
        blinkEndId = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(blinkEndId);
    };
  }, []);

  // Autonomous subtle expression cycling when not hovered in hero mode
  useEffect(() => {
    if (variant !== "hero" || !interactive) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const order: RobotExpression[] = ["analytical", "empathetic", "processing"];
    const interval = window.setInterval(() => {
      if (hoveredRef.current) return;
      setExpression((prev) => {
        const next = order[(order.indexOf(prev) + 1) % order.length];
        return next;
      });
    }, 6500);
    return () => window.clearInterval(interval);
  }, [variant, interactive]);

  // Real-time articulated skeletal rig loop (cursor tracking + autonomous idle motion)
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let lastPointerTime = 0;
    const start = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.34;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 420));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 340));
      targetX = nx;
      targetY = ny;
      lastPointerTime = performance.now();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const isIdle = now - lastPointerTime > 2600;

      // Autonomous smooth scanning & breathing when idle
      const idleX = Math.sin(t * 0.65) * 0.42 + Math.sin(t * 1.3) * 0.12;
      const idleY = Math.cos(t * 0.48) * 0.24;

      const goalX = isIdle ? idleX : targetX;
      const goalY = isIdle ? idleY : targetY;

      curX += (goalX - curX) * 0.075;
      curY += (goalY - curY) * 0.075;

      const headRot = curX * 7.5;
      const headTx = curX * 5.5;
      const headTy = curY * 4.5 + Math.sin(t * 1.4) * 1.8;

      if (headRef.current) {
        headRef.current.setAttribute(
          "transform",
          `translate(${headTx.toFixed(2)}, ${headTy.toFixed(2)}) rotate(${headRot.toFixed(2)}, 220, 128)`,
        );
      }

      if (pupilsRef.current) {
        const px = curX * 6.8;
        const py = curY * 4.2;
        pupilsRef.current.setAttribute(
          "transform",
          `translate(${px.toFixed(2)}, ${py.toFixed(2)})`,
        );
      }

      // Articulated arms: autonomous gentle breathing + responsive clinical gesture
      const isHover = hoveredRef.current;
      const leftArmAngle =
        Math.sin(t * 1.15) * 3.5 + (isHover ? -6 : 0) - curX * 2.5;
      const rightArmAngle =
        Math.sin(t * 1.15 + 1.1) * 4.5 + (isHover ? -14 : -4) + curY * 3.5;

      if (leftArmRef.current) {
        leftArmRef.current.setAttribute(
          "transform",
          `rotate(${leftArmAngle.toFixed(2)}, 128, 224)`,
        );
      }

      if (rightArmRef.current) {
        rightArmRef.current.setAttribute(
          "transform",
          `rotate(${rightArmAngle.toFixed(2)}, 312, 224)`,
        );
      }

      if (hudRef.current) {
        const hudY = Math.sin(t * 1.7) * 5.5 + (isHover ? -6 : 0);
        const hudX = curX * -6;
        hudRef.current.setAttribute(
          "transform",
          `translate(${hudX.toFixed(2)}, ${hudY.toFixed(2)})`,
        );
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [interactive]);

  const currentMeta =
    EXPRESSIONS.find((e) => e.id === expression) ?? EXPRESSIONS[0];

  function cycleExpression() {
    if (!interactive) return;
    setBlinking(true);
    window.setTimeout(() => setBlinking(false), 140);
    const idx = EXPRESSIONS.findIndex((e) => e.id === expression);
    setExpression(EXPRESSIONS[(idx + 1) % EXPRESSIONS.length].id);
  }

  return (
    <div
      ref={containerRef}
      className={`humanoid-stage humanoid-${variant} ${hovered ? "humanoid-hovered" : ""} ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Ambient holographic rings behind humanoid */}
      <div className="humanoid-holo-rings" aria-hidden="true">
        <span className="holo-ring holo-ring-1" />
        <span className="holo-ring holo-ring-2" />
      </div>

      <svg
        viewBox={variant === "compact" ? "45 20 350 320" : "0 0 440 460"}
        className="humanoid-svg"
        role="img"
        aria-label="Trợ lý người máy y khoa AI NurseMate thế hệ mới"
        onClick={cycleExpression}
      >
        <defs>
          {/* Pearl Ceramic Shell */}
          <linearGradient id="nmCeramic" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5F8FC" />
            <stop offset="52%" stopColor="#DCE5EE" />
            <stop offset="100%" stopColor="#9FB2C5" />
          </linearGradient>

          {/* Ceramic Highlight */}
          <linearGradient id="nmCeramicLight" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E6EEF6" />
            <stop offset="100%" stopColor="#B8C8D8" />
          </linearGradient>

          {/* Brushed Titanium / Gunmetal */}
          <linearGradient id="nmTitanium" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B536D" />
            <stop offset="48%" stopColor="#1B2E45" />
            <stop offset="100%" stopColor="#0B1220" />
          </linearGradient>

          {/* Obsidian Optical Visor */}
          <linearGradient id="nmVisor" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#081322" />
            <stop offset="55%" stopColor="#0E2238" />
            <stop offset="100%" stopColor="#07101C" />
          </linearGradient>

          {/* Tech Teal + Soft Cyan Core */}
          <linearGradient id="nmCyanGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="55%" stopColor="#67D9E8" />
            <stop offset="100%" stopColor="#A5F3FC" />
          </linearGradient>

          {/* Visor Glass Glare */}
          <linearGradient id="nmGlassGlare" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="35%" stopColor="#67D9E8" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {/* Holographic HUD Fill */}
          <linearGradient id="nmHudBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#67D9E8" stopOpacity="0.06" />
          </linearGradient>

          <filter id="nmSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle holographic back halo */}
        <circle
          cx="220"
          cy="210"
          r="152"
          fill="none"
          stroke="#67D9E8"
          strokeOpacity="0.14"
          strokeWidth="1"
          strokeDasharray="6 8"
          className="robot-ring-spin"
        />
        <circle
          cx="220"
          cy="210"
          r="128"
          fill="none"
          stroke="#0D9488"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeDasharray="24 14"
          className="robot-ring-spin-rev"
        />

        {/* LEFT ARTICULATED ARM */}
        <g ref={leftArmRef} className="robot-arm">
          {/* Titanium Shoulder Joint */}
          <circle cx="128" cy="226" r="24" fill="url(#nmTitanium)" />
          <circle
            cx="128"
            cy="226"
            r="14"
            fill="none"
            stroke="#67D9E8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          {/* Ceramic Upper Arm */}
          <path
            d="M110 232 C100 256 96 292 104 326 L128 324 C126 292 132 260 140 236 Z"
            fill="url(#nmCeramic)"
            stroke="#FFFFFF"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          {/* Elbow Servo */}
          <circle cx="115" cy="332" r="13" fill="url(#nmTitanium)" />
          <circle cx="115" cy="332" r="4.5" fill="#67D9E8" opacity="0.85" />
          {/* Ceramic Forearm */}
          <path
            d="M104 340 C102 366 108 392 122 410 L138 402 C128 384 126 364 128 340 Z"
            fill="url(#nmCeramicLight)"
          />
        </g>

        {/* RIGHT ARTICULATED ARM (Gesturing toward Holographic HUD) */}
        <g ref={rightArmRef} className="robot-arm">
          {/* Titanium Shoulder Joint */}
          <circle cx="312" cy="226" r="24" fill="url(#nmTitanium)" />
          <circle
            cx="312"
            cy="226"
            r="14"
            fill="none"
            stroke="#67D9E8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          {/* Ceramic Upper Arm */}
          <path
            d="M330 232 C344 256 352 288 346 318 L322 314 C324 286 316 258 302 236 Z"
            fill="url(#nmCeramic)"
            stroke="#FFFFFF"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          {/* Elbow Servo */}
          <circle cx="334" cy="322" r="13" fill="url(#nmTitanium)" />
          <circle cx="334" cy="322" r="4.5" fill="#67D9E8" opacity="0.9" />
          {/* Raised Forearm projecting telemetry */}
          <path
            d="M342 314 C358 294 370 274 378 250 L362 244 C352 266 340 286 326 306 Z"
            fill="url(#nmCeramicLight)"
          />
          {/* Emitter wrist node */}
          <circle
            cx="372"
            cy="244"
            r="6"
            fill="#67D9E8"
            filter="url(#nmSoftGlow)"
          />
        </g>

        {/* TORSO & CHEST CHASSIS */}
        <g className="robot-torso">
          {/* Inner Titanium Collar & Spine */}
          <path
            d="M174 176 L266 176 L296 208 L280 356 L160 356 L144 208 Z"
            fill="url(#nmTitanium)"
          />
          {/* Sculpted Ceramic Shoulder Pauldrons */}
          <path
            d="M132 204 C156 184 186 178 220 178 C254 178 284 184 308 204 L292 244 C268 232 246 228 220 228 C194 228 172 232 148 244 Z"
            fill="url(#nmCeramicLight)"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          {/* Main Ceramic Chest Armor */}
          <path
            d="M148 232 C172 222 196 218 220 218 C244 218 268 222 292 232 L278 346 C258 358 240 364 220 364 C200 364 182 358 162 346 Z"
            fill="url(#nmCeramic)"
            stroke="#FFFFFF"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          {/* Precision Tech Teal Collarbone Filaments */}
          <path
            d="M164 214 L196 220"
            stroke="#67D9E8"
            strokeWidth="2.4"
            strokeLinecap="round"
            filter="url(#nmSoftGlow)"
          />
          <path
            d="M276 214 L244 220"
            stroke="#67D9E8"
            strokeWidth="2.4"
            strokeLinecap="round"
            filter="url(#nmSoftGlow)"
          />

          {/* Embedded Obsidian Telemetry Chest Display */}
          <rect
            x="176"
            y="246"
            width="88"
            height="58"
            rx="16"
            fill="url(#nmVisor)"
            stroke="#67D9E8"
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
          {/* Live Animated ECG Heartbeat Waveform */}
          <path
            d="M186 276 L200 276 L207 262 L215 290 L223 258 L231 282 L238 276 L254 276"
            fill="none"
            stroke="url(#nmCyanGlow)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#nmSoftGlow)"
            className="robot-ecg-line"
          />
          {/* Chest Core Status Dots */}
          <circle cx="192" cy="256" r="2.2" fill="#0D9488" />
          <circle cx="200" cy="256" r="2.2" fill="#67D9E8" />
          <rect
            x="232"
            y="254"
            width="22"
            height="4"
            rx="2"
            fill="#67D9E8"
            fillOpacity="0.45"
          />

          {/* Subtle Lower Abdomen Mechanical Segments */}
          <path
            d="M174 352 L266 352 L258 386 C244 394 232 396 220 396 C208 396 196 394 182 386 Z"
            fill="url(#nmTitanium)"
          />
          <line
            x1="186"
            y1="368"
            x2="254"
            y2="368"
            stroke="#67D9E8"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
        </g>

        {/* ARTICULATED TITANIUM NECK */}
        <g className="robot-neck">
          <rect
            x="202"
            y="156"
            width="36"
            height="34"
            rx="10"
            fill="url(#nmTitanium)"
          />
          <line
            x1="208"
            y1="168"
            x2="232"
            y2="168"
            stroke="#67D9E8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <line
            x1="208"
            y1="176"
            x2="232"
            y2="176"
            stroke="#0D9488"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </g>

        {/* ARTICULATED HEAD ASSEMBLY (Tracks cursor + Autonomous Scan) */}
        <g ref={headRef} className="robot-head">
          {/* Ear / Lateral Acoustic Sensor Pods */}
          <rect
            x="146"
            y="96"
            width="14"
            height="36"
            rx="7"
            fill="url(#nmTitanium)"
          />
          <rect
            x="149"
            y="104"
            width="3"
            height="20"
            rx="1.5"
            fill="#67D9E8"
            opacity="0.8"
          />
          <rect
            x="280"
            y="96"
            width="14"
            height="36"
            rx="7"
            fill="url(#nmTitanium)"
          />
          <rect
            x="288"
            y="104"
            width="3"
            height="20"
            rx="1.5"
            fill="#67D9E8"
            opacity="0.8"
          />

          {/* Sculpted Ceramic Cranium */}
          <path
            d="M156 108 C156 64 182 44 220 44 C258 44 284 64 284 108 L280 138 C276 158 254 170 220 170 C186 170 164 158 160 138 Z"
            fill="url(#nmCeramicLight)"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          {/* Crown Seam & Medical Micro-Cross Indicator */}
          <path
            d="M220 46 L220 66"
            stroke="#9FB2C5"
            strokeOpacity="0.6"
            strokeWidth="1.2"
          />
          <circle
            cx="220"
            cy="60"
            r="3.2"
            fill="#0D9488"
            filter="url(#nmSoftGlow)"
          />

          {/* Curved Obsidian Optical Visor */}
          <path
            d="M168 96 C168 82 186 76 220 76 C254 76 272 82 272 96 L269 128 C267 142 250 150 220 150 C190 150 173 142 171 128 Z"
            fill="url(#nmVisor)"
            stroke="#67D9E8"
            strokeOpacity="0.32"
            strokeWidth="1.2"
          />

          {/* Internal Visor Scanline (visible in analytical/processing) */}
          <line
            x1="176"
            y1="112"
            x2="264"
            y2="112"
            stroke="#67D9E8"
            strokeOpacity={expression === "empathetic" ? "0.08" : "0.22"}
            strokeWidth="1"
            className="robot-visor-scan"
          />

          {/* EXPRESSIVE OPTICAL EYES (Blink + Cursor Pupil Tracking + Expressions) */}
          <g
            ref={pupilsRef}
            className={`robot-eyes ${blinking ? "robot-eyes-blink" : ""}`}
            style={{ transformOrigin: "220px 112px" }}
          >
            {expression === "empathetic" ? (
              <>
                {/* Warm, calm luminous curved optical arcs */}
                <path
                  d="M185 114 Q197 101 209 114"
                  fill="none"
                  stroke="#67D9E8"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  filter="url(#nmSoftGlow)"
                />
                <path
                  d="M231 114 Q243 101 255 114"
                  fill="none"
                  stroke="#67D9E8"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  filter="url(#nmSoftGlow)"
                />
                {/* Subtle calm voice/empathy wave */}
                <path
                  d="M210 132 Q220 137 230 132"
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </>
            ) : expression === "processing" ? (
              <>
                {/* Precision orbiting neural lens rings */}
                <circle
                  cx="197"
                  cy="112"
                  r="11"
                  fill="none"
                  stroke="#67D9E8"
                  strokeWidth="2.2"
                  strokeDasharray="16 6"
                  filter="url(#nmSoftGlow)"
                />
                <circle cx="197" cy="112" r="4.5" fill="#A5F3FC" />
                <circle
                  cx="243"
                  cy="112"
                  r="11"
                  fill="none"
                  stroke="#67D9E8"
                  strokeWidth="2.2"
                  strokeDasharray="16 6"
                  filter="url(#nmSoftGlow)"
                />
                <circle cx="243" cy="112" r="4.5" fill="#A5F3FC" />
                {/* Neural waveform mouth bar */}
                <g fill="#67D9E8" opacity="0.85">
                  <rect x="206" y="130" width="3" height="6" rx="1.5" />
                  <rect x="212" y="128" width="3" height="10" rx="1.5" />
                  <rect x="218.5" y="126" width="3" height="14" rx="1.5" />
                  <rect x="225" y="128" width="3" height="10" rx="1.5" />
                  <rect x="231" y="130" width="3" height="6" rx="1.5" />
                </g>
              </>
            ) : (
              <>
                {/* Analytical precision clinical optics */}
                <circle
                  cx="197"
                  cy="112"
                  r="10.5"
                  fill="#0D9488"
                  fillOpacity="0.24"
                  stroke="#67D9E8"
                  strokeWidth="2.2"
                  filter="url(#nmSoftGlow)"
                />
                <circle cx="197" cy="112" r="4.8" fill="#E0F9FD" />
                <circle cx="200" cy="109" r="1.6" fill="#FFFFFF" />

                <circle
                  cx="243"
                  cy="112"
                  r="10.5"
                  fill="#0D9488"
                  fillOpacity="0.24"
                  stroke="#67D9E8"
                  strokeWidth="2.2"
                  filter="url(#nmSoftGlow)"
                />
                <circle cx="243" cy="112" r="4.8" fill="#E0F9FD" />
                <circle cx="246" cy="109" r="1.6" fill="#FFFFFF" />

                {/* Precision subtle vocal telemetry filament */}
                <line
                  x1="212"
                  y1="133"
                  x2="228"
                  y2="133"
                  stroke="#67D9E8"
                  strokeOpacity="0.7"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>

          {/* Visor Glass Specular Glare */}
          <path
            d="M174 86 C188 79 212 78 238 80 L200 124 L172 114 Z"
            fill="url(#nmGlassGlare)"
            pointerEvents="none"
          />
        </g>

        {/* FLOATING HOLOGRAPHIC CLINICAL HUD (Hero mode only) */}
        {variant === "hero" && (
          <g ref={hudRef} className="robot-hud">
            {/* Projection beam from right wrist */}
            <path
              d="M372 244 L334 152 L426 152 Z"
              fill="#67D9E8"
              fillOpacity="0.06"
            />
            <rect
              x="324"
              y="90"
              width="106"
              height="68"
              rx="12"
              fill="url(#nmHudBg)"
              stroke="#67D9E8"
              strokeOpacity="0.48"
              strokeWidth="1.1"
            />
            <text
              x="334"
              y="107"
              fill="#67D9E8"
              fontSize="7.5"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              VITALS · AI HUD
            </text>
            <path
              d="M334 128 L348 128 L354 116 L361 138 L368 122 L374 128 L418 128"
              fill="none"
              stroke="#67D9E8"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="robot-ecg-line"
            />
            <rect
              x="334"
              y="142"
              width="44"
              height="4"
              rx="2"
              fill="#0D9488"
            />
            <rect
              x="384"
              y="142"
              width="34"
              height="4"
              rx="2"
              fill="#67D9E8"
              fillOpacity="0.45"
            />
          </g>
        )}
      </svg>

      {variant === "hero" && interactive && (
        <div className="humanoid-console">
          <div className="humanoid-status">
            <span className="status-dot" />
            <span>{currentMeta.status}</span>
          </div>
          <div
            className="humanoid-modes"
            role="group"
            aria-label="Chế độ biểu cảm robot AI"
          >
            {EXPRESSIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={expression === item.id ? "active" : ""}
                onClick={() => setExpression(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
