# DetourLoop — store listing kit (drafted 8 Dec 2026, updated 15 Dec 2026 for the creator release)

DetourLoop is **free for everyone, no ads, no in-app purchases** (Plus switched off in eb5c4fb). Positioning since 13 Dec 2026: **creators and a younger audience** (see CREATOR-MESSAGING.md).
Everything below describes only what works in the build that ships. Re-check it before every submission.
When DetourLoop Plus goes on sale, the changes to this file are in `PLUS-LAUNCH.md`.

URLs (live): Marketing https://studio-vektor.com/detourloop/ · Support https://studio-vektor.com/detourloop/support.html · Privacy https://studio-vektor.com/detourloop/privacy.html · Terms https://studio-vektor.com/detourloop/terms.html
Bundle / package: `com.detourloop.app` · Contact: mo.elkhalloufi@studio-vektor.com · Seller: Studio Vektor

---

## Text (character limits checked by `check_lengths.py`)

### Name
- App Store name (30): `DetourLoop`
- Play title (30): `DetourLoop: Road Trip Planner`

### App Store
- Subtitle (30): `Find spots worth filming`
- Promotional text (170): `Plan a route, then find real viewpoints, small towns and hidden stops worth a detour. Save every spot with your photos and replay the trip as a story. Free, no ads.`
- Keywords (100): `travel creator,photo spots,content ideas,scenic spots,road trip,hidden gems,shot list,vlog,itinerary`
- Category: Primary **Travel**, secondary **Navigation** (or Lifestyle)
- Copyright: `2026 Studio Vektor`
- Age rating: **4+** (see questionnaire below)
- Price: Free, all territories you want (US first)
- Review contact: your name, phone, email

### Google Play
- Short description (80): `Find real spots worth filming along your route. Free, no ads, no sign-up.`
- Category: **Travel & Local** · Tags: Travel, Maps & Navigation · Contact email + website as above

### Description (App Store and Play, ≤ 4000)

```
DetourLoop helps you find real places worth a stop along your route, then keeps every photo and note pinned to the spot where you took it. Built for travel, outdoor and photo creators, and for anyone who wants more to see on the way.

Tell it where you are going, or just where you are. DetourLoop looks along the route for viewpoints, nature, food, small towns and landmarks, and shows each one with a photo and a short description. Add the ones you like as stops and watch the route and drive time update.

FIND SPOTS
• Real places from OpenStreetMap and Wikipedia, never invented ones
• Viewpoints, waterfalls, beaches, small towns, landmarks and food stops along your route
• Set how far off your route you will go, in miles or kilometers
• Current weather where you are, so you can plan around the day

PLAN THE SHOOT DAY
• Start anywhere to anywhere, or leave the destination open and explore
• Describe your day in a sentence and get a route of real places. Plans are labelled when AI wrote them, and built from map data when AI is not available
• See the real route and drive time with and without your stops
• Save places for a future trip and skip the ones that are not your style

CAPTURE
• Add notes and photos as you go, saved to the exact place
• A live map of your trip while the app is open

REPLAY STUDIO
• Add your photos and DetourLoop drafts a story of the journey that you can edit
• Pick a look (Minimalist, Cinematic, Adventure, Documentary or Social) and a format: 9:16, 1:1 or 16:9
• Watch your route and stops play back as a short preview in the app. To post it, screen-record the preview
• You choose which photos are shared. Notes, budget and email are never included

YOURS
• No ads, no tracking, no account needed to start
• Sign in with Apple on iPhone to keep your trips if you change phones
• Export or delete everything from your Profile whenever you like

Places, hours and travel times come from public sources and can be out of date. Check before you go, respect private land and local rules, and never use the app while driving.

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
| Other User Content | Yes | Yes | App Functionality | Trip notes, captions, replay text, saved places, and the sentence typed into "Plan it for me" (sent to our AI provider) |
| User ID | Yes | Yes | App Functionality | Guest account ID / Apple user ID |
| Name | Yes | Yes | App Functionality | Only if you use Sign in with Apple |
| Email Address | Yes | Yes | App Functionality | Only if you use Sign in with Apple (may be a private relay address) |
| Product Interaction | Yes | **No** (anonymous: no user id, place or trip) | Analytics | Counts of taps on affiliate-labelled booking links (stays, tours, cars), added with the click-counting build (migration applied 17 Dec 2026) |
| Purchases, Financial, Contacts, Browsing/Search history, Diagnostics, Identifiers (IDFA) | No | | | |

Play Data safety, same change: **App activity → App interactions**, collected, not linked to a user, not shared, purpose Analytics, optional: no. Declare these only when a build with click counting ships. Tracking stays **No**.

Tracking: **No.** Privacy policy URL: the Privacy URL above.

## App Store Connect: other forms
- **Age rating questionnaire:** all "None" / "No" (no violence, no mature content, no gambling, no user-generated content shared with others, **Unrestricted Web Access: No**: links open in the browser). Result 4+.
- **Content rights:** the app shows third-party content (Wikipedia, Wikimedia Commons, OpenStreetMap) used under their open licences and credited in the app. Answer **Yes, it contains third-party content, and I have the rights** (open licences).
- **Export compliance:** the app only uses standard HTTPS: `ITSAppUsesNonExemptEncryption` is already `false` in app.json.
- **Sign in with Apple:** offered optionally and works; no other third-party login, so no extra rule applies.
- **Account deletion:** Profile → Delete account (in-app, permanent). Required by guideline 5.1.1(v): present.
- **Affiliate links:** ordinary web links that open in the browser. Do not switch an affiliate id on until the updated Privacy and Terms pages (store/web-pages/) are live.
- **Subscriptions / In-App Purchases:** none. Leave the two drafted subscriptions out of the submission; do not submit them.
- **Support URL / Marketing URL / Privacy URL:** the live URLs at the top.

### Review notes (paste into App Review Information → Notes)
```
DetourLoop is a free road-trip and travel-discovery app. No account or sign-in is needed: the app starts with a private guest account. Sign in with Apple is optional (Profile → Account) and only keeps your trips if you change phones.

How to try it: tap "Begin your first adventure", pick any interests, then Start exploring. On Discover tap "Plan a trip", enter a start and a destination (for example San Francisco to Santa Barbara), and tap Plan. Add suggested places as stops. The Explore tab shows the map, nearby places and the Guide. The Replay tab is a studio: pick a trip, a look and a format (9:16, 1:1, 16:9) and play a preview of it. "Plan it for me" on Discover turns a sentence into a route of real places (AI-written and labelled; it falls back to map data if AI is unavailable).

Location: the app asks for location only while in use (Nearby, Use my location, Explore) and never tracks in the background. Photos: only when you choose to add trip photos.

External services (public, no keys needed): OpenStreetMap (places, routing, search), OpenFreeMap (map tiles), Wikipedia and Wikimedia Commons (descriptions and photos, with licence credits in the app), Open-Meteo (weather). Our backend is Supabase (accounts, saved trips, and the server functions for weather and AI). AI text is sent to OpenAI through our server (no name, email or photos). Trip pages show optional links to Booking.com / GetYourGuide / Viator that open in the browser; they are plain links unless an affiliate id is set, and any affiliate link is labelled. No ads, no tracking, no analytics, no in-app purchases, no subscriptions. Available in all regions; no regulated content. Delete account: Profile → Delete account.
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
- Encrypted in transit: **Yes** (HTTPS). Users can request deletion: **Yes**, in-app (Profile → Delete account) and by email. Data deletion URL: the Support URL (support.html) (its FAQ explains deletion).
- Independent security review: No.

**Store listing assets (Play)**
- App icon 512×512 (from `apps/mobile/assets/icon.png`, resized)
- Feature graphic 1024×500 (needed; brand art, **do not use the sunset hero photo**: its Getty licence may not cover store marketing)
- Phone screenshots: at least 2, **9:16**, up to 8
- Closed test: **12 testers for 14 days** before production access on a personal account (use the Testers Community group as with your other apps).

---

## Screenshots to capture (iPhone first; reuse for Android at 9:16)
The look changed on 13 Dec 2026 (coral and ink, raised Replay tab). **The old screenshots (store/play/shot-1..5.png) show the navy design: retake all of them.** Real phone, new build, miles. Check photos are loaded first, and use a real trip (the Replay tab only shows your own cover once a trip is finished).
1. **Discover**: hero + "Plan a trip" / Nearby
2. **Replay**: the Replay studio hero (lead with this one in the App Store)
3. **Plan it for me**: a result with real places
4. **Trip**: suggested places with photos
5. **Explore**: map with the coral route, weather button
6. **Replay player**: a real replay with a look selected

App Store needs 6.1"/6.3" iPhone sizes (1206×2622); I can frame and resize with a script once you send the raw captures. The Replay studio sample reel shows public Wikipedia photos and is labelled "Sample": do not present it as a user replay.

---

## Before you press Submit (checklist)
- [ ] Web pages: upload store/web-pages/privacy.html, terms.html and index.html to public_html/detourloop/ **before submitting** (needs your explicit go-ahead; archive the live copies first)
- [ ] App icon and splash are still navy; replace them to match the coral look if you want them consistent (optional for review)
- [ ] Latest builds installed and checked on a real phone: photos load, Credits link works, Privacy/Terms/Help rows open the pages, no dead buttons
- [ ] Share screen shows only "Share as text" (link sharing hidden); no "Render video file" button; no Plan/paywall anywhere
- [ ] App Store: build attached, screenshots, text from this file, App Privacy published, age rating, review notes + screen recording, **no subscriptions attached**, release option chosen
- [ ] Play: closed-test release with the newest .aab, listing, content rating, data safety, target audience, 12-tester clock started
- [ ] Optional now, required later: OpenAI key in Supabase (AI features still show "From map data · not AI" without it), a paid weather/places provider before any paid plan
