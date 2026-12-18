import {
  DOCUMENT_BUCKET,
  MAX_DOCUMENT_BYTES,
  MAX_VIDEO_BYTES,
  THUMBNAIL_BUCKET,
  VIDEO_BUCKET,
} from "@/types";

export type PublicBucket =
  | typeof VIDEO_BUCKET
  | typeof THUMBNAIL_BUCKET
  | typeof DOCUMENT_BUCKET;

export function getPublicStorageUrl(
  bucket: PublicBucket,
  storagePath: string | null | undefined,
): string | null {
  if (!storagePath) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  if (!base) return null;
  const encoded = storagePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${base}/storage/v1/object/public/${bucket}/${encoded}`;
}

export function buildVideoStoragePaths() {
  const year = new Date().getUTCFullYear();
  const id = crypto.randomUUID();
  return {
    videoPath: `${year}/${id}.mp4`,
    thumbnailPath: `${year}/${id}.jpg`,
  };
}

export function buildDocumentStoragePath() {
  const year = new Date().getUTCFullYear();
  const id = crypto.randomUUID();
  return `${year}/${id}.pdf`;
}

export function validatePdfFile(file: File): string | null {
  const isPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return "Chỉ hỗ trợ định dạng tài liệu PDF (.pdf).";
  }
  if (file.size <= 0) {
    return "Tệp PDF rỗng hoặc không hợp lệ.";
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return `Dung lượng tệp PDF vượt quá giới hạn 20 MB (tệp hiện tại: ${formatFileSize(file.size)}).`;
  }
  return null;
}

export function parseKeywordsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[,;\n]+/)) {
    const cleaned = part.trim().slice(0, 50);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 20) break;
  }
  return result;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateVideoFile(file: File): string | null {
  const isMp4 =
    file.type === "video/mp4" || file.name.toLowerCase().endsWith(".mp4");
  if (!isMp4) {
    return "Chỉ hỗ trợ định dạng video MP4 (.mp4).";
  }
  if (file.size <= 0) {
    return "Tệp video rỗng hoặc không hợp lệ.";
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return `Dung lượng video vượt quá giới hạn 40 MB (tệp hiện tại: ${formatFileSize(file.size)}).`;
  }
  return null;
}

/**
 * Extracts a JPEG thumbnail Blob + preview data URL from a local MP4 File
 * using HTML5 <video> and <canvas>. Runs strictly in the browser.
 */
export async function extractVideoThumbnail(
  file: File,
): Promise<{ blob: Blob; previewUrl: string } | null> {
  if (typeof document === "undefined") return null;

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.crossOrigin = "anonymous";

    let settled = false;
    const finish = (result: { blob: Blob; previewUrl: string } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.pause();
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 10000);

    video.onerror = () => finish(null);

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const targetTime =
        duration > 0.6 ? Math.min(1.5, Math.max(0.2, duration * 0.2)) : 0;
      try {
        video.currentTime = targetTime;
      } catch {
        finish(null);
      }
    };

    video.onseeked = () => {
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 360;
      const targetW = Math.min(720, vw);
      const targetH = Math.max(1, Math.round((targetW * vh) / vw));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        finish(null);
        return;
      }

      try {
        ctx.drawImage(video, 0, 0, targetW, targetH);
        const previewUrl = canvas.toDataURL("image/jpeg", 0.82);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              finish(null);
              return;
            }
            finish({ blob, previewUrl });
          },
          "image/jpeg",
          0.82,
        );
      } catch {
        finish(null);
      }
    };

    video.src = objectUrl;
  });
}

/**
 * Direct authenticated upload to Supabase Storage with real-time byte progress
 * and automatic single retry on transient network errors.
 */
export async function uploadDirectToStorage({
  bucket,
  path,
  file,
  contentType,
  accessToken,
  onProgress,
}: {
  bucket: PublicBucket;
  path: string;
  file: Blob;
  contentType: string;
  accessToken: string;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!base || !apiKey) {
    throw new Error("Thiếu cấu hình Supabase Storage.");
  }

  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const endpoint = `${base}/storage/v1/object/${bucket}/${encodedPath}`;

  const runAttempt = () =>
    new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", endpoint, true);
      xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
      xhr.setRequestHeader("apikey", apiKey);
      xhr.setRequestHeader("Content-Type", contentType);
      xhr.setRequestHeader("x-upsert", "true");

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0 && onProgress) {
          onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          resolve();
          return;
        }
        if (xhr.status === 401 || xhr.status === 403) {
          reject(
            new Error(
              "Không có quyền tải tệp lên Storage. Hãy kiểm tra quyền ADMIN và RLS Storage.",
            ),
          );
          return;
        }
        if (xhr.status === 413) {
          reject(new Error("Dung lượng tệp vượt quá giới hạn cho phép (40 MB)."));
          return;
        }
        reject(
          new Error(`Tải tệp lên Storage thất bại (HTTP ${xhr.status}).`),
        );
      };

      xhr.onerror = () =>
        reject(new Error("Lỗi kết nối mạng khi tải tệp lên Storage."));
      xhr.ontimeout = () =>
        reject(new Error("Quá thời gian chờ khi tải tệp lên Storage."));

      xhr.timeout = 180000;
      xhr.send(file);
    });

  try {
    await runAttempt();
  } catch (err) {
    // Retry once on transient network/5xx error (acts as lightweight resumable fallback)
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("kết nối mạng") || msg.includes("HTTP 5")) {
      onProgress?.(0);
      await runAttempt();
      return;
    }
    throw err;
  }
}
