import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, Linking, type AlertButton } from 'react-native';

import { t } from '@/strings/en';

const mockSignOut = jest.fn().mockResolvedValue({ error: null });
const mockReset = jest.fn().mockResolvedValue(undefined);

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({
        data: { session: { access_token: 'access-token-123', user: { email: 'parent@example.org' } } },
      }),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signOut: (...args: unknown[]) => mockSignOut(...args),
    },
  },
}));
jest.mock('@/components/ui/toast', () => ({
  toast: { success: jest.fn(), info: jest.fn(), error: jest.fn(), hide: jest.fn() },
  ToastHost: () => null,
}));
jest.mock('@/storage/queries', () => ({ useResetLocalData: () => ({ mutateAsync: mockReset }) }));
jest.mock('@/lib/parental-gate', () => ({
  makeGateQuestion: () => ({ prompt: 'seven times eight', answer: 56, choices: [48, 56, 63] }),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

/* eslint-disable import/first */
import { toast as mockToast } from '@/components/ui/toast';
import { AccountScreen } from '@/features/account/account-screen';
import { AuthProvider } from '@/features/account/auth-provider';
import { DeleteAccountScreen } from '@/features/parents/delete-account-screen';
import { SUPPORT_EMAIL } from '@/lib/legal';
import { api, ApiError } from '@/services/api';
/* eslint-enable import/first */

/** Answers the next Alert by pressing the button with this label. */
function answerAlertWith(label: string) {
  jest.spyOn(Alert, 'alert').mockImplementationOnce((_title, _message, buttons?: AlertButton[]) => {
    buttons?.find((b) => b.text === label)?.onPress?.();
  });
}

async function openSignedInAccount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <AccountScreen />
      </AuthProvider>
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: t.gate.choice(56) }));
  await screen.findByText(t.account.signedInAs('parent@example.org'));
}

const pressDelete = () => fireEvent.press(screen.getByRole('button', { name: t.account.deleteAccount }));

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

test('delete account, keeping device data: API called with the token, signed out, confirmed', async () => {
  const del = jest.spyOn(api, 'deleteAccount').mockResolvedValue(undefined);
  await openSignedInAccount();
  answerAlertWith(t.account.deleteKeepLocal);
  await pressDelete();

  await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith(t.account.deleted));
  expect(del).toHaveBeenCalledWith('access-token-123');
  expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  expect(mockReset).not.toHaveBeenCalled();
});

test('delete account and device data also resets local data', async () => {
  jest.spyOn(api, 'deleteAccount').mockResolvedValue(undefined);
  await openSignedInAccount();
  answerAlertWith(t.account.deleteRemoveLocal);
  await pressDelete();

  await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith(t.account.deleted));
  expect(mockReset).toHaveBeenCalled();
});

test('cancelling the confirmation deletes nothing', async () => {
  const del = jest.spyOn(api, 'deleteAccount').mockResolvedValue(undefined);
  await openSignedInAccount();
  answerAlertWith(t.settings.cancel);
  await pressDelete();
  expect(del).not.toHaveBeenCalled();
  expect(mockSignOut).not.toHaveBeenCalled();
});

test('an expired session signs out and asks to sign in again', async () => {
  jest
    .spyOn(api, 'deleteAccount')
    .mockRejectedValue(new ApiError({ kind: 'http', status: 401, code: 'UNAUTHENTICATED', message: 'Please sign in again.' }));
  await openSignedInAccount();
  answerAlertWith(t.account.deleteKeepLocal);
  await pressDelete();
  await waitFor(() => expect(mockToast.info).toHaveBeenCalledWith(t.account.sessionExpired));
  expect(mockSignOut).toHaveBeenCalled();
});

test('a server failure keeps the parent signed in and shows the error', async () => {
  jest.spyOn(api, 'deleteAccount').mockRejectedValue(
    new ApiError({ kind: 'http', status: 503, code: 'ACCOUNTS_UNAVAILABLE', message: 'Accounts are not available right now.' }),
  );
  await openSignedInAccount();
  answerAlertWith(t.account.deleteKeepLocal);
  await pressDelete();
  await waitFor(() =>
    expect(mockToast.error).toHaveBeenCalledWith(t.account.deleteFailed, 'Accounts are not available right now.'),
  );
  expect(mockSignOut).not.toHaveBeenCalled();
});

test('the public /delete-account page explains the steps and offers email', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<DeleteAccountScreen />);
  t.deleteAccountPage.inAppSteps.forEach((step, i) => expect(screen.getByText(`${i + 1}. ${step}`)).toBeTruthy());
  expect(screen.getByText(t.deleteAccountPage.deletedBody)).toBeTruthy();
  expect(screen.getByText(t.deleteAccountPage.keptBody)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.deleteAccountPage.email(SUPPORT_EMAIL) }));
  expect(open).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^mailto:${SUPPORT_EMAIL}`)));
});
