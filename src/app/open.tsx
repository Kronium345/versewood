import type { Metadata } from 'expo-router/server';

import { t } from '@/strings/en';

export { OpenAppScreen as default } from '@/features/parents/open-app-screen';

// Written into the exported HTML (SDK 58 static rendering ignores expo-router/head).
export function generateMetadata(): Metadata {
  return { title: t.openApp.title, description: t.openApp.description };
}
