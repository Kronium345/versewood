import type { ZodType } from 'zod';

import { errorEnvelopeSchema, successEnvelope } from '@/schemas';
import { t } from '@/strings/en';

import { ApiError, parseRetryAfter } from './errors';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type RequestOptions = {
  signal?: AbortSignal;
  /** Supabase access token for account routes (`/v1/me/*`, `/v1/account`). */
  accessToken?: string;
  /** JSON request body. */
  json?: unknown;
};

export type ApiClient = {
  /** GET `path`, unwrap `{ data }` and validate it. Throws ApiError on any failure. */
  get<T>(path: string, schema: ZodType<T>, options?: RequestOptions): Promise<T>;
  /** PUT; validates `{ data }` with `schema`, or expects no body (204) when `schema` is null. */
  put<T>(path: string, schema: ZodType<T> | null, options?: RequestOptions): Promise<T | undefined>;
  /** DELETE; success is any 2xx (204 No Content). */
  delete(path: string, options?: RequestOptions): Promise<void>;
};

/** Aborts when either the caller's signal or the timeout fires. */
function withTimeout(signal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener('abort', onAbort);
  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    done: () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    },
  };
}

export function createApiClient({
  baseUrl,
  fetch: fetchImpl = globalThis.fetch.bind(globalThis),
  timeoutMs = 10_000,
}: {
  baseUrl: string;
  fetch?: FetchLike;
  timeoutMs?: number;
}): ApiClient {
  const root = baseUrl.replace(/\/+$/, '');

  /** One request: timeout + caller abort, error envelope → ApiError. Returns the parsed JSON body (or undefined). */
  async function send(
    method: 'GET' | 'PUT' | 'DELETE',
    path: string,
    options: RequestOptions = {},
  ): Promise<{ status: number; body: unknown }> {
    const request = withTimeout(options.signal, timeoutMs);
    const headers: Record<string, string> = { Accept: 'application/json' };
    // The bearer token goes only to account routes that ask for it (never logged or cached).
    if (options.accessToken) headers.Authorization = `Bearer ${options.accessToken}`;
    if (options.json !== undefined) headers['Content-Type'] = 'application/json';
    let response: Response;
    try {
      response = await fetchImpl(`${root}${path}`, {
        method,
        headers,
        body: options.json === undefined ? undefined : JSON.stringify(options.json),
        signal: request.signal,
      });
    } catch (cause) {
      request.done();
      if (request.timedOut()) throw new ApiError({ kind: 'timeout', message: t.errors.timeoutBody });
      // A caller abort (query cancelled) is passed through untouched for TanStack Query.
      if (options.signal?.aborted) throw cause;
      throw new ApiError({ kind: 'network', message: t.errors.offlineBody });
    }

    let body: unknown;
    try {
      body = response.status === 204 ? undefined : await response.json();
    } catch {
      body = undefined;
    } finally {
      request.done();
    }

    if (!response.ok) {
      const envelope = errorEnvelopeSchema.safeParse(body);
      throw new ApiError({
        kind: 'http',
        status: response.status,
        code: envelope.success ? envelope.data.error.code : undefined,
        requestId: envelope.success ? envelope.data.error.requestId : undefined,
        message: envelope.success ? envelope.data.error.message : t.errors.genericBody,
        retryAfterMs: parseRetryAfter(response.headers.get('Retry-After')),
      });
    }
    return { status: response.status, body };
  }

  function unwrap<T>(status: number, body: unknown, schema: ZodType<T>): T {
    const parsed = successEnvelope(schema).safeParse(body);
    if (!parsed.success) throw new ApiError({ kind: 'invalid-response', status, message: t.errors.genericBody });
    return parsed.data.data as T;
  }

  return {
    async get<T>(path: string, schema: ZodType<T>, options?: RequestOptions): Promise<T> {
      const { status, body } = await send('GET', path, options);
      return unwrap(status, body, schema);
    },
    async put<T>(path: string, schema: ZodType<T> | null, options?: RequestOptions): Promise<T | undefined> {
      const { status, body } = await send('PUT', path, options);
      return schema ? unwrap(status, body, schema) : undefined;
    },
    async delete(path: string, options?: RequestOptions): Promise<void> {
      await send('DELETE', path, options);
    },
  };
}
