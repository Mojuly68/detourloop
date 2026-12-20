# DetourLoop: plan to make it profitable

Written 12 Dec 2026. The app is free for everyone today (`PLUS_ON_SALE` is off). Rules that stay: no fake data, honest "AI-generated" labels, no keys in the app, Roboto only.

## Phase 0: Foundations (before charging anyone)
- [ ] Get a commercial Open-Meteo plan (the free API is non-commercial only).
- [ ] Replace the public Overpass, Photon and OSRM servers with a paid or self-hosted option, or confirm usage stays within fair use.
- [ ] Confirm "© OpenStreetMap contributors" shows in the app.
- [ ] Set the AI key in Supabase and choose a small, cheap model. Keep every AI call on the server (Edge Function), never in the app.
- [x] Add a per-user monthly AI cap and a global daily ceiling (code + migration `20261212000000_ai_plan_trip.sql`, written 12 Dec; not yet applied). Still to do by hand: a hard monthly spending limit on the AI provider account.
- [ ] Add basic analytics for installs, trips created and AI use (privacy-friendly, in the App Privacy and Data safety answers).

## Phase 1: Affiliate links (earn with no paywall)
- [ ] Sign up for partner programs: hotels (Booking.com or similar), tours (GetYourGuide, Viator, Tiqets), car rental.
- [x] Trip page has a "Planning to stay or book?" card: stays (Booking.com) and tours (GetYourGuide or Viator), searched for the trip's place and dates. Built 13 Dec, not yet phone-tested. Ids come from `EXPO_PUBLIC_AFF_*` (see `.env.example`); with none set the links are plain and unlabelled.
- [x] "Rent a car" on the trip card and "Tours near here" on each itinerary stop (17 Dec, branch v1.1, typechecks, not phone-tested). The car link appears only when `EXPO_PUBLIC_AFF_CARS_URL` is set (tracking URL from the programme you join, with `{place}` in it), because a plain car link earns nothing.
- [x] Links and the card carry an "affiliate link" label plus a disclosure line when an id is set.
- [ ] Update Privacy, Terms and the store listings to mention affiliate links, before turning any id on.
- [x] Click tracking written (17 Dec): `trackAffiliateClick`, anonymous (partner, kind, screen only; plain links never counted), table `affiliate_clicks` in migration `20261217000000_affiliate_clicks.sql`. NOT applied. Needs the owner's OK, and the App Privacy and Data safety answers updated (product interaction, not linked, no tracking) before it ships.

## Phase 2: AI features (these justify a paid plan)
- [x] **Plan it for me** (built 12 Dec, not yet deployed or phone-tested): a typed request ("a relaxed day out, 3 stops, a beach") becomes a real route built from real places. Headline feature.
- [ ] **Smart detours:** suggest the best stops worth the extra miles, with a one-line reason each.
- [ ] **Replay story captions:** turn a finished trip into a short written story for the Replay video.
- [ ] **Audio guide per stop:** short spoken blurb from the Wikipedia text already shown.
- [ ] **Photo to place:** identify a place from a photo and offer to plan a visit.
- [ ] **Trip chat:** questions about a saved trip (kid-friendly? what to pack?).
- Every AI result carries an "AI-generated" label. Without a key the app says so; it never fakes AI output.

## Phase 3: Plus subscription
- [ ] Keep everything that is free today free. Plus holds only: AI features beyond a free monthly sample, and Replay video templates.
- [ ] Price: start at $2.99/month and $24/year; test a one-time option.
- [ ] Reactivate the Play base plans (`detourloop_monthly`, `detourloop_annual`), re-check App Store subscriptions, confirm RevenueCat entitlement `plus` and webhook.
- [ ] Turn on `PLUS_ON_SALE`, restore the Plan row and paywall, update Terms, Privacy and listing text (the pages currently say the app is free).
- [ ] Add restore purchases and clear cancel instructions.

## Phase 4: One-time packs
- [ ] Replay template packs and themed route packs ($1.99 to $4.99).
- [ ] Offline trips, if offline maps are practical.

## Phase 5: Growth (income depends on users)
- [ ] Finish store listings: screenshots, description, App Privacy, age rating, Data safety.
- [ ] Complete the Google Play closed test (12 testers, 14 days) before production.
- [ ] Ask for ratings after happy moments (already built).
- [ ] Share cards and Replay videos that carry the DetourLoop name and a link.
- [ ] Sponsored places (clearly labelled) once there are enough users.

## Measure
- Installs, weekly active users, trips created per user.
- Affiliate clicks and bookings; AI use per user; free-to-Plus conversion; AI cost per user versus Plus revenue.

## Open items already known
- Delete the old email test account in Supabase.
- Faroe Islands card shows a flag instead of a photo.
- App Store Connect listing and Play listing are not finished.

## 1.1 release: what only the owner can do (17 Dec 2026)
Scope chosen 17 Dec: Plus + AI + affiliates, Plus stays $2.29 a month ($24 a year). Free-first launch is done; this is the profit version.
- [ ] Join Booking.com, GetYourGuide or Viator (and a car-rental programme); give the public ids. They go in `EXPO_PUBLIC_AFF_*` (Codemagic group `detourloop_public`).
- [ ] Owner OK to apply the migrations on the hosted Supabase (`20261208` AI limits, `20261212` plan-trip limits, `20261217` affiliate clicks).
- [ ] Set the AI key in Supabase secrets and a hard monthly spending limit on the AI provider account, before any AI is on.
- [ ] Open-Meteo commercial plan; paid or self-hosted Overpass, Photon and OSRM (Phase 0), before charging.
- [ ] App Store Connect: App Review screenshot for `detourloop_annual` and `detourloop_monthly` (both "Missing Metadata"); Play base plans active; RevenueCat offering live.
- [ ] Update Privacy, Terms, Support and both store listings (affiliate links, Plus, click counts), then App Privacy and Data safety. Site upload needs the owner's OK.
- [ ] Then: `EXPO_PUBLIC_PLUS_ON_SALE=1` in the 1.1 build only.
- [ ] Simbye eSIM (Awin, joined 20 Dec 2026, 20% group): set `EXPO_PUBLIC_AFF_ESIM_URL` to the Awin tracking link. Code STUDIOVEKTOR15 (15% off eSIMs only) may be shown in the app only after Simbye confirms the voucher in Awin. No prices or "free" claims, no phone-number copy.
- Duo: the right-edge status strip overlap fix still needs one more probe run to read the real safe-area values on a Duo (see DUO-PLAN.md).
