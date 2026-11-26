-- ============================================================
-- Open Hop — Shared Study Rooms Migration (Room-Scoped RLS & Private Realtime)
-- Migration: 20261126_study_rooms_rls.sql
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. Study Rooms
create table if not exists public.study_rooms (
  id text primary key,
  title text not null default 'Shared Study Room',
  realtime_topic text unique not null,
  local_library_enabled boolean not null default false,
  call_provider text not null default 'jitsi' check (call_provider in ('jitsi', 'webrtc')),
  call_state jsonb not null default '{}'::jsonb,
  game_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Study Room Members (maps auth.uid() OR server-issued x-room-member-token hash to room membership)
create table if not exists public.study_room_members (
  id text primary key,
  room_id text not null references public.study_rooms(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  profile_handle text not null,
  display_name text not null,
  avatar_color text not null default '#2563eb',
  role text not null default 'member' check (role in ('host', 'member')),
  is_sample boolean not null default false,
  member_token_hash text not null,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (room_id, profile_handle)
);

-- 3. Private Room Invites (single/multi-use with expiration & revocation)
create table if not exists public.study_room_invites (
  id text primary key,
  room_id text not null references public.study_rooms(id) on delete cascade,
  token_hash text unique not null,
  created_by_member_id text references public.study_room_members(id) on delete set null,
  expires_at timestamptz not null,
  revoked_at timestamptz default null,
  max_uses integer not null default 10,
  uses_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Study Room Mind-Map Nodes (video, pinned source, AI linked note, freeform note)
create table if not exists public.study_room_nodes (
  id text primary key,
  room_id text not null references public.study_rooms(id) on delete cascade,
  kind text not null default 'note' check (kind in ('video', 'source', 'ai-note', 'note')),
  title text not null,
  body text not null default '',
  source_url text default null,
  source_meta jsonb not null default '{}'::jsonb,
  x numeric not null default 120,
  y numeric not null default 140,
  order_index integer not null default 0,
  created_by_handle text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Study Room Mind-Map Connectors
create table if not exists public.study_room_links (
  id text primary key,
  room_id text not null references public.study_rooms(id) on delete cascade,
  from_node_id text not null references public.study_room_nodes(id) on delete cascade,
  to_node_id text not null references public.study_room_nodes(id) on delete cascade,
  label text not null default 'linked',
  created_at timestamptz not null default now()
);

-- 6. Study Room Chat Messages
create table if not exists public.study_room_messages (
  id text primary key,
  room_id text not null references public.study_rooms(id) on delete cascade,
  member_id text references public.study_room_members(id) on delete set null,
  author_handle text not null,
  author_color text not null default '#2563eb',
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_study_room_members_room on public.study_room_members (room_id, member_token_hash);
create index if not exists idx_study_room_invites_room on public.study_room_invites (room_id, expires_at);
create index if not exists idx_study_room_nodes_room on public.study_room_nodes (room_id, order_index, created_at);
create index if not exists idx_study_room_messages_room on public.study_room_messages (room_id, created_at);

-- Helper: evaluates whether the current caller is a verified member of target_room_id
-- Supports both Supabase Auth (`auth.uid()`) and guest room tokens (`request.headers->>'x-room-token'`)
create or replace function public.is_study_room_member(target_room_id text)
returns boolean
language plpgsql
security definer
stable
as $$
declare
  raw_token text;
  token_digest text;
begin
  if auth.uid() is not null then
    if exists (
      select 1 from public.study_room_members m
      where m.room_id = target_room_id and m.auth_user_id = auth.uid()
    ) then
      return true;
    end if;
  end if;

  begin
    raw_token := coalesce(
      current_setting('request.headers', true)::json->>'x-room-token',
      ''
    );
  exception when others then
    raw_token := '';
  end;

  if length(raw_token) > 0 then
    token_digest := encode(digest(raw_token, 'sha256'), 'hex');
    return exists (
      select 1 from public.study_room_members m
      where m.room_id = target_room_id and m.member_token_hash = token_digest
    );
  end if;

  return false;
end;
$$;

-- Enable Row-Level Security on all Study Room tables
alter table public.study_rooms enable row level security;
alter table public.study_room_members enable row level security;
alter table public.study_room_invites enable row level security;
alter table public.study_room_nodes enable row level security;
alter table public.study_room_links enable row level security;
alter table public.study_room_messages enable row level security;

-- Scoped RLS Policies: ONLY verified members of a room can read or mutate its data
drop policy if exists "Room members can view their study room" on public.study_rooms;
create policy "Room members can view their study room"
  on public.study_rooms for select
  using (public.is_study_room_member(id));

drop policy if exists "Room members can update their study room" on public.study_rooms;
create policy "Room members can update their study room"
  on public.study_rooms for update
  using (public.is_study_room_member(id))
  with check (public.is_study_room_member(id));

drop policy if exists "Room members can view co-members" on public.study_room_members;
create policy "Room members can view co-members"
  on public.study_room_members for select
  using (public.is_study_room_member(room_id));

drop policy if exists "Room members can manage room invites" on public.study_room_invites;
create policy "Room members can manage room invites"
  on public.study_room_invites for all
  using (public.is_study_room_member(room_id))
  with check (public.is_study_room_member(room_id));

drop policy if exists "Room members can read and write room nodes" on public.study_room_nodes;
create policy "Room members can read and write room nodes"
  on public.study_room_nodes for all
  using (public.is_study_room_member(room_id))
  with check (public.is_study_room_member(room_id));

drop policy if exists "Room members can read and write room links" on public.study_room_links;
create policy "Room members can read and write room links"
  on public.study_room_links for all
  using (public.is_study_room_member(room_id))
  with check (public.is_study_room_member(room_id));

drop policy if exists "Room members can read and write room chat" on public.study_room_messages;
create policy "Room members can read and write room chat"
  on public.study_room_messages for all
  using (public.is_study_room_member(room_id))
  with check (public.is_study_room_member(room_id));

-- Private Supabase Realtime Authorization (scopes private broadcast/presence channels to room members)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'realtime' and table_name = 'messages'
  ) then
    execute 'alter table realtime.messages enable row level security';
    execute 'drop policy if exists "Scoped private study room realtime" on realtime.messages';
    execute $pol$
      create policy "Scoped private study room realtime"
      on realtime.messages for all
      to authenticated, anon
      using (
        realtime.topic() not like 'study-room:%'
        or exists (
          select 1 from public.study_rooms sr
          where sr.realtime_topic = realtime.topic()
            and public.is_study_room_member(sr.id)
        )
      )
      with check (
        realtime.topic() not like 'study-room:%'
        or exists (
          select 1 from public.study_rooms sr
          where sr.realtime_topic = realtime.topic()
            and public.is_study_room_member(sr.id)
        )
      )
    $pol$;
  end if;
end $$;
