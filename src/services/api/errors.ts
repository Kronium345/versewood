import type { ErrorKind } from '@/components/ui/error-state';

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'invalid-response';

/**
 * The one error type the API client throws. `message` is always safe to show: either the
 * backend's own safe message or a generic one; never raw response bodies or stack traces.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly requestId?: string;
  readonly retryAfterMs?: number;

  constructor(init: {
    kind: ApiErrorKind;
    message: string;
    status?: number;
    code?: string;
    requestId?: string;
    retryAfterMs?: number;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.kind = init.kind;
    this.status = init.status;
    this.code = init.code;
    this.requestId = init.requestId;
    this.retryAfterMs = init.retryAfterMs;
  }
}

/** `Retry-After` as milliseconds: delta-seconds or an HTTP date. */
export function parseRetryAfter(header: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

/** Which ErrorState a failure shows. */
export function errorKindOf(error: unknown): ErrorKind {
  if (!(error instanceof ApiError)) return 'generic';
  if (error.kind === 'network') return 'offline';
  if (error.kind === 'timeout') return 'timeout';
  if (error.status === 429) return 'busy';
  if (error.status === 502 || error.status === 503) return 'unavailable';
  return 'generic';
}
