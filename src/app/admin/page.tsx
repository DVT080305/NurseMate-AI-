import { requireAdmin } from "@/lib/auth";
import { AdminUsersView } from "@/components/admin-users-view";
import type { AdminUser } from "@/types";

export const metadata = {
  title: "Danh sách người dùng | Quản trị",
};

export default async function AdminDashboardPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  return (
    <AdminUsersView
      initialUsers={(data ?? []) as AdminUser[]}
      loadError={!!error}
    />
  );
}
