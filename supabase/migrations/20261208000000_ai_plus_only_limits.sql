-- AI is a Plus perk and must stay cheap (8 Dec 2026).
-- Free: no AI requests (map-data suggestions only, labelled "From map data - not AI").
-- Plus: 25 AI requests a day. At about $0.002 per request that is under $1.50 a month worst case per user,
-- below the $2.29 monthly price. Raise only after checking real usage in OpenAI's dashboard.
-- Pair with a hard monthly spending limit in OpenAI (Settings > Limits) before setting OPENAI_API_KEY.
update public.app_config
set value = jsonb_set(jsonb_set(jsonb_set(value,
      '{free,ai_discoveries_per_day}', '0'::jsonb),
      '{plus,ai_discoveries_per_day}', '25'::jsonb),
      '{annual,ai_discoveries_per_day}', '25'::jsonb),
    updated_at = now()
where key = 'plans';
