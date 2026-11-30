import { Linking, Pressable, Switch, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { DEFAULT_PREFS } from '@/lib/notifications/reminders';
import { useStoryTime, useUpdateStoryTime } from '@/storage/queries';
import { t } from '@/strings/en';
import { control, tw, useTheme } from '@/theme';

// Preset evening times instead of a free time picker: large, accessible targets and no
// extra dependency. Easy to swap for @expo/ui's picker later.
const TIMES = [
  { hour: 18, minute: 0 },
  { hour: 18, minute: 30 },
  { hour: 19, minute: 0 },
  { hour: 19, minute: 30 },
  { hour: 20, minute: 0 },
];

const label = (hour: number, minute: number) => `${hour}:${String(minute).padStart(2, '0')}`;

/** Settings → Story time reminder: toggle, time, and the permission-denied row. */
export function StoryTimeSettings() {
  const { color } = useTheme();
  const { data } = useStoryTime();
  const update = useUpdateStoryTime();

  if (data?.permission === 'unsupported') {
    return <AppText variant="body" tone="muted">{t.reminders.unsupported}</AppText>;
  }

  const prefs = update.isPending && update.variables ? update.variables : (data?.prefs ?? DEFAULT_PREFS);
  const denied = data?.permission === 'denied';

  return (
    <View style={tw`gap-3`}>
      <View style={[tw`flex-row items-center justify-between gap-3`, { minHeight: control.md }]}>
        <AppText variant="body-strong" style={tw`flex-1`}>
          {t.reminders.toggle}
        </AppText>
        <Switch
          accessibilityLabel={t.reminders.toggle}
          value={prefs.enabled}
          disabled={!data || update.isPending}
          onValueChange={(enabled) => update.mutate({ ...prefs, enabled })}
          trackColor={{ false: color('border'), true: color('primary') }}
          thumbColor={color('surface')}
          ios_backgroundColor={color('border')}
        />
      </View>

      {prefs.enabled ? (
        <View style={tw`gap-2`}>
          <AppText variant="caption">{t.reminders.timeLabel}</AppText>
          <View style={tw`flex-row flex-wrap gap-2`} accessibilityRole="radiogroup">
            {TIMES.map(({ hour, minute }) => {
              const selected = prefs.hour === hour && prefs.minute === minute;
              return (
                <Pressable
                  key={label(hour, minute)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={t.reminders.at(label(hour, minute))}
                  onPress={() => update.mutate({ ...prefs, hour, minute })}
                  style={[
                    tw`items-center justify-center rounded-full px-4`,
                    {
                      minHeight: control.md,
                      minWidth: control.md + 24,
                      backgroundColor: selected ? color('primary') : color('surface'),
                      borderWidth: 1,
                      borderColor: selected ? color('primary') : color('border'),
                    },
                  ]}
                >
                  <AppText variant="label" tone={selected ? 'on-primary' : 'ink'}>
                    {label(hour, minute)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {denied ? (
        <View style={tw`gap-2`}>
          <AppText variant="body-strong" tone="danger">
            {t.reminders.deniedTitle}
          </AppText>
          <AppText variant="body" tone="muted">
            {t.reminders.deniedBody}
          </AppText>
          <Button label={t.reminders.openSettings} variant="secondary" onPress={() => Linking.openSettings()} />
        </View>
      ) : null}
    </View>
  );
}
