import Link from "next/link";
import { ArrowLeft, Settings, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { AccountSettingsForm } from "@/components/account-settings-form";
import type { UserRole } from "@/types";

export const metadata = { title: "Cài đặt tài khoản" };

export default async function AccountSettingsPage() {
  const { user, supabase } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const initialFullName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "");
  const email = profile?.email || user.email || "";
  const role: UserRole = profile?.role === "ADMIN" ? "ADMIN" : "USER";
  const createdAt = profile?.created_at || user.created_at || null;

  return (
    <main id="main" className="dashboard settings-page">
      <header className="workspace-heading">
        <span>CÀI ĐẶT TÀI KHOẢN · ACCOUNT SECURITY</span>
        <Link href="/dashboard" className="text-link">
          <ArrowLeft size={15} /> Quay lại Tổng quan
        </Link>
      </header>

      <div className="dashboard-intro">
        <div>
          <div className="eyebrow">
            <Settings size={14} /> QUẢN LÝ TÀI KHOẢN CÁ NHÂN
          </div>
          <h1>Cài đặt tài khoản</h1>
          <p>
            Cập nhật thông tin hiển thị và bảo mật mật khẩu cho tài khoản
            NurseMate AI của bạn.
          </p>
        </div>
      </div>

      <AccountSettingsForm
        initialFullName={initialFullName}
        email={email}
        role={role}
        createdAt={createdAt}
      />

      <p className="workspace-disclaimer">
        <ShieldCheck size={16} /> Thông tin tài khoản được bảo vệ bởi Supabase
        Auth và chỉ bạn mới có quyền thay đổi.
      </p>
    </main>
  );
}
