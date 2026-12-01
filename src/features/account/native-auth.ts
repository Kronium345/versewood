import { requireOptionalNativeModule } from 'expo';
import { TurboModuleRegistry } from 'react-native';

// Whether this binary includes the native sign-in modules. A dev build made before they were
// added (or Expo Go) lacks them: importing them there throws at startup, so the hooks load them
// only when present and otherwise hide their button. The email code works everywhere.

export const hasGoogleSignIn = TurboModuleRegistry.get('RNGoogleSignin') != null;

export const hasAppleSignIn =
  requireOptionalNativeModule('ExpoAppleAuthentication') != null && requireOptionalNativeModule('ExpoCrypto') != null;
