import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { DynamicNotifications, useDynamicNotifications } from '@/components/ui/dynamic-notifications';
import { setBannerTrigger, type BannerNotification } from '@/lib/notifications/banner';
import { iconSize, tw, useTheme } from '@/theme';

const SIMPLE_DURATION_MS = 4000;

/** Hands the mounted banner's trigger to `showBanner` (src/lib/notifications/banner.ts). */
function BannerBridge() {
  const { trigger } = useDynamicNotifications();
  useEffect(() => {
    setBannerTrigger(trigger);
    return () => setBannerTrigger(null);
  }, [trigger]);
  return null;
}

/**
 * Reduced motion: no gooey stretch, blur or drag, just a card that fades in and out
 * (AGENTS.md: reduced motion uses stills and fades).
 */
function FadeBannerHost({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<BannerNotification | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setBannerTrigger((notification) => {
      if (timer.current) clearTimeout(timer.current);
      setCurrent(notification);
      if (notification.duration !== null) {
        timer.current = setTimeout(() => setCurrent(null), notification.duration ?? SIMPLE_DURATION_MS);
      }
    });
    return () => {
      setBannerTrigger(null);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const TrailingIcon = current?.icon;
  return (
    <View style={tw`flex-1`}>
      {children}
      {current ? (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          pointerEvents="box-none"
          style={[tw`absolute left-0 right-0 px-screen`, { top: insets.top + 8 }]}
        >
          <View
            accessible
            accessibilityRole="alert"
            accessibilityLabel={[current.title, current.message].filter(Boolean).join('. ')}
            onTouchEnd={() => {
              current.onPress?.();
              setCurrent(null);
            }}
            style={[
              tw`flex-row items-center gap-3 rounded-xl px-4 py-3`,
              {
                backgroundColor: color('surface'),
                borderWidth: 1,
                borderColor: color('border'),
                boxShadow: `0 8px 24px ${color('shade')}`,
              },
            ]}
          >
            <View style={tw`flex-1`}>
              <AppText variant="body-strong" numberOfLines={1}>
                {current.title}
              </AppText>
              {current.message ? (
                <AppText variant="caption" numberOfLines={2}>
                  {current.message}
                </AppText>
              ) : null}
            </View>
            {TrailingIcon ? <TrailingIcon size={iconSize.lg} color={color('primary')} strokeWidth={2} /> : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** The Dynamic Island banner (ported from Havenly, itself from oq-agile-athletes) over the whole app. */
export function DynamicNotificationsHost({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return <FadeBannerHost>{children}</FadeBannerHost>;
  return (
    <DynamicNotifications>
      <BannerBridge />
      {children}
    </DynamicNotifications>
  );
}
