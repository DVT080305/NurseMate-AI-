"use client";

import { useMemo, useRef, useState } from "react";
import {
  Video as VideoIcon,
  Plus,
  Search,
  RefreshCw,
  Play,
  Pencil,
  Trash2,
  X,
  UploadCloud,
  CheckCircle2,
  LoaderCircle,
  Film,
  HardDrive,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  buildVideoStoragePaths,
  extractVideoThumbnail,
  formatFileSize,
  getPublicStorageUrl,
  parseKeywordsInput,
  uploadDirectToStorage,
  validateVideoFile,
} from "@/lib/video-storage";
import {
  THUMBNAIL_BUCKET,
  VIDEO_BUCKET,
  type Video,
} from "@/types";

export function AdminVideosView({
  initialVideos,
  loadError,
}: {
  initialVideos: Video[];
  loadError: boolean;
}) {
  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [bannerError, setBannerError] = useState(
    loadError
      ? "Không tải được danh sách video. Hãy chạy migration 202612170002_learning_videos.sql trên Supabase."
      : "",
  );
  const [bannerSuccess, setBannerSuccess] = useState("");

  // Modal states
  const [addOpen, setAddOpen] = useState(false);
  const [previewing, setPreviewing] = useState<Video | null>(null);
  const [editing, setEditing] = useState<Video | null>(null);
  const [deleting, setDeleting] = useState<Video | null>(null);

  // Add video form & upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [thumbBlob, setThumbBlob] = useState<Blob | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const [extractingThumb, setExtractingThumb] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [keywordsText, setKeywordsText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadStage, setUploadStage] = useState("");
  const [modalError, setModalError] = useState("");

  // Edit / Delete busy state
  const [actionBusy, setActionBusy] = useState(false);

  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }),
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [videos, query]);

  const parsedAddKeywords = useMemo(
    () => parseKeywordsInput(keywordsText),
    [keywordsText],
  );

  async function refreshList() {
    if (refreshing) return;
    setRefreshing(true);
    setBannerError("");
    try {
      const res = await fetch("/api/admin/videos", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Không tải được danh sách.");
      setVideos((data?.videos ?? []) as Video[]);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Không tải được danh sách video.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  function resetAddForm() {
    setSelectedFile(null);
    setThumbBlob(null);
    setThumbPreview(null);
    setExtractingThumb(false);
    setTitle("");
    setDescription("");
    setKeywordsText("");
    setUploadPercent(0);
    setUploadStage("");
    setModalError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openAddModal() {
    resetAddForm();
    setBannerSuccess("");
    setAddOpen(true);
  }

  function openEditModal(video: Video) {
    setEditing(video);
    setTitle(video.title);
    setDescription(video.description);
    setKeywordsText(video.keywords.join(", "));
    setModalError("");
    setBannerSuccess("");
  }

  async function handleFileChange(file: File | null) {
    setModalError("");
    setThumbBlob(null);
    setThumbPreview(null);
    setSelectedFile(null);

    if (!file) return;
    const validationErr = validateVideoFile(file);
    if (validationErr) {
      setModalError(validationErr);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      const cleanName = file.name.replace(/\.mp4$/i, "").replace(/[_-]+/g, " ").trim();
      setTitle(cleanName.slice(0, 200));
    }

    setExtractingThumb(true);
    const extracted = await extractVideoThumbnail(file);
    setExtractingThumb(false);
    if (extracted) {
      setThumbBlob(extracted.blob);
      setThumbPreview(extracted.previewUrl);
    }
  }

  async function handleCreateVideo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploading) return;
    setModalError("");

    if (!selectedFile) {
      setModalError("Vui lòng chọn tệp video MP4 trước khi tải lên.");
      return;
    }
    const fileErr = validateVideoFile(selectedFile);
    if (fileErr) {
      setModalError(fileErr);
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setModalError("Vui lòng nhập tiêu đề video.");
      return;
    }

    setUploading(true);
    setUploadPercent(4);
    setUploadStage("Đang xác thực phiên quản trị…");

    const supabase = createClient();
    const { videoPath, thumbnailPath } = buildVideoStoragePaths();
    let uploadedVideo = false;
    let uploadedThumb = false;

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        throw new Error(
          "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng tài khoản ADMIN.",
        );
      }

      // 1. Direct authenticated upload of MP4 to learning-videos (0 -> 85%)
      setUploadStage("Đang tải video MP4 lên Supabase Storage…");
      await uploadDirectToStorage({
        bucket: VIDEO_BUCKET,
        path: videoPath,
        file: selectedFile,
        contentType: "video/mp4",
        accessToken: session.access_token,
        onProgress: (p) => {
          setUploadPercent(Math.max(5, Math.round(p * 0.82)));
        },
      });
      uploadedVideo = true;

      // 2. Upload auto-extracted thumbnail if available (82 -> 92%)
      let finalThumbPath: string | null = null;
      if (thumbBlob) {
        setUploadStage("Đang tải ảnh thumbnail tự động…");
        await uploadDirectToStorage({
          bucket: THUMBNAIL_BUCKET,
          path: thumbnailPath,
          file: thumbBlob,
          contentType: "image/jpeg",
          accessToken: session.access_token,
          onProgress: (p) => {
            setUploadPercent(82 + Math.round(p * 0.1));
          },
        });
        uploadedThumb = true;
        finalThumbPath = thumbnailPath;
      }

      // 3. Persist metadata to PostgreSQL via server-verified Admin API (92 -> 100%)
      setUploadStage("Đang lưu thông tin video vào cơ sở dữ liệu…");
      setUploadPercent(94);
      const res = await fetch("/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim(),
          keywords: parseKeywordsInput(keywordsText),
          storage_path: videoPath,
          thumbnail_path: finalThumbPath,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.video) {
        throw new Error(
          data?.error || "Không thể lưu bản ghi video vào cơ sở dữ liệu.",
        );
      }

      setUploadPercent(100);
      setUploadStage("Tải lên thành công!");
      setVideos((prev) => [data.video as Video, ...prev]);
      setBannerSuccess(`Đã tải lên video "${(data.video as Video).title}".`);
      setAddOpen(false);
      resetAddForm();
    } catch (err) {
      // Rollback any already-uploaded storage objects to prevent orphan files
      if (uploadedVideo) {
        await supabase.storage
          .from(VIDEO_BUCKET)
          .remove([videoPath])
          .catch(() => null);
      }
      if (uploadedThumb) {
        await supabase.storage
          .from(THUMBNAIL_BUCKET)
          .remove([thumbnailPath])
          .catch(() => null);
      }
      setModalError(
        err instanceof Error
          ? err.message
          : "Không thể tải video lên. Vui lòng thử lại.",
      );
      setUploadPercent(0);
      setUploadStage("");
    } finally {
      setUploading(false);
    }
  }

  async function handleUpdateVideo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing || actionBusy) return;
    setActionBusy(true);
    setModalError("");
    try {
      const res = await fetch(`/api/admin/videos/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          keywords: parseKeywordsInput(keywordsText),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.video) {
        throw new Error(data?.error || "Không thể cập nhật thông tin video.");
      }
      const updated = data.video as Video;
      setVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      setBannerSuccess(`Đã cập nhật thông tin video "${updated.title}".`);
      setEditing(null);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Không thể cập nhật video.",
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDeleteVideo() {
    if (!deleting || actionBusy) return;
    setActionBusy(true);
    setModalError("");
    try {
      const res = await fetch(`/api/admin/videos/${deleting.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Không thể xóa video.");
      }
      setVideos((prev) => prev.filter((v) => v.id !== deleting.id));
      setBannerSuccess(`Đã xóa video "${deleting.title}" và tệp lưu trữ liên quan.`);
      setDeleting(null);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Không thể xóa video.",
      );
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <main id="main" className="dashboard">
      <header className="workspace-heading">
        <span>ADMIN DASHBOARD · QUẢN LÝ VIDEO HỌC TẬP</span>
        <span className="workspace-badge">
          <span className="status-dot" /> Storage · MP4 ≤ 40 MB
        </span>
      </header>

      <div className="dashboard-intro">
        <div>
          <div className="eyebrow">
            <VideoIcon size={14} /> KHO VIDEO ĐIỀU DƯỠNG
          </div>
          <h1>Quản lý video thực hành.</h1>
          <p>
            Tải lên video MP4, tự động tạo thumbnail, chỉnh sửa từ khóa và quản
            lý tài nguyên lưu trữ trên Supabase Storage.
          </p>
        </div>

        <div className="admin-head-actions">
          <button
            type="button"
            className="button button-ghost button-small"
            disabled={refreshing}
            onClick={refreshList}
          >
            <RefreshCw size={15} className={refreshing ? "spin" : ""} />
            Làm mới
          </button>
          <button
            type="button"
            className="button button-small"
            onClick={openAddModal}
          >
            <Plus size={16} /> Thêm video mới
          </button>
        </div>
      </div>

      <section className="admin-stats-grid" aria-label="Thống kê kho video">
        <div className="stat-chip">
          <span className="round-icon round-icon-sm blue">
            <Film size={17} />
          </span>
          <div>
            <strong>{videos.length} video</strong>
            <small>Đã lưu trong hệ thống</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm teal">
            <HardDrive size={17} />
          </span>
          <div>
            <strong>Tối đa 40 MB</strong>
            <small>Định dạng MP4 trực tiếp</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm violet">
            <UploadCloud size={17} />
          </span>
          <div>
            <strong>Auto Thumbnail</strong>
            <small>Trích xuất HTML5 Canvas</small>
          </div>
        </div>
      </section>

      {bannerSuccess && (
        <p className="alert alert-success admin-banner-alert" role="status">
          <CheckCircle2 size={16} /> {bannerSuccess}
        </p>
      )}
      {bannerError && (
        <p className="alert alert-error admin-banner-alert" role="alert">
          {bannerError}
        </p>
      )}

      <section className="panel admin-table-panel">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tiêu đề, mô tả hoặc từ khóa…"
              aria-label="Tìm video theo tiêu đề, mô tả hoặc từ khóa"
            />
          </div>
          <span className="muted small">
            Hiển thị {filtered.length}/{videos.length} video
          </span>
        </div>

        {filtered.length ? (
          <div className="video-grid">
            {filtered.map((video) => {
              const thumbUrl = getPublicStorageUrl(
                THUMBNAIL_BUCKET,
                video.thumbnail_path,
              );
              return (
                <article key={video.id} className="video-card">
                  <button
                    type="button"
                    className="video-thumb-btn"
                    onClick={() => setPreviewing(video)}
                    aria-label={`Xem trước video ${video.title}`}
                  >
                    {thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbUrl}
                        alt={video.title}
                        className="video-thumb-img"
                        loading="lazy"
                      />
                    ) : (
                      <div className="video-thumb-fallback">
                        <Film size={28} />
                        <span>MP4 Video</span>
                      </div>
                    )}
                    <span className="video-play-overlay" aria-hidden="true">
                      <Play size={20} fill="currentColor" />
                    </span>
                  </button>

                  <div className="video-card-body">
                    <div className="video-card-head">
                      <h3>{video.title}</h3>
                      <small>{formatter.format(new Date(video.created_at))}</small>
                    </div>
                    {video.description && (
                      <p className="video-card-desc">{video.description}</p>
                    )}
                    {video.keywords.length > 0 && (
                      <div className="video-keywords">
                        {video.keywords.slice(0, 5).map((kw) => (
                          <span key={kw} className="video-keyword-pill">
                            {kw}
                          </span>
                        ))}
                        {video.keywords.length > 5 && (
                          <span className="video-keyword-pill">
                            +{video.keywords.length - 5}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="video-card-actions">
                      <button
                        type="button"
                        className="video-action-btn"
                        onClick={() => setPreviewing(video)}
                      >
                        <Play size={14} /> Xem trước
                      </button>
                      <button
                        type="button"
                        className="video-action-btn"
                        onClick={() => openEditModal(video)}
                      >
                        <Pencil size={14} /> Sửa
                      </button>
                      <button
                        type="button"
                        className="video-action-btn video-action-danger"
                        onClick={() => {
                          setDeleting(video);
                          setModalError("");
                        }}
                      >
                        <Trash2 size={14} /> Xóa
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <VideoIcon size={34} strokeWidth={1.5} />
            <h3>
              {videos.length
                ? "Không tìm thấy video phù hợp"
                : "Chưa có video học tập nào"}
            </h3>
            <p>
              {videos.length
                ? "Thử thay đổi từ khóa tìm kiếm của bạn."
                : "Bấm Thêm video mới để tải lên bài giảng điều dưỡng MP4 đầu tiên."}
            </p>
            {!videos.length && (
              <button
                type="button"
                className="button button-small"
                onClick={openAddModal}
              >
                <Plus size={15} /> Thêm video mới
              </button>
            )}
          </div>
        )}
      </section>

      {/* ADD VIDEO MODAL */}
      {addOpen && (
        <div className="modal-backdrop">
          <section
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-video-title"
          >
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Đóng"
              disabled={uploading}
              onClick={() => setAddOpen(false)}
            >
              <X size={19} />
            </button>
            <h2 id="add-video-title">Thêm video học tập mới</h2>
            <p>
              Chọn tệp MP4 (tối đa 40 MB). Hệ thống tự động trích xuất ảnh
              thumbnail từ khung hình đầu video.
            </p>

            <form onSubmit={handleCreateVideo} className="video-modal-form">
              <div className="video-dropzone">
                <input
                  ref={fileInputRef}
                  id="video-file-input"
                  type="file"
                  accept="video/mp4,.mp4"
                  disabled={uploading}
                  onChange={(e) =>
                    void handleFileChange(e.target.files?.[0] ?? null)
                  }
                />
                <label htmlFor="video-file-input" className="video-drop-label">
                  <UploadCloud size={22} />
                  {selectedFile ? (
                    <span>
                      <strong>{selectedFile.name}</strong> ·{" "}
                      {formatFileSize(selectedFile.size)}
                    </span>
                  ) : (
                    <span>
                      <strong>Chọn tệp video MP4</strong> (giới hạn 40 MB)
                    </span>
                  )}
                </label>
              </div>

              {(extractingThumb || thumbPreview) && (
                <div className="thumb-preview-row">
                  {extractingThumb ? (
                    <span className="muted small">
                      <LoaderCircle size={15} className="spin" /> Đang trích
                      xuất thumbnail…
                    </span>
                  ) : (
                    thumbPreview && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumbPreview}
                          alt="Xem trước thumbnail tự động"
                          className="thumb-preview-img"
                        />
                        <div>
                          <strong>Thumbnail tự động sẵn sàng</strong>
                          <small>
                            Trích xuất bằng HTML5 Canvas · sẽ tải lên bucket{" "}
                            <code>video-thumbnails</code>
                          </small>
                        </div>
                      </>
                    )
                  )}
                </div>
              )}

              <label>
                Tiêu đề video
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={200}
                  placeholder="Ví dụ: Quy trình 5 thời điểm vệ sinh tay của WHO"
                  disabled={uploading}
                />
              </label>

              <label>
                Mô tả
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Tóm tắt nội dung chính, mục tiêu học tập hoặc lưu ý lâm sàng…"
                  disabled={uploading}
                />
              </label>

              <label>
                Từ khóa (phân cách bằng dấu phẩy)
                <input
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="vệ sinh tay, vô khuẩn, kiểm soát nhiễm khuẩn, WHO"
                  disabled={uploading}
                />
              </label>

              {parsedAddKeywords.length > 0 && (
                <div className="video-keywords">
                  {parsedAddKeywords.map((kw) => (
                    <span key={kw} className="video-keyword-pill">
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {uploading && (
                <div className="upload-progress-box" role="status">
                  <div className="upload-progress-head">
                    <span>{uploadStage}</span>
                    <strong>{uploadPercent}%</strong>
                  </div>
                  <div className="upload-progress-track">
                    <span
                      className="upload-progress-fill"
                      style={{ width: `${uploadPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {modalError && (
                <p className="alert alert-error" role="alert">
                  {modalError}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-ghost"
                  disabled={uploading}
                  onClick={() => setAddOpen(false)}
                >
                  Hủy
                </button>
                <button
                  className="button"
                  disabled={uploading || !selectedFile || !title.trim()}
                >
                  {uploading ? (
                    <>
                      <LoaderCircle size={16} className="spin" /> Đang tải lên…
                    </>
                  ) : (
                    <>
                      <UploadCloud size={16} /> Tải lên &amp; Lưu video
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* PREVIEW VIDEO MODAL */}
      {previewing && (
        <div className="modal-backdrop">
          <section
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-video-title"
          >
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Đóng"
              onClick={() => setPreviewing(null)}
            >
              <X size={19} />
            </button>
            <h2 id="preview-video-title">{previewing.title}</h2>
            <div className="video-player-frame">
              <video
                controls
                playsInline
                preload="metadata"
                poster={
                  getPublicStorageUrl(
                    THUMBNAIL_BUCKET,
                    previewing.thumbnail_path,
                  ) ?? undefined
                }
                src={
                  getPublicStorageUrl(VIDEO_BUCKET, previewing.storage_path) ??
                  undefined
                }
              />
            </div>
            {previewing.description && (
              <p className="video-preview-desc">{previewing.description}</p>
            )}
            {previewing.keywords.length > 0 && (
              <div className="video-keywords">
                {previewing.keywords.map((kw) => (
                  <span key={kw} className="video-keyword-pill">
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* EDIT VIDEO METADATA MODAL */}
      {editing && (
        <div className="modal-backdrop">
          <section
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-video-title"
          >
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Đóng"
              disabled={actionBusy}
              onClick={() => setEditing(null)}
            >
              <X size={19} />
            </button>
            <h2 id="edit-video-title">Chỉnh sửa thông tin video</h2>
            <p>Cập nhật tiêu đề, mô tả và từ khóa hiển thị cho video này.</p>

            <form onSubmit={handleUpdateVideo} className="video-modal-form">
              <label>
                Tiêu đề video
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={200}
                  disabled={actionBusy}
                />
              </label>
              <label>
                Mô tả
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  disabled={actionBusy}
                />
              </label>
              <label>
                Từ khóa (phân cách bằng dấu phẩy)
                <input
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  disabled={actionBusy}
                />
              </label>

              {modalError && (
                <p className="alert alert-error" role="alert">
                  {modalError}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-ghost"
                  disabled={actionBusy}
                  onClick={() => setEditing(null)}
                >
                  Hủy
                </button>
                <button
                  className="button"
                  disabled={actionBusy || !title.trim()}
                >
                  {actionBusy ? "Đang lưu…" : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleting && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-video-title"
          >
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Đóng"
              disabled={actionBusy}
              onClick={() => setDeleting(null)}
            >
              <X size={19} />
            </button>
            <h2 id="delete-video-title">Xóa video này?</h2>
            <p>
              Video <strong>{deleting.title}</strong> cùng tệp MP4 và ảnh
              thumbnail trên Supabase Storage sẽ bị xóa vĩnh viễn. Thao tác này
              không thể hoàn tác.
            </p>
            {modalError && (
              <p className="alert alert-error" role="alert">
                {modalError}
              </p>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="button button-ghost"
                disabled={actionBusy}
                onClick={() => setDeleting(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={actionBusy}
                onClick={() => void handleDeleteVideo()}
              >
                {actionBusy ? "Đang xóa…" : "Xóa vĩnh viễn"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
