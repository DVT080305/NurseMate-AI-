import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import {
  videoCreateSchema,
  videoUpdateSchema,
  videoUploadMetaSchema,
  thumbnailUploadMetaSchema,
} from "@/lib/validation";
import { MAX_THUMBNAIL_BYTES, MAX_VIDEO_BYTES } from "@/types";

const adminId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";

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
    create table auth.users(
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb
    );
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create schema storage;
    create table storage.buckets (
      id text primary key,
      name text not null,
      public boolean not null default false,
      file_size_limit bigint,
      allowed_mime_types text[]
    );
    create table storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text not null references storage.buckets(id),
      name text not null
    );
    alter table storage.objects enable row level security;
    grant usage on schema auth, public, storage to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated;
    grant select on storage.objects to anon, authenticated;
    grant insert, update, delete on storage.objects to authenticated;
    grant all on storage.buckets, storage.objects to service_role;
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
      "supabase/migrations/202612170002_learning_videos.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/202612170003_message_recommended_video.sql",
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

describe("Migration bảng videos, Storage Buckets và RLS", () => {
  it("tạo đúng 2 bucket learning-videos (40 MB MP4) và video-thumbnails", async () => {
    const res = await db.query<{
      id: string;
      public: boolean;
      file_size_limit: number;
      allowed_mime_types: string[];
    }>(
      "select id, public, file_size_limit::int as file_size_limit, allowed_mime_types from storage.buckets order by id",
    );
    expect(res.rows).toEqual([
      {
        id: "learning-videos",
        public: true,
        file_size_limit: 41943040,
        allowed_mime_types: ["video/mp4"],
      },
      {
        id: "video-thumbnails",
        public: true,
        file_size_limit: 5242880,
        allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
      },
    ]);
  });

  it("có index phục vụ truy vấn video mới nhất", async () => {
    const res = await db.query<{ indexname: string }>(
      "select indexname from pg_indexes where schemaname = 'public' and tablename = 'videos'",
    );
    const names = res.rows.map((r) => r.indexname);
    expect(names).toContain("videos_created_at_idx");
  });

  it("chỉ ADMIN được thêm, sửa, xóa bản ghi trong public.videos", async () => {
    // USER cannot insert
    await expect(
      asRole(
        "authenticated",
        userId,
        `insert into public.videos(title, description, keywords, storage_path, created_by)
         values ('Trái phép', '', array['test'], 'unauth.mp4', $1)`,
        [userId],
      ),
    ).rejects.toThrow();

    // ADMIN can insert
    const inserted = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      `insert into public.videos(title, description, keywords, storage_path, thumbnail_path, created_by)
       values ('Vệ sinh tay WHO', 'Hướng dẫn 5 thời điểm', array['vệ sinh tay','WHO'], 'who-hand.mp4', 'who-hand.webp', $1)
       returning id`,
      [adminId],
    );
    const videoId = inserted.rows[0].id;
    expect(videoId).toBeTruthy();

    // anon and USER can publicly read
    expect(
      (await asRole("anon", null, "select id, title from public.videos")).rows,
    ).toHaveLength(1);
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "select id, title from public.videos",
        )
      ).rows,
    ).toHaveLength(1);

    // USER cannot update or delete
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "update public.videos set title = 'Bị sửa' where id = $1 returning id",
          [videoId],
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "delete from public.videos where id = $1 returning id",
          [videoId],
        )
      ).rows,
    ).toHaveLength(0);

    // ADMIN can update and delete
    const updated = await asRole<{ title: string }>(
      "authenticated",
      adminId,
      "update public.videos set title = '5 thời điểm vệ sinh tay WHO' where id = $1 returning title",
      [videoId],
    );
    expect(updated.rows[0].title).toBe("5 thời điểm vệ sinh tay WHO");

    const deleted = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      "delete from public.videos where id = $1 returning id",
      [videoId],
    );
    expect(deleted.rows).toHaveLength(1);
  });

  it("chỉ ADMIN được upload/cập nhật/xóa trong Storage và mọi người đọc công khai", async () => {
    // USER cannot upload
    await expect(
      asRole(
        "authenticated",
        userId,
        "insert into storage.objects(bucket_id, name) values ('learning-videos', 'bad.mp4')",
      ),
    ).rejects.toThrow();

    // ADMIN can upload to both buckets
    await asRole(
      "authenticated",
      adminId,
      "insert into storage.objects(bucket_id, name) values ('learning-videos', 'lesson1.mp4'), ('video-thumbnails', 'lesson1.webp')",
    );

    // anon and USER can read both buckets
    expect(
      (await asRole("anon", null, "select name from storage.objects")).rows,
    ).toHaveLength(2);
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "select name from storage.objects",
        )
      ).rows,
    ).toHaveLength(2);

    // USER cannot delete from storage
    expect(
      (
        await asRole(
          "authenticated",
          userId,
          "delete from storage.objects where name = 'lesson1.mp4' returning name",
        )
      ).rows,
    ).toHaveLength(0);

    // ADMIN can delete from storage
    expect(
      (
        await asRole(
          "authenticated",
          adminId,
          "delete from storage.objects where name = 'lesson1.mp4' returning name",
        )
      ).rows,
    ).toHaveLength(1);
  });

  it("lưu recommended_video_id vào tin nhắn AI qua complete_chat_request", async () => {
    const convId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    const reqId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const inserted = await asRole<{ id: string }>(
      "authenticated",
      adminId,
      `insert into public.videos(title, description, keywords, storage_path, created_by)
       values ('Kỹ thuật đo huyết áp', 'Mô tả', array['huyết áp'], 'bp.mp4', $1)
       returning id`,
      [adminId],
    );
    const vid = inserted.rows[0].id;
    await db.query(
      "insert into public.conversations(id, user_id, title, category) values ($1, $2, 'Học tập', 'procedures')",
      [convId, userId],
    );
    await db.query(
      "select public.reserve_chat_request($1, $2, $3, 'Cách đo huyết áp?')",
      [userId, convId, reqId],
    );
    await db.query(
      "select public.complete_chat_request($1, $2, 'Hướng dẫn đo huyết áp.', $3)",
      [userId, reqId, vid],
    );
    const msgs = await asRole<{
      role: string;
      recommended_video_id: string | null;
    }>(
      "authenticated",
      userId,
      "select role, recommended_video_id from public.messages where conversation_id = $1 order by created_at",
      [convId],
    );
    expect(msgs.rows).toHaveLength(2);
    expect(msgs.rows[0].recommended_video_id).toBeNull();
    expect(msgs.rows[1].recommended_video_id).toBe(vid);
  });
});

describe("Zod schemas cho video và tệp tải lên", () => {
  it("chấp nhận dữ liệu video hợp lệ và chặn path traversal", () => {
    const valid = videoCreateSchema.safeParse({
      title: "Kỹ thuật đo dấu hiệu sinh tồn",
      description: "Hướng dẫn từng bước cho sinh viên điều dưỡng.",
      keywords: ["sinh tồn", "huyết áp"],
      storage_path: "2026/vital-signs.mp4",
      thumbnail_path: "2026/vital-signs.webp",
    });
    expect(valid.success).toBe(true);

    const traversal = videoCreateSchema.safeParse({
      title: "Path xấu",
      storage_path: "../secret.mp4",
    });
    expect(traversal.success).toBe(false);
  });

  it("yêu cầu ít nhất một trường khi cập nhật video", () => {
    expect(videoUpdateSchema.safeParse({}).success).toBe(false);
    expect(videoUpdateSchema.safeParse({ title: "Tiêu đề mới" }).success).toBe(
      true,
    );
  });

  it("kiểm tra đúng giới hạn 40 MB MP4 và 5 MB thumbnail", () => {
    expect(
      videoUploadMetaSchema.safeParse({
        mimeType: "video/mp4",
        sizeBytes: MAX_VIDEO_BYTES,
      }).success,
    ).toBe(true);
    expect(
      videoUploadMetaSchema.safeParse({
        mimeType: "video/mp4",
        sizeBytes: MAX_VIDEO_BYTES + 1,
      }).success,
    ).toBe(false);
    expect(
      videoUploadMetaSchema.safeParse({
        mimeType: "video/webm",
        sizeBytes: 1024,
      }).success,
    ).toBe(false);

    expect(
      thumbnailUploadMetaSchema.safeParse({
        mimeType: "image/webp",
        sizeBytes: MAX_THUMBNAIL_BYTES,
      }).success,
    ).toBe(true);
    expect(
      thumbnailUploadMetaSchema.safeParse({
        mimeType: "image/gif",
        sizeBytes: 1024,
      }).success,
    ).toBe(false);
  });
});
