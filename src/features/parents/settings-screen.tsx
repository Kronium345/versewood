import { router } from 'expo-router';
import { Trash2, UserRound } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components/ui';
import { confirmAction } from '@/lib/confirm';
import { useResetLocalData } from '@/storage/queries';
import { t } from '@/strings/en';
import { tw } from '@/theme';

import { StoryTimeSettings } from './story-time-settings';

function Section({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <Card>
      <View style={tw`gap-2`}>
        <AppText variant="title">{title}</AppText>
        <AppText variant="body" tone="muted">
          {body}
        </AppText>
        {children}
      </View>
    </Card>
  );
}

// Basic settings for the first slice. Becomes part of the gated parent area later.
export function SettingsScreen() {
  const reset = useResetLocalData();

  const onReset = async () => {
    const confirmed = await confirmAction({
      title: t.settings.resetConfirmTitle,
      message: t.settings.resetConfirmBody,
      confirmLabel: t.settings.resetConfirm,
      cancelLabel: t.settings.cancel,
    });
    if (confirmed) reset.mutate();
  };

  return (
    <Screen edges={['bottom']}>
      <Section title={t.account.open} body={t.account.settingsBody}>
        <View style={tw`mt-2`}>
          <Button label={t.account.open} icon={UserRound} variant="secondary" onPress={() => router.push('/account')} />
        </View>
      </Section>
      <Section title={t.reminders.heading} body={t.reminders.description}>
        <StoryTimeSettings />
      </Section>
      <Section title={t.settings.audioHeading} body={t.settings.audioPlaceholder} />
      <Section title={t.settings.accessibilityHeading} body={t.settings.accessibilityPlaceholder} />
      <Section title={t.settings.dataHeading} body={t.settings.dataBody}>
        <View style={tw`mt-2 gap-2`}>
          <Button label={t.settings.reset} icon={Trash2} variant="secondary" loading={reset.isPending} onPress={onReset} />
          {reset.isSuccess ? (
            <AppText variant="caption" accessibilityLiveRegion="polite">
              {t.settings.resetDone}
            </AppText>
          ) : null}
          {reset.isError ? (
            <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
              {t.errors.genericBody}
            </AppText>
          ) : null}
        </View>
      </Section>
    </Screen>
  );
}
