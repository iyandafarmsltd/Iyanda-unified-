-- Iyanda One Messenger — Stage 1
-- Private one-to-one conversations, realtime text messages and unread state.
-- All messaging tables are separate from marketplace, order and support data.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.messenger_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  discoverable boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.messenger_conversations (
  id uuid primary key default gen_random_uuid(),
  conversation_type text not null default 'direct' check (conversation_type = 'direct'),
  direct_key text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz,
  last_message_preview text
);

create table if not exists public.messenger_conversation_members (
  conversation_id uuid not null references public.messenger_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messenger_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.messenger_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists messenger_members_user_recent_idx
  on public.messenger_conversation_members(user_id, last_read_at);
create index if not exists messenger_messages_conversation_created_idx
  on public.messenger_messages(conversation_id, created_at desc);
create index if not exists messenger_messages_sender_created_idx
  on public.messenger_messages(sender_id, created_at desc);
create index if not exists messenger_conversations_created_by_idx
  on public.messenger_conversations(created_by);
create index if not exists messenger_profiles_discoverable_name_idx
  on public.messenger_profiles using gin (to_tsvector('simple', display_name))
  where discoverable = true;

alter table public.messenger_profiles enable row level security;
alter table public.messenger_conversations enable row level security;
alter table public.messenger_conversation_members enable row level security;
alter table public.messenger_messages enable row level security;

create or replace function private.messenger_is_member(p_conversation_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1 from public.messenger_conversation_members m
    where m.conversation_id = p_conversation_id
      and m.user_id = (select auth.uid())
  );
$$;
revoke all on function private.messenger_is_member(uuid) from public, anon;
grant execute on function private.messenger_is_member(uuid) to authenticated;

drop policy if exists "Messenger profiles visible to signed-in users" on public.messenger_profiles;
create policy "Messenger profiles visible to signed-in users"
on public.messenger_profiles for select to authenticated
using (discoverable = true or user_id = (select auth.uid()));
drop policy if exists "Users create own messenger profile" on public.messenger_profiles;
create policy "Users create own messenger profile"
on public.messenger_profiles for insert to authenticated
with check (user_id = (select auth.uid()));
drop policy if exists "Users update own messenger profile" on public.messenger_profiles;
create policy "Users update own messenger profile"
on public.messenger_profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Members view their conversations" on public.messenger_conversations;
create policy "Members view their conversations"
on public.messenger_conversations for select to authenticated
using (created_by = (select auth.uid()) or private.messenger_is_member(id));

drop policy if exists "Conversation creator adds participants" on public.messenger_conversation_members;
drop policy if exists "Users create direct conversations" on public.messenger_conversations;
drop policy if exists "Conversation members view membership" on public.messenger_conversation_members;
create policy "Conversation members view membership"
on public.messenger_conversation_members for select to authenticated
using (user_id = (select auth.uid()) or private.messenger_is_member(conversation_id));

drop policy if exists "Users update own messenger read marker" on public.messenger_conversation_members;
create policy "Users update own messenger read marker"
on public.messenger_conversation_members for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Members read conversation messages" on public.messenger_messages;
create policy "Members read conversation messages"
on public.messenger_messages for select to authenticated
using (exists (
  select 1 from public.messenger_conversation_members m
  where m.conversation_id = public.messenger_messages.conversation_id
    and m.user_id = (select auth.uid())
));

drop policy if exists "Members send as themselves" on public.messenger_messages;
create policy "Members send as themselves"
on public.messenger_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.messenger_conversation_members m
    where m.conversation_id = public.messenger_messages.conversation_id
      and m.user_id = (select auth.uid())
  )
);

create or replace function private.messenger_touch_conversation()
returns trigger language plpgsql security definer
set search_path = pg_catalog
as $$
begin
  update public.messenger_conversations
  set last_message_at = new.created_at,
      updated_at = new.created_at,
      last_message_preview = left(new.body, 160)
  where id = new.conversation_id;
  return new;
end;
$$;
revoke all on function private.messenger_touch_conversation() from public, anon, authenticated;
drop trigger if exists messenger_messages_touch_conversation on public.messenger_messages;
create trigger messenger_messages_touch_conversation
after insert on public.messenger_messages
for each row execute function private.messenger_touch_conversation();
drop function if exists public.messenger_touch_conversation();

create or replace function private.messenger_start_direct_conversation(p_other_user uuid)
returns uuid language plpgsql security definer
set search_path = pg_catalog
as $$
declare
  v_me uuid := auth.uid();
  v_key text;
  v_id uuid;
begin
  if v_me is null then
    raise exception 'Sign in to start a conversation.' using errcode = '42501';
  end if;
  if p_other_user is null or p_other_user = v_me then
    raise exception 'Choose another user to start a conversation.';
  end if;
  if not exists (
    select 1 from public.messenger_profiles p
    where p.user_id = p_other_user and p.discoverable = true
  ) then
    raise exception 'This user is not available for new conversations.' using errcode = '42501';
  end if;
  v_key := least(v_me::text, p_other_user::text) || ':' || greatest(v_me::text, p_other_user::text);
  insert into public.messenger_conversations(direct_key, created_by)
  values (v_key, v_me)
  on conflict (direct_key) do nothing;
  select id into v_id from public.messenger_conversations where direct_key = v_key;
  if v_id is null then
    raise exception 'Unable to access this conversation.' using errcode = '42501';
  end if;
  insert into public.messenger_conversation_members(conversation_id, user_id)
  values (v_id, v_me), (v_id, p_other_user)
  on conflict (conversation_id, user_id) do nothing;
  return v_id;
end;
$$;
revoke all on function private.messenger_start_direct_conversation(uuid) from public, anon;
grant execute on function private.messenger_start_direct_conversation(uuid) to authenticated;

create or replace function public.messenger_start_direct_conversation(p_other_user uuid)
returns uuid language sql security invoker
set search_path = public, private, pg_temp
as $$ select private.messenger_start_direct_conversation(p_other_user); $$;
revoke all on function public.messenger_start_direct_conversation(uuid) from public, anon;
grant execute on function public.messenger_start_direct_conversation(uuid) to authenticated;


create or replace function private.messenger_enforce_message_rate()
returns trigger language plpgsql security definer
set search_path = pg_catalog
as $
declare v_recent integer;
begin
  if new.sender_id is distinct from auth.uid() then
    raise exception 'Sender must match the signed-in account.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.sender_id::text, 0));
  select count(*) into v_recent
  from public.messenger_messages m
  where m.sender_id = new.sender_id
    and m.created_at > now() - interval '60 seconds';
  if v_recent >= 20 then
    raise exception 'You are sending messages too quickly. Please wait a moment.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$;
revoke all on function private.messenger_enforce_message_rate() from public, anon, authenticated;
drop trigger if exists messenger_messages_rate_limit on public.messenger_messages;
create trigger messenger_messages_rate_limit
before insert on public.messenger_messages
for each row execute function private.messenger_enforce_message_rate();

-- Existing members are added to the optional Messenger directory without exposing email or phone.
insert into public.messenger_profiles(user_id, display_name, discoverable)
select p.user_id, left(coalesce(nullif(btrim(p.display_name),''),'Iyanda member'),80), true
from public.profiles p
on conflict (user_id) do nothing;

-- Revoke broad default privileges, then grant only the operations used by the Messenger UI.
revoke all on table public.messenger_profiles,
  public.messenger_conversations,
  public.messenger_conversation_members,
  public.messenger_messages
from public, anon, authenticated;

grant select on public.messenger_profiles to authenticated;
grant insert (user_id, display_name, discoverable)
  on public.messenger_profiles to authenticated;
grant update (user_id, display_name, discoverable)
  on public.messenger_profiles to authenticated;

grant select on public.messenger_conversations to authenticated;

grant select on public.messenger_conversation_members to authenticated;
grant update (last_read_at)
  on public.messenger_conversation_members to authenticated;

grant select on public.messenger_messages to authenticated;
grant insert (conversation_id, sender_id, body)
  on public.messenger_messages to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messenger_messages') then
    alter publication supabase_realtime add table public.messenger_messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messenger_conversations') then
    alter publication supabase_realtime add table public.messenger_conversations;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messenger_conversation_members') then
    alter publication supabase_realtime add table public.messenger_conversation_members;
  end if;
end $;
