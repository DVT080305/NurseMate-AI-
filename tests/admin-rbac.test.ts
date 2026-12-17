import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

const adminId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";
const attackerId = "33333333-3333-4333-8333-333333333333";

let db: PGlite;

async function asUser<T>(id: string, sql: string, args: unknown[] = []) {
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  try {
    return await db.query<T>(sql, args);
  } finally {
    await db.exec("reset role");
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb
    );
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    grant execute on function auth.uid() to authenticated;
  `);

  await db.exec(
    readFileSync("supabase/migrations/202611270001_nursemate.sql", "utf8"),
  );
  await db.exec(
    readFileSync("supabase/migrations/202612170001_user_roles_admin.sql", "utf8"),
  );

  // Register 3 users; attacker attempts to pass role: 'ADMIN' in signup metadata
  await db.query(
    `insert into auth.users(id, email, raw_user_meta_data) values
      ($1, 'admin@nursemate.ai', $4),
      ($2, 'student@nursemate.ai', $5),
      ($3, 'attacker@nursemate.ai', $6)`,
    [
      adminId,
      userId,
      attackerId,
      JSON.stringify({ full_name: "Quản trị viên" }),
      JSON.stringify({ full_name: "Sinh viên điều dưỡng" }),
      JSON.stringify({ full_name: "Người thử leo thang", role: "ADMIN" }),
    ],
  );

  // Promote adminId manually as superuser/SQL (simulating Supabase Dashboard / SQL Editor)
  await db.query("update public.profiles set role = 'ADMIN' where id = $1", [
    adminId,
  ]);
});

afterAll(async () => {
  await db?.close();
});

describe("Phân quyền USER/ADMIN và RLS", () => {
  it("mặc định tài khoản mới là USER và bỏ qua role giả mạo trong metadata", async () => {
    const res = await db.query<{
      id: string;
      email: string;
      role: string;
    }>("select id, email, role from public.profiles order by email");

    expect(res.rows).toEqual([
      { id: adminId, email: "admin@nursemate.ai", role: "ADMIN" },
      { id: attackerId, email: "attacker@nursemate.ai", role: "USER" },
      { id: userId, email: "student@nursemate.ai", role: "USER" },
    ]);
  });

  it("USER thường chỉ đọc được hồ sơ của chính mình, không đọc được danh sách người dùng", async () => {
    const rows = (
      await asUser<{ id: string }>(
        userId,
        "select id, full_name, email, role from public.profiles",
      )
    ).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(userId);
  });

  it("ADMIN đọc được danh sách toàn bộ người dùng qua RLS", async () => {
    const rows = (
      await asUser<{ id: string; role: string }>(
        adminId,
        "select id, full_name, email, role, created_at from public.profiles",
      )
    ).rows;
    expect(rows).toHaveLength(3);
  });

  it("USER không thể tự nâng quyền lên ADMIN qua UPDATE", async () => {
    await expect(
      asUser(
        attackerId,
        "update public.profiles set role = 'ADMIN' where id = $1",
        [attackerId],
      ),
    ).rejects.toThrow();
  });

  it("USER vẫn cập nhật được họ tên bình thường mà không ảnh hưởng chức năng cũ", async () => {
    const res = await asUser<{ full_name: string; role: string }>(
      userId,
      "update public.profiles set full_name = 'Nguyễn Minh Anh' where id = $1 returning full_name, role",
      [userId],
    );
    expect(res.rows[0]).toEqual({
      full_name: "Nguyễn Minh Anh",
      role: "USER",
    });
  });

  it("đồng bộ email khi auth.users.email thay đổi", async () => {
    await db.query("update auth.users set email = $1 where id = $2", [
      "new-student@nursemate.ai",
      userId,
    ]);
    const res = await db.query<{ email: string }>(
      "select email from public.profiles where id = $1",
      [userId],
    );
    expect(res.rows[0].email).toBe("new-student@nursemate.ai");
  });
});
