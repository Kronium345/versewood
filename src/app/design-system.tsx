import { Redirect } from 'expo-router';

import { DesignSystemScreen } from '@/features/design-system/design-system-screen';

// Dev only: release builds and the website go home instead.
export default function DesignSystemRoute() {
  if (!__DEV__) return <Redirect href="/" />;
  return <DesignSystemScreen />;
}
