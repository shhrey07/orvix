-- Orvix — Supabase schema
-- Run in your Supabase project SQL editor.

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  media_id bigint not null,
  title text not null,
  poster_path text,
  backdrop_path text,
  vote_average numeric(3,1),
  year text,
  created_at timestamptz not null default now(),
  unique (user_id, media_type, media_id)
);

create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  media_id bigint not null,
  title text not null,
  poster_path text,
  backdrop_path text,
  vote_average numeric(3,1),
  year text,
  created_at timestamptz not null default now(),
  unique (user_id, media_type, media_id)
);

create table if not exists public.history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  media_id bigint not null,
  title text not null,
  poster_path text,
  backdrop_path text,
  vote_average numeric(3,1),
  year text,
  last_seen_at timestamptz not null default now(),
  unique (user_id, media_type, media_id)
);

alter table public.favorites enable row level security;
alter table public.watchlist enable row level security;
alter table public.history enable row level security;

-- Policies: each user can only read/write their own rows
create policy "Users manage own favorites" on public.favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own watchlist" on public.watchlist
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own history" on public.history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Continue watching: playback progress reported by the embedded player
create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  media_id bigint not null,
  season integer,
  episode integer,
  position numeric(12,2) not null default 0,
  duration numeric(12,2) not null default 0,
  percent numeric(5,2) not null default 0,
  progress_key text,
  title text not null,
  poster_path text,
  backdrop_path text,
  vote_average numeric(3,1),
  year text,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

create policy "Users manage own progress" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists favorites_user_idx on public.favorites(user_id);
create index if not exists watchlist_user_idx on public.watchlist(user_id);
create index if not exists history_user_idx on public.history(user_id, last_seen_at desc);
create unique index if not exists progress_user_key_idx on public.progress(user_id, progress_key);
create index if not exists progress_user_idx on public.progress(user_id, updated_at desc);
