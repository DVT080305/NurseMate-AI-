import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@/lib/http";
import {
  notebookCreateSchema,
  notebookUpdateSchema,
  notebookUrlSchema,
} from "@/lib/validation";
import { getNotebookCover } from "@/lib/notebook-cover";

const adminId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";
const sampleId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

const apiMocks = vi.hoisted(() => ({
  apiAdmin: vi.fn(),
  selectList: vi.fn(),
  insertSingle: vi.fn(),
  updateMaybeSingle: vi.fn(),
  deleteMaybeSingle: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/http", async () => {
  const actual = await vi.importActual<typeof import("@/lib/http")>("@/lib/http");
  return {
    ...actual,
    apiAdmin: apiMocks.apiAdmin,
  };
});

import { GET, POST } from "@/app/api/admin/notebooks/route";
import { PATCH, DELETE } from "@/app/api/admin/notebooks/[id]/route";

let db: PGlite;

async function asRole<T>(
  role: "anon" | "authenticated",
  uid: string | null,
  sql: string,
  args: unknown[] = [],
) {
  await db.exec(`set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    uid ?? "",
  ]);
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
    create schema storage;
    create table auth.users(
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb
    );
    create table storage.buckets(
      id text primary key,
      name text,
      public boolean,
      file_size_limit bigint,
      allowed_mime_types text[]
    );
    create table storage.objects(
      id uuid primary key default gen_random_uuid(),
      bucket_id text,
      name text
    );
    alter table storage.objects enable row level security;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth, public, storage to anon, authenticated, service_role;
    grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated;
  `);

  await db.exec(
    readFileSync("supabase/migrations/202611270001_nursemate.sql", "utf8"),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/202612170001_user_roles_admin.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/202612170004_notebooks_library.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/202612170005_notebooks_url_constraint.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/202612180001_notebooks_pdf_upload.sql",
      "utf8",
    ),
  );

  await db.query(
    `insert into auth.users(id, email, raw_user_meta_data) values
      ($1, 'admin@nursemate.ai', '{"full_name":"Admin"}'),
      ($2, 'student@nursemate.ai', '{"full_name":"Student"}')`,
    [adminId, userId],
  );
  await db.query("update public.profiles set role = 'ADMIN' where id = $1", [
    adminId,
  ]);
});

afterAll(async () => {
  await db?.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  apiMocks.apiAdmin.mockResolvedValue({
    user: { id: adminId },
    supabase: {
      from: () => ({
        select: () => ({
          order: () => ({
            limit: apiMocks.selectList,
          }),
        }),
        insert: () => ({
          select: () => ({
            single: apiMocks.insertSingle,
          }),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              maybeSingle: apiMocks.updateMaybeSingle,
            }),
          }),
        }),
        delete: () => ({
          eq: () => ({
            select: () => ({
              maybeSingle: apiMocks.deleteMaybeSingle,
            }),
          }),
        }),
      }),
    },
  });
  apiMocks.selectList.mockResolvedValue({ data: [], error: null });
  apiMocks.insertSingle.mockResolvedValue({
    data: {
      id: sampleId,
      title: "Sổ tay kiểm soát nhiễm khuẩn",
      description: "Tài liệu tổng hợp",
      notebook_url: "https://notebooklm.google.com/notebook/abc-123",
      category: "Quy trình điều dưỡng",
      created_by: adminId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    error: null,
  });
  apiMocks.updateMaybeSingle.mockResolvedValue({
    data: { id: sampleId, title: "Tiêu đề đã sửa" },
    error: null,
  });
  apiMocks.deleteMaybeSingle.mockResolvedValue({
    data: { id: sampleId },
    error: null,
  });
});

describe("Migration bảng notebooks và RLS", () => {
  it("chỉ ADMIN được thêm, sửa, xóa và chặn URL ngoài NotebookLM ở DB", async () => {
    // USER cannot insert
    await expect(
      asRole(
        "authenticated",
        userId,
        `insert into public.notebooks(title, notebook_url, category, created_by)
         values ('Trái phép', 'https://notebooklm.google.com/notebook/1', 'Chung', $1)`,
        [userId],
      ),
    ).rejects.toThrow();

    // Non-NotebookLM URL rejected by CHECK constraint even for ADMIN
    await expect(
      asRole(
        "authenticated",
        adminId,
        `insert into public.notebooks(title, notebook_url, category, created_by)
         values ('URL sai', 'https://evil.example/notebook/1', 'Chung', $1)`,
        [adminId],
      ),
    ).rejects.toThrow();

    // ADMIN can insert valid notebook.google.com URL as well
    const insertedGeminiNb = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      `insert into public.notebooks(title, description, notebook_url, category, created_by)
       values ('Sổ tay Gemini Notebook', 'Tài liệu mới', 'https://notebook.google.com/notebook/456', 'Thuật ngữ y khoa', $1)
       returning id`,
      [adminId],
    );
    expect(insertedGeminiNb.rows[0].id).toBeTruthy();
    await asRole(
      "authenticated",
      adminId,
      "delete from public.notebooks where id = $1",
      [insertedGeminiNb.rows[0].id],
    );

    // ADMIN can insert valid NotebookLM URL
    const inserted = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      `insert into public.notebooks(title, description, notebook_url, category, created_by)
       values ('Sổ tay vô khuẩn', 'Tài liệu ôn tập', 'https://notebooklm.google.com/notebook/123', 'Quy trình điều dưỡng', $1)
       returning id`,
      [adminId],
    );
    const id = inserted.rows[0].id;

    // anon and USER can read publicly
    expect(
      (await asRole("anon", null, "select id from public.notebooks")).rows,
    ).toHaveLength(1);
    expect(
      (await asRole("authenticated", userId, "select id from public.notebooks"))
        .rows,
    ).toHaveLength(1);

    // USER cannot update or delete
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "update public.notebooks set title = 'Bị sửa' where id = $1 returning id",
          [id],
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "delete from public.notebooks where id = $1 returning id",
          [id],
        )
      ).rows,
    ).toHaveLength(0);

    // ADMIN can update and delete
    const updated = await asRole<{ title: string }>(
      "authenticated",
      adminId,
      "update public.notebooks set title = 'Sổ tay mới' where id = $1 returning title",
      [id],
    );
    expect(updated.rows[0].title).toBe("Sổ tay mới");

    const deleted = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      "delete from public.notebooks where id = $1 returning id",
      [id],
    );
    expect(deleted.rows).toHaveLength(1);

    // ADMIN can insert a PDF-only document (without notebook_url)
    const pdfInserted = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      `insert into public.notebooks(title, description, file_path, file_name, category, created_by)
       values ('Giáo trình PDF', 'Tài liệu PDF', '2026/doc-1.pdf', 'giao-trinh.pdf', 'Quy trình điều dưỡng', $1)
       returning id`,
      [adminId],
    );
    expect(pdfInserted.rows[0].id).toBeTruthy();

    // Row with neither notebook_url nor file_path is rejected by CHECK constraint
    await expect(
      asRole(
        "authenticated",
        adminId,
        `insert into public.notebooks(title, category, created_by)
         values ('Thiếu nguồn', 'Chung', $1)`,
        [adminId],
      ),
    ).rejects.toThrow();

    // Storage bucket learning-documents exists with 20 MB PDF limit
    const bucket = await db.query<{
      id: string;
      file_size_limit: string;
      allowed_mime_types: string[];
    }>(
      "select id, file_size_limit::text, allowed_mime_types from storage.buckets where id = 'learning-documents'",
    );
    expect(bucket.rows[0].id).toBe("learning-documents");
    expect(bucket.rows[0].file_size_limit).toBe("20971520");
    expect(bucket.rows[0].allowed_mime_types).toEqual(["application/pdf"]);

    await asRole(
      "authenticated",
      adminId,
      "delete from public.notebooks where id = $1",
      [pdfInserted.rows[0].id],
    );
  });
});

describe("Validation URL NotebookLM và chọn ảnh bìa tự động", () => {
  it("chỉ chấp nhận https://notebooklm.google.com và https://notebook.google.com", () => {
    expect(
      notebookUrlSchema.safeParse(
        "https://notebooklm.google.com/notebook/12345",
      ).success,
    ).toBe(true);
    expect(
      notebookUrlSchema.safeParse(
        "https://notebook.google.com/notebook/12345",
      ).success,
    ).toBe(true);
    expect(
      notebookUrlSchema.safeParse("http://notebooklm.google.com/notebook/12345")
        .success,
    ).toBe(false);
    expect(
      notebookUrlSchema.safeParse("http://notebook.google.com/notebook/12345")
        .success,
    ).toBe(false);
    expect(
      notebookUrlSchema.safeParse("https://fake-notebooklm.google.com/123")
        .success,
    ).toBe(false);
    expect(
      notebookUrlSchema.safeParse("https://notebook.google.com.evil.com/123")
        .success,
    ).toBe(false);
    expect(
      notebookUrlSchema.safeParse("https://example.com/notebook").success,
    ).toBe(false);
    expect(notebookCreateSchema.safeParse({ title: "" }).success).toBe(false);
    expect(
      notebookCreateSchema.safeParse({
        title: "Giáo trình PDF",
        file_path: "2026/sample.pdf",
        file_name: "sample.pdf",
      }).success,
    ).toBe(true);
    expect(
      notebookCreateSchema.safeParse({
        title: "Thiếu cả URL và PDF",
      }).success,
    ).toBe(false);
    expect(notebookUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("tự động chọn ảnh phù hợp chủ đề và fallback ảnh chung", () => {
    expect(getNotebookCover("Quy trình vô khuẩn").src).toBe(
      "/images/module-procedures-3d.jpg",
    );
    expect(getNotebookCover("Thuật ngữ giải phẫu").src).toBe(
      "/images/module-terminology-3d.jpg",
    );
    expect(getNotebookCover("Tình huống cấp cứu").src).toBe(
      "/images/module-scenarios-3d.jpg",
    );
    expect(getNotebookCover("Định hướng nghề nghiệp").src).toBe(
      "/images/module-career-3d.jpg",
    );
    expect(getNotebookCover("Chủ đề tổng quát khác").src).toBe(
      "/images/ai-neural-core.jpg",
    );
  });
});

describe("API quản trị NotebookLM (/api/admin/notebooks)", () => {
  it("chặn truy cập khi không phải ADMIN (403)", async () => {
    apiMocks.apiAdmin.mockRejectedValue(
      new HttpError(403, "Bạn không có quyền truy cập khu vực quản trị."),
    );
    const res = await GET(
      new Request("http://localhost:3000/api/admin/notebooks"),
    );
    expect(res.status).toBe(403);
  });

  it("ADMIN thêm, sửa, xóa tài liệu NotebookLM thành công", async () => {
    const postRes = await POST(
      new Request("http://localhost:3000/api/admin/notebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Sổ tay kiểm soát nhiễm khuẩn",
          description: "Tài liệu tổng hợp",
          notebook_url: "https://notebooklm.google.com/notebook/abc-123",
          category: "Quy trình điều dưỡng",
        }),
      }),
    );
    expect(postRes.status).toBe(201);

    const patchRes = await PATCH(
      new Request(`http://localhost:3000/api/admin/notebooks/${sampleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Tiêu đề đã sửa" }),
      }),
      { params: Promise.resolve({ id: sampleId }) },
    );
    expect(patchRes.status).toBe(200);

    const delRes = await DELETE(
      new Request(`http://localhost:3000/api/admin/notebooks/${sampleId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: sampleId }) },
    );
    expect(delRes.status).toBe(200);
  });
});
