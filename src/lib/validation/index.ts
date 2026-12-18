import { z } from "zod";
import { MAX_THUMBNAIL_BYTES, MAX_VIDEO_BYTES } from "@/types";

export const categorySchema = z.enum([
  "procedures",
  "terminology",
  "scenarios",
  "career",
]);
export const loginSchema = z
  .object({
    email: z.email("Email không hợp lệ.").max(254),
    password: z.string().min(1, "Vui lòng nhập mật khẩu.").max(128),
  })
  .strict();
export const signupSchema = loginSchema.extend({
  full_name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự.").max(100),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(128),
});
export const profileSchema = z
  .object({
    full_name: z.string().trim().min(2).max(100),
    career_goal: z.string().trim().max(500),
    education_level: z.string().trim().max(200),
  })
  .strict();
export const accountNameSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Họ tên cần ít nhất 2 ký tự.")
      .max(100, "Họ tên tối đa 100 ký tự."),
  })
  .strict();
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu hiện tại.")
      .max(128, "Mật khẩu không hợp lệ."),
    newPassword: z
      .string()
      .min(8, "Mật khẩu mới cần ít nhất 8 ký tự.")
      .max(128, "Mật khẩu mới tối đa 128 ký tự."),
    confirmPassword: z
      .string()
      .min(1, "Vui lòng xác nhận mật khẩu mới.")
      .max(128, "Mật khẩu xác nhận không hợp lệ."),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    path: ["newPassword"],
  });
export const conversationSchema = z
  .object({
    category: categorySchema,
    title: z.string().trim().min(1).max(100).default("Cuộc hội thoại mới"),
  })
  .strict();
export const renameSchema = z
  .object({
    title: z.string().trim().min(1, "Vui lòng nhập tên hội thoại.").max(100),
  })
  .strict();
export const chatSchema = z
  .object({
    conversationId: z.uuid(),
    requestId: z.uuid(),
    content: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập câu hỏi.")
      .max(4000, "Câu hỏi tối đa 4.000 ký tự."),
  })
  .strict();
export const uuidSchema = z.uuid();


const safeStoragePath = z
  .string()
  .trim()
  .min(1, "Đường dẫn tệp không được để trống.")
  .max(500, "Đường dẫn tệp tối đa 500 ký tự.")
  .refine(
    (p) => !p.startsWith("/") && !p.includes("..") && !p.includes("\\"),
    "Đường dẫn lưu trữ không hợp lệ.",
  );

export const videoKeywordSchema = z
  .string()
  .trim()
  .min(1, "Từ khóa không được để trống.")
  .max(50, "Mỗi từ khóa tối đa 50 ký tự.");

export const videoCreateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tiêu đề video.")
      .max(200, "Tiêu đề video tối đa 200 ký tự."),
    description: z
      .string()
      .trim()
      .max(2000, "Mô tả video tối đa 2.000 ký tự.")
      .default(""),
    keywords: z
      .array(videoKeywordSchema)
      .max(20, "Tối đa 20 từ khóa cho mỗi video.")
      .default([]),
    storage_path: safeStoragePath,
    thumbnail_path: safeStoragePath.nullable().optional().default(null),
  })
  .strict();

export const videoUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tiêu đề video.")
      .max(200, "Tiêu đề video tối đa 200 ký tự.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "Mô tả video tối đa 2.000 ký tự.")
      .optional(),
    keywords: z
      .array(videoKeywordSchema)
      .max(20, "Tối đa 20 từ khóa cho mỗi video.")
      .optional(),
    storage_path: safeStoragePath.optional(),
    thumbnail_path: safeStoragePath.nullable().optional(),
  })
  .strict()
  .refine(
    (obj) => Object.keys(obj).length > 0,
    "Cần ít nhất một trường để cập nhật video.",
  );

export const videoUploadMetaSchema = z
  .object({
    mimeType: z.literal("video/mp4", {
      error: "Chỉ hỗ trợ định dạng video MP4.",
    }),
    sizeBytes: z
      .number()
      .int()
      .positive("Kích thước tệp video không hợp lệ.")
      .max(MAX_VIDEO_BYTES, "Dung lượng video tối đa 40 MB."),
  })
  .strict();

export const thumbnailUploadMetaSchema = z
  .object({
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"], {
      error: "Thumbnail chỉ hỗ trợ định dạng JPG, PNG hoặc WebP.",
    }),
    sizeBytes: z
      .number()
      .int()
      .positive("Kích thước ảnh thumbnail không hợp lệ.")
      .max(MAX_THUMBNAIL_BYTES, "Dung lượng ảnh thumbnail tối đa 5 MB."),
  })
  .strict();


const ALLOWED_NOTEBOOK_HOSTS = new Set([
  "notebooklm.google.com",
  "notebook.google.com",
]);

export const notebookUrlSchema = z
  .string()
  .trim()
  .min(1, "Vui lòng nhập đường dẫn NotebookLM.")
  .max(1000, "Đường dẫn NotebookLM tối đa 1.000 ký tự.")
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return (
        parsed.protocol === "https:" &&
        ALLOWED_NOTEBOOK_HOSTS.has(parsed.hostname.toLowerCase()) &&
        !parsed.username &&
        !parsed.password
      );
    } catch {
      return false;
    }
  }, "Chỉ chấp nhận đường dẫn chính thức qua HTTPS từ notebooklm.google.com hoặc notebook.google.com.");

export const notebookCreateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tiêu đề tài liệu.")
      .max(200, "Tiêu đề tối đa 200 ký tự."),
    description: z
      .string()
      .trim()
      .max(2000, "Mô tả tối đa 2.000 ký tự.")
      .default(""),
    notebook_url: notebookUrlSchema.nullable().optional().default(null),
    file_path: safeStoragePath.nullable().optional().default(null),
    file_name: z
      .string()
      .trim()
      .min(1)
      .max(255, "Tên tệp tối đa 255 ký tự.")
      .nullable()
      .optional()
      .default(null),
    category: z
      .string()
      .trim()
      .max(100, "Chủ đề tối đa 100 ký tự.")
      .default(""),
  })
  .strict()
  .refine(
    (obj) => Boolean(obj.notebook_url) || Boolean(obj.file_path),
    "Vui lòng tải lên tệp PDF hoặc nhập đường dẫn NotebookLM hợp lệ.",
  );

export const notebookUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tiêu đề tài liệu.")
      .max(200, "Tiêu đề tối đa 200 ký tự.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "Mô tả tối đa 2.000 ký tự.")
      .optional(),
    notebook_url: notebookUrlSchema.nullable().optional(),
    file_path: safeStoragePath.nullable().optional(),
    file_name: z
      .string()
      .trim()
      .min(1)
      .max(255, "Tên tệp tối đa 255 ký tự.")
      .nullable()
      .optional(),
    category: z
      .string()
      .trim()
      .max(100, "Chủ đề tối đa 100 ký tự.")
      .optional(),
  })
  .strict()
  .refine(
    (obj) => Object.keys(obj).length > 0,
    "Cần ít nhất một trường để cập nhật tài liệu.",
  );
