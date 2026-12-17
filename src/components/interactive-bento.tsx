"use client";

import { useState } from "react";
import {
  Check,
  Activity,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { TiltCard } from "@/components/motion-primitives";

/**
 * Interactive Bento Grid with live animated micro-visualizations
 * replacing standard repetitive benefit cards.
 */
export function InteractiveBento() {
  const [simOption, setSimOption] = useState(0);

  return (
    <div className="interactive-bento">
      {/* BENTO 1 (Wide 7-col): Structured Clinical Clarity + Live Waveform */}
      <TiltCard maxTilt={4} className="ib-span-7 ib-card ib-card-dark">
        <div className="ib-head">
          <span className="ib-icon">
            <Layers size={18} />
          </span>
          <span className="ib-tag">STRUCTURED OUTPUT</span>
        </div>
        <h3>Giải thích mạch lạc, đúng trọng tâm học tập</h3>
        <p>
          Trình bày khoa học theo từng bước lâm sàng rõ ràng, tối ưu khả năng
          đọc trên cả máy tính và điện thoại.
        </p>
        <div className="ib-visual-wave" aria-hidden="true">
          <svg viewBox="0 0 320 64" className="ib-wave-svg">
            <defs>
              <linearGradient id="ibWaveGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0D9488" />
                <stop offset="55%" stopColor="#67D9E8" />
                <stop offset="100%" stopColor="#F5F8FC" />
              </linearGradient>
            </defs>
            <path
              d="M0 36 L58 36 L72 18 L86 52 L100 10 L114 44 L128 36 L194 36 L208 20 L222 48 L236 14 L250 40 L264 36 L320 36"
              fill="none"
              stroke="url(#ibWaveGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="robot-ecg-line"
            />
          </svg>
          <div className="ib-chips-row">
            <span>
              <Check size={12} /> Nguyên tắc vô khuẩn
            </span>
            <span>
              <Check size={12} /> Đối chiếu phác đồ
            </span>
            <span>
              <Check size={12} /> Ghi nhớ nhanh
            </span>
          </div>
        </div>
      </TiltCard>

      {/* BENTO 2 (5-col): Adaptive Pacing Ring */}
      <TiltCard maxTilt={5} className="ib-span-5 ib-card">
        <div className="ib-head">
          <span className="ib-icon ib-icon-light">
            <Activity size={18} />
          </span>
          <span className="ib-tag ib-tag-light">ADAPTIVE PACE</span>
        </div>
        <h3>Chủ động ôn tập theo đúng nhịp độ cá nhân</h3>
        <p>
          Học lại những phần còn yếu nhiều lần trong không gian tĩnh tại, không
          áp lực.
        </p>
        <div className="ib-ring-visual" aria-hidden="true">
          <svg viewBox="0 0 120 120" width="94" height="94">
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="#DCE5EE"
              strokeWidth="7"
            />
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="#0D9488"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="210 290"
              className="ib-ring-spin"
            />
            <circle
              cx="60"
              cy="60"
              r="32"
              fill="none"
              stroke="#67D9E8"
              strokeWidth="2"
              strokeDasharray="6 6"
              className="ib-ring-spin-rev"
            />
          </svg>
          <div className="ib-ring-label">
            <strong>24/7</strong>
            <small>Theo nhịp của bạn</small>
          </div>
        </div>
      </TiltCard>

      {/* BENTO 3 (5-col): Interactive Mini Clinical Scenario Preview */}
      <TiltCard maxTilt={5} className="ib-span-5 ib-card">
        <div className="ib-head">
          <span className="ib-icon ib-icon-light">
            <ShieldCheck size={18} />
          </span>
          <span className="ib-tag ib-tag-light">CASE REFLEX</span>
        </div>
        <h3>Rèn tư duy phản xạ qua tình huống giả định</h3>
        <p>
          Thực hành phân tích ca học tập và nhận phản hồi chi tiết ngay lập tức.
        </p>
        <div className="ib-mini-sim">
          <div className="ib-sim-tabs" role="group" aria-label="Ví dụ phản xạ">
            {["Đánh giá dấu hiệu", "Ưu tiên an toàn"].map((label, idx) => (
              <button
                key={label}
                type="button"
                className={simOption === idx ? "active" : ""}
                onClick={() => setSimOption(idx)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="ib-sim-out">
            <Sparkles size={13} />
            {simOption === 0
              ? "Kiểm tra dấu hiệu sinh tồn (SpO₂, mạch, huyết áp) trước khi đánh giá bước tiếp theo."
              : "Luôn đối chiếu đúng người bệnh, đúng quy trình và báo cáo kịp thời khi có bất thường."}
          </p>
        </div>
      </TiltCard>

      {/* BENTO 4 (Wide 7-col): Career Trajectory Bars */}
      <TiltCard maxTilt={4} className="ib-span-7 ib-card ib-card-gradient">
        <div className="ib-head">
          <span className="ib-icon ib-icon-light">
            <Compass size={18} />
          </span>
          <span className="ib-tag ib-tag-light">CAREER ROADMAP</span>
        </div>
        <h3>Gắn kết kiến thức hôm nay với mục tiêu nghề nghiệp</h3>
        <p>
          Cá nhân hóa lộ trình phát triển điều dưỡng theo trình độ hiện tại và
          định hướng dài hạn của chính bạn.
        </p>
        <div className="ib-bars-visual" aria-hidden="true">
          {[
            { label: "Nền tảng", h: 42 },
            { label: "Thực hành", h: 64 },
            { label: "Chuyên khoa", h: 82 },
            { label: "Phát triển", h: 100 },
          ].map((bar, i) => (
            <div key={bar.label} className="ib-bar-col">
              <span
                className="ib-bar-fill"
                style={{
                  height: `${bar.h}%`,
                  animationDelay: `${i * 0.25}s`,
                }}
              />
              <small>{bar.label}</small>
            </div>
          ))}
        </div>
      </TiltCard>
    </div>
  );
}
