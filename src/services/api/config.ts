import { createApiClient } from './client';
import { createHttpApi, type VersewoodApi } from './endpoints';
import { createFixtureApi } from './fixtures';

/** The backend URL, read once. Empty means "use the marked sample fixtures". */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();

export const api: VersewoodApi = API_URL ? createHttpApi(createApiClient({ baseUrl: API_URL })) : createFixtureApi();
