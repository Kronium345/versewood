import { ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { makeGateQuestion } from '@/lib/parental-gate';
import { t } from '@/strings/en';
import { control, tw, useTheme } from '@/theme';

import { Icon } from './icon';
import { AppText } from './text';

/**
 * Asks a grown-up question before showing a parent area. Never timed; a wrong answer shows a
 * new question (and says so to screen readers). Not legal consent, just a gate.
 */
export function ParentalGate({ onPass }: { onPass: () => void }) {
  const { color } = useTheme();
  const [question, setQuestion] = useState(() => makeGateQuestion());
  const [wrong, setWrong] = useState(false);

  const choose = (n: number) => {
    if (n === question.answer) {
      onPass();
      return;
    }
    setWrong(true);
    setQuestion(makeGateQuestion());
  };

  return (
    <View style={tw`gap-4`}>
      <View style={tw`items-center gap-3`}>
        <View style={[tw`h-16 w-16 items-center justify-center rounded-full`, { backgroundColor: color('surface') }]}>
          <Icon icon={ShieldCheck} size="xl" tone="accent" />
        </View>
        <AppText variant="heading" style={tw`text-center`}>
          {t.gate.title}
        </AppText>
        <AppText variant="body" tone="muted" style={tw`text-center`}>
          {t.gate.body}
        </AppText>
      </View>

      <AppText variant="title" style={tw`text-center`} accessibilityLiveRegion="polite">
        {t.gate.question(question.prompt)}
      </AppText>

      {wrong ? (
        <AppText variant="caption" tone="danger" style={tw`text-center`} accessibilityLiveRegion="assertive">
          {t.gate.wrong}
        </AppText>
      ) : null}

      <View style={tw`flex-row justify-center gap-3`} accessibilityRole="radiogroup">
        {question.choices.map((n) => (
          <Pressable
            key={`${question.prompt}-${n}`}
            onPress={() => choose(n)}
            accessibilityRole="button"
            accessibilityLabel={t.gate.choice(n)}
            style={({ pressed }) => [
              tw`flex-1 items-center justify-center rounded-lg`,
              {
                minHeight: control.lg,
                backgroundColor: color('surface'),
                borderWidth: 1,
                borderColor: color('border'),
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <AppText variant="title">{String(n)}</AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
