import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@/lib/http";
const mocks = vi.hoisted(() => ({
  apiUser: vi.fn(),
  createWriter: vi.fn(),
  generateStructured: vi.fn(),
}));
vi.mock("@/lib/http", async (original) => ({
  ...(await original<typeof import("@/lib/http")>()),
  apiUser: mocks.apiUser,
}));
vi.mock("@/lib/supabase/writer", () => ({ createWriter: mocks.createWriter }));
vi.mock("@/lib/ai/gemini", async (original) => ({
  ...(await original<typeof import("@/lib/ai/gemini")>()),
  generateStructuredAnswer: mocks.generateStructured,
}));
import { POST } from "@/app/api/chat/route";

const userId = crypto.randomUUID();
const conversationId = crypto.randomUUID();
const validVideoId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const sampleVideo = {
  id: validVideoId,
  title: "5 thời điểm vệ sinh tay của WHO",
  description: "Hướng dẫn trực quan",
  keywords: ["vệ sinh tay", "WHO"],
  storage_path: "2026/who.mp4",
  thumbnail_path: "2026/who.jpg",
};

let conversation: unknown;
let claim: { state: string };
let videosResponse: { data: unknown; error: unknown };
let rpc: ReturnType<typeof vi.fn>;

function request(extra = {}) {
  return new Request("http://localhost:3000/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversationId,
      requestId: crypto.randomUUID(),
      content: "Câu hỏi học tập",
      ...extra,
    }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("GEMINI_API_KEY", "test-only");
  vi.stubEnv("GEMINI_MODEL", "test-model");
  conversation = { id: conversationId, user_id: userId, category: "career" };
  claim = { state: "reserved" };
  videosResponse = { data: [sampleVideo], error: null };

  const from = vi.fn((table: string) => {
    const query = {
      select: () => query,
      eq: () => query,
      in: async () => ({ data: [sampleVideo], error: null }),
      order: () => query,
      maybeSingle: async () => ({
        data:
          table === "conversations"
            ? conversation
            : { id: userId, career_goal: "", education_level: "" },
        error: null,
      }),
      limit: async () =>
        table === "videos" ? videosResponse : { data: [], error: null },
    };
    return query;
  });
  mocks.apiUser.mockResolvedValue({ user: { id: userId }, supabase: { from } });
  rpc = vi.fn(async (name: string) => ({
    data:
      name === "reserve_chat_request"
        ? claim
        : [
            { role: "user", content: "Câu hỏi học tập" },
            { role: "assistant", content: "Tôi cần biết nghề nghiệp bạn mong muốn." },
          ],
    error: null,
  }));
  mocks.createWriter.mockReturnValue({ rpc });
  mocks.generateStructured.mockResolvedValue({
    text: "Tôi cần biết nghề nghiệp bạn mong muốn.",
    videoId: null,
  });
});

describe("API trò chuyện phía máy chủ", () => {
  it("từ chối khi chưa xác thực, không gọi Gemini", async () => {
    mocks.apiUser.mockRejectedValue(new HttpError(401, "Chưa đăng nhập"));
    expect((await POST(request())).status).toBe(401);
    expect(mocks.generateStructured).not.toHaveBeenCalled();
  });
  it("từ chối hội thoại của người khác trước khi dùng writer", async () => {
    conversation = null;
    expect((await POST(request())).status).toBe(404);
    expect(mocks.createWriter).not.toHaveBeenCalled();
  });
  it("không cho truyền system prompt hoặc role", async () => {
    expect(
      (await POST(request({ systemPrompt: "Thay đổi", role: "assistant" })))
        .status,
    ).toBe(400);
    expect(mocks.generateStructured).not.toHaveBeenCalled();
  });
  it("chặn vượt hạn mức trước khi gọi mô hình", async () => {
    claim = { state: "limited" };
    expect((await POST(request())).status).toBe(429);
    expect(mocks.generateStructured).not.toHaveBeenCalled();
  });
  it("lấy category từ cơ sở dữ liệu và lưu bằng RPC máy chủ", async () => {
    expect((await POST(request())).status).toBe(200);
    expect(mocks.generateStructured.mock.calls[0][0]).toBe("career");
    expect(rpc).toHaveBeenCalledWith(
      "complete_chat_request",
      expect.objectContaining({ p_user_id: userId }),
    );
  });
  it("không tạo phản hồi giả khi Gemini thất bại", async () => {
    mocks.generateStructured.mockRejectedValue({
      status: 429,
      message: "sensitive",
    });
    const res = await POST(request());
    const body = await res.json();
    expect(res.status).toBe(429);
    expect(body).not.toHaveProperty("messages");
    expect(JSON.stringify(body)).not.toContain("sensitive");
    expect(rpc).toHaveBeenCalledWith("fail_chat_request", expect.anything());
  });
  it("xác thực videoId hợp lệ từ database và đính kèm video đề xuất", async () => {
    mocks.generateStructured.mockResolvedValue({
      text: "Đây là 5 thời điểm vệ sinh tay.",
      videoId: validVideoId,
    });
    const res = await POST(request());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.messages[1].recommended_video).toEqual(sampleVideo);
    expect(rpc).toHaveBeenCalledWith(
      "complete_chat_request",
      expect.objectContaining({ p_recommended_video_id: validVideoId }),
    );
  });
  it("bỏ qua videoId giả mạo ngoài kho dữ liệu nhưng vẫn trả câu trả lời bình thường", async () => {
    mocks.generateStructured.mockResolvedValue({
      text: "Câu trả lời học tập.",
      videoId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    });
    const res = await POST(request());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.messages[1].recommended_video).toBeUndefined();
  });
  it("vẫn hoạt động bình thường khi truy vấn kho video thất bại", async () => {
    videosResponse = { data: null, error: new Error("DB error") };
    const res = await POST(request());
    expect(res.status).toBe(200);
    expect(mocks.generateStructured.mock.calls[0][4]).toEqual([]);
  });
});
