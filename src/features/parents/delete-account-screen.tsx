import { Mail } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/lib/legal';
import { t } from '@/strings/en';
import { tw } from '@/theme';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <View style={tw`gap-2`}>
        <AppText variant="title">{title}</AppText>
        {children}
      </View>
    </Card>
  );
}

/**
 * Public "delete account" page for Google Play's account-deletion URL (and App Review).
 * Web-only like /support: the in-app path is Settings → Parent account → Delete account.
 */
export function DeleteAccountScreen() {
  const copy = t.deleteAccountPage;
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={tw`gap-2`}>
        <AppText variant="display">{copy.title}</AppText>
        <AppText variant="body" tone="muted">
          {copy.intro}
        </AppText>
      </View>

      <Section title={copy.inAppHeading}>
        {copy.inAppSteps.map((step, i) => (
          <AppText key={step} variant="body">
            {`${i + 1}. ${step}`}
          </AppText>
        ))}
        <AppText variant="body" tone="muted">
          {copy.inAppNote}
        </AppText>
      </Section>

      <Section title={copy.deletedHeading}>
        <AppText variant="body" tone="muted">
          {copy.deletedBody}
        </AppText>
      </Section>

      <Section title={copy.keptHeading}>
        <AppText variant="body" tone="muted">
          {copy.keptBody}
        </AppText>
      </Section>

      <Section title={copy.noAppHeading}>
        <AppText variant="body" tone="muted">
          {copy.noAppBody}
        </AppText>
        <View style={tw`mt-2`}>
          <Button
            label={copy.email(SUPPORT_EMAIL)}
            icon={Mail}
            variant="secondary"
            onPress={() =>
              Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Delete my Versewood account')}`)
            }
          />
        </View>
      </Section>

      <AppText variant="caption">{copy.noAccount}</AppText>
    </Screen>
  );
}
