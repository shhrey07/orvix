-- Deterministic progress keys for shared Orvix/AniOrvix Continue Watching.
-- Each movie and TV episode now has an independent row.

alter table public.progress
  add column if not exists progress_key text;

update public.progress
set progress_key = case
  when media_type = 'tv' and season is not null and episode is not null
    then 'tv:' || media_id::text || ':s' || season::text || 'e' || episode::text
  else media_type || ':' || media_id::text
end
where progress_key is null;

alter table public.progress
  alter column progress_key set not null;

alter table public.progress
  drop constraint if exists progress_user_id_media_type_media_id_key;

create unique index if not exists progress_user_key_idx
  on public.progress(user_id, progress_key);

create index if not exists progress_updated_idx
  on public.progress(updated_at desc);
