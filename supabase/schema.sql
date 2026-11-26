-- ============================================================
-- Open Hop by Robotic Discipline — Supabase Schema (Phase 1)
-- Open-source Postgres + Realtime + Clickable Profiles + Stranger Mode
-- Run once in Supabase SQL Editor.
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. Clickable @handle Profiles (real onboarding + dynamic live activity + Free/Pro tier)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  handle text unique not null check (char_length(handle) between 2 and 24),
  display_name text not null default '',
  role text not null default 'Builder',
  bio text not null default '',
  vibe text not null default 'Building on Open Hop',
  avatar_color text not null default '#d93829',
  avatar_url text default null,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  lamp_bunny_paired boolean not null default false,
  activity_visibility text not null default 'public' check (activity_visibility in ('public', 'friends', 'hidden')),
  current_activity jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 1B. Curated Content Libraries (Public / Friends Only / Private)
create table if not exists public.profile_libraries (
  id text primary key,
  owner_handle text not null,
  title text not null,
  description text not null default '',
  category text not null default 'Inspo',
  visibility text not null default 'public' check (visibility in ('public', 'friends', 'private')),
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 1C. Friends Circle (governs Friends-Only libraries & live activity visibility)
create table if not exists public.profile_friendships (
  id uuid primary key default gen_random_uuid(),
  user_handle text not null,
  friend_handle text not null,
  status text not null default 'accepted' check (status in ('accepted', 'pending')),
  created_at timestamptz not null default now(),
  unique (user_handle, friend_handle)
);

-- 2. Shared Pads / Rooms (Private Group Pads + Stranger Mode Paired Pads)
create table if not exists public.pads (
  id text primary key,
  slug text unique not null,
  name text not null,
  mode text not null default 'group' check (mode in ('solo', 'group', 'stranger')),
  owner_profile_id uuid references public.profiles(id) on delete set null,
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 3. Pad Messages / Group Notes
create table if not exists public.pad_messages (
  id uuid primary key default gen_random_uuid(),
  pad_id text not null references public.pads(id) on delete cascade,
  card_id text not null,
  author_profile_id uuid references public.profiles(id) on delete set null,
  author_handle text not null,
  author_color text not null default '#15549c',
  body text not null,
  reactions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Stranger Mode Matchmaking Queue (max 3 boards per person = 6 shared)
create table if not exists public.stranger_queue (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  handle text not null,
  avatar_color text not null default '#15549c',
  vibe text not null default '',
  boards_preview jsonb not null default '[]'::jsonb,
  status text not null default 'waiting' check (status in ('waiting', 'matched', 'left')),
  matched_room_id text default null,
  matched_with_handle text default null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Indexes for snappy lookups
create index if not exists idx_profiles_handle on public.profiles (lower(handle));
create index if not exists idx_profile_libraries_owner on public.profile_libraries (lower(owner_handle), visibility);
create index if not exists idx_profile_friendships_user on public.profile_friendships (lower(user_handle));
create index if not exists idx_pad_messages_pad_card on public.pad_messages (pad_id, card_id, created_at);
create index if not exists idx_stranger_queue_status on public.stranger_queue (status, updated_at desc);

-- Enable Row Level Security (open collaborative beta policies — tighten as needed)
alter table public.profiles enable row level security;
alter table public.profile_libraries enable row level security;
alter table public.profile_friendships enable row level security;
alter table public.pads enable row level security;
alter table public.pad_messages enable row level security;
alter table public.stranger_queue enable row level security;

drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Anyone can create or update their profile" on public.profiles;
create policy "Anyone can create or update their profile"
  on public.profiles for all using (true) with check (true);

drop policy if exists "Profile libraries collaborative beta access" on public.profile_libraries;
create policy "Profile libraries collaborative beta access"
  on public.profile_libraries for all using (true) with check (true);

drop policy if exists "Profile friendships collaborative beta access" on public.profile_friendships;
create policy "Profile friendships collaborative beta access"
  on public.profile_friendships for all using (true) with check (true);

drop policy if exists "Pads are viewable and editable by room participants" on public.pads;
create policy "Pads are viewable and editable by room participants"
  on public.pads for all using (true) with check (true);

drop policy if exists "Pad messages are collaborative" on public.pad_messages;
create policy "Pad messages are collaborative"
  on public.pad_messages for all using (true) with check (true);

drop policy if exists "Stranger queue is active for live matchmaking" on public.stranger_queue;
create policy "Stranger queue is active for live matchmaking"
  on public.stranger_queue for all using (true) with check (true);

-- Enable Supabase Realtime publications for live sync
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'profile_libraries'
  ) then
    alter publication supabase_realtime add table public.profile_libraries;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'pads'
  ) then
    alter publication supabase_realtime add table public.pads;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'pad_messages'
  ) then
    alter publication supabase_realtime add table public.pad_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'stranger_queue'
  ) then
    alter publication supabase_realtime add table public.stranger_queue;
  end if;
end $$;
