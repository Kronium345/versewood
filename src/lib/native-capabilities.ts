import { requireOptionalNativeModule } from 'expo';
import { Platform, TurboModuleRegistry, UIManager } from 'react-native';

// Which native modules this binary contains (prompts/04). Shown on /design-system (dev only)
// so a new development build can be checked at a glance: after a native batch, every row
// should say "present". Keep in step with the native modules installed.

type Check = { name: string; package: string; present: () => boolean };

const expoModule = (moduleName: string) => () => requireOptionalNativeModule(moduleName) != null;

export const NATIVE_CHECKS: Check[] = [
  { name: 'Audio', package: 'expo-audio', present: expoModule('ExpoAudio') },
  { name: 'Keep awake', package: 'expo-keep-awake', present: expoModule('ExpoKeepAwake') },
  { name: 'Haptics', package: 'expo-haptics', present: expoModule('ExpoHaptics') },
  { name: 'Sharing', package: 'expo-sharing', present: expoModule('ExpoSharing') },
  { name: 'File system', package: 'expo-file-system', present: expoModule('FileSystem') },
  { name: 'Assets', package: 'expo-asset', present: expoModule('ExpoAsset') },
  { name: 'Secure store', package: 'expo-secure-store', present: expoModule('ExpoSecureStore') },
  { name: 'OTA updates', package: 'expo-updates', present: expoModule('ExpoUpdates') },
  { name: 'Store review', package: 'expo-store-review', present: expoModule('ExpoStoreReview') },
  { name: 'Notifications', package: 'expo-notifications', present: expoModule('ExpoNotificationScheduler') },
  { name: 'SQLite', package: 'expo-sqlite', present: expoModule('ExpoSQLite') },
  { name: 'Crypto', package: 'expo-crypto', present: expoModule('ExpoCrypto') },
  { name: 'Apple sign-in', package: 'expo-apple-authentication', present: expoModule('ExpoAppleAuthentication') },
  { name: 'Google sign-in', package: '@react-native-google-signin/google-signin', present: () => TurboModuleRegistry.get('RNGoogleSignin') != null },
  {
    name: 'Lottie',
    package: 'lottie-react-native',
    present: () => UIManager.hasViewManagerConfig?.('LottieAnimationView') ?? false,
  },
];

export function nativeCapabilities() {
  if (Platform.OS === 'web') return [];
  return NATIVE_CHECKS.map((check) => {
    let present = false;
    try {
      present = check.present();
    } catch {
      present = false;
    }
    return { name: check.name, package: check.package, present };
  });
}
