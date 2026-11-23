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
import { store, useAppSelector } from '@/store';
import ThemeProvider, { useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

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
