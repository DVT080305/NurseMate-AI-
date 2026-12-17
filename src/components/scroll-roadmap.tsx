"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Cpu } from "lucide-react";
import { Magnetic } from "@/components/motion-primitives";
import { AnimatedBackground } from "@/components/animated-background";

const STEPS = [
  {
    n: "01",
    code: "SELECT MODULE",
    title: "Chọn trụ cột bạn muốn ôn tập",
    text: "Quy trình điều dưỡng, thuật ngữ chuyên ngành Anh – Việt, luyện tập tình huống hay định hướng nghề nghiệp.",
  },
  {
    n: "02",
    code: "NEURAL DIALOGUE",
    title: "Đặt câu hỏi và phản biện chuyên sâu",
    text: "Trò chuyện tự nhiên bằng tiếng Việt. Yêu cầu sơ đồ hóa từng bước, ví dụ minh họa hoặc thử sức câu hỏi trắc nghiệm.",
  },
  {
    n: "03",
    code: "KNOWLEDGE SYNC",
    title: "Lưu trữ tri thức và theo dõi tiến bộ",
    text: "Hội thoại được tự động lưu và sắp xếp khoa học trong không gian cá nhân để ôn tập hiệu quả dài lâu.",
  },
];

/**
 * Scroll-driven glowing timeline: conduit fills smoothly as user scrolls,
 * sequentially illuminating nodes 01 -> 02 -> 03.
 */
export function ScrollRoadmap({ signedIn = false }: { signedIn?: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0.35);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let raf = 0;
    const update = () => {
      raf = 0;
      if (reduced) {
        setProgress(1);
        return;
      }
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const raw = (vh * 0.82 - rect.top) / (rect.height + vh * 0.35);
      const p = Math.max(0.08, Math.min(1, raw));
      setProgress(p);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    raf = requestAnimationFrame(update);
    if (reduced) {
      return () => {
        if (raf) cancelAnimationFrame(raf);
      };
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="pipeline-section bg-host"
      id="cach-hoc"
      style={{ "--road-p": progress.toFixed(3) } as React.CSSProperties}
    >
      <AnimatedBackground
        theme="dark"
        intensity="section"
        blendTop="from-light"
        blendBottom="to-light"
      />
      <div className="container bg-content">
        <div className="pipeline-header">
          <div>
            <span className="eyebrow eyebrow-dark">
              <Cpu size={13} /> LỘ TRÌNH TƯƠNG TÁC THEO TIẾN ĐỘ
            </span>
            <h2>Một câu hỏi nhỏ. Một bước tiến lớn.</h2>
          </div>
          <Magnetic strength={0.2}>
            <Link
              href={signedIn ? "/chat" : "/register"}
              className="button button-ice"
            >
              {signedIn ? "Vào trò chuyện AI" : "Tạo tài khoản miễn phí"}{" "}
              <ArrowRight size={18} />
            </Link>
          </Magnetic>
        </div>

        <div className="pipeline-track">
          <div className="pipeline-rail" aria-hidden="true">
            <span className="pipeline-rail-fill" />
          </div>
          {STEPS.map((step, index) => {
            const threshold = (index + 0.35) / STEPS.length;
            const lit = progress >= threshold;
            return (
              <article
                key={step.n}
                className={`pipeline-node ${lit ? "pipeline-node-lit" : ""}`}
              >
                <div className="pipeline-node-top">
                  <span className="pipeline-num">{step.n}</span>
                  <span className="pipeline-code">{step.code}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
