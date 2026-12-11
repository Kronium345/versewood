import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AccountSync } from '@/components/account-sync';
import { ReminderSync } from '@/components/reminder-sync';
import { AuthProvider } from '@/features/account/auth-provider';
import { DynamicNotificationsHost } from '@/components/dynamic-notifications-host';
import { ToastHost } from '@/components/ui/toast';
import { createQueryClient } from '@/services/api';
import { t } from '@/strings/en';
import { fonts, tw, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

const queryClient = createQueryClient();

export default function RootLayout() {
  const { scheme, color } = useTheme();
  const [fontsLoaded, fontError] = useFonts(fonts);
  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync();
  }, [fontsReady]);

  // Hold the splash so text never flashes in the system font. Not on web: the server
  // renders the full tree, and returning null there breaks hydration.
  if (!fontsReady && Platform.OS !== 'web') return null;

  return (
    <GestureHandlerRootView style={tw`flex-1`}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
        <DynamicNotificationsHost>
          <ReminderSync />
          <AccountSync />
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: color('canvas') },
          headerStyle: { backgroundColor: color('canvas') },
          headerTintColor: color('ink'),
          headerTitleStyle: { fontFamily: 'Fraunces_600SemiBold' },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="story/[storyId]/index" options={{ title: t.story.detailTitle }} />
        <Stack.Screen name="story/[storyId]/play" options={{ title: t.story.playTitle }} />
        <Stack.Screen name="story/[storyId]/scripture" options={{ title: t.story.scriptureTitle }} />
        <Stack.Screen name="story/[storyId]/reflect" options={{ title: t.story.reflectTitle }} />
        <Stack.Screen name="settings" options={{ title: t.settings.title }} />
        <Stack.Screen name="account" options={{ title: t.account.title }} />
        <Stack.Screen name="design-system" options={{ title: t.designSystem.title }} />
        <Stack.Screen name="support" options={{ headerShown: false, title: t.support.title }} />
        <Stack.Screen name="delete-account" options={{ headerShown: false, title: t.deleteAccountPage.title }} />
        <Stack.Screen name="open" options={{ headerShown: false, title: t.openApp.title }} />
      </Stack>
        </DynamicNotificationsHost>
        <ToastHost />
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
