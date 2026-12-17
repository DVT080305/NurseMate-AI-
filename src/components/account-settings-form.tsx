"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Mail,
  Save,
  Shield,
  User,
} from "lucide-react";
import { accountNameSchema, changePasswordSchema } from "@/lib/validation";
import type { UserRole } from "@/types";

function formatRegisteredDate(iso: string | null): string {
  if (!iso) return "Chưa xác định";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Chưa xác định";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}

export function AccountSettingsForm({
  initialFullName,
  email,
  role,
  createdAt,
}: {
  initialFullName: string;
  email: string;
  role: UserRole;
  createdAt: string | null;
}) {
  const router = useRouter();

  // Profile name state
  const [fullName, setFullName] = useState(initialFullName);
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSaveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingName) return;
    setNameFeedback(null);

    const parsed = accountNameSchema.safeParse({ full_name: fullName });
    if (!parsed.success) {
      setNameFeedback({
        type: "error",
        text: parsed.error.issues[0]?.message ?? "Họ tên không hợp lệ.",
      });
      return;
    }

    setSavingName(true);
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error || "Không thể cập nhật họ tên.");
      }
      setFullName(result?.profile?.full_name ?? parsed.data.full_name);
      setNameFeedback({
        type: "success",
        text: result?.message || "Đã cập nhật họ tên thành công.",
      });
      router.refresh();
    } catch (err) {
      setNameFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Không thể cập nhật họ tên.",
      });
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword) return;
    setPasswordFeedback(null);

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setPasswordFeedback({
        type: "error",
        text:
          parsed.error.issues[0]?.message ??
          "Thông tin mật khẩu không hợp lệ.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error || "Không thể đổi mật khẩu.");
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: result?.message || "Đổi mật khẩu thành công.",
      });
    } catch (err) {
      setPasswordFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Không thể đổi mật khẩu.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="settings-grid">
      {/* CARD 1: PROFILE INFORMATION */}
      <section className="panel settings-card">
        <div className="settings-card-head">
          <span className="round-icon round-icon-sm teal">
            <User size={18} />
          </span>
          <div>
            <h2>Thông tin tài khoản</h2>
            <p>Quản lý tên hiển thị và xem thông tin định danh tài khoản.</p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="settings-form">
          <label>
            Họ và tên
            <input
              type="text"
              name="full_name"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              minLength={2}
              maxLength={100}
              required
              placeholder="Nhập họ và tên của bạn"
              disabled={savingName}
            />
          </label>

          <div className="settings-readonly-grid">
            <div className="settings-readonly-item">
              <span className="settings-readonly-label">
                <Mail size={14} /> Email đăng nhập
              </span>
              <strong>{email || "Chưa có email"}</strong>
            </div>

            <div className="settings-readonly-item">
              <span className="settings-readonly-label">
                <Shield size={14} /> Vai trò
              </span>
              <span
                className={`role-badge ${
                  role === "ADMIN" ? "role-badge-admin" : "role-badge-user"
                }`}
              >
                {role === "ADMIN" ? "Quản trị viên (ADMIN)" : "Học viên (USER)"}
              </span>
            </div>

            <div className="settings-readonly-item">
              <span className="settings-readonly-label">
                <Calendar size={14} /> Ngày đăng ký
              </span>
              <strong>{formatRegisteredDate(createdAt)}</strong>
            </div>
          </div>

          {nameFeedback && (
            <p
              className={`alert ${
                nameFeedback.type === "success"
                  ? "alert-success"
                  : "alert-error"
              }`}
              role={nameFeedback.type === "error" ? "alert" : "status"}
            >
              {nameFeedback.type === "success" && <CheckCircle2 size={16} />}
              {nameFeedback.text}
            </p>
          )}

          <div className="settings-actions">
            <button
              type="submit"
              className="button button-small"
              disabled={savingName}
            >
              {savingName ? (
                <>
                  <LoaderCircle size={16} className="spin" /> Đang lưu…
                </>
              ) : (
                <>
                  <Save size={16} /> Lưu họ tên
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* CARD 2: CHANGE PASSWORD */}
      <section className="panel settings-card">
        <div className="settings-card-head">
          <span className="round-icon round-icon-sm blue">
            <KeyRound size={18} />
          </span>
          <div>
            <h2>Đổi mật khẩu</h2>
            <p>
              Xác nhận mật khẩu hiện tại trước khi thiết lập mật khẩu mới (tối
              thiểu 8 ký tự).
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="settings-form">
          <label>
            Mật khẩu hiện tại
            <div className="password-field">
              <input
                type={showCurrent ? "text" : "password"}
                name="currentPassword"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                maxLength={128}
                placeholder="Nhập mật khẩu hiện tại"
                disabled={savingPassword}
              />
              <button
                type="button"
                aria-label={
                  showCurrent
                    ? "Ẩn mật khẩu hiện tại"
                    : "Hiện mật khẩu hiện tại"
                }
                onClick={() => setShowCurrent((prev) => !prev)}
              >
                {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <label>
            Mật khẩu mới
            <div className="password-field">
              <input
                type={showNew ? "text" : "password"}
                name="newPassword"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
                placeholder="Ít nhất 8 ký tự"
                disabled={savingPassword}
              />
              <button
                type="button"
                aria-label={
                  showNew ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"
                }
                onClick={() => setShowNew((prev) => !prev)}
              >
                {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <label>
            Xác nhận mật khẩu mới
            <div className="password-field">
              <input
                type={showConfirm ? "text" : "password"}
                name="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
                placeholder="Nhập lại mật khẩu mới"
                disabled={savingPassword}
              />
              <button
                type="button"
                aria-label={
                  showConfirm
                    ? "Ẩn xác nhận mật khẩu mới"
                    : "Hiện xác nhận mật khẩu mới"
                }
                onClick={() => setShowConfirm((prev) => !prev)}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          {passwordFeedback && (
            <p
              className={`alert ${
                passwordFeedback.type === "success"
                  ? "alert-success"
                  : "alert-error"
              }`}
              role={passwordFeedback.type === "error" ? "alert" : "status"}
            >
              {passwordFeedback.type === "success" && (
                <CheckCircle2 size={16} />
              )}
              {passwordFeedback.text}
            </p>
          )}

          <div className="settings-actions">
            <button
              type="submit"
              className="button button-small"
              disabled={savingPassword}
            >
              {savingPassword ? (
                <>
                  <LoaderCircle size={16} className="spin" /> Đang cập nhật…
                </>
              ) : (
                <>
                  <KeyRound size={16} /> Cập nhật mật khẩu
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
