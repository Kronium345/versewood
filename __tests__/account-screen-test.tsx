import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/strings/en';

const mockSignInWithOtp = jest.fn().mockResolvedValue({ error: null });
const mockVerifyOtp = jest.fn().mockResolvedValue({ error: null });

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithOtp: (...args: unknown[]) => mockSignInWithOtp(...args),
      verifyOtp: (...args: unknown[]) => mockVerifyOtp(...args),
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signOut: jest.fn().mockResolvedValue({ error: null }),
    },
  },
}));
jest.mock('@/lib/parental-gate', () => ({
  makeGateQuestion: () => ({ prompt: 'seven times eight', answer: 56, choices: [48, 56, 63] }),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// eslint-disable-next-line import/first
import { AccountScreen } from '@/features/account/account-screen';
// eslint-disable-next-line import/first
import { AuthProvider } from '@/features/account/auth-provider';

async function renderAccount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <AccountScreen />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

test('the parental gate blocks a wrong answer and opens on the right one', async () => {
  await renderAccount();
  expect(screen.getByText(t.gate.question('seven times eight'))).toBeTruthy();
  expect(screen.queryByText(t.account.sendCode)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: t.gate.choice(48) }));
  expect(screen.getByText(t.gate.wrong)).toBeTruthy();
  expect(screen.queryByText(t.account.sendCode)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: t.gate.choice(56) }));
  expect(await screen.findByText(t.account.sendCode)).toBeTruthy();
});

test('email code sign-in: validates the email, sends a code, verifies it', async () => {
  await renderAccount();
  await fireEvent.press(screen.getByRole('button', { name: t.gate.choice(56) }));
  await screen.findByText(t.account.sendCode);

  await fireEvent.changeText(screen.getByLabelText(t.account.emailLabel), 'not-an-email');
  await fireEvent.press(screen.getByRole('button', { name: t.account.sendCode }));
  expect(await screen.findByText(t.account.errors.invalidEmail)).toBeTruthy();
  expect(mockSignInWithOtp).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText(t.account.emailLabel), '  Parent@Example.org ');
  await fireEvent.press(screen.getByRole('button', { name: t.account.sendCode }));
  expect(mockSignInWithOtp).toHaveBeenCalledWith({ email: 'parent@example.org', options: { shouldCreateUser: true } });
  expect(await screen.findByText(t.account.codeSent('parent@example.org'))).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText(t.account.codeLabel), '12 34 56');
  await fireEvent.press(screen.getByRole('button', { name: t.account.verify }));
  expect(mockVerifyOtp).toHaveBeenCalledWith({ email: 'parent@example.org', token: '123456', type: 'email' });
});

test('a wrong or expired code shows a clear message', async () => {
  mockVerifyOtp.mockResolvedValueOnce({ error: { code: 'otp_expired', status: 403, message: 'Token has expired' } });
  await renderAccount();
  await fireEvent.press(screen.getByRole('button', { name: t.gate.choice(56) }));
  await screen.findByText(t.account.sendCode);
  await fireEvent.changeText(screen.getByLabelText(t.account.emailLabel), 'parent@example.org');
  await fireEvent.press(screen.getByRole('button', { name: t.account.sendCode }));
  await fireEvent.changeText(await screen.findByLabelText(t.account.codeLabel), '000000');
  await fireEvent.press(screen.getByRole('button', { name: t.account.verify }));
  expect(await screen.findByText(t.account.errors.invalidCode)).toBeTruthy();
});
