-- Grounded — Break / Gaming Mode columns on profiles
alter table public.profiles
  add column if not exists relax_mode boolean not null default false,
  add column if not exists relax_started_at timestamptz,
  add column if not exists relax_interval_minutes integer not null default 60,
  add column if not exists auto_detect_fullscreen_games boolean not null default false;
