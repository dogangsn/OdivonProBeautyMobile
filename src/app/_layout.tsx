import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplash } from '@/components/AnimatedSplash';
import { useSession } from '@/core/session';
import { fonts, usePalette } from '@/theme';

// Keep the static native splash up until the animated one is drawn over it.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }),
  );
  const start = useSession((state) => state.start);
  const status = useSession((state) => state.status);
  const palette = usePalette();
  // Plus Jakarta Sans, same typeface as the web app. A load failure falls back to the system font.
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const ready = fontsLoaded || fontError !== null;

  // The animated launch screen plays once, on cold start, until fonts and the session are ready.
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  useEffect(() => start(), [start]);

  // Drop cached business data when the user signs out (health and finance data stay in memory only).
  useEffect(() => {
    if (status === 'signedOut') queryClient.clear();
  }, [status, queryClient]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={splashDone ? 'auto' : 'light'} />
        {status === 'loading' || !ready ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.background }}>
            <ActivityIndicator color={palette.primary} />
          </View>
        ) : (
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: palette.background },
              headerTintColor: palette.text,
              headerTitleStyle: { fontFamily: fonts.bold },
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: palette.background },
            }}
          >
            <Stack.Protected guard={status === 'signedIn'}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="booking" options={{ title: 'Yeni randevu' }} />
              <Stack.Screen name="service-detail/[appointmentId]" options={{ title: 'Seans uygulaması' }} />
              <Stack.Screen name="records/[resource]" options={{ title: '' }} />
            </Stack.Protected>
            <Stack.Protected guard={status !== 'signedIn'}>
              <Stack.Screen name="sign-in" options={{ headerShown: false }} />
            </Stack.Protected>
          </Stack>
        )}
        {splashDone ? null : <AnimatedSplash ready={ready && status !== 'loading'} onFinish={finishSplash} />}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
