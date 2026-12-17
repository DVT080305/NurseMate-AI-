import { requireAdmin } from "@/lib/auth";
import { AdminVideosView } from "@/components/admin-videos-view";
import type { Video } from "@/types";

export const metadata = {
  title: "Quản lý video | Quản trị",
};

export default async function AdminVideosPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("videos")
    .select(
      "id, title, description, keywords, storage_path, thumbnail_path, created_by, created_at, updated_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <AdminVideosView
      initialVideos={(data ?? []) as Video[]}
      loadError={!!error}
    />
  );
}
