"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  BookMarked,
  Plus,
  Search,
  RefreshCw,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Link2,
  FolderKanban,
  FileText,
  Upload,
} from "lucide-react";
import { getNotebookCover } from "@/lib/notebook-cover";
import { notebookUrlSchema } from "@/lib/validation";
import {
  buildDocumentStoragePath,
  formatFileSize,
  getPublicStorageUrl,
  uploadDirectToStorage,
  validatePdfFile,
} from "@/lib/video-storage";
import { createClient } from "@/lib/supabase/client";
import { DOCUMENT_BUCKET, type Notebook } from "@/types";

type SourceMode = "pdf" | "link";

function getNotebookHref(item: Notebook): string {
  if (item.file_path) {
    return getPublicStorageUrl(DOCUMENT_BUCKET, item.file_path) || "#";
  }
  return item.notebook_url || "#";
}

export function AdminNotebooksView({
  initialNotebooks,
  loadError,
}: {
  initialNotebooks: Notebook[];
  loadError: boolean;
}) {
  const [notebooks, setNotebooks] = useState<Notebook[]>(initialNotebooks);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [bannerError, setBannerError] = useState(
    loadError
      ? "Không tải được danh sách tài liệu. Hãy kiểm tra các migration bảng notebooks trên Supabase."
      : "",
  );
  const [bannerSuccess, setBannerSuccess] = useState("");

  // Modal state
  const [formMode, setFormMode] = useState<"add" | "edit" | null>(null);
  const [sourceMode, setSourceMode] = useState<SourceMode>("pdf");
  const [editing, setEditing] = useState<Notebook | null>(null);
  const [deleting, setDeleting] = useState<Notebook | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notebookUrl, setNotebookUrl] = useState("");
  const [category, setCategory] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState("");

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

  const uniqueCategories = useMemo(() => {
    const set = new Set(
      notebooks.map((n) => n.category.trim()).filter(Boolean),
    );
    return set.size;
  }, [notebooks]);

  const pdfCount = useMemo(
    () => notebooks.filter((n) => Boolean(n.file_path)).length,
    [notebooks],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notebooks;
    return notebooks.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        (n.file_name ?? "").toLowerCase().includes(q),
    );
  }, [notebooks, query]);

  const previewCover = useMemo(() => getNotebookCover(category), [category]);

  async function refreshList() {
    if (refreshing) return;
    setRefreshing(true);
    setBannerError("");
    try {
      const res = await fetch("/api/admin/notebooks", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Không tải được danh sách.");
      setNotebooks((data?.notebooks ?? []) as Notebook[]);
    } catch (err) {
      setBannerError(
        err instanceof Error
          ? err.message
          : "Không tải được danh sách tài liệu.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  function openAddModal() {
    setEditing(null);
    setSourceMode("pdf");
    setTitle("");
    setDescription("");
    setNotebookUrl("");
    setCategory("");
    setPdfFile(null);
    setUploadProgress(0);
    setModalError("");
    setBannerSuccess("");
    setFormMode("add");
  }

  function openEditModal(item: Notebook) {
    setEditing(item);
    setSourceMode(item.file_path ? "pdf" : "link");
    setTitle(item.title);
    setDescription(item.description);
    setNotebookUrl(item.notebook_url ?? "");
    setCategory(item.category);
    setPdfFile(null);
    setUploadProgress(0);
    setModalError("");
    setBannerSuccess("");
    setFormMode("edit");
  }

  function handlePdfFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setModalError("");
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setPdfFile(null);
      return;
    }
    const err = validatePdfFile(file);
    if (err) {
      setModalError(err);
      setPdfFile(null);
      e.target.value = "";
      return;
    }
    setPdfFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, "").slice(0, 200));
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setModalError("");

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setModalError("Vui lòng nhập tiêu đề tài liệu.");
      return;
    }

    const isEdit = formMode === "edit" && Boolean(editing);

    if (sourceMode === "link") {
      const urlCheck = notebookUrlSchema.safeParse(notebookUrl);
      if (!urlCheck.success) {
        setModalError(urlCheck.error.issues[0]?.message || "URL không hợp lệ.");
        return;
      }
    } else if (!pdfFile && !(isEdit && editing?.file_path)) {
      setModalError("Vui lòng chọn tệp PDF (tối đa 20 MB) để tải lên.");
      return;
    }

    setBusy(true);
    setUploadProgress(0);
    let uploadedPath: string | null = null;

    try {
      let nextFilePath: string | null =
        sourceMode === "pdf" ? (editing?.file_path ?? null) : null;
      let nextFileName: string | null =
        sourceMode === "pdf" ? (editing?.file_name ?? null) : null;
      let nextNotebookUrl: string | null =
        sourceMode === "link" ? notebookUrl.trim() : null;

      if (sourceMode === "pdf" && pdfFile) {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error(
            "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
          );
        }

        const storagePath = buildDocumentStoragePath();
        await uploadDirectToStorage({
          bucket: DOCUMENT_BUCKET,
          path: storagePath,
          file: pdfFile,
          contentType: "application/pdf",
          accessToken: session.access_token,
          onProgress: (pct) => setUploadProgress(pct),
        });
        uploadedPath = storagePath;
        nextFilePath = storagePath;
        nextFileName = pdfFile.name.slice(0, 255);
        nextNotebookUrl = null;
      }

      const endpoint =
        isEdit && editing
          ? `/api/admin/notebooks/${editing.id}`
          : "/api/admin/notebooks";

      const res = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim(),
          notebook_url: nextNotebookUrl,
          file_path: nextFilePath,
          file_name: nextFileName,
          category: category.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.notebook) {
        // Clean up orphan PDF if DB save failed
        if (uploadedPath) {
          const supabase = createClient();
          await supabase.storage
            .from(DOCUMENT_BUCKET)
            .remove([uploadedPath])
            .catch(() => undefined);
        }
        throw new Error(data?.error || "Không thể lưu tài liệu.");
      }

      // If replacing an old PDF or switching from PDF to Link, remove previous Storage file
      if (
        isEdit &&
        editing?.file_path &&
        editing.file_path !== nextFilePath
      ) {
        const supabase = createClient();
        await supabase.storage
          .from(DOCUMENT_BUCKET)
          .remove([editing.file_path])
          .catch(() => undefined);
      }

      const saved = data.notebook as Notebook;
      if (isEdit) {
        setNotebooks((prev) =>
          prev.map((n) => (n.id === saved.id ? saved : n)),
        );
        setBannerSuccess(`Đã cập nhật tài liệu "${saved.title}".`);
      } else {
        setNotebooks((prev) => [saved, ...prev]);
        setBannerSuccess(`Đã thêm tài liệu "${saved.title}".`);
      }
      setFormMode(null);
      setEditing(null);
      setPdfFile(null);
      setUploadProgress(0);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Không thể lưu tài liệu.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    setModalError("");
    try {
      const res = await fetch(`/api/admin/notebooks/${deleting.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Không thể xóa tài liệu.");
      }
      setNotebooks((prev) => prev.filter((n) => n.id !== deleting.id));
      setBannerSuccess(`Đã xóa tài liệu "${deleting.title}".`);
      setDeleting(null);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Không thể xóa tài liệu.",
      );
    } finally {
      setBusy(false);
    }
  }

  const canSubmit =
    !busy &&
    Boolean(title.trim()) &&
    (sourceMode === "link"
      ? Boolean(notebookUrl.trim())
      : Boolean(pdfFile) || (formMode === "edit" && Boolean(editing?.file_path)));

  return (
    <main id="main" className="dashboard">
      <header className="workspace-heading">
        <span>ADMIN DASHBOARD · QUẢN LÝ TÀI LIỆU &amp; NOTEBOOKLM</span>
        <span className="workspace-badge">
          <span className="status-dot" /> PDF (≤ 20 MB) · NotebookLM HTTPS
        </span>
      </header>

      <div className="dashboard-intro">
        <div>
          <div className="eyebrow">
            <BookMarked size={14} /> THƯ VIỆN TÀI LIỆU HỌC TẬP
          </div>
          <h1>Quản lý kho tài liệu PDF &amp; NotebookLM.</h1>
          <p>
            Tải lên trực tiếp tệp giáo trình PDF (tối đa 20 MB) hoặc gắn liên
            kết sổ tay NotebookLM chính thức. Ảnh minh họa tự động chọn theo chủ
            đề.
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
            <Plus size={16} /> Thêm tài liệu mới
          </button>
        </div>
      </div>

      <section className="admin-stats-grid" aria-label="Thống kê tài liệu">
        <div className="stat-chip">
          <span className="round-icon round-icon-sm blue">
            <BookMarked size={17} />
          </span>
          <div>
            <strong>{notebooks.length} tài liệu</strong>
            <small>Đang hiển thị công khai</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm teal">
            <FileText size={17} />
          </span>
          <div>
            <strong>{pdfCount} tệp PDF</strong>
            <small>{notebooks.length - pdfCount} liên kết NotebookLM</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm violet">
            <FolderKanban size={17} />
          </span>
          <div>
            <strong>{uniqueCategories} chủ đề</strong>
            <small>Phân loại học tập</small>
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
              placeholder="Tìm theo tiêu đề, chủ đề, tên tệp PDF…"
              aria-label="Tìm tài liệu"
            />
          </div>
          <span className="muted small">
            Hiển thị {filtered.length}/{notebooks.length} tài liệu
          </span>
        </div>

        {filtered.length ? (
          <div className="video-grid">
            {filtered.map((item) => {
              const cover = getNotebookCover(item.category);
              const isPdf = Boolean(item.file_path);
              const href = getNotebookHref(item);
              return (
                <article key={item.id} className="video-card">
                  <div className="notebook-cover-wrap">
                    <Image
                      src={cover.src}
                      alt={item.title}
                      fill
                      sizes="(max-width: 760px) 100vw, 340px"
                      className="notebook-cover-img"
                    />
                    <span className="home-video-badge">
                      {item.category || (isPdf ? "Tài liệu PDF" : "NotebookLM")}
                    </span>
                  </div>

                  <div className="video-card-body">
                    <div className="video-card-head">
                      <h3>{item.title}</h3>
                      <small>
                        {formatter.format(new Date(item.created_at))}
                      </small>
                    </div>
                    {item.description && (
                      <p className="video-card-desc">{item.description}</p>
                    )}
                    {isPdf && item.file_name && (
                      <p className="muted small">
                        <FileText
                          size={13}
                          style={{ display: "inline", verticalAlign: "-2px" }}
                        />{" "}
                        {item.file_name}
                      </p>
                    )}

                    <div className="video-card-actions">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="video-action-btn"
                      >
                        {isPdf ? (
                          <>
                            <FileText size={14} /> Mở PDF
                          </>
                        ) : (
                          <>
                            <ExternalLink size={14} /> Mở link
                          </>
                        )}
                      </a>
                      <button
                        type="button"
                        className="video-action-btn"
                        onClick={() => openEditModal(item)}
                      >
                        <Pencil size={14} /> Sửa
                      </button>
                      <button
                        type="button"
                        className="video-action-btn video-action-danger"
                        onClick={() => {
                          setDeleting(item);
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
            <BookMarked size={34} strokeWidth={1.5} />
            <h3>
              {notebooks.length
                ? "Không tìm thấy tài liệu phù hợp"
                : "Chưa có tài liệu học tập nào"}
            </h3>
            <p>
              {notebooks.length
                ? "Thử thay đổi từ khóa tìm kiếm của bạn."
                : "Bấm Thêm tài liệu mới để tải lên tệp PDF hoặc gắn liên kết NotebookLM cho sinh viên."}
            </p>
            {!notebooks.length && (
              <button
                type="button"
                className="button button-small"
                onClick={openAddModal}
              >
                <Plus size={15} /> Thêm tài liệu mới
              </button>
            )}
          </div>
        )}
      </section>

      {/* ADD / EDIT MODAL */}
      {formMode && (
        <div className="modal-backdrop">
          <section
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notebook-form-title"
          >
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Đóng"
              disabled={busy}
              onClick={() => setFormMode(null)}
            >
              <X size={19} />
            </button>
            <h2 id="notebook-form-title">
              {formMode === "edit"
                ? "Chỉnh sửa tài liệu học tập"
                : "Thêm tài liệu học tập mới"}
            </h2>
            <p>
              Chọn tải trực tiếp tệp <strong>PDF (tối đa 20 MB)</strong> lên
              Supabase Storage hoặc nhập đường dẫn NotebookLM chính thức qua
              HTTPS.
            </p>

            <form onSubmit={handleSubmit} className="video-modal-form">
              <div
                className="auth-mode-tabs"
                role="tablist"
                aria-label="Loại nguồn tài liệu"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === "pdf"}
                  className={`auth-mode-tab ${sourceMode === "pdf" ? "is-active" : ""}`}
                  disabled={busy}
                  onClick={() => {
                    setSourceMode("pdf");
                    setModalError("");
                  }}
                >
                  <Upload size={14} style={{ marginRight: 6 }} />
                  Tải tệp PDF
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === "link"}
                  className={`auth-mode-tab ${sourceMode === "link" ? "is-active" : ""}`}
                  disabled={busy}
                  onClick={() => {
                    setSourceMode("link");
                    setModalError("");
                  }}
                >
                  <Link2 size={14} style={{ marginRight: 6 }} />
                  Link NotebookLM
                </button>
              </div>

              <div className="thumb-preview-row">
                <div className="notebook-mini-cover">
                  <Image
                    src={previewCover.src}
                    alt={previewCover.label}
                    width={108}
                    height={61}
                    className="thumb-preview-img"
                  />
                </div>
                <div>
                  <strong>Ảnh bìa tự động: {previewCover.label}</strong>
                  <small>
                    Tự động cập nhật theo chủ đề · không cần tải ảnh bìa riêng
                  </small>
                </div>
              </div>

              {sourceMode === "pdf" ? (
                <label>
                  Tệp tài liệu PDF (tối đa 20 MB)
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfFileChange}
                    disabled={busy}
                  />
                  {pdfFile ? (
                    <small className="muted">
                      Đã chọn: <strong>{pdfFile.name}</strong> (
                      {formatFileSize(pdfFile.size)})
                    </small>
                  ) : formMode === "edit" && editing?.file_path ? (
                    <small className="muted">
                      Đang dùng tệp:{" "}
                      <strong>{editing.file_name || editing.file_path}</strong>{" "}
                      (chọn tệp mới nếu muốn thay thế)
                    </small>
                  ) : null}
                </label>
              ) : (
                <label>
                  Đường dẫn NotebookLM (HTTPS)
                  <input
                    type="url"
                    value={notebookUrl}
                    onChange={(e) => setNotebookUrl(e.target.value)}
                    required
                    maxLength={1000}
                    placeholder="https://notebooklm.google.com/... hoặc https://notebook.google.com/..."
                    disabled={busy}
                  />
                </label>
              )}

              <label>
                Tiêu đề tài liệu
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={200}
                  placeholder="Ví dụ: Giáo trình kiểm soát nhiễm khuẩn bệnh viện"
                  disabled={busy}
                />
              </label>

              <label>
                Chủ đề (tự nhập)
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  maxLength={100}
                  placeholder="Ví dụ: Quy trình điều dưỡng, Thuật ngữ y khoa, Tình huống cấp cứu..."
                  disabled={busy}
                />
              </label>

              <label>
                Mô tả ngắn
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Mô tả nội dung tài liệu, phạm vi ôn tập và đối tượng phù hợp…"
                  disabled={busy}
                />
              </label>

              {busy && sourceMode === "pdf" && pdfFile && (
                <div className="upload-progress-wrap" role="status">
                  <div className="upload-progress-bar">
                    <div
                      className="upload-progress-fill"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <small>Đang tải tệp PDF lên máy chủ: {uploadProgress}%</small>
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
                  disabled={busy}
                  onClick={() => setFormMode(null)}
                >
                  Hủy
                </button>
                <button className="button" disabled={!canSubmit}>
                  {busy
                    ? "Đang lưu…"
                    : formMode === "edit"
                      ? "Lưu thay đổi"
                      : sourceMode === "pdf"
                        ? "Tải lên & Lưu tài liệu"
                        : "Thêm tài liệu"}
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
            aria-labelledby="delete-notebook-title"
          >
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Đóng"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              <X size={19} />
            </button>
            <h2 id="delete-notebook-title">Xóa tài liệu học tập?</h2>
            <p>
              Tài liệu <strong>{deleting.title}</strong>
              {deleting.file_path ? " và tệp PDF tương ứng trên Storage" : ""} sẽ
              bị gỡ khỏi trang chủ và thư viện học tập. Thao tác này không thể
              hoàn tác.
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
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={busy}
                onClick={() => void handleDelete()}
              >
                {busy ? "Đang xóa…" : "Xóa tài liệu"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
