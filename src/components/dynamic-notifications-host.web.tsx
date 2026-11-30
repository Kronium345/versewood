import type { ReactNode } from 'react';

/** Web has no Dynamic Island banner; `showBanner` falls back to a toast there. */
export function DynamicNotificationsHost({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
