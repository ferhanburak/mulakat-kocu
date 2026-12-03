-- Daily allowance for AI grading (the grade-answers Edge Function): finished reports and live
-- interview turns are counted separately.
-- Only the function, with the service role, reads or changes it; the app has no access.
create table public.ai_grading_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  kind text not null check (kind in ('report', 'turn')),
  requests integer not null default 0,
  primary key (user_id, day, kind)
);

alter table public.ai_grading_usage enable row level security;
revoke all on table public.ai_grading_usage from anon, authenticated;

-- Counts one request and says whether it is within today's limit.
create or replace function public.take_ai_grading(p_user uuid, p_kind text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  insert into public.ai_grading_usage (user_id, day, kind, requests)
  values (p_user, current_date, p_kind, 1)
  on conflict (user_id, day, kind) do update set requests = public.ai_grading_usage.requests + 1
  returning requests into n;
  return n <= p_limit;
end;
$$;

revoke all on function public.take_ai_grading(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.take_ai_grading(uuid, text, integer) to service_role;
