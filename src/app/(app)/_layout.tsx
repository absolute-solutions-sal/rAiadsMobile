// Signed-in viewers. No verified mobile number yet (accounts made before the rule) -> the "Add your mobile number" step
// first. Otherwise a stack (2026-12-01): the five tabs ((tabs)/_layout.tsx), with Notifications and Transactions opening
// on top of them (back button / swipe back), and the pop-up banner for new notifications over everything.
import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import AddPhoneGate from '@/components/AddPhoneGate';
import InboxBanner from '@/components/InboxBanner';
import { inboxKey } from '@/features/inbox';
import { listenForPushTaps, registerForPush } from '@/lib/push';
import { useAppSelector } from '@/store';
import { useTheme } from '@/theme/ThemeProvider';

export default function AppLayout() {
  const { colors } = useTheme();
  const viewer = useAppSelector((s) => s.auth.viewer);
  const queryClient = useQueryClient();

  // Push notifications (2026-12-01): this phone is registered after sign-in; a tap opens the right screen
  useEffect(() => {
    void registerForPush();
    let stop: (() => void) | undefined;
    let cancelled = false;
    void listenForPushTaps(() => void queryClient.invalidateQueries({ queryKey: inboxKey })).then((cleanup) => {
      if (cancelled) cleanup();
      else stop = cleanup;
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [queryClient]);

  if (viewer && !viewer.phone_verified) return <AddPhoneGate />;
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="transactions" />
      </Stack>
      <InboxBanner />
    </View>
  );
}
