import { NextResponse } from "next/server";
import { apiUser, apiError, HttpError, readJson } from "@/lib/http";
import { chatSchema, uuidSchema } from "@/lib/validation";
import { createWriter } from "@/lib/supabase/writer";
import {
  generateStructuredAnswer,
  generateStructuredAnswerStream,
  geminiError,
} from "@/lib/ai/gemini";
import { hydrateRecommendedVideos } from "@/lib/videos";
import type { Conversation, Message, Profile, RecommendedVideo } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  let reserved: { userId: string; requestId: string } | null = null;
  let writer: ReturnType<typeof createWriter> | null = null;
  try {
    const { user, supabase } = await apiUser(request);
    const input = chatSchema.safeParse(await readJson(request));
    if (!input.success)
      throw new HttpError(
        400,
        "Câu hỏi phải có từ 1 đến 4.000 ký tự và mã hội thoại hợp lệ.",
      );
    const { conversationId, content, requestId } = input.data;
    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select()
      .eq("id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (conversationError)
      throw new HttpError(
        503,
        "Không đọc được hội thoại. Vui lòng kiểm tra kết nối Supabase.",
      );
    if (!conversation) throw new HttpError(404, "Không tìm thấy hội thoại.");
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL)
      throw new Error("AI_NOT_CONFIGURED");
    writer = createWriter();
    const { data: claim, error: claimError } = await writer.rpc(
      "reserve_chat_request",
      {
        p_user_id: user.id,
        p_conversation_id: conversationId,
        p_request_id: requestId,
        p_content: content,
      },
    );
    if (claimError)
      throw new HttpError(
        503,
        "Không thể khởi tạo yêu cầu. Vui lòng kiểm tra migration và cấu hình máy chủ.",
      );
    if (claim.state === "completed") {
      const hydrated = await hydrateRecommendedVideos(
        supabase,
        (claim.messages ?? []) as Message[],
      );
      return NextResponse.json({ messages: hydrated });
    }
    if (claim.state === "limited")
      throw new HttpError(
        429,
        "Bạn đã đạt giới hạn 8 câu hỏi mỗi phút hoặc 100 câu hỏi mỗi ngày. Vui lòng thử lại sau.",
      );
    if (claim.state === "busy")
      throw new HttpError(
        409,
        "Hội thoại đang xử lý một yêu cầu. Vui lòng chờ rồi tải lại hội thoại.",
      );
    if (claim.state === "conflict")
      return NextResponse.json(
        {
          error:
            "Yêu cầu trước đó đã kết thúc. Bạn có thể nhấn gửi lại để tạo yêu cầu mới.",
          code: "REQUEST_CONFLICT",
        },
        { status: 409 },
      );
    if (claim.state !== "reserved")
      throw new HttpError(404, "Không tìm thấy hội thoại.");
    reserved = { userId: user.id, requestId };

    // Fetch history, profile, and (fault-tolerantly) the public video catalog in parallel
    const [historyResult, profileResult, videosResult] = await Promise.all([
      supabase
        .from("messages")
        .select()
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(12),
      supabase.from("profiles").select().eq("id", user.id).maybeSingle(),
      Promise.resolve(
        supabase
          .from("videos")
          .select(
            "id, title, description, keywords, storage_path, thumbnail_path",
          )
          .order("created_at", { ascending: false })
          .limit(40),
      ).catch(() => ({ data: null, error: new Error("VIDEO_CATALOG_FAILED") })),
    ]);

    if (historyResult.error || profileResult.error)
      throw new HttpError(
        503,
        "Không thể đọc lịch sử hoặc hồ sơ. Vui lòng thử lại sau.",
      );

    // Fault-tolerant video catalog: if querying videos fails, AI Chat continues normally.
    const videoCatalog =
      !videosResult?.error && Array.isArray(videosResult?.data)
        ? (videosResult.data as RecommendedVideo[])
        : [];

    // Keep whole turns while bounding total context to 32,000 characters.
    const recent = (historyResult.data ?? []) as Message[];
    let used = 0;
    const selected: Message[] = [];
    for (let i = 0; i + 1 < recent.length; i += 2) {
      const pair = recent.slice(i, i + 2);
      const size = pair.reduce((n, m) => n + m.content.length, 0);
      if (used + size > 32000) break;
      selected.push(...pair);
      used += size;
    }

    const historyChronological = selected.reverse();
    const convCategory = (conversation as Conversation).category;
    const profileData = profileResult.data as Profile | null;
    const wantsStream =
      request.headers.get("accept")?.includes("text/event-stream") ?? false;

    const persistAnswer = async (
      aiResult: { text: string; videoId: string | null },
    ): Promise<Message[]> => {
      // Strict server-side verification: videoId MUST be a valid UUID present in DB
      let verifiedVideo: RecommendedVideo | null = null;
      if (aiResult.videoId && uuidSchema.safeParse(aiResult.videoId).success) {
        verifiedVideo =
          videoCatalog.find((v) => v.id === aiResult.videoId) ?? null;
      }

      // Save messages atomically. If the 4-arg RPC is not yet migrated on Supabase Cloud,
      // gracefully fall back to the original 3-arg RPC so chat never breaks.
      let saveResult = await writer!.rpc("complete_chat_request", {
        p_user_id: user.id,
        p_request_id: requestId,
        p_answer: aiResult.text,
        ...(verifiedVideo ? { p_recommended_video_id: verifiedVideo.id } : {}),
      });

      if (saveResult.error && verifiedVideo) {
        saveResult = await writer!.rpc("complete_chat_request", {
          p_user_id: user.id,
          p_request_id: requestId,
          p_answer: aiResult.text,
        });
      }

      if (saveResult.error)
        throw new HttpError(
          503,
          "Không lưu được câu trả lời. Vui lòng tải lại hội thoại trước khi thử lại.",
        );
      reserved = null;

      return ((saveResult.data ?? []) as Message[]).map((m) =>
        m.role === "assistant" && verifiedVideo
          ? {
              ...m,
              recommended_video_id: verifiedVideo.id,
              recommended_video: verifiedVideo,
            }
          : m,
      );
    };

    if (wantsStream) {
      const encoder = new TextEncoder();
      const activeReserved = reserved;
      const activeWriter = writer;
      // Ownership of `reserved` transfers into the stream lifecycle.
      reserved = null;

      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          let closed = false;
          let streamReserved: { userId: string; requestId: string } | null =
            activeReserved;

          const sendEvent = (eventName: string, payload: unknown) => {
            if (closed) return;
            try {
              controller.enqueue(
                encoder.encode(
                  `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`,
                ),
              );
            } catch {
              closed = true;
            }
          };

          try {
            const aiResult = await generateStructuredAnswerStream(
              convCategory,
              historyChronological,
              content,
              profileData,
              videoCatalog,
              (delta) => sendEvent("delta", { text: delta }),
              request.signal,
            );

            const savedMessages = await persistAnswer(aiResult);
            streamReserved = null;
            sendEvent("done", { messages: savedMessages });
          } catch (error) {
            if (streamReserved && activeWriter) {
              try {
                await activeWriter.rpc("fail_chat_request", {
                  p_user_id: streamReserved.userId,
                  p_request_id: streamReserved.requestId,
                });
              } catch {
                /* Expired reservations are reclaimed after 90 seconds. */
              }
            }
            const failure =
              error instanceof HttpError
                ? { status: error.status, message: error.message }
                : geminiError(error);
            sendEvent("error", {
              error: failure.message,
              status: failure.status,
            });
          } finally {
            if (!closed) {
              closed = true;
              try {
                controller.close();
              } catch {
                // already closed
              }
            }
          }
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    }

    const aiResult = await generateStructuredAnswer(
      convCategory,
      historyChronological,
      content,
      profileData,
      videoCatalog,
    );

    const savedMessages = await persistAnswer(aiResult);
    return NextResponse.json({ messages: savedMessages });
  } catch (error) {
    if (reserved && writer) {
      try {
        await writer.rpc("fail_chat_request", {
          p_user_id: reserved.userId,
          p_request_id: reserved.requestId,
        });
      } catch {
        /* Expired reservations are reclaimed after 90 seconds if cleanup is unreachable. */
      }
    }
    if (error instanceof HttpError) return apiError(error);
    const failure = geminiError(error);
    return NextResponse.json(
      { error: failure.message },
      { status: failure.status },
    );
  }
}
