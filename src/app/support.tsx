import type { Metadata } from 'expo-router/server';

import { t } from '@/strings/en';

// Public page for the store listing (https://versewood.expo.app/support). Not linked from the app.
export { SupportScreen as default } from '@/features/parents/support-screen';

// Written into the exported HTML (SDK 58 static rendering ignores expo-router/head).
export function generateMetadata(): Metadata {
  return { title: t.support.title, description: t.support.intro };
}
