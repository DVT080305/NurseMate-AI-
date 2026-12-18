export type Category = "procedures" | "terminology" | "scenarios" | "career";
export type UserRole = "USER" | "ADMIN";

export const VIDEO_BUCKET = "learning-videos" as const;
export const THUMBNAIL_BUCKET = "video-thumbnails" as const;
export const DOCUMENT_BUCKET = "learning-documents" as const;
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
export const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export type Profile = {
  id: string;
  full_name: string;
  email?: string;
  role?: UserRole;
  career_goal: string;
  education_level: string;
  created_at: string;
  updated_at: string;
};
export type AdminUser = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
};
export type Video = {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  storage_path: string;
  thumbnail_path: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
export type Conversation = {
  id: string;
  user_id: string;
  title: string;
  category: Category;
  created_at: string;
  updated_at: string;
};
export type RecommendedVideo = {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  storage_path: string;
  thumbnail_path: string | null;
};
export type Message = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  recommended_video_id?: string | null;
  recommended_video?: RecommendedVideo | null;
};
export type Notebook = {
  id: string;
  title: string;
  description: string;
  notebook_url: string | null;
  file_path?: string | null;
  file_name?: string | null;
  category: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
