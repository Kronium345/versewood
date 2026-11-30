import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { createApiClient } from './client';
import { createHttpApi, type VersewoodApi } from './endpoints';
import { createFixtureApi } from './fixtures';

// Which backend the app talks to (same approach as oq-agile-athletes):
// - `npx expo start` loads .env.development → EXPO_PUBLIC_API_URL=http://localhost:3000 (api-versewood `npm run dev`).
// - Exports and EAS builds load .env.production / eas.json env → the Render URL.
// - Without either, development falls back to localhost and release builds to Render.
// - EXPO_PUBLIC_API_URL=fixtures serves the marked sample data with no backend at all.

export const PROD_API_URL = 'https://api-versewood.onrender.com';
export const DEV_API_URL = 'http://localhost:3000';
export const FIXTURES = 'fixtures';

export type ApiUrlInput = {
  envUrl: string | undefined;
  dev: boolean;
  platform: typeof Platform.OS;
  isDevice: boolean;
  /** Metro's host, e.g. "192.168.1.5:8081" (Constants.expoConfig.hostUri). */
  hostUri: string | null | undefined;
};

/**
 * The base URL, or `fixtures`. In development `localhost` means "this PC", so it's
 * rewritten to what the running device can reach: the Android emulator's alias for the
 * host (10.0.2.2), or the PC's LAN IP that Metro is served from on a physical phone.
 * Release builds use the URL as given (HTTPS, enforced by the schemas).
 */
export function resolveApiUrl({ envUrl, dev, platform, isDevice, hostUri }: ApiUrlInput): string {
  const configured = (envUrl ?? '').trim();
  if (configured === FIXTURES) return FIXTURES;
  const url = (configured || (dev ? DEV_API_URL : PROD_API_URL)).replace(/\/+$/, '');

  if (!dev || platform === 'web') return url;
  if (!/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url)) return url;

  if (platform === 'android' && !isDevice) return url.replace(/localhost|127\.0\.0\.1/, '10.0.2.2');

  const lanHost = hostUri?.split(':')[0];
  return lanHost ? url.replace(/localhost|127\.0\.0\.1/, lanHost) : url;
}

export const API_URL = resolveApiUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  dev: __DEV__,
  platform: Platform.OS,
  isDevice: Device.isDevice,
  hostUri: Constants.expoConfig?.hostUri,
});

if (__DEV__) console.info(`[api] Using ${API_URL === FIXTURES ? 'sample fixtures' : API_URL}`);

export const api: VersewoodApi =
  API_URL === FIXTURES ? createFixtureApi() : createHttpApi(createApiClient({ baseUrl: API_URL }));
