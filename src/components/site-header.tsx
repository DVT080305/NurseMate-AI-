"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { Magnetic } from "@/components/motion-primitives";
import { createClient } from "@/lib/supabase/client";

const NAV_LINKS = [
  { href: "#chuc-nang", label: "Modules AI" },
  { href: "#trai-nghiem", label: "Trải nghiệm" },
  { href: "#cach-hoc", label: "Lộ trình" },
  { href: "#gia-tri", label: "Chuẩn mực" },
];

export function SiteHeader({
  initialSignedIn = false,
}: {
  initialSignedIn?: boolean;
}) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signedOutOverride, setSignedOutOverride] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const signedIn = initialSignedIn && !signedOutOverride;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 18);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const { error } = await createClient().auth.signOut();
      if (!error) {
        setSignedOutOverride(true);
        setMenuOpen(false);
        router.refresh();
      }
    } finally {
      setLoggingOut(false);
    }
  }

  const startHref = signedIn ? "/chat" : "/register";

  return (
    <header className={`site-header ${scrolled ? "site-header-scrolled" : ""}`}>
      <div className="container header-inner">
        <Brand light />
        <nav className="desktop-nav" aria-label="Điều hướng chính">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {signedIn ? (
            <button
              type="button"
              className="login-link header-logout-btn"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut size={15} />
              {loggingOut ? "Đang xuất…" : "Đăng xuất"}
            </button>
          ) : (
            <Link href="/login" className="login-link">
              Đăng nhập
            </Link>
          )}
          <Magnetic strength={0.2}>
            <Link href={startHref} className="button button-small">
              Bắt đầu học <ArrowUpRight size={15} />
            </Link>
          </Magnetic>
          <button
            type="button"
            className="icon-button icon-button-dark mobile-nav-toggle"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu điều hướng"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-nav-drawer">
          <nav aria-label="Điều hướng di động">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mobile-nav-actions">
            {signedIn ? (
              <button
                type="button"
                className="button button-dark-outline full-width"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
              >
                <LogOut size={15} />
                {loggingOut ? "Đang xuất…" : "Đăng xuất"}
              </button>
            ) : (
              <Link
                href="/login"
                className="button button-dark-outline full-width"
                onClick={() => setMenuOpen(false)}
              >
                Đăng nhập
              </Link>
            )}
            <Link
              href={startHref}
              className="button full-width"
              onClick={() => setMenuOpen(false)}
            >
              Bắt đầu học <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
