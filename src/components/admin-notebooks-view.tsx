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
} from "lucide-react";
import { getNotebookCover } from "@/lib/notebook-cover";
import { notebookUrlSchema } from "@/lib/validation";
import type { Notebook } from "@/types";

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
      ? "Không tải được danh sách NotebookLM. Hãy chạy migration 202612170004_notebooks_library.sql trên Supabase."
      : "",
  );
  const [bannerSuccess, setBannerSuccess] = useState("");

  // Modal state
  const [formMode, setFormMode] = useState<"add" | "edit" | null>(null);
  const [editing, setEditing] = useState<Notebook | null>(null);
  const [deleting, setDeleting] = useState<Notebook | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notebookUrl, setNotebookUrl] = useState("");
  const [category, setCategory] = useState("");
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notebooks;
    return notebooks.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q),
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
          : "Không tải được danh sách NotebookLM.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  function openAddModal() {
    setEditing(null);
    setTitle("");
    setDescription("");
    setNotebookUrl("");
    setCategory("");
    setModalError("");
    setBannerSuccess("");
    setFormMode("add");
  }

  function openEditModal(item: Notebook) {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description);
    setNotebookUrl(item.notebook_url);
    setCategory(item.category);
    setModalError("");
    setBannerSuccess("");
    setFormMode("edit");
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
    const urlCheck = notebookUrlSchema.safeParse(notebookUrl);
    if (!urlCheck.success) {
      setModalError(urlCheck.error.issues[0]?.message || "URL không hợp lệ.");
      return;
    }

    setBusy(true);
    try {
      const isEdit = formMode === "edit" && editing;
      const endpoint = isEdit
        ? `/api/admin/notebooks/${editing.id}`
        : "/api/admin/notebooks";
      const res = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim(),
          notebook_url: urlCheck.data,
          category: category.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.notebook) {
        throw new Error(data?.error || "Không thể lưu tài liệu NotebookLM.");
      }

      const saved = data.notebook as Notebook;
      if (isEdit) {
        setNotebooks((prev) =>
          prev.map((n) => (n.id === saved.id ? saved : n)),
        );
        setBannerSuccess(`Đã cập nhật tài liệu "${saved.title}".`);
      } else {
        setNotebooks((prev) => [saved, ...prev]);
        setBannerSuccess(`Đã thêm tài liệu NotebookLM "${saved.title}".`);
      }
      setFormMode(null);
      setEditing(null);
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

  return (
    <main id="main" className="dashboard">
      <header className="workspace-heading">
        <span>ADMIN DASHBOARD · QUẢN LÝ NOTEBOOKLM</span>
        <span className="workspace-badge">
          <span className="status-dot" /> notebooklm.google.com ·
          notebook.google.com
        </span>
      </header>

      <div className="dashboard-intro">
        <div>
          <div className="eyebrow">
            <BookMarked size={14} /> THƯ VIỆN TÀI LIỆU NOTEBOOKLM
          </div>
          <h1>Quản lý kho tài liệu NotebookLM.</h1>
          <p>
            Thêm, chỉnh sửa và quản lý các liên kết tài liệu NotebookLM chính
            thức. Ảnh minh họa được chọn tự động theo chủ đề.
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

      <section className="admin-stats-grid" aria-label="Thống kê NotebookLM">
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
            <FolderKanban size={17} />
          </span>
          <div>
            <strong>{uniqueCategories} chủ đề</strong>
            <small>Phân loại học tập</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm violet">
            <Link2 size={17} />
          </span>
          <div>
            <strong>HTTPS Official</strong>
            <small>Tên miền NotebookLM chuẩn</small>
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
              placeholder="Tìm theo tiêu đề, chủ đề hoặc mô tả…"
              aria-label="Tìm tài liệu NotebookLM"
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
                      {item.category || "NotebookLM"}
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

                    <div className="video-card-actions">
                      <a
                        href={item.notebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="video-action-btn"
                      >
                        <ExternalLink size={14} /> Mở link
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
                : "Chưa có tài liệu NotebookLM nào"}
            </h3>
            <p>
              {notebooks.length
                ? "Thử thay đổi từ khóa tìm kiếm của bạn."
                : "Bấm Thêm tài liệu mới để gắn liên kết NotebookLM đầu tiên cho sinh viên."}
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
                ? "Chỉnh sửa tài liệu NotebookLM"
                : "Thêm tài liệu NotebookLM mới"}
            </h2>
            <p>
              Nhập đường dẫn chính thức qua HTTPS từ{" "}
              <code>notebooklm.google.com</code> hoặc{" "}
              <code>notebook.google.com</code>. Ảnh bìa tự động nhận diện theo
              chủ đề bạn nhập.
            </p>

            <form onSubmit={handleSubmit} className="video-modal-form">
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
                    Tự động cập nhật theo chủ đề · không cần tải ảnh lên Storage
                  </small>
                </div>
              </div>

              <label>
                Tiêu đề tài liệu
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={200}
                  placeholder="Ví dụ: Tổng hợp quy trình kiểm soát nhiễm khuẩn bệnh viện"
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
                <button
                  className="button"
                  disabled={busy || !title.trim() || !notebookUrl.trim()}
                >
                  {busy
                    ? "Đang lưu…"
                    : formMode === "edit"
                      ? "Lưu thay đổi"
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
            <h2 id="delete-notebook-title">Xóa tài liệu NotebookLM?</h2>
            <p>
              Tài liệu <strong>{deleting.title}</strong> sẽ bị gỡ khỏi trang chủ
              và thư viện học tập. Thao tác này không thể hoàn tác.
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
