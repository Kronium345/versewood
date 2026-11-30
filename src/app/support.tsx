import Head from 'expo-router/head';

import { SupportScreen } from '@/features/parents/support-screen';
import { t } from '@/strings/en';

// Public page for the store listing (https://<site>/support). Not linked from the native app.
export default function SupportRoute() {
  return (
    <>
      <Head>
        <title>{t.support.title}</title>
        <meta name="description" content={t.support.intro} />
      </Head>
      <SupportScreen />
    </>
  );
}
