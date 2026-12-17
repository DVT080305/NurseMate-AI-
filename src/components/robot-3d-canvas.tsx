"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type RobotMood = "friendly" | "analytical" | "processing";

const MOODS: { id: RobotMood; label: string; badge: string }[] = [
  { id: "friendly", label: "Thân thiện", badge: "NURSEMATE 3D · ACTIVE" },
  { id: "analytical", label: "Phân tích", badge: "CLINICAL SCAN · LIVE" },
  { id: "processing", label: "Xử lý AI", badge: "NEURAL CORE · 99.6%" },
];

function drawFaceCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  eyeX: number,
  eyeY: number,
  blink: number,
  mood: RobotMood,
  time: number,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#050B14";
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient cyan radial glow inside visor
  const bgGrad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    10,
    w * 0.5,
    h * 0.5,
    w * 0.45,
  );
  bgGrad.addColorStop(0, "rgba(13, 148, 136, 0.22)");
  bgGrad.addColorStop(1, "rgba(5, 11, 20, 0)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle scanline
  const scanY = ((time * 38) % h);
  ctx.fillStyle = "rgba(103, 217, 232, 0.06)";
  ctx.fillRect(0, scanY, w, 4);

  const cx = w * 0.5 + eyeX * 26;
  const cy = h * 0.46 + eyeY * 16;
  const eyeGap = 62;
  const eyeScaleY = Math.max(0.06, 1 - blink);

  const drawOvalEye = (x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, eyeScaleY);

    // Outer cyan bloom
    ctx.shadowColor = "#67D9E8";
    ctx.shadowBlur = 24;

    if (mood === "processing") {
      // Orbiting analytical ring around bright oval core
      ctx.strokeStyle = "#67D9E8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 30, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#B8F4FC";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Iconic smooth glowing cyan oval eye
      const grad = ctx.createLinearGradient(0, -32, 0, 32);
      grad.addColorStop(0, "#D8FAFF");
      grad.addColorStop(0.45, "#67D9E8");
      grad.addColorStop(1, "#0D9488");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        mood === "analytical" ? 21 : 23,
        mood === "analytical" ? 29 : 33,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // Subtle glossy highlight dot
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.ellipse(7, -11, 5, 7, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  drawOvalEye(cx - eyeGap, cy);
  drawOvalEye(cx + eyeGap, cy);

  // Small friendly glowing smile
  ctx.save();
  ctx.shadowColor = "#67D9E8";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#67D9E8";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  const smY = cy + 56;
  if (mood === "analytical") {
    ctx.moveTo(cx - 18, smY);
    ctx.quadraticCurveTo(cx, smY + 8, cx + 18, smY);
  } else {
    ctx.moveTo(cx - 22, smY - 2);
    ctx.quadraticCurveTo(cx, smY + 15, cx + 22, smY - 2);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHudCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  mode: "ecg" | "vitals",
) {
  ctx.clearRect(0, 0, w, h);

  // Frosted holographic dark panel
  ctx.fillStyle = "rgba(11, 22, 38, 0.78)";
  ctx.strokeStyle = "rgba(103, 217, 232, 0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 16);
  ctx.fill();
  ctx.stroke();

  if (mode === "ecg") {
    ctx.fillStyle = "#67D9E8";
    ctx.font = "700 16px 'Segoe UI', sans-serif";
    ctx.fillText("ECG · CLINICAL AI", 20, 30);

    ctx.fillStyle = "rgba(220, 229, 238, 0.75)";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillText("74 BPM · NORMAL", 20, 50);

    // Animated sweeping ECG line
    ctx.save();
    ctx.strokeStyle = "#67D9E8";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#67D9E8";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    const midY = 98;
    const phase = (time * 1.4) % 1;
    for (let x = 18; x < w - 18; x += 3) {
      const t = (x - 18) / (w - 36);
      const local = (t - phase + 1) % 1;
      let dy = 0;
      if (local > 0.18 && local < 0.24) dy = -8;
      else if (local >= 0.24 && local < 0.28) dy = 10;
      else if (local >= 0.28 && local < 0.33) dy = -34;
      else if (local >= 0.33 && local < 0.38) dy = 18;
      else if (local >= 0.44 && local < 0.54) dy = -10;
      if (x === 18) ctx.moveTo(x, midY + dy);
      else ctx.lineTo(x, midY + dy);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = "#67D9E8";
    ctx.font = "700 16px 'Segoe UI', sans-serif";
    ctx.fillText("VITALS · PROTOCOL", 20, 30);

    // Animated bar graph
    const bars = [0.68, 0.85, 0.56, 0.92, 0.74, 0.82];
    bars.forEach((b, i) => {
      const val = b + Math.sin(time * 2.2 + i * 0.9) * 0.1;
      const bh = Math.max(14, val * 64);
      const bx = 24 + i * 36;
      const grad = ctx.createLinearGradient(0, 128 - bh, 0, 128);
      grad.addColorStop(0, "#67D9E8");
      grad.addColorStop(1, "#0D9488");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(bx, 128 - bh, 20, bh, 5);
      ctx.fill();
    });
  }
}

function drawChestEcg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
) {
  ctx.fillStyle = "#07101E";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#67D9E8";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#67D9E8";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  const midY = h * 0.54;
  const phase = (time * 1.1) % 1;
  for (let x = 10; x < w - 10; x += 3) {
    const t = (x - 10) / (w - 20);
    const local = (t - phase + 1) % 1;
    let dy = 0;
    if (local > 0.25 && local < 0.3) dy = -10;
    else if (local >= 0.3 && local < 0.34) dy = 12;
    else if (local >= 0.34 && local < 0.39) dy = -34;
    else if (local >= 0.39 && local < 0.44) dy = 20;
    else if (local >= 0.5 && local < 0.6) dy = -9;
    if (x === 10) ctx.moveTo(x, midY + dy);
    else ctx.lineTo(x, midY + dy);
  }
  ctx.stroke();
}

/**
 * Full-Body PBR Three.js 3D Medical AI Robot with real-time studio reflections,
 * curved black glass face, glowing cyan oval eyes (blinking + cursor tracking),
 * mechanical joints & articulated fingers, multi-tier glowing pedestal,
 * orbiting 3D holograms, and scroll/cursor interactivity.
 */
export function Robot3DCanvas({
  variant = "hero",
  interactive = true,
  hovered = false,
  className = "",
}: {
  variant?: "hero" | "cta" | "compact" | "floating";
  interactive?: boolean;
  hovered?: boolean;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mood, setMood] = useState<RobotMood>("friendly");
  const [shouldMount, setShouldMount] = useState(
    variant === "hero" || variant === "floating",
  );
  const moodRef = useRef<RobotMood>("friendly");
  const waveBoostRef = useRef(0);
  const hoveredRef = useRef(hovered);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    hoveredRef.current = hovered;
    if (hovered) {
      waveBoostRef.current = 1.0;
    }
  }, [hovered]);

  // Lazy-initialize off-screen WebGL instances (e.g. CTA) only when approaching viewport
  useEffect(() => {
    if (shouldMount) return;
    const el = mountRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setShouldMount(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldMount(true);
          io.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldMount]);

  useEffect(() => {
    if (!shouldMount) return;
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Scene & Camera
    const scene = new THREE.Scene();
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 520;

    const camera = new THREE.PerspectiveCamera(
      variant === "compact" ? 32 : 35,
      width / height,
      0.1,
      50,
    );
    if (variant === "compact") {
      camera.position.set(0, 1.58, 3.15);
      camera.lookAt(0, 1.48, 0);
    } else if (variant === "floating") {
      camera.position.set(0.14, 1.08, 4.95);
      camera.lookAt(0, 0.96, 0);
    } else if (variant === "cta") {
      camera.position.set(0.2, 1.12, 5.2);
      camera.lookAt(0, 0.92, 0);
    } else {
      camera.position.set(0, 1.15, 6.25);
      camera.lookAt(0, 0.88, 0);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Instant 5-Point Studio CGI Lighting Rig (zero PMREM shader stall!)
    const hemi = new THREE.HemisphereLight(0xf5f9ff, 0x0d1b2e, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3.5, 5.2, 4.8);
    scene.add(keyLight);

    const specBack = new THREE.DirectionalLight(0xdce5ee, 1.5);
    specBack.position.set(2.2, 4.0, -3.5);
    scene.add(specBack);

    const cyanFill = new THREE.PointLight(0x67d9e8, 3.2, 14);
    cyanFill.position.set(-2.8, 2.2, 2.8);
    scene.add(cyanFill);

    const tealRim = new THREE.DirectionalLight(0x0d9488, 2.4);
    tealRim.position.set(-2.6, 2.8, -3.4);
    scene.add(tealRim);

    const pedestalGlow = new THREE.PointLight(0x67d9e8, 2.6, 7);
    pedestalGlow.position.set(0, 0.25, 0.55);
    scene.add(pedestalGlow);

    // =========================================================================
    // PBR MATERIALS (Glossy Silver-White Ceramic, Deep Navy, Brushed Titanium, Cyan LED)
    // =========================================================================
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xeef4fa,
      metalness: 0.42,
      roughness: 0.15,
    });

    const silverMetalMat = new THREE.MeshStandardMaterial({
      color: 0xcbd8e6,
      metalness: 0.82,
      roughness: 0.2,
    });

    const titaniumJointMat = new THREE.MeshStandardMaterial({
      color: 0x26384d,
      metalness: 0.78,
      roughness: 0.3,
    });

    const navyMat = new THREE.MeshStandardMaterial({
      color: 0x0d192b,
      metalness: 0.45,
      roughness: 0.24,
    });

    const cyanLedMat = new THREE.MeshStandardMaterial({
      color: 0x67d9e8,
      emissive: 0x67d9e8,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });

    const tealLedMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    // Dynamic Face Screen Texture (Glowing Cyan Oval Eyes + Small Smile)
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 512;
    faceCanvas.height = 384;
    const faceCtx = faceCanvas.getContext("2d")!;
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const faceScreenMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      emissiveMap: faceTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.92,
      roughness: 0.08,
      metalness: 0.12,
    });

    // Dynamic Chest ECG Texture
    const chestCanvas = document.createElement("canvas");
    chestCanvas.width = 256;
    chestCanvas.height = 128;
    const chestCtx = chestCanvas.getContext("2d")!;
    const chestTex = new THREE.CanvasTexture(chestCanvas);
    chestTex.colorSpace = THREE.SRGBColorSpace;
    const chestScreenMat = new THREE.MeshBasicMaterial({ map: chestTex });

    // Root Scene Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // =========================================================================
    // MULTI-TIER CIRCULAR TECH PEDESTAL WITH ROTATING LED RINGS
    // =========================================================================
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.y = -0.34;
    rootGroup.add(pedestalGroup);

    const tier1 = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.54, 0.12, 64),
      navyMat,
    );
    tier1.receiveShadow = true;
    pedestalGroup.add(tier1);

    const tier2 = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.24, 0.1, 64),
      silverMetalMat,
    );
    tier2.position.y = 0.1;
    tier2.receiveShadow = true;
    pedestalGroup.add(tier2);

    const tier3 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.98, 0.07, 64),
      navyMat,
    );
    tier3.position.y = 0.18;
    tier3.receiveShadow = true;
    pedestalGroup.add(tier3);

    const pedRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.018, 16, 80),
      cyanLedMat,
    );
    pedRing1.rotation.x = Math.PI / 2;
    pedRing1.position.y = 0.05;
    pedestalGroup.add(pedRing1);

    const pedRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.014, 16, 80),
      tealLedMat,
    );
    pedRing2.rotation.x = Math.PI / 2;
    pedRing2.position.y = 0.155;
    pedestalGroup.add(pedRing2);

    const pedDashRing = new THREE.Group();
    pedDashRing.position.y = 0.22;
    for (let i = 0; i < 12; i++) {
      const seg = new THREE.Mesh(
        new THREE.TorusGeometry(0.84, 0.012, 8, 12, Math.PI / 10),
        cyanLedMat,
      );
      seg.rotation.x = Math.PI / 2;
      seg.rotation.z = (i / 12) * Math.PI * 2;
      pedDashRing.add(seg);
    }
    pedestalGroup.add(pedDashRing);
    if (variant === "floating") {
      pedestalGroup.visible = false;
    }

    // =========================================================================
    // FULL-BODY ROBOT RIG
    // =========================================================================
    const robotBody = new THREE.Group();
    robotBody.position.y = -0.12;
    rootGroup.add(robotBody);

    // --- LEGS & ROUNDED FEET ---
    const buildLeg = (side: -1 | 1) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.22, 0.72, 0);

      // Hip ball joint
      const hip = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 24, 24),
        titaniumJointMat,
      );
      legGroup.add(hip);

      // Thigh ceramic shell
      const thigh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.105, 0.22, 16, 24),
        ceramicMat,
      );
      thigh.position.y = -0.18;
      thigh.castShadow = true;
      legGroup.add(thigh);

      // Detailed mechanical knee joint
      const kneeHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.17, 24),
        titaniumJointMat,
      );
      kneeHub.rotation.z = Math.PI / 2;
      kneeHub.position.y = -0.35;
      legGroup.add(kneeHub);

      const kneeLed = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.01, 10, 24),
        cyanLedMat,
      );
      kneeLed.rotation.y = Math.PI / 2;
      kneeLed.position.set(side * 0.088, -0.35, 0);
      legGroup.add(kneeLed);

      // Lower calf shell
      const calf = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.095, 0.22, 16, 24),
        ceramicMat,
      );
      calf.position.y = -0.52;
      calf.castShadow = true;
      legGroup.add(calf);

      // Ankle joint
      const ankle = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 18, 18),
        titaniumJointMat,
      );
      ankle.position.y = -0.66;
      legGroup.add(ankle);

      // Rounded futuristic foot
      const footBase = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.16, 16, 24),
        ceramicMat,
      );
      footBase.rotation.x = Math.PI / 2;
      footBase.scale.set(1.05, 1, 0.68);
      footBase.position.set(0, -0.71, 0.06);
      footBase.castShadow = true;
      legGroup.add(footBase);

      const footSole = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.108, 0.16, 12, 20),
        navyMat,
      );
      footSole.rotation.x = Math.PI / 2;
      footSole.scale.set(1.06, 1, 0.34);
      footSole.position.set(0, -0.75, 0.06);
      legGroup.add(footSole);

      return legGroup;
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);
    robotBody.add(leftLeg, rightLeg);

    // --- UPPER BODY (PELVIS + COMPACT SCULPTED TORSO) ---
    const upperBody = new THREE.Group();
    upperBody.position.y = 0.78;
    robotBody.add(upperBody);

    // Pelvis / Waist mechanical joint
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.18, 32),
      navyMat,
    );
    upperBody.add(pelvis);

    const waistRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.014, 12, 48),
      cyanLedMat,
    );
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.08;
    upperBody.add(waistRing);

    // Compact sculpted pearl-ceramic torso
    const torsoCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 36, 36),
      ceramicMat,
    );
    torsoCore.scale.set(1.06, 1.12, 0.84);
    torsoCore.position.y = 0.38;
    torsoCore.castShadow = true;
    upperBody.add(torsoCore);

    // Deep Navy chest bezel + live ECG display
    const chestBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.24, 0.12),
      navyMat,
    );
    chestBezel.position.set(0, 0.42, 0.32);
    upperBody.add(chestBezel);

    const chestScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.18),
      chestScreenMat,
    );
    chestScreen.position.set(0, 0.42, 0.382);
    upperBody.add(chestScreen);

    // Collarbone cyan LED accents
    const collarL = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.12, 8, 12),
      cyanLedMat,
    );
    collarL.rotation.z = 1.25;
    collarL.position.set(-0.24, 0.64, 0.25);
    upperBody.add(collarL);

    const collarR = collarL.clone();
    collarR.rotation.z = -1.25;
    collarR.position.x = 0.24;
    upperBody.add(collarR);

    // Mechanical Neck
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 0.22, 24),
      titaniumJointMat,
    );
    neck.position.y = 0.84;
    upperBody.add(neck);

    const neckRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.012, 12, 32),
      tealLedMat,
    );
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.y = 0.82;
    upperBody.add(neckRing);

    // --- DETAILED MECHANICAL ARMS WITH ARTICULATED HANDS & FINGERS ---
    type FingerRig = { base: THREE.Group; tip: THREE.Group; phase: number };
    const buildArm = (side: -1 | 1) => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.5, 0.62, 0);

      // Shoulder mechanical ball joint + armor cap
      const shoulderBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 24, 24),
        titaniumJointMat,
      );
      shoulderGroup.add(shoulderBall);

      const shoulderRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.012, 10, 24),
        cyanLedMat,
      );
      shoulderRing.rotation.y = Math.PI / 2;
      shoulderRing.position.x = side * 0.04;
      shoulderGroup.add(shoulderRing);

      // Upper arm ceramic armor
      const upperArm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.085, 0.24, 14, 22),
        ceramicMat,
      );
      upperArm.position.set(side * 0.04, -0.2, 0);
      upperArm.castShadow = true;
      shoulderGroup.add(upperArm);

      // Elbow pivot assembly
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(side * 0.05, -0.37, 0);
      shoulderGroup.add(elbowGroup);

      const elbowJoint = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.14, 20),
        titaniumJointMat,
      );
      elbowJoint.rotation.z = Math.PI / 2;
      elbowGroup.add(elbowJoint);

      // Forearm ceramic cuff
      const forearm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.078, 0.22, 14, 22),
        ceramicMat,
      );
      forearm.position.y = -0.18;
      forearm.castShadow = true;
      elbowGroup.add(forearm);

      // Wrist servo ring
      const wristGroup = new THREE.Group();
      wristGroup.position.y = -0.35;
      elbowGroup.add(wristGroup);

      const wristRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.062, 0.01, 10, 24),
        cyanLedMat,
      );
      wristRing.rotation.x = Math.PI / 2;
      wristGroup.add(wristRing);

      // Mechanical palm
      const palm = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.11, 0.055),
        silverMetalMat,
      );
      palm.position.y = -0.06;
      wristGroup.add(palm);

      // 5 Articulated Mechanical Fingers (thumb + 4 segmented fingers)
      const fingers: FingerRig[] = [];
      const fingerOffsets = [-0.045, -0.015, 0.015, 0.045];
      fingerOffsets.forEach((fx, idx) => {
        const base = new THREE.Group();
        base.position.set(fx, -0.115, 0);
        const seg1 = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.013, 0.042, 6, 10),
          ceramicMat,
        );
        seg1.position.y = -0.025;
        base.add(seg1);

        const tip = new THREE.Group();
        tip.position.y = -0.055;
        const seg2 = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.011, 0.032, 6, 10),
          titaniumJointMat,
        );
        seg2.position.y = -0.02;
        tip.add(seg2);
        base.add(tip);

        wristGroup.add(base);
        fingers.push({ base, tip, phase: idx * 0.45 });
      });

      // Articulated Thumb
      const thumbBase = new THREE.Group();
      thumbBase.position.set(-side * 0.065, -0.06, 0.015);
      thumbBase.rotation.z = side * 0.55;
      const thumbSeg = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.014, 0.045, 6, 10),
        ceramicMat,
      );
      thumbSeg.position.y = -0.028;
      thumbBase.add(thumbSeg);
      const thumbTip = new THREE.Group();
      thumbTip.position.y = -0.055;
      thumbBase.add(thumbTip);
      wristGroup.add(thumbBase);
      fingers.push({ base: thumbBase, tip: thumbTip, phase: 2.0 });

      return { shoulderGroup, elbowGroup, wristGroup, fingers };
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    upperBody.add(leftArm.shoulderGroup, rightArm.shoulderGroup);

    // --- LARGE SPHERICAL GLOSSY SILVER-WHITE HEAD + CURVED GLASS VISOR + LED EARS ---
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.44;
    upperBody.add(headGroup);

    // Spherical large glossy ceramic head
    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 48, 48),
      ceramicMat,
    );
    cranium.scale.set(1.06, 0.94, 0.98);
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Curved dark obsidian glass face visor (front curved dome)
    const visorGeo = new THREE.SphereGeometry(
      0.668,
      48,
      36,
      -Math.PI * 0.34,
      Math.PI * 0.68,
      Math.PI * 0.25,
      Math.PI * 0.52,
    );
    const visor = new THREE.Mesh(visorGeo, faceScreenMat);
    visor.scale.set(1.055, 0.935, 0.985);
    visor.rotation.y = Math.PI / 2; // face +Z
    headGroup.add(visor);

    // Sleek metallic trim ring around visor
    const crownTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.01, 10, 32, Math.PI),
      cyanLedMat,
    );
    crownTrim.position.set(0, 0.55, 0.16);
    crownTrim.rotation.x = -0.7;
    headGroup.add(crownTrim);

    // Round Metallic Ear Pods with Glowing Cyan LED Rings
    const buildEar = (side: -1 | 1) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.69, 0.0, 0);

      const housing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, 0.14, 36),
        silverMetalMat,
      );
      housing.rotation.z = Math.PI / 2;
      ear.add(housing);

      const innerCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.155, 32),
        navyMat,
      );
      innerCap.rotation.z = Math.PI / 2;
      ear.add(innerCap);

      const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.018, 14, 40),
        cyanLedMat,
      );
      ledRing.rotation.y = Math.PI / 2;
      ledRing.position.x = side * 0.072;
      ear.add(ledRing);

      return ear;
    };

    headGroup.add(buildEar(-1), buildEar(1));

    // =========================================================================
    // SURROUNDING 3D HOLOGRAPHIC ORBITS, DATA PARTICLES & FLOATING MEDICAL HUDs
    // =========================================================================
    const holoGroup = new THREE.Group();
    rootGroup.add(holoGroup);

    const orbitRingA = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.009, 12, 96),
      new THREE.MeshBasicMaterial({
        color: 0x67d9e8,
        transparent: true,
        opacity: 0.42,
      }),
    );
    orbitRingA.position.y = 1.05;
    orbitRingA.rotation.set(1.22, 0.22, 0);
    holoGroup.add(orbitRingA);

    const orbitRingB = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.007, 12, 96),
      new THREE.MeshBasicMaterial({
        color: 0x0d9488,
        transparent: true,
        opacity: 0.45,
      }),
    );
    orbitRingB.position.y = 1.25;
    orbitRingB.rotation.set(1.85, -0.35, 0.2);
    holoGroup.add(orbitRingB);

    // Floating 3D Data Particles
    const particleCount =
      variant === "compact" || variant === "floating" ? 20 : 84;
    if (variant === "floating") {
      orbitRingA.visible = false;
      orbitRingB.visible = false;
    }
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.15 + Math.random() * 1.15;
      pPositions[i * 3] = Math.cos(angle) * radius;
      pPositions[i * 3 + 1] = -0.1 + Math.random() * 2.6;
      pPositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x67d9e8,
      size: 0.045,
      transparent: true,
      opacity: 0.78,
    });
    const particles = new THREE.Points(pGeo, pMat);
    holoGroup.add(particles);

    // Floating 3D Medical HUD Panels (Hero & CTA modes)
    let hud1Canvas: HTMLCanvasElement | null = null;
    let hud1Ctx: CanvasRenderingContext2D | null = null;
    let hud1Tex: THREE.CanvasTexture | null = null;
    let hud1Mesh: THREE.Mesh | null = null;

    let hud2Canvas: HTMLCanvasElement | null = null;
    let hud2Ctx: CanvasRenderingContext2D | null = null;
    let hud2Tex: THREE.CanvasTexture | null = null;
    let hud2Mesh: THREE.Mesh | null = null;

    if (variant !== "compact" && variant !== "floating") {
      hud1Canvas = document.createElement("canvas");
      hud1Canvas.width = 256;
      hud1Canvas.height = 152;
      hud1Ctx = hud1Canvas.getContext("2d");
      hud1Tex = new THREE.CanvasTexture(hud1Canvas);
      hud1Tex.colorSpace = THREE.SRGBColorSpace;
      hud1Mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.56),
        new THREE.MeshBasicMaterial({
          map: hud1Tex,
          transparent: true,
          side: THREE.DoubleSide,
        }),
      );
      hud1Mesh.position.set(1.48, 1.85, 0.25);
      hud1Mesh.rotation.y = -0.35;
      holoGroup.add(hud1Mesh);

      hud2Canvas = document.createElement("canvas");
      hud2Canvas.width = 256;
      hud2Canvas.height = 152;
      hud2Ctx = hud2Canvas.getContext("2d");
      hud2Tex = new THREE.CanvasTexture(hud2Canvas);
      hud2Tex.colorSpace = THREE.SRGBColorSpace;
      hud2Mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.54),
        new THREE.MeshBasicMaterial({
          map: hud2Tex,
          transparent: true,
          side: THREE.DoubleSide,
        }),
      );
      hud2Mesh.position.set(-1.45, 1.38, 0.35);
      hud2Mesh.rotation.y = 0.35;
      holoGroup.add(hud2Mesh);
    }

    // =========================================================================
    // INTERACTION, SCROLL & VISIBILITY STATE
    // =========================================================================
    let targetMouseX = 0;
    let targetMouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;
    let lastPointerAt = 0;
    let scrollTilt = 0;
    let isVisible = true;

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.36;
      targetMouseX = Math.max(-1, Math.min(1, (e.clientX - cx) / 480));
      targetMouseY = Math.max(-1, Math.min(1, (e.clientY - cy) / 380));
      lastPointerAt = performance.now();
    };

    const onScroll = () => {
      if (variant === "compact" || variant === "floating") return;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const ratio = (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh;
      scrollTilt = Math.max(-1, Math.min(1, ratio));
    };

    const onResize = () => {
      const nw = container.clientWidth || 480;
      const nh = container.clientHeight || 520;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    observer.observe(container);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    // Natural blinking schedule
    let blinkValue = 0;
    let nextBlinkAt = performance.now() + 2400;
    let blinkStartAt = -1;

    // =========================================================================
    // MAIN 60FPS ANIMATION LOOP
    // =========================================================================
    let raf = 0;
    let lastTexUpdate = -100;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const t = (now - startTime) / 1000;

      // Blinking envelope
      if (!reducedMotion) {
        if (now >= nextBlinkAt && blinkStartAt < 0) {
          blinkStartAt = now;
        }
        if (blinkStartAt >= 0) {
          const dt = now - blinkStartAt;
          if (dt < 90) blinkValue = dt / 90;
          else if (dt < 200) blinkValue = 1 - (dt - 90) / 110;
          else {
            blinkValue = 0;
            blinkStartAt = -1;
            nextBlinkAt = now + 2600 + Math.random() * 2800;
          }
        }
      }

      // Autonomous idle head scan + smooth pointer lerp
      const isIdle = now - lastPointerAt > 2600 || !interactive;
      const goalX = isIdle ? Math.sin(t * 0.65) * 0.42 : targetMouseX;
      const goalY = isIdle ? Math.cos(t * 0.45) * 0.22 : targetMouseY;
      curMouseX += (goalX - curMouseX) * 0.08;
      curMouseY += (goalY - curMouseY) * 0.08;

      // Update live 2D CanvasTextures at ~20fps (keeps 3D skeletal rig at 60fps!)
      if (now - lastTexUpdate >= 48 || blinkValue > 0) {
        lastTexUpdate = now;
        drawFaceCanvas(
          faceCtx,
          faceCanvas.width,
          faceCanvas.height,
          curMouseX,
          curMouseY,
          blinkValue,
          moodRef.current,
          t,
        );
        faceTex.needsUpdate = true;

        drawChestEcg(chestCtx, chestCanvas.width, chestCanvas.height, t);
        chestTex.needsUpdate = true;

        if (hud1Ctx && hud1Tex) {
          drawHudCanvas(hud1Ctx, 256, 152, t, "ecg");
          hud1Tex.needsUpdate = true;
        }
        if (hud2Ctx && hud2Tex) {
          drawHudCanvas(hud2Ctx, 256, 152, t, "vitals");
          hud2Tex.needsUpdate = true;
        }
      }

      if (hud1Mesh) {
        hud1Mesh.position.y = 1.85 + Math.sin(t * 1.4) * 0.08;
      }
      if (hud2Mesh) {
        hud2Mesh.position.y = 1.38 + Math.cos(t * 1.2) * 0.08;
      }

      // Head tilt & rotation tracking cursor
      headGroup.rotation.y = curMouseX * 0.42;
      headGroup.rotation.x = curMouseY * 0.24 + Math.sin(t * 1.2) * 0.04;
      headGroup.rotation.z = -curMouseX * 0.1 + Math.sin(t * 0.85) * 0.04;

      // Subtle living posture & breathing
      if (variant === "floating") {
        robotBody.position.y = -0.12 + Math.sin(t * 2.1) * 0.055;
      }
      upperBody.position.y = 0.78 + Math.sin(t * 1.8) * 0.018;
      upperBody.rotation.y = Math.sin(t * 0.55) * 0.07;

      // Right arm: natural friendly waving + individual mechanical finger articulation!
      if (hoveredRef.current) {
        waveBoostRef.current = Math.min(1.0, waveBoostRef.current + 0.06);
      } else {
        waveBoostRef.current *= 0.96;
      }
      const waveAmp =
        variant === "cta"
          ? 0.36
          : variant === "floating"
            ? 0.28 + waveBoostRef.current * 0.28
            : 0.26 + waveBoostRef.current * 0.25;
      const waveSpeed =
        variant === "cta"
          ? 3.8
          : variant === "floating"
            ? hoveredRef.current
              ? 4.6
              : 3.1
            : 2.8;
      if (variant === "compact") {
        rightArm.shoulderGroup.rotation.z = 0.24 + Math.sin(t * 1.3) * 0.05;
        rightArm.elbowGroup.rotation.x = -0.55;
      } else {
        rightArm.shoulderGroup.rotation.z = 2.22 + Math.sin(t * waveSpeed) * waveAmp;
        rightArm.shoulderGroup.rotation.x = -0.25;
        rightArm.elbowGroup.rotation.z = 0.32 + Math.sin(t * waveSpeed - 0.5) * 0.22;
        rightArm.wristGroup.rotation.z = Math.sin(t * waveSpeed - 0.9) * 0.18;
      }

      // Left arm gentle balancing gesture
      leftArm.shoulderGroup.rotation.z = -0.22 + Math.sin(t * 1.4) * 0.06;
      leftArm.shoulderGroup.rotation.x = -0.15 + Math.cos(t * 1.1) * 0.08;
      leftArm.elbowGroup.rotation.x = -0.45 + Math.sin(t * 1.3) * 0.1;

      // Individual mechanical fingers curling & flexing
      rightArm.fingers.forEach((f) => {
        const curl = 0.28 + Math.sin(t * 3.1 + f.phase) * 0.22;
        f.base.rotation.x = -curl;
        f.tip.rotation.x = -curl * 0.7;
      });
      leftArm.fingers.forEach((f) => {
        const curl = 0.35 + Math.sin(t * 1.8 + f.phase) * 0.15;
        f.base.rotation.x = -curl;
        f.tip.rotation.x = -curl * 0.65;
      });

      // Multi-tier pedestal & holographic rings continuous motion
      pedDashRing.rotation.y = t * 0.55;
      orbitRingA.rotation.z = t * 0.28;
      orbitRingB.rotation.z = -t * 0.36;
      particles.rotation.y = t * 0.14;
      cyanLedMat.emissiveIntensity = 1.9 + Math.sin(t * 2.8) * 0.45;

      // Scroll-driven 3D angle & depth choreography
      const targetRootRotY = scrollTilt * 0.55 + curMouseX * 0.14;
      rootGroup.rotation.y += (targetRootRotY - rootGroup.rotation.y) * 0.07;
      rootGroup.position.z += (scrollTilt * -0.35 - rootGroup.position.z) * 0.07;

      renderer.render(scene, camera);
    };

    let lastRenderAt = 0;
    let minFrameGap = 0;

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      if (!isVisible) return;
      if (minFrameGap > 0 && now - lastRenderAt < minFrameGap) return;
      const frameStart = performance.now();
      renderFrame(now);
      const elapsed = performance.now() - frameStart;
      lastRenderAt = now;
      // Adaptive frame pacing: 60fps on GPU, courteous pacing on software WebGL
      minFrameGap = elapsed > 28 ? 90 : 0;
    };

    if (reducedMotion) {
      renderFrame(startTime);
    } else {
      raf = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      faceTex.dispose();
      chestTex.dispose();
      hud1Tex?.dispose();
      hud2Tex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant, interactive, shouldMount]);

  const activeMeta = MOODS.find((m) => m.id === mood) ?? MOODS[0];

  function handleRobotClick() {
    if (!interactive || variant === "floating") return;
    waveBoostRef.current = 1.0;
    const idx = MOODS.findIndex((m) => m.id === mood);
    setMood(MOODS[(idx + 1) % MOODS.length].id);
  }

  return (
    <div className={`robot3d-shell robot3d-${variant} ${className}`}>
      <div
        ref={mountRef}
        className="robot3d-viewport"
        role="img"
        aria-label="Mô hình Robot AI 3D toàn thân NurseMate trên bệ công nghệ phát sáng"
        onClick={handleRobotClick}
      />

      {variant === "hero" && interactive && (
        <div className="humanoid-console">
          <div className="humanoid-status">
            <span className="status-dot" />
            <span>{activeMeta.badge}</span>
          </div>
          <div
            className="humanoid-modes"
            role="group"
            aria-label="Chế độ tương tác robot 3D"
          >
            {MOODS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={mood === item.id ? "active" : ""}
                onClick={() => {
                  waveBoostRef.current = 0.8;
                  setMood(item.id);
                }}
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
