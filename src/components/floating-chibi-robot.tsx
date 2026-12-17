"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

function drawDoctorFace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  eyeX: number,
  eyeY: number,
  blink: number,
  hovered: boolean,
  time: number,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#060D1A";
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient cyan glow inside curved black glass visor
  const bg = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    14,
    w * 0.5,
    h * 0.5,
    w * 0.46,
  );
  bg.addColorStop(0, "rgba(13, 148, 136, 0.2)");
  bg.addColorStop(1, "rgba(6, 13, 26, 0)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5 + eyeX * 24;
  const cy = h * 0.48 + eyeY * 14;
  const eyeGap = 70;
  const eyeScaleY = Math.max(0.06, 1 - blink);

  const drawEye = (x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, eyeScaleY);
    ctx.shadowColor = "#67D9E8";
    ctx.shadowBlur = 24;

    if (hovered && blink < 0.35) {
      // Warm friendly smiling LED eye arc when hovered
      ctx.strokeStyle = "#A5F3FC";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 8, 25, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else {
      // Smooth rounded glowing cyan LED eyes
      const grad = ctx.createLinearGradient(0, -32, 0, 32);
      grad.addColorStop(0, "#E0FCFF");
      grad.addColorStop(0.5, "#67D9E8");
      grad.addColorStop(1, "#0D9488");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glossy eye catchlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.ellipse(7, -11, 6, 8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  drawEye(cx - eyeGap, cy);
  drawEye(cx + eyeGap, cy);

  // Soft friendly smile
  ctx.save();
  ctx.shadowColor = "#67D9E8";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#8CEAF5";
  ctx.lineWidth = 4.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  const smY = cy + 52;
  const depth = hovered ? 19 : 14;
  ctx.moveTo(cx - 22, smY - 2);
  ctx.quadraticCurveTo(cx, smY + depth, cx + 22, smY - 2);
  ctx.stroke();
  ctx.restore();

  // Gentle visor shimmer sweep
  const scanY = (time * 30) % h;
  ctx.fillStyle = "rgba(103, 217, 232, 0.045)";
  ctx.fillRect(0, scanY, w, 4);
}

function drawHealthcareTablet(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
) {
  ctx.clearRect(0, 0, w, h);

  // Clean futuristic healthcare dashboard background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0A1D33");
  bg.addColorStop(1, "#0F3147");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top status bar + medical cross badge
  ctx.fillStyle = "rgba(103, 217, 232, 0.18)";
  ctx.fillRect(12, 12, w - 24, 28);

  // Mini medical cross
  ctx.fillStyle = "#67D9E8";
  ctx.fillRect(24, 18, 4, 16);
  ctx.fillRect(18, 24, 16, 4);

  // Header status lines
  ctx.fillStyle = "rgba(245, 248, 252, 0.85)";
  ctx.fillRect(44, 20, 62, 5);
  ctx.fillStyle = "rgba(103, 217, 232, 0.55)";
  ctx.fillRect(44, 29, 40, 4);

  // Heartbeat ECG card
  ctx.fillStyle = "rgba(6, 17, 30, 0.65)";
  ctx.fillRect(12, 48, w - 24, 58);

  ctx.save();
  ctx.strokeStyle = "#67D9E8";
  ctx.lineWidth = 3.2;
  ctx.shadowColor = "#67D9E8";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  const phase = (time * 0.7) % 1;
  const midY = 78;
  for (let x = 20; x <= w - 20; x += 3) {
    const t = (x - 20) / (w - 40);
    const local = (t - phase + 1) % 1;
    let dy = 0;
    if (local > 0.25 && local < 0.31) dy = -6;
    else if (local >= 0.31 && local < 0.36) dy = 8;
    else if (local >= 0.36 && local < 0.42) dy = -20;
    else if (local >= 0.42 && local < 0.47) dy = 12;
    else if (local >= 0.53 && local < 0.63) dy = -5;
    if (x === 20) ctx.moveTo(x, midY + dy);
    else ctx.lineTo(x, midY + dy);
  }
  ctx.stroke();
  ctx.restore();

  // Bottom vitals cards (2 rounded metric blocks)
  const pulse = 0.86 + 0.14 * Math.sin(time * 3);
  ctx.fillStyle = "rgba(13, 148, 136, 0.32)";
  ctx.fillRect(12, 114, (w - 32) / 2, 52);
  ctx.fillStyle = "#5EEAD4";
  ctx.fillRect(20, 126, 48 * pulse, 7);
  ctx.fillStyle = "rgba(220, 229, 238, 0.65)";
  ctx.fillRect(20, 140, 38, 5);
  ctx.fillRect(20, 150, 28, 5);

  ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
  ctx.fillRect(20 + (w - 32) / 2, 114, (w - 32) / 2, 52);
  ctx.fillStyle = "#67D9E8";
  ctx.fillRect(28 + (w - 32) / 2, 126, 44, 7);
  ctx.fillStyle = "rgba(220, 229, 238, 0.65)";
  ctx.fillRect(28 + (w - 32) / 2, 140, 34, 5);
  ctx.fillRect(28 + (w - 32) / 2, 150, 42, 5);
}

/**
 * 3D AI Doctor Robot for the Floating AI Assistant.
 * Large glossy porcelain-white head with curved black glass visor, glowing cyan
 * LED eyes, forehead medical cross emblem, white doctor lab coat over light-blue
 * shirt and blue necktie, medical stethoscope draped around neck, healthcare
 * tablet in left hand, waving right hand, and soft rounded proportions.
 */
export function FloatingChibiRobot({ hovered = false }: { hovered?: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hoveredRef = useRef(hovered);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const width = container.clientWidth || 172;
    const height = container.clientHeight || 196;

    // Comfortable full-body framing with margin so head, waving arm, tablet & shoes never clip
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0.06, 1.0, 5.95);
    camera.lookAt(0, 0.95, 0);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Soft Studio CGI Lighting for smooth porcelain & fabric shading
    scene.add(new THREE.HemisphereLight(0xf8fbff, 0x162b42, 1.55));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.25);
    keyLight.position.set(3.2, 5.2, 4.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.15);
    fillLight.position.set(-3.0, 2.8, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x67d9e8, 1.9);
    rimLight.position.set(-2.4, 3.2, -3.5);
    scene.add(rimLight);

    const floorGlowLight = new THREE.PointLight(0x67d9e8, 2.2, 6);
    floorGlowLight.position.set(0, 0.15, 0.5);
    scene.add(floorGlowLight);

    // =========================================================================
    // REALISTIC 3D MATERIALS (Porcelain, Lab Coat, Light-Blue Shirt, Tie, Stethoscope)
    // =========================================================================
    const porcelainMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fc,
      metalness: 0.14,
      roughness: 0.14,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    });

    const labCoatMat = new THREE.MeshStandardMaterial({
      color: 0xf9fcff,
      metalness: 0.04,
      roughness: 0.44,
    });

    const lightBlueShirtMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      metalness: 0.04,
      roughness: 0.52,
    });

    const blueTieMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.14,
      roughness: 0.34,
    });

    const emeraldTealMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      metalness: 0.36,
      roughness: 0.24,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd8e4f0,
      metalness: 0.88,
      roughness: 0.16,
    });

    const stethoscopeTubeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.16,
      roughness: 0.42,
    });

    const trouserMat = new THREE.MeshStandardMaterial({
      color: 0xdbe7f3,
      metalness: 0.08,
      roughness: 0.42,
    });

    const cyanLedMat = new THREE.MeshStandardMaterial({
      color: 0x67d9e8,
      emissive: 0x67d9e8,
      emissiveIntensity: 2.0,
      metalness: 0.1,
      roughness: 0.12,
    });

    // Dynamic Face Visor Canvas Texture
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 512;
    faceCanvas.height = 320;
    const faceCtx = faceCanvas.getContext("2d")!;
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;

    const faceVisorMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      emissiveMap: faceTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.96,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    // Dynamic Healthcare Tablet Canvas Texture
    const tabletCanvas = document.createElement("canvas");
    tabletCanvas.width = 200;
    tabletCanvas.height = 180;
    const tabletCtx = tabletCanvas.getContext("2d")!;
    const tabletTex = new THREE.CanvasTexture(tabletCanvas);
    tabletTex.colorSpace = THREE.SRGBColorSpace;

    const tabletScreenMat = new THREE.MeshStandardMaterial({
      map: tabletTex,
      emissiveMap: tabletTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.94,
      roughness: 0.1,
      metalness: 0.12,
    });

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // =========================================================================
    // SOFT HOLOGRAPHIC RING UNDER FEET
    // =========================================================================
    const baseGroup = new THREE.Group();
    baseGroup.position.y = -0.34;
    rootGroup.add(baseGroup);

    const holoDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.92, 0.035, 48),
      new THREE.MeshBasicMaterial({
        color: 0x67d9e8,
        transparent: true,
        opacity: 0.22,
      }),
    );
    baseGroup.add(holoDisc);

    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.018, 12, 64),
      cyanLedMat,
    );
    holoRing.rotation.x = Math.PI / 2;
    holoRing.position.y = 0.02;
    baseGroup.add(holoRing);

    const holoDash = new THREE.Group();
    holoDash.position.y = 0.03;
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0x0d9488,
      transparent: true,
      opacity: 0.55,
    });
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Mesh(
        new THREE.RingGeometry(0.98, 1.04, 12, 1, 0, Math.PI / 8),
        dashMat,
      );
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = (i / 10) * Math.PI * 2;
      holoDash.add(seg);
    }
    baseGroup.add(holoDash);

    // =========================================================================
    // FULL-BODY PLUMP FRIENDLY 3D DOCTOR ROBOT
    // =========================================================================
    const doctorBody = new THREE.Group();
    doctorBody.position.y = 0.02;
    rootGroup.add(doctorBody);

    // --- SOFT ROUNDED LEGS & SHOES ---
    const buildDoctorLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.21, 0.4, 0);

      // Soft rounded leg
      const thighShin = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.135, 0.28, 16, 24),
        trouserMat,
      );
      thighShin.position.y = -0.22;
      leg.add(thighShin);

      // Teal ankle trim
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(0.128, 0.016, 10, 24),
        emeraldTealMat,
      );
      trim.rotation.x = Math.PI / 2;
      trim.position.y = -0.4;
      leg.add(trim);

      // Plump rounded porcelain shoe
      const shoe = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.145, 0.16, 18, 24),
        porcelainMat,
      );
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1.06, 1, 0.72);
      shoe.position.set(0, -0.49, 0.07);
      leg.add(shoe);

      const sole = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.14, 0.15, 12, 20),
        emeraldTealMat,
      );
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.04, 1, 0.28);
      sole.position.set(0, -0.56, 0.07);
      leg.add(sole);

      return leg;
    };
    doctorBody.add(buildDoctorLeg(-1), buildDoctorLeg(1));

    // --- UPPER BODY: LIGHT-BLUE SHIRT + BLUE TIE + WHITE LAB COAT + STETHOSCOPE ---
    const upperBody = new THREE.Group();
    upperBody.position.y = 0.44;
    doctorBody.add(upperBody);

    // Plump soft torso (light-blue collared shirt visible at front V-opening)
    const shirtTorso = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 40, 40),
      lightBlueShirtMat,
    );
    shirtTorso.scale.set(1.06, 1.12, 0.94);
    shirtTorso.position.y = 0.4;
    upperBody.add(shirtTorso);

    // Crisp light-blue shirt collar wings
    const buildShirtCollar = (side: -1 | 1) => {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.09, 0.04),
        lightBlueShirtMat,
      );
      wing.position.set(side * 0.1, 0.79, 0.27);
      wing.rotation.set(-0.2, side * -0.25, side * -0.35);
      return wing;
    };
    upperBody.add(buildShirtCollar(-1), buildShirtCollar(1));

    // Blue Necktie (knot + tapered tie body + pointed tip)
    const tieGroup = new THREE.Group();
    tieGroup.position.set(0, 0.75, 0.34);
    upperBody.add(tieGroup);

    const tieKnot = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 18, 18),
      blueTieMat,
    );
    tieKnot.scale.set(1.05, 0.9, 0.7);
    tieGroup.add(tieKnot);

    const tieBlade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.068, 0.36, 16),
      blueTieMat,
    );
    tieBlade.scale.set(1, 1, 0.35);
    tieBlade.position.set(0, -0.21, 0.085);
    tieBlade.rotation.x = -0.22;
    tieGroup.add(tieBlade);

    const tieTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.068, 0.11, 16),
      blueTieMat,
    );
    tieTip.scale.set(1, 1, 0.35);
    tieTip.rotation.x = Math.PI - 0.12;
    tieTip.position.set(0, -0.43, 0.12);
    tieGroup.add(tieTip);

    // --- WHITE DOCTOR LAB COAT (ÁO BLOUSE TRẮNG) ---
    const coatGroup = new THREE.Group();
    upperBody.add(coatGroup);

    // Main wrap-around open-front lab coat body (leaves front V open for shirt & tie)
    const coatBodyGeo = new THREE.CylinderGeometry(
      0.44,
      0.56,
      0.86,
      40,
      1,
      false,
      0.48,
      Math.PI * 2 - 0.96,
    );
    const coatBody = new THREE.Mesh(coatBodyGeo, labCoatMat);
    coatBody.scale.set(1.04, 1, 0.94);
    coatBody.position.y = 0.3;
    coatGroup.add(coatBody);

    // Inner back lining so open coat looks solid & tailored
    const coatInner = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.42,
        0.54,
        0.84,
        36,
        1,
        true,
        0.48,
        Math.PI * 2 - 0.96,
      ),
      new THREE.MeshStandardMaterial({
        color: 0xe6eff8,
        roughness: 0.6,
        side: THREE.BackSide,
      }),
    );
    coatInner.scale.set(1.04, 1, 0.94);
    coatInner.position.y = 0.3;
    coatGroup.add(coatInner);

    // Soft rounded shoulder mantle of the lab coat
    const coatShoulders = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.42),
      labCoatMat,
    );
    coatShoulders.scale.set(1.08, 0.72, 0.95);
    coatShoulders.position.y = 0.56;
    coatGroup.add(coatShoulders);

    // Tailored Left & Right Lab Coat Lapels
    const buildLapel = (side: -1 | 1) => {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.44, 0.055),
        labCoatMat,
      );
      lapel.position.set(side * 0.22, 0.52, 0.38);
      lapel.rotation.set(-0.18, side * 0.36, side * 0.24);
      return lapel;
    };
    coatGroup.add(buildLapel(-1), buildLapel(1));

    // Lab coat left chest pocket + teal medical pen clip
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.14, 0.03),
      labCoatMat,
    );
    pocket.position.set(-0.27, 0.42, 0.43);
    pocket.rotation.y = -0.45;
    coatGroup.add(pocket);

    const pocketTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.175, 0.022, 0.034),
      emeraldTealMat,
    );
    pocketTrim.position.set(-0.27, 0.485, 0.43);
    pocketTrim.rotation.y = -0.45;
    coatGroup.add(pocketTrim);

    // Coat buttons on lower right front panel
    for (let b = 0; b < 2; b++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16),
        chromeMat,
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0.22, 0.16 - b * 0.14, 0.47);
      coatGroup.add(btn);
    }

    // Smooth porcelain neck
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.2, 0.18, 24),
      porcelainMat,
    );
    neck.position.y = 0.84;
    upperBody.add(neck);

    // --- MEDICAL STETHOSCOPE DRAPED AROUND NECK ---
    const stethCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 0.26, 0.46), // left chestpiece end
      new THREE.Vector3(-0.24, 0.56, 0.4), // left lapel
      new THREE.Vector3(-0.24, 0.81, 0.16), // left neck
      new THREE.Vector3(0.0, 0.84, -0.25), // back of neck
      new THREE.Vector3(0.24, 0.81, 0.16), // right neck
      new THREE.Vector3(0.24, 0.54, 0.4), // right lapel
      new THREE.Vector3(0.23, 0.34, 0.45), // right binaural end
    ]);
    const stethTube = new THREE.Mesh(
      new THREE.TubeGeometry(stethCurve, 48, 0.026, 12, false),
      stethoscopeTubeMat,
    );
    upperBody.add(stethTube);

    // Metallic Stethoscope Chestpiece (Diaphragm Disc on left front)
    const chestpieceGroup = new THREE.Group();
    chestpieceGroup.position.set(-0.22, 0.23, 0.48);
    chestpieceGroup.rotation.set(0.15, -0.35, 0);
    upperBody.add(chestpieceGroup);

    const cpRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.078, 0.032, 24),
      chromeMat,
    );
    cpRim.rotation.x = Math.PI / 2;
    chestpieceGroup.add(cpRim);

    const cpCenter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.036, 24),
      emeraldTealMat,
    );
    cpCenter.rotation.x = Math.PI / 2;
    chestpieceGroup.add(cpCenter);

    // Metallic Stethoscope Eartip Yoke on right lapel
    const yoke = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.014, 10, 20, Math.PI),
      chromeMat,
    );
    yoke.position.set(0.23, 0.31, 0.46);
    yoke.rotation.set(0.2, 0.35, Math.PI);
    upperBody.add(yoke);

    // --- RIGHT ARM (LAB COAT SLEEVE + SOFT WAVING HAND) ---
    const rightShoulder = new THREE.Group();
    rightShoulder.position.set(0.5, 0.64, 0);
    upperBody.add(rightShoulder);

    const rShoulderRound = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 24, 24),
      labCoatMat,
    );
    rightShoulder.add(rShoulderRound);

    const rUpperSleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.18, 16, 22),
      labCoatMat,
    );
    rUpperSleeve.position.y = -0.16;
    rightShoulder.add(rUpperSleeve);

    const rightElbow = new THREE.Group();
    rightElbow.position.y = -0.31;
    rightShoulder.add(rightElbow);

    const rForearmSleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.105, 0.17, 16, 22),
      labCoatMat,
    );
    rForearmSleeve.position.y = -0.14;
    rightElbow.add(rForearmSleeve);

    const rCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.102, 0.015, 10, 24),
      emeraldTealMat,
    );
    rCuff.rotation.x = Math.PI / 2;
    rCuff.position.y = -0.24;
    rightElbow.add(rCuff);

    const rightWrist = new THREE.Group();
    rightWrist.position.y = -0.29;
    rightElbow.add(rightWrist);

    const rPalm = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 20, 20),
      porcelainMat,
    );
    rPalm.scale.set(1.05, 1.0, 0.72);
    rPalm.position.y = -0.04;
    rightWrist.add(rPalm);

    const rFingers: THREE.Mesh[] = [];
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.068, 10, 14),
        porcelainMat,
      );
      finger.position.set(-0.052 + f * 0.035, -0.13, 0);
      rightWrist.add(finger);
      rFingers.push(finger);
    }

    // --- LEFT ARM (LAB COAT SLEEVE + HOLDING HEALTHCARE TABLET) ---
    const leftShoulder = new THREE.Group();
    leftShoulder.position.set(-0.5, 0.64, 0);
    upperBody.add(leftShoulder);

    const lShoulderRound = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 24, 24),
      labCoatMat,
    );
    leftShoulder.add(lShoulderRound);

    const lUpperSleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.18, 16, 22),
      labCoatMat,
    );
    lUpperSleeve.position.y = -0.16;
    leftShoulder.add(lUpperSleeve);

    const leftElbow = new THREE.Group();
    leftElbow.position.y = -0.31;
    leftShoulder.add(leftElbow);

    const lForearmSleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.105, 0.17, 16, 22),
      labCoatMat,
    );
    lForearmSleeve.position.y = -0.14;
    leftElbow.add(lForearmSleeve);

    const lCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.102, 0.015, 10, 24),
      emeraldTealMat,
    );
    lCuff.rotation.x = Math.PI / 2;
    lCuff.position.y = -0.24;
    leftElbow.add(lCuff);

    const leftHand = new THREE.Group();
    leftHand.position.y = -0.3;
    leftElbow.add(leftHand);

    const lPalm = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 18, 18),
      porcelainMat,
    );
    leftHand.add(lPalm);

    // Sleek Healthcare Tablet in Left Hand
    const tabletGroup = new THREE.Group();
    tabletGroup.position.set(-0.08, -0.02, 0.17);
    tabletGroup.rotation.set(-0.25, 0.36, 0.12);
    leftHand.add(tabletGroup);

    const tabletBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.44, 0.042),
      stethoscopeTubeMat,
    );
    tabletGroup.add(tabletBody);

    const tabletRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.46, 0.026),
      cyanLedMat,
    );
    tabletRim.position.z = -0.002;
    tabletGroup.add(tabletRim);

    const tabletDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.38),
      tabletScreenMat,
    );
    tabletDisplay.position.z = 0.023;
    tabletGroup.add(tabletDisplay);

    leftShoulder.rotation.set(-0.34, 0.1, -0.34);
    leftElbow.rotation.set(-0.92, 0, 0.18);

    // --- LARGE ROUNDED PORCELAIN HEAD + CURVED VISOR + FOREHEAD MEDICAL CROSS ---
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.48;
    upperBody.add(headGroup);

    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 48, 48),
      porcelainMat,
    );
    cranium.scale.set(1.08, 0.98, 1.0);
    headGroup.add(cranium);

    // Curved glossy black glass face visor
    const visorGeo = new THREE.SphereGeometry(
      0.758,
      48,
      36,
      -Math.PI * 0.34,
      Math.PI * 0.68,
      Math.PI * 0.28,
      Math.PI * 0.48,
    );
    const visor = new THREE.Mesh(visorGeo, faceVisorMat);
    visor.scale.set(1.075, 0.975, 1.005);
    visor.rotation.y = Math.PI / 2;
    headGroup.add(visor);

    // Forehead Medical Cross Emblem (+ on glossy circular badge)
    const crossBadge = new THREE.Group();
    crossBadge.position.set(0, 0.48, 0.61);
    crossBadge.rotation.x = -0.58;
    headGroup.add(crossBadge);

    const badgePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.155, 0.036, 32),
      chromeMat,
    );
    badgePlate.rotation.x = Math.PI / 2;
    crossBadge.add(badgePlate);

    const badgeFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.04, 32),
      porcelainMat,
    );
    badgeFace.rotation.x = Math.PI / 2;
    crossBadge.add(badgeFace);

    const crossVert = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.15, 0.026),
      emeraldTealMat,
    );
    crossVert.position.z = 0.018;
    crossBadge.add(crossVert);

    const crossHoriz = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.052, 0.026),
      emeraldTealMat,
    );
    crossHoriz.position.z = 0.018;
    crossBadge.add(crossHoriz);

    // Soft Rounded Porcelain & Cyan Ear Domes
    const buildEar = (side: -1 | 1) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.79, -0.02, 0);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 24, 24),
        porcelainMat,
      );
      dome.scale.set(0.55, 1, 1);
      ear.add(dome);

      const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.018, 12, 32),
        cyanLedMat,
      );
      ledRing.rotation.y = Math.PI / 2;
      ledRing.position.x = side * 0.07;
      ear.add(ledRing);

      return ear;
    };
    headGroup.add(buildEar(-1), buildEar(1));

    // =========================================================================
    // POINTER TRACKING & SMOOTH ANIMATION LOOP
    // =========================================================================
    let targetMouseX = 0;
    let targetMouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;
    let lastPointerAt = 0;
    let blinkState = 0;
    let nextBlinkAt = 2.0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.42;
      targetMouseX = Math.max(-1, Math.min(1, (e.clientX - cx) / 420));
      targetMouseY = Math.max(-1, Math.min(1, (e.clientY - cy) / 360));
      lastPointerAt = performance.now();
    };

    const onResize = () => {
      const w = container.clientWidth || 172;
      const h = container.clientHeight || 196;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let raf = 0;
    const startTime = performance.now();
    let lastRenderAt = 0;
    let minFrameGap = 0;

    const renderFrame = (now: number) => {
      const t = (now - startTime) * 0.001;
      const isHovered = hoveredRef.current;

      const pointerFresh = now - lastPointerAt < 3500;
      const desiredX = pointerFresh ? targetMouseX : Math.sin(t * 0.55) * 0.24;
      const desiredY = pointerFresh ? targetMouseY : Math.cos(t * 0.42) * 0.12;
      curMouseX += (desiredX - curMouseX) * 0.08;
      curMouseY += (desiredY - curMouseY) * 0.08;

      // Natural blinking
      if (t > nextBlinkAt) {
        const dt = t - nextBlinkAt;
        if (dt < 0.18) {
          blinkState = Math.sin((dt / 0.18) * Math.PI);
        } else {
          blinkState = 0;
          nextBlinkAt = t + 2.4 + Math.random() * 2.2;
        }
      }

      drawDoctorFace(
        faceCtx,
        faceCanvas.width,
        faceCanvas.height,
        curMouseX,
        curMouseY,
        blinkState,
        isHovered,
        t,
      );
      faceTex.needsUpdate = true;

      drawHealthcareTablet(
        tabletCtx,
        tabletCanvas.width,
        tabletCanvas.height,
        t,
      );
      tabletTex.needsUpdate = true;

      // Gentle floating bobbing & friendly cursor tilt
      doctorBody.position.y = 0.04 + Math.sin(t * 2.1) * 0.06;
      rootGroup.rotation.y += (curMouseX * 0.28 - rootGroup.rotation.y) * 0.08;
      rootGroup.rotation.x += (curMouseY * 0.09 - rootGroup.rotation.x) * 0.08;

      // Expressive head tilt
      headGroup.rotation.y = curMouseX * 0.3 + Math.sin(t * 0.7) * 0.06;
      headGroup.rotation.x = curMouseY * 0.15 + Math.sin(t * 1.05) * 0.035;
      headGroup.rotation.z = Math.sin(t * 0.85) * 0.055;

      // Friendly waving right hand
      const waveSpeed = isHovered ? 5.0 : 3.0;
      const waveAmp = isHovered ? 0.38 : 0.24;
      rightShoulder.rotation.z = 2.2 + Math.sin(t * waveSpeed) * waveAmp;
      rightShoulder.rotation.x = -0.22;
      rightElbow.rotation.z = 0.26 + Math.sin(t * waveSpeed - 0.5) * 0.18;
      rightWrist.rotation.z = Math.sin(t * waveSpeed - 0.9) * 0.15;

      rFingers.forEach((f, idx) => {
        f.rotation.x = -(0.16 + Math.sin(t * 3.2 + idx * 0.4) * 0.12);
      });

      // Subtle breathing motion on tablet arm
      leftShoulder.rotation.x = -0.34 + Math.sin(t * 1.5) * 0.04;

      // Hologram base spin & pulse
      holoDash.rotation.y = t * 0.65;
      cyanLedMat.emissiveIntensity =
        (isHovered ? 2.4 : 1.9) + Math.sin(t * 2.8) * 0.3;

      renderer.render(scene, camera);
    };

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      if (minFrameGap > 0 && now - lastRenderAt < minFrameGap) return;
      const frameStart = performance.now();
      renderFrame(now);
      const elapsed = performance.now() - frameStart;
      lastRenderAt = now;
      minFrameGap = elapsed > 28 ? 90 : 0;
    };

    if (reducedMotion) {
      renderFrame(startTime);
    } else {
      raf = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      faceTex.dispose();
      tabletTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="floating-chibi-canvas"
      role="img"
      aria-label="Robot bác sĩ AI 3D NurseMate mặc áo blouse trắng, đeo ống nghe và cầm máy tính bảng y khoa"
    />
  );
}
