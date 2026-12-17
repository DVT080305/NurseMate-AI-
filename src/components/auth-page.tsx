import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  BookOpen,
  Route,
  Cpu,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/auth-form";
import { LivingImage } from "@/components/motion-primitives";
import { AnimatedBackground } from "@/components/animated-background";
import { isSupabaseConfigured } from "@/lib/env";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const configured = isSupabaseConfigured();
  const isRegister = mode === "register";

  const visualSrc = isRegister
    ? "/images/ai-humanoid-bust.jpg"
    : "/images/ai-humanoid-lab.jpg";
  const visualAlt = isRegister
    ? "Trợ lý robot AI y khoa 3D NurseMate đồng hành cùng sinh viên điều dưỡng"
    : "Không gian mô phỏng lâm sàng thông minh cùng trợ lý AI NurseMate";

  return (
    <main id="main" className="auth-layout">
      {/* LEFT: IMMERSIVE FUTURISTIC SHOWCASE */}
      <aside className="auth-aside bg-host">
        <AnimatedBackground theme="dark" intensity="section" />
        <div className="auth-aside-bg" aria-hidden="true">
          <Image
            src="/images/ai-neural-core.jpg"
            alt=""
            fill
            sizes="(max-width: 960px) 0vw, 50vw"
          />
        </div>

        <div className="auth-aside-top">
          <Brand light />
          <span className="auth-status-chip">
            <span className="status-dot" /> CLINICAL AI · 24/7
          </span>
        </div>

        <div className="auth-aside-copy">
          {/* LARGE HIGH-IMPACT VISUAL FRAME */}
          <div className="auth-visual-stage">
            <LivingImage
              src={visualSrc}
              alt={visualAlt}
              width={1280}
              height={800}
              priority
              className="auth-visual-frame"
            >
              <div className="cinemagraph-scan" aria-hidden="true" />
              <div className="auth-visual-hud-top">
                <span className="hud-chip">
                  <Cpu size={13} />{" "}
                  {isRegister
                    ? "NURSEMATE 3D · KHỞI TẠO"
                    : "NEURAL WORKSPACE · LIVE"}
                </span>
              </div>
              <div className="auth-visual-hud-bottom">
                <span className="auth-hud-metric">
                  <strong>04 Modules AI</strong>
                  <small>Quy trình · Thuật ngữ · Tình huống · Nghề nghiệp</small>
                </span>
              </div>
            </LivingImage>
          </div>

          <h2>
            Học bằng tư duy.
            <br />
            Vững vàng bằng{" "}
            <span className="gradient-text-light">công nghệ &amp; y đức.</span>
          </h2>
          <p>
            Không gian học tập điều dưỡng ứng dụng trí tuệ nhân tạo thế hệ mới —
            ôn tập quy trình, rèn luyện tình huống lâm sàng và hoạch định lộ
            trình sự nghiệp.
          </p>

          <div className="auth-feature-grid">
            <div className="auth-feature-card">
              <span className="auth-feature-icon">
                <Sparkles size={15} />
              </span>
              <span>Giải thích lâm sàng tiếng Việt chuẩn xác</span>
            </div>
            <div className="auth-feature-card">
              <span className="auth-feature-icon">
                <BookOpen size={15} />
              </span>
              <span>Ôn quy trình &amp; thuật ngữ Anh – Việt</span>
            </div>
            <div className="auth-feature-card">
              <span className="auth-feature-icon">
                <Route size={15} />
              </span>
              <span>Lưu lịch sử &amp; cá nhân hóa mục tiêu</span>
            </div>
          </div>
        </div>

        <div className="hero-note hero-note-dark">
          <ShieldCheck size={16} /> Kiến thức vững vàng · Tương lai rộng mở
        </div>
      </aside>

      {/* RIGHT: ELEVATED FROSTED AUTH FORM */}
      <section className="auth-main bg-host">
        <AnimatedBackground theme="light" intensity="subtle" />

        <div className="auth-main-top bg-content">
          <span className="auth-mobile-brand">
            <Brand />
          </span>
          <Link href="/" className="back-link">
            <ArrowLeft size={16} /> Về trang chủ
          </Link>
        </div>

        <div className="auth-box bg-content">
          {/* Unified Login / Register Mode Switcher */}
          <div className="auth-mode-tabs" role="tablist" aria-label="Chế độ xác thực">
            <Link
              href="/login"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-mode-tab ${!isRegister ? "is-active" : ""}`}
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              role="tab"
              aria-selected={isRegister}
              className={`auth-mode-tab ${isRegister ? "is-active" : ""}`}
            >
              Đăng ký
            </Link>
          </div>

          <div className="auth-box-header">
            <span className="eyebrow">KHÔNG GIAN HỌC TẬP CỦA BẠN</span>
            <h1>
              {isRegister
                ? "Bắt đầu hành trình mới."
                : "Chào mừng bạn trở lại."}
            </h1>
            <p>
              {isRegister
                ? "Tạo tài khoản miễn phí để cùng NurseMate AI học tập mỗi ngày."
                : "Đăng nhập để tiếp tục không gian học tập và trò chuyện AI của bạn."}
            </p>
          </div>

          {!configured && (
            <div className="alert alert-info" role="status">
              <strong>Ứng dụng đang chờ kết nối Supabase.</strong>
              <br />
              Thêm NEXT_PUBLIC_SUPABASE_URL và
              NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY vào .env.local, chạy
              migration rồi khởi động lại ứng dụng. Xem README.md để cài đặt.
            </div>
          )}

          <AuthForm mode={mode} configured={configured} />

          <p className="auth-disclaimer">
            NurseMate chỉ hỗ trợ học tập, không thay thế người hướng dẫn hoặc
            nhân viên y tế. Không nhập thông tin định danh người bệnh.
          </p>
        </div>

        <small className="auth-copyright bg-content">
          NurseMate AI · Nền tảng học tập và thực hành điều dưỡng
        </small>
      </section>
    </main>
  );
}
