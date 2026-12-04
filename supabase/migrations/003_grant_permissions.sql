-- Grounded — Grant table access to authenticated & service_role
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
