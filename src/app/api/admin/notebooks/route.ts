import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { apiAdmin, apiError, HttpError, readJson } from "@/lib/http";
import { notebookCreateSchema } from "@/lib/validation";
import type { Notebook } from "@/types";

export async function GET(request: Request) {
  try {
    const { supabase } = await apiAdmin(request);
    const { data, error } = await supabase
      .from("notebooks")
      .select(
        "id, title, description, notebook_url, file_path, file_name, category, created_by, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      throw new HttpError(
        503,
        "Không tải được danh sách NotebookLM. Hãy kiểm tra migration bảng notebooks.",
      );
    }

    return NextResponse.json(
      { notebooks: (data ?? []) as Notebook[] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, user } = await apiAdmin(request);
    const parsed = notebookCreateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new HttpError(
        400,
        parsed.error.issues[0]?.message || "Thông tin tài liệu không hợp lệ.",
      );
    }

    const { data, error } = await supabase
      .from("notebooks")
      .insert({
        title: parsed.data.title,
        description: parsed.data.description,
        notebook_url: parsed.data.notebook_url ?? null,
        file_path: parsed.data.file_path ?? null,
        file_name: parsed.data.file_name ?? null,
        category: parsed.data.category,
        created_by: user.id,
      })
      .select(
        "id, title, description, notebook_url, file_path, file_name, category, created_by, created_at, updated_at",
      )
      .single();

    if (error) {
      throw new HttpError(
        503,
        "Không lưu được tài liệu NotebookLM vào cơ sở dữ liệu.",
      );
    }

    revalidatePath("/");
    revalidatePath("/dashboard/notebooks");

    return NextResponse.json(
      { notebook: data as Notebook },
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
