begin;

-- ============================================================================
-- 1. Extend public.notebooks to support direct PDF uploads alongside NotebookLM URLs
-- ============================================================================
alter table public.notebooks
  alter column notebook_url drop not null;

alter table public.notebooks
  add column if not exists file_path text unique check (
    file_path is null or char_length(trim(file_path)) between 1 and 500
  ),
  add column if not exists file_name text check (
    file_name is null or char_length(trim(file_name)) between 1 and 255
  );

alter table public.notebooks
  drop constraint if exists notebooks_notebook_url_check;

alter table public.notebooks
  add constraint notebooks_notebook_url_check check (
    notebook_url is null or (
      char_length(trim(notebook_url)) between 1 and 1000
      and notebook_url ~ '^https://(notebooklm|notebook)\.google\.com(/.*)?$'
    )
  );

alter table public.notebooks
  drop constraint if exists notebooks_source_check;

alter table public.notebooks
  add constraint notebooks_source_check check (
    notebook_url is not null or file_path is not null
  );

grant insert(title, description, notebook_url, file_path, file_name, category, created_by)
  on public.notebooks to authenticated;
grant update(title, description, notebook_url, file_path, file_name, category)
  on public.notebooks to authenticated;

-- ============================================================================
-- 2. Supabase Storage Bucket for PDF Documents (learning-documents, max 20 MB)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'learning-documents',
  'learning-documents',
  true,
  20971520, -- 20 MB max per PDF file
  array['application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ============================================================================
-- 3. Storage RLS Policies on storage.objects for learning-documents
-- ============================================================================
drop policy if exists learning_documents_public_read on storage.objects;
create policy learning_documents_public_read
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'learning-documents');

drop policy if exists learning_documents_admin_insert on storage.objects;
create policy learning_documents_admin_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'learning-documents'
    and public.is_admin()
  );

drop policy if exists learning_documents_admin_update on storage.objects;
create policy learning_documents_admin_update
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'learning-documents'
    and public.is_admin()
  )
  with check (
    bucket_id = 'learning-documents'
    and public.is_admin()
  );

drop policy if exists learning_documents_admin_delete on storage.objects;
create policy learning_documents_admin_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'learning-documents'
    and public.is_admin()
  );

commit;
