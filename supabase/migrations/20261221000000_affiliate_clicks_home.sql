-- Count taps on the home-screen Simbye banner too (21 Dec 2026).
-- The 17 Dec migration (applied) only allowed the screens 'trip' and 'stop'; a 'home' tap would be rejected silently.
-- Still anonymous: partner, kind and screen only. NOT applied yet: needs the owner's OK before it runs on the hosted project.
alter table public.affiliate_clicks drop constraint if exists affiliate_clicks_surface_check;
alter table public.affiliate_clicks add constraint affiliate_clicks_surface_check check (surface in ('trip', 'stop', 'home'));
