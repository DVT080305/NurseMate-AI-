import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  Heart,
  Sparkles,
  Stethoscope,
  GraduationCap,
  BookOpen,
  MessageSquareText,
  BookmarkCheck,
  Clock,
  BrainCircuit,
  Activity,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Reveal } from "@/components/reveal";
import { SiteHeader } from "@/components/site-header";
import { Robot3DCanvas } from "@/components/robot-3d-canvas";
import { AnimatedBackground } from "@/components/animated-background";
import { PillarMorphShowcase } from "@/components/pillar-morph-showcase";
import { HomeVideosSection } from "@/components/home-videos-section";
import { HomeNotebooksSection } from "@/components/home-notebooks-section";
import { FloatingAiAssistant } from "@/components/floating-ai-assistant";
import { ScrollRoadmap } from "@/components/scroll-roadmap";
import { InteractiveBento } from "@/components/interactive-bento";
import { getLatestPublicVideos } from "@/lib/videos";
import { getLatestPublicNotebooks } from "@/lib/notebooks";
import { getOptionalUser } from "@/lib/auth";
import {
  Magnetic,
  MouseParallax,
  CinematicScrollStage,
  LivingImage,
} from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [
    user,
    { videos, loadError },
    { notebooks, loadError: notebooksError },
  ] = await Promise.all([
    getOptionalUser(),
    getLatestPublicVideos(3),
    getLatestPublicNotebooks(4),
  ]);
  const signedIn = Boolean(user);
  const startHref = signedIn ? "/chat" : "/register";
  return (
    <>
      <SiteHeader initialSignedIn={signedIn} />

      <main id="main" className="landing-main">
        {/* STAGE 1 — IMMERSIVE DEEP NAVY HERO + REAL-TIME 3D PBR ROBOT */}
        <section className="hero-futuristic bg-host">
          <AnimatedBackground theme="dark" intensity="hero" />
          <MouseParallax depth={-16} className="hero-orb-layer">
            <div className="hero-orb hero-orb-cyan" aria-hidden="true" />
            <div className="hero-orb hero-orb-teal" aria-hidden="true" />
          </MouseParallax>

          <div className="container hero-grid">
            <Reveal variant="up" className="hero-copy">
              <div className="eyebrow eyebrow-dark">
                <span className="status-dot" /> NEXT-GEN CLINICAL AI · ĐIỀU
                DƯỠNG TƯƠNG LAI
              </div>
              <h1>
                Vững kiến thức.
                <br />
                Tự tin thực hành.
                <br />
                <span className="gradient-text-light">Sẵn sàng tương lai.</span>
              </h1>
              <p className="hero-lead">
                Hệ sinh thái trợ lý y khoa trí tuệ nhân tạo thế hệ mới dành
                riêng cho ngành điều dưỡng. Mô phỏng quy trình lâm sàng, giải mã
                thuật ngữ chuyên ngành, luyện phản xạ tình huống và hoạch định
                lộ trình sự nghiệp.
              </p>

              <div className="hero-actions">
                <Magnetic strength={0.22}>
                  <Link href={startHref} className="button">
                    Bắt đầu hành trình học tập <ArrowUpRight size={18} />
                  </Link>
                </Magnetic>
                <Magnetic strength={0.16}>
                  <a href="#chuc-nang" className="button button-dark-outline">
                    Khám phá hệ thống AI <ArrowRight size={17} />
                  </a>
                </Magnetic>
              </div>

              <div className="hero-telemetry-bar" aria-label="Thông số hệ thống">
                <div className="telemetry-node">
                  <strong>04 Modules</strong>
                  <span>Chuyên sâu điều dưỡng</span>
                </div>
                <div className="telemetry-node">
                  <strong>24/7 Neural AI</strong>
                  <span>Phân tích tiếng Việt chuẩn xác</span>
                </div>
                <div className="telemetry-node">
                  <strong>An toàn y khoa</strong>
                  <span>Chuẩn mực học thuật lâm sàng</span>
                </div>
              </div>

              <div className="hero-note hero-note-dark">
                <ShieldCheck size={16} />
                <span>
                  Hỗ trợ học tập chuyên ngành · Không thay thế hướng dẫn lâm sàng
                </span>
              </div>
            </Reveal>

            <Reveal variant="scale" delay={80} className="hero-robot-col">
              <div className="robot-command-deck">
                <Robot3DCanvas variant="hero" interactive />

                <MouseParallax depth={14} className="deck-float deck-float-left">
                  <div className="holo-pill">
                    <span className="holo-pill-icon">
                      <Activity size={16} />
                    </span>
                    <div>
                      <strong>Real-Time 3D Robot</strong>
                      <small>Di chuột hoặc chạm để tương tác</small>
                    </div>
                  </div>
                </MouseParallax>
              </div>
            </Reveal>
          </div>
        </section>

        {/* STAGE 2 — MIDNIGHT BLUE TELEMETRY RIBBON */}
        <section className="telemetry-ribbon bg-host" aria-label="Nền tảng công nghệ">
          <AnimatedBackground
            theme="dark"
            intensity="subtle"
            blendBottom="to-light"
          />
          <div className="container telemetry-ribbon-grid bg-content">
            <Reveal variant="up" className="ribbon-item">
              <span className="ribbon-icon">
                <GraduationCap size={19} strokeWidth={1.8} />
              </span>
              <div>
                <strong>Kiến trúc chuyên biệt Điều dưỡng</strong>
                <p>Huấn luyện theo tư duy lâm sàng &amp; chuẩn mực học thuật</p>
              </div>
            </Reveal>
            <Reveal variant="up" delay={70} className="ribbon-item">
              <span className="ribbon-icon">
                <BookOpen size={19} strokeWidth={1.8} />
              </span>
              <div>
                <strong>Liên kết thuật ngữ Anh – Việt tức thì</strong>
                <p>Giải nghĩa có hệ thống, dễ ghi nhớ và ứng dụng thực hành</p>
              </div>
            </Reveal>
            <Reveal variant="up" delay={140} className="ribbon-item">
              <span className="ribbon-icon">
                <ShieldCheck size={19} strokeWidth={1.8} />
              </span>
              <div>
                <strong>Đề cao an toàn người bệnh</strong>
                <p>Luôn nhắc đối chiếu phác đồ bệnh viện và người hướng dẫn</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* STAGE 3 — ICE WHITE LIGHT CONTRAST: 4 UNIQUE 3D MODULES WITH IMAGE MORPHING */}
        <section className="section section-light bg-host" id="chuc-nang">
          <AnimatedBackground
            theme="light"
            intensity="section"
            variant="modules"
            blendTop="from-dark"
            blendBottom="to-dark"
          />
          <div className="container bg-content">
            <Reveal
              variant="up"
              className="section-heading section-heading-single"
            >
              <div>
                <span className="eyebrow">
                  <Sparkles size={13} /> HỆ THỐNG 04 MODULE TRÍ TUỆ NHÂN TẠO
                </span>
                <h2>Bạn muốn kích hoạt module học tập nào?</h2>
              </div>
            </Reveal>

            <PillarMorphShowcase />
          </div>
        </section>

        {/* STAGE 4 — DEEP NAVY CINEMATIC SCROLL + ROTATING HOLOGRAM + LIVE ECG STREAM */}
        <CinematicScrollStage className="showcase-futuristic bg-host" id="trai-nghiem">
          <AnimatedBackground
            theme="dark"
            intensity="section"
            blendTop="from-light"
            blendBottom="to-light"
          />
          <div className="container showcase-grid bg-content">
            <div className="showcase-media">
              <div className="cinematic-photo-wrap">
                <LivingImage
                  src="/images/ai-humanoid-lab.jpg"
                  alt="Trợ lý người máy y khoa AI trình chiếu giao diện sinh hiệu holographic trong phòng mô phỏng hiện đại"
                  width={1280}
                  height={720}
                  className="showcase-image-card"
                >
                  <div className="cinemagraph-scan" aria-hidden="true" />
                  {/* Live Rotating Medical Hologram Overlay */}
                  <div className="showcase-holo-badge" aria-hidden="true">
                    <svg viewBox="0 0 80 80" width="54" height="54">
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="none"
                        stroke="#67D9E8"
                        strokeWidth="1.5"
                        strokeDasharray="12 6"
                        className="ib-ring-spin"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="24"
                        fill="none"
                        stroke="#0D9488"
                        strokeWidth="1.5"
                        strokeDasharray="6 6"
                        className="ib-ring-spin-rev"
                      />
                      <path
                        d="M18 40 H30 L35 28 L42 52 L47 36 L52 40 H62"
                        fill="none"
                        stroke="#67D9E8"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="robot-ecg-line"
                      />
                    </svg>
                    <div>
                      <strong>74 BPM</strong>
                      <small>AI DATA STREAM</small>
                    </div>
                  </div>
                </LivingImage>
              </div>

              <div className="cinematic-overlay-wrap">
                <div className="holo-chat-console">
                  <div className="preview-header">
                    <div className="preview-header-left">
                      <span className="preview-robot-avatar">
                        <Image
                          src="/images/ai-humanoid-bust.jpg"
                          alt="NurseMate AI Avatar"
                          width={38}
                          height={38}
                        />
                      </span>
                      <div>
                        <strong>NurseMate AI · Clinical Engine</strong>
                        <small>Structured Response · WHO Protocol</small>
                      </div>
                    </div>
                    <span className="hud-live-tag">
                      <span className="status-dot" /> LIVE
                    </span>
                  </div>
                  <div className="preview-bubble preview-bubble-user">
                    Mình cần ôn lại 5 thời điểm vệ sinh tay của WHO trước buổi
                    thực tập lâm sàng ngày mai.
                  </div>
                  <div className="preview-bubble preview-bubble-ai">
                    <strong>5 thời điểm vệ sinh tay (WHO):</strong> (1) Trước
                    khi tiếp xúc người bệnh, (2) Trước thủ thuật vô khuẩn, (3)
                    Sau nguy cơ phơi nhiễm dịch tiết, (4) Sau khi tiếp xúc người
                    bệnh, (5) Sau khi chạm vật dụng xung quanh...
                  </div>
                </div>
              </div>
            </div>

            <Reveal variant="left" delay={80} className="showcase-copy-dark">
              <span className="eyebrow eyebrow-dark">
                <BrainCircuit size={14} /> HOLOGRAPHIC CLINICAL INTELLIGENCE
              </span>
              <h2>
                Học chủ động hơn mỗi ngày cùng{" "}
                <span className="gradient-text-light">
                  trợ lý người máy AI điều dưỡng
                </span>
                .
              </h2>
              <p className="showcase-lead-dark">
                Thay vì tra cứu rời rạc qua hàng chục giáo trình, NurseMate AI
                tổng hợp tri thức theo cấu trúc lâm sàng mạch lạc, phản biện
                tình huống và đồng hành theo đúng nhịp học của bạn.
              </p>

              <div className="tech-feature-list">
                <div className="tech-feature-item">
                  <span className="tech-item-icon">
                    <MessageSquareText size={19} strokeWidth={1.7} />
                  </span>
                  <div>
                    <strong>Hỏi đáp đa tầng theo ngữ cảnh lâm sàng</strong>
                    <p>
                      Đặt câu hỏi tiếp nối để đào sâu nguyên lý từng bước hoặc
                      phân biệt nhanh các khái niệm dễ nhầm lẫn.
                    </p>
                  </div>
                </div>
                <div className="tech-feature-item">
                  <span className="tech-item-icon">
                    <BookmarkCheck size={19} strokeWidth={1.7} />
                  </span>
                  <div>
                    <strong>Kho lưu trữ tri thức cá nhân hóa</strong>
                    <p>
                      Mọi hội thoại được phân loại theo module và bảo toàn riêng
                      tư trong tài khoản để tra cứu lại bất cứ lúc nào.
                    </p>
                  </div>
                </div>
                <div className="tech-feature-item">
                  <span className="tech-item-icon">
                    <Clock size={19} strokeWidth={1.7} />
                  </span>
                  <div>
                    <strong>Phản hồi tức thì mọi lúc, mọi nơi</strong>
                    <p>
                      Ôn bài trước giờ thi, chuẩn bị trực lâm sàng hay lập lộ
                      trình nghề nghiệp ngay trên máy tính hoặc điện thoại.
                    </p>
                  </div>
                </div>
              </div>

              <Magnetic strength={0.2}>
                <Link href="/chat" className="button">
                  Kích hoạt AI Chat ngay <ArrowUpRight size={18} />
                </Link>
              </Magnetic>
            </Reveal>
          </div>
        </CinematicScrollStage>

        {/* STAGE 4.5 — PUBLIC LEARNING REFERENCE VIDEOS (LATEST 3 FROM SUPABASE) */}
        <HomeVideosSection videos={videos} loadError={loadError} />

        {/* STAGE 5 — MIDNIGHT BLUE SCROLL-DRIVEN GLOWING TIMELINE */}
        <ScrollRoadmap signedIn={signedIn} />

        {/* STAGE 6 — ICE WHITE LIGHT CONTRAST: INTERACTIVE BENTO GRID */}
        <section className="section section-light bg-host" id="gia-tri">
          <AnimatedBackground
            theme="light"
            intensity="section"
            blendTop="from-dark"
            blendBottom="to-dark"
          />
          <div className="container bg-content">
            <Reveal variant="up" className="section-heading">
              <div>
                <span className="eyebrow">HỌC VỮNG HƠN · ĐI XA HƠN</span>
                <h2>
                  Công nghệ tương lai cho những người{" "}
                  <span className="gradient-text">chọn nghề chăm sóc</span>.
                </h2>
              </div>
              <div>
                <p>
                  Sự tự tin trên lâm sàng bắt đầu từ nền tảng kiến thức chuẩn
                  xác. NurseMate AI kết hợp sức mạnh trí tuệ nhân tạo với sự
                  chỉn chu học thuật.
                </p>
                <div className="benefit-pill-row">
                  <span className="benefit-pill">
                    <Stethoscope size={15} /> Chuẩn hóa tư duy lâm sàng
                  </span>
                  <span className="benefit-pill">
                    <GraduationCap size={15} /> Thiết kế cho sinh viên
                  </span>
                  <span className="benefit-pill">
                    <Heart size={15} /> Đề cao y đức
                  </span>
                </div>
              </div>
            </Reveal>

            <InteractiveBento />
          </div>
        </section>

        {/* STAGE 6.5 — PUBLIC NOTEBOOKLM DOCUMENT LIBRARY (LATEST 4 FROM SUPABASE) */}
        <HomeNotebooksSection
          notebooks={notebooks}
          loadError={notebooksError}
        />

        {/* STAGE 7 — DEEP NAVY PORTAL CTA WITH WAVING 3D ROBOT */}
        <section className="cta-band bg-host">
          <AnimatedBackground
            theme="light"
            intensity="subtle"
            blendBottom="to-dark"
          />
          <div className="container bg-content">
            <Reveal variant="scale">
              <div className="cta-portal cta-portal-3d bg-host">
                <AnimatedBackground theme="dark" intensity="section" />
                <div className="cta-copy">
                  <span className="eyebrow eyebrow-dark">
                    <span className="status-dot" /> SẴN SÀNG KHỞI TẠO
                  </span>
                  <h2>
                    Người điều dưỡng tương lai,
                    <br />
                    không gian AI của bạn đã sẵn sàng.
                  </h2>
                  <p>
                    Tạo tài khoản trong vài giây và bắt đầu học tập cùng trợ lý
                    robot y khoa 3D thông minh NurseMate AI.
                  </p>
                  <div className="cta-action-row">
                    <Magnetic strength={0.22}>
                      <Link className="button button-ice" href={startHref}>
                        Học cùng NurseMate <ArrowUpRight size={19} />
                      </Link>
                    </Magnetic>
                  </div>
                </div>
                <div className="cta-robot-wrap">
                  <Robot3DCanvas variant="cta" interactive />
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* DEEP NAVY MULTI-COLUMN FOOTER */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <Brand light />
              <p>
                Nền tảng học tập và thực hành điều dưỡng ứng dụng trí tuệ nhân
                tạo thế hệ mới. Đồng hành cùng sinh viên xây dựng nền tảng kiến
                thức vững vàng và sự tận tâm với nghề chăm sóc sức khỏe.
              </p>
            </div>

            <div className="footer-col">
              <h3>Khám phá</h3>
              <div className="footer-links">
                <a href="#chuc-nang">Bốn module AI</a>
                <a href="#trai-nghiem">Trợ lý người máy AI</a>
                <a href="#cach-hoc">Lộ trình bắt đầu</a>
                <a href="#gia-tri">Chuẩn mực học thuật</a>
              </div>
            </div>

            <div className="footer-col">
              <h3>Không gian học tập</h3>
              <div className="footer-links">
                <Link href="/login">
                  Đăng nhập <ArrowUpRight size={14} />
                </Link>
                <Link href="/register">
                  Đăng ký tài khoản <ArrowUpRight size={14} />
                </Link>
                <Link href="/dashboard">
                  Vào không gian học tập <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} NurseMate AI. Bảo lưu mọi quyền.
            </span>
            <span>
              Nội dung chỉ phục vụ học tập. Luôn đối chiếu tài liệu và hướng dẫn
              chuyên môn.
            </span>
          </div>
        </div>
      </footer>

      <FloatingAiAssistant signedIn={signedIn} />
    </>
  );
}
