import { NextResponse } from "next/server";
import { apiUser, apiError, HttpError, readJson } from "@/lib/http";
import { accountNameSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await apiUser(request);
    const input = accountNameSchema.safeParse(await readJson(request));
    if (!input.success) {
      throw new HttpError(
        400,
        input.error.issues[0]?.message ?? "Họ tên không hợp lệ.",
      );
    }

    const { full_name } = input.data;

    const { data, error } = await supabase
      .from("profiles")
      .update({ full_name })
      .eq("id", user.id)
      .select("id, full_name, email, role, created_at")
      .single();

    if (error || !data) {
      throw new HttpError(503, "Không thể cập nhật họ tên. Vui lòng thử lại.");
    }

    // Best-effort sync with Supabase Auth user metadata so all surfaces match
    await supabase.auth
      .updateUser({ data: { full_name } })
      .catch(() => undefined);

    return NextResponse.json({
      profile: data,
      message: "Đã cập nhật họ tên thành công.",
    });
  } catch (error) {
    return apiError(error);
  }
}
