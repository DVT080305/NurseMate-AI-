import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import type { Notebook } from "@/types";

export async function getLatestPublicNotebooks(limit = 4): Promise<{
  notebooks: Notebook[];
  loadError: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { notebooks: [], loadError: false };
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
      .from("notebooks")
      .select(
        "id, title, description, notebook_url, category, created_by, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      return { notebooks: [], loadError: true };
    }

    return { notebooks: (data ?? []) as Notebook[], loadError: false };
  } catch {
    return { notebooks: [], loadError: true };
  }
}
