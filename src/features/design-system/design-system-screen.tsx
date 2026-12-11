import { Bell, BookOpen, Play } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, ErrorState, Icon, Screen } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { nativeCapabilities } from '@/lib/native-capabilities';
import { showBanner } from '@/lib/notifications/banner';
import { t } from '@/strings/en';
import { semanticColors, tw, useTheme, type SemanticColor, type TextVariant } from '@/theme';

const VARIANTS: TextVariant[] = ['display', 'heading', 'title', 'body', 'body-strong', 'caption', 'label', 'button'];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={tw`gap-3`}>
      <AppText variant="title">{title}</AppText>
      {children}
    </View>
  );
}

/** Dev-only preview of every design-system piece in the current (system) theme. */
export function DesignSystemScreen() {
  const { scheme, color } = useTheme();
  const noop = () => {};

  return (
    <Screen edges={['top', 'bottom']}>
      <AppText variant="display">{t.designSystem.title}</AppText>
      <AppText variant="caption">Theme: {scheme} (follows the device setting)</AppText>

      <Section title="Colors">
        <View style={tw`flex-row flex-wrap gap-3`}>
          {(Object.keys(semanticColors) as SemanticColor[]).map((token) => (
            <View key={token} style={tw`w-20 gap-1`}>
              <View
                style={[tw`h-12 rounded-md`, { backgroundColor: color(token), borderWidth: 1, borderColor: color('border') }]}
              />
              <AppText variant="caption">{token}</AppText>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Type">
        {VARIANTS.map((variant) => (
          <AppText key={variant} variant={variant}>
            {variant}: Peace in the storm
          </AppText>
        ))}
      </Section>

      <Section title="Buttons">
        <Button label="Start the story" icon={Play} onPress={noop} />
        <Button label="Read it in the Bible" icon={BookOpen} variant="secondary" onPress={noop} />
        <Button label="Ghost" variant="ghost" onPress={noop} />
        <Button label="Loading" loading onPress={noop} />
        <Button label="Disabled" disabled onPress={noop} />
      </Section>

      <Section title="Badges">
        <View style={tw`flex-row flex-wrap gap-2`}>
          <Badge label={t.badges.sample} kind="sample" />
          <Badge label={t.badges.prototype} kind="prototype" />
          <Badge label={t.badges.retelling} kind="retelling" />
          <Badge label={t.badges.scripture} kind="scripture" />
          <Badge label="Mark 4:35–41" />
        </View>
      </Section>

      <Section title="Card and icons">
        <Card onPress={noop} accessibilityLabel="Example story card">
          <View style={tw`flex-row items-center gap-3`}>
            <Icon icon={BookOpen} tone="accent" />
            <View style={tw`flex-1 gap-1`}>
              <AppText variant="body-strong">Peace in the Storm</AppText>
              <AppText variant="caption">Mark 4:35–41 · 4 min</AppText>
            </View>
          </View>
        </Card>
      </Section>

      <Section title="Feedback">
        <Button
          label="Show banner"
          icon={Bell}
          variant="secondary"
          onPress={() => showBanner({ title: 'Story time', message: 'A new adventure is waiting whenever you are ready.', icon: BookOpen })}
        />
        <Button label="Show toast" variant="secondary" onPress={() => toast.info('Saved to your Library', 'Peace in the Storm')} />
      </Section>

      <Section title="Native modules">
        <AppText variant="caption">What this build contains. After a native batch, every row should say present.</AppText>
        {nativeCapabilities().map((m) => (
          <View key={m.package} style={tw`flex-row items-center justify-between gap-3`}>
            <View style={tw`flex-1`}>
              <AppText variant="body-strong">{m.name}</AppText>
              <AppText variant="caption">{m.package}</AppText>
            </View>
            <AppText variant="label" tone={m.present ? 'ink' : 'danger'}>
              {m.present ? 'present' : 'missing'}
            </AppText>
          </View>
        ))}
      </Section>

      <Section title="States">
        <EmptyState icon={BookOpen} title={t.library.emptyTitle} body={t.library.emptyBody} />
        <ErrorState kind="offline" onRetry={noop} />
        <ErrorState kind="busy" onRetry={noop} />
      </Section>
    </Screen>
  );
}
