-- Grounded — Initial Supabase Postgres Schema
-- Run this in your Supabase SQL Editor when enabling cloud sync.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  xp integer not null default 0,
  low_battery_mode boolean not null default false,
  active_theme text not null default 'calm-glass',
  active_sound_pack text not null default 'soft-chimes',
  cooldown_minutes integer not null default 25,
  idle_return_minutes integer not null default 10,
  api_token text not null default '',
  distraction_rules jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.habits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text not null default 'build',
  time_bucket text not null default 'anytime',
  schedule_type text not null default 'daily',
  weekdays integer[] not null default '{0,1,2,3,4,5,6}',
  weekly_target integer not null default 3,
  interval_days integer not null default 1,
  minimum_label text not null,
  standard_label text not null,
  bonus_label text,
  tiny_first_step text not null,
  replacement_action text,
  archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id text not null references public.habits(id) on delete cascade,
  date_key text not null,
  level text not null,
  xp_earned integer not null default 0,
  note text,
  completed_at timestamptz not null default now()
);

create table if not exists public.brain_dumps (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.api_tokens (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  token_hash text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.brain_dumps enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.api_tokens enable row level security;

-- Owner-only Policies
create policy "profiles_owner" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "habits_owner" on public.habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "habit_logs_owner" on public.habit_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "brain_dumps_owner" on public.brain_dumps
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "push_subscriptions_owner" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "api_tokens_owner" on public.api_tokens
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Realtime sync across PC & iOS
alter publication supabase_realtime add table public.habits;
alter publication supabase_realtime add table public.habit_logs;
alter publication supabase_realtime add table public.brain_dumps;

-- Table privileges for Supabase roles
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.habits,
  public.habit_logs,
  public.brain_dumps,
  public.push_subscriptions,
  public.api_tokens
to authenticated;

grant all on table
  public.profiles,
  public.habits,
  public.habit_logs,
  public.brain_dumps,
  public.push_subscriptions,
  public.api_tokens
to service_role;
