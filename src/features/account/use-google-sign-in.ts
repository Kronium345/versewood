import type * as GoogleSigninLib from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';

import { hasGoogleSignIn } from './native-auth';
import { SignInCancelled, signInWithProviderToken } from './provider-sign-in';

// Loaded only when the native module is in this build (see native-auth.ts).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const lib: typeof GoogleSigninLib | null = hasGoogleSignIn ? require('@react-native-google-signin/google-signin') : null;

const webClientId = process.env.EXPO_PUBLIC_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_IOS_CLIENT_ID;

/**
 * Google Sign-In (Android and iOS), adapted from oq-agile-athletes' useGoogleSignIn:
 * configure with the web + iOS client IDs, check Play Services on Android, clear any stale
 * Google session, then exchange the ID token with Supabase. Logs only in development, and
 * never tokens or emails.
 */
/**
 * Configured once when the module loads (synchronous). Android needs the web client ID;
 * iOS also needs its own client ID. Without them the button stays hidden.
 */
const configured = (() => {
  if (!lib) return false;
  if (!webClientId || (Platform.OS === 'ios' && !iosClientId)) {
    if (__DEV__) console.warn('[Google Sign-In] EXPO_PUBLIC_WEB_CLIENT_ID / EXPO_PUBLIC_IOS_CLIENT_ID not set: button hidden.');
    return false;
  }
  try {
    lib.GoogleSignin.configure({ webClientId, iosClientId, offlineAccess: false });
    return true;
  } catch (error) {
    if (__DEV__) console.warn('[Google Sign-In] configure failed', (error as Error).message);
    return false;
  }
})();

export function useGoogleSignIn() {
  const [isSigningIn, setIsSigningIn] = useState(false);

  const signIn = async () => {
    if (!lib) throw new Error('Google sign-in is not available in this build.');
    const { GoogleSignin, isErrorWithCode, statusCodes } = lib;
    setIsSigningIn(true);
    try {
      if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      await GoogleSignin.signOut().catch(() => {});
      const response = await GoogleSignin.signIn();
      if (response.type === 'cancelled') throw new SignInCancelled();
      const idToken = response.data.idToken ?? (await GoogleSignin.getTokens()).idToken;
      if (!idToken) throw new Error('No ID token received from Google.');
      await signInWithProviderToken('google', idToken);
    } catch (error) {
      if (error instanceof SignInCancelled) throw error;
      if (isErrorWithCode(error)) {
        if (error.code === statusCodes.SIGN_IN_CANCELLED) throw new SignInCancelled();
        if (__DEV__ && (String(error.code) === '10' || /DEVELOPER_ERROR/.test(error.message))) {
          // oq's hint: the Android OAuth client needs this build's SHA-1 and the web client ID.
          console.warn(
            "[Google Sign-In] DEVELOPER_ERROR: add this build's SHA-1 to the Android OAuth client for",
            Constants.expoConfig?.android?.package,
          );
        }
      }
      throw error;
    } finally {
      setIsSigningIn(false);
    }
  };

  return { signIn, isSigningIn, isAvailable: configured };
}
