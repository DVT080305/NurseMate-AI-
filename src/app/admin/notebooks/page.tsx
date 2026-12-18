import { requireAdmin } from "@/lib/auth";
import { AdminNotebooksView } from "@/components/admin-notebooks-view";
import type { Notebook } from "@/types";

export const metadata = {
  title: "Quản lý NotebookLM | Quản trị",
};

export default async function AdminNotebooksPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("notebooks")
    .select(
      "id, title, description, notebook_url, file_path, file_name, category, created_by, created_at, updated_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <AdminNotebooksView
      initialNotebooks={(data ?? []) as Notebook[]}
      loadError={!!error}
    />
  );
}
