-- DetourLoop Plus prices (22 Dec 2026): $2.99 a month, $19.99 a year.
-- Display only: on iPhone and Android the store's price is what the app shows and charges.
update public.app_config
set value = jsonb_set(jsonb_set(value,
      '{plus,price}', '2.99'::jsonb),
      '{annual,price}', '19.99'::jsonb),
    updated_at = now()
where key = 'plans';
