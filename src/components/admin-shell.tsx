"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Users,
  Video,
  BookMarked,
  ShieldCheck,
  PanelLeftClose,
  Menu,
  ArrowLeft,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { AnimatedBackground } from "@/components/animated-background";
import { SidebarAccountMenu } from "@/components/sidebar-account-menu";
import { createClient } from "@/lib/supabase/client";

export function AdminShell({
  children,
  name,
  email,
}: {
  children: React.ReactNode;
  name: string;
  email: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setBusy(true);
    setError("");
    try {
      const { error: authError } = await createClient().auth.signOut();
      if (authError) throw authError;
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Không thể đăng xuất. Vui lòng thử lại.");
      setBusy(false);
    }
  }

  const isUsers = path === "/admin" || path.startsWith("/admin/users");
  const isVideos = path.startsWith("/admin/videos");
  const isNotebooks = path.startsWith("/admin/notebooks");

  return (
    <div className="workspace">
      <div className="mobile-workspace-bar">
        <Brand light />
        <button
          className="icon-button icon-button-dark"
          aria-label="Mở menu quản trị"
          onClick={() => setOpen(true)}
        >
          <Menu size={21} />
        </button>
      </div>
      {open && (
        <button
          className="sidebar-overlay"
          aria-label="Đóng menu quản trị"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Brand light />
            <button
              className="icon-button icon-button-dark mobile-close"
              aria-label="Đóng menu"
              onClick={() => setOpen(false)}
            >
              <PanelLeftClose size={19} />
            </button>
          </div>

          <div className="admin-role-banner">
            <ShieldCheck size={15} />
            <span>ADMIN CONSOLE</span>
          </div>
        </div>

        <div className="sidebar-scroll">
          <nav aria-label="Điều hướng quản trị" className="workspace-nav">
            <span className="sidebar-label">QUẢN TRỊ HỆ THỐNG</span>
            <Link
              href="/admin/videos"
              className={isVideos ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              <Video size={18} /> Quản lý video
            </Link>
            <Link
              href="/admin/notebooks"
              className={isNotebooks ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              <BookMarked size={18} /> Quản lý NotebookLM
            </Link>
            <Link
              href="/admin/users"
              className={isUsers ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              <Users size={18} /> Danh sách người dùng
            </Link>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <Link
            href="/dashboard"
            className="admin-back-link"
            onClick={() => setOpen(false)}
          >
            <ArrowLeft size={15} /> Về không gian học tập
          </Link>
          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}
          <SidebarAccountMenu
            name={name}
            email={email}
            fallbackName="Quản trị viên"
            fallbackInitial="A"
            busy={busy}
            onLogout={() => void logout()}
            onNavigate={() => setOpen(false)}
          />
        </div>
      </aside>

      <div className="workspace-main bg-host">
        <AnimatedBackground theme="light" intensity="subtle" />
        <div className="workspace-main-inner bg-content">{children}</div>
      </div>
    </div>
  );
}
