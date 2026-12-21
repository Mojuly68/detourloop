# DetourLoop 1.1.0: App Store release kit (20 Dec 2026)

Build: **1.1.0 (36)**, uploaded 20 Dec 2026 from branch `v1.1` (commit 5f4168c), tested on TestFlight by the owner ("test is good").
App Store Connect app 6839385712. SKU: see LISTING.md. China mainland stays excluded (174 of 175, app and purchases).

## What's New (paste into the 1.1.0 version, under 4000 characters)

```
• A "Get a travel eSIM" link on trip pages, with a code for 15% off eSIMs. It is labelled as an affiliate link.
• Labelled tours links next to your stops.
• Better route and place search.
• Small fixes.
```

Rules for this text: no price claims, no "free eSIM", no promise of savings beyond the code. DetourLoop itself stays free, no ads.

## Version page checklist
1. Create version **1.1.0** (Add Version or Platform), attach build **36**.
2. What's New: text above. Promotional text and description can stay as in LISTING.md.
3. App Review contact: the owner's saved contact details (kept out of this repo). **Untick "Sign-in required"** (no login needed).
4. Review note (paste): "1.1 adds labelled affiliate links on trip pages (a travel eSIM link with a discount code, and booking links that appear only when a partner is configured). The links open in the browser; nothing is purchased inside the app. No account is needed. The app has no ads."
5. Availability unchanged (174 regions, China mainland excluded). Do not touch it after "Add for Review", or the draft goes stale.
6. The owner presses **Submit for Review**.

## App Privacy (answers change only if the click counter is on)
The counter is in this build. The table exists on the hosted database (17 Dec migration), so taps ARE counted anonymously. The existing answer in LISTING.md already covers it:

| Data type | Collected | Linked to user | Tracking | Purpose |
|---|---|---|---|---|
| Product Interaction | Yes | No | No | Analytics |

If the 1.0 listing does not yet have "Product Interaction", add it and republish App Privacy **before** adding the version for review. Everything else stays as it is.

## Before release: one migration needs the owner's OK
`supabase/migrations/20261220000000_affiliate_clicks_esim.sql` lets the counter accept the eSIM link. Without it, eSIM taps are rejected silently (nothing breaks, they just aren't counted). Hosted Supabase changes only with the owner's OK; never the TorkVRA project.

## Website text to update (live pages are the owner's upload)
`privacy.html` currently says links are "stays, tours or cars" and names Booking.com, GetYourGuide and Viator. Suggested replacement for the two paragraphs:

> Some trip pages show links to book stays or tours, rent a car or get a travel eSIM on other websites, such as Booking.com, GetYourGuide, Viator or Simbye. A link opens in your browser only when you tap it. Those sites have their own privacy policies. Where we earn a commission, the link is labelled as an affiliate link in the app, and it costs you nothing extra. We receive no personal details about you from these sites.
>
> When you tap a link we earn a commission from, the app adds one to an anonymous counter in our database, so we can see which placements are useful. The count records only the partner (for example Simbye), the kind of link (stays, tours, cars or eSIM) and whether it was on a trip or a stop page. It does not record who you are, your account, your device, your location, the place or the trip, and it is not used to track you or to show you ads.

`terms.html`: change "book stays or tours" to "book stays or tours, rent a car or get a travel eSIM". Add to the support/landing page FAQ: "Does the eSIM code work on phone numbers? No, the code STUDIOVEKTOR15 is for eSIMs only."

## Simbye rules to keep (confirmed by Simbye 20 Dec 2026)
20% group, no end date; STUDIOVEKTOR15 live as an exclusive Awin voucher, may be shown with the 15% discount; eSIMs only (not phone numbers or wallet top-ups), not combinable with other codes; no prices and no "free" claims; no paid search; link labelled as an affiliate link.

## Still pending, none of it blocks 1.1.0
Viator, GetYourGuide and Economy Bookings applications; Plus subscription stays off (`EXPO_PUBLIC_PLUS_ON_SALE` unset); Duo right-edge overlap fix.
