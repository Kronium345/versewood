import type { Metadata } from 'expo-router/server';

import { t } from '@/strings/en';

// Public page for Google Play's "delete account" URL (https://versewood.expo.app/delete-account).
// Not linked from the app: deletion there is Settings → Parent account → Delete account.
export { DeleteAccountScreen as default } from '@/features/parents/delete-account-screen';

// Written into the exported HTML (SDK 58 static rendering ignores expo-router/head).
export function generateMetadata(): Metadata {
  return { title: t.deleteAccountPage.title, description: t.deleteAccountPage.intro };
}
