# DetourLoop 1.1: iPhone Duo support plan

Written 17 Dec 2026. Source: Apple HIG "Designing for iPhone Duo" (new page, 9 Sep 2026). Apple's developer page "Preparing your app for iPhone Duo" could not be read (404 at the URL tried), so API availability below is unverified.

Version 1.0 (build 33) is in App Review: do not touch it. All of this ships in 1.1.

## What the Duo asks of an app
- Two displays: closed outer (wide and short) and open inner (larger). Hinge in the middle, with a fold region when partly open.
- Use size classes, safe areas and layout margins. No fixed widths. Compact width on the outer display, regular width on the inner.
- Toolbars and tab bars move to the side on the outer display and on the inner display in landscape. Inner portrait keeps horizontal bars. System components do this automatically; custom ones do not.
- Same functions and state on both displays. Add a second pane on the inner display only where it fits (list and detail).
- Keep content and controls clear of reserved regions: outer camera and Dynamic Island, inner camera when active, and the fold.
- Avoid big layout jumps as the device folds. Prefer an even number of grid columns.

## Where the app stands (checked 17 Dec)
- `app.json`: `orientation: "portrait"`, `ios.supportsTablet: false`.
- `src/components/ui/TabBar.tsx`: custom bottom bar, five tabs, raised Replay button. Will not move to the side by itself.
- Every screen uses safe-area insets. Nothing reacts to wide windows or the fold.
- Window-size reads in: Explore, Home, Journeys, Replay tabs, `replay/[id]`, `trip/[id]`, `ReplayPlayer`, `Sheet`.
- Stack: Expo SDK 58, React Native 0.88.1, expo-router. Map via the OpenFreeMap fix (build 33).

## What Apple's developer pages say (read 17 Dec: developer.apple.com/iphone-duo/, /iphone-duo/prepare/, Preparing your app for iPhone Duo)
- **The SDK you build with decides everything.** iOS 26 SDK or earlier: app floats in the centre of the inner display with empty space around it, and on the outer display sits left of the status bar and camera. iOS 27 SDK: resizes to most of the inner display. iOS 27.1 SDK (Xcode 27.1): full display, with toolbars and tab bars vertical under the status bar.
- Duo support is native: `ArrangementView` / `ReservedRegion` (SwiftUI), `UIArrangementViewController` / `UIView.ReservedRegion` (UIKit), `toolbarVerticalEdge` / `verticalBarEdge` to detect vertical bars. Vertical bars only apply to system bars (tab view, navigation stack, toolbars), not custom ones.
- Items with only a title or a custom view are not shown vertically; give each bar item an icon and a title.
- Bad patterns to remove: `UIScreen.main` sizing, orientation-based layout, `userInterfaceIdiom`, "regular width means iPad", fixed device sizes, `scaleAspectFill` hero images that lose content on wide windows. Re-read size on every resize.
- Testing: Duo simulator in Xcode 27.1 (best), resizable simulator in Device Hub, iPhone Mirroring on macOS 27.
- App Store: submitting Duo screenshots adds an "optimized for iPhone Duo" badge; a featuring nomination can say Duo is supported.
- Apple ships an "app resizability" skill (`xcrun agent skills export`) that scans a project for these patterns. It is written for native Xcode projects.

## What this means for DetourLoop
- Nothing breaks today: 1.0 runs on a Duo as-is, but small and letterboxed (built with an older SDK, portrait-locked).
- **Free win first:** the Codemagic iOS workflows use `xcode: latest`. Once Xcode 27.1 is "latest" on Codemagic, rebuilding with the new SDK alone changes how the app fills the display. This must be tested before shipping, because the system bars go vertical and a hand-built bar will not.
- Everything in the app is JavaScript (React Native). The Duo APIs are native. So the layout work (side rail, two panes, size from window) stays in JS using window size and safe areas, and only fold awareness (`ReservedRegion`) needs a small native Swift module, if we want it at all.
- The generated `ios/` folder is not in the repo (Expo prebuild), so a native module goes in as an Expo config plugin or local module.

## Phase 0: Confirm and measure (do first, small)
- [x] Duo developer docs read (above).
- [x] Codemagic `xcode: latest` is Xcode 27.2 (checked 17 Dec, docs.codemagic.io specs). Already newer than 27.1, so the iOS workflows (`ios-testflight`, `ios-map-sim`) already build with the iOS 27 SDK. Confirmed from the build log (17 Dec): TestFlight build 33 (the 1.0 in review) was built with "Use Xcode 27.2". So 1.0 already links the new SDK and fills the Duo display, with system bars vertical. It has never been looked at on a Duo or Duo simulator, and its custom bottom tab bar and portrait lock are untested there.
- [ ] Test route (researched 17 Dec). Options, best first:
  1. **Codemagic probe build** (needs the user's OK to start). Add an `ios-duo-sim` workflow copied from `ios-map-sim` (no signing, nothing uploaded). First step prints `xcrun simctl list devicetypes | grep -i duo` and `xcrun simctl help`, to learn (a) whether Codemagic's Xcode 27.2 image has an iPhone Duo device type, and (b) whether simctl has any option to set the pose (open, partly open, closed). Then boot the Duo simulator, install the app, screenshot in whatever pose it starts in. `ios-map-sim` already picks a simulator by name and saves screenshots, so this is a small change.
  2. **Mac only (the user's, if they have one with Xcode 27.1+):** Device Hub shows the Duo simulator with Closed, Partially Open and Open buttons, plus an Option-drag slider for any fold angle. Apple documents no command-line way to fold it, so poses on Codemagic are unconfirmed.
  3. **Mac only:** iPhone Mirroring on macOS 27, resized to extreme sizes; and the iOS resizable simulator in Device Hub.
  4. **Here, partial:** resize the Expo web build in the browser pane to Duo-like sizes. Checks layout and fixed widths only, not system bars, fold or the Duo SDK behaviour.
  5. **A real iPhone Duo.** TestFlight build 33 already installs on one.
  - Apple's documented device screenshot size for Duo (Deckfold used 1398x2034, `APP_IPHONE_DUO`); check the screenshot spec page before using.
- [ ] Check what Expo SDK 58 / React Native 0.88 supports for the iOS 27 SDK build (any known breakage), before changing the build image.
- [ ] Decide on a native module for the fold, or JS-only. Recommendation: JS-only first (Phases 1 to 3), add the fold module in Phase 4 only if the app needs it.
- [ ] Try Apple's resizability skill on the exported iOS project, or search the JS for the same patterns (`Dimensions`, `useWindowDimensions`, `scaleAspectFill`-type image modes).

## Phase 1: Make it resize (foundation)
- [ ] Remove the portrait lock; set `supportsTablet` as the Duo build requires (confirm in Phase 0).
- [ ] Add one `useLayoutClass()` helper (compact or regular width, short height) from window size; use it everywhere instead of per-screen `Dimensions`.
- [ ] Audit the eight screens above for fixed widths, absolute positions and `Dimensions.get` snapshots that do not update on resize.
- [ ] Test at: iPhone portrait (unchanged), Duo outer (wide, short), Duo inner portrait, Duo inner landscape, Split View half width.
- Rule: the iPhone portrait look must not change.

## Phase 2: Navigation on the side
- [ ] Replace the custom `TabBar` with: bottom bar on compact portrait (today's look) and a vertical side rail when the window is wide or short.
- [ ] Rail keeps the same order and icons; Replay stays the standout item (accent, not a raised circle, which does not fit a rail).
- [ ] Keep Back or Close at the top of the vertical axis; priority items stay visible, the rest go to the system overflow menu.
- [ ] Controls stay clear of the Dynamic Island and the camera corner.

## Phase 3: Two panes on the inner display
- [ ] Explore: map plus place list or place card side by side instead of a bottom sheet.
- [ ] Trips: trip list beside the trip detail and its map.
- [ ] Replay: player beside its controls and trip details.
- [ ] Outer display and compact widths collapse to a single pane, same state (selected trip or place carries over).

## Phase 4: The fold
- [ ] When partly folded, put one pane on each side and keep taps off the fold.
- [ ] Sheets, menus and alerts: use the system ones so they dodge the fold automatically.
- [ ] Map overlays and floating buttons stay out of the fold and camera regions.
- [ ] Small adjustments only; nothing disappears or jumps as the device folds.

## Phase 5: Store and release
- [ ] Take Duo screenshots in the Duo size set (Deckfold used 1398x2034, `APP_IPHONE_DUO`); check Apple's screenshot spec page first.
- [ ] Update the listing text only if the Duo support is real and tested. No claims before that.
- [ ] Version 1.1 (build 34+), TestFlight check on a Duo or simulator, then submit. Submitting stays the user's click.

## Risks
- The Duo APIs are native, not in React Native: a fold module adds build work and a possible Codemagic change.
- Building with the iOS 27.1 SDK makes system bars vertical; the app must look right with that before shipping (hero and background images extend under the bar).
- Hero photos (the Getty sunset hero, Replay video) may lose content when scaled to fill a wide window; use a focal point or fit.
- The map library may not handle resizing and a split layout cleanly: test early (Phase 1).
- The Replay video player is the likeliest source of fixed sizes.
- Phase 0 may show the Duo needs a newer Xcode or iOS SDK than Codemagic's current image.

## Order and size
Phase 0 first (about half a day, decides everything). Then 1, 2, 3, 4 in order; 1 and 2 give a usable Duo build on their own, 3 and 4 make it good. No code starts until Phase 0 is answered.
