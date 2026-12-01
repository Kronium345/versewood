import * as AppleAuthentication from 'expo-apple-authentication';
import type * as CryptoLib from 'expo-crypto';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { hasAppleSignIn } from './native-auth';
import { SignInCancelled, signInWithProviderToken } from './provider-sign-in';

// expo-crypto throws on import when missing from the build, so load it only when present.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Crypto: typeof CryptoLib | null = hasAppleSignIn ? require('expo-crypto') : null;

/**
 * Sign in with Apple (iOS only), adapted from oq-agile-athletes' useAppleSignIn.
 * Apple gets the SHA-256 of a random nonce and Supabase the raw nonce, so a captured
 * identity token can't be replayed (Supabase's native Apple flow).
 */
export function useAppleSignIn() {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !hasAppleSignIn) return;
    AppleAuthentication.isAvailableAsync()
      .then(setIsAvailable)
      .catch(() => setIsAvailable(false));
  }, []);

  const signIn = async () => {
    if (!Crypto) throw new Error('Sign in with Apple is not available in this build.');
    setIsSigningIn(true);
    try {
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
        nonce: hashedNonce,
      });
      if (!credential.identityToken) throw new Error('No identity token received from Apple.');
      await signInWithProviderToken('apple', credential.identityToken, rawNonce);
    } catch (error) {
      if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') throw new SignInCancelled();
      throw error;
    } finally {
      setIsSigningIn(false);
    }
  };

  return { signIn, isSigningIn, isAvailable };
}
