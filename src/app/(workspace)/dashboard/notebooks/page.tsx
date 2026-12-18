import { requireUser } from "@/lib/auth";
import { NotebooksLibraryView } from "@/components/notebooks-library-view";
import type { Notebook } from "@/types";

export const metadata = {
  title: "Thư viện NotebookLM",
};

export default async function DashboardNotebooksPage() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("notebooks")
    .select(
      "id, title, description, notebook_url, file_path, file_name, category, created_by, created_at, updated_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <NotebooksLibraryView
      notebooks={(data ?? []) as Notebook[]}
      loadError={!!error}
    />
  );
}
