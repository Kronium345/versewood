import { z } from 'zod';

import { createApiClient, type FetchLike } from '../client';
import { ApiError, errorKindOf, parseRetryAfter } from '../errors';
import { retryDelay, shouldRetry } from '../query';

const schema = z.object({ status: z.literal('ok') });

function respond(status: number, body: unknown, headers: Record<string, string> = {}): FetchLike {
  return async () => new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('expected the request to fail');
}

test('unwraps a success envelope and validates it', async () => {
  const client = createApiClient({ baseUrl: 'https://api.example.org/', fetch: respond(200, { data: { status: 'ok' } }) });
  await expect(client.get('/health', schema)).resolves.toEqual({ status: 'ok' });
});

test('builds the URL from the base without a double slash', async () => {
  const fetch = jest.fn(respond(200, { data: { status: 'ok' } }));
  await createApiClient({ baseUrl: 'https://api.example.org/', fetch }).get('/health', schema);
  expect(fetch.mock.calls[0][0]).toBe('https://api.example.org/health');
});

test('maps an error envelope to an http ApiError with code, safe message and requestId', async () => {
  const client = createApiClient({
    baseUrl: 'https://api.example.org',
    fetch: respond(404, { error: { code: 'STORY_NOT_FOUND', message: 'That story is not available.', requestId: 'req_42' } }),
  });
  const error = await failure(client.get('/v1/stories/x', schema));
  expect(error).toMatchObject({ kind: 'http', status: 404, code: 'STORY_NOT_FOUND', requestId: 'req_42' });
  expect(error.message).toBe('That story is not available.');
});

test('reads Retry-After on a 429', async () => {
  const client = createApiClient({
    baseUrl: 'https://api.example.org',
    fetch: respond(429, { error: { code: 'RATE_LIMITED', message: 'Slow down.', requestId: 'r' } }, { 'Retry-After': '3' }),
  });
  const error = await failure(client.get('/health', schema));
  expect(error.retryAfterMs).toBe(3000);
  expect(errorKindOf(error)).toBe('busy');
});

test('an invalid body becomes invalid-response', async () => {
  const client = createApiClient({ baseUrl: 'https://api.example.org', fetch: respond(200, { data: { status: 'nope' } }) });
  expect((await failure(client.get('/health', schema))).kind).toBe('invalid-response');
});

test('a non-JSON error body still gives a safe generic message', async () => {
  const client = createApiClient({ baseUrl: 'https://api.example.org', fetch: async () => new Response('<html>oops</html>', { status: 502 }) });
  const error = await failure(client.get('/health', schema));
  expect(error).toMatchObject({ kind: 'http', status: 502 });
  expect(error.message).not.toContain('html');
  expect(errorKindOf(error)).toBe('unavailable');
});

test('a thrown fetch becomes a network error (offline)', async () => {
  const client = createApiClient({
    baseUrl: 'https://api.example.org',
    fetch: async () => {
      throw new TypeError('Network request failed');
    },
  });
  const error = await failure(client.get('/health', schema));
  expect(error.kind).toBe('network');
  expect(errorKindOf(error)).toBe('offline');
});

test('times out', async () => {
  const hang: FetchLike = (_url, init) =>
    new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
  const client = createApiClient({ baseUrl: 'https://api.example.org', fetch: hang, timeoutMs: 20 });
  expect((await failure(client.get('/health', schema))).kind).toBe('timeout');
});

test('a caller abort is passed through, not reported as offline', async () => {
  const controller = new AbortController();
  const hang: FetchLike = (_url, init) =>
    new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
  const client = createApiClient({ baseUrl: 'https://api.example.org', fetch: hang, timeoutMs: 5000 });
  const pending = client.get('/health', schema, { signal: controller.signal });
  controller.abort();
  await expect(pending).rejects.not.toBeInstanceOf(ApiError);
});

describe('retry policy', () => {
  const http = (status: number, retryAfterMs?: number) => new ApiError({ kind: 'http', status, message: 'x', retryAfterMs });

  test('never retries 400 or 404', () => {
    expect(shouldRetry(0, http(400))).toBe(false);
    expect(shouldRetry(0, http(404))).toBe(false);
  });

  test('retries 429 at most twice, waiting Retry-After', () => {
    expect(shouldRetry(0, http(429))).toBe(true);
    expect(shouldRetry(1, http(429))).toBe(true);
    expect(shouldRetry(2, http(429))).toBe(false);
    expect(retryDelay(0, http(429, 3000))).toBe(3000);
  });

  test('caps a huge Retry-After at 30 s', () => {
    expect(retryDelay(0, http(429, 3_600_000))).toBe(30_000);
  });

  test('retries offline and 503 with backoff, never invalid responses', () => {
    expect(shouldRetry(1, new ApiError({ kind: 'network', message: 'x' }))).toBe(true);
    expect(shouldRetry(0, http(503))).toBe(true);
    expect(shouldRetry(0, new ApiError({ kind: 'invalid-response', message: 'x' }))).toBe(false);
    expect(retryDelay(1, http(503))).toBe(2000);
  });
});

test('parseRetryAfter handles seconds and HTTP dates', () => {
  expect(parseRetryAfter('120')).toBe(120_000);
  const now = Date.parse('2026-11-30T12:00:00Z');
  expect(parseRetryAfter('Mon, 30 Nov 2026 12:00:10 GMT', now)).toBe(10_000);
  expect(parseRetryAfter('soon')).toBeUndefined();
  expect(parseRetryAfter(null)).toBeUndefined();
});

describe('authenticated requests', () => {
  const headersOf = (init?: RequestInit) => init?.headers as Record<string, string>;

  test('DELETE sends the bearer token and accepts 204 No Content', async () => {
    const fetch = jest.fn<Promise<Response>, Parameters<FetchLike>>(async () => new Response(null, { status: 204 }));
    await createApiClient({ baseUrl: 'https://api.example.org', fetch }).delete('/v1/account', { accessToken: 'tok' });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://api.example.org/v1/account');
    expect(init?.method).toBe('DELETE');
    expect(headersOf(init).Authorization).toBe('Bearer tok');
  });

  test('GET without a token sends no Authorization header', async () => {
    const fetch = jest.fn<Promise<Response>, Parameters<FetchLike>>(
      async () => new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 }),
    );
    await createApiClient({ baseUrl: 'https://api.example.org', fetch }).get('/health', schema);
    expect(headersOf(fetch.mock.calls[0][1]).Authorization).toBeUndefined();
  });

  test('PUT sends a JSON body', async () => {
    const fetch = jest.fn<Promise<Response>, Parameters<FetchLike>>(async () => new Response(null, { status: 204 }));
    await createApiClient({ baseUrl: 'https://api.example.org', fetch }).put('/v1/me/bookmarks/x', null, {
      accessToken: 't',
      json: { a: 1 },
    });
    const init = fetch.mock.calls[0][1];
    expect(init?.body).toBe('{"a":1}');
    expect(headersOf(init)['Content-Type']).toBe('application/json');
  });

  test('a 401 becomes an http ApiError with the UNAUTHENTICATED code', async () => {
    const client = createApiClient({
      baseUrl: 'https://api.example.org',
      fetch: respond(401, { error: { code: 'UNAUTHENTICATED', message: 'Please sign in again.', requestId: 'r' } }),
    });
    const error = await failure(client.delete('/v1/account', { accessToken: 'expired' }));
    expect(error).toMatchObject({ kind: 'http', status: 401, code: 'UNAUTHENTICATED' });
  });
});
