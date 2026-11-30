import { AccessibilityInfo } from 'react-native';

import { toast } from '@/components/ui/toast';
import type { IDynamicNotification } from '@/components/ui/dynamic-notifications';

// Shows the Dynamic Island banner from code that isn't a component (notification listeners,
// "saved" feedback). The host in the root layout registers the trigger; before it mounts,
// and on web where there's no banner, a toast shows instead.

export type BannerNotification = IDynamicNotification;

let triggerImpl: ((notification: BannerNotification) => void) | null = null;

export function setBannerTrigger(trigger: ((notification: BannerNotification) => void) | null) {
  triggerImpl = trigger;
}

export function showBanner(notification: BannerNotification) {
  if (triggerImpl) {
    triggerImpl(notification);
    // The banner draws over the status bar where screen readers may not reach it.
    AccessibilityInfo.announceForAccessibility([notification.title, notification.message].filter(Boolean).join('. '));
  } else {
    toast.success(notification.title, notification.message);
  }
}
