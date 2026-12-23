# DetourLoop Plus: launch kit (prepared 22 Dec 2026)

Decided 22 Dec 2026: **$19.99 a year with a 7-day free trial, $2.99 a month.** Replay templates stay free.
Nothing here is live yet. `LISTING.md` still describes the free app that is on sale now.

## Done in the stores (22 Dec 2026)
**App Store Connect** (steps below, item 1): yearly $19.99 with a free first week (from 22 Dec 2026, no end date), monthly $2.99, both 174 of 175 regions (China mainland removed). Both "Prepare for Submission"; nothing submitted.

**Google Play** (item 2): `annual` $19.99 and `monthly` $2.99 saved. Offer `trial-7d` (free trial, 1 week, never had this subscription) saved on `annual` as **Draft**. Both base plans are still **Inactive**.

Still to do in the two consoles:
- Play: activate `monthly`, `annual` and `trial-7d` before the purchase test (step 6 on Android).
- Play: subscription name, description and benefits (below) are not entered; the names still read "DetourLoop Plus Annual" / "Monthly".
- App Store wording: DONE. Both subscriptions have the names and description below (checked after a reload).
- App Store: the review screenshot for each subscription (step 6).

## IDs
| What | Value |
|---|---|
| App bundle / package | `com.detourloop.app` (App Store Connect app 6839385712) |
| Monthly SKU | `detourloop_monthly` (Play: `detourloop_monthly:monthly`) |
| Yearly SKU | `detourloop_annual` (Play: `detourloop_annual:annual`) |
| RevenueCat | entitlement `plus`, offering `default`, packages `$rc_monthly` and `$rc_annual` |

## Order of steps
1. **App Store Connect, subscriptions** (values below). Do not submit yet.
2. **Google Play, base plans and trial offer** (values below).
3. **RevenueCat:** check the `default` offering still holds both packages. Nothing new to create.
4. **Database prices:** apply `supabase/migrations/20261222000000_plus_prices.sql` (production, needs your OK).
5. **Build switch:** add `EXPO_PUBLIC_PLUS_ON_SALE: "1"` under `vars:` of `ios-testflight` in `codemagic.yaml`, set app.json to 1.2.0, build.
6. **On your iPhone (TestFlight):** buy with a sandbox account, check the trial wording, Restore purchases, cancel. Screenshot the Plus screen: that is the App Review screenshot for both subscriptions.
7. **Website:** `python store/make_plus_pages.py`, save the live pages to `_archive/`, upload `store/website-plus/`, clear the cache.
8. **App Privacy, listing text, review notes** (below), then submit 1.2.0 **with both subscriptions attached** (a first subscription has to go with an app version).

Android follows the same switch in `android-play` once Play has the offer.

Check in App Store Connect → Business that the Paid Apps agreement is active.

## App Store Connect
Group: **DetourLoop Plus**. Availability: the same 174 regions as the app, **China mainland excluded**.

| | Monthly | Yearly |
|---|---|---|
| Display name (30) | `DetourLoop Plus Monthly` | `DetourLoop Plus Yearly` |
| Description (45) | `Light & sky, time picker and more AI plans` | `Light & sky, time picker and more AI plans` |
| Price (US) | $2.99 | $19.99 |
| Introductory offer | none | Free, 1 week, new subscribers |

Review note for each subscription:
```
Open Profile → Plan, or open a trip, tap the "Light & sky" tab and then "See Plus". The screen lists what Plus adds and has Restore purchases.
```

## Google Play
| | Monthly | Yearly |
|---|---|---|
| Base plan | `monthly`, $2.99 | `annual`, $19.99 |
| Offer | none | free trial, 1 week, "new customer acquisition: never had this subscription" |

Subscription name: `DetourLoop Plus` · Description: `Light, weather, a spare-time stop picker and more AI.`
Benefits (40 each): `Golden hour and arrival weather` · `Stops that fit your spare hours` · `40 AI trip plans a month` · `AI place notes, answers and stories`

Also: content rating questionnaire → digital purchases **Yes**.

## Listing text changes
- Promotional text (170): `Plan a route, then find real viewpoints, small towns and hidden stops worth a detour. Save every spot with your photos and replay the trip as a story. No ads.`
- Play short description (80): `Find real spots worth filming along your route. No ads, no sign-up.`
- Price stays **Free** (with in-app purchases).
- Add this block to the end of the description. Apple needs the two links.

```
DETOURLOOP PLUS (optional subscription)
• Golden hour, sunset and arrival weather for every stop
• Got time to spare? Stops that fit the hours you have
• 40 AI trip plans a month (free has 3)
• AI notes on places, trip answers and Replay stories, up to 25 a day

Monthly or yearly, with the price shown before you buy. The yearly plan starts with a 7-day free trial for new subscribers. Subscriptions renew automatically unless cancelled at least 24 hours before the period ends; manage them in your account settings.

Terms of use: https://studio-vektor.com/detourloop/terms.html
Privacy policy: https://studio-vektor.com/detourloop/privacy.html
Apple licence agreement: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
```
(Play copy: drop the Apple licence line.)

- What's new:
```
Plan around the light: golden hour, sunset and the weather for when you arrive at each stop. Got time to spare? Get stops that fit it. Both come with the new, optional DetourLoop Plus. Everything that was free is still free.
```

## Privacy answers
- **App Store, App Privacy:** add **Purchases → Purchase History**: collected, linked to the user, purpose App Functionality, not used for tracking. Everything else stays.
- **Play, Data safety:** add **Financial info → Purchase history**: collected, not shared, purpose App functionality, optional.

## Review notes
In the notes in `LISTING.md`, replace "no in-app purchases, no subscriptions" with nothing, and add:
```
DetourLoop Plus is an auto-renewable subscription, monthly or yearly; the yearly plan has a 7-day free trial for new subscribers. See it in Profile → Plan, or open a trip, tap "Light & sky" and "See Plus". Plus adds the Light & sky tab (golden hour and arrival weather per stop), "Got time to spare?" on a trip's Places tab, 40 AI trip plans a month instead of 3, and up to 25 other AI requests a day. Replay and all its templates stay free. Restore purchases is on the Plus screen.
```

## Before charging, still open
- Place search uses the public OpenStreetMap (Overpass) servers, which are fair-use only. Fine at launch size; move to a paid or own server if use grows.
- Light & sky, the time picker and the Plus screen have not been run on a phone or signed in against the live server.
