begin;

-- ============================================================================
-- 1. Learning Videos Table (public.videos)
-- ============================================================================
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  keywords text[] not null default '{}'::text[] check (cardinality(keywords) <= 20),
  storage_path text not null unique check (char_length(trim(storage_path)) between 1 and 500),
  thumbnail_path text check (
    thumbnail_path is null or char_length(trim(thumbnail_path)) between 1 and 500
  ),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for latest videos query and keyword filtering
create index if not exists videos_created_at_idx
  on public.videos(created_at desc);

create index if not exists videos_keywords_gin_idx
  on public.videos using gin(keywords);

drop trigger if exists videos_updated on public.videos;
create trigger videos_updated
  before update on public.videos
  for each row
  execute function public.touch_updated_at();

-- Table grants & RLS (reusing public.is_admin() from 202612170001_user_roles_admin.sql)
alter table public.videos enable row level security;

revoke all on public.videos from anon, authenticated;
grant select on public.videos to anon, authenticated;
grant insert(title, description, keywords, storage_path, thumbnail_path, created_by)
  on public.videos to authenticated;
grant update(title, description, keywords, storage_path, thumbnail_path)
  on public.videos to authenticated;
grant delete on public.videos to authenticated;
grant all on public.videos to service_role;

drop policy if exists videos_public_read on public.videos;
create policy videos_public_read
  on public.videos
  for select
  to anon, authenticated
  using (true);

drop policy if exists videos_admin_insert on public.videos;
create policy videos_admin_insert
  on public.videos
  for insert
  to authenticated
  with check (
    public.is_admin()
    and created_by = (select auth.uid())
  );

drop policy if exists videos_admin_update on public.videos;
create policy videos_admin_update
  on public.videos
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists videos_admin_delete on public.videos;
create policy videos_admin_delete
  on public.videos
  for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- 2. Supabase Storage Buckets (learning-videos & video-thumbnails)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'learning-videos',
    'learning-videos',
    true,
    41943040, -- 40 MB max per MP4 file
    array['video/mp4']
  ),
  (
    'video-thumbnails',
    'video-thumbnails',
    true,
    5242880, -- 5 MB max per thumbnail image
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ============================================================================
-- 3. Storage RLS Policies on storage.objects
-- ============================================================================
drop policy if exists learning_videos_public_read on storage.objects;
create policy learning_videos_public_read
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id in ('learning-videos', 'video-thumbnails'));

drop policy if exists learning_videos_admin_insert on storage.objects;
create policy learning_videos_admin_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('learning-videos', 'video-thumbnails')
    and public.is_admin()
  );

drop policy if exists learning_videos_admin_update on storage.objects;
create policy learning_videos_admin_update
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('learning-videos', 'video-thumbnails')
    and public.is_admin()
  )
  with check (
    bucket_id in ('learning-videos', 'video-thumbnails')
    and public.is_admin()
  );

drop policy if exists learning_videos_admin_delete on storage.objects;
create policy learning_videos_admin_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('learning-videos', 'video-thumbnails')
    and public.is_admin()
  );

commit;
