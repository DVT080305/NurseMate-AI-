import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  configured: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  isSupabaseConfigured: mocks.configured,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: mocks.getUser,
    },
  }),
}));

import { getOptionalUser } from "@/lib/auth";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.configured.mockReturnValue(true);
});

afterEach(() => vi.restoreAllMocks());

describe("Kiểm tra trạng thái đăng nhập SSR trên trang chủ", () => {
  it("trả về null khi chưa cấu hình Supabase", async () => {
    mocks.configured.mockReturnValue(false);
    expect(await getOptionalUser()).toBeNull();
    expect(mocks.getUser).not.toHaveBeenCalled();
  });

  it("trả về null khi khách chưa đăng nhập", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });
    expect(await getOptionalUser()).toBeNull();
  });

  it("trả về user khi người dùng đã đăng nhập hợp lệ", async () => {
    const user = { id: "11111111-1111-4111-8111-111111111111", email: "sv@example.com" };
    mocks.getUser.mockResolvedValue({
      data: { user },
      error: null,
    });
    expect(await getOptionalUser()).toEqual(user);
  });

  it("trả về null an toàn nếu getUser gặp lỗi mạng thay vì crash trang chủ", async () => {
    mocks.getUser.mockRejectedValue(new Error("network_error"));
    expect(await getOptionalUser()).toBeNull();
  });
});
