import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { tw, useTheme } from '@/theme';

import { Button } from './button';
import { Icon } from './icon';
import { AppText } from './text';

/** Centered icon, title, body and an optional action. Also the base of ErrorState. */
export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { color } = useTheme();
  return (
    <View style={tw`items-center gap-3 py-10`}>
      <View style={[tw`h-16 w-16 items-center justify-center rounded-full`, { backgroundColor: color('surface') }]}>
        <Icon icon={icon} size="xl" tone="accent" />
      </View>
      <AppText variant="title" style={tw`text-center`}>
        {title}
      </AppText>
      <AppText variant="body" tone="muted" style={tw`text-center`}>
        {body}
      </AppText>
      {actionLabel && onAction ? (
        <View style={tw`mt-2`}>
          <Button label={actionLabel} onPress={onAction} variant="secondary" />
        </View>
      ) : null}
    </View>
  );
}
