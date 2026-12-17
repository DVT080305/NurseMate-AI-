import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@/lib/http";
import {
  buildVideoStoragePaths,
  formatFileSize,
  parseKeywordsInput,
} from "@/lib/video-storage";

const mocks = vi.hoisted(() => ({
  apiAdmin: vi.fn(),
  selectList: vi.fn(),
  insertSingle: vi.fn(),
  updateMaybeSingle: vi.fn(),
  fetchExisting: vi.fn(),
  deleteRow: vi.fn(),
  storageRemove: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/http", async () => {
  const actual = await vi.importActual<typeof import("@/lib/http")>("@/lib/http");
  return {
    ...actual,
    apiAdmin: mocks.apiAdmin,
  };
});

import { GET, POST } from "@/app/api/admin/videos/route";
import { PATCH, DELETE } from "@/app/api/admin/videos/[id]/route";

const adminUserId = "11111111-1111-4111-8111-111111111111";
const videoId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function makeSupabaseMock() {
  return {
    from: () => ({
      select: () => ({
        order: () => ({
          limit: mocks.selectList,
        }),
        eq: () => ({
          maybeSingle: mocks.fetchExisting,
        }),
      }),
      insert: () => ({
        select: () => ({
          single: mocks.insertSingle,
        }),
      }),
      update: () => ({
        eq: () => ({
          select: () => ({
            maybeSingle: mocks.updateMaybeSingle,
          }),
        }),
      }),
      delete: () => ({
        eq: mocks.deleteRow,
      }),
    }),
    storage: {
      from: (bucket: string) => ({
        remove: (paths: string[]) => mocks.storageRemove(bucket, paths),
      }),
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.apiAdmin.mockResolvedValue({
    user: { id: adminUserId },
    supabase: makeSupabaseMock(),
  });
  mocks.selectList.mockResolvedValue({ data: [], error: null });
  mocks.insertSingle.mockResolvedValue({
    data: {
      id: videoId,
      title: "Vệ sinh tay WHO",
      description: "5 thời điểm",
      keywords: ["WHO"],
      storage_path: "2026/a.mp4",
      thumbnail_path: "2026/a.jpg",
      created_by: adminUserId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    error: null,
  });
  mocks.updateMaybeSingle.mockResolvedValue({
    data: { id: videoId, title: "Tiêu đề mới" },
    error: null,
  });
  mocks.fetchExisting.mockResolvedValue({
    data: {
      id: videoId,
      storage_path: "2026/a.mp4",
      thumbnail_path: "2026/a.jpg",
    },
    error: null,
  });
  mocks.deleteRow.mockResolvedValue({ error: null });
  mocks.storageRemove.mockResolvedValue({ error: null });
});

afterEach(() => vi.restoreAllMocks());

describe("API quản trị video (/api/admin/videos)", () => {
  it("chặn truy cập khi không phải ADMIN (403)", async () => {
    mocks.apiAdmin.mockRejectedValue(
      new HttpError(403, "Bạn không có quyền truy cập khu vực quản trị."),
    );
    const res = await GET(new Request("http://localhost:3000/api/admin/videos"));
    expect(res.status).toBe(403);
  });

  it("ADMIN tạo video mới hợp lệ và trả về 201", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Vệ sinh tay WHO",
          description: "5 thời điểm",
          keywords: ["WHO"],
          storage_path: "2026/a.mp4",
          thumbnail_path: "2026/a.jpg",
        }),
      }),
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.video.id).toBe(videoId);
  });

  it("từ chối đường dẫn lưu trữ không an toàn (path traversal)", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Video lỗi",
          storage_path: "../evil.mp4",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("ADMIN cập nhật thông tin video thành công", async () => {
    const res = await PATCH(
      new Request(`http://localhost:3000/api/admin/videos/${videoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Tiêu đề mới" }),
      }),
      { params: Promise.resolve({ id: videoId }) },
    );
    expect(res.status).toBe(200);
    expect((await res.json()).video.title).toBe("Tiêu đề mới");
  });

  it("ADMIN xóa video đồng thời dọn dẹp cả file MP4 và thumbnail trong Storage", async () => {
    const res = await DELETE(
      new Request(`http://localhost:3000/api/admin/videos/${videoId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: videoId }) },
    );
    expect(res.status).toBe(200);
    expect(mocks.storageRemove).toHaveBeenCalledWith("learning-videos", [
      "2026/a.mp4",
    ]);
    expect(mocks.storageRemove).toHaveBeenCalledWith("video-thumbnails", [
      "2026/a.jpg",
    ]);
  });
});

describe("Tiện ích xử lý từ khóa và đường dẫn video", () => {
  it("chuẩn hóa, loại trùng và giới hạn 20 từ khóa", () => {
    expect(parseKeywordsInput("WHO, vô khuẩn, who;  sinh tồn \n")).toEqual([
      "WHO",
      "vô khuẩn",
      "sinh tồn",
    ]);
  });

  it("tạo đường dẫn lưu trữ an toàn và định dạng dung lượng", () => {
    const paths = buildVideoStoragePaths();
    expect(paths.videoPath).toMatch(/^\d{4}\/[0-9a-f-]+\.mp4$/);
    expect(paths.thumbnailPath).toMatch(/^\d{4}\/[0-9a-f-]+\.jpg$/);
    expect(formatFileSize(10 * 1024 * 1024)).toBe("10.0 MB");
  });
});
