begin;

create table if not exists public.notebooks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  notebook_url text not null check (
    char_length(trim(notebook_url)) between 1 and 1000
    and notebook_url ~ '^https://notebooklm\.google\.com(/.*)?$'
  ),
  category text not null default '' check (char_length(category) <= 100),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notebooks_created_at_idx
  on public.notebooks(created_at desc);

drop trigger if exists notebooks_updated on public.notebooks;
create trigger notebooks_updated
  before update on public.notebooks
  for each row
  execute function public.touch_updated_at();

-- Grants & RLS (reusing public.is_admin() from 202612170001_user_roles_admin.sql)
alter table public.notebooks enable row level security;

revoke all on public.notebooks from anon, authenticated;
grant select on public.notebooks to anon, authenticated;
grant insert(title, description, notebook_url, category, created_by)
  on public.notebooks to authenticated;
grant update(title, description, notebook_url, category)
  on public.notebooks to authenticated;
grant delete on public.notebooks to authenticated;
grant all on public.notebooks to service_role;

drop policy if exists notebooks_public_read on public.notebooks;
create policy notebooks_public_read
  on public.notebooks
  for select
  to anon, authenticated
  using (true);

drop policy if exists notebooks_admin_insert on public.notebooks;
create policy notebooks_admin_insert
  on public.notebooks
  for insert
  to authenticated
  with check (
    public.is_admin()
    and created_by = (select auth.uid())
  );

drop policy if exists notebooks_admin_update on public.notebooks;
create policy notebooks_admin_update
  on public.notebooks
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists notebooks_admin_delete on public.notebooks;
create policy notebooks_admin_delete
  on public.notebooks
  for delete
  to authenticated
  using (public.is_admin());

commit;
