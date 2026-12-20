-- Affiliate click counts (17 Dec 2026): which placements earn. ANONYMOUS by design: no user id, no place, no trip.
-- Only taps on affiliate-labelled links are counted. The app can insert; nobody can read through the API
-- (read it in the Supabase dashboard / SQL editor). Not applied yet: needs the owner's OK and an update to the
-- App Privacy and Data safety answers (product interaction, not linked to the user, not used for tracking).
create table if not exists public.affiliate_clicks (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  partner text not null check (char_length(partner) between 1 and 60),
  kind text not null check (kind in ('stays', 'tours', 'cars', 'esim')),
  surface text not null check (surface in ('trip', 'stop'))
);

alter table public.affiliate_clicks enable row level security;

drop policy if exists affiliate_clicks_insert on public.affiliate_clicks;
create policy affiliate_clicks_insert on public.affiliate_clicks for insert to anon, authenticated with check (true);

grant insert on public.affiliate_clicks to anon, authenticated;
