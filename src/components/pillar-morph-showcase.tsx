"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Activity, Cpu } from "lucide-react";
import { categories } from "@/lib/categories";
import { CategoryIcon } from "@/components/category-icon";
import { TiltCard } from "@/components/motion-primitives";

const MORPH_SCENES = [
  {
    src: "/images/module-procedures-3d.jpg",
    alt: "Mô hình 3D bàn tay robot ceramic tương tác quy trình điều dưỡng vô khuẩn holographic",
    telemetry: "MODULE 01 · ASEPTIC PROTOCOL",
    metric: "Step-by-step Clinical Verification",
    wave: "M0 24 L26 24 L36 12 L46 34 L56 8 L66 28 L76 24 L120 24",
  },
  {
    src: "/images/module-terminology-3d.jpg",
    alt: "Quả cầu tri thức neural 3D liên kết thuật ngữ y khoa Anh - Việt",
    telemetry: "MODULE 02 · LEXICON CORE EN↔VI",
    metric: "Bilingual Semantic Medical Graph",
    wave: "M0 24 Q20 6 40 24 T80 24 T120 24",
  },
  {
    src: "/images/module-scenarios-3d.jpg",
    alt: "Buồng mô phỏng lâm sàng 3D hiển thị sóng điện tâm đồ ECG và tình huống điều dưỡng",
    telemetry: "MODULE 03 · CLINICAL SIMULATOR",
    metric: "Adaptive Case Reasoning Engine",
    wave: "M0 24 L18 24 L24 14 L32 36 L40 6 L48 30 L56 24 L82 24 L90 12 L98 32 L106 24 L120 24",
  },
  {
    src: "/images/module-career-3d.jpg",
    alt: "Cấu trúc xoắn ốc 3D phát sáng biểu trưng cho lộ trình định hướng nghề nghiệp điều dưỡng",
    telemetry: "MODULE 04 · CAREER TRAJECTORY",
    metric: "3-Stage Personalized Roadmap AI",
    wave: "M0 36 Q34 32 58 22 T120 8",
  },
];

/**
 * Interactive 4-Pillar Command Matrix with 4 unique 3D CGI morphing scenes
 * and live animated telemetry waves. Keeps `#chuc-nang .feature-card` (count = 4).
 */
export function PillarMorphShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeCat = categories[activeIndex];
  const activeScene = MORPH_SCENES[activeIndex];

  return (
    <div className="pillar-command-grid">
      {/* LEFT: Sticky Holographic 3D Image Morphing Chamber */}
      <div className="morph-chamber">
        <div className="morph-frame">
          {MORPH_SCENES.map((scene, idx) => (
            <div
              key={scene.src}
              className={`morph-layer ${idx === activeIndex ? "morph-layer-active" : ""}`}
              aria-hidden={idx !== activeIndex}
            >
              <Image
                src={scene.src}
                alt={scene.alt}
                fill
                sizes="(max-width: 1040px) 100vw, 46vw"
                className="morph-img"
              />
            </div>
          ))}
          <div className="morph-scanline" aria-hidden="true" />
          <div className="morph-hud-top">
            <span className="hud-chip">
              <span className="status-dot" /> {activeScene.telemetry}
            </span>
            <span className="hud-index">/{activeCat.number}</span>
          </div>
          <div className="morph-hud-bottom">
            <div className="morph-hud-row">
              <div className="morph-hud-meta">
                <Cpu size={15} />
                <span>{activeScene.metric}</span>
              </div>
              <svg
                viewBox="0 0 120 42"
                width="96"
                height="30"
                className="morph-live-wave"
                aria-hidden="true"
              >
                <path
                  d={activeScene.wave}
                  fill="none"
                  stroke="#67D9E8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="robot-ecg-line"
                />
              </svg>
            </div>
            <p className="morph-hud-prompt">“{activeCat.prompt}”</p>
            <div className="morph-bars" aria-hidden="true">
              {categories.map((c, idx) => (
                <span
                  key={c.id}
                  className={idx === activeIndex ? "active" : ""}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Interactive 4-Pillar Precision Stack */}
      <div className="pillar-stack">
        {categories.map((c, index) => (
          <TiltCard key={c.id} maxTilt={4} className="pillar-tilt">
            <Link
              href={`/chat?category=${c.id}`}
              className={`feature-card ${c.color} ${index === activeIndex ? "feature-card-active" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
            >
              <div className="pillar-row-head">
                <span className={`round-icon round-icon-md ${c.color}`}>
                  <CategoryIcon category={c.id} size={20} />
                </span>
                <div className="pillar-row-title">
                  <span className="pillar-code">MODULE /{c.number}</span>
                  <h3>{c.title}</h3>
                </div>
                <span className="pillar-arrow" aria-hidden="true">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <p className="pillar-desc">{c.description}</p>
              <div className="pillar-meta-bar">
                <span className="pillar-tag">
                  <Activity size={13} /> {c.short}
                </span>
                <span className="feature-link">Mở module AI</span>
              </div>
            </Link>
          </TiltCard>
        ))}
      </div>
    </div>
  );
}
