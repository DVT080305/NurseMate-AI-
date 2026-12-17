import { NextResponse } from "next/server";
import { apiAdmin, apiError, HttpError } from "@/lib/http";
import type { AdminUser } from "@/types";

export async function GET(request: Request) {
  try {
    const { supabase } = await apiAdmin(request);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      throw new HttpError(
        503,
        "Không tải được danh sách người dùng. Vui lòng kiểm tra migration và RLS.",
      );
    }

    return NextResponse.json(
      { users: (data ?? []) as AdminUser[] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
