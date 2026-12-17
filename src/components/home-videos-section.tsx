"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Film,
  X,
  Maximize2,
  AlertCircle,
  RefreshCw,
  Video as VideoIcon,
} from "lucide-react";
import { Reveal } from "@/components/reveal";
import { TiltCard } from "@/components/motion-primitives";
import { AnimatedBackground } from "@/components/animated-background";
import { getPublicStorageUrl } from "@/lib/video-storage";
import { THUMBNAIL_BUCKET, VIDEO_BUCKET, type Video } from "@/types";

export function HomeVideosSection({
  videos,
  loadError = false,
}: {
  videos: Video[];
  loadError?: boolean;
}) {
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const [playbackError, setPlaybackError] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveVideo(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideo]);

  function openVideo(video: Video) {
    setPlaybackError(false);
    setActiveVideo(video);
  }

  function enterFullscreen() {
    const el = videoElRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
        })
      | null;
    if (!el) return;
    if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => null);
    } else if (el.webkitEnterFullscreen) {
      el.webkitEnterFullscreen();
    }
  }

  const activeVideoUrl = activeVideo
    ? getPublicStorageUrl(VIDEO_BUCKET, activeVideo.storage_path)
    : null;
  const activePosterUrl = activeVideo
    ? getPublicStorageUrl(THUMBNAIL_BUCKET, activeVideo.thumbnail_path)
    : null;

  return (
    <section
      className="section section-light bg-host home-videos-section"
      id="video-hoc-tap"
    >
      <AnimatedBackground
        theme="light"
        intensity="section"
        blendTop="from-dark"
        blendBottom="to-dark"
      />

      <div className="container bg-content">
        <Reveal variant="up" className="section-heading">
          <div>
            <span className="eyebrow">
              <VideoIcon size={13} /> THƯ VIỆN THỰC HÀNH TRỰC QUAN
            </span>
            <h2>Video học tập tham khảo</h2>
          </div>
          <p>
            Các video hướng dẫn kỹ thuật và quy trình điều dưỡng mới nhất do đội
            ngũ quản trị tuyển chọn — hỗ trợ xem trực tiếp sắc nét trên cả máy
            tính và điện thoại.
          </p>
        </Reveal>

        {videos.length > 0 ? (
          <div className="home-videos-grid">
            {videos.map((video, index) => {
              const thumbUrl = !failedThumbs[video.id]
                ? getPublicStorageUrl(THUMBNAIL_BUCKET, video.thumbnail_path)
                : null;
              return (
                <Reveal
                  key={video.id}
                  variant="up"
                  delay={index * 110}
                  className="home-video-slot"
                >
                  <TiltCard maxTilt={4} className="home-video-tilt">
                    <article className="home-video-card">
                      <button
                        type="button"
                        className="home-video-thumb"
                        onClick={() => openVideo(video)}
                        aria-label={`Phát video ${video.title}`}
                      >
                        {thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbUrl}
                            alt={video.title}
                            loading="lazy"
                            decoding="async"
                            className="home-video-img"
                            onError={() =>
                              setFailedThumbs((prev) => ({
                                ...prev,
                                [video.id]: true,
                              }))
                            }
                          />
                        ) : (
                          <div className="home-video-fallback">
                            <Film size={30} />
                            <span>Video học tập MP4</span>
                          </div>
                        )}
                        <span className="home-video-play" aria-hidden="true">
                          <Play size={22} fill="currentColor" />
                        </span>
                        <span className="home-video-badge">
                          /0{index + 1} · MP4
                        </span>
                      </button>

                      <div className="home-video-body">
                        <h3>{video.title}</h3>
                        <p>
                          {video.description ||
                            "Video hướng dẫn thực hành điều dưỡng trực quan cùng NurseMate AI."}
                        </p>
                        <div className="home-video-footer">
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => openVideo(video)}
                          >
                            <Play size={14} fill="currentColor" /> Phát video
                          </button>
                          {video.keywords[0] && (
                            <span className="video-keyword-pill">
                              {video.keywords[0]}
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <Reveal variant="up">
            <div className="home-videos-empty">
              <span className="round-icon round-icon-lg blue" aria-hidden="true">
                <Film size={24} />
              </span>
              <h3>
                {loadError
                  ? "Tạm thời chưa tải được danh sách video"
                  : "Kho video học tập tham khảo đang được cập nhật"}
              </h3>
              <p>
                {loadError
                  ? "Vui lòng tải lại trang sau ít phút để xem các video hướng dẫn mới nhất."
                  : "Các video hướng dẫn quy trình và kỹ năng điều dưỡng mới sẽ sớm xuất hiện tại đây ngay khi được đăng tải."}
              </p>
            </div>
          </Reveal>
        )}
      </div>

      {/* PUBLIC VIDEO PLAYER MODAL (Supports Landscape & Portrait without cropping + Fullscreen) */}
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
            aria-labelledby="home-video-modal-title"
          >
            <div className="home-video-modal-head">
              <div>
                <span className="pillar-code">VIDEO HỌC TẬP THAM KHẢO</span>
                <h2 id="home-video-modal-title">{activeVideo.title}</h2>
              </div>
              <div className="home-video-modal-controls">
                {!playbackError && activeVideoUrl && (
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
              {playbackError || !activeVideoUrl ? (
                <div className="home-video-error" role="alert">
                  <AlertCircle size={28} />
                  <strong>Không thể phát video này.</strong>
                  <p>
                    Tệp video có thể đã bị gỡ bỏ hoặc kết nối mạng đang gián
                    đoạn.
                  </p>
                  {activeVideoUrl && (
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
                  poster={activePosterUrl ?? undefined}
                  src={activeVideoUrl}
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
    </section>
  );
}
