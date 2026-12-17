import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createStreamDeltaExtractor,
  extractStreamingPreview,
} from "@/lib/ai/stream-json";

const mocks = vi.hoisted(() => ({
  apiUser: vi.fn(),
  createWriter: vi.fn(),
  generateStructuredStream: vi.fn(),
}));

vi.mock("@/lib/http", async (original) => ({
  ...(await original<typeof import("@/lib/http")>()),
  apiUser: mocks.apiUser,
}));
vi.mock("@/lib/supabase/writer", () => ({ createWriter: mocks.createWriter }));
vi.mock("@/lib/ai/gemini", async (original) => ({
  ...(await original<typeof import("@/lib/ai/gemini")>()),
  generateStructuredAnswerStream: mocks.generateStructuredStream,
}));

import { POST } from "@/app/api/chat/route";

describe("Incremental JSON stream extractor", () => {
  it("never exposes raw JSON keys, braces, or incomplete escape sequences", () => {
    const extractor = createStreamDeltaExtractor();
    const chunks = [
      '{"kind":"ans',
      'wer","content":"Xin chào\\',
      'nDòng 2 \\"quan trọng\\" \\u004',
      '1","sections":[],"videoId":"11111111-1111-4111-8111-111111111111"}',
    ];
    let combined = "";
    for (const c of chunks) {
      const delta = extractor.push(c);
      expect(delta).not.toContain('{"kind"');
      expect(delta).not.toContain("videoId");
      expect(delta).not.toContain("\\u004");
      combined += delta;
    }
    expect(combined).toBe('Xin chào\nDòng 2 "quan trọng" A');
  });

  it("progressively formats roadmap sections with headings", () => {
    const partial =
      '{"kind":"roadmap","content":"","sections":["Bước làm ngay","Lộ trình 6 tháng';
    const preview = extractStreamingPreview(partial);
    expect(preview).toContain(
      "## 1. Những việc cần thiết phải làm ngay tức thì để đạt được định hướng đó.",
    );
    expect(preview).toContain("Bước làm ngay");
    expect(preview).toContain("## 2. Lộ trình các việc cần làm.");
    expect(preview).toContain("Lộ trình 6 tháng");
    expect(preview).not.toContain('"sections"');
  });
});

describe("POST /api/chat SSE streaming", () => {
  const userId = crypto.randomUUID();
  const conversationId = crypto.randomUUID();
  const validVideoId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const sampleVideo = {
    id: validVideoId,
    title: "Kỹ thuật rửa tay thường quy",
    description: "Quy trình 6 bước",
    keywords: ["rửa tay"],
    storage_path: "2026/hand.mp4",
    thumbnail_path: "2026/hand.jpg",
  };

  let rpc: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("GEMINI_API_KEY", "test-only");
    vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");

    const from = vi.fn((table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        maybeSingle: async () => ({
          data:
            table === "conversations"
              ? { id: conversationId, user_id: userId, category: "procedures" }
              : { id: userId, career_goal: "", education_level: "" },
          error: null,
        }),
        limit: async () =>
          table === "videos"
            ? { data: [sampleVideo], error: null }
            : { data: [], error: null },
      };
      return query;
    });
    mocks.apiUser.mockResolvedValue({ user: { id: userId }, supabase: { from } });
    rpc = vi.fn(async (name: string) => ({
      data:
        name === "reserve_chat_request"
          ? { state: "reserved" }
          : [
              { id: "m1", role: "user", content: "Hỏi quy trình rửa tay" },
              { id: "m2", role: "assistant", content: "Bước 1: Làm ướt tay." },
            ],
      error: null,
    }));
    mocks.createWriter.mockReturnValue({ rpc });
  });

  function streamRequest() {
    return new Request("http://localhost:3000/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        conversationId,
        requestId: crypto.randomUUID(),
        content: "Hỏi quy trình rửa tay",
      }),
    });
  }

  it("streams delta events and emits done with verified recommended_video", async () => {
    mocks.generateStructuredStream.mockImplementation(
      async (
        _cat: unknown,
        _hist: unknown,
        _content: unknown,
        _profile: unknown,
        _videos: unknown,
        onDelta?: (d: string) => void,
      ) => {
        onDelta?.("Bước 1: ");
        onDelta?.("Làm ướt tay.");
        return { text: "Bước 1: Làm ướt tay.", videoId: validVideoId };
      },
    );

    const res = await POST(streamRequest());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");

    const text = await res.text();
    expect(text).toContain("event: delta");
    expect(text).toContain("Bước 1: ");
    expect(text).toContain("event: done");
    expect(text).toContain(validVideoId);
    expect(rpc).toHaveBeenCalledWith(
      "complete_chat_request",
      expect.objectContaining({ p_recommended_video_id: validVideoId }),
    );
  });

  it("emits error event and calls fail_chat_request on stream failure", async () => {
    mocks.generateStructuredStream.mockRejectedValue({
      status: 504,
      name: "TimeoutError",
      message: "timed out",
    });

    const res = await POST(streamRequest());
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("event: error");
    expect(text).toContain("504");
    expect(rpc).toHaveBeenCalledWith("fail_chat_request", expect.anything());
  });
});
