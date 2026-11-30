import type { ZodType } from 'zod';

import { errorEnvelopeSchema, successEnvelope } from '@/schemas';
import { t } from '@/strings/en';

import { ApiError, parseRetryAfter } from './errors';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type ApiClient = {
  /** GET `path`, unwrap `{ data }` and validate it. Throws ApiError on any failure. */
  get<T>(path: string, schema: ZodType<T>, options?: { signal?: AbortSignal }): Promise<T>;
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

  return {
    async get<T>(path: string, schema: ZodType<T>, options?: { signal?: AbortSignal }): Promise<T> {
      const request = withTimeout(options?.signal, timeoutMs);
      let response: Response;
      try {
        response = await fetchImpl(`${root}${path}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: request.signal,
        });
      } catch (cause) {
        request.done();
        if (request.timedOut()) throw new ApiError({ kind: 'timeout', message: t.errors.timeoutBody });
        // A caller abort (query cancelled) is passed through untouched for TanStack Query.
        if (options?.signal?.aborted) throw cause;
        throw new ApiError({ kind: 'network', message: t.errors.offlineBody });
      }

      let body: unknown;
      try {
        body = await response.json();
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

      const parsed = successEnvelope(schema).safeParse(body);
      if (!parsed.success) {
        throw new ApiError({ kind: 'invalid-response', status: response.status, message: t.errors.genericBody });
      }
      return parsed.data.data as T;
    },
  };
}
