# 03 · Optional parent accounts, sync, and account deletion

Status: approved

## Goal
A parent can optionally create a Versewood account (6-digit email code, Sign in with Apple, or Google) from a parental-gated Account area in Settings. While signed in, story progress and saved stories back up to the account and follow them to other devices. Children never sign in, and the whole app keeps working with no account. The parent can delete the account in the app, and a public `/delete-account` page explains how (the URL Google Play asks for).

## Decisions
- **Optional parent account only** (user choice). No sign-in screen at launch, no child accounts or profiles, no child names. Apple 5.1.1(v): features that don't need an account never require one. Accounts are an adult feature, so the Account area sits behind a **parental gate**.
- **Methods** (user choice): passwordless 6-digit **email code** (`supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })` then `verifyOtp({ email, token, type: 'email' })`; works in Expo Go), **Sign in with Apple** and **Google**, both exchanged with `supabase.auth.signInWithIdToken({ provider, token, nonce? })`. Apple is offered because Google is (Apple 4.8).
- **Apple and Google setup is copied from oq-agile-athletes** (user choice), at `C:\Users\danie\Desktop\oq-agile-athletes\oq-agile-athletes`:
  - `hooks/useAppleSignIn.native.ts` + `.web.ts`: `expo-apple-authentication`, iOS only, `isAvailableAsync`, cancel handling (`ERR_REQUEST_CANCELED`). Change: pass the identity token to Supabase, with a hashed nonce from `expo-crypto` if Supabase's current Apple guide still requires it.
  - `hooks/useGoogleSignIn.native.ts` + `.web.ts`: `@react-native-google-signin/google-signin`, `GoogleSignin.configure({ webClientId, iosClientId })`, `hasPlayServices` on Android, `signOut` before `signIn`, `getTokens().idToken`, `statusCodes` handling, and the DEVELOPER_ERROR hints (SHA-1 and web client ID). Change: hand the ID token to Supabase instead of oq's backend, and log only in `__DEV__`, with no tokens.
  - `plugins/withGoogleSignInIosScheme.js`: registers the iOS URL scheme from `EXPO_PUBLIC_IOS_CLIENT_ID` at prebuild.
  - `components/SocialAuthButtons.tsx` pattern and icons: `assets/images/logo-google.png`, `logo-apple-white.png`, `logo-apple-black.png` (64×64) copied to `assets/images/brand/`, rebuilt with Versewood `Button` styling and tokens. The Apple button follows Apple's HIG (black, or white in dark mode, with the logo and "Sign in with Apple").
  - Env names as in oq: `EXPO_PUBLIC_WEB_CLIENT_ID`, `EXPO_PUBLIC_IOS_CLIENT_ID`.
- **Supabase in the app is for Auth only** (user choice: supabase-js). `src/lib/supabase.ts` follows the current Expo guide (docs.expo.dev/guides/using-supabase): `import 'expo-sqlite/localStorage/install'`, `createClient(EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } })`, plus `startAutoRefresh`/`stopAutoRefresh` tied to `AppState`. The app **never** calls `supabase.from(...)`: the database stays locked to the server's service role (RLS on, no policies), as api-versewood already does.
- **Auth state:** `AuthProvider` (root layout) exposes `{ status: 'loading' | 'signed-out' | 'signed-in', email, signOut }` from `supabase.auth.getSession()` + `onAuthStateChange`. The API client sends `Authorization: Bearer <access token>` only on `/v1/me/*` and `/v1/account`. A 401 there signs out locally and shows a toast.
- **Native only.** On web, the Account area and auth hooks show "Accounts are available in the iOS and Android app" (the web build serves `/support` and `/delete-account`).
- **Sync scope** (user choice): story progress and bookmarks. The device SQLite stays the source the UI reads, so the app works offline and signed out.
  - On sign-in: pull the account library and merge into local SQLite (progress: the newer `updated_at` wins per story; bookmarks: union), then push the merged result.
  - While signed in: progress pushes at scene boundaries (`PUT /v1/me/progress/:storyId`, server keeps the newer `updated_at`); bookmark add/remove calls `PUT`/`DELETE /v1/me/bookmarks/:storyId`. Failed pushes are retried on next foreground or launch (a small `sync_queue` table, migration 2).
  - Pull again on app foreground (at most every 5 minutes).
  - On sign-out: ask "Keep this device's progress" (default) or "Remove it from this device" (runs `resetLocalData`).
- **Delete account:**
  - In the app: Settings → Account → Delete account → confirm → `DELETE /v1/account` → sign out locally → toast. Local data stays unless the parent also chooses to remove it (same choice as sign-out).
  - Public web page `/delete-account` (Google Play's "delete account URL"), Havenly-style: how to delete in the app (Settings → Account → Delete account), what's deleted (account email, synced progress and saved stories) and what isn't (nothing else is held), and an email fallback (`SUPPORT_EMAIL`) for people without the app. Web-only, like `/support`.
- **Parental gate:** `ParentalGate` component, a question an adult can answer and a young child usually can't: a multiplication written in words with three numeric choices, new each time, accessible and never timed. It is passed once per visit to the Account screen. It's a gate, not legal consent (AGENTS.md). Also used later for external links.
- **Backend (`api-versewood`) must provide** (contract change, both AGENTS.md files updated together):
  - Migration: `account_progress(user_id uuid references auth.users on delete cascade, story_id text, content_version int, scene_id text, completed bool, updated_at timestamptz, primary key (user_id, story_id))`, `account_bookmarks(user_id …, story_id text, created_at timestamptz, primary key (user_id, story_id))`. RLS on, no policies, grants revoked from `anon`/`authenticated` (current style).
  - Auth middleware: verify the bearer token with Supabase (`auth.getUser(token)` with the service client, or JWKS), and take the user id only from the verified token. 401 `UNAUTHENTICATED` otherwise.
  - `GET /v1/me/library` → `{ progress: AccountProgress[], bookmarks: { storyId, createdAt }[] }`; `PUT /v1/me/progress/:storyId` body `{ contentVersion, sceneId, completed, updatedAt }` (ignored if older than stored); `PUT` / `DELETE /v1/me/bookmarks/:storyId`; `DELETE /v1/account` → delete the user's rows, then `auth.admin.deleteUser(id)`; 204. All return the v1 envelope; rate-limited.
  - Contract types (added to both AGENTS.md files): `AccountProgress = { storyId; contentVersion; sceneId; completed; updatedAt }`, `AccountLibrary = { progress: AccountProgress[]; bookmarks: { storyId: string; createdAt: string }[] }`.
- **Env (replaces "only `EXPO_PUBLIC_API_URL`")**: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public by design; RLS protects data), `EXPO_PUBLIC_WEB_CLIENT_ID`, `EXPO_PUBLIC_IOS_CLIENT_ID`. Still never a service-role or secret key. Set in `.env.development`/`.env.production` and the EAS environments.
- **Config:** `ios.usesAppleSignIn: true`, plugins `expo-apple-authentication`, `@react-native-google-signin/google-signin` (verify whether its own plugin is needed with oq's scheme plugin) and `./plugins/with-google-sign-in-ios-scheme`. Google sign-in needs a **development build** (already set up); email code works in Expo Go.
- **New dependencies** (approved with this plan): `@supabase/supabase-js`, `expo-apple-authentication`, `@react-native-google-signin/google-signin`, `expo-crypto`. All via `npx expo install`.
- **Privacy and store updates that ship with this:** privacy policy (now: a parent's email address and synced progress/bookmarks, stored in Supabase EU; Apple/Google sign-in; deletion), `store.config.json` review notes (accounts are optional and parental-gated; how to test with Sign in with Apple; deletion path) and App Privacy answers (email address, linked to the user, app functionality only, not tracking). Kids Category: confirm that a parent-gated Google Sign-In SDK is acceptable before choosing the Kids Category (open question, listed in Notes).

## Out of scope
- Child profiles, multiple local profiles, family sharing.
- Syncing settings, reminders, downloads or Sermon Notes (Sermon Notes sync comes with that pillar).
- Email + password, magic links, phone sign-in.
- A web sign-in flow.

## Steps
### 1. Backend: tables, auth middleware, account routes (`api-versewood`)
Add the migration, the bearer-token middleware, the five routes, contract types and fixtures, and tests (valid, expired and forged tokens; another user's rows unreachable; older progress ignored; delete removes rows and the auth user). Update its AGENTS.md and `contracts/v1.schema.json`. Done when its CI passes and Render serves the routes.

### 2. App: Supabase client, AuthProvider, email code sign-in
Install deps; `src/lib/supabase.ts`; `src/features/account/` (`auth-provider.tsx`, `use-email-code.ts`); Account screen states: signed out (email field → "Send code" → 6-digit code field → "Verify"), signed in (email shown, Sign out, Delete account). Strings in `en.ts`. Errors become toasts (wrong or expired code, rate limited, offline). Done when an email code signs in and out in Expo Go and the session survives a relaunch.

### 3. Parental gate and Account entry
`src/components/ui/parental-gate.tsx` (+ `/design-system` preview) and a Settings row "Parent account" → gate → `/account`. Unit tests for question generation and answer checking. Done when the gate blocks wrong answers and passes right ones, with a screen reader too.

### 4. Apple and Google
Copy and adapt the oq hooks, plugin and icons as in Decisions; `SocialAuthButtons` in Versewood style; `app.json` config. Done when both providers sign in on a dev build (Apple on iPhone, Google on Android and iPhone), and cancelling shows no error.

### 5. Sync
API endpoints with auth header and Zod schemas; migration 2 (`sync_queue`); `src/storage/sync.ts` (merge, push, queue, foreground pull); wire progress saves and bookmark changes; sign-out choice. Unit tests: merge rules, queue retry, a 401 signs out. Done when progress made on one device shows on another after sign-in.

### 6. Delete account (in app + `/delete-account` page)
Account → Delete account (confirm with `confirmAction`) → `DELETE /v1/account` → sign out → toast. Public `src/app/delete-account.tsx` (web page, `Head` title). Test for the page content and the delete flow (mocked API). Done when deleting removes the user in Supabase and the page loads on the exported web build.

### 7. Docs and store
README env section, `.env.example`, `AGENTS.md`, `store.config.json` review notes, and a privacy-policy change list for the user.

## Verification
- `npx expo lint`, `npx tsc --noEmit`, `npm test` pass; api-versewood CI passes.
- Signed out: every story feature works with no account and no network prompts.
- Email code: sign in → relaunch → still signed in → sign out (both choices).
- Dev build: Apple (iPhone) and Google (Android + iPhone) sign-in; cancel paths.
- Sync: device A progress → sign in on device B → same progress and bookmarks; offline change → back online → pushed.
- Security: a request with another user's token or a forged token gets 401; no `supabase.from` in `src/` (grep).
- Delete: in-app delete → user gone in the Supabase dashboard, rows gone; `/delete-account` loads after `npx expo export -p web` + serve.
- Parental gate blocks the Account area; TalkBack and VoiceOver can complete it.

## AGENTS.md updates
- Who owns what → **Auth**: replace "none in the first slice" with the optional parent account (methods, supabase-js for Auth only, AuthProvider, native only, parental gate).
- Rules: replace "Only `EXPO_PUBLIC_API_URL` lives in this app's env" with the public env list above; Children's privacy changes "no accounts" to "accounts for parents only, optional, behind a parental gate; never child accounts or names".
- Shared API contract: add the `/v1/me/*` and `DELETE /v1/account` routes and their types (and in api-versewood's AGENTS.md).
- Engine and local data: migration 2 `sync_queue`; local SQLite stays the UI's source; merge rules.
- Design system: `ParentalGate`, `SocialAuthButtons`, brand icons in `assets/images/brand/`.
- Store: `/delete-account` URL for Google Play.
