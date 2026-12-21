-- Allow the Simbye eSIM link in the anonymous affiliate click counter (20 Dec 2026).
-- The first migration (17 Dec, already applied) only allowed stays, tours and cars; an eSIM tap would be rejected silently.
-- Still anonymous: partner, kind and screen only. NOT applied yet: needs the owner's OK before it runs on the hosted project.
alter table public.affiliate_clicks drop constraint if exists affiliate_clicks_kind_check;
alter table public.affiliate_clicks add constraint affiliate_clicks_kind_check check (kind in ('stays', 'tours', 'cars', 'esim'));
