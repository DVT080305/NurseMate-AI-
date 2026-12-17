import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { apiAdmin, apiError, HttpError, readJson } from "@/lib/http";
import { videoCreateSchema } from "@/lib/validation";
import type { Video } from "@/types";

export async function GET(request: Request) {
  try {
    const { supabase } = await apiAdmin(request);
    const { data, error } = await supabase
      .from("videos")
      .select(
        "id, title, description, keywords, storage_path, thumbnail_path, created_by, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      throw new HttpError(
        503,
        "Không tải được danh sách video. Hãy kiểm tra migration bảng videos.",
      );
    }

    return NextResponse.json(
      { videos: (data ?? []) as Video[] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, user } = await apiAdmin(request);
    const parsed = videoCreateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new HttpError(
        400,
        parsed.error.issues[0]?.message || "Thông tin video không hợp lệ.",
      );
    }

    const { data, error } = await supabase
      .from("videos")
      .insert({
        title: parsed.data.title,
        description: parsed.data.description,
        keywords: parsed.data.keywords,
        storage_path: parsed.data.storage_path,
        thumbnail_path: parsed.data.thumbnail_path ?? null,
        created_by: user.id,
      })
      .select(
        "id, title, description, keywords, storage_path, thumbnail_path, created_by, created_at, updated_at",
      )
      .single();

    if (error) {
      throw new HttpError(
        503,
        "Không lưu được thông tin video vào cơ sở dữ liệu.",
      );
    }

    revalidatePath("/");

    return NextResponse.json(
      { video: data as Video },
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
