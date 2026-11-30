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
