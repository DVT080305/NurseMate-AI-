begin;

-- 1. Add role (USER | ADMIN) and synced email column to public.profiles without altering prior data
alter table public.profiles
  add column if not exists role text not null default 'USER'
    check (role in ('USER', 'ADMIN')),
  add column if not exists email text not null default ''
    check (char_length(email) <= 320);

create index if not exists profiles_role_created_idx
  on public.profiles(role, created_at desc);

-- 2. Backfill email for existing profiles from auth.users
update public.profiles p
set email = coalesce(u.email, '')
from auth.users u
where p.id = u.id
  and (p.email = '' or p.email is distinct from coalesce(u.email, ''));

-- 3. Force newly registered accounts to role = 'USER' and sync email (ignore any client-supplied role metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name, email, role)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100),
    left(coalesce(new.email, ''), 320),
    'USER'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 4. Keep profiles.email synchronized if auth.users.email changes
create or replace function public.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = left(coalesce(new.email, ''), 320)
    where id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function public.sync_user_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  execute function public.sync_user_email();

-- 5. Security-definer helper for RLS admin check (prevents infinite RLS recursion)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'ADMIN'
  );
$$;
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated, service_role;

-- 6. RLS policy allowing ONLY ADMIN to list all profiles (regular USER remains restricted to own row)
-- Note: authenticated role still only has UPDATE grant on (full_name, career_goal, education_level),
-- so users cannot self-escalate role or spoof email through the Data API.
drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

commit;
