import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { apiUser, apiError, HttpError, readJson } from "@/lib/http";
import { publicEnv } from "@/lib/env";
import { changePasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await apiUser(request);
    const input = changePasswordSchema.safeParse(await readJson(request));
    if (!input.success) {
      throw new HttpError(
        400,
        input.error.issues[0]?.message ?? "Thông tin mật khẩu không hợp lệ.",
      );
    }

    if (!user.email) {
      throw new HttpError(
        400,
        "Tài khoản hiện tại không có email để xác thực mật khẩu.",
      );
    }

    const { currentPassword, newPassword } = input.data;

    // Verify current password using an isolated stateless Supabase client
    // so we never mutate or drop the user's active session cookies on failure.
    const { url, key } = publicEnv();
    const verifyClient = createSupabaseClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { error: verifyError } = await verifyClient.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (verifyError) {
      throw new HttpError(400, "Mật khẩu hiện tại không chính xác.");
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      const msg = updateError.message?.toLowerCase() ?? "";
      if (msg.includes("same") || msg.includes("different")) {
        throw new HttpError(400, "Mật khẩu mới phải khác mật khẩu hiện tại.");
      }
      if (msg.includes("weak") || msg.includes("short")) {
        throw new HttpError(
          400,
          "Mật khẩu mới chưa đủ mạnh. Vui lòng chọn mật khẩu khác.",
        );
      }
      throw new HttpError(
        503,
        "Không thể cập nhật mật khẩu lúc này. Vui lòng thử lại.",
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch (error) {
    return apiError(error);
  }
}
