import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { SupportScreen } from '@/features/parents/support-screen';
import { PRIVACY_POLICY_URL, SUPPORT_EMAIL } from '@/lib/legal';
import { t } from '@/strings/en';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

afterEach(() => jest.restoreAllMocks());

test('shows the contact email, every FAQ and the privacy policy link', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<SupportScreen />);

  for (const item of t.support.faq) expect(screen.getByText(item.q)).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: t.support.email(SUPPORT_EMAIL) }));
  expect(open).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^mailto:${SUPPORT_EMAIL}`)));

  await fireEvent.press(screen.getByRole('button', { name: t.support.privacyLink }));
  expect(open).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
});
