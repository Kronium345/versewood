import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { t } from '@/strings/en';
import { control, tw, useTheme } from '@/theme';

// Brand logos copied from oq-agile-athletes (64×64 PNGs). Brand colours stay with the brand
// marks (Apple's black/white, Google's own logo), not in the theme.
const LOGOS = {
  google: require('../../../assets/images/brand/logo-google.png'),
  appleWhite: require('../../../assets/images/brand/logo-apple-white.png'),
  appleBlack: require('../../../assets/images/brand/logo-apple-black.png'),
};
const APPLE_BLACK = tw.color('black') ?? 'black';
const APPLE_WHITE = tw.color('white') ?? 'white';

function ProviderButton({
  label,
  logo,
  onPress,
  loading,
  disabled,
  background,
  borderColor,
  textColor,
}: {
  label: string;
  logo: number;
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
  background: string;
  borderColor: string;
  textColor: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: loading }}
      style={({ pressed }) => [
        tw`flex-row items-center justify-center gap-3 rounded-full px-6`,
        { minHeight: control.md, backgroundColor: background, borderWidth: 1, borderColor, opacity: disabled && !loading ? 0.6 : pressed ? 0.85 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          <Image source={logo} style={tw`h-5 w-5`} contentFit="contain" accessible={false} />
          <AppText variant="button" style={{ color: textColor }}>
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

/**
 * "Continue with Apple / Google" (pattern from oq-agile-athletes' SocialAuthButtons).
 * Apple follows its HIG: black with a white logo, or white with a black logo in dark mode.
 * Renders nothing when neither provider is available (web, Android without Apple, no keys).
 */
export function SocialAuthButtons({
  apple,
  google,
}: {
  apple: { available: boolean; loading: boolean; onPress: () => void };
  google: { available: boolean; loading: boolean; onPress: () => void };
}) {
  const { scheme, color } = useTheme();
  if (!apple.available && !google.available) return null;
  const busy = apple.loading || google.loading;
  const dark = scheme === 'dark';

  return (
    <View style={tw`gap-3`}>
      <View style={tw`flex-row items-center gap-3`}>
        <View style={[tw`h-px flex-1`, { backgroundColor: color('border') }]} />
        <AppText variant="caption">{t.account.or}</AppText>
        <View style={[tw`h-px flex-1`, { backgroundColor: color('border') }]} />
      </View>
      {apple.available ? (
        <ProviderButton
          label={t.account.continueWithApple}
          logo={dark ? LOGOS.appleBlack : LOGOS.appleWhite}
          onPress={apple.onPress}
          loading={apple.loading}
          disabled={busy}
          background={dark ? APPLE_WHITE : APPLE_BLACK}
          borderColor={dark ? APPLE_WHITE : APPLE_BLACK}
          textColor={dark ? APPLE_BLACK : APPLE_WHITE}
        />
      ) : null}
      {google.available ? (
        <ProviderButton
          label={t.account.continueWithGoogle}
          logo={LOGOS.google}
          onPress={google.onPress}
          loading={google.loading}
          disabled={busy}
          background={color('surface')}
          borderColor={color('border')}
          textColor={color('ink')}
        />
      ) : null}
    </View>
  );
}
