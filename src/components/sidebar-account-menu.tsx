"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronUp, LogOut, Settings } from "lucide-react";

export function SidebarAccountMenu({
  name,
  email,
  fallbackName = "Bạn học NurseMate",
  fallbackInitial = "B",
  busy = false,
  onLogout,
  onNavigate,
}: {
  name: string;
  email: string;
  fallbackName?: string;
  fallbackInitial?: string;
  busy?: boolean;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const initial = (name || email || fallbackInitial).charAt(0).toUpperCase();

  return (
    <div className="account-menu-anchor" ref={containerRef}>
      {menuOpen && (
        <div
          className="account-popover"
          role="menu"
          aria-label="Menu tài khoản cá nhân"
        >
          <div className="account-popover-header">
            <strong>{name || fallbackName}</strong>
            <small>{email}</small>
          </div>
          <Link
            href="/dashboard/settings"
            className="account-popover-item"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onNavigate?.();
            }}
          >
            <Settings size={16} />
            <span>Cài đặt tài khoản</span>
          </Link>
          <button
            type="button"
            className="account-popover-item account-popover-danger"
            role="menuitem"
            disabled={busy}
            onClick={() => {
              setMenuOpen(false);
              onLogout();
            }}
          >
            <LogOut size={16} />
            <span>{busy ? "Đang đăng xuất…" : "Đăng xuất"}</span>
          </button>
        </div>
      )}

      <div className="account-row">
        <button
          type="button"
          className="account-trigger"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="avatar">{initial}</span>
          <span className="account-trigger-info">
            <strong>{name || fallbackName}</strong>
            <small>{email}</small>
          </span>
          <ChevronUp
            size={15}
            className={`account-chevron ${menuOpen ? "is-open" : ""}`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Đăng xuất"
          disabled={busy}
          onClick={onLogout}
        >
          <LogOut size={17} />
        </button>
      </div>
    </div>
  );
}
