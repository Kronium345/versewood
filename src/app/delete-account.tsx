import Head from 'expo-router/head';

import { DeleteAccountScreen } from '@/features/parents/delete-account-screen';
import { t } from '@/strings/en';

// Public page for Google Play's "delete account" URL (https://<site>/delete-account).
// Not linked from the native app: deletion there is Settings → Parent account → Delete account.
export default function DeleteAccountRoute() {
  return (
    <>
      <Head>
        <title>{t.deleteAccountPage.title}</title>
        <meta name="description" content={t.deleteAccountPage.intro} />
      </Head>
      <DeleteAccountScreen />
    </>
  );
}
