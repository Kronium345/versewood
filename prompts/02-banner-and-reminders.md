# 02 · Dynamic Island banner and local reminders

Status: built, device verification pending (see Result)

## Goal
While the app is open, short feedback ("Story saved to your Library", and later "Note saved") and arriving reminders show as Havenly's animated Dynamic Island banner. A parent can turn on an optional, gentle **story time reminder** at a time they choose, delivered as a local notification. No push server, no token, nothing leaves the device.

## Decisions
- **Source:** port Havenly's banner as-is, then re-skin. Copy `C:\Users\danie\Desktop\havenly\havenly\src\components\ui\dynamic-notifications\` (≈1,500 lines: `components/`, `conf/`, `constants/`, `context/`, `core/`, `helpers/`, `hooks/`, `interfaces/`, `logic/`, `index.ts`; Havenly ported it from oq-agile-athletes) to `src/components/ui/dynamic-notifications/`. It uses Reanimated, Worklets, Gesture Handler, `expo-blur`, `expo-image` and lucide. **Correction while building:** its island-to-card "goo" layer (`gooey.tsx`) is drawn with Skia, which this plan first missed. The user chose to add `@shopify/react-native-skia` as Havenly does (works in Expo Go); Havenly's Gradle memory plugin and arm64-only EAS settings get ported when EAS builds are first set up.
- Re-skin: `conf/palette.ts` maps to Versewood tokens (`island` black, `card` surface, `accent` forest in light / gold in dark, `message` muted, `avatar` canvas, `shadow` a new `shade` token); text through Versewood `AppText`; icons stay lucide (`icon` prop).
- Bridge, as in Havenly: `src/components/dynamic-notifications-host.tsx` (provider + `BannerBridge` that registers the trigger) and a `.web.tsx` sibling that renders children only; `src/lib/notifications/banner.ts` exposes `showBanner(notification)` for non-component code. Without a mounted host (web, or before mount) it falls back to a toast.
- **Toast fallback:** port Havenly's `src/components/ui/toast` (`react-native-toast-message` with our own card, top of screen, 3.5 s, one host in the root layout). Screens never import the library directly; they use `toast.success|error|info(title, message?)`.
- **Reduced motion:** when the system setting is on, the banner skips the gooey stretch and blur and simply fades in and out (`useReducedMotion` from Reanimated). Banner text is announced to screen readers (`AccessibilityInfo.announceForAccessibility`).
- **Reminders (local only):** `expo-notifications` with the config plugin `{ "color": "#172F28", "enableRemoteNotifications": false }` (docs: no APNs entitlement for local-only apps), plus a 96×96 white-on-transparent Android notification icon generated from the brand mark (`generate:app-icon` gains this output). Set up like Havenly's `src/lib/notifications/reminders.ts`: foreground handler with `shouldShowBanner: false, shouldShowList: true` so the Dynamic Island banner takes over in the app; a received-listener calls `showBanner`; one Android channel `story-time`; scheduled requests tagged `data.kind = "versewood-story-time"` and rebuilt (cancel ours, then schedule) whenever prefs change.
- **One reminder type for now: story time.** Daily at a parent-chosen time (default 19:00, off by default). Calm copy with no pressure or streak language: title "Story time", body "A new adventure is waiting whenever you're ready." Tapping it opens Home (`data.url = "/"`, handled with the docs' Expo Router observer pattern). Daily trigger type verified in the SDK 58 docs at build time.
- Prefs (`storyTimeEnabled`, `storyTimeHour`, `storyTimeMinute`) live in the SQLite `settings` table from plan 01, not SecureStore (they aren't secrets). `resetLocalData` also cancels our scheduled notifications.
- **Where the toggle lives:** Settings → "Story time reminder" (toggle + time picker). Permission is requested only when the toggle is turned on, never at launch. When denied, the row says so and offers "Open settings" (`Linking.openSettings()`). The parental gate for Settings comes with the parent area plan; until then this is noted as a pre-release blocker.
- New dependencies: `expo-notifications`, `expo-blur`, `react-native-toast-message`, `@shopify/react-native-skia` (added while building, see Source). Local notifications and `expo-blur` work in Expo Go (SDK 58 docs), so no dev build is expected; if the build step proves otherwise, stop and say so.
- Privacy: no push token is ever requested, no notification content includes child names or progress, and nothing is sent anywhere.

## Out of scope
- Push notifications and any server side.
- Reminders tied to progress ("you haven't finished…") or streaks: never, per AGENTS.md No manipulation.
- Sermon Notes "Note saved" banners (that pillar's own plan uses `showBanner`).
- The parental gate (parent area plan).

## Steps
### 1. Port the banner
Copy the folder, fix imports to Versewood paths, re-skin the palette and text, add the `shade` token, add reduced-motion and screen-reader behavior. Add the host + web sibling and `banner.ts`. Mount the host in the root layout. Add a "Show banner" demo to `/design-system`. Done when the banner animates on the emulator, dismisses by swipe, fades only with reduced motion on, and web shows the toast instead.

### 2. Toast fallback
Port Havenly's toast wrapper and host, re-skinned. Done when `toast.info` shows on web and native.

### 3. Local story time reminder
Install `expo-notifications`, add the plugin config and notification icon, write `src/lib/notifications/reminders.ts` (handler, channel, permission, `scheduleStoryTime(prefs)`, `cancelOurReminders()`, received + response listeners) and `ReminderSync` in the root layout. Build the Settings rows. Unit tests: scheduling cancels only our tagged requests; off schedules nothing; denied permission schedules nothing. Done when turning it on schedules exactly one daily request (checked with `getAllScheduledNotificationsAsync` via Argent's debugger) and a short test trigger shows the banner in the foreground and a system notification in the background.

## Verification
- `npx expo lint`, `npx tsc --noEmit`, `npm test` pass.
- Emulator via Argent: banner demo (normal and reduced motion); TalkBack announces it; toggle reminder on → permission prompt → one scheduled request; deny → "turned off" row; background test trigger → system notification → tap opens Home.
- Reset local data cancels the scheduled reminder.
- Owner's phone in Expo Go (iOS): banner looks right around the real Dynamic Island; reminder arrives at the chosen time.

## AGENTS.md updates
- Who owns what: **Notifications:** local only (`expo-notifications`, `enableRemoteNotifications: false`, no token), story time reminder in `src/lib/notifications/reminders.ts`, prefs in SQLite `settings`; foreground reminders show as the banner.
- Design system: banner (`showBanner`, host, reduced-motion fade) and toast rules (never import the library in screens).
- Rules: reminders never reference progress or streaks.

## Result
Built all 3 steps. `npx tsc --noEmit`, `npx expo lint`, `npm test` (62 tests, 6 suites; 6 new for scheduling) and `npx expo-doctor` (20/20) pass. Not yet checked on a device: Metro keeps getting OOM-killed on this PC, so the emulator/phone checks in Verification are still to run.

Changes from the Decisions above, made while building:
- **Skia added** (`@shopify/react-native-skia` 2.14.0, user choice): the banner's goo layer needs it. Port Havenly's `plugins/with-gradle-memory-limits.js` and arm64-only EAS env when EAS builds are first set up.
- **Theme:** `conf/palette.ts` became `usePalette()` (semantic colors per theme; island stays black); the root fills missing colors from it.
- **Reduced motion:** the host swaps the gooey banner for `FadeBannerHost` (a card with Reanimated `FadeIn`/`FadeOut`, same `showBanner` trigger) instead of patching the vendored animation.
- **Time choice:** preset chips (18:00–20:00, 48 pt targets, radio semantics) instead of a free time picker: no extra dependency. Swap for `@expo/ui`'s picker later if wanted.
- `configureReminders()` sets the foreground handler from `ReminderSync` instead of at import (import-time side effects broke Jest's expo-notifications mock).
- Reset local data also cancels the scheduled reminder (`useResetLocalData`).
- Android notification icon `assets/images/notification-icon.png` (96×96 white mark) is generated by `npm run generate:app-icon`.
