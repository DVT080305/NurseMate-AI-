"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { BookMarked, ExternalLink, Search, FolderKanban, FileText } from "lucide-react";
import { getNotebookCover } from "@/lib/notebook-cover";
import { getPublicStorageUrl } from "@/lib/video-storage";
import { DOCUMENT_BUCKET, type Notebook } from "@/types";

export function NotebooksLibraryView({
  notebooks,
  loadError,
}: {
  notebooks: Notebook[];
  loadError: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of notebooks) {
      const cat = item.category.trim();
      if (!cat) continue;
      const key = cat.toLowerCase();
      if (!map.has(key)) map.set(key, cat);
    }
    return Array.from(map.values());
  }, [notebooks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notebooks.filter((item) => {
      if (
        selectedCategory !== "ALL" &&
        item.category.trim().toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [notebooks, query, selectedCategory]);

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

  return (
    <main id="main" className="dashboard">
      <header className="workspace-heading">
        <span>KHÔNG GIAN HỌC TẬP · THƯ VIỆN NOTEBOOKLM</span>
        <span className="workspace-badge">
          <span className="status-dot" /> {notebooks.length} tài liệu sẵn sàng
        </span>
      </header>

      <div className="dashboard-intro">
        <div>
          <div className="eyebrow">
            <BookMarked size={14} /> THƯ VIỆN NOTEBOOKLM
          </div>
          <h1>Kho tài liệu học tập điều dưỡng.</h1>
          <p>
            Tìm kiếm theo tiêu đề hoặc chủ đề và mở trực tiếp từng sổ tay nghiên
            cứu trên Google NotebookLM trong tab mới.
          </p>
        </div>

        <div className="dashboard-stats">
          <div className="stat-chip">
            <span className="round-icon round-icon-sm blue">
              <BookMarked size={17} />
            </span>
            <div>
              <strong>{notebooks.length} tài liệu</strong>
              <small>NotebookLM chính thức</small>
            </div>
          </div>
          <div className="stat-chip">
            <span className="round-icon round-icon-sm teal">
              <FolderKanban size={17} />
            </span>
            <div>
              <strong>{categories.length} chủ đề</strong>
              <small>Danh mục ôn tập</small>
            </div>
          </div>
        </div>
      </div>

      {loadError && (
        <p className="alert alert-error admin-banner-alert" role="alert">
          Không tải được thư viện tài liệu. Vui lòng thử lại sau hoặc kiểm tra
          migration Supabase.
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
              placeholder="Tìm theo tiêu đề hoặc chủ đề…"
              aria-label="Tìm tài liệu theo tiêu đề hoặc chủ đề"
            />
          </div>

          {categories.length > 0 && (
            <div
              className="admin-filter-pills notebook-filter-wrap"
              role="group"
              aria-label="Lọc theo chủ đề"
            >
              <button
                type="button"
                className={selectedCategory === "ALL" ? "active" : ""}
                onClick={() => setSelectedCategory("ALL")}
              >
                Tất cả
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={selectedCategory === cat ? "active" : ""}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length ? (
          <div className="video-grid">
            {filtered.map((item) => {
              const cover = getNotebookCover(item.category);
              const isPdf = Boolean(item.file_path);
              const href = isPdf
                ? getPublicStorageUrl(DOCUMENT_BUCKET, item.file_path) || "#"
                : item.notebook_url || "#";
              return (
                <article key={item.id} className="video-card">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="notebook-cover-wrap"
                    aria-label={
                      isPdf
                        ? `Mở tài liệu PDF ${item.title}`
                        : `Mở tài liệu ${item.title} trên NotebookLM`
                    }
                  >
                    <Image
                      src={cover.src}
                      alt={item.title}
                      fill
                      sizes="(max-width: 760px) 100vw, 340px"
                      className="notebook-cover-img"
                    />
                    <span className="home-video-badge">
                      {item.category || (isPdf ? "PDF" : "NotebookLM")}
                    </span>
                  </a>

                  <div className="video-card-body">
                    <div className="video-card-head">
                      <h3>{item.title}</h3>
                      <small>
                        {formatter.format(new Date(item.created_at))}
                      </small>
                    </div>
                    <p className="video-card-desc">
                      {item.description ||
                        (isPdf
                          ? "Tài liệu học tập điều dưỡng định dạng PDF."
                          : "Tài liệu học tập điều dưỡng tổng hợp trên Google NotebookLM.")}
                    </p>
                    <div className="video-card-actions">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                      >
                        {isPdf ? (
                          <>
                            Xem tài liệu PDF <FileText size={14} />
                          </>
                        ) : (
                          <>
                            Mở trên NotebookLM <ExternalLink size={14} />
                          </>
                        )}
                      </a>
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
                ? "Thử tìm bằng từ khóa khác hoặc chọn Tất cả chủ đề."
                : "Các tài liệu NotebookLM do quản trị viên biên soạn sẽ xuất hiện tại đây."}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
