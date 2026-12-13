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
- [ ] Still to add: "Rent a car", and the same buttons on single stops.
- [x] Links and the card carry an "affiliate link" label plus a disclosure line when an id is set.
- [ ] Update Privacy, Terms and the store listings to mention affiliate links, before turning any id on.
- [ ] Track clicks so we can see which placements earn.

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
