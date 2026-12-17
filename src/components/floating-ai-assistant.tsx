"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, X } from "lucide-react";
import { FloatingChibiRobot } from "@/components/floating-chibi-robot";

export function FloatingAiAssistant({
  signedIn = false,
}: {
  signedIn?: boolean;
}) {
  const router = useRouter();
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (dismissed) return;
    const timer = window.setTimeout(() => {
      setBubbleOpen(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [dismissed]);

  const targetHref = signedIn ? "/chat" : "/login?next=/chat";

  function handleNavigate() {
    router.push(targetHref);
  }

  function handleCloseBubble(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    setBubbleOpen(false);
    setDismissed(true);
  }

  return (
    <aside
      className="floating-ai-root"
      aria-label="Trợ lý nổi NurseMate AI"
    >
      {bubbleOpen && !dismissed && (
        <div className="floating-ai-bubble" role="dialog" aria-label="Lời chào từ NurseMate AI">
          <button
            type="button"
            className="floating-ai-bubble-body"
            onClick={handleNavigate}
          >
            <span className="floating-ai-bubble-badge">
              <Sparkles size={12} /> NurseMate AI
            </span>
            <span className="floating-ai-bubble-text">
              Xin chào! Mình là NurseMate AI. Bạn muốn học gì hôm nay?
            </span>
          </button>
          <button
            type="button"
            className="floating-ai-bubble-close"
            aria-label="Đóng bong bóng hội thoại"
            onClick={handleCloseBubble}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <button
        type="button"
        className={`floating-ai-trigger ${hovered ? "is-hovered" : ""}`}
        aria-label={
          signedIn
            ? "Mở trò chuyện AI cùng NurseMate AI"
            : "Đăng nhập để trò chuyện cùng NurseMate AI"
        }
        onClick={handleNavigate}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        <span className="floating-ai-glow" aria-hidden="true" />
        <span className="floating-ai-robot-box">
          <FloatingChibiRobot hovered={hovered} />
        </span>
      </button>
    </aside>
  );
}
