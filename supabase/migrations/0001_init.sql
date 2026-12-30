-- Sojourner: The Sojourner's Log — initial schema and RLS policies

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.stops (
  id text primary key,
  sort_order integer not null,
  title text not null,
  region_name text not null,
  headline text not null,
  narration text not null,
  color text not null,
  longitude double precision not null,
  latitude double precision not null,
  updated_at timestamptz not null default now()
);

create table public.entries (
  id text primary key,
  stop_id text not null references public.stops(id) on delete cascade,
  kind text not null check (kind in ('project','essay','paper','experience','education','idea')),
  file_name text not null,
  title text not null,
  subtitle text not null,
  body_paragraphs text[] not null default '{}',
  metrics jsonb not null default '[]',
  tags text[] not null default '{}',
  period_label text,
  platform text,
  live_url text,
  repo_url text,
  repo_visibility text not null default 'none' check (repo_visibility in ('public','private','none')),
  featured_in_manifest boolean not null default false,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index entries_stop_sort_idx
  on public.entries (stop_id, sort_order)
  where published = true;

create table public.profile_settings (
  id integer primary key default 1 check (id = 1),
  full_name text not null,
  preferred_name text not null,
  role_title text not null,
  tagline text not null,
  location text not null,
  availability text not null,
  bio_paragraphs text[] not null default '{}',
  socials jsonb not null,
  skills jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security on all tables
alter table public.admin_users enable row level security;
alter table public.stops enable row level security;
alter table public.entries enable row level security;
alter table public.profile_settings enable row level security;

-- admin_users: Keeper self-read only (seeded manually via SQL Editor)
create policy "admin_users_self_select"
  on public.admin_users
  for select
  using (user_id = (select auth.uid()));

-- stops: public read, Keeper full CRUD
create policy "stops_public_select"
  on public.stops
  for select
  using (true);

create policy "stops_keeper_insert"
  on public.stops
  for insert
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "stops_keeper_update"
  on public.stops
  for update
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "stops_keeper_delete"
  on public.stops
  for delete
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- entries: public read for published rows, Keeper full CRUD (including drafts)
create policy "entries_public_select"
  on public.entries
  for select
  using (published = true);

create policy "entries_keeper_select"
  on public.entries
  for select
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "entries_keeper_insert"
  on public.entries
  for insert
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "entries_keeper_update"
  on public.entries
  for update
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "entries_keeper_delete"
  on public.entries
  for delete
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- profile_settings: public read, Keeper full CRUD
create policy "profile_settings_public_select"
  on public.profile_settings
  for select
  using (true);

create policy "profile_settings_keeper_insert"
  on public.profile_settings
  for insert
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "profile_settings_keeper_update"
  on public.profile_settings
  for update
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "profile_settings_keeper_delete"
  on public.profile_settings
  for delete
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
