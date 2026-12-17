import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import type { Message, RecommendedVideo, Video } from "@/types";

export async function getLatestPublicVideos(limit = 3): Promise<{
  videos: Video[];
  loadError: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { videos: [], loadError: false };
  }

  try {
    const { url, key } = publicEnv();
    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: "no-store",
            signal: AbortSignal.timeout(5000),
          }),
      },
    });

    const { data, error } = await supabase
      .from("videos")
      .select(
        "id, title, description, keywords, storage_path, thumbnail_path, created_by, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      return { videos: [], loadError: true };
    }

    return { videos: (data ?? []) as Video[], loadError: false };
  } catch {
    return { videos: [], loadError: true };
  }
}


/**
 * Fault-tolerant hydration of `recommended_video` for chat messages that carry
 * a `recommended_video_id`. Never throws if the videos table is unavailable.
 */
export async function hydrateRecommendedVideos(
  supabase: SupabaseClient,
  messages: Message[],
): Promise<Message[]> {
  const ids = Array.from(
    new Set(
      messages
        .map((m) => m.recommended_video_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  );
  if (!ids.length) return messages;

  try {
    const { data, error } = await supabase
      .from("videos")
      .select("id, title, description, keywords, storage_path, thumbnail_path")
      .in("id", ids);
    if (error || !data) return messages;

    const byId = new Map(
      (data as RecommendedVideo[]).map((video) => [video.id, video]),
    );
    return messages.map((m) =>
      m.recommended_video_id && byId.has(m.recommended_video_id)
        ? { ...m, recommended_video: byId.get(m.recommended_video_id) ?? null }
        : m,
    );
  } catch {
    return messages;
  }
}
