import { beforeEach, describe, expect, it, vi } from "vitest";
import { accountNameSchema, changePasswordSchema } from "@/lib/validation";

const mockApiUser = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockCreateSupabaseClient = vi.fn(() => ({
  auth: {
    signInWithPassword: mockSignInWithPassword,
  },
}));

vi.mock("@/lib/http", async () => {
  const actual = await vi.importActual<typeof import("@/lib/http")>(
    "@/lib/http",
  );
  return {
    ...actual,
    apiUser: (...args: unknown[]) => mockApiUser(...args),
  };
});

vi.mock("@/lib/env", () => ({
  publicEnv: () => ({
    url: "https://example.supabase.co",
    key: "sb_publishable_test_key",
  }),
  isSupabaseConfigured: () => true,
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => mockCreateSupabaseClient(),
}));

import { PATCH as patchAccountProfile } from "@/app/api/account/profile/route";
import { POST as postAccountPassword } from "@/app/api/account/password/route";
import { HttpError } from "@/lib/http";

function jsonRequest(url: string, method: string, body: unknown) {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Account validation schemas", () => {
  it("accepts valid full_name and rejects extra fields like role/email", () => {
    expect(accountNameSchema.safeParse({ full_name: "Nguyễn Minh Anh" }).success).toBe(true);
    expect(accountNameSchema.safeParse({ full_name: "A" }).success).toBe(false);
    expect(
      accountNameSchema.safeParse({ full_name: "Minh Anh", role: "ADMIN" }).success,
    ).toBe(false);
    expect(
      accountNameSchema.safeParse({
        full_name: "Minh Anh",
        email: "hack@example.com",
      }).success,
    ).toBe(false);
  });

  it("validates changePasswordSchema rules", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "oldPassword123",
        newPassword: "newPassword456",
        confirmPassword: "newPassword456",
      }).success,
    ).toBe(true);

    // Mismatch confirm
    const mismatch = changePasswordSchema.safeParse({
      currentPassword: "oldPassword123",
      newPassword: "newPassword456",
      confirmPassword: "otherPassword789",
    });
    expect(mismatch.success).toBe(false);

    // Same as current
    const same = changePasswordSchema.safeParse({
      currentPassword: "samePassword123",
      newPassword: "samePassword123",
      confirmPassword: "samePassword123",
    });
    expect(same.success).toBe(false);

    // Too short
    const short = changePasswordSchema.safeParse({
      currentPassword: "oldPassword123",
      newPassword: "short",
      confirmPassword: "short",
    });
    expect(short.success).toBe(false);
  });
});

describe("PATCH /api/account/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockApiUser.mockRejectedValue(
      new HttpError(401, "Phiên đăng nhập đã hết hạn."),
    );
    const res = await patchAccountProfile(
      jsonRequest("http://localhost:3000/api/account/profile", "PATCH", {
        full_name: "Nguyễn An",
      }),
    );
    expect(res.status).toBe(401);
  });

  it("rejects attempt to modify role or email", async () => {
    mockApiUser.mockResolvedValue({
      user: { id: "user-1", email: "user@example.com" },
      supabase: {},
    });
    const res = await patchAccountProfile(
      jsonRequest("http://localhost:3000/api/account/profile", "PATCH", {
        full_name: "Nguyễn An",
        role: "ADMIN",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("updates only own profile full_name and syncs auth metadata", async () => {
    const eqMock = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: {
            id: "user-1",
            full_name: "Trần Bảo Ngọc",
            email: "ngoc@example.com",
            role: "USER",
            created_at: "2026-12-01T00:00:00Z",
          },
          error: null,
        }),
      }),
    });
    const updateUserMock = vi.fn().mockResolvedValue({ error: null });
    mockApiUser.mockResolvedValue({
      user: { id: "user-1", email: "ngoc@example.com" },
      supabase: {
        from: vi.fn().mockReturnValue({
          update: vi.fn().mockReturnValue({ eq: eqMock }),
        }),
        auth: { updateUser: updateUserMock },
      },
    });

    const res = await patchAccountProfile(
      jsonRequest("http://localhost:3000/api/account/profile", "PATCH", {
        full_name: "  Trần Bảo Ngọc  ",
      }),
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.profile.full_name).toBe("Trần Bảo Ngọc");
    expect(eqMock).toHaveBeenCalledWith("id", "user-1");
    expect(updateUserMock).toHaveBeenCalledWith({
      data: { full_name: "Trần Bảo Ngọc" },
    });
  });
});

describe("POST /api/account/password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockApiUser.mockRejectedValue(
      new HttpError(401, "Phiên đăng nhập đã hết hạn."),
    );
    const res = await postAccountPassword(
      jsonRequest("http://localhost:3000/api/account/password", "POST", {
        currentPassword: "oldPassword123",
        newPassword: "newPassword456",
        confirmPassword: "newPassword456",
      }),
    );
    expect(res.status).toBe(401);
  });

  it("returns 400 when current password verification fails", async () => {
    const updateUserMock = vi.fn();
    mockApiUser.mockResolvedValue({
      user: { id: "user-1", email: "user@example.com" },
      supabase: { auth: { updateUser: updateUserMock } },
    });
    mockSignInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: { message: "Invalid login credentials" },
    });

    const res = await postAccountPassword(
      jsonRequest("http://localhost:3000/api/account/password", "POST", {
        currentPassword: "wrongPassword",
        newPassword: "newPassword456",
        confirmPassword: "newPassword456",
      }),
    );
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error).toContain("Mật khẩu hiện tại không chính xác");
    expect(updateUserMock).not.toHaveBeenCalled();
  });

  it("verifies current password and updates password successfully", async () => {
    const updateUserMock = vi.fn().mockResolvedValue({ error: null });
    mockApiUser.mockResolvedValue({
      user: { id: "admin-1", email: "admin@example.com" },
      supabase: { auth: { updateUser: updateUserMock } },
    });
    mockSignInWithPassword.mockResolvedValue({
      data: { session: {}, user: { id: "admin-1" } },
      error: null,
    });

    const res = await postAccountPassword(
      jsonRequest("http://localhost:3000/api/account/password", "POST", {
        currentPassword: "oldPassword123",
        newPassword: "newStrongPassword456",
        confirmPassword: "newStrongPassword456",
      }),
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: "admin@example.com",
      password: "oldPassword123",
    });
    expect(updateUserMock).toHaveBeenCalledWith({
      password: "newStrongPassword456",
    });
  });
});
