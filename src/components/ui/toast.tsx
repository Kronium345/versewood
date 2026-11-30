import { CircleAlert, CircleCheck, Info, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast, { type ToastConfig, type ToastConfigParams } from 'react-native-toast-message';

import { tw, useTheme, type SemanticColor } from '@/theme';

import { Icon } from './icon';
import { AppText } from './text';

// Ported from Havenly: react-native-toast-message with our own card. Also the fallback for
// the Dynamic Island banner on web and before its host mounts.

const VISIBILITY_MS = 3500;

const tones: Record<'success' | 'error' | 'info', { tone: SemanticColor; icon: LucideIcon }> = {
  success: { tone: 'primary', icon: CircleCheck },
  error: { tone: 'danger', icon: CircleAlert },
  info: { tone: 'accent', icon: Info },
};

function ToastCard({ type, text1, text2 }: ToastConfigParams<unknown> & { type: keyof typeof tones }) {
  const { color } = useTheme();
  const tone = tones[type];
  return (
    <Pressable
      accessibilityRole="alert"
      accessibilityLabel={[text1, text2].filter(Boolean).join('. ')}
      onPress={() => Toast.hide()}
      style={[
        tw`mx-screen flex-row items-center gap-3 self-stretch rounded-xl px-4 py-3`,
        {
          backgroundColor: color('surface'),
          borderWidth: 1,
          borderColor: color('border'),
          boxShadow: `0 8px 24px ${color('shade')}`,
        },
      ]}
    >
      <View style={[tw`h-9 w-9 items-center justify-center rounded-full`, { backgroundColor: color('canvas') }]}>
        <Icon icon={tone.icon} size="md" tone={tone.tone} />
      </View>
      <View style={tw`flex-1 gap-0.5`}>
        {text1 ? <AppText variant="body-strong">{text1}</AppText> : null}
        {text2 ? <AppText variant="caption">{text2}</AppText> : null}
      </View>
    </Pressable>
  );
}

const config: ToastConfig = {
  success: (params) => <ToastCard {...params} type="success" />,
  error: (params) => <ToastCard {...params} type="error" />,
  info: (params) => <ToastCard {...params} type="info" />,
};

/** The single app-wide toast host. Mount once, last, in the root layout. */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  return <Toast config={config} position="top" topOffset={insets.top + 8} visibilityTime={VISIBILITY_MS} />;
}

const show = (type: keyof typeof tones) => (title: string, message?: string) =>
  Toast.show({ type, text1: title, text2: message });

/** App feedback. Screens call this, never the toast library directly. */
export const toast = {
  success: show('success'),
  error: show('error'),
  info: show('info'),
  hide: () => Toast.hide(),
};
