# Versewood: Bible Stories

An ad-free interactive Christian storybook for iOS and Android (Expo + React Native).
*Step into the story of Scripture.* `AGENTS.md` holds every current project decision;
`prompts/` holds the numbered build plans.

## Setup

```bash
npm install
cp .env.example .env.local   # then set EXPO_PUBLIC_API_URL (or leave it empty)
npx expo start               # dev server; on a low-memory PC add --max-workers 1
```

`EXPO_PUBLIC_API_URL` is the base URL of the separate **api-versewood** backend
(Node.js + Express + Supabase). It is the only variable this app reads; no secrets live here.

| Where the app runs | Value |
|---|---|
| Phone on the same Wi-Fi | `http://192.168.x.x:3000` (your computer's LAN IP) |
| Android emulator | `http://10.0.2.2:3000` |
| Production | `https://…` (HTTPS only) |
| Empty | Sample fixture stories, marked "Sample data". Scripture shows as unavailable, never faked. |

## Commands

```bash
npx expo install <package>  # always, instead of npm install <package>
npx expo lint               # lint
npx tsc --noEmit            # type check
npm test                    # Jest (jest-expo), one process at a time
npx expo-doctor             # dependency and config check
npm run generate:app-icon && npm run generate:android-icon   # icons from assets/brand/versewood-mark.svg
npm run generate:splash     # splash image from the same mark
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
