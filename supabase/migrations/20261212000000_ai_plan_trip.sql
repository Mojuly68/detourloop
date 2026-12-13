-- "Plan it for me" (12 Dec 2026): AI builds a trip from real map places.
-- Cost controls, all editable in app_config without a deploy:
--   * a monthly allowance of AI plans per plan tier (free gets a small sample while the app is free),
--   * a global ceiling on AI calls per day, so a bug or abuse can never run up the bill.
-- Pair with a hard monthly spending limit on the AI provider account.

alter table public.ai_usage add column if not exists plans int not null default 0;

update public.app_config
set value = jsonb_set(jsonb_set(jsonb_set(value,
      '{free,ai_plans_per_month}', '3'::jsonb),
      '{plus,ai_plans_per_month}', '40'::jsonb),
      '{annual,ai_plans_per_month}', '40'::jsonb),
    updated_at = now()
where key = 'plans';

insert into public.app_config (key, value)
values ('ai_limits', '{"global_calls_per_day": 3000}'::jsonb)
on conflict (key) do nothing;

-- Total AI calls across all users today (service role only).
create or replace function public.ai_calls_today() returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(calls), 0)::int from public.ai_usage where day = current_date;
$$;
revoke all on function public.ai_calls_today() from public, anon, authenticated;
grant execute on function public.ai_calls_today() to service_role;
