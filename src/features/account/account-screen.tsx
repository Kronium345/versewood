import { LogOut, Mail, Trash2, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AppText, Button, Card, EmptyState, Screen } from '@/components/ui';
import { ParentalGate } from '@/components/ui/parental-gate';
import { TextField } from '@/components/ui/text-field';
import { toast } from '@/components/ui/toast';
import { chooseAction } from '@/lib/confirm';
import { supabase } from '@/lib/supabase';
import { api, ApiError } from '@/services/api';
import { useResetLocalData } from '@/storage/queries';
import { t } from '@/strings/en';
import { tw, useTheme } from '@/theme';

import { useAuth } from './auth-provider';
import { SignInCancelled } from './provider-sign-in';
import { SocialAuthButtons } from './social-auth-buttons';
import { useAppleSignIn } from './use-apple-sign-in';
import { useGoogleSignIn } from './use-google-sign-in';
import { CODE_LENGTH, RESEND_SECONDS, authErrorMessage, isValidEmail, normalizeCode, normalizeEmail, sendCode, verifyCode } from './email-code';

/** Counts down to zero once per second (for "send a new code"). */
function useCountdown() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);
  return [seconds, setSeconds] as const;
}

function EmailCodeSignIn() {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown();

  const send = async (address: string) => {
    if (!supabase) return;
    const normalized = normalizeEmail(address);
    if (!isValidEmail(normalized)) {
      setError(t.account.errors.invalidEmail);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setSentTo(await sendCode(supabase, normalized));
      setCode('');
      setWait(RESEND_SECONDS);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!supabase || !sentTo) return;
    setBusy(true);
    setError(null);
    try {
      await verifyCode(supabase, sentTo, code);
      toast.success(t.account.signedIn); // AuthProvider switches the screen to signed-in
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!sentTo) {
    return (
      <View style={tw`gap-4`}>
        <TextField
          label={t.account.emailLabel}
          value={email}
          onChangeText={setEmail}
          error={error}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={() => send(email)}
        />
        <Button label={t.account.sendCode} icon={Mail} loading={busy} onPress={() => send(email)} />
      </View>
    );
  }

  return (
    <View style={tw`gap-4`}>
      <AppText variant="body" tone="muted">
        {t.account.codeSent(sentTo)}
      </AppText>
      <TextField
        label={t.account.codeLabel}
        value={code}
        onChangeText={(v) => setCode(normalizeCode(v))}
        error={error}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={CODE_LENGTH}
        returnKeyType="done"
        onSubmitEditing={verify}
      />
      <Button label={t.account.verify} loading={busy} disabled={code.length !== CODE_LENGTH} onPress={verify} />
      <Button
        label={wait > 0 ? t.account.resendIn(wait) : t.account.resend}
        variant="secondary"
        disabled={wait > 0 || busy}
        onPress={() => send(sentTo)}
      />
      <Button
        label={t.account.changeEmail}
        variant="ghost"
        onPress={() => {
          setSentTo(null);
          setError(null);
        }}
      />
    </View>
  );
}

/** Apple and Google (prompts/03 step 4). Cancelling the system sheet is silent. */
function SocialSignIn() {
  const apple = useAppleSignIn();
  const google = useGoogleSignIn();

  const run = (signIn: () => Promise<void>) => async () => {
    try {
      await signIn();
      toast.success(t.account.signedIn);
    } catch (error) {
      if (!(error instanceof SignInCancelled)) toast.error(t.account.providerFailed);
    }
  };

  return (
    <SocialAuthButtons
      apple={{ available: apple.isAvailable, loading: apple.isSigningIn, onPress: run(apple.signIn) }}
      google={{ available: google.isAvailable, loading: google.isSigningIn, onPress: run(google.signIn) }}
    />
  );
}

function SignedIn({ email }: { email: string | null }) {
  const { signOut, accessToken } = useAuth();
  const reset = useResetLocalData();
  const [deleting, setDeleting] = useState(false);

  // Deletes the account on the server (synced rows, then the auth user), then signs out here.
  const onDelete = async () => {
    const choice = await chooseAction({
      title: t.account.deleteTitle,
      message: t.account.deleteBody,
      options: [
        { key: 'keep', label: t.account.deleteKeepLocal, destructive: true },
        { key: 'remove', label: t.account.deleteRemoveLocal, destructive: true },
      ],
      cancelLabel: t.settings.cancel,
    });
    if (!choice || !accessToken) return;
    setDeleting(true);
    try {
      await api.deleteAccount(accessToken);
      await signOut();
      if (choice === 'remove') await reset.mutateAsync();
      toast.success(t.account.deleted);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        // The session is no longer valid (expired, or the account is already gone).
        await signOut();
        toast.info(t.account.sessionExpired);
      } else {
        toast.error(t.account.deleteFailed, error instanceof ApiError ? error.message : undefined);
      }
    } finally {
      setDeleting(false);
    }
  };

  const onSignOut = async () => {
    const choice = await chooseAction({
      title: t.account.signOutTitle,
      message: t.account.signOutBody,
      options: [
        { key: 'keep', label: t.account.keepData },
        { key: 'remove', label: t.account.removeData, destructive: true },
      ],
      cancelLabel: t.settings.cancel,
    });
    if (!choice) return;
    await signOut();
    if (choice === 'remove') await reset.mutateAsync();
    toast.info(t.account.signedOut);
  };

  return (
    <View style={tw`gap-4`}>
      <AppText variant="body-strong">{t.account.signedInAs(email ?? '')}</AppText>
      <AppText variant="body" tone="muted">
        {t.account.signedInBody}
      </AppText>
      <Button label={t.account.signOut} icon={LogOut} variant="secondary" disabled={deleting} onPress={onSignOut} />
      <Button label={t.account.deleteAccount} icon={Trash2} variant="ghost" loading={deleting} onPress={onDelete} />
    </View>
  );
}

/** Settings → Parent account. Behind the parental gate on every visit. */
export function AccountScreen() {
  const { color } = useTheme();
  const { status, email } = useAuth();
  const [passed, setPassed] = useState(false);

  if (!passed) {
    return (
      <Screen edges={['bottom']}>
        <ParentalGate onPass={() => setPassed(true)} />
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      {status === 'unavailable' ? (
        <EmptyState icon={UserRound} title={t.account.title} body={supabase === null && process.env.EXPO_OS !== 'web' ? t.account.notConfigured : t.account.unavailable} />
      ) : status === 'loading' ? (
        <ActivityIndicator color={color('ink')} style={tw`py-10`} />
      ) : (
        <>
          <AppText variant="body" tone="muted">
            {t.account.intro}
          </AppText>
          <Card>
            {status === 'signed-in' ? (
              <SignedIn email={email} />
            ) : (
              <View style={tw`gap-5`}>
                <EmailCodeSignIn />
                <SocialSignIn />
              </View>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}
