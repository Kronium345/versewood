import { CircleAlert, Clock, Hourglass, WifiOff, type LucideIcon } from 'lucide-react-native';

import { t } from '@/strings/en';

import { EmptyState } from './empty-state';

export type ErrorKind = 'offline' | 'timeout' | 'busy' | 'unavailable' | 'generic';

const COPY: Record<ErrorKind, { icon: LucideIcon; title: string; body: string }> = {
  offline: { icon: WifiOff, title: t.errors.offlineTitle, body: t.errors.offlineBody },
  timeout: { icon: Clock, title: t.errors.timeoutTitle, body: t.errors.timeoutBody },
  busy: { icon: Hourglass, title: t.errors.busyTitle, body: t.errors.busyBody },
  unavailable: { icon: CircleAlert, title: t.errors.unavailableTitle, body: t.errors.unavailableBody },
  generic: { icon: CircleAlert, title: t.errors.genericTitle, body: t.errors.genericBody },
};

/** Offline, timeout, 429, 503 and other failures, each with its own copy and a retry. */
export function ErrorState({ kind, onRetry }: { kind: ErrorKind; onRetry?: () => void }) {
  const copy = COPY[kind];
  return (
    <EmptyState
      icon={copy.icon}
      title={copy.title}
      body={copy.body}
      actionLabel={onRetry ? t.errors.retry : undefined}
      onAction={onRetry}
    />
  );
}
