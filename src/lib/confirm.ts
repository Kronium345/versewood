import { Alert, Platform } from 'react-native';

/** A destructive-action confirmation that works on native (Alert) and web (window.confirm). */
export function confirmAction({
  title,
  message,
  confirmLabel,
  cancelLabel,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/**
 * A choice between actions (plus Cancel), e.g. sign out and keep or remove device data.
 * Resolves with the chosen key, or null when cancelled. Native only: on web it resolves the
 * first option after a plain confirm (accounts don't run on web).
 */
export function chooseAction<K extends string>({
  title,
  message,
  options,
  cancelLabel,
}: {
  title: string;
  message: string;
  options: { key: K; label: string; destructive?: boolean }[];
  cancelLabel: string;
}): Promise<K | null> {
  if (Platform.OS === 'web') {
    const ok = typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`);
    return Promise.resolve(ok ? options[0].key : null);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        ...options.map((o) => ({
          text: o.label,
          style: o.destructive ? ('destructive' as const) : ('default' as const),
          onPress: () => resolve(o.key),
        })),
        { text: cancelLabel, style: 'cancel' as const, onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}
