import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { t } from '@/strings/en';

const mockApple = { signIn: jest.fn(), isSigningIn: false, isAvailable: true };
const mockGoogle = { signIn: jest.fn(), isSigningIn: false, isAvailable: true };

jest.mock('@/features/account/use-apple-sign-in', () => ({ useAppleSignIn: () => mockApple }));
jest.mock('@/features/account/use-google-sign-in', () => ({ useGoogleSignIn: () => mockGoogle }));
jest.mock('@/components/ui/toast', () => ({
  toast: { success: jest.fn(), info: jest.fn(), error: jest.fn(), hide: jest.fn() },
  ToastHost: () => null,
}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signOut: jest.fn(),
    },
  },
}));
jest.mock('@/lib/parental-gate', () => ({
  makeGateQuestion: () => ({ prompt: 'seven times eight', answer: 56, choices: [48, 56, 63] }),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

/* eslint-disable import/first */
import { toast } from '@/components/ui/toast';
import { AccountScreen } from '@/features/account/account-screen';
import { AuthProvider } from '@/features/account/auth-provider';
import { SignInCancelled } from '@/features/account/provider-sign-in';
/* eslint-enable import/first */

async function openSignedOutAccount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <AccountScreen />
      </AuthProvider>
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: t.gate.choice(56) }));
  await screen.findByText(t.account.sendCode);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApple.isAvailable = true;
  mockGoogle.isAvailable = true;
});

test('shows Apple and Google under the email form', async () => {
  await openSignedOutAccount();
  expect(screen.getByRole('button', { name: t.account.continueWithApple })).toBeTruthy();
  expect(screen.getByRole('button', { name: t.account.continueWithGoogle })).toBeTruthy();
});

test('hides both (and the divider) when neither provider is available', async () => {
  mockApple.isAvailable = false;
  mockGoogle.isAvailable = false;
  await openSignedOutAccount();
  expect(screen.queryByRole('button', { name: t.account.continueWithApple })).toBeNull();
  expect(screen.queryByText(t.account.or)).toBeNull();
});

test('a successful provider sign-in confirms with a toast', async () => {
  mockGoogle.signIn.mockResolvedValueOnce(undefined);
  await openSignedOutAccount();
  await fireEvent.press(screen.getByRole('button', { name: t.account.continueWithGoogle }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith(t.account.signedIn));
});

test('closing the Apple sheet is silent', async () => {
  mockApple.signIn.mockRejectedValueOnce(new SignInCancelled());
  await openSignedOutAccount();
  await fireEvent.press(screen.getByRole('button', { name: t.account.continueWithApple }));
  await waitFor(() => expect(mockApple.signIn).toHaveBeenCalled());
  expect(toast.error).not.toHaveBeenCalled();
});

test('a failed provider sign-in suggests the email code', async () => {
  mockGoogle.signIn.mockRejectedValueOnce(new Error('DEVELOPER_ERROR'));
  await openSignedOutAccount();
  await fireEvent.press(screen.getByRole('button', { name: t.account.continueWithGoogle }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith(t.account.providerFailed));
});
