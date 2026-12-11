# Versewood

Expo React Native app: **Versewood: Bible Stories** (working title, pending trademark/domain/store checks). A premium, ad-free interactive Christian storybook for iOS and Android. Tagline: **Step into the story of Scripture.** Children step through narrated, illustrated "Living Storybook Diorama" scenes, then read the original passage and reflect on it. A second pillar comes after the first story slice works: **Sermon Notes** for parents and teens (Reflect 13+), a Bible and church notes in one place (sermon title, typed notes, linked Scripture passages, cross-references) so nobody has to split-screen and copy verses across.

This file is the project's memory: it holds every decision that is still true. Plans in `prompts/` are history. `prompts/00-product-brief.md` is the founding build brief: open it for product depth (competitors, story notes, launch gate). Where it and this file differ, this file wins.

## Commands

~~~bash
npx expo install <package>  # ALWAYS use instead of npm install: resolves SDK-compatible versions (npm project: package-lock.json)
npx expo start              # dev server
npx expo lint               # lint
npx tsc --noEmit            # type check
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
npx eas-cli@latest <cmd>    # EAS builds, submits, and updates (use instead of bare `eas`)
npm test                    # Jest (jest-expo), --runInBand: parallel workers run this PC out of memory
npm run generate:app-icon     # assets/brand/versewood-mark.svg → icon.png, logo-mark.png, favicon.png
npm run generate:android-icon # logo-mark.png → android-adaptive-foreground.png (run after the one above)
npm run generate:splash       # the mark → splash-icon.png, sized for Android 12+'s splash circle
npx eas-cli@latest metadata:push  # App Store listing from store.config.json (gitignored: holds App Review contact details)
~~~

The dev PC has ~8 GB RAM: start Metro with `--max-workers 1`, and close other heavy apps before web checks (Metro was OOM-killed with VS Code + Chrome open). Dev dependencies: `npx expo install <pkg> -- --save-dev` (`-- --dev` puts them in `dependencies`). `.easignore` replaces `.gitignore` for EAS uploads: keep the mirrored entries in sync. It leaves out `.agents/`, `.claude/`, `.cursor/`, `.argent/`, `.vscode/` (their skills folders are Windows junctions that EAS CLI can't copy: EPERM symlink) and `prompts/`.

## Expo

- Expo ships breaking changes every SDK release, so don't trust memory. Before touching an Expo, EAS, or React Native API, check the `expo` major version in `package.json` (currently 58) and read `https://docs.expo.dev/versions/v<major>.0.0/`. For anything else, start from https://docs.expo.dev/llms.txt and follow its links. Don't assume the SDK numbers in the brief are installed.
- Routes live in `src/app/`: every file is a screen and `_layout.tsx` files define navigators. Route files stay thin and render a screen from `src/features/<feature>/`. Keep components, hooks, and logic outside `src/app/`. No API routes (`+api.ts`): the separate `api-versewood` service is the only backend.
- Source layout: `src/app/` (route shells), `src/components/ui/` (design-system primitives), `src/features/` (`stories`, `story-player`, `scripture`, `library`, `parents`), `src/engine/` (scene renderer, player state machine, audio controller), `src/services/api/` (backend client), `src/storage/` (SQLite), `src/schemas/` (Zod), `src/content/` (bundled stories and asset resolver), `src/theme/`. Business logic stays out of screens.
- Routes (prompts/01): root Stack with themed native headers holds `(tabs)` (JS tabs from `expo-router/js-tabs` + our floating `AppTabBar`; Home `index`, `explore`, `library`; tab screens stay mounted and pad their bottom with `useTabBarInset()`), `story/[storyId]/index|play|scripture|reflect`, `settings` (basic audio/accessibility/data; becomes the gated parent area later) and `design-system` (dev only, redirects home in release). `(tabs)/bible` comes later; the first slice uses the per-story Scripture screen. Tests live in `__tests__/` folders, never under `src/app/` (every file there is a route).
- `ios/` and `android/` are generated. Never create or edit them by hand; configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code (Rive, Skia), switch to a development build (`eas build --profile development`). The dev machine is Windows, so there is no iOS simulator: verify on web, an Android emulator, and the owner's phone. Portrait UI; the scene viewport adapts (fixed logical aspect ratio, contain/letterbox) instead of forcing landscape. Respect safe areas, tablets, and orientation changes.

## Who owns what

Each tool has one job. Ask before moving a responsibility to a different tool.

- **Backend:** `api-versewood`, a separate Node.js + Express service backed by **Supabase** (Postgres, Storage). It owns every privileged operation: API.Bible calls and keys, published story manifests, asset hosting, caching, quotas. Its `AGENTS.md` holds the same API contract as below; change both together. The app never calls API.Bible or the database directly and never holds a Supabase service-role key, provider key, or privileged token.
- **Auth** (prompts/03): optional **parent** accounts via Supabase Auth (never Clerk); children never sign in and every story feature works signed out. supabase-js is used for Auth only (`src/lib/supabase.ts`, session in `expo-sqlite/localStorage`, `startAutoRefresh` on foreground; `.web.ts` stub is `null`, so accounts are native only): never `supabase.from(...)`. `AuthProvider` (`src/features/account/`) exposes `status`, `email`, `accessToken`, `signOut`. Methods: 6-digit email code (`signInWithOtp` + `verifyOtp` type `email`; the Supabase email template must include `{{ .Token }}`), plus Apple and Google (`use-apple-sign-in.ts` / `use-google-sign-in.ts` with `.web.ts` stubs, adapted from oq-agile-athletes; `signInWithIdToken`, Apple with a SHA-256 nonce via `expo-crypto`; `SocialAuthButtons` with oq's logos in `assets/images/brand/`). `native-auth.ts` loads Google Sign-In and `expo-crypto` only when the binary has them, so older dev builds hide those buttons instead of crashing. `plugins/with-google-sign-in-ios-scheme.js` (oq's) adds the iOS URL scheme from `EXPO_PUBLIC_IOS_CLIENT_ID` at prebuild; the library's own plugin is not used (it expects Firebase files). EAS builds can't read `.env*` (`.easignore`): every `EXPO_PUBLIC_*` value must also be an EAS environment variable. `/account` sits behind `ParentalGate` on every visit. Synced data goes only through api-versewood `/v1/me/*` with the bearer token.
- **Remote data:** TanStack Query over `api` from `src/services/api/` (`createApiClient`: injectable fetch, 10 s timeout, caller abort, `{data}` unwrap through Zod). Every failure is one `ApiError` (`kind: network|timeout|http|invalid-response`, `status`, `code`, safe `message`, `requestId`, `retryAfterMs`); `errorKindOf` maps it to `ErrorState`. Retries (`shouldRetry`): none for 4xx or invalid responses; network, timeout, 429 and 502/503 up to 2 more, 429 waiting `Retry-After` (capped 30 s). Backend URL (`resolveApiUrl` in `src/services/api/config.ts`, as in oq-agile-athletes): `npx expo start` loads `.env.development` (`http://localhost:3000`, api-versewood `npm run dev`); in development `localhost` is rewritten to `10.0.2.2` on the Android emulator and to Metro's LAN IP on a phone. Exports and release builds use `.env.production` or, without it, `PROD_API_URL` https://api-versewood.onrender.com (Render free plan: the first request after idle can hit the 10 s timeout while it wakes; retries cover most of it). `EXPO_PUBLIC_API_URL=fixtures` selects the fixture adapter (`isFixture`, story summaries only, badged "Sample data"; Scripture answers 503, never fake text). **Validation:** Zod 4 schemas in `src/schemas/` with the contract's extra checks (rects inside the scene, unique ids, every asset/layer reference resolves, HTTPS unless `__DEV__`). **Ephemeral player state:** Zustand. **Files/downloads:** `expo-file-system` + `expo-asset`.
- **Local data:** `expo-sqlite`, `versewood.db`, opened lazily by `getDb()` (`src/storage/db.ts`: WAL, foreign keys, `migrate`) and read through React Query hooks in `src/storage/queries.ts` (`localKeys`), never a `SQLiteProvider` (the web build renders on the server, where SQLite can't open). Migrations are appended to `MIGRATIONS` in `src/storage/migrations.ts`, never edited once shipped. Repositories in `src/storage/repositories.ts` take the db and bind every value. Web needs `metro.config.js`'s wasm + COEP/COOP setup.
- **Animation:** Reanimated for transforms, parallax, sway, fades and transitions. Lottie (`lottie-react-native`) for rain, sparkles, fire and one-shot effects. Rive only for genuinely interactive rigged characters, after a small spike proves the current React Native runtime works with the New Architecture and a dev build (named state inputs, static fallback). Skia (`@shopify/react-native-skia`, installed for the banner's goo layer) only for a measured need (particles, shaders, lighting); because Skia ran Havenly's EAS builds out of memory, `plugins/with-gradle-memory-limits.js` runs Gradle one task at a time and every eas.json profile builds Android `arm64-v8a` only (32-bit and x86 emulators can't install those builds). No device tilt by default (no sensor permission).
- **Notifications** (prompts/02): local only, `expo-notifications` with `enableRemoteNotifications: false`, no push token. One optional daily "Story time" reminder a parent turns on in Settings (off by default, permission asked only then, preset times, prefs in SQLite `settings`), in `src/lib/notifications/reminders.ts`; `ReminderSync` in the root layout reschedules it, banners it in the foreground and opens Home on tap. Reminders never mention progress, streaks or the child.
- **Audio:** `expo-audio`, separate channels for narration, ambience, optional music and SFX, with independent volumes and captions. Handle interruption, backgrounding, route changes, scene advance, replay, mute and disposal; pause/resume all channels together. No unexpected loud autoplay.
- **Scripture:** API.Bible through the backend. BSB is the default candidate (WEB as approved alternative); never hardcode guessed Bible, passage or audio IDs. Others (NIrV/NLT/CEV) only with rights.
- **Sermon Notes** (later pillar, its own plan): notes are typed by the person, never transcribed. A note is your own account of what you heard, so there is no live transcription, no microphone permission and no audio recording. Notes live on-device in SQLite (no sync until accounts exist). Linked passages and cross-references come through `api-versewood` (the cross-reference source and its license are decided in that plan); the note stores only references (USFM IDs), never copied Scripture text unless the translation's terms allow it.
- **Device testing:** Argent (`@swmansion/argent`, local devDependency, telemetry off), set up by `argent init --local`: MCP config in `.mcp.json` (also `.cursor/`, `.vscode/`), rules in `.claude/rules/argent.md`, skills in `.claude/skills/` and `.agents/skills/` (`skills-lock.json`). Use it to drive the Android emulator and read Metro/JS state; follow its rules file.
- **Analytics and crash reporting:** none. No third-party analytics/crash SDK without an explicit privacy review.

## Shared API contract (v1)

Base URL `EXPO_PUBLIC_API_URL` (physical device: `http://192.168.x.x:3000`; Android emulator: `http://10.0.2.2:3000`; HTTPS in production). Successes are `{ "data": ... }`; errors are `{ "error": { "code": "STRING", "message": "Safe user-readable message", "requestId": "string" } }`. 400 bad input, 404 missing, 429 quota/rate limit, 502 upstream failure, 503 unavailable; honor `Retry-After`. Don't retry 4xx except a bounded 429. Public routes need no child identity. Never block a bundled story because the network is offline.

| Method/path | Response data |
|---|---|
| GET /health | `{status:"ok"}` |
| GET /v1/stories?limit=20&cursor=... | `{items:StorySummary[],nextCursor:string\|null}` |
| GET /v1/stories/:storyId | `StoryManifest` (published only) |
| GET /v1/scripture/translations | `{items:Translation[]}` |
| GET /v1/scripture/passages/:passageId?translation=BSB | `ScripturePassage` |
| GET /v1/scripture/audio/:chapterId?translation=BSB | `ScriptureAudio` (later, feature gated) |

```ts
type Mode = 'discover' | 'explore' | 'reflect';
type Asset = { id:string; kind:'image'|'lottie'|'rive'|'audio'; url:string; sha256:string; bytes:number; mime:string };
type StorySummary = { id:string; title:string; description:string; testament:'old'|'new'; reference:string; coverAsset:Asset; themes:string[]; estimatedMinutes:number; modes:Mode[]; contentVersion:number };
type Rect = { x:number;y:number;width:number;height:number }; // normalized 0..1, fits within scene
type Layer = Rect & { id:string;assetId:string;zIndex:number;animation?:'none'|'sway'|'float'|'fade'|'pulse';loop?:boolean }; // ids unique per scene
type Hotspot = Rect & { id:string;label:string;action:{type:'play-animation';layerId:string}|{type:'play-audio';assetId:string}|{type:'reveal-text';text:string}|{type:'next-scene'} };
type SceneVariant = { text:string;narrationAssetId?:string;captions?:{startMs:number;endMs:number;text:string}[] };
type Scene = { id:string; title:string; passageIds:string[]; layers:Layer[]; hotspots:Hotspot[]; ambientAssetId?:string; variants:Partial<Record<Mode,SceneVariant>> };
type StoryManifest = StorySummary & { schemaVersion:1;aspectRatio:number;assets:Asset[];passageIds:string[];scenes:Scene[];reflectionQuestions:Partial<Record<Mode,string[]>>;memoryVerseId?:string;relatedStoryIds:string[] };
type Translation = { code:string;name:string;copyright:string;audioAvailable:boolean };
type ScripturePassage = { translation:string;passageId:string;reference:string;copyright:string;attributionUrl:string;verses:{id:string;text:string}[];cacheExpiresAt:string|null };
type ScriptureAudio = { translation:string;chapterId:string;resourceUrl:string;expiresAt:string|null;timecodes:{verseId:string;startMs:number;endMs:number}[];copyright:string;downloadAllowed:boolean };
```

- IDs are stable lowercase story slugs and USFM-style passage IDs (`MRK.4.35-MRK.4.41`). Assets are referenced by ID and the cover asset is in `assets`. `schemaVersion` is the contract version; `contentVersion` increases per story. Timestamps are ISO UTC. Reject malformed data; URLs are HTTPS in production.
- `cacheExpiresAt: null` means don't persist or reuse beyond the current view. Scripture queries default to no persistence and no reuse across view sessions; obey expiry and purge stale entries. No client storage of upstream audio unless `downloadAllowed` and approved policy. Audio timecodes may be empty (fall back to plain playback). Offline Scripture shows the reference and a clear unavailable message, never fabricated text.

## Rules

- **Scripture is never altered.** Show original wording, verse order, translation, reference and the provider's copyright/attribution. Original retellings are clearly labeled as retellings, separate from Scripture. Never silently fake production Scripture: fixtures are marked as fixtures.
- **Biblical fidelity:** interactions reveal events, they never change biblical outcomes (a child does not perform Jesus' miracle). Don't equate faith with never feeling afraid or promise hardship disappears. Every story gets pastoral/educator review before release.
- **Children's privacy** (UK Children's Code, UK GDPR, Apple Kids Category, Google Families, COPPA where applicable): no child accounts or child names (parent accounts are optional and gated), no ads, tracking, child telemetry, exact birth dates, persistent device IDs or unnecessary permissions. Nothing about progress or profiles leaves the device. Offer reset/delete local data. External links and purchases sit behind a parental gate (which is not legal consent).
- **No manipulation:** no streaks, countdowns, or rewards tied to faith. Payments are deferred; never paywall core Scripture access.
- **Age modes:** the data model supports Discover (4–7), Explore (8–12), Reflect (13+); Explore ships first. Never label one mode as another: fall back explicitly to an available mode.
- **Remote content is data, never code.** No script/eval or arbitrary action names from manifests. Downloads verify byte limits, SHA-256, MIME, an HTTPS allowlisted origin and disk space; write to temp files and promote atomically; the old version stays usable until the new one is complete. Never cache licensed Scripture inside a story package unless approved.
- **Assets:** original, licensed art and audio only; never copy competitor artwork or distinctive layouts. Placeholders are marked as prototype. Record provenance, license, source, creator and attribution in the asset registry. Human narration preferred; synthetic voice only for prototypes or explicitly approved releases.
- Secrets never reach the app bundle. The app's env holds only public values: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (RLS-locked database; never the service-role key), `EXPO_PUBLIC_WEB_CLIENT_ID`, `EXPO_PUBLIC_IOS_CLIENT_ID`. Never commit `.env`. Keep variable names, without values, in `.env.example`.
- Ask before adding a dependency or service, changing the API contract, or deleting data. Install only what the current milestone needs, and prefer Expo modules over third-party libraries.
- Whenever you need input from the user, ask through your tool's built-in question panel so they pick from options instead of typing. Give two to four clear options with the recommended one first. Fall back to plain text only if no such panel exists.

## Engine and local data

- Data-driven `SceneRenderer`, `AnimationLayer`, `HotspotLayer`, `AudioController`, `SceneController`. Player state machine: loading → ready → playing/paused → transitioning → completed, plus a recoverable error. Navigate scenes by stable ID, prevent double-advance, clean up audio and animation on unmount. Explicit next/back controls independent of hotspots, and accessible alternatives to every gesture. A failed optional animation falls back to still art and never traps the player.
- Scenes use 4–6 depth layers of transparent images with normalized coordinates and explicit z order; art and hotspots share one transform. Preload only the next scene, release the previous one, bound decoded image sizes, cancel obsolete loads.
- SQLite migrations are versioned and transactional: `local_profiles(id, display_label?, mode)`, `story_progress(profile_id, story_id, content_version, scene_id, completed, updated_at)`, `bookmarks(profile_id, story_id)`, `settings(key, value)`, `downloads(story_id, content_version, status, manifest_path, bytes)`, `downloaded_assets(hash, path, bytes)`. Progress saves at scene boundaries; a manifest update resumes by scene ID, restarting safely if the scene was removed. Migration 2 adds `sync_queue`. Account sync (`src/storage/sync.ts`, run by `AccountSync` in the root layout after sign-in and on foreground, at most every 5 min): the device SQLite stays the UI's source; write through `recordProgress` / `setBookmarked` (device first, then the account, queued on failure); progress merges newer-`updatedAt`-wins; bookmarks are a union on an account's first sync (`sync.mergedUserId`), then the account is authoritative after the queue is flushed; a 401 signs out.
- The first story is bundled with the same schema, through an asset resolver mapping asset IDs to static `require`s.

## How we build features

For a new feature or a change across several files. Small fixes and questions skip this.

1. **Understand.** Read the code involved. Open an earlier plan only if this feature builds directly on it (pick by file name); open `prompts/00-product-brief.md` for product detail. Read the current docs pages for the APIs you'll use, and load a matching skill if one exists (e.g. the Expo, Expo Router, animation, data-fetching or design-system skills). Don't write version-specific APIs from memory.
2. **Ask.** If a real decision is unclear (scope, visible behavior, data shape), ask in the question panel, batching questions into one round and following up only if the answers raise new ones. Pick defaults for the rest and list them. If a decision in this file looks wrong, raise it instead of changing it.
3. **Plan.** Copy `prompts/TEMPLATE.md` to `prompts/NN-feature-name.md` (next number) and fill it in. The plan must be self-contained, so a fresh session can build it from this file plus the plan alone. Backend work belongs in `api-versewood`; if a feature needs it, say what that repo must provide.
4. **IMPORTANT: stop and wait.** Write no app code until the user approves the plan. Ask for approval in the question panel (approve, or request changes). If they request changes, update the plan and ask again. On approval, set `Status: approved`.
5. **Build** step by step, checking each one. If a step turns out wrong, stop and explain instead of redesigning.
6. **Close out.**
   - Run the plan's Verification and give the report described under Reporting.
   - Add a short `## Result` to the plan and set `Status: done`.
   - Update this file: put each lasting decision in the section it belongs to. Replace or remove rules that are no longer true instead of appending. Keep this file under 150 lines.

## Building from designs

Designs are attached in the chat. Screens must match them exactly: layout, spacing, sizes, colors, type, radii, icons, and copy.

- Icons, fonts, and brand images come from `assets/` or the chosen icon library, never recreated from a screenshot. If an asset is missing, use a marked placeholder and list it.
- Map every color, font, spacing value, and radius to a design-system token. List values with no token in the plan as proposed new tokens instead of hardcoding them.
- UI plans describe the design (elements, states, tokens, assets) well enough to build without the image. If building in a new session, ask for the design to be attached again.
- After building, open the screen on web (`npx expo start --web`, then the route at `http://127.0.0.1:8081/<route>`, framed to phone width), screenshot it, and compare it with the design. List every difference, fix, and repeat. Then the user checks it on their phone. Report which values were estimated from an image.

## Design system

- Brand is **Versewood**. Visual style: Living Storybook Dioramas (layered paper-cut and textured gouache, depth, warm light, restrained movement, historically informed settings, consistent characters). Not stock animation or a video app.
- Tokens live only in `tailwind.config.js`. Brand: `forest` #172F28, `olive` #294D40, `gold` #F4DFAB, `parchment` #FAF5E9, `clay` #B76A3E (storm teal/navy are scene accents, added with the first story's art). Semantic `[light, dark]` pairs (`canvas`, `surface`, `ink`, `muted`, `border`, `primary`, `on-primary`, `accent`, `danger`, `shade`) follow the system theme. Read them with `useTheme().color(token)` inside the component, never twrnc `dark:` classes or module-level values: React Compiler caches constant `tw` calls and would freeze one theme. twrnc (`tw` from `@/theme`) is for layout, spacing, radii and `type-*`. No hex, `rgba(`, `fontSize` or `fontWeight` in `src/` outside `src/theme`. `src/theme/__tests__/contrast-test.ts` checks every text/background pair in both themes (4.5:1 text, 3:1 large/icons/controls); add new pairs there. `accent` is never body text; gold is never small text on parchment.
- Fonts (SIL OFL, `@expo-google-fonts/*`, loaded with `useFonts` in the root layout; splash held on native only): Fraunces SemiBold/Bold for `display`, `heading`, `title`; Atkinson Hyperlegible Next for `body`, `body-strong`, `caption`, `label`, `button`. Each weight is its own family. Line heights stay ≥ the font's own height (Fraunces 1.233×, Atkinson 1.30×) so Android never clips descenders. Text respects system font scaling.
- All text goes through `AppText` (`variant`, `tone`; headings get the header role). Primitives in `src/components/ui/`: `Icon` (lucide, stroke 2, decorative), `Button` (primary/secondary/ghost, loading, disabled), `IconButton` (48×48, required label), `Card`, `Screen` (safe area, canvas, scrolls), `Badge` (`sample`, `prototype`, `retelling`, `scripture`), `EmptyState`, `ErrorState` (offline/timeout/busy/unavailable/generic + retry), `TabBar`, `TextField` (visible label, error message), `ParentalGate` (word multiplication, three choices, untimed; logic in `src/lib/parental-gate.ts`). In tests, `await` every `fireEvent` (Testing Library 14 is async). Controls are at least `control.md` (48). Add new primitives to `/design-system`. `/support` and `/delete-account` (`src/features/parents/`, links from `src/lib/legal.ts`; the second is Google Play's account-deletion URL, kept in step with the in-app flow: Settings → Parent account → Delete account → `api.deleteAccount(token)` → sign out, keeping or removing device data) are public store-listing pages on EAS Hosting (`npx expo export -p web --max-workers 1`, then `npx eas-cli@latest deploy --prod`); no native screen links to it until the parental gate exists. Feedback: `showBanner(...)` (`src/lib/notifications/banner.ts`) shows the Dynamic Island banner (`src/components/ui/dynamic-notifications/`, ported from Havenly; `DynamicNotificationsHost` in the root layout; with reduced motion it's a plain fade card; on web, a toast); otherwise `toast.success|error|info` from `@/components/ui/toast` (never import the library in screens). Destructive actions confirm with `confirmAction` (`src/lib/confirm.ts`, Alert on native, `window.confirm` on web). Generous spacing, rounded cards, subtle textures. Support screen readers, large text, and system reduced motion (reduced motion removes rocking and particles, uses stills and fades; never flash lightning).
- All UI strings live in `src/strings/en.ts` (`t`); ship English only.
- App icon: a gold leaf growing from an open book on forest, from `assets/brand/versewood-mark.svg` (drawn in forest ink; the scripts swap in gold). `npm run generate:app-icon` writes `icon.png` (flattened, no alpha, for iOS), `logo-mark.png` and `favicon.png`; then `npm run generate:android-icon` scales the mark to 80% so the book's corners stay inside Android's 66dp safe circle (`android-adaptive-foreground.png`, also the monochrome icon). Keep the script `BACKGROUND` equal to `android.adaptiveIcon.backgroundColor`. Splash: the gold mark on forest (`npm run generate:splash`, `imageWidth` 200; the mark is trimmed and scaled inside Android 12+'s splash circle, so keep the script's `IMAGE_WIDTH` equal to app.json's).

## Reporting

End every piece of work that changes code (features and fixes, not answers to questions) with this report. Use these headings in this order, and leave out any section that would be empty.

- **Done:** one line on the outcome, then the files changed and what changed in each.
- **Verified:** each check with ✅ or ❌ and its evidence (command output, screenshot). List what wasn't checked as ❌ with the reason. Never mark something ✅ without running it.
- **You need to:** numbered actions only the user can take, such as keys, backend changes in `api-versewood`, dashboard settings, or assets to provide.
- **Test it yourself:** numbered steps to reproduce the result from a fresh start, ending with `Expected:` and what the user should see.
- **Notes:** defaults picked, trade-offs, and anything left for later.

## Checks

- Lint and type check pass before any task is called done. Run existing test scripts too; never claim release readiness without device tests.
- Screens that load data handle loading, error, empty, offline, timeout, 429 and 503 states.
- Tests cover schema validation, hotspot geometry, player state, progress migrations, expiry handling and audio cleanup; API fixtures stay in step with the contract.
- Player work is checked with reduced motion, a screen reader, large text, no network, and background/resume, on a small phone and a tablet where possible.
