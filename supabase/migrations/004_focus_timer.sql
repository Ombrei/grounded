-- Grounded — Study / Focus Timer state & session log
alter table public.profiles
  add column if not exists focus_timer jsonb;

create table if not exists public.focus_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key text not null,
  intention text not null default '',
  duration_minutes integer not null default 25,
  linked_habit_id text,
  xp_earned integer not null default 0,
  completed_at timestamptz not null default now()
);

alter table public.focus_sessions enable row level security;

drop policy if exists "focus_sessions_owner" on public.focus_sessions;
create policy "focus_sessions_owner" on public.focus_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on table public.focus_sessions to authenticated;
grant all on table public.focus_sessions to service_role;

do $$
begin
  alter publication supabase_realtime add table public.focus_sessions;
exception
  when duplicate_object then null;
end $$;
