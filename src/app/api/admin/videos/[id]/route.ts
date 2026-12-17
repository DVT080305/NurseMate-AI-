import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { apiAdmin, apiError, HttpError, readJson } from "@/lib/http";
import { uuidSchema, videoUpdateSchema } from "@/lib/validation";
import { THUMBNAIL_BUCKET, VIDEO_BUCKET, type Video } from "@/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase } = await apiAdmin(request);
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new HttpError(400, "Mã video không hợp lệ.");
    }

    const parsed = videoUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new HttpError(
        400,
        parsed.error.issues[0]?.message || "Thông tin cập nhật không hợp lệ.",
      );
    }

    const { data, error } = await supabase
      .from("videos")
      .update(parsed.data)
      .eq("id", id)
      .select(
        "id, title, description, keywords, storage_path, thumbnail_path, created_by, created_at, updated_at",
      )
      .maybeSingle();

    if (error) {
      throw new HttpError(503, "Không cập nhật được thông tin video.");
    }
    if (!data) {
      throw new HttpError(404, "Không tìm thấy video cần cập nhật.");
    }

    revalidatePath("/");

    return NextResponse.json(
      { video: data as Video },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase } = await apiAdmin(request);
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new HttpError(400, "Mã video không hợp lệ.");
    }

    // Fetch paths first so we can clean up both storage files after DB removal
    const { data: existing, error: fetchError } = await supabase
      .from("videos")
      .select("id, storage_path, thumbnail_path")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      throw new HttpError(503, "Không kiểm tra được thông tin video.");
    }
    if (!existing) {
      throw new HttpError(404, "Video không tồn tại hoặc đã bị xóa.");
    }

    const { error: deleteError } = await supabase
      .from("videos")
      .delete()
      .eq("id", id);

    if (deleteError) {
      throw new HttpError(503, "Không xóa được bản ghi video.");
    }

    // Best-effort cleanup of video MP4 and thumbnail in Supabase Storage (enforced by Storage RLS)
    const cleanupWarnings: string[] = [];
    if (existing.storage_path) {
      const { error: videoRmErr } = await supabase.storage
        .from(VIDEO_BUCKET)
        .remove([existing.storage_path as string]);
      if (videoRmErr) cleanupWarnings.push("video_file");
    }
    if (existing.thumbnail_path) {
      const { error: thumbRmErr } = await supabase.storage
        .from(THUMBNAIL_BUCKET)
        .remove([existing.thumbnail_path as string]);
      if (thumbRmErr) cleanupWarnings.push("thumbnail_file");
    }

    revalidatePath("/");

    return NextResponse.json(
      {
        ok: true,
        id,
        ...(cleanupWarnings.length ? { cleanupWarnings } : {}),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
