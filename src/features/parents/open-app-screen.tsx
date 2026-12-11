import { Smartphone } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components/ui';
import { t } from '@/strings/en';
import { tw } from '@/theme';

/**
 * Plan 05 (Blinger's plan 20): the web page behind https://versewood.expo.app/open. On a phone with
 * Versewood installed the system opens the app instead (Universal Links / App Links); this page is the
 * fallback, e.g. on a computer or inside a mail app's own browser. No sign-in and no tracking.
 */
export function OpenAppScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={tw`gap-2`}>
        <AppText variant="display">{t.openApp.title}</AppText>
        <AppText variant="body" tone="muted">
          {t.openApp.intro}
        </AppText>
      </View>
      <Button
        label={t.openApp.button}
        icon={Smartphone}
        onPress={() => {
          // The custom scheme, for when the system link didn't fire (some in-app mail browsers).
          void Linking.openURL('versewood://open').catch(() => undefined);
        }}
      />
      <Card>
        <View style={tw`gap-2`}>
          <AppText variant="title">{t.openApp.comingSoonHeading}</AppText>
          <AppText variant="body" tone="muted">
            {t.openApp.comingSoon}
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}
