# 01 · Foundation: design system, routes, API client, contract schemas, local database, tests

Status: built, device verification pending (see Result)

## Goal
The create-expo-app template is gone. Versewood opens to its own tabs (Home, Explore, Library) in the Versewood look, with story routes in place. Underneath are the pieces every later plan builds on: twrnc design tokens and core UI primitives, centralized strings, Zod schemas for the v1 API contract, a typed backend client (with a marked fixture adapter while `api-versewood` isn't reachable), the versioned SQLite database with one anonymous local profile, and a Jest test setup. This is milestone 1 of the brief. Nothing playable yet.

## Decisions
- Styling is **twrnc** (user choice, same as Havenly). Tokens live only in `tailwind.config.js`; `src/theme/index.ts` builds one `tw` with `create(require("../../tailwind.config.js"))` and exports `tw`, `color(token)`, `iconSize`, `control`, `motion`. No hex, `rgba(`, `fontSize` or `fontWeight` anywhere in `src/` outside the theme. twrnc caveat from Havenly: each plugin keeps only its last `addUtilities` call, and composite text styles are style objects.
- **Light and dark** both follow the system (`userInterfaceStyle` stays `automatic`, brief requires light/dark readability). Semantic color tokens get a dark value through twrnc `dark:` utilities, with `useDeviceContext(tw)` in the root layout. Light: `canvas` parchment #FAF5E9, `ink` forest #172F28. Dark: `canvas` forest #172F28, `ink` parchment #FAF5E9. Brand tokens: `forest`, `olive` #294D40, `gold` #F4DFAB, `parchment`, `clay` #B76A3E. Scene accents `storm-teal`/`storm-navy` are proposed (values picked with the first story's art, not here). Every text/background pair is contrast-checked (WCAG AA 4.5:1 body, 3:1 large); gold is never small text on parchment.
- **Fonts (default picked):** Fraunces (editorial serif, headings) and Atkinson Hyperlegible Next (body, designed for legibility, good for 8–12 readers). Both SIL OFL via `@expo-google-fonts/*`; loaded with `useFonts` in `src/app/_layout.tsx` (works in Expo Go), splash held until loaded on native only. Each weight is its own family (`font-regular|medium|semibold|bold` set `fontFamily`, never `fontWeight`). Text respects system font scaling (no `allowFontScaling={false}`); layouts are checked at the largest size.
- Text always goes through `AppText` (`variant`: `display`, `heading`, `title`, `body`, `caption`, `label`, `button`). Icons are `lucide-react-native` (+ `react-native-svg`) through `Icon`. Touch targets ≥ 48 (`control.md`), which also covers iOS 44pt.
- **Tabs:** JS tabs from `expo-router/js-tabs` with our own `AppTabBar` (as Havenly: full control over the look, lucide icons, tab screens stay mounted). Tabs: Home, Explore, Library. No empty Bible tab (brief: first slice uses the per-story Scripture screen).
- **Routes created now (thin shells, empty states only):** `(tabs)/index`, `(tabs)/explore`, `(tabs)/library`, `story/[storyId]/index`, `story/[storyId]/play`, `story/[storyId]/scripture`, `story/[storyId]/reflect`, `settings` (basic audio/accessibility placeholders; becomes part of the gated parent area later), `design-system` (dev only; redirects home in release builds).
- **Strings:** all UI copy in `src/strings/en.ts` (typed object, `t.home.title` style). English only; no i18n library yet.
- **Contract schemas** in `src/schemas/` mirror AGENTS.md "Shared API contract (v1)" exactly with Zod 4 (`z.infer` types exported). Extra checks: normalized rects in 0..1 and inside the scene, layer ids unique per scene, every `assetId`/`layerId` resolves in the manifest, cover asset is in `assets`, `contentVersion` positive integer, `schemaVersion` literal 1, HTTPS URLs in production builds (`__DEV__` allows `http:` for LAN backends).
- **API client** in `src/services/api/`: `createApiClient({ baseUrl, fetch, timeoutMs = 10000 })` with `AbortController` timeout and caller abort, `{data}` envelope parsing through the schemas, and one `ApiError` type with `kind: "network" | "timeout" | "http" | "invalid-response"`, `status`, `code`, `message` (safe for users), `requestId`, `retryAfterMs`. TanStack Query (`QueryClientProvider` in the root layout): no retries for 4xx except up to 2 retries for 429 honoring `Retry-After`; network errors retry twice with backoff. Scripture queries: `gcTime: 0`, never persisted (no query persister installed at all).
- **Fixture adapter:** when `EXPO_PUBLIC_API_URL` is empty, the client serves `src/services/api/fixtures/` (story summaries only; no Scripture text is faked: the passage fixture returns a 503-style `ApiError` so the "unavailable" state is what shows). Every fixture response is visibly marked (a "Sample data" badge in dev) and logged once.
- **Local database:** `expo-sqlite`, database `versewood.db`, opened by `SQLiteProvider` with `onInit={migrate}` and `useSuspense`. Migrations are an ordered array in `src/storage/migrations.ts`, each run inside `withTransactionAsync` and recorded with `PRAGMA user_version`; `PRAGMA journal_mode = WAL` and `foreign_keys = ON` on open. Migration 1 creates the six tables from AGENTS.md "Engine and local data" and inserts one anonymous profile (`id 'local'`, mode `explore`, no label). Repositories in `src/storage/` (`profiles`, `progress`, `bookmarks`, `settings`) are plain functions taking the db; `resetLocalData(db)` wipes and re-seeds. Web needs the docs' Metro setup (wasm asset + COEP/COOP headers) so the site still runs for screenshot checks.
- **Tests:** `jest-expo` preset (Jest 30, per SDK 58 docs), `@testing-library/react-native` 14+, `@types/jest` in tsconfig `types`. Tests live in `__tests__/` folders beside the code. `npm test` runs once (no watch) so it can be a check.
- **Template removal:** delete `src/components/*` (template), `src/constants/theme.ts`, `src/hooks/use-*`, `src/global.css`, `assets/images/tabIcons`, `react-logo*`, `expo-*` template images, `tutorial-web.png`, and the now unused `android-icon-*.png` and `assets/expo.icon`. `scripts/reset-project.js` and its npm script go too. This clears the existing lint/type errors (they're all in template files).
- **Splash:** ported from Havenly's `generate-splash.mjs`: gold mark (no wordmark yet) on forest, sized inside Android 12+'s splash circle; `expo-splash-screen` `backgroundColor` #172F28, `imageWidth` 200. `npm run generate:splash`.
- New dependencies (approved with this plan): `twrnc`, `lucide-react-native`, `react-native-svg`, `@expo-google-fonts/fraunces`, `@expo-google-fonts/atkinson-hyperlegible-next`, `zod`, `@tanstack/react-query`, `expo-sqlite`; dev: `jest-expo`, `jest`, `@types/jest`, `@testing-library/react-native`. All through `npx expo install` (Windows: `"--" --dev` for dev deps). Zustand, expo-audio, Lottie and file-system arrive with the plans that use them.
- Verification on this Windows machine: web in Chrome at phone width, the Android emulator through Argent, then the owner's phone in Expo Go. Everything in this plan runs in Expo Go.

## Out of scope
- The story player, scene engine, audio, animation, Lottie/Rive (plan 03+).
- Real story content and art (the brief's "Peace in the Storm" is its own plan).
- The Dynamic Island banner and notifications (plan 02).
- Downloads, parent gate, bedtime mode, Sermon Notes (later plans).
- Any `api-versewood` work. Its contract is unchanged.

## Steps
### 1. Clean out the template and add the test setup
Delete the template files listed in Decisions and the `reset-project` script. Leave a minimal `src/app/_layout.tsx` (Stack) and `src/app/index.tsx` placeholder so the app still opens. Install `jest-expo jest @types/jest @testing-library/react-native` as dev deps, add `"test": "jest"` and the `jest` preset block (with the docs' `transformIgnorePatterns`, plus `@expo-google-fonts/.*`, `lucide-react-native`, `react-native-svg`) to `package.json`, and `"types": ["jest"]` to `tsconfig.json`. Add one trivial test to prove the harness runs. Done when `npx expo lint`, `npx tsc --noEmit` and `npm test` all pass.

### 2. Design tokens, fonts and splash
Install `twrnc`, the two font packages, `lucide-react-native`, `react-native-svg`. Write `tailwind.config.js` (colors with the light/dark semantic pairs, font families, type scale, radii, `screen` spacing 20, shadows) and `src/theme/index.ts` as in Decisions. Load fonts in the root layout with `useFonts`, hold the splash on native. Add `useDeviceContext(tw)`. Port `scripts/generate-splash.mjs` from Havenly (`C:\Users\danie\Desktop\havenly\havenly\scripts\generate-splash.mjs`) to Versewood colors and the mark only, add `generate:splash`, update the splash plugin config, run it. Add a contrast unit test over every declared text/background token pair (pure function, WCAG formula). Done when the app shows parchment with Fraunces text in light mode and forest in dark mode.

### 3. UI primitives and the design-system screen
Create `src/components/ui/`: `AppText`, `Icon`, `Button` (primary forest/gold-on-forest, secondary, ghost; sizes; pressed, disabled and loading states; `accessibilityRole="button"`, min height `control.md`), `Card` (rounded, subtle border/shadow), `Screen` (safe-area wrapper with canvas background and `screen` padding), `EmptyState` (icon, title, body, optional action), `ErrorState` (message plus retry, used for offline/timeout/429/503), `Badge` (incl. "Sample data" and "Retelling"/"Scripture" labels). Add `src/strings/en.ts`. Build `src/app/design-system.tsx` previewing every primitive in both themes (dev only; release redirects home). Done when every primitive is visible on `/design-system`, readable with large text and correct under a screen reader on the emulator.

### 4. Routes and tab bar
Create `(tabs)/_layout.tsx` with JS tabs and `AppTabBar` (Home, Explore, Library; lucide icons; filled/active state; labels from strings; respects safe area; tab screens pad their bottom by the bar height). Root `_layout.tsx` is a Stack holding `(tabs)`, `story/[storyId]/*` and `settings`. Each route file only renders a screen from `src/features/<feature>/` (`stories` for home/explore/detail, `library`, `story-player` for play, `scripture`, `parents` for settings). Screens show proper empty states from strings; the story routes show the `storyId` they received and links to each other. Done when every route opens on web and the emulator and Back works everywhere.

### 5. Contract schemas
Install `zod`. Write `src/schemas/` (`asset`, `story`, `scene`, `scripture`, `envelope`) matching the contract and the extra checks in Decisions; export types. Unit tests: a valid manifest passes; each extra check rejects (out-of-range rect, duplicate layer id, dangling asset/layer id, cover not in assets, non-HTTPS URL in production mode, wrong `schemaVersion`); error envelope parses. Done when `npm test` passes these.

### 6. API client, Query provider and fixtures
Install `@tanstack/react-query`. Write `src/services/api/client.ts`, `errors.ts`, `endpoints.ts` (`getHealth`, `listStories`, `getStory`, `listTranslations`, `getPassage`; audio left for later), `fixtures/` and `query.ts` (QueryClient defaults and retry policy from Decisions; query keys). Read `EXPO_PUBLIC_API_URL` once in `src/services/api/config.ts`. Wrap the root layout in `QueryClientProvider`. Home lists stories from `listStories` with loading, error (using `ErrorState`) and empty states, and shows the "Sample data" badge for fixtures. Unit tests with an injected fake `fetch`: success envelope, error envelope maps to `ApiError` with `requestId`, timeout → `kind: "timeout"`, invalid body → `invalid-response`, 429 with `Retry-After` gives `retryAfterMs`, retry policy (no retry on 404, bounded on 429). Done when Home shows the fixture stories with no URL set, and real data when `EXPO_PUBLIC_API_URL` points at a running `api-versewood` (if available; otherwise ❌ with that reason).

### 7. Local database
Install `expo-sqlite`. Apply the docs' Metro web setup (`npx expo customize metro.config.js`, wasm asset ext, COEP/COOP headers). Write `src/storage/db.ts` (provider + `migrate`), `migrations.ts`, and the repositories. The migration runner takes a minimal db interface so it's testable: unit tests run migrations against an in-memory fake that records statements (version bump, idempotent re-run, failure leaves `user_version` unchanged). Wire `SQLiteProvider` into the root layout; Settings shows a "Reset local data" button (confirmation dialog) that calls `resetLocalData`. Library reads bookmarks/progress for the local profile and shows its empty state. Done when the app starts cleanly on a fresh install and after a relaunch, and reset works.

### 8. Docs
Replace the template `README.md` with Versewood setup: install, `.env.example` (`EXPO_PUBLIC_API_URL` for device/emulator/production), commands, icon/splash scripts, tests, Argent. Done when a fresh clone can follow it.

## Verification
- `npx expo lint`, `npx tsc --noEmit`, `npm test` all pass (paste output).
- `npx expo-doctor` reports no issues (or each one is explained).
- Web (`npx expo start --web`, Chrome at 390×844): screenshot Home, Explore, Library, a story route, Settings and `/design-system` in light and dark.
- Android emulator via Argent: open every tab and story route; check TalkBack labels on the tab bar and buttons; set font scale to the largest and confirm nothing clips; toggle dark mode.
- No network (airplane mode) with `EXPO_PUBLIC_API_URL` set: Home shows the offline `ErrorState` with retry, not a crash; with it empty, fixtures load and are badged.
- Fresh install → relaunch → Reset local data → relaunch: no errors; `user_version` is 1.
- End to end on the owner's phone in Expo Go: app opens with the new icon and splash, tabs switch instantly, story routes open from Home, Back returns.

## AGENTS.md updates
- Design system: replace "Tokens are defined once in `src/theme/` (to be created…)" with the real token list, fonts, `AppText`/`Icon`/primitives, `/design-system`, light+dark rule, and the splash line (replace "The splash is still the template's…").
- Expo: tabs are `expo-router/js-tabs` + `AppTabBar`; route list becomes "current" instead of "planned"; Metro web setup for expo-sqlite; fonts via `useFonts` (Expo Go).
- Who owns what: API client details (`ApiError` kinds, retry policy, fixture adapter rule), SQLite provider/migrations/repositories.
- Commands: `npm test`, `npm run generate:splash`.
- Remove the note that the template screens still exist.

## Result
Built all 8 steps. `npx expo lint`, `npx tsc --noEmit`, `npm test` (56 tests, 5 suites) and `npx expo-doctor` (20/20) pass. Web rendered once in Chrome (Home: parchment canvas, Fraunces + Atkinson loaded, tab bar), then Metro was killed by low memory (~1 GB free with VS Code, Chrome and two Claude sessions open), so the remaining web, emulator and phone checks are still to run.

Changes from the Decisions above, made while building:
- **Dark mode** uses `useTheme().color(token)` (semantic `[light, dark]` pairs in `tailwind.config.js`), not twrnc `dark:` classes: React Compiler caches constant `tw\`\`` calls, which would freeze one theme. twrnc keeps layout, spacing, radii and `type-*`.
- **SQLite** opens lazily through `getDb()` (`src/storage/db.ts`) and is read through React Query (`src/storage/queries.ts`), not `SQLiteProvider`: the web build renders on the server, where SQLite can't open.
- Line heights sit at or above each font's own height (Fraunces 1.233×, Atkinson 1.30×), so Havenly's Android descender padding isn't needed.
- Jest: `npm test` runs `--runInBand` (parallel workers ran this PC out of memory); `lucide-react-native` is mapped to its CJS build and `standard-navigation` is transformed.
- npm on this PC: `npx expo install … -- --dev` put packages in `dependencies`; use `-- --save-dev`.
