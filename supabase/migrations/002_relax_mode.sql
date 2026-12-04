-- Grounded — Break / Gaming Mode columns on profiles + realtime sync
alter table public.profiles
  add column if not exists relax_mode boolean not null default false,
  add column if not exists relax_started_at timestamptz,
  add column if not exists relax_interval_minutes integer not null default 60,
  add column if not exists auto_detect_fullscreen_games boolean not null default false;

do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception
  when duplicate_object then null;
end $$;
