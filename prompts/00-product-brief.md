<!-- Source build brief (ChatGPT + Claude, 30 November 2026), copied verbatim from the owner. AGENTS.md distils the decisions that are still true and wins where they differ; numbered plans record how each piece was built. -->

# AGENTS.md — Versewood mobile application

## 1. Mission and working rules
Build Versewood: Bible Stories, a premium, ad-free interactive Christian storybook for iOS and Android. Tagline: **Step into the story of Scripture.** The owner is a React Native developer and has already initialized an Expo project. Inspect the existing repository, package.json, lockfile, routes, configuration and git status before editing. Do not scaffold again, overwrite working code, change package manager, upgrade Expo indiscriminately, commit secrets or perform destructive operations. Preserve existing conventions where reasonable. Work in small tested increments; record assumptions, outstanding issues and commands in the repository README or implementation notes. Do not claim untested functionality works. Do not create a second backend inside Expo Router; the separate `api-versewood` service owns backend operations.

This document is a consolidated implementation direction, based on the owner's prior Versewood proposal and the supplied 12-page Animated Bible Storybook App — Competition, Naming & Build Plan (30 November 2026). Decisions below supersede conflicting earlier suggestions. Vendor terms and SDK compatibility must be verified against current official documentation and the actual installed versions before implementation or launch.

## 2. Product strategy
- Compete on craft, emotional immersion, biblical fidelity and the bridge from story to Scripture, not content volume. YouVersion Bible App for Kids and Superbook are established free competitors; also study Planet 316 Bible Story Adventures, Little Ark Interactive, Godly Kids, Guardians of Ancora, Minno, Pray.com Kids, Tinykiwi and BibleProject. Competitor gaps are hypotheses, not proven exclusivity. Do not copy assets or distinctive layouts.
- Signature visual style: **Living Storybook Dioramas** — cinematic layered paper-cut and textured gouache illustrations, depth, warm lighting, restrained movement, historically informed settings and consistent characters. Not a random collection of stock animations or a video streaming app.
- Primary audience: ages 8–12, families and Christian educators; age-neutral brand. Support Discover (4–7), Explore (8–12), Reflect (13+) in data model; implement Explore first. Reuse scene art, vary text, narration, pacing, context and reflection per mode. Never silently label one mode as another; fall back explicitly to available mode. No exact birth dates required.
- Core loop: discover story → scene-based narrated adventure → meaningful interaction → original Scripture → reflection/memory verse → next related story. Interactions reveal events, not alter biblical outcomes; a child does not perform Jesus' miracle. Avoid manipulative streaks, countdowns or rewards tied to faith.
- Future differentiators: chronological Bible timeline, character cards, contextual maps, calm bedtime mode, parent discussion guide, local profiles, memory verse shelf, verse-by-verse Scripture audio highlighting and downloadable original stories. Church/Sunday school resources later.
- Initial release: one vertical slice first, then 3–5 polished stories. No auth, sync, chat, UGC, ads, AI chatbot, full Bible reader, full 3D game, payments, analytics SDKs or multiple languages in first slice. External links/purchases and parent controls require an appropriate parental gate before public release. Brand name is a working title pending trademark/domain/store checks.

## 3. Design system and routes
Use semantic theme tokens: forest #172F28, olive #294D40, gold #F4DFAB, parchment #FAF5E9, clay #B76A3E, storm teal/navy as scene-specific accents. Verify text contrast, font scaling and light/dark readability; do not use gold for small text on parchment. Editorial serif headings paired with readable sans body; use appropriately licensed fonts and native fallback. Generous spacing, rounded cards, subtle textures, clear buttons, minimum 44pt iOS / 48dp Android touch targets. Respect safe areas, tablets, orientation changes, screen readers, system reduced motion. Support portrait UI and an adaptive scene viewport rather than forcing landscape.

Proposed Expo Router structure (adapt to existing `app/` or `src/app/`):
- `(tabs)/index` Home: featured story, resume, collections.
- `(tabs)/explore` Testament/timeline and theme filters; start with a simple browsable catalogue.
- `(tabs)/library` Saved stories, local progress; downloads when implemented.
- `(tabs)/bible` later Scripture companion; first slice can use story-specific Scripture screen instead of empty tab.
- `story/[storyId]/index` detail, `story/[storyId]/play` full-screen player, `story/[storyId]/scripture` passage, `story/[storyId]/reflect` reflection.
- `parents/index` later gated local dashboard/settings; include basic accessibility/audio settings in first slice.

Separate route shells, design-system components, features/stories, features/story-player, features/scripture, engine, services/api, storage, schemas, content and assets. Keep business logic out of screens; use strict TypeScript and accessible reusable components. All UI strings should be centralized/localization-ready, but ship English only.

## 4. Stack and setup
Inspect installed Expo SDK; use `npx expo install` for SDK-compatible versions and run `npx expo-doctor` (or current official equivalent). Use Expo Router, TypeScript, expo-image, Reanimated, Gesture Handler, lottie-react-native, expo-audio, expo-sqlite, expo-file-system, expo-asset, Zod, Zustand (ephemeral player state) and TanStack Query (remote data). Install only what the current milestone needs. Use the lockfile package manager. Verify worklets/gesture setup per installed version. Do not assume the SDK number in the supplied PDF is installed or current.

Animation strategy:
- Reanimated for transforms, transitions, parallax, swaying, fades and shared state. Lottie for rain, sparkles, fire, simple loops and one-shot effects; avoid unrelated stock character assets.
- Rive is preferred for genuinely interactive rigged characters and state machines, not mandatory for first playable scene. Verify current official React Native runtime (Claude suggests `@rive-app/react-native`), native/New Architecture compatibility and development-build requirements. Add a small spike before committing; do not assume Expo Go supports it. Use named state inputs and a static fallback.
- Skia only for measured rendering needs (particles, shaders, richer lighting); avoid unnecessary GPU complexity. Do not make device tilt essential; no sensor permission by default.
- expo-audio for independent narration, ambience, optional music and SFX. Handle interruption, app background, route change, scene advance, replay, mute, and disposal. Pause/resume all relevant channels consistently. Respect independent volume preferences and captions. Do not autoplay unexpected loud audio or flash lightning; reduced motion removes rocking/particles and uses stills/fades.
- Use 4–6 visual depth layers, original licensed transparent images, normalized coordinates, explicit z order. Render within a fixed logical aspect ratio using contain/letterboxing; use same transform for art and hotspots. Preload next scene only, release previous resources, bound decoded image sizes, cancel obsolete loads, test low-end Android and iOS. Never download executable code through story manifests.

## 5. Shared API contract (v1)
The following contract must match `api-versewood/AGENTS.md`. Base URL is `EXPO_PUBLIC_API_URL` (e.g. `http://192.168.x.x:3000` for physical-device local development, emulator host as appropriate; HTTPS production). No provider API key, Supabase service key or privileged token in app. Use an injectable fetch client with timeout, abort, Zod parsing and typed errors. Do not call API.Bible or database directly. Public routes require no child identity.

All JSON successes use `{ "data": ... }`; errors use `{ "error": { "code": "STRING", "message": "Safe user-readable message", "requestId": "string" } }`. Status: 400 bad input, 404 missing, 429 quota/rate limit, 502 upstream invalid/failure, 503 unavailable; honor Retry-After when present. Do not retry 4xx except bounded 429 if appropriate. Never block a bundled story because network is offline.

| Method/path | Response data |
|---|---|
| GET /health | `{status:"ok"}` |
| GET /v1/stories?limit=20&cursor=... | `{items:StorySummary[],nextCursor:string|null}` |
| GET /v1/stories/:storyId | `StoryManifest` (published only) |
| GET /v1/scripture/translations | `{items:Translation[]}` |
| GET /v1/scripture/passages/:passageId?translation=BSB | `ScripturePassage` |
| GET /v1/scripture/audio/:chapterId?translation=BSB | `ScriptureAudio` (later, feature gated) |

Contract types (implement Zod schemas with matching TypeScript types, reject malformed data; URLs HTTPS in production):
```ts
type Mode = 'discover' | 'explore' | 'reflect';
type Asset = { id:string; kind:'image'|'lottie'|'rive'|'audio'; url:string; sha256:string; bytes:number; mime:string };
type StorySummary = { id:string; title:string; description:string; testament:'old'|'new'; reference:string; coverAsset:Asset; themes:string[]; estimatedMinutes:number; modes:Mode[]; contentVersion:number };
type Rect = { x:number;y:number;width:number;height:number }; // normalized 0..1, fits within scene
// layer IDs unique per scene; asset IDs resolve in manifest.assets
type Layer = Rect & { id:string;assetId:string;zIndex:number;animation?:'none'|'sway'|'float'|'fade'|'pulse';loop?:boolean };
type Hotspot = Rect & { id:string;label:string;action:{type:'play-animation';layerId:string}|{type:'play-audio';assetId:string}|{type:'reveal-text';text:string}|{type:'next-scene'} };
type SceneVariant = { text:string;narrationAssetId?:string;captions?:{startMs:number;endMs:number;text:string}[] };
type Scene = { id:string; title:string; passageIds:string[]; layers:Layer[]; hotspots:Hotspot[]; ambientAssetId?:string; variants:Partial<Record<Mode,SceneVariant>> };
type StoryManifest = StorySummary & { schemaVersion:1;aspectRatio:number;assets:Asset[];passageIds:string[];scenes:Scene[];reflectionQuestions:Partial<Record<Mode,string[]>>;memoryVerseId?:string;relatedStoryIds:string[] };
type Translation = { code:string;name:string;copyright:string;audioAvailable:boolean };
type ScripturePassage = { translation:string;passageId:string;reference:string;copyright:string;attributionUrl:string;verses:{id:string;text:string}[];cacheExpiresAt:string|null };
type ScriptureAudio = { translation:string;chapterId:string;resourceUrl:string;expiresAt:string|null;timecodes:{verseId:string;startMs:number;endMs:number}[];copyright:string;downloadAllowed:boolean };
```
IDs are stable lowercase story slugs and USFM-style passage IDs (e.g. `MRK.4.35-MRK.4.41`). Assets referenced by ID; cover asset included in assets. `schemaVersion` is contract version, `contentVersion` positive monotonically increasing per story. ISO UTC timestamps. Scripture cache expiry null means do not persist or reuse beyond current view; no client storage of upstream audio unless `downloadAllowed` and approved policy. Audio timecodes may be empty. Do not alter Scripture wording. Preserve attribution and verse order. If parsing upstream verse structure is unreliable, backend must fail safely rather than mislabel verses.

## 6. Engine and local data
Use data-driven SceneRenderer, AnimationLayer, HotspotLayer, AudioController and SceneController. A small player state machine: loading → ready → playing/paused → transitioning → completed, with recoverable error; scene navigation by stable ID/index, prevent double-advance, clean up audio and animation on unmount. Provide explicit next/back controls independent of hotspots and accessible alternatives to gestures. Persist progress at scene boundaries. Optional animation failure should fall back to still artwork and never trap player. No script/eval or arbitrary action names from remote data.

SQLite migrations (versioned, transactional): local_profiles(id, display_label optional, mode), story_progress(profile_id, story_id, content_version, scene_id, completed, updated_at), bookmarks(profile_id,story_id), settings(key,value), downloads(story_id,content_version,status,manifest_path,bytes), downloaded_assets(hash,path,bytes). Start with one anonymous local profile; do not upload profile names or progress. Avoid exact birth date and persistent device IDs. Offer reset/delete local data. Store minimal metadata, no secrets. Handle manifest updates by stable scene ID with safe restart if removed.

Original content offline: bundled first-story fallback with same schema via an asset resolver mapping IDs to static require imports. Remote published manifests versioned; verify asset byte limits, SHA-256, MIME, HTTPS allowlisted origin, disk space; use temp files and atomic promotion; old version remains usable until complete. Provide cancel/retry/delete and quota limits. Never treat arbitrary URL as trusted. Never cache licensed Scripture with the original story package unless explicitly approved. TanStack Query Scripture caching defaults to no persistence and no reuse across view sessions until backend policy allows; obey expiry and purge stale entries. On offline Scripture screen show reference and a clear unavailable message, not fabricated text.

## 7. First playable story: Peace in the Storm
Mark 4:35–41. Original retelling, clearly labeled separately from Scripture. Use 4 illustrated scenes plus reflection: (1) crossing the lake at evening, gentle waves; (2) storm grows, boat rocks, rain; (3) disciples wake Jesus, reveal a detail by tap; (4) Jesus rebukes wind and sea, then calm; (5) reflection screen with question 'What does this story teach us about Jesus?' and Read it in the Bible. Do not equate faith with never feeling afraid or promise all hardship disappears. Narration and dialogue adaptations editorially reviewed; cite scene-specific passages. Use placeholder art/audio explicitly marked as prototype until licensed production assets supplied. No fake audio or copyright claims. Aim for 3–5 minutes, skip narration and replay controls. First validate one scene then full story.

Next candidate stories: Burning Bush (Exodus 3), Lost Sheep (Luke 15:3–7), Creation (Genesis 1–2), Daniel 6; later David, Noah, Jonah, Christmas, Easter, Prodigal Son. Split large Scripture passages within provider limits. Pastoral/educator review of each story, age suitability, historically informed representation, consistent art and clear distinction between retelling and verbatim Scripture. Human narration preferred; licensed synthetic voice only for prototype or explicitly approved release. Keep asset provenance, license, source, creator and attribution in a registry; no copying competitor artwork.

## 8. Scripture companion and parent experience
Default candidate BSB, verify API.Bible account access and exact text/audio IDs; do not hardcode guessed IDs. WEB alternative if approved. NIrV/NLT/CEV and others later only under appropriate rights. Passage view shows original text, translation, reference and provider copyright/attribution. Later audio read-along: use current playback position and validated ms timecodes to highlight verse, allow seek and accessible text; fall back to plain playback when timing absent, refresh expired links via server, never download without permission. Original story narration timings independent of Scripture audio.

Later parent area (local): completed stories, shared discussion prompt, memory verse, audio/accessibility settings, download management, clear data. Gate external links and purchasing per store rules; a parental gate is not legal consent. Bedtime mode: calm palette, narration speed if supported, optional timer, no games or flashes. Optional noncompetitive story collectibles only after validation. No accounts, ads, tracking or unnecessary permissions. UK Children's Code, UK GDPR, Apple Kids Category and Google Families policy, COPPA where applicable: audit SDKs and data flow before release. No third-party analytics/crash SDK without explicit privacy review. No child profile telemetry; parent-mediated user research with consent.

## 9. Milestones and definition of done
1. Audit existing project; write plan and dependency inventory; set theme, routes, API client, Zod types, local schema and test harness. Document local backend URL setup, `.env.example` with only public URL. Do not rebuild scaffold.
2. Implement bundled one-scene prototype using Reanimated and image layers; then 4-scene storm story with narration controls, hotspots, resume, reflection and Scripture view. Use fixture adapter while backend unavailable, never silently fake production Scripture.
3. Integrate real backend; verify matching contracts with fixtures and integration smoke tests. Handle offline, missing data, timeout, 429, 503, missing audio and reduced motion. Add one Rive spike only if art/runtime ready.
4. Parent-mediated family tests: observe completion, confusion, desire for next story and Scripture engagement (no claim of market validation from small sample). Improve before scaling. Then 3–5 stories, downloads, parent area, bedtime mode and optional read-along.
5. Public launch gate: real artwork/audio rights, theological review, trademark checks, store/privacy policy review, accessibility tests, physical-device performance, API.Bible license and quota confirmation. Payments deferred; potential transparent family subscription/one-time packs or church sponsorship; no weekly traps or paywall on core Scripture access; commercial approval first.

Tests: unit schema validation, hotspot geometry, player state, progress migration, expiry handling, audio cleanup; component tests with React Native Testing Library if compatible; API fixture contract tests; E2E smoke via Maestro or existing framework if practical. Test iOS and Android, small phone/tablet, screen reader, large text, reduced motion, no network, interrupted download, background/resume. Run existing lint/typecheck/test scripts, add missing scripts with owner-compatible tools. Report exact commands, pass/fail, remaining blockers. Do not claim release ready without device tests.

## 10. Documentation references and unresolved decisions
- https://docs.expo.dev/ ; https://docs.expo.dev/develop/user-interface/animation/
- https://rive.app/docs/runtimes/react-native ; https://github.com/lottie-react-native/lottie-react-native ; https://shopify.github.io/react-native-skia/
- https://api.bible/ ; https://docs.api.bible/ ; https://supabase.com/docs
- https://developer.apple.com/app-store/review/guidelines/ ; https://support.google.com/googleplay/android-developer/answer/9893335 ; https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/ ; https://www.gov.uk/search-for-trademark
- Source proposal: supplied PDF pp. 3–11 (age variants, paper dioramas, content delivery, Scripture/audio, privacy, roadmap). The separate starter code referenced in that PDF was not supplied. Do not assume its code exists.
- Verify actual repository SDK, art assets, provider IDs, API licensing/caching/audio/FUMS requirements, deployment URL and store category. No commercial launch until confirmed. This file is a build brief, not proof that any code has been implemented or tested.
