# 05 · App links (open the app from https://versewood.expo.app/open)

Status: built, waiting for the SHA-256, deploy and new build (see Result)

## Goal
A link to `https://versewood.expo.app/open` (from an email, a message or the support page) opens the Versewood app on a phone that has it. Without the app, or on a computer, the same link shows a small web page with an "Open Versewood" button and a note that Versewood is coming soon to the stores. Copied from Blinger's plan 20 (`C:\Users\danie\Desktop\blinger\blinger`).

## Decisions
- **Same mechanism as Blinger:** iOS Universal Links and Android App Links on the EAS Hosting domain `versewood.expo.app` (already deployed: `/` and `/support` answer 200), verified by files the website serves:
  - `public/.well-known/apple-app-site-association`: `applinks.details[{ appID: "<TeamID>.com.kronium.Versewood", paths: ["/open", "/open/*"] }]`, `apps: []`.
  - `public/.well-known/assetlinks.json`: `com.kronium.Versewood` with SHA-256 certificate fingerprints.
  - `app.json`: `ios.associatedDomains: ["applinks:versewood.expo.app"]`, and an `android.intentFilters` entry (`VIEW`, `autoVerify: true`, `https` / `versewood.expo.app` / `pathPrefix: "/open"`, categories `BROWSABLE` + `DEFAULT`).
- **Only `/open` opens the app.** `/support`, `/delete-account` and every other path stay on the web, because store reviewers and people without the app must reach them in a browser.
- **In the app:** `src/app/+native-intent.tsx` re-exports `redirectSystemPath` from `src/lib/linking/open-link.ts`, which sends `/open`, `/open/*` and `versewood://open` to `/` and leaves every other path alone. Nothing from the link is trusted or kept. It never throws: an unreadable link goes to `/`. Unit-tested as in Blinger.
- **Web fallback, `src/app/open.tsx`:** public page like `/support`: heading "Open Versewood", one line "If Versewood is on this phone, this link opens it.", an "Open Versewood" button to `versewood://open` (for in-app mail browsers where the system link doesn't fire), and a note that Versewood is coming soon to the App Store and Google Play. No sign-in, no tracking. Not linked from inside the app.
- **Page titles (fix found in Blinger):** SDK 58 static rendering ignores `expo-router/head`, so `/open`, `/support` and `/delete-account` export `generateMetadata()` from `expo-router/server` for their `<title>` and description. This fixes the missing `<title>` noted in the support work.
- **Fingerprints and Team ID:**
  - Apple Team ID: from you (Apple Developer › Membership). If Versewood is on the same Apple account as Blinger, it is `657L73YR5B`.
  - Android: the EAS upload key SHA-256, read from the installed dev build (`adb` + `keytool -printcert -jarfile`) when your phone is connected, or copied from expo.dev › Versewood › Credentials › Android. Play's app-signing key is added after the first Play upload (Play Console › App integrity), as in Blinger.
- **`store.config.json`:** `supportUrl` becomes `https://versewood.expo.app/support` (it was a placeholder).
- **Needs a new native build** (associated domains and intent filters are native config). EAS turns on the Associated Domains capability for the App ID. Batch it with plan 04's build if that hasn't been made yet.

## Out of scope
- Links into specific screens (a story, the Scripture page). This plan only opens the app.
- Supabase email links (accounts use typed codes).
- Smart app banners and store redirects (once the stores are live).
- Your own domain (switch later: new associated domain + intent filter host, new build, same files on the new site).

## Steps
### 1. Link handling in the app
`src/lib/linking/open-link.ts` + test, `src/app/+native-intent.tsx`. Done when the tests pass (opens `/` for `/open`, `/open/x?y`, `versewood://open`; leaves `/support`, `/opener` and other paths alone).

### 2. Web fallback and page titles
`src/app/open.tsx` + `src/features/parents/open-app-screen.tsx`, strings, `generateMetadata` on `/open`, `/support`, `/delete-account`. Done when the exported web build serves all three with their `<title>`.

### 3. Verification files and config
`public/.well-known/` files, `app.json` associated domains and intent filter, `store.config.json` support URL. Done when `npx expo config --type prebuild` shows both, and the exported `dist/client/.well-known/` holds both files.

### 4. Deploy and build (you)
`npx expo export -p web --max-workers 1` then `npx eas-cli@latest deploy --prod`; then the new dev build.

## Verification
- `npx expo lint`, `npx tsc --noEmit`, `npm test` pass.
- After the deploy: `https://versewood.expo.app/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` load as JSON (HTTP 200, no redirect); `/open` shows the fallback page with its title.
- On the new build (Argent): `adb shell pm get-app-links com.kronium.Versewood` shows `versewood.expo.app` as verified; opening `https://versewood.expo.app/open` opens the app at Home; `/support` still opens in the browser.

## AGENTS.md updates
- App links: the `/open`-only rule, the two files, `+native-intent.tsx` / `open-link.ts`, the fingerprint list (EAS upload key now, Play's app-signing key after the first upload; any new key goes in both `assetlinks.json` and the Google Android OAuth clients), redeploy the website after changing them.
- Web pages: titles through `generateMetadata` (not `expo-router/head`) for statically rendered routes.

## Result
Steps 1–3 built as planned (Team ID `657L73YR5B`). `open-link.ts` + `+native-intent.tsx` (2 tests), the `/open` fallback page (1 test), `generateMetadata` titles on `/open`, `/support`, `/delete-account` (confirmed in the served HTML: the old `Head` titles never rendered), both `.well-known` files, `associatedDomains` and the `autoVerify` intent filter, `supportUrl` set to `https://versewood.expo.app/support`. Lint, type check, 115 tests and the web export pass; a local `expo serve` returns both verification files with HTTP 200.

Still open:
- `assetlinks.json` holds the placeholder `REPLACE_WITH_EAS_UPLOAD_KEY_SHA256`: the phone wasn't connected to read the installed build's certificate. Fill it before deploying (adb + keytool, or expo.dev › Credentials › Android).
- Locally the Apple file is served as `application/octet-stream`; check the content type on the live site after the deploy.
