import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { OpenAppScreen } from '@/features/parents/open-app-screen';
import { t } from '@/strings/en';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

afterEach(() => jest.restoreAllMocks());

test('the /open fallback page opens the app through the custom scheme', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<OpenAppScreen />);
  expect(screen.getByText(t.openApp.comingSoon)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.openApp.button }));
  expect(open).toHaveBeenCalledWith('versewood://open');
});
