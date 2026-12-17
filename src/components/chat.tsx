"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  LoaderCircle,
  ShieldCheck,
  ArrowLeft,
  Play,
  Film,
  X,
  Maximize2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { categories, getCategory } from "@/lib/categories";
import { CategoryIcon } from "@/components/category-icon";
import { Robot3DCanvas } from "@/components/robot-3d-canvas";
import { getPublicStorageUrl } from "@/lib/video-storage";
import {
  THUMBNAIL_BUCKET,
  VIDEO_BUCKET,
  type Category,
  type Conversation,
  type Message,
  type RecommendedVideo,
} from "@/types";

export function Chat({
  conversation,
  initialMessages,
  initialCategory,
  initialHasMore = false,
}: {
  conversation: Conversation | null;
  initialMessages: Message[];
  initialCategory: Category;
  initialHasMore?: boolean;
}) {
  const router = useRouter();
  const [category, setCategory] = useState(initialCategory);
  const [conversationId, setConversationId] = useState(
    conversation?.id ?? null,
  );
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [activeVideo, setActiveVideo] = useState<RecommendedVideo | null>(null);
  const [playbackError, setPlaybackError] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inFlight = useRef(false);
  const retryRef = useRef<{
    id: string;
    content: string;
    conversationId: string;
  } | null>(null);
  const topic = getCategory(category);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lastId, pending, streamingText]);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveVideo(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideo]);

  function openRecommendedVideo(video: RecommendedVideo) {
    setPlaybackError(false);
    setActiveVideo(video);
  }

  function enterFullscreen() {
    const el = videoElRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!el) return;
    if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => null);
    } else if (el.webkitEnterFullscreen) {
      el.webkitEnterFullscreen();
    }
  }

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (inFlight.current || !content || content.length > 4000) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setPending(content);
    setStreamingText("");
    const wasNewConversation = !conversationId;
    try {
      let id = conversationId;
      if (!id) {
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category, title: content.slice(0, 80) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        id = data.conversation.id;
        setConversationId(id);
      }
      if (!id) throw new Error("Không thể tạo hội thoại.");
      const retry = retryRef.current;
      const requestId =
        retry?.content === content && retry.conversationId === id
          ? retry.id
          : crypto.randomUUID();
      retryRef.current = { id: requestId, content, conversationId: id };
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream, application/json",
        },
        body: JSON.stringify({ conversationId: id, requestId, content }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      let committedMessages: Message[] | null = null;

      if (res.ok && contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let streamError: { message: string; status?: number } | null = null;

        const processFrame = (frame: string) => {
          const lines = frame.split(/\r?\n/);
          let eventName = "message";
          const dataLines: string[] = [];
          for (const line of lines) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (!dataLines.length) return;
          const payload = JSON.parse(dataLines.join("\n"));
          if (eventName === "delta" && typeof payload.text === "string") {
            setStreamingText((prev) => prev + payload.text);
          } else if (eventName === "done" && Array.isArray(payload.messages)) {
            committedMessages = payload.messages as Message[];
          } else if (eventName === "error") {
            streamError = {
              message:
                payload.error ||
                "Chưa nhận được câu trả lời hợp lệ từ Gemini. Bạn có thể thử lại.",
              status: payload.status,
            };
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? "";
          for (const frame of frames) {
            if (frame.trim()) processFrame(frame);
          }
        }
        if (buffer.trim()) {
          processFrame(buffer);
        }

        if (streamError) {
          const errObj = streamError as { message: string; status?: number };
          if (
            errObj.status &&
            [400, 401, 403, 404, 429].includes(errObj.status)
          ) {
            retryRef.current = null;
          }
          throw new Error(errObj.message);
        }
        if (!committedMessages) {
          throw new Error(
            "Kết nối bị gián đoạn trước khi hoàn tất câu trả lời. Bạn hãy nhấn gửi lại.",
          );
        }
      } else {
        const data = await res.json();
        if (!res.ok) {
          if (
            [400, 401, 403, 404, 429].includes(res.status) ||
            data.code === "REQUEST_CONFLICT"
          )
            retryRef.current = null;
          throw new Error(data.error);
        }
        committedMessages = data.messages as Message[];
      }

      setMessages((previous) => {
        const ids = new Set(previous.map((m) => m.id));
        return [
          ...previous,
          ...committedMessages!.filter((m) => !ids.has(m.id)),
        ];
      });
      setInput("");
      setStreamingText("");
      retryRef.current = null;
      if (wasNewConversation && !conversation) {
        router.replace(`/chat/${id}`);
        router.refresh();
      }
    } catch (err) {
      setStreamingText("");
      setError(
        err instanceof Error
          ? err.message
          : "Mất kết nối. Vui lòng tải lại hội thoại trước khi gửi lại câu hỏi.",
      );
    } finally {
      setBusy(false);
      setPending("");
      setStreamingText("");
      inFlight.current = false;
    }
  }

  async function loadOlder() {
    if (!conversationId || !messages.length || loadingOlder) return;
    setLoadingOlder(true);
    setError("");
    try {
      const res = await fetch(
        `/api/conversations/${conversationId}/messages?before=${encodeURIComponent(messages[0].created_at)}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages((previous) => [...data.messages, ...previous]);
      setHasMore(data.hasMore);
    } catch {
      setError("Không tải được tin nhắn cũ. Vui lòng thử lại.");
    } finally {
      setLoadingOlder(false);
    }
  }

  return (
    <main id="main" className="chat-page">
      <header className="chat-header">
        <div>
          <Link
            href="/dashboard"
            className="icon-button"
            aria-label="Về tổng quan"
          >
            <ArrowLeft size={18} />
          </Link>
          <span className={`round-icon round-icon-sm ${topic.color}`}>
            <CategoryIcon category={category} size={18} />
          </span>
          <div>
            <h1>{conversation?.title || topic.short}</h1>
            <small>Không gian học tập cùng NurseMate AI</small>
          </div>
        </div>
        <span className="chat-header-tag">
          <ShieldCheck size={15} /> Chỉ dành cho học tập
        </span>
      </header>

      <div className="chat-scroll">
        <div className="chat-content">
          {!messages.length && !pending ? (
            <div className="chat-welcome">
              <div className="chat-welcome-robot">
                <Robot3DCanvas variant="compact" interactive={false} />
              </div>
              <span className="eyebrow">CÙNG HỌC · CÙNG TIẾN BỘ</span>
              <h2>
                Một câu hỏi mới.
                <br />
                <span className="gradient-text">Một điều bạn hiểu thêm.</span>
              </h2>
              <p>
                Tôi là NurseMate, trợ lý học tập điều dưỡng ứng dụng AI.
                <br />
                Chọn chủ đề bên dưới hoặc đặt câu hỏi để bắt đầu ngay.
              </p>
              {!conversationId && (
                <div className="topic-tabs" aria-label="Chọn nhóm chức năng">
                  {categories.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      className={category === c.id ? "selected" : ""}
                      onClick={() => setCategory(c.id)}
                    >
                      <CategoryIcon category={c.id} size={15} />
                      {c.title}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className={`suggestion-card ${topic.color}`}
                onClick={() => setInput(topic.prompt)}
              >
                <span className={`round-icon round-icon-md ${topic.color}`}>
                  <CategoryIcon category={category} size={20} />
                </span>
                <span className="suggestion-copy">
                  <strong>Gợi ý câu hỏi cho mục {topic.short}</strong>
                  <small>{topic.prompt}</small>
                </span>
                <ArrowUpRight size={19} className="suggestion-arrow" />
              </button>
            </div>
          ) : (
            <>
              {hasMore && (
                <button
                  type="button"
                  className="load-older text-link"
                  disabled={loadingOlder}
                  onClick={loadOlder}
                >
                  {loadingOlder ? "Đang tải…" : "Xem tin nhắn trước đó"}
                  <ChevronDown size={16} />
                </button>
              )}
              {messages.map((m) => (
                <article key={m.id} className={`message message-${m.role}`}>
                  <span
                    className={`message-avatar ${m.role === "assistant" ? "assistant-avatar" : ""}`}
                  >
                    {m.role === "assistant" ? (
                      <Image
                        src="/images/ai-humanoid-bust.jpg"
                        alt="NurseMate AI"
                        width={36}
                        height={36}
                      />
                    ) : (
                      "B"
                    )}
                  </span>
                  <div className="message-body">
                    <span className="message-author">
                      {m.role === "assistant" ? "NurseMate AI" : "Bạn"}
                    </span>
                    <div className="markdown">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        skipHtml
                        components={{
                          a: ({ href, children }) => (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    </div>
                    {m.role === "assistant" && m.recommended_video && (
                      <div className="chat-video-card">
                        <button
                          type="button"
                          className="chat-video-thumb"
                          onClick={() =>
                            openRecommendedVideo(m.recommended_video!)
                          }
                          aria-label={`Phát video gợi ý ${m.recommended_video.title}`}
                        >
                          {!failedThumbs[m.recommended_video.id] &&
                          getPublicStorageUrl(
                            THUMBNAIL_BUCKET,
                            m.recommended_video.thumbnail_path,
                          ) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={
                                getPublicStorageUrl(
                                  THUMBNAIL_BUCKET,
                                  m.recommended_video.thumbnail_path,
                                )!
                              }
                              alt={m.recommended_video.title}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedThumbs((prev) => ({
                                  ...prev,
                                  [m.recommended_video!.id]: true,
                                }))
                              }
                            />
                          ) : (
                            <span className="chat-video-thumb-fallback">
                              <Film size={20} />
                            </span>
                          )}
                          <span className="chat-video-play-icon" aria-hidden="true">
                            <Play size={14} fill="currentColor" />
                          </span>
                        </button>
                        <div className="chat-video-info">
                          <span className="chat-video-eyebrow">
                            VIDEO HỌC TẬP GỢI Ý
                          </span>
                          <strong>{m.recommended_video.title}</strong>
                          <button
                            type="button"
                            className="text-link chat-video-cta"
                            onClick={() =>
                              openRecommendedVideo(m.recommended_video!)
                            }
                          >
                            <Play size={13} fill="currentColor" /> Phát video
                            trực tiếp
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              {pending && (
                <>
                  <article className="message message-user">
                    <span className="message-avatar">B</span>
                    <div className="message-body">
                      <span className="message-author">
                        Bạn <small>· Đang gửi</small>
                      </span>
                      <p>{pending}</p>
                    </div>
                  </article>
                  {streamingText ? (
                    <article
                      className="message message-assistant message-streaming"
                      aria-live="polite"
                    >
                      <span className="message-avatar">AI</span>
                      <div className="message-body">
                        <span className="message-author">
                          NurseMate AI <small>· Đang trả lời</small>
                        </span>
                        <div className="markdown">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {streamingText}
                          </ReactMarkdown>
                          <span
                            className="stream-cursor"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </article>
                  ) : (
                    <div role="status" className="thinking">
                      <span className="typing-dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      NurseMate đang chuẩn bị câu trả lời…
                    </div>
                  )}
                </>
              )}
            </>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="chat-compose">
        <div className="compose-inner">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  window.location.href = conversationId
                    ? `/chat/${conversationId}`
                    : "/chat";
                }}
              >
                Tải lại hội thoại
              </button>
            </div>
          )}
          <form ref={formRef} onSubmit={send} className="compose-form">
            <label className="sr-only" htmlFor="question">
              Câu hỏi của bạn
            </label>
            <textarea
              id="question"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={busy}
              placeholder="Bạn muốn tìm hiểu điều gì về ngành điều dưỡng?"
              rows={2}
              maxLength={4000}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  formRef.current?.requestSubmit();
                }
              }}
            />
            <div className="compose-toolbar">
              <span>
                <CategoryIcon category={category} size={14} /> {topic.short}
              </span>
              <div>
                <small>{input.length}/4.000</small>
                <button
                  className="send-button"
                  aria-label="Gửi câu hỏi"
                  disabled={busy || !input.trim()}
                >
                  {busy ? (
                    <LoaderCircle className="spin" size={18} />
                  ) : (
                    <ArrowUp size={19} />
                  )}
                </button>
              </div>
            </div>
          </form>
          <p className="compose-note">
            Nội dung có thể chưa chính xác. Luôn đối chiếu tài liệu chuyên môn.
            Không nhập thông tin định danh người bệnh.
          </p>
        </div>
      </div>

      {activeVideo && (
        <div
          className="modal-backdrop video-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveVideo(null);
          }}
        >
          <section
            className="modal home-video-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-video-modal-title"
          >
            <div className="home-video-modal-head">
              <div>
                <span className="pillar-code">VIDEO HỌC TẬP GỢI Ý TỪ AI</span>
                <h2 id="chat-video-modal-title">{activeVideo.title}</h2>
              </div>
              <div className="home-video-modal-controls">
                {!playbackError &&
                  getPublicStorageUrl(VIDEO_BUCKET, activeVideo.storage_path) && (
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Xem toàn màn hình"
                      title="Toàn màn hình"
                      onClick={enterFullscreen}
                    >
                      <Maximize2 size={18} />
                    </button>
                  )}
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Đóng trình phát video"
                  onClick={() => setActiveVideo(null)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="home-video-stage">
              {playbackError ||
              !getPublicStorageUrl(VIDEO_BUCKET, activeVideo.storage_path) ? (
                <div className="home-video-error" role="alert">
                  <AlertCircle size={28} />
                  <strong>Không thể phát video này.</strong>
                  <p>
                    Tệp video có thể đã bị gỡ bỏ hoặc kết nối mạng đang gián
                    đoạn.
                  </p>
                  {getPublicStorageUrl(VIDEO_BUCKET, activeVideo.storage_path) && (
                    <button
                      type="button"
                      className="button button-small"
                      onClick={() => setPlaybackError(false)}
                    >
                      <RefreshCw size={14} /> Thử tải lại
                    </button>
                  )}
                </div>
              ) : (
                <video
                  ref={videoElRef}
                  key={activeVideo.id}
                  controls
                  playsInline
                  preload="metadata"
                  controlsList="nodownload"
                  poster={
                    getPublicStorageUrl(
                      THUMBNAIL_BUCKET,
                      activeVideo.thumbnail_path,
                    ) ?? undefined
                  }
                  src={
                    getPublicStorageUrl(VIDEO_BUCKET, activeVideo.storage_path)!
                  }
                  className="home-video-player"
                  onError={() => setPlaybackError(true)}
                />
              )}
            </div>

            {activeVideo.description && (
              <p className="video-preview-desc">{activeVideo.description}</p>
            )}
            {activeVideo.keywords.length > 0 && (
              <div className="video-keywords">
                {activeVideo.keywords.map((kw) => (
                  <span key={kw} className="video-keyword-pill">
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
