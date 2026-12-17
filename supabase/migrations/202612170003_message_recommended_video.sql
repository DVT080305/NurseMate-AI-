begin;

-- 1. Store optional recommended video reference on assistant messages (for chat history)
alter table public.messages
  add column if not exists recommended_video_id uuid
    references public.videos(id) on delete set null;

create index if not exists messages_recommended_video_idx
  on public.messages(recommended_video_id)
  where recommended_video_id is not null;

-- 2. Extend complete_chat_request with an optional p_recommended_video_id parameter
--    (default null preserves 100% compatibility with 3-argument callers).
drop function if exists public.complete_chat_request(uuid, uuid, text);

create function public.complete_chat_request(
  p_user_id uuid,
  p_request_id uuid,
  p_answer text,
  p_recommended_video_id uuid default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  req public.chat_requests%rowtype;
  q public.messages%rowtype;
  a public.messages%rowtype;
  result_messages jsonb;
  owner_id uuid;
  verified_video_id uuid := null;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text, 0));
  select * into req
  from public.chat_requests
  where id = p_request_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Request unavailable';
  end if;
  if req.status = 'completed' then
    return req.result;
  end if;
  if req.status <> 'pending' or req.created_at < clock_timestamp() - interval '90 seconds' then
    raise exception 'Request expired';
  end if;

  select user_id into owner_id
  from public.conversations
  where id = req.conversation_id
  for update;
  if owner_id is distinct from p_user_id then
    raise exception 'Conversation unavailable';
  end if;

  if char_length(p_answer) not between 1 and 24000 then
    raise exception 'Invalid answer';
  end if;

  -- Verify recommended video still exists in public.videos before storing
  if p_recommended_video_id is not null then
    select id into verified_video_id
    from public.videos
    where id = p_recommended_video_id;
  end if;

  insert into public.messages(conversation_id, role, content)
  values (req.conversation_id, 'user', req.content)
  returning * into q;

  insert into public.messages(conversation_id, role, content, recommended_video_id, created_at)
  values (
    req.conversation_id,
    'assistant',
    p_answer,
    verified_video_id,
    q.created_at + interval '1 microsecond'
  )
  returning * into a;

  result_messages := jsonb_build_array(to_jsonb(q), to_jsonb(a));
  update public.chat_requests
    set status = 'completed', result = result_messages
    where id = p_request_id;
  update public.conversations
    set updated_at = clock_timestamp()
    where id = req.conversation_id;

  return result_messages;
end;
$$;

revoke all on function public.complete_chat_request(uuid, uuid, text, uuid)
  from public, anon, authenticated;
grant execute on function public.complete_chat_request(uuid, uuid, text, uuid)
  to service_role;

commit;
