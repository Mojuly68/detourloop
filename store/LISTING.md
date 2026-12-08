# DetourLoop — store listing kit (drafted 8 Dec 2026)

DetourLoop is **free for everyone, no ads, no in-app purchases** (Plus switched off in eb5c4fb).
Everything below describes only what works in the build that ships. Re-check it before every submission.

URLs (live): Support https://studio-vektor.com/detourloop/ · Privacy https://studio-vektor.com/detourloop/privacy.html · Terms https://studio-vektor.com/detourloop/terms.html
Bundle / package: `com.detourloop.app` · Contact: mo.elkhalloufi@studio-vektor.com · Seller: Studio Vektor

---

## Text (character limits checked by `check_lengths.py`)

### Name
- App Store name (30): `DetourLoop`
- Play title (30): `DetourLoop: Road Trip Planner`

### App Store
- Subtitle (30): `Real places along your route`
- Promotional text (170): `Plan a trip, then see real places worth a detour along the way, with photos and a short story for each. Free, no ads, no sign-up.`
- Keywords (100): `road trip,route planner,travel,scenic drives,detour,stops,itinerary,hidden gems,nearby,journal`
- Category: Primary **Travel**, secondary **Navigation** (or Lifestyle)
- Copyright: `2026 Studio Vektor`
- Age rating: **4+** (see questionnaire below)
- Price: Free, all territories you want (US first)
- Review contact: your name, phone, email

### Google Play
- Short description (80): `Find real places worth a detour along your route. Free, no ads, no sign-up.`
- Category: **Travel & Local** · Tags: Travel, Maps & Navigation · Contact email + website as above

### Description (App Store and Play, ≤ 4000)

```
DetourLoop finds real places worth a detour along your route, then turns the trip into a story you can replay.

Tell it where you are going, or just where you are. DetourLoop looks along the way for scenic spots, viewpoints, nature, food, small towns and landmarks, shows each one with a photo and a short description, and lets you add the ones you like as stops. Your route and travel time update as you go.

PLAN
• Start from anywhere to anywhere, or leave the destination open and just explore
• Choose what you like (scenic drives, nature, food, history and more) and how you like to travel
• Set how far off your route you are happy to go, in miles or kilometers
• See the real route and drive time, with and without your stops

DISCOVER
• Real places from OpenStreetMap and Wikipedia, never invented ones
• Photos and descriptions with the author and licence one tap away
• Save places for a future trip, skip the ones you don't want

EXPLORE
• A live map of your trip while the app is open
• Places near you right now, and a Guide that answers questions about them using real map data
• Add notes and photos as you go, saved to the right spot

REPLAY
• Add your photos and DetourLoop drafts a story of the journey that you can edit
• Watch your route and stops play back as a short film, right in the app

YOURS
• No ads, no tracking, no account needed to start
• Sign in with Apple on iPhone to keep your trips if you change phones
• Export or delete everything from your Profile whenever you like

Places, hours and travel times come from public sources and can be out of date. Check before you go, and never use the app while driving.

Map data © OpenStreetMap contributors. Place text and photos from Wikipedia and Wikimedia Commons under their licences (see Credits in the app). Weather by Open-Meteo.
```

(Android note: Sign in with Apple is iPhone-only; on Android the app starts as a guest. Remove that bullet line from the Play copy: "Sign in with Apple on iPhone…" → drop it.)

### What's new (first version)
`First release.`

---

## App Store Connect: App Privacy answers

Free app, no tracking, no ads, no analytics, no RevenueCat contact. Data is used only to run the app. **Nothing is used for tracking.**

| Data type | Collected? | Linked to user | Purpose | Why |
|---|---|---|---|---|
| Precise Location | Yes | Yes | App Functionality | Notes saved with the place they were written; position sent to map/place/weather services to return results |
| Photos or Videos | Yes | Yes | App Functionality | Trip photos uploaded to private storage |
| Other User Content | Yes | Yes | App Functionality | Trip notes, captions, replay text, saved places |
| User ID | Yes | Yes | App Functionality | Guest account ID / Apple user ID |
| Name | Yes | Yes | App Functionality | Only if you use Sign in with Apple |
| Email Address | Yes | Yes | App Functionality | Only if you use Sign in with Apple (may be a private relay address) |
| Purchases, Financial, Contacts, Browsing/Search history, Diagnostics, Usage, Identifiers (IDFA) | No | | | |

Tracking: **No.** Privacy policy URL: the Privacy URL above.

## App Store Connect: other forms
- **Age rating questionnaire:** all "None" / "No" (no violence, no mature content, no gambling, no user-generated content shared with others, **Unrestricted Web Access: No**: links open in the browser). Result 4+.
- **Content rights:** the app shows third-party content (Wikipedia, Wikimedia Commons, OpenStreetMap) used under their open licences and credited in the app. Answer **Yes, it contains third-party content, and I have the rights** (open licences).
- **Export compliance:** the app only uses standard HTTPS: `ITSAppUsesNonExemptEncryption` is already `false` in app.json.
- **Sign in with Apple:** offered optionally and works; no other third-party login, so no extra rule applies.
- **Account deletion:** Profile → Delete account (in-app, permanent). Required by guideline 5.1.1(v): present.
- **Subscriptions / In-App Purchases:** none. Leave the two drafted subscriptions out of the submission; do not submit them.
- **Support URL / Marketing URL / Privacy URL:** the live URLs at the top.

### Review notes (paste into App Review Information → Notes)
```
DetourLoop is a free road-trip and travel-discovery app. No account or sign-in is needed: the app starts with a private guest account. Sign in with Apple is optional (Profile → Account) and only keeps your trips if you change phones.

How to try it: tap "Begin your first adventure", pick any interests, then Start exploring. On Discover tap "Plan a trip", enter a start and a destination (for example San Francisco to Santa Barbara), and tap Plan. Add suggested places as stops. The Explore tab shows the map, nearby places and the Guide. The Replay tab lets you play a recap of a trip.

Location: the app asks for location only while in use (Nearby, Use my location, Explore) and never tracks in the background. Photos: only when you choose to add trip photos.

External services (public, no keys needed): OpenStreetMap (places, routing, search), OpenFreeMap (map tiles), Wikipedia and Wikimedia Commons (descriptions and photos, with licence credits in the app), Open-Meteo (weather). Our backend is Supabase (accounts and saved trips). No ads, no tracking, no analytics, no in-app purchases, no subscriptions. Available in all regions; no regulated content. Delete account: Profile → Delete account.
```

Apple often asks new apps for a **screen recording from a real iPhone starting at launch** (Guideline 2.1, as with your other apps). Record one now (Home Screen → launch → plan a trip → add a stop → Explore → Profile → Delete account screen) and attach it with the submission to avoid a round trip.

---

## Google Play Console answers

**App content**
- Privacy policy: the Privacy URL · Ads: **No** · App access: **All functionality available without special access** (no login) · Target audience: **18+** (simplest; or 13+ with no appeal to children) · News app: No · Government app: No · Financial features: None · Health: None · COVID: No
- Content rating (IARC questionnaire): category Utility/Reference/Travel, all violence/sex/language/drugs/gambling answers **No**, shares user location: **No** (not with other users), users can interact: **No**, digital purchases: **No** → expected Everyone / PEGI 3.
- Advertising ID: **No**.

**Data safety**
- Data collected: **Approximate/Precise location** (notes saved with where you wrote them), **Photos and videos**, **Other user-generated content** (notes, captions, replay text), **User IDs** (guest ID). No name/email on Android (no Apple sign-in there).
- All optional/required: location and photos are optional features; guest ID is required to save trips.
- Purpose: App functionality. **Not** for ads, analytics, personalization by third parties.
- **Shared with third parties: judgement call.** Map/place/weather lookups send coordinates or search text to OpenStreetMap services and Open-Meteo, which act as service providers returning results. Google's definition exempts transfers to a service provider that processes data on your behalf, but these are public community servers. Safest answer: declare **Location: shared, purpose App functionality**. You decide.
- Encrypted in transit: **Yes** (HTTPS). Users can request deletion: **Yes**, in-app (Profile → Delete account) and by email. Data deletion URL: the Support URL (its FAQ explains deletion).
- Independent security review: No.

**Store listing assets (Play)**
- App icon 512×512 (from `apps/mobile/assets/icon.png`, resized)
- Feature graphic 1024×500 (needed; brand art, **do not use the sunset hero photo**: its Getty licence may not cover store marketing)
- Phone screenshots: at least 2, **9:16**, up to 8
- Closed test: **12 testers for 14 days** before production access on a personal account (use the Testers Community group as with your other apps).

---

## Screenshots to capture (iPhone first; reuse for Android at 9:16)
Take these on a real phone with the new build, light mode, miles. Avoid showing placeholder boxes: check photos are loaded first.
1. **Discover**: hero + "Plan a trip" / Nearby
2. **Plan a trip**: route preview with distance and time
3. **Trip**: suggested places with photos
4. **Explore**: map with your trip and a nearby place
5. **Replay**: the story and play-preview screen
6. **Profile**: preferences and Units

App Store needs 6.1"/6.3" iPhone sizes (1206×2622 works, as in your other apps); I can frame and resize them with a script once you send the raw captures.

---

## Before you press Submit (checklist)
- [ ] Latest builds installed and checked on a real phone: photos load, Credits link works, Privacy/Terms/Help rows open the pages, no dead buttons
- [ ] Share screen shows only "Share as text" (link sharing hidden); no "Render video file" button; no Plan/paywall anywhere
- [ ] App Store: build attached, screenshots, text from this file, App Privacy published, age rating, review notes + screen recording, **no subscriptions attached**, release option chosen
- [ ] Play: closed-test release with the newest .aab, listing, content rating, data safety, target audience, 12-tester clock started
- [ ] Optional now, required later: OpenAI key in Supabase (AI features still show "From map data · not AI" without it), a paid weather/places provider before any paid plan
