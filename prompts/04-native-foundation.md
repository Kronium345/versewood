# 04 · Native foundation: one dev build for the next plans

Status: built, waiting for the new dev build (see Result)

## Goal
Every native module and native setting the next plans need (story player and audio, sharing, offline packs, OTA updates, ratings) is installed and configured now, so **one** new development build covers them. After this plan, the story player, sharing, downloads and update work are JavaScript only and test against that build without another rebuild. Implements the README's "Native build checklist" except the items deferred below.

## Decisions
- **User choices:** no app links yet (keep `versewood://`; universal/app links ship with your own domain); **phones only** for v1 (`ios.supportsTablet: false`, portrait); include **OTA updates**, **Lottie**, **ratings prompt** and **x86_64 in the production Android build**.
- **New native dependencies** (all via `npx expo install`, approved with this plan): `expo-audio`, `expo-keep-awake`, `expo-haptics`, `expo-sharing`, `expo-file-system`, `expo-asset`, `expo-secure-store`, `expo-updates`, `expo-store-review`, `lottie-react-native`. Each is checked against the SDK 58 docs page before its config is written.
- **No new UI in this plan.** Modules are installed and configured; features that use them come in their own plans. The exceptions are SecureStore for the session (a security fix) and a "native capabilities" row in `/design-system` (dev only) that shows which modules this binary contains, which makes checking a new build quick.
- **Audio:** `expo-audio` plugin with background playback **off** (no `UIBackgroundModes: audio`; App Review asks why). Microphone permission **off** (the plugin's `microphonePermission: false`, or blocked on Android); Versewood never records. `playsInSilentMode` is set in code by the player plan.
- **Images of a view** (verse cards): Skia's snapshot (`makeImageFromView`), so no `react-native-view-shot`.
- **Fonts embedded at build time:** `expo-font` plugin with the six font files from `@expo-google-fonts/*`. `useFonts` stays as a fallback for Expo Go and web, and the splash no longer waits for fonts on native builds that embed them.
- **Session in SecureStore** (README: Account security): `src/lib/secure-session-storage.ts`, a storage adapter for supabase-js that splits values into chunks under SecureStore's ~2 KB limit (`key.0`, `key.1`, … plus a chunk count) and deletes stale chunks. On first launch it moves an existing `localStorage` session into SecureStore once, then clears it, so testers stay signed in. `localStorage` is no longer used for auth. Unit-tested with a fake SecureStore.
- **OTA updates:** `expo-updates` configured with `npx eas-cli@latest update:configure` (writes `updates.url`). `runtimeVersion` policy **`fingerprint`**, so an update only reaches builds with the same native code. `eas.json` channels: `development`, `preview`, `production`. No update is published in this plan. EAS Update is a paid service with a free tier.
- **Ratings:** `expo-store-review` only installed. The prompt comes later, behind the parental gate and never during a story.
- **Lottie:** `lottie-react-native` installed. Animations come with the player plan. **Rive stays out:** AGENTS.md requires a spike first.
- **Android permissions:** `android.blockedPermissions` for anything a library adds that Versewood never uses: `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`. `POST_NOTIFICATIONS` stays (asked only when a parent turns on reminders). The merged manifest is checked after prebuild.
- **iOS privacy manifest:** `ios.privacyManifests` declares required-reason APIs (`NSPrivacyAccessedAPICategoryUserDefaults` CA92.1, `FileTimestamp` C617.1, `DiskSpace` E174.1, `SystemBootTime` 35F9.1, the reasons Expo's modules use) and collected data: email address, linked to the user, for app functionality only (the optional parent account), not tracking. `NSPrivacyTracking: false`. Values are checked against Expo's privacy-manifest guide at build time.
- **x86_64 in production:** the production profile builds `arm64-v8a,x86_64` (development and preview stay `arm64-v8a`). If the EAS production build runs out of memory with Skia, fall back to arm64 only and note it.
- **Checks after the build:** `npx expo-doctor`, `npx expo config --type prebuild`, and a local `npx expo prebuild --clean --no-install` into a scratch copy, to read the generated `AndroidManifest.xml` (permissions) and `Info.plist` (no background audio, no mic string, privacy manifest present). The generated folders are never committed (`/ios`, `/android` are gitignored).

## Out of scope
- App links / universal links (waiting for your own domain), Supabase email links.
- iPad and orientation changes (`expo-screen-orientation`).
- Background audio and lock-screen controls (only if bedtime mode needs them).
- Rive (needs a spike), payments (`react-native-purchases`), Liquid Glass `.icon`.
- Feature code that uses the new modules (player, sharing, downloads, the ratings prompt).
- The Android keyboard wrapper and the predictive back gesture (JavaScript or later testing, no native change).

## Steps
### 1. Install the modules
`npx expo install expo-audio expo-keep-awake expo-haptics expo-sharing expo-file-system expo-asset expo-secure-store expo-updates expo-store-review lottie-react-native` (retry with plain `npm install` if npm runs out of memory, as before). Read each module's SDK 58 page for its plugin options. Done when `npx expo-doctor` passes.

### 2. App config
`app.json`: plugins for `expo-audio` (no background, no mic), `expo-font` (embedded fonts), `expo-secure-store`, `expo-updates` settings from `update:configure`; `ios.supportsTablet: false`; `ios.privacyManifests`; `android.blockedPermissions`. `eas.json`: channels per profile, `x86_64` in production. Done when `npx expo config --type prebuild` shows all of it.

### 3. SecureStore session
`src/lib/secure-session-storage.ts` and its test; `src/lib/supabase.ts` uses it (one-time move from `localStorage`). Done when sign-in survives an app restart on the new build and `localStorage` holds no auth key.

### 4. Fonts and splash
Embed the fonts and stop holding the splash for `useFonts` on native builds that embed them (keep it for Expo Go and web). Done when a cold start shows Fraunces with no fallback-font flash.

### 5. Capabilities check and generated-file review
A dev-only "Native modules" section on `/design-system` lists each module as present or missing (`requireOptionalNativeModule` / `TurboModuleRegistry`). Run the scratch prebuild and check the manifest and plist as in Decisions.

### 6. Build and docs
You run `npx eas-cli@latest build --profile development --platform android` (and iOS when ready). README checklist ticks updated; AGENTS.md gets the lasting rules.

## Verification
- `npx expo lint`, `npx tsc --noEmit`, `npm test`, `npx expo-doctor` pass.
- Scratch prebuild: no `RECORD_AUDIO`, location, overlay, exact-alarm or legacy storage permissions on Android; `POST_NOTIFICATIONS` present; iOS has no `UIBackgroundModes` audio and no microphone usage string, and includes the privacy manifest.
- On the new dev build (Argent on your phone): `/design-system` shows every module present; the app opens without a font flash; parent sign-in survives a restart; the email code, banner, reminder and delete-account flows still work.
- Older builds keep working: the capability checks and `native-auth.ts` guard mean a missing module hides a feature instead of crashing.

## AGENTS.md updates
- Expo: list the native modules this build includes and the rule "add native modules in batches with a plan; check `/design-system` → Native modules on each new build".
- Who owns what → Auth: session in SecureStore (chunked adapter), not `localStorage`.
- New bullets: OTA updates (`expo-updates`, fingerprint runtime version, channels; never publish an update across native changes), permissions blocklist and privacy manifest (keep in step when adding modules).
- Replace "every eas.json profile builds Android `arm64-v8a` only" with "development/preview arm64; production arm64 + x86_64".
- README checklist: tick what this plan completes.

## Result
Steps 1–5 built. Ten native modules installed; `app.json` / `eas.json` configured; Supabase session moved to SecureStore (chunked, one-time migration); dev-only "Native modules" list on `/design-system`; README checklist ticked; SDK 58 patch updates applied (`expo` 58.1.2, `react-native` 0.88.2, `react-native-screens` 4.31, `expo-router` 58.0.35 and others) so the new build is current. Lint, type check and tests pass. A local Android prebuild confirmed the permissions (generated folders deleted afterwards, package.json scripts restored).

Changes from the Decisions, made while building:
- **Fonts:** embedded with the `expo-font` plugin, but the splash still waits for `useFonts` on native. Android names embedded fonts after the file (matches the app's keys); iOS uses the family name stored in the file, which doesn't, so `useFonts` still registers the names there.
- **`expo-audio` defaults** are background playback **on** and Android `RECORD_AUDIO` **on**; both are now set off explicitly. The prebuild still showed `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, so both are in `blockedPermissions` too.
- **iOS output** can't be generated on Windows; the iOS settings were checked with `npx expo config --type introspect` (no `UIBackgroundModes`, no microphone string). Check the privacy manifest in the first iOS EAS build.
- **SecureStore** is loaded only when the binary has it (older builds keep `localStorage`), like `native-auth.ts`.
