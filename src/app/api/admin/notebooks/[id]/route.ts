import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { apiAdmin, apiError, HttpError, readJson } from "@/lib/http";
import { notebookUpdateSchema, uuidSchema } from "@/lib/validation";
import { DOCUMENT_BUCKET, type Notebook } from "@/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase } = await apiAdmin(request);
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new HttpError(400, "Mã tài liệu không hợp lệ.");
    }

    const parsed = notebookUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new HttpError(
        400,
        parsed.error.issues[0]?.message || "Thông tin cập nhật không hợp lệ.",
      );
    }

    const { data, error } = await supabase
      .from("notebooks")
      .update(parsed.data)
      .eq("id", id)
      .select(
        "id, title, description, notebook_url, file_path, file_name, category, created_by, created_at, updated_at",
      )
      .maybeSingle();

    if (error) {
      throw new HttpError(503, "Không cập nhật được tài liệu NotebookLM.");
    }
    if (!data) {
      throw new HttpError(404, "Không tìm thấy tài liệu cần cập nhật.");
    }

    revalidatePath("/");
    revalidatePath("/dashboard/notebooks");

    return NextResponse.json(
      { notebook: data as Notebook },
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
      throw new HttpError(400, "Mã tài liệu không hợp lệ.");
    }

    const { data: deleted, error } = await supabase
      .from("notebooks")
      .delete()
      .eq("id", id)
      .select("id, file_path")
      .maybeSingle();

    if (error) {
      throw new HttpError(503, "Không xóa được tài liệu.");
    }
    if (!deleted) {
      throw new HttpError(404, "Tài liệu không tồn tại hoặc đã bị xóa.");
    }

    // Best-effort cleanup of uploaded PDF from Supabase Storage
    if (deleted.file_path && supabase.storage) {
      await supabase.storage
        .from(DOCUMENT_BUCKET)
        .remove([deleted.file_path])
        .catch(() => undefined);
    }

    revalidatePath("/");
    revalidatePath("/dashboard/notebooks");

    return NextResponse.json(
      { ok: true, id },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
