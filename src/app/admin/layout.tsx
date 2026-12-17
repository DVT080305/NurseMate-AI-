import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Quản trị hệ thống",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAdmin();
  return (
    <AdminShell name={profile.full_name} email={profile.email}>
      {children}
    </AdminShell>
  );
}
