"use client";

import { useMemo, useState } from "react";
import {
  Users,
  ShieldCheck,
  UserCheck,
  Search,
  RefreshCw,
} from "lucide-react";
import type { AdminUser, UserRole } from "@/types";

export function AdminUsersView({
  initialUsers,
  loadError,
}: {
  initialUsers: AdminUser[];
  loadError: boolean;
}) {
  const [users, setUsers] = useState<AdminUser[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    loadError
      ? "Không tải được danh sách người dùng. Vui lòng kiểm tra migration và chính sách RLS."
      : "",
  );

  async function refresh() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Không thể tải dữ liệu.");
      setUsers((data?.users ?? []) as AdminUser[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được danh sách người dùng.",
      );
    } finally {
      setBusy(false);
    }
  }

  const counts = useMemo(() => {
    const adminCount = users.filter((u) => u.role === "ADMIN").length;
    return {
      total: users.length,
      admins: adminCount,
      regular: users.length - adminCount,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Ho_Chi_Minh",
      }),
    [],
  );

  return (
    <main id="main" className="dashboard">
      <header className="workspace-heading">
        <span>ADMIN DASHBOARD · QUẢN TRỊ HỆ THỐNG</span>
        <span className="workspace-badge">
          <span className="status-dot" /> Quyền quản trị viên (ADMIN)
        </span>
      </header>

      <div className="dashboard-intro">
        <div>
          <div className="eyebrow">
            <Users size={14} /> DANH SÁCH NGƯỜI DÙNG
          </div>
          <h1>Quản lý tài khoản NurseMate AI.</h1>
          <p>
            Theo dõi toàn bộ tài khoản đã đăng ký, thời điểm tạo và phân quyền
            hiện tại trong hệ thống.
          </p>
        </div>

        <button
          type="button"
          className="button button-small"
          disabled={busy}
          onClick={refresh}
        >
          <RefreshCw size={15} className={busy ? "spin" : ""} />
          {busy ? "Đang tải…" : "Làm mới"}
        </button>
      </div>

      <section className="admin-stats-grid" aria-label="Thống kê tài khoản">
        <div className="stat-chip">
          <span className="round-icon round-icon-sm blue">
            <Users size={17} />
          </span>
          <div>
            <strong>{counts.total} tài khoản</strong>
            <small>Tổng số người dùng</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm violet">
            <ShieldCheck size={17} />
          </span>
          <div>
            <strong>{counts.admins} ADMIN</strong>
            <small>Quản trị viên hệ thống</small>
          </div>
        </div>
        <div className="stat-chip">
          <span className="round-icon round-icon-sm teal">
            <UserCheck size={17} />
          </span>
          <div>
            <strong>{counts.regular} USER</strong>
            <small>Tài khoản học tập</small>
          </div>
        </div>
      </section>

      <section className="panel admin-table-panel">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo họ tên hoặc email…"
              aria-label="Tìm người dùng theo họ tên hoặc email"
            />
          </div>
          <div className="admin-filter-pills" role="group" aria-label="Lọc vai trò">
            {(["ALL", "ADMIN", "USER"] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={roleFilter === r ? "active" : ""}
                onClick={() => setRoleFilter(r)}
              >
                {r === "ALL" ? "Tất cả" : r}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Ngày đăng ký</th>
                <th>Vai trò</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="admin-user-cell">
                        <span className="admin-user-avatar">
                          {(u.full_name || u.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                        <strong>{u.full_name || "Chưa cập nhật"}</strong>
                      </div>
                    </td>
                    <td className="admin-email-cell">{u.email || "—"}</td>
                    <td className="admin-date-cell">
                      {formatter.format(new Date(u.created_at))}
                    </td>
                    <td>
                      <span
                        className={`role-badge ${u.role === "ADMIN" ? "role-badge-admin" : "role-badge-user"}`}
                      >
                        {u.role}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="admin-empty-cell">
                    Không tìm thấy người dùng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
