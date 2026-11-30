// The root: Redux (session + appearance), React Query (server data), the rAiads theme, safe areas, and the sign-in
// gate. Signed-out viewers only reach (auth): sign in, sign up. Signed-in viewers only reach (app): the tabs.
import '../global.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { restoreSession } from '@/features/auth';
import { setupAppFocus } from '@/lib/refresh';
import { store, useAppSelector } from '@/store';
import ThemeProvider, { useTheme } from '@/theme/ThemeProvider';
import { Button, Empty, Screen } from '@/components/ui';
import { View } from 'react-native';

void SplashScreen.preventAutoHideAsync();
setupAppFocus(); // back to the app -> stale data reloads

function Gate() {
  const status = useAppSelector((s) => s.auth.status);
  const { scheme, colors } = useTheme();
  useEffect(() => {
    void restoreSession();
  }, []);
  useEffect(() => {
    if (status !== 'restoring') void SplashScreen.hideAsync();
  }, [status]);
  if (status === 'restoring') return null;
  if (status === 'offline') return <OfflineScreen />;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={status === 'signedIn'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

// Started without a connection while signed in: no password needed, just try again
function OfflineScreen() {
  return (
    <Screen>
      <View className="flex-1 justify-center gap-4 pt-24">
        <Empty icon="cloud-offline-outline" title="Can't reach rAiads">
          <View className="w-full gap-4">
            <Button icon="refresh" onPress={() => void restoreSession()}>
              Try again
            </Button>
          </View>
        </Empty>
      </View>
    </Screen>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000 } } }));
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <ThemeProvider>
            <Gate />
          </ThemeProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}
