// The root: Redux (who is signed in), React Query (server data), safe areas, and the sign-in gate. Signed-out viewers
// only reach (auth): sign in, sign up. Signed-in viewers only reach (app): the ads.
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

void SplashScreen.preventAutoHideAsync();

function Gate() {
  const status = useAppSelector((s) => s.auth.status);
  useEffect(() => {
    void restoreSession();
  }, []);
  useEffect(() => {
    if (status !== 'restoring') void SplashScreen.hideAsync();
  }, [status]);
  if (status === 'restoring') return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'signedIn'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000 } } }));
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <Gate />
        </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}
