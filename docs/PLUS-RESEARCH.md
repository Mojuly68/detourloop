# DetourLoop Plus at $19.99 a year: App Store research and proposal

Written 22 Dec 2026. Nothing here is built or decided.

## How this was checked

- US App Store search (Apple's public search API), about 380 apps across road-trip, planner, audio-tour, weather, journal, photo-light and travel-video searches.
- Store pages of 21 competitors for in-app purchase prices.
- Recent public reviews of 16 apps; 887 of them rated 3 stars or lower.
- Limits: US store only, recent reviews only, complaint counts are keyword matches (one review can count twice), and a feature missing from a store description may still exist in the app.

## What competitors charge (from their store pages)

Some list several price points under one plan (tests or older prices), so ranges are shown.

| App | Ratings | Paid price |
|---|---|---|
| Roadtrippers | 4.6 (62k) | $35.99 / $49.99 / $59.99 a year |
| Wanderlog | 4.9 (37k) | $31.99 to $59.99 a year |
| TripIt Pro | 4.8 (315k) | $48.99 a year |
| Tripsy | 4.7 (6k) | $39.99 to $59.99 a year |
| Polarsteps Plus | 4.9 (10k) | $34.99 to $44.99 a year |
| Autio (audio stories) | 4.8 (4k) | $19.99 to $49.99 a year; 14 and 30 day passes $14.99 to $29.99 |
| Weather on the Way | 4.8 (21k) | $19.99 to $20 a year |
| Drive Weather | 4.7 (13k) | $19.99 listed; $44.99 a year for Pro+ |
| TravelAnimator (route videos) | 4.6 (1k) | $22 to $24.99 a year |
| inRoute | 4.6 (11k) | $59.99 a year |

$19.99 is under every general trip planner above.

## What people complain about (reviews of 3 stars or lower)

| Theme | Reviews mentioning it (of 887) |
|---|---|
| Price, paywall, trial or renewal | 231 |
| Crashes, bugs, slowness | 93 |
| Sign-in and accounts | 53 |
| Outdated or wrong places | 35 |
| Weather | 33 |
| CarPlay | 30 |
| Sharing with others | 30 |
| Sending the route to Apple or Google Maps | 29 |

Roadtrippers: 74 of its 150 low reviews mention price or paywall, many about surprise renewals and trouble cancelling.

## Gaps DetourLoop can fill

| Feature | What exists elsewhere | Running cost | Size |
|---|---|---|---|
| **Plan around the light**: arrival time at each stop, sunset and golden hour there, "leave by 4:10 to catch it" | Weather on the Way and inRoute mark sunrise and sunset on a route. No planner found that schedules the day around golden hour | None (worked out on the phone) | Small to medium |
| **Weather when you get there**, per stop | Sold as whole apps at about $20 a year; Roadtrippers and Wanderlog store pages do not mention it | Already paid (Open-Meteo). Forecast reaches 16 days | Small |
| **Day-by-day road plan**: max driving per day, overnight town, change the start date once and everything moves | Tripsy and others do day plans; a Roadtrippers reviewer complains of editing dates stop by stop | None; the overnight town can carry the hotel affiliate link | Medium |
| **Export the Replay as a real video** | A gap in our app, not the market: Polarsteps and TravelAnimator have it | None if built on the phone; a server if the render worker is used | Large |
| **Offline trip pack**: stops, photos, notes, directions | Roadtrippers, Wanderlog, Roadie, Tripsy all advertise offline | None; offline map tiles are a much bigger job | Medium |
| **Drive-by stories** read aloud from Wikipedia text (later) | Autio $19.99 to $49.99 a year; reviewers report stories not auto-playing and dislike AI voices | None (phone's own voice); foreground only | Medium |

Not worth chasing: campgrounds and RV (big incumbents), flight tracking, live gas prices (needs paid data), expense splitting, CarPlay for now.

## Proposed split

**Free stays free:** planning, finding places, the map, adding stops, photos and notes, Replay preview, sharing, and the planned in-app directions. Nothing that is free today moves behind the paywall.

**Plus, $19.99 a year:** video export and premium looks, golden-hour planner, weather along the route, day-by-day plan, offline trip pack, 40 AI plans a month (3 free).

**Price setup:** $19.99 a year with a 7-day trial, $2.99 a month. Today the code and Play products are $2.29 a month and $24 a year, so changing means store products, `DEFAULT_PLANS` and the `app_config` row (a production change, needs the owner's OK).

**Optional:** a 30-day "Trip pass" (about $7.99) that does not renew. It answers the biggest complaint above, but needs extra code because RevenueCat does not expire one-off purchases by itself.

## Numbers

- $19.99 is about $16.99 after Apple's 15% (Small Business Program; check enrolment, otherwise 30%).
- Weather $29 a month plus the $15 AI cap is up to $528 a year, about 31 yearly subscribers.
- RevenueCat 2026, all categories (not travel only): freemium apps convert a median 2.1% of downloads to paid by day 35, and keep 28% of yearly subscribers after a year. At 2.1%, 31 subscribers needs about 1,500 downloads.
- DetourLoop shows 0 ratings on the US store today (public lookup, version 1.1.0). Getting downloads is the bigger job.

## Suggested order

1. Golden hour and weather at arrival (small, data already paid for, fits "Find spots worth filming").
2. Day-by-day plan.
3. Video export.
4. Turn Plus on once 1 to 3 work on a real phone.
5. Offline pack and drive-by stories later.

## Further ideas people could pay for

Checked against the same store descriptions, so "none seen" is not proof that nobody has it.

1. **"I have 2 spare hours"**: pick the stops that fit the time and still arrive before sunset. None seen among trip planners. No running cost; uses the Light & sky timing.
2. **Shot list per stop**, ticked off on site. No scanned app mentions a shot list.
3. **Where the sun will be** at arrival. Photo-planning apps do it; no trip planner seen.
4. **"Drive my route" links** followers open in the app. Helps downloads; needs web hosting.
5. **Printed trip book or route poster** (one-time purchase). Printed books have been Polarsteps' main income (https://www.peecho.com/case-studies/polarsteps).
6. **Drone check per stop**: pointer to official sources only (legal risk). Last.

## Built so far

22 Dec 2026, on branch v1.1, uncommitted, both **Plus only** (hidden while `PLUS_ON_SALE` is off):

- "Light & sky" tab: arrival time, forecast and golden hour per stop; "Be here at golden hour" sets the start time. The `weather` function with its `hourly` option is deployed (v4).
- "Got time to spare?" card on the Places tab: up to four places that fit the chosen time (extra drive plus visit), in daylight, then adds them. Plans from the trip's start, not the current position. Visit times are per category; opening hours and traffic are not checked.

## Before charging

- Place search along the route (Overpass) runs on free public servers meant for light use. Self-host or pay.
- App Store subscriptions need the new price and an App Review screenshot.
- Update listing text, Terms and Privacy ("free" becomes "free to use, Plus optional").

Source for benchmarks: https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026
