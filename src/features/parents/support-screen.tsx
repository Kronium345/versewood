import { Mail, ShieldCheck } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components/ui';
import { PRIVACY_POLICY_URL, SUPPORT_EMAIL } from '@/lib/legal';
import { t } from '@/strings/en';
import { tw } from '@/theme';

/**
 * Public support page for the App Store listing (`supportUrl`), served on the web build.
 * Not linked from the native app yet: its email and policy links are external, so a native
 * entry point needs the parental gate first.
 */
export function SupportScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={tw`gap-2`}>
        <AppText variant="display">{t.support.title}</AppText>
        <AppText variant="body" tone="muted">
          {t.support.intro}
        </AppText>
      </View>

      <Card>
        <View style={tw`gap-3`}>
          <AppText variant="title">{t.support.contactHeading}</AppText>
          <AppText variant="body" tone="muted">
            {t.support.contactBody}
          </AppText>
          <Button
            label={t.support.email(SUPPORT_EMAIL)}
            icon={Mail}
            onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Versewood support')}`)}
          />
        </View>
      </Card>

      <View style={tw`gap-3`}>
        <AppText variant="heading">{t.support.faqHeading}</AppText>
        {t.support.faq.map((item) => (
          <Card key={item.q}>
            <View style={tw`gap-2`}>
              <AppText variant="body-strong">{item.q}</AppText>
              <AppText variant="body" tone="muted">
                {item.a}
              </AppText>
            </View>
          </Card>
        ))}
      </View>

      <Card>
        <View style={tw`gap-3`}>
          <AppText variant="title">{t.support.privacyHeading}</AppText>
          <AppText variant="body" tone="muted">
            {t.support.privacyBody}
          </AppText>
          <Button
            label={t.support.privacyLink}
            icon={ShieldCheck}
            variant="secondary"
            onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
          />
        </View>
      </Card>
    </Screen>
  );
}
