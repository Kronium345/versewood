# Versewood: Bible Stories

An ad-free interactive Christian storybook for iOS and Android (Expo + React Native).
*Step into the story of Scripture.* `AGENTS.md` holds every current project decision;
`prompts/` holds the numbered build plans.

## Setup

```bash
npm install
npx expo start --max-workers 1   # dev server (one worker: low-memory PC)
```

The app talks to the separate **api-versewood** backend (Node.js + Express + Supabase) and
picks the URL the way oq-agile-athletes does (`src/services/api/config.ts`):

| How the app runs | Backend |
|---|---|
| `npx expo start` (loads `.env.development`) | `http://localhost:3000`: run api-versewood `npm run dev`. The app swaps `localhost` for `10.0.2.2` on the Android emulator and for your PC's LAN IP on a phone. |
| Export or release build (`.env.production`, or the built-in default) | `https://api-versewood.onrender.com` |
| `EXPO_PUBLIC_API_URL=fixtures` | Sample stories marked "Sample data", no backend. Scripture shows as unavailable, never faked. |

`.env.development` and `.env.production` are gitignored and optional. `EXPO_PUBLIC_API_URL` is
the only variable this app reads; no secrets live here.

## Commands

```bash
npx expo install <package>  # always, instead of npm install <package>
npx expo lint               # lint
npx tsc --noEmit            # type check
npm test                    # Jest (jest-expo), one process at a time
npx expo-doctor             # dependency and config check
npm run generate:app-icon && npm run generate:android-icon   # icons from assets/brand/versewood-mark.svg
npm run generate:splash     # splash image from the same mark
npx eas-cli@latest build --profile development --platform android   # dev build (arm64 phones)
npx eas-cli@latest metadata:push   # App Store listing from store.config.json (gitignored)
```

## Project layout

- `src/app/`: routes only (Expo Router); each renders a screen from `src/features/`.
- `src/components/ui/`: design-system primitives (preview them at `/design-system` in dev).
- `src/theme/` + `tailwind.config.js`: design tokens (twrnc), light and dark.
- `src/schemas/`: Zod schemas for the v1 API contract.
- `src/services/api/`: backend client, retry policy, sample fixtures.
- `src/storage/`: on-device SQLite (versioned migrations, repositories).
- `src/strings/en.ts`: every user-facing string.

## Device testing

Argent (`@swmansion/argent`, a dev dependency) gives coding agents control of the Android
emulator through the MCP config in `.mcp.json`. The dev machine is Windows, so iOS is
checked on a real phone in Expo Go.

## Native build checklist

Everything below needs native code or native config, so it works only in a development or store
build (`eas build`), not in Expo Go. Native changes need a new build; JavaScript-only changes don't.
Before adding any item, check the SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`) and
install with `npx expo install`. Items follow AGENTS.md: no ads, no analytics, children never sign in.

**Status:** ✅ in place · ⬜ still to do · ⏸ later, only when the feature is built.

### Already in place
- ✅ **Development build:** `expo-dev-client`, EAS profiles `development` / `preview` / `production`.
- ✅ **App identity:** bundle ID / package `com.kronium.Versewood`, scheme `versewood`, icon, adaptive icon (with monochrome), splash.
- ✅ **Sign in with Apple** (`expo-apple-authentication`, `usesAppleSignIn`) and **Google Sign-In** (`@react-native-google-signin/google-signin` + `plugins/with-google-sign-in-ios-scheme`).
- ✅ **Local notifications:** `expo-notifications`, remote push off (`enableRemoteNotifications: false`).
- ✅ **On-device database:** `expo-sqlite` plugin.
- ✅ **Export compliance:** `ITSAppUsesNonExemptEncryption: false`.
- ✅ **Low-memory Gradle:** `plugins/with-gradle-memory-limits`.

### Opening the app from links (app links / universal links)
- ⬜ **One app-link path.** Pick a single path on the website, e.g. `https://<domain>/open`, that opens the app when it's installed and shows a normal web page when it isn't. Keep every other web path (privacy, support, delete account) web-only: store reviewers must be able to open them in a browser.
- ⬜ **iOS universal links:** add `ios.associatedDomains: ["applinks:<domain>"]`, and serve `/.well-known/apple-app-site-association` (Team ID + `com.kronium.Versewood`, path `/open`). Served as JSON, with no redirect.
- ⬜ **Android app links:** add an `android.intentFilters` entry with `autoVerify: true` for `https://<domain>/open`, and serve `/.well-known/assetlinks.json` with **every** signing SHA-256: the EAS upload key, plus Play's app-signing key from Play Console › App integrity after the first upload (and any previous or rotated key). Check with `adb shell pm get-app-links com.kronium.Versewood`.
- ⬜ **Route the incoming link:** `src/app/+native-intent.tsx` maps `/open` and `versewood://open` to the right screen. Keep the mapping in a tested function, not in the route file.
- ⬜ **Supabase email links** (sign-up confirmation, password reset): if they open the app, add the redirect URL to Supabase's allowed redirect list. Also handle the token in the app, because `detectSessionInUrl` is `false`. Prefer codes typed on screen if you want to avoid links altogether.
- Note: a `*.expo.app` domain works for testing, but a domain you own is better for the store listing and for Apple's organisation verification.

### Sharing
- ✅ (installed, plan 04) **Share sheet:** `Share` from React Native covers text and links. For files (e.g. a memory verse card image), add `expo-sharing`, plus `expo-file-system` to write the file first. With `expo-sharing`, Android uses the system share sheet, so no extra permission is needed.
- ✅ **Images of a view** (verse cards): Skia's snapshot (`makeImageFromView`), no extra module (plan 04).
- ⬜ **Parental gate in front of sharing**, external links and anything else that leaves the app, because this is a children's app (Apple Kids Category and Google Families).

### Story audio (narration, ambience, music, SFX)
- ✅ (installed, plan 04: background playback, recording and the mic permission off) **`expo-audio`** (config plugin). Narration through the silent switch on iOS (`playsInSilentMode`), ducking for ambience, handling for interruptions such as calls and alarms, and pausing when headphones disconnect.
- ⏸ **Background audio**, only if bedtime mode keeps playing with the screen off: the `expo-audio` plugin's background option (iOS `UIBackgroundModes: ["audio"]`) plus lock-screen controls. Leave it off otherwise. App Review asks why it's needed.
- ✅ (installed, plan 04) **Keep the screen awake** during a story: `expo-keep-awake`.
- ✅ (installed, plan 04) **Haptics** for hotspot taps: `expo-haptics`, respecting system settings and reduced motion.

### Animation and art
- ✅ **Lottie:** `lottie-react-native` (installed, plan 04). ⏸ **Rive:** `rive-react-native` (native; check SDK 58 support first).
- ✅ Skia, Reanimated 4 + worklets and Gesture Handler 3 are installed and already native.
- ✅ (decided, plan 04: phones only for v1, `ios.supportsTablet: false`; revisit with the adaptive viewport) **Tablets and orientation:** `orientation` is `"portrait"`, but AGENTS.md asks for an adaptive scene viewport. Decide whether iPad supports all orientations (`ios.supportsTablet`, and `expo-screen-orientation` to lock or unlock per screen). An iPad build is reviewed on iPad.

### Downloads and offline stories
- ✅ (installed, plan 04) **`expo-file-system`** (new `File` / `Directory` API) for downloaded story packs. Write to a temporary file, check size, SHA-256 (`expo-crypto` is installed) and MIME, then move it into place. Check free disk space first.
- ✅ (installed, plan 04) **`expo-asset`** for art and audio bundled with the app, so the first stories work offline.
- ⏸ Large downloads that must keep going in the background need a native background download task. Plan it only if packs get large.

### Fonts, icons, splash
- ✅ (plan 04; Android uses the embedded files directly, iOS still registers names through `useFonts` because embedded iOS names come from inside the files) **Embed fonts at build time** with the `expo-font` config plugin (Fraunces, Atkinson Hyperlegible Next), so text never flashes in a fallback font on launch.
- ⬜ **iOS 26 icon:** a layered Icon Composer `.icon` file gives the Liquid Glass look (check SDK 58 `ios.icon` support). Otherwise keep the opaque `icon.png`, since iOS rejects transparency.
- ⬜ **Notification icon:** white on transparent (already set; check it looks right on a real Android phone).

### Account security
- ✅ (plan 04: `src/lib/secure-session-storage.ts`, chunked, migrates the old session once) **Supabase session in `expo-secure-store`**, not `localStorage`. `src/lib/supabase.ts` uses `localStorage` today, which isn't encrypted. Use a SecureStore-backed storage adapter. SecureStore values are limited to about 2 KB, so split large sessions or store only the refresh token there.
- ✅ **Account deletion in the app** plus a public web page (`/delete-account`), for Google Play's deletion URL.

### Platform settings and permissions
- ✅ (plan 04: `ios.privacyManifests`) **iOS privacy manifest:** check what Expo generates (`ios.privacyManifests` in `app.json`), and declare required-reason APIs (UserDefaults, file timestamps, disk space). Collected data: none beyond the optional parent account.
- ✅ (plan 04: `android.blockedPermissions`, incl. foreground-service permissions; verified in a local prebuild) **Android permissions:** block anything a library adds that you don't need (`android.blockedPermissions`, e.g. `RECORD_AUDIO`, location, `SYSTEM_ALERT_WINDOW`). Keep `POST_NOTIFICATIONS`, requested only when a parent turns on reminders. Avoid `SCHEDULE_EXACT_ALARM`: a daily reminder doesn't need it, and Play restricts it.
- ⬜ **Android keyboard:** with edge-to-edge, `KeyboardAvoidingView` does nothing on Android. Use a wrapper that measures the keyboard top (as in Blinger's `src/components/ui/keyboard-avoiding.tsx`) on screens with text fields.
- ⬜ **Android back gesture:** `predictiveBackGestureEnabled` is `false`. Test the story player's back behaviour before turning it on.
- ✅ (plan 04: production builds `arm64-v8a,x86_64`) **CPU architectures:** every profile builds `arm64-v8a` only. That's fine for phones, but Play then excludes x86_64 Chromebooks and emulators. Add `x86_64` to the production profile if you want them.
- ⬜ **Android target SDK** and 16 KB page size: Play's current minimum target applies to new apps. Check `expo-build-properties` if you need to override anything, and let expo-doctor confirm.

### Updates, reviews and store
- ✅ (plan 04: `updates.url`, `runtimeVersion` policy `fingerprint`, channels per profile; nothing published yet) **Over-the-air updates:** `expo-updates` plus `eas update` channels, for JavaScript and content fixes without a new store build. Set `runtimeVersion` (policy `appVersion` or `fingerprint`) so updates never reach an incompatible build.
- ✅ (installed, plan 04; the prompt itself comes later) **Ratings prompt:** `expo-store-review`, behind the parental gate and never during a story. Many Kids Category apps leave it out.
- ⬜ **App Store listing:** `store.config.json` via `eas metadata:push`. Note that pushing removes any screenshot or video not in the config, and fails if `demoRequired` is set without demo credentials. The age rating and Kids Category are set by hand in App Store Connect.
- ⬜ **Kids Category / Families:** no third-party analytics or ads SDKs anywhere in the binary (check transitive dependencies). Parental gate in front of links, purchases, sign-in and settings. Privacy policy URL. Play's Families policy and Teacher Approved are optional extras.
- ⏸ **Payments**, only if "premium" becomes paid: `react-native-purchases` (RevenueCat, native), store products and a paywall behind the parental gate. Apple and Google subscriptions need a Terms of Use (EULA) link in the store description, plus restore purchases.

### Things that don't need a native build
Routes, screens, theme, API calls, SQLite migrations, strings and fixture data are JavaScript.
They update with Metro or `eas update` and can be tested in Expo Go, except screens that use the
native modules above (Google Sign-In, Apple Sign-In, Skia, notifications).
